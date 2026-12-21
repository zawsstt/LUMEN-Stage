import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { source } from '../src/config/source.ts'
import { schema, keys, liveKeys, groups, tiers, paletteKeys } from '../src/config/schema.ts'
import { parsePreset, serialize, preset, domains, validate } from '../src/config/domains.ts'
import { localRequest, persist, resolveSource } from '../dev/presets.ts'
import { daylight } from '../src/config/runtime.ts'
import type { State } from '../src/config/runtime.ts'
import { Studio } from '../src/debug/studio.ts'
import { override, adjusted, parseChanges } from '../src/debug/overrides.ts'

test('schema covers all eight modules and all persistent fields belong to a domain', () => {
  assert.deepEqual(new Set(keys.map(k => schema[k].group)),new Set(groups))
  const covered = new Set<string>()
  for (const d of domains) {
    const values = preset(source,d.id)
    for (const key of Object.keys(values.values)) covered.add(key)
    assert.deepEqual(parsePreset(JSON.parse(serialize(values))),values)
  }
  assert.deepEqual(covered,new Set(keys.filter(k => !schema[k].derived)))
  assert.deepEqual([...tiers], Object.keys(source.tiers))
  assert.equal(Object.keys(source.looks).length,13)
  for (const k of keys) validate(k, schema[k].default)
})

function mountStudio() {
  const config = structuredClone(source)
  const state = { ...config.defaults }
  let submit!: (s: State) => void
  const noop = () => {}
  const studio = new Studio({
    config, state, canvas: {} as HTMLCanvasElement,
    read: () => ({ fps:60, ms:16, particles:0, drift:0, bar:1, section:'intro',
      look:'L02', frozen:false, exposure:state.exposure }),
    override: fn => { submit = fn }, trigger:noop, look:noop, freeze:noop, lockCamera:noop,
    blockInput:noop, rebuild:noop, reanalyze:noop, capture:async () => { throw new Error('unused') }
  },noop)
  studio.saveSoon = noop
  const render = (values: Partial<State> = {}) => {
    const output = { ...state, ...values }
    output.day = daylight(config.curve,output.hour)
    submit(output)
    return output
  }
  return { studio, render }
}

test('audition swaps only palette colours, respects A/B inputs, and bakes only when requested', () => {
  const {studio,render}=mountStudio()
  const look=structuredClone(studio.host.config.looks.L02)
  const borrowed=studio.host.config.looks.L08
  const before=structuredClone(studio.host.config)
  assert.deepEqual(paletteKeys,['primary','secondary','accent','reply'])
  studio.setMode('strobeColor','manual')
  studio.edit('strobeColor','#82b9ff')
  studio.setMode('pattern','manual')
  studio.edit('pattern',11)
  const original=render(look)
  studio.palette('L08')
  assert.deepEqual(render(look),{...original,...Object.fromEntries(paletteKeys.map(k=>[k,borrowed[k]]))})
  assert.deepEqual(studio.host.config,before)
  assert.equal(studio.dirty.size,0)
  studio.palette(null)
  assert.deepEqual(render(look),original)
  studio.release()
  assert.deepEqual(studio.changes,{})
  assert.equal(render(look).pattern,2)
  assert.equal(render(look).strobeColor,'#ffffff')
  studio.palette('L08')
  studio.bake('L02')
  assert.equal(studio.host.config.looks.L02.pattern,2)
  for(const k of paletteKeys) assert.equal(studio.host.config.looks.L02[k],borrowed[k])
  assert.deepEqual(studio.host.config.looks.L08,before.looks.L08)
  assert.deepEqual(studio.changes,{})
  studio.reset('L02')
  assert.deepEqual(studio.host.config,before)
  assert.throws(()=>studio.palette('missing'))
})

test('selecting a relative override is neutral even for positive absolute minima', () => {
  const { studio, render } = mountStudio()
  const exposure = 1.104
  const before = render({ exposure })
  for (const k of liveKeys) {
    studio.setMode(k,'offset')
    assert.equal(studio.changes[k]?.value,0)
  }
  assert.deepEqual(render({ exposure }),before)
  studio.edit('exposure',-.1)
  assert.equal(render({ exposure }).exposure, exposure-.1)
})

test('daylight presets persist the curve, while temporary sun overrides reset by domain', () => {
  const { studio, render } = mountStudio()
  const curve = Array(8).fill(.45)
  const old = parsePreset({ schemaVersion:2, domain:'day', values:{ day: .91, curve } })
  assert.deepEqual(old.values,{ curve })
  assert.throws(() => parsePreset({ schemaVersion:2,domain:'day',values:{ day:.8 } }),/曲线/)
  studio.apply(old)
  assert.equal(render().day,.45)
  studio.setMode('day','manual')
  studio.edit('day',.76)
  assert.equal(render().day,.76)
  studio.setMode('day','offset')
  studio.edit('day',.1)
  assert.equal(render().day,.45 + .1)
  const values = preset(studio.config,'day').values
  assert.ok(!Object.hasOwn(values,'day'))
  assert.deepEqual(values.curve,curve)
  studio.setMode('led','manual')
  studio.reset('day')
  assert.equal(studio.changes.day,undefined)
  assert.ok(studio.changes.led)
  assert.deepEqual(studio.config.curve,source.curve)
  studio.setMode('hour','manual')
  studio.edit('hour',12)
  assert.equal(render().day,1)
  assert.equal(studio.base('day'),1)
  studio.setMode('day','manual')
  assert.equal(render().day,1)
  studio.resetGroup(['day'])
  assert.equal(studio.changes.day,undefined)
  assert.ok(studio.changes.hour)
})

test('unreadable drafts survive pagehide and are backed up before editing', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const store = new Map<string,string>()
  let writable = true
  Object.defineProperty(globalThis,'localStorage',{configurable:true, value:{
    getItem:(key:string) => store.get(key) ?? null,
    setItem:(key:string,value:string) => {
      if (!writable) throw new Error('quota')
      store.set(key,value)
    },
    removeItem:(key:string) => store.delete(key)
  }})
  t.after(() => {
    if (original) Object.defineProperty(globalThis,'localStorage',original)
    else Reflect.deleteProperty(globalThis,'localStorage')
  })
  const key = 'festival.console.v2'
  for (const raw of ['', '{', '{"schemaVersion":99}', '{"schemaVersion":2,"presets":[],"changes":"invalid"}']) {
    store.clear()
    store.set(key,raw)
    const { studio } = mountStudio()
    studio.restore()
    studio.flush()
    studio.cleanup()
    assert.equal(store.get(key),raw)
    assert.equal(store.size,1)
    studio.setMode('exposure','offset')
    writable = false
    studio.flush()
    assert.equal(store.get(key),raw)
    writable = true
    studio.flush()
    assert.equal(JSON.parse(store.get(key)!).changes.exposure.value,0)
    assert.ok([...store].some(([k,v]) => k.startsWith(key+'.backup.') && v === raw))
  }
})

test('output safety bounds are enforced, HDR and off-grid values round-trip', () => {
  for (const v of [NaN, Infinity, -1, 5.5, {}, null, '1']) assert.throws(() => validate('led',v))
  for (const v of [4.99, -1]) assert.throws(() => validate('laserHeight',v))
  assert.throws(() => validate('limiter',false))
  assert.throws(() => validate('primary','#zzzzzz'))
  assert.throws(() => validate('curve',[]))
  assert.throws(() => parsePreset({schemaVersion:2,domain:'L02',values:{limiter:false,led:1}}))
  assert.throws(() => parsePreset({schemaVersion:9,domain:'global',values:{volume:1}}))
  assert.equal(parsePreset({schemaVersion:2,domain:'L02',values:{led:4.112}}).values.led,4.112)
})

test('older docs are migrated, unknown keys are discarded, output ordering is fixed', () => {
  const old = parsePreset({version:1,domain:'look:L01',params:{ intensity:2,color:'#001122',unknown:123 }})
  assert.deepEqual(old,{schemaVersion:2,domain:'L01',values:{primary:'#001122',led:2}})
  assert.equal(serialize(old),serialize({...old,values:{led:2,primary:'#001122'}}))
})

test('single override composes against each incoming frame and leaves templates intact', () => {
  const { curve, defaults } = source
  const frame = { ...defaults, led:2.5, laser:.4, hour:23, primary:'#ff0000' }
  const changes = parseChanges({
    led:{mode:'offset',value:4},
    hour:{mode:'offset',value:13},
    laser:{mode:'manual',value:3},
    primary:{mode:'offset',value:120}
  })
  override(frame,curve,changes,.8)
  assert.equal(frame.led,5)
  assert.equal(frame.laser,3)
  assert.equal(frame.primary,'#00ff00')
  assert.equal(frame.hour,12)
  assert.equal(frame.day,daylight(curve,12))
  assert.equal(frame.autoExposure,false)
  assert.equal(frame.exposure,.8)
  const next = { ...defaults }
  override(next,curve,{},null)
  assert.deepEqual(next,defaults)
  for (const k of liveKeys) {
    const x = defaults[k]
    assert.equal(adjusted(k,x,{ mode:'offset',value:0 }),x)
  }
  assert.throws(() => parseChanges({ led:{ mode:'manual',value:99 } }))
  assert.throws(() => parseChanges({ fog:{ mode:'offset',value:Infinity } }))
})

test('write endpoint accepts only same-origin loopback requests with JSON intent', () => {
  function request(origin: string, host: string, intent='1') {
    return localRequest({headers:{origin,host,'content-type':'application/json','x-preset-write':intent}})
  }
  assert.ok(request('http://localhost:5173','localhost:5173'))
  assert.ok(request('http://127.0.0.1:5173','127.0.0.1:5173'))
  assert.ok(!request('http://localhost:5174','localhost:5173'))
  assert.ok(!request('http://localhost:5173','localhost:5173',''))
  assert.ok(!request('http://bad.localhost:5173','bad.localhost:5173'))
})

test('allowlist persistence merges a single domain; no writes to arbitrary paths', async t => {
  const root = await mkdtemp(path.join(tmpdir(),'festival-unit-'))
  t.after(() => rm(root,{ recursive:true,force:true }))
  const dir = path.join(root,'src/config/presets')
  await mkdir(dir,{recursive:true})
  const doc = preset(source,'L02')
  doc.values.led = 4
  await assert.rejects(persist(root,'../../evil',doc))
  await assert.rejects(persist(root,'L03',doc))
  await persist(root,'L02',doc)
  assert.equal(await readFile(path.join(dir,'L02.json'),'utf8'), serialize(doc))
  const result = await resolveSource(root)
  assert.equal(result.looks.L02.led,4)
  assert.equal(result.looks.L03.led,source.looks.L03.led)
  assert.ok(!JSON.stringify(result).includes('渲染与后处理'))
})
