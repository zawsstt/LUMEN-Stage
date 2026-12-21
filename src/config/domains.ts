import { schema, presetKeys, looks, tiers } from './schema.ts'
import type { Domain, Key, ValueMap } from './schema.ts'
import type { Config } from './runtime.ts'

export const schemaVersion = 2
export const domains = [
  { id: 'global', label: '全局默认', kind: 'global' },
  ...Object.entries(looks).map(([id, title]) => ({ id, label: id + ' · ' + title, kind: 'look' as const })),
  { id: 'day', label: '昼夜曲线', kind: 'day' },
  { id: 'analysis', label: '分析阈值', kind: 'analysis' },
  { id: 'camera', label: '机位', kind: 'camera' },
  ...tiers.map(id => ({ id, label: '画质 · ' + id, kind: 'tier' as const }))
] satisfies { id: string, label: string, kind: Domain }[]
export type Preset = {
  schemaVersion: number
  domain: string
  values: Partial<ValueMap>
}

export function domain(id: string) {
  const found = domains.find(d => d.id === id)
  if (!found) throw new Error('未知配置域')
  return found
}

function isObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

export function validate(key: Key, value: unknown) {
  const spec = schema[key]
  const inRange = (v: unknown): v is number =>
    typeof v === 'number' && Number.isFinite(v) && v >= spec.min && v <= spec.max
  let valid: boolean
  switch (spec.kind) {
    // One decimal feed ID per physical panel. "0" releases that address.
    case 'patch': valid = typeof value==='string' && value.length===spec.default.length &&
      [...value].every(c=>inRange(c.charCodeAt(0)-48)); break
    case 'color': valid = typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value); break
    case 'boolean': valid = typeof value === 'boolean' && Number(value) >= spec.min; break
    case 'enum': valid = spec.choices.some(v => v === value); break
    case 'curve': valid = Array.isArray(value) && value.length === spec.default.length && value.every(inRange); break
    case 'number':
      valid = inRange(value) && (spec.step < 1 || Number.isInteger(value)) &&
        (!('choices' in spec) || spec.choices.includes(value))
  }
  if (!valid) throw new Error(spec.label + ' 超出有效范围')
}

// v1 accepted {version:1, domain:"look:L02", params:{color:..., intensity:...}}.
function migrate(doc: Record<string, unknown>) {
  if ((doc.schemaVersion ?? doc.version) !== 1) return doc
  const values = doc.values ?? doc.params ?? doc.data
  if (!isObject(values)) throw new Error('旧版预设缺少参数')
  const map: Record<string,string> = {
    color: 'primary', intensity: 'led', laserMinHeight: 'laserHeight',
    maxParticles: 'particleCap', masterLimiter: 'limiter', daylight: 'curve'
  }
  return {
    schemaVersion,
    domain: String(doc.domain).replace(/^(look|tier):/, ''),
    values: Object.fromEntries(Object.entries(values).map(([k,v]) =>
      [Object.hasOwn(map,k) ? map[k] : k, v]))
  }
}

// Pick known fields in schema order. Never merge untrusted JSON objects into app state.
export function parsePreset(doc: unknown): Preset {
  if (!isObject(doc)) throw new Error('预设格式有误')
  const data = migrate(doc)
  if (data.schemaVersion !== schemaVersion) throw new Error('不支持的预设版本')
  if (typeof data.domain !== 'string' || !isObject(data.values)) throw new Error('缺少配置域或数值')
  const { id, kind } = domain(data.domain)
  const values: Partial<ValueMap> = {}
  // Older day presets may also contain a stale, sampled light level.
  // Only the curve is authoritative, so discard any derived fields.
  for (const k of presetKeys) {
    if (!Object.hasOwn(data.values,k)) continue
    const v = data.values[k]
    validate(k, v)
    if (schema[k].domain === kind) Object.assign(values, { [k]: structuredClone(v) })
  }
  if (!Object.keys(values).length) {
    if (kind === 'day' && Object.hasOwn(data.values,'day')) throw new Error('日照由曲线计算，请提供日照曲线')
    throw new Error('预设中没有对应参数')
  }
  return { schemaVersion, domain: id, values }
}

export function preset(cfg: Config, id: string): Preset {
  const { kind } = domain(id)
  const fields = kind === 'look' ? cfg.looks[id] : kind === 'tier' ? cfg.tiers[id] : cfg.defaults
  const values = Object.fromEntries(presetKeys.filter(k => schema[k].domain === kind)
    .map(k => [k, k === 'curve' ? cfg.curve : fields[k]]))
  return parsePreset({ schemaVersion, domain: id, values })
}

export function applyPreset(cfg: Config, { domain: id, values }: Preset) {
  const { kind } = domain(id)
  if (kind === 'look') Object.assign(cfg.looks[id], values)
  else if (kind === 'tier') Object.assign(cfg.tiers[id], values)
  else {
    const { curve, ...state } = values
    Object.assign(cfg.defaults, state)
    if (curve) cfg.curve = curve.slice()
  }
}

export function serialize(data: Preset) {
  return JSON.stringify(parsePreset(data), null, 2) + '\n'
}
