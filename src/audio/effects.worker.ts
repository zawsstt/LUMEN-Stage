import type { SoundEffect } from './types.ts'

const tau = 2 * Math.PI

function randomSource(seed: number) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    return seed / 2147483648
  }
}

function renderEffect(rate: number, type: SoundEffect) {
  const duration = { firework: 3.2, flame: 1.1, co2: 1.45, cheer: 3.6, step: .21 }[type]
  const samples = new Float32Array(Math.floor(duration * rate))
  const rand = randomSource(79)
  let low = 0, mid = 0, last = 0, crackle = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    const x = rand()
    low += .026 * (x - low)
    mid += .22 * (x - mid)
    const air = x - last
    last = x
    let s = 0
    if (type === 'firework') {
      const body = Math.sin(tau * (39*t + 2.1*(1-Math.exp(-t*42))))
      if (t > .17 && rand() > .998) crackle = .19
      s = (.8 * body + mid) * Math.exp(-7*t) + low * 3.3 * Math.exp(-1.58*t)
        + x * (Math.exp(-120*t) + crackle)
      crackle *= .994
    } else if (type === 'flame') {
      s = (3*low + .5*mid) * Math.min(1, t*60) * Math.exp(-4.8*t)
    } else if (type === 'co2') {
      s = (.28*air + .7*mid) * Math.min(1,t*50) * Math.exp(-5*Math.max(0, t-.3))
    } else if (type === 'cheer') {
      s = .47*(mid-low)
    } else {
      s = (low*2 + .35*x) * Math.exp(-32*t)
    }
    samples[i] = s * Math.min(1, (duration-t)*18)
  }
  if (type === 'cheer') {
    // Independent glissandi cluster into a distant crowd swell. The two higher
    // voices have a narrow formant like a whistle.
    for (let v = 0; v < 53; v++) {
      let phase = 0
      const start = .28 * (rand()+1)
      const f0 = v < 2 ? 1690+rand()*190 : 413+rand()*219
      const length = 1.2 + .6*rand()
      const shift = .23 * rand()
      for (let j = 0; j < length*rate; j++) {
        const f = j / (length * rate)
        phase += tau * f0 * (1 + .27*Math.sin(Math.PI*f)+shift*f) / rate
        const i = j + Math.floor(start*rate)
        samples[i] += (.025*Math.sin(phase)+.011*Math.sin(phase*2)) * Math.sin(Math.PI*f)
      }
    }
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate
      samples[i] *= Math.min(1, 5*t) * Math.exp(-Math.max(0,t-1.1)*1.5)
    }
  }
  return samples
}

self.onmessage = ({data:rate}) => {
  for (const type of ['step','firework','flame','co2','cheer'] as const) {
    const samples=renderEffect(rate,type)
    self.postMessage({type,samples},{transfer:[samples.buffer]})
  }
  self.postMessage({done:true})
}
