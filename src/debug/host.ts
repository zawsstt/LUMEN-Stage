import type { Config, State } from '../config/runtime.ts'
import type { Sequence } from '../stage/sequence.ts'

export type Cue = 'single' | 'salvo' | 'drop' | 'flame' | 'co2' | 'shutter'

export type Host = {
  config: Config
  state: State
  canvas: HTMLCanvasElement
  readonly sequence?:Readonly<Sequence>
  nudge?:(amount:number,unit:'beat'|'seconds')=>void
  read: () => {
    fps: number, ms: number, particles: number, drift: number,
    bar: number, section: string, look: string, frozen: boolean, exposure: number, time?:number
  }
  override: (fn: (s: State) => void) => void
  trigger: (cue: Cue) => void
  clearCues?: () => void
  look: (id: string | null) => void
  freeze: (on: boolean) => void
  lockCamera: (on: boolean) => void
  blockInput: (on: boolean) => void
  rebuild: () => void
  reanalyze: () => void
  capture: () => Promise<HTMLCanvasElement>
}
