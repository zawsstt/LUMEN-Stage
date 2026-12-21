import { Orchestra } from './synth.ts'
import type { Score } from './types.ts'

declare const sampleRate: number, currentFrame: number
declare class AudioWorkletProcessor { port: MessagePort }
declare function registerProcessor(name: string, processor: typeof AudioWorkletProcessor): void

class LiveSet extends AudioWorkletProcessor {
  private synth?: Orchestra
  private origin = 0
  private stopAt = Infinity
  private end = Infinity
  constructor() {
    super()
    this.port.onmessage = ({data}) => {
      if ('stop' in data) {
        this.stopAt = data.stop * sampleRate
        return
      }
      const score: Score = data.score
      this.synth = new Orchestra(score, sampleRate)
      this.origin = Math.round(data.at * sampleRate)
      this.end = this.origin + score.bars * 240 / score.bpm * sampleRate
    }
  }
  process(_: unknown, outputs: Float32Array[][]) {
    if (currentFrame >= this.stopAt || currentFrame >= this.end) return false
    if (this.synth) this.synth.render(outputs[0][0], outputs[0][1], currentFrame - this.origin)
    return true
  }
}
registerProcessor('live-set', LiveSet)
