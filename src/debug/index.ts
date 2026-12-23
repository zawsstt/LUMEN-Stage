import { looks } from '../config/schema.ts'
import { deskRoute } from '../stage/program.ts'
import type { Host, Cue } from './host.ts'
import { button, dock, element, row, shortcuts, options } from './dom.ts'
import { Studio } from './studio.ts'
import { controls } from './controls.ts'
import { files } from './files.ts'
import { comparison } from './compare.ts'
import './desk.css'

export type { Host } from './host.ts'

const cues: [Cue,string][] = [
  ['single','单发'], ['salvo','齐射'], ['drop','Drop'], ['flame','火焰'], ['co2','CO₂']
]

export function install(host: Host) {
  const abort = new AbortController()
  const { signal } = abort
  const root = element('div','mixdesk')
  const sheet = element('aside','desk-sheet')
  sheet.setAttribute('aria-label','演出调校')
  sheet.hidden = true
  const handle = button('',() => {},'演出调校 · 拖动调整位置')
  handle.className = 'desk-handle'
  handle.setAttribute('aria-label','演出调校')
  handle.setAttribute('aria-expanded','false')
  handle.innerHTML = '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 2v16M10 2v16M16 2v16"/><path d="M4 5v4M10 11v4M16 7v4" stroke-width="4"/></svg>'
  root.append(handle,sheet)
  document.body.append(root)
  let messageTimer = 0
  const status = element('output','desk-status')
  status.setAttribute('aria-live','polite')
  const studio:Studio = new Studio({
    ...host,
    override: apply => host.override(s=>{
      apply(s)
      deskRoute(s,!!studio.forced,studio.changes)
    })
  }, text => {
    status.textContent = text
    clearTimeout(messageTimer)
    messageTimer = window.setTimeout(() => { status.textContent = '' }, 3400)
  })
  const compare = comparison(studio,root,signal,() => { if (!sheet.hidden) toggle() })
  studio.restore()
  const header = element('div','desk-header')
  const title = element('strong','','现场调校')
  const badge = element('code')
  const close = button('×', () => toggle(),'收起调校面板')
  header.append(title,badge,close)
  const monitor = element('div','desk-meters')
  const metrics = ['FPS','帧时','粒子','画面领先','小节','段落'].map(label => {
    const meter = element('div')
    const value = element('b')
    if(label==='画面领先')meter.title='提交画面时与音频游标的估计差值，负值表示滞后'
    meter.append(element('span','',label),value)
    monitor.append(meter)
    return value
  })
  function read() {
    if (sheet.hidden) return
    const r = host.read()
    const values = [Math.round(r.fps),r.ms.toFixed(1)+'ms',r.particles.toLocaleString(),
      (r.drift>0?'+':'')+r.drift.toFixed(Math.abs(r.drift)<10?1:0)+'ms',r.bar,r.section]
    metrics.forEach((v,i) => v.textContent = String(values[i]))
    const overrides=Object.keys(studio.changes).length
    badge.textContent = r.look + (studio.dirty.size ? ' · 草稿' : '') + (overrides?' · 覆盖 '+overrides:'')
    freeze.textContent = r.frozen ? '解冻' : '冻结演出'
    steps.hidden = !r.frozen || compare.split || !host.nudge
    cursor.textContent = (r.time??0).toFixed(3)+'s'
    freeze.classList.toggle('active',r.frozen)
    freeze.disabled = compare.split
    if (!root.classList.contains('desk-in-a')) refresh()
  }
  const look = options<string>([['','跟随当前 Look'],...Object.entries(looks).map(
    ([id,label]):[string,string] => [id, id + ' · ' + label])], id => {
    studio.force(id || null)
    presets.choose(studio.look)
    refresh()
  })
  look.setAttribute('aria-label','指定 Look')
  const release = button('交回引擎', () => {
    studio.release()
    refresh()
    studio.notice('全部临时覆盖已解除')
  })
  const freeze = button('冻结演出', () => {
    host.freeze(!host.read().frozen)
    read()
  })
  const lock = button('锁定时刻', () => {
    studio.setMode('hour', studio.changes.hour?.mode === 'manual' ? 'follow' : 'manual')
    refresh()
  })
  const triggers = cues.map(([cue,label]) => button(label, () => host.trigger(cue),
    cue === 'single' || cue === 'salvo' ? label + '烟花' : '模拟 ' + label))
  const shutter=button('试屏闪',()=>host.trigger('shutter'),'测试一次当前屏闪，冻结时再次点击解除')
  const cursor=element('code')
  const nudge=(label:string,value:number,unit:'beat'|'seconds')=>button(label,()=>{
    host.nudge?.(value,unit)
    read()
  },unit==='beat'?'移动一个十六分音符':'移动 20 毫秒')
  const steps=row(nudge('−¼拍',-.25,'beat'),nudge('−20ms',-.02,'seconds'),cursor,
    nudge('+20ms',.02,'seconds'),nudge('+¼拍',.25,'beat'))
  steps.classList.add('desk-nudge')
  const presets = files(studio,refresh)
  const area = element('div','desk-controls')
  const gui = controls(studio,area,presets.choose)
  function refresh() {
    look.value = studio.forced ?? ''
    const manual = studio.changes.hour?.mode === 'manual'
    lock.textContent = manual ? '时刻已锁' : '锁定时刻'
    lock.classList.toggle('active',manual)
    gui.refresh()
  }
  const body = element('div','desk-body')
  body.append(
    row(look,release),row(...triggers),row(lock,freeze,shutter),steps,compare.controls,
    area,presets.node,shortcuts(root,toggle,() => { if (!sheet.hidden) toggle() },signal)
  )
  sheet.append(header,monitor,status,body)
  dock(handle,toggle,signal)
  function toggle() {
    sheet.hidden = !sheet.hidden
    handle.hidden = !sheet.hidden
    handle.setAttribute('aria-expanded',String(!sheet.hidden))
    if (sheet.hidden) {
      compare.restore()
      if (root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur()
    } else {
      if (document.pointerLockElement) document.exitPointerLock()
      close.focus({ preventScroll:true })
      read()
    }
    requestAnimationFrame(block)
  }

  // The scene also sees window-level input. Block when either the pointer or
  // the keyboard belongs to this desk, even while a number field is being scrubbed.
  let blocked = false
  function block() {
    const on = root.matches(':hover') || root.contains(document.activeElement)
    if (on !== blocked) host.blockInput(blocked = on)
  }
  root.addEventListener('pointerenter',block)
  root.addEventListener('pointerleave',block)
  root.addEventListener('focusin',block)
  root.addEventListener('focusout',() => queueMicrotask(block))
  for (const type of ['keydown','keyup','wheel','pointerdown','dblclick']) {
    root.addEventListener(type,e => e.stopPropagation())
  }
  window.addEventListener('pagehide', () => { compare.restore(); studio.flush() }, {signal})
  const timer = window.setInterval(read,220)
  function dispose() {
    abort.abort()
    studio.cleanup()
    clearInterval(timer)
    clearTimeout(messageTimer)
    host.blockInput(false)
    gui.destroy()
    root.remove()
  }
  if (import.meta.hot) import.meta.hot.dispose(dispose)
  return dispose
}
