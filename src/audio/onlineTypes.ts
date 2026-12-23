export type AudioFormat = 'flac' | 'wav' | 'mp3' | 'm4a' | 'ogg' | 'opus'
export interface OnlineFile {
  url: string
  local?: File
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
  /** Only recording-matched candidates with loopback tickets may be retried. */
  guest?: 'netease' | 'qq' | 'kugou'
  alternates?: OnlineSong[]
}

// A catalog entry is intentionally not an OnlineSong. No media is implied.
export interface CatalogHit {
  id: string
  title: string
  artist: string
  page: string
  source: string
  duration: number
  album?: string
  isrc?: string
}
