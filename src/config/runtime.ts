import { source } from './source.ts'
import type { State } from './schema.ts'

export type { State, Quality } from './schema.ts'
export type Config = {
  defaults: State
  looks: Record<string, Partial<State>>
  tiers: Record<string, Partial<State>>
  curve: number[]
}

export const config: Config = source

export function daylight(curve: number[], hour: number) {
  const x = ((hour % 24 + 24) % 24) * curve.length / 24
  const i = Math.floor(x)
  return curve[i] + (curve[(i+1) % curve.length] - curve[i]) * (x - i)
}
