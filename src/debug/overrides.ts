import { liveKeys, schema } from '../config/schema.ts'
import type { StateKey, State } from '../config/schema.ts'
import { validate } from '../config/domains.ts'
import { daylight } from '../config/runtime.ts'

export type Mode = 'follow' | 'manual' | 'offset'
export type Change = { mode: Exclude<Mode, 'follow'>, value: string | number }
export type Overrides = Partial<Record<StateKey, Change>>

export function limits(k: StateKey) {
  const s = schema[k]
  const span = s.kind === 'color' ? 180 : s.max - s.min
  return { min: -span, max: span, step: s.step }
}

export function parseChanges(input: Overrides) {
  const changes: Overrides = {}
  for (const k of liveKeys) {
    const change = input[k]
    if (!change) continue
    const { mode, value } = change
    if (mode === 'manual') validate(k, value)
    else if (mode !== 'offset' || !Number.isFinite(value) || Math.abs(Number(value)) > limits(k).max) {
      throw new Error('覆盖值无效')
    }
    changes[k] = { mode, value }
  }
  return changes
}

// Hue rotation in sRGB, leaving saturation and lightness unchanged.
function hue(hex: string, degrees: number) {
  const n = parseInt(hex.slice(1), 16)
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255
  const min = Math.min(r,g,b), max = Math.max(r,g,b), c = max - min
  if (!c) return hex
  const h = max === r ? (g-b)/c : max === g ? 2 + (b-r)/c : 4 + (r-g)/c
  const angle = (h + degrees / 60 + 6) % 6
  const channel = (offset: number) => {
    const k = (angle + offset) % 6
    return Math.round(max - c*Math.max(0,Math.min(k,4-k,1)))
  }
  return '#' + ((channel(5) << 16) | (channel(3) << 8) | channel(1)).toString(16).padStart(6,'0')
}

export function adjusted(k: StateKey, base: State[StateKey], change: Change) {
  if (change.mode === 'manual') return change.value
  const spec = schema[k]
  const delta = Number(change.value)
  if (spec.kind === 'color') return hue(String(base), delta)
  if (k === 'hour') return (Number(base) + delta + 24) % 24
  return Math.min(spec.max, Math.max(spec.min, Number(base) + delta))
}

// The sole frame hook. The caller owns the transient output, never a Look template.
export function override(s: State, curve: number[], changes: Overrides, exposureLock: number | null) {
  for (const k of liveKeys) {
    const change = changes[k]
    if (!change || (change.mode === 'offset' && change.value === 0)) continue
    ;(s as Record<string, unknown>)[k] = adjusted(k, s[k], change)
    if (k === 'hour') s.day = daylight(curve, s.hour)
  }
  if (exposureLock !== null) {
    s.autoExposure = false
    s.exposure = exposureLock
  }
}
