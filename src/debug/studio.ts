import { applyPreset, domain, domains, parsePreset, preset, schemaVersion, validate } from '../config/domains.ts'
import type { Preset } from '../config/domains.ts'
import { keys, liveKeys, looks, paletteKeys, schema } from '../config/schema.ts'
import type { Key, Quality, State, StateKey } from '../config/schema.ts'
import type { Config } from '../config/runtime.ts'
import { override, parseChanges, adjusted } from './overrides.ts'
import type { Overrides, Mode } from './overrides.ts'
import type { Host } from './host.ts'
import { recall, remember } from './dom.ts'

const draftKey = 'console.v2'

export class Studio {
  host: Host
  saved: Config
  engine: State
  changes: Overrides = {}
  exposureLock: number | null = null
  forced: string | null = null
  dirty = new Set<string>()
  notice: (s: string) => void
  private pending?: Quality
  private timer = 0
  private analyzer = 0
  private autosave = 0
  private unreadable: string | null = null

  constructor(host: Host, notice: (s: string) => void) {
    this.host = host
    this.notice = notice
    this.saved = structuredClone(host.config)
    this.engine = { ...host.state }
    host.override(s => {
      Object.assign(this.engine, s)
      override(s, host.config.curve, this.changes, this.exposureLock)
      if (!this.changes.day) this.engine.day = s.day
    })
  }
  get look() {
    const id = this.forced ?? this.host.read().look
    return Object.hasOwn(looks, id) ? id : 'L00'
  }
  get tier() { return this.pending ?? this.host.state.quality }
  get config(): Config {
    return {
      ...this.host.config,
      defaults: { ...this.host.state, ...this.host.config.tiers[this.tier], quality: this.tier }
    }
  }
  id(k: Key) {
    const kind = schema[k].domain
    return kind === 'tier' ? this.tier : kind === 'look' ? this.look : kind
  }
  base(k: StateKey) {
    const { state, config } = this.host
    const spec = schema[k]
    if (spec.domain === 'look') return config.looks[this.look][k] ?? spec.default
    if (spec.domain === 'tier') return config.tiers[this.tier][k] ?? spec.default
    if (k === 'quality') return this.tier
    if (spec.derived) return this.engine[k]
    return state[k]
  }
  setMode(k: StateKey, mode: Mode) {
    if (mode === 'follow') delete this.changes[k]
    else if (mode === 'offset') this.changes[k] = { mode, value: 0 }
    else {
      const value = this.engine[k]
      const { min, max } = schema[k]
      this.changes[k] = { mode, value: typeof value === 'number' ? Math.max(min, Math.min(max, value)) : String(value) }
    }
    this.saveSoon()
  }
  release() {
    this.changes = {}
    this.force(null)
    this.host.clearCues?.()
    this.saveSoon()
  }
  // Colour audition uses the same overrides as a manual colour edit. Nothing
  // is copied into the Look, the patch, an intensity or the strobe tint.
  palette(id: string | null) {
    if (id !== null && !Object.hasOwn(looks,id)) throw new Error('未知配色')
    for (const k of paletteKeys) {
      if (id===null) delete this.changes[k]
      else this.changes[k]={mode:'manual',value:String(this.host.config.looks[id][k])}
    }
    this.saveSoon()
  }
  force(id: string | null) {
    this.forced = id
    this.host.look(id)
  }
  edit(k: StateKey, v: string | number | boolean) {
    const change = this.changes[k]
    if (change) {
      if (change.mode === 'manual') validate(k,v)
      change.value = v as number | string
      this.saveSoon()
    } else {
      this.apply(parsePreset({ schemaVersion, domain: this.id(k), values: { [k]: v } }))
    }
  }
  bake(id: string) {
    const values: Record<string, unknown> = {}
    for (const k of liveKeys) {
      const change = this.changes[k]
      if (this.id(k) !== id || !change || schema[k].derived) continue
      values[k] = adjusted(k, this.base(k), change)
    }
    if (!Object.keys(values).length) { this.notice('本域没有可写入的覆盖值'); return }
    this.apply(parsePreset({ schemaVersion, domain: id, values }))
    for (const k of liveKeys) if (Object.hasOwn(values,k)) delete this.changes[k]
    this.notice('已将临时覆盖并入本域草稿')
  }
  apply(data: Preset) {
    const { domain: id, values } = data
    const { state, config } = this.host
    const kind = domain(id).kind
    const target = { ...config, defaults: state }
    const { quality, ...other } = values
    // Never leak a half-built quality profile into the running frame.
    applyPreset(target, { ...data, values: other })
    if (values.curve) config.curve = target.curve
    const changed = keys.filter(k => Object.hasOwn(values,k))
    if (changed.some(k => schema[k].effect === 'rebuild') && (kind !== 'tier' || id === this.tier))
      this.rebuild(quality || this.tier)
    if (changed.some(k => schema[k].reanalyze)) {
      clearTimeout(this.analyzer)
      this.analyzer = window.setTimeout(() => this.host.reanalyze(), 140)
    }
    this.dirty.add(id)
    this.saveSoon()
  }
  private rebuild(tier: Quality) {
    this.pending = tier
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => {
      this.pending = undefined
      const target = { quality: tier, ...this.host.config.tiers[tier] }
      if (keys.some(k => k !== 'curve' && k in target && target[k] !== this.host.state[k])) {
        Object.assign(this.host.state, target)
        this.host.rebuild()
      }
    }, 320)
  }
  reset(id: string, subset: Key[] = keys) {
    const data = preset(this.saved, id)
    const complete = Object.keys(data.values).every(k => subset.includes(k as Key))
    // Overrides may exist for derived fields which have no persisted entry.
    for (const k of keys) {
      if (!subset.includes(k)) delete data.values[k]
      else if (k !== 'curve' && this.id(k) === id) delete this.changes[k]
    }
    if (Object.keys(data.values).length) this.apply(data)
    else this.saveSoon()
    if (complete) this.dirty.delete(id)
  }
  resetGroup(groupKeys: Key[]) {
    for (const id of new Set(groupKeys.map(k => this.id(k)))) this.reset(id, groupKeys)
  }
  resetAll() {
    this.release()
    for (const { id } of domains) this.reset(id)
    this.dirty.clear()
    this.flush()
  }
  saveSoon() {
    clearTimeout(this.autosave)
    this.autosave = window.setTimeout(() => this.flush(), 160)
  }
  flush() {
    clearTimeout(this.autosave)
    const config = this.config
    const presets = [...this.dirty].map(id => preset(config, id))
    const draft = presets.length || Object.keys(this.changes).length
      ? JSON.stringify({ schemaVersion, presets, changes: this.changes }) : null
    if (this.unreadable !== null) {
      // pagehide and A/B snapshots must not erase an unreadable draft.
      // Only replace it after a new edit and a successful backup.
      if (!draft) return
      if (!remember(draftKey + '.backup.' + Date.now(), this.unreadable)) {
        this.notice('旧草稿未覆盖，存储空间不足，请导出新参数')
        return
      }
      this.unreadable = null
    }
    if (!remember(draftKey, draft)) this.notice('存储不可用，请导出 JSON')
  }
  restore() {
    const raw = recall(draftKey)
    if (raw === null) return
    try {
      const draft = JSON.parse(raw)
      if (draft.schemaVersion !== schemaVersion || !Array.isArray(draft.presets) ||
          !draft.changes || typeof draft.changes !== 'object' || Array.isArray(draft.changes))
        throw new Error('草稿不兼容')
      const data = (draft.presets as unknown[]).map(parsePreset)
      this.changes = parseChanges(draft.changes)
      for (const p of data) this.apply(p)
      this.notice('已恢复本机草稿')
    } catch {
      this.unreadable = raw
      this.notice('草稿无法读取，已保留原始数据')
    }
  }
  cleanup() {
    clearTimeout(this.timer)
    clearTimeout(this.analyzer)
    this.flush()
  }
}
