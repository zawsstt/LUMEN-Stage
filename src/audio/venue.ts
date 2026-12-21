import type { SoundEffect } from './types.ts'

// Effects are synthesized off the render thread at entry. If a cue arrives
// before its buffer is ready, use a very short burst instead of stalling a frame.
function burst(ctx: AudioContext) {
  const buffer = ctx.createBuffer(1,4096,ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let seed=327
  for (let i=0;i<data.length;i++) {
    seed = Math.imul(seed,1664525) + 1013904223 | 0
    data[i] = seed/2147483648 * (1-i/data.length)**3
  }
  return buffer
}

function room(ctx: AudioContext) {
  const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * .72), ctx.sampleRate)
  let seed=81
  for (let c = 0; c < 2; c++) {
    const data = ir.getChannelData(c)
    for (let i = Math.round(.032 * ctx.sampleRate); i < data.length; i++) {
      seed = Math.imul(seed,1664525) + 1013904223 | 0
      data[i] = seed/2147483648 * Math.exp(-9*i/ctx.sampleRate)
    }
  }
  return ir
}

const ramp = (value: AudioParam, target: number, t: number) => value.setTargetAtTime(target, t, .046)
export class Venue {
  readonly input: GainNode
  readonly meter: AnalyserNode
  private ctx: AudioContext
  private music: GainNode
  private volume: GainNode
  private spatialBus: GainNode
  private dryBus: GainNode
  private filter: BiquadFilterNode
  private towers: GainNode[] = []
  private impulse = new Map<SoundEffect,AudioBuffer>()
  private effects = new Set<AudioBufferSourceNode>()
  private spatial = true
  private x = 0
  private z = 0
  private y = 0
  private yaw = 0

  constructor(ctx: AudioContext) {
    this.ctx = ctx
    this.input = ctx.createGain()
    this.meter = ctx.createAnalyser()
    this.meter.fftSize = 2048
    this.meter.smoothingTimeConstant = .54
    this.meter.minDecibels = -86
    this.meter.maxDecibels = -17
    this.input.connect(this.meter)
    this.filter = ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.Q.value = -.5
    this.filter.frequency.value = 18500
    this.music = ctx.createGain()
    this.dryBus = ctx.createGain()
    this.spatialBus = ctx.createGain()
    this.spatialBus.gain.value = .4
    this.dryBus.gain.value = .72
    this.meter.connect(this.filter)
    this.filter.connect(this.dryBus).connect(this.music)
    // A stereo dry field is retained to preserve the score's hard-panned layers.
    const split = ctx.createChannelSplitter(2)
    this.filter.channelCount = 2
    this.filter.channelCountMode = 'explicit'
    this.filter.connect(split)
    for (const side of [-1, 1]) {
      for (const depth of [0, 70]) {
        const source = ctx.createPanner()
        source.panningModel = 'HRTF'
        source.distanceModel = 'inverse'
        source.refDistance = 45
        source.rolloffFactor = .28
        source.positionX.value = side * (depth ? 40 : 19)
        source.positionY.value = depth ? 8 : 15
        source.positionZ.value = depth
        const gain = ctx.createGain()
        gain.gain.value = depth ? .17 : .78
        split.connect(source, side < 0 ? 0 : 1)
        source.connect(gain).connect(this.spatialBus)
        this.towers.push(gain)
      }
    }
    this.spatialBus.connect(this.music)
    this.volume = ctx.createGain()
    this.volume.gain.value = 0
    const reverb = ctx.createConvolver()
    reverb.buffer = room(ctx)
    const wet = ctx.createGain()
    wet.gain.value = .11
    this.music.connect(reverb).connect(wet).connect(this.volume)
    this.music.connect(this.volume)
    // Every source passes through the master. No mix or settings object gets
    // a reference to its bypass. A final fixed ceiling catches overshoots.
    const master = ctx.createDynamicsCompressor()
    master.threshold.value = -6
    master.knee.value = 2
    master.ratio.value = 20
    master.attack.value = .002
    master.release.value = .14
    const ceiling = ctx.createWaveShaper()
    ceiling.curve = Float32Array.from({length:2049}, (_,i) => Math.min(.96,Math.max(-.96,i/1024-1)))
    this.volume.connect(master).connect(ceiling).connect(ctx.destination)
    try {
      const worker = new Worker(new URL('./effects.worker.ts',import.meta.url),{type:'module'})
      worker.onmessage = ({data}) => {
        if (data.done) { worker.terminate(); return }
        const buffer=ctx.createBuffer(1,data.samples.length,ctx.sampleRate)
        buffer.copyToChannel(data.samples,0)
        this.impulse.set(data.type,buffer)
      }
      worker.onerror = () => worker.terminate()
      worker.postMessage(ctx.sampleRate)
    } catch {
      // Embedded hosts may disable workers. Sound cues still have a fallback.
    }
  }

  configure(volume: number, spatial: boolean) {
    const now = this.ctx.currentTime
    ramp(this.volume.gain, Math.max(0,Math.min(1,volume)), now)
    if (this.spatial === spatial) return
    this.spatial = spatial
    ramp(this.spatialBus.gain, spatial ? .4 : 0, now)
    ramp(this.dryBus.gain, spatial ? .72 : 1, now)
    this.updateField()
  }

  private updateField() {
    const now = this.ctx.currentTime
    const delayTower = Math.max(.06, Math.min(.68, (this.z-24) / 120))
    this.towers.forEach((g,i) => ramp(g.gain, i % 2 ? delayTower : 1-delayTower, now))
    const d = Math.hypot(this.x,this.z,this.y)
    const cutoff = Math.max(4100, 20300 - 76*d) * (this.z < -5 ? .45 : 1)
    ramp(this.filter.frequency, this.spatial ? cutoff : 20000, now)
  }

  setListener(x: number, y: number, z: number, yaw: number) {
    if (Math.abs(this.x-x)+Math.abs(this.y-y)+Math.abs(this.z-z) < .03 && Math.abs(this.yaw-yaw) < .001) return
    this.x=x
    this.y=y
    this.z=z
    this.yaw=yaw
    const l = this.ctx.listener
    const now = this.ctx.currentTime
    if (l.positionX) {
      ramp(l.positionX,x,now)
      ramp(l.positionY,y,now)
      ramp(l.positionZ,z,now)
      ramp(l.forwardX,-Math.sin(yaw),now)
      ramp(l.forwardZ,-Math.cos(yaw),now)
    } else {
      l.setPosition(x,y,z)
      l.setOrientation(-Math.sin(yaw),0,-Math.cos(yaw),0,1,0)
    }
    this.updateField()
  }

  effect(type: SoundEffect, distance: number) {
    let buffer = this.impulse.get(type)
    if (!buffer) {
      buffer = burst(this.ctx)
      this.impulse.set(type, buffer)
    }
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    const gain = this.ctx.createGain()
    gain.gain.value = {firework:.55, flame:.48, cheer:.42, co2:.23, step:.14}[type] / (1+distance/240)
    const panner = this.ctx.createStereoPanner()
    const angle = Math.atan2(this.x,this.z)
    panner.pan.value = this.spatial && type !== 'step' ? Math.sin(this.yaw-angle)*.68 : 0
    source.connect(gain).connect(panner).connect(this.music)
    this.effects.add(source)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      panner.disconnect()
      this.effects.delete(source)
    }
    source.start(this.ctx.currentTime + Math.max(0,distance)/343)
  }

  clearEffects() {
    for (const effect of this.effects) effect.stop()
    this.effects.clear()
  }
}
