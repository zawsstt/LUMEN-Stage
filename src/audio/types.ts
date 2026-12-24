export type SectionType = 'intro' | 'verse' | 'breakdown' | 'build' | 'drop' | 'outro'
export type Gesture = 'spread'|'opening'|'reply'|'orbit'|'split'|'pools'|'solo'|'waves'
  |'rake'|'alternate'|'petals'|'stagger'
export type Voice = 'kick'|'snare'|'note'|'rest'
export type BarCue = { gesture:Gesture; voice:Voice }
export interface Section {
  t: number; type: SectionType; e: number; look: string
  visual?: {look:string; motif:string; bars:BarCue[]; voice:Voice}
  pinned?:boolean
}
export const shellForms=['palm','split','rings','crown','peony','fan','willow'] as const
export type ShellForm=typeof shellForms[number]
export interface Drop { t: number; score: number; fireworks: boolean; form?:ShellForm }

// Time (s) and strength interleaved, ordered by attack time. Note values carry
// a scale degree for the built-in scores and a spectral register for local music.
export interface Accents { kick:number[]; snare:number[]; hat:number[]; note:number[] }
export type Staging = 'scenic'|'mixed'|'sweep'

export interface Track {
  id: string
  title: string
  artist: string
  genre: string
  bpm: number
  duration: number
  offset: number
  waveform: number[]
  sections: Section[]
  drops: Drop[]
  accents?: Accents
  rhythm?: number[]
  arrangement?: { index:number; count:number; name:string }
  staging?: Staging
}

export interface AudioSettings {
  volume: number
  spatial: boolean
  dropThreshold: number
  buildThreshold: number
  micGain: number
  micThreshold: number
  limiter: boolean
}

export type SoundEffect = 'firework' | 'flame' | 'co2' | 'cheer' | 'step'

export interface Score {
  id: string
  title: string
  artist: string
  aliases: string
  genre: string
  bpm: number
  tonic: number
  voice: 'glass' | 'brass' | 'silk' | 'acid'
  roots: number[]
  /** Lead in minor scale degrees. -1 denotes a rest. */
  hook: number[]
  /** Cue tuples: absolute bar, section, Look, intensity. */
  cues: [number, SectionType, string, number][]
  bars: number
  pyro: Partial<Record<number,ShellForm>>
}
