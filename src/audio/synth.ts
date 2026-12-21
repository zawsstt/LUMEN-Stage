import type { Score } from './types.ts'
import { Step } from './step.ts'

const tau = Math.PI * 2
const minor = [0, 2, 3, 5, 7, 8, 10]
const tone = (degree: number) => 12 * Math.floor(degree / 7) + minor[degree % 7]
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)
const wrap = 4096
const waves = Array.from({ length: 4 }, (_, shape) => {
  const table = new Float32Array(wrap + 1)
  for (let i = 0; i <= wrap; i++) {
    const x = tau * i / wrap
    let y = Math.sin(x)
    if (shape === 1) y += .29 * Math.sin(2*x) + .11 * Math.sin(3*x) + .07 * Math.sin(5*x)
    if (shape === 2) for (let h = 2; h <= 13; h++) y += Math.sin(x*h) * (.92 - .036*h) / h
    if (shape === 3) y += .42 * Math.sin(3*x) + .15 * Math.sin(5*x) + .035 * Math.sin(9*x)
    table[i] = y
  }
  return table
})

// The one-shot kit is synthesized once per sample rate in the worklet. No assets
// or per-note AudioNodes are needed and the snare/hat noise is repeatable on seek.
function makeKit(rate: number) {
  let random = 31
  const noise = () => {
    random = Math.imul(random, 1664525) + 1013904223 | 0
    return random / 2147483648
  }
  let low = 0, last = 0
  const buffer = (seconds: number, fn: (t: number) => number) =>
    Float32Array.from({length: Math.floor(rate * seconds)}, (_, i) => fn(i/rate))
  const kick = buffer(.5, t => {
    const phase = 48 * t + 2.82 * (1 - Math.exp(-t * 41)) + .51 * (1 - Math.exp(-t * 280))
    return Math.tanh(1.7 * Math.sin(phase * tau) + noise() * .32 * Math.exp(-t*420))
      * Math.exp(-t * 8.9) * Math.min(1, t * 1400)
  })
  const snare = buffer(.43, t => {
    const n = noise()
    low += .37 * (n - low)
    const burst = t < .03 ? .58 * Math.exp(-130 * (t % .01)) : .2
    return (n - low) * (.68 + burst) * Math.exp(-t*16)
      + .45 * Math.sin(tau * (172*t + .48 * (1 - Math.exp(-t*97)))) * Math.exp(-t*33)
  })
  const hat = (decay: number) => buffer(6/decay, t => {
    const n = noise()
    const metallic = .1 * (Math.sin(5540*tau*t) + Math.sin(7143*tau*t) + Math.sin(9487*tau*t))
    const high = n - last + metallic
    last = n
    return high * Math.exp(-t*decay)
  })
  return [kick, snare, hat(76), hat(22), hat(4.2)]
}

class Voice {
  phase = 0
  increment = 0
  amp = 0
  attack = 1
  age = 0
  decay = 1
  duration = 0
  release = .99
  left = .5
  right = .5
  table: Float32Array = waves[0]
  sample = false
}

let kit: Float32Array[][]
/** Block renderer shared by AudioWorklet and the compatibility buffer scheduler. */
export class Orchestra {
  private song: Score
  private rate: number
  private drums: Float32Array[]
  private voices = Array.from({length: 48}, () => new Voice())
  private cursor = 0
  private stepFrames: number
  private step = -1
  private events = new Step()
  private kickAge = 0
  private delayL: Float32Array
  private delayR: Float32Array
  private delayPos = 0
  private droneL = 0
  private droneR = 0
  private riser = 0
  private padLevel = 0
  private seed = 357

  constructor(song: Score, rate: number) {
    this.song = song
    this.rate = rate
    kit ??= []
    this.drums = kit[rate] ??= makeKit(rate)
    this.stepFrames = rate * 15 / song.bpm
    this.delayL = new Float32Array(Math.round(this.stepFrames * 3))
    this.delayR = new Float32Array(this.delayL.length)
  }

  private start(table: Float32Array, inc: number, amp: number, pan: number, length: number, attack: number, damp: number, sample = false) {
    const v = this.voices[this.cursor++ % this.voices.length]
    v.phase = v.age = 0
    v.table = table
    v.increment = inc
    v.amp = amp
    v.attack = Math.max(1, attack * this.rate)
    v.decay = Math.exp(-damp / this.rate)
    v.duration = length
    v.release = Math.exp(-(sample ? 120 : 29) / this.rate)
    v.left = Math.sqrt(.5 - pan*.5)
    v.right = Math.sqrt(.5 + pan*.5)
    v.sample = sample
  }

  private drum(sound: number, level: number, pan = 0) {
    const sample = this.drums[sound]
    this.start(sample, 1, level, pan, sample.length, 0, 0, true)
    if (sound === 0) this.kickAge = 0
  }

  private note(midi: number, shape: number, level: number, pan: number, steps: number, attack: number, decay: number) {
    this.start(waves[shape], hz(midi)*wrap/this.rate, level, pan, this.stepFrames*steps, attack, decay)
  }

  private arrange(step: number) {
    const song = this.song
    const bar = Math.floor(step / 16)
    const tick = step % 16
    const events = this.events.read(song,step)
    const { section:type, energy, progress, sparse, pulse, hook } = events
    const root = song.roots[bar % song.roots.length]
    const acid = song.voice === 'acid'
    const soft = song.voice === 'silk'
    const brass = song.voice === 'brass'
    const drop = type === 'drop'
    const build = type === 'build'
    this.riser = build && !events.silent ? progress * progress : 0
    if (events.silent) {
      // One-beat inhale before the drop. Release held chords as well as drums.
      for (const v of this.voices) v.duration = 0
      return
    }
    if (events.crash) this.drum(4, drop ? .135 : .045, -.25)
    if (events.kick) this.drum(0, drop ? .96 : .81)
    if (events.backbeat) this.drum(1,.52,.04)
    if (events.open) this.drum(3, drop ? .134 : .092, .2)
    if (events.closed) this.drum(2,.05,events.closed===1?-.24:-.34)
    if (events.fill) this.drum(1,.23,(tick-14)*.2)
    if (events.roll) this.drum(1,.16+progress*.32,.17)

    // Low octave, narrow stereo image. A silent downbeat leaves space for the kick.
    if (events.bass) {
      const midi = song.tonic + tone(root) - (tone(root) > 7 ? 12 : 0)
      const octave = !sparse && tick === 14 && bar % 2 ? 12 : 0
      this.note(midi + octave, acid ? 2 : 1, sparse ? .15 : .39, 0, sparse ? 15 : soft ? 4 : 1.7, .006, sparse ? .65 : 1.65)
    }
    // Inverted seventh chords, two gently detuned oscillators per note.
    if ((!acid || sparse) && (tick === 0 || (drop && (tick === 6 || tick === 11)))) {
      const length = drop ? 3.2 : 15.6
      for (let i = 0; i < 4; i++) {
        let key = tone(root + i * 2)
        if (key >= 14) key -= 12
        for (const side of [-1, 1]) {
          this.note(song.tonic + 24 + key + .065 * side, drop || soft ? 2 : 1,
            (drop ? .061 : .043) * (1.15 - .11*i), .83 * side, length, drop ? .02 : .153, drop ? 2.1 : .5)
        }
      }
    }
    // Call and response every two bars. The second phrase changes register.
    if (hook < 0) return
    const key = song.tonic + (acid ? 12 : 24) + tone(hook) + (bar % 8 === 7 && tick > 10 ? 12 : 0)
    const value = (.095 + .12 * energy) * (tick % 4 ? .78 : 1)
    const shape = sparse ? 0 : acid ? 2 : brass ? 3 : 1
    const width = (tick % 8 < 4 ? .24 : -.24)
    this.note(key, shape, value, width, pulse * .88, .005, acid ? 16 : 4.2)
    if (!acid && key <= 82) this.note(key + 12.04, 0, value * .31, -width, pulse, .002, 9.2)
    if (drop && !acid) this.note(key - .12, 2, value*.54, -width, pulse*.82, .007, 4.2)
  }

  /** startFrame is an integer sample position relative to the beginning of the score. */
  render(left: Float32Array, right: Float32Array, startFrame: number) {
    const frames = this.stepFrames
    const total = frames * this.song.bars * 16
    const n = this.voices.length
    for (let i = 0; i < left.length; i++) {
      const frame = startFrame + i
      if (frame < 0 || frame >= total) { left[i] = right[i] = 0; continue }
      const step = Math.floor(frame / frames)
      if (step !== this.step) {
        this.step = step
        this.arrange(step)
      }
      let dryL = 0, dryR = 0, voiceL = 0, voiceR = 0
      for (let j = 0; j < n; j++) {
        const v = this.voices[j]
        if (v.amp < .0001) continue
        const index = v.phase | 0
        const a = v.table[index]
        if (v.sample) {
          dryL += a * v.amp * v.left
          dryR += a * v.amp * v.right
        } else {
          const x = a + (v.table[index + 1] - a) * (v.phase - index)
          const signal = x * v.amp * Math.min(1, v.age / v.attack)
          voiceL += signal * v.left
          voiceR += signal * v.right
        }
        v.amp *= ++v.age < v.duration ? v.decay : v.release
        v.phase += v.increment
        if (!v.sample && v.phase >= wrap) v.phase -= wrap
        if (v.sample && v.phase >= v.table.length) v.amp = 0
      }
      const pos = this.delayPos
      const wetL = this.delayL[pos], wetR = this.delayR[pos]
      this.delayL[pos] = voiceR * .26 + wetR * .4
      this.delayR[pos] = voiceL * .26 + wetL * .4
      this.delayPos = (pos + 1) % this.delayL.length
      const pump = Math.min(1, ++this.kickAge / frames * .59)
      this.seed = Math.imul(this.seed, 1664525) + 1013904223 | 0
      this.padLevel += (this.riser - this.padLevel) * .002
      const wind = this.seed / 2147483648 * this.padLevel * .17
      this.droneL += (.024 + .46*this.padLevel) * (wind - this.droneL)
      this.droneR += (.07 + .27*this.padLevel) * (wind - this.droneR)
      const gain = .97 * Math.min(1, (total - frame)/(frames * 12))
      left[i] = gain * (dryL + this.droneL + (.3 + .7*pump) * (voiceL + wetL))
      right[i] = gain * (dryR + this.droneR + (.3 + .7*pump) * (voiceR + wetR))
    }
  }
}
