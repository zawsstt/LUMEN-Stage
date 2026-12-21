import { extract } from './features.ts'
import { appendMono, targetRate } from './mono.ts'

let mono: Float32Array
let written=0
self.onmessage = ({data}) => {
  try {
    if (!mono) mono=new Float32Array(Math.round(data.duration*targetRate))
    const channels:Float32Array[]=data.channels
    written+=appendMono(mono,written,channels,data.frames,data.rate)
    if (data.last) {
      const result = extract(mono,targetRate,p => self.postMessage({progress:p}))
      result.duration=data.duration
      self.postMessage({result})
    } else {
      self.postMessage({channels},{transfer:channels.map(c=>c.buffer)})
    }
  } catch {
    self.postMessage({error:true})
  }
}
