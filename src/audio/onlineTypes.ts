export type AudioFormat = 'flac' | 'wav' | 'mp3' | 'm4a' | 'ogg' | 'opus'
export interface OnlineFile {
  url: string
  format: AudioFormat
  size: number
  /** Bit depth and sample rate, if verified by the provider. */
  bits?: number
  rate?: number
}

export interface OnlineSong {
  id: string
  title: string
  artist: string
  license: string
  page: string
  source: string
  duration: number
  files: OnlineFile[]
  /** In-memory only, for refreshing expired loopback download tickets. */
  search?: string
}
