import { button, element, row } from './dom.ts'
import { keys, schema, isStateKey, groups } from '../config/schema.ts'
import type { Studio } from './studio.ts'

// Deliberately exclude audio, accessibility and structural settings. A/B must not
// reset a buffer, request microphone access or lift viewer comfort limits.
const visual = keys.filter(isStateKey).filter(k => schema[k].effect === 'hot' &&
  schema[k].group !== groups[5] && k !== 'reduceFlash' && k !== 'reduceMotion')

function snapshot(studio: Studio) {
  const { config, state } = studio.host
  return structuredClone({
    values: Object.fromEntries(visual.map(k => [k, state[k]])),
    looks: config.looks, curve: config.curve,
    changes: studio.changes, forced: studio.forced
  })
}

export function comparison(studio: Studio, root: HTMLElement, signal: AbortSignal, collapse: () => void) {
  const { host } = studio
  let base = snapshot(studio)
  let current: ReturnType<typeof snapshot> | undefined
  let split = false, frozenBefore = false, busy = false
  const preview = element('div','desk-screen')
  preview.hidden = true
  root.append(preview)
  const divider = element('input')
  divider.type = 'range'
  divider.min = '0'
  divider.max = '100'
  divider.value = '50'
  divider.setAttribute('aria-label','左右拖动卷帘')
  const line = element('div', 'desk-divider')
  const dismiss = button('×', () => exit(), '退出卷帘并恢复时间')
  dismiss.className = 'desk-exit'
  dismiss.setAttribute('aria-label','退出卷帘并恢复时间')
  const layer = element('div', 'desk-before')
  preview.append(layer, line, divider, dismiss)

  function position() {
    const pct = divider.value
    layer.style.clipPath = 'inset(0 ' + (100-Number(pct)) + '% 0 0)'
    line.style.left = pct + '%'
  }
  divider.oninput = position
  line.onpointerdown = e => { if (e.isPrimary) line.setPointerCapture(e.pointerId) }
  line.onpointermove = e => {
    if (!line.hasPointerCapture(e.pointerId)) return
    divider.value = String(100 * e.clientX/innerWidth)
    position()
  }
  position()
  function set(data: typeof base) {
    const { values, looks, curve, changes, forced } = structuredClone(data)
    Object.assign(host.state, values)
    Object.assign(host.config.looks, looks)
    host.config.curve = curve
    studio.changes = changes
    studio.force(forced)
  }
  function showA() {
    if (current) return
    studio.flush()
    current = snapshot(studio)
    set(base)
    hold.classList.add('active')
    root.classList.add('desk-in-a')
  }
  function showB() {
    if (!current) return
    set(current)
    current = undefined
    hold.classList.remove('active')
    root.classList.remove('desk-in-a')
  }
  const save = button('记录 A', () => {
    base = snapshot(studio)
    studio.notice('已记录当前画面参数为 A')
  }, '记录当前视觉参数，画质与音频保持不变')
  const hold = button('按住看 A', () => {}, '松开回到 B，播放与粒子时间连续')
  hold.onpointerdown = e => {
    if (e.button !== 0 || !e.isPrimary || busy || split) return
    hold.setPointerCapture(e.pointerId)
    showA()
  }
  hold.onlostpointercapture = showB
  hold.onkeydown = e => {
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); showA() }
  }
  hold.onkeyup = hold.onblur = showB
  hold.oncontextmenu = e => e.preventDefault()
  window.addEventListener('blur', () => { if (!busy) showB() }, { signal })

  const exposure = element('input')
  exposure.type = 'checkbox'
  exposure.checked = true
  const lock = element('label')
  lock.append(exposure, '锁曝光')
  exposure.onchange = () => { if (split) void capture() }
  const curtain = button('卷帘', () => {
    if (busy) return
    if (split) exit()
    else {
      frozenBefore = host.read().frozen
      host.freeze(true)
      host.lockCamera(true)
      split = true
      void capture()
    }
  }, '静帧卷帘，冻结演出并锁定相机')
  function sync() {
    exposure.disabled = busy
    save.disabled = hold.disabled = busy || split
    curtain.disabled = busy
    curtain.classList.toggle('active', split)
    curtain.textContent = split ? '退出卷帘' : '卷帘'
    root.classList.toggle('desk-split', split)
  }
  function exit() {
    showB()
    if (!split) return
    preview.hidden = true
    if (preview.contains(document.activeElement)) (document.activeElement as HTMLElement).blur()
    layer.replaceChildren()
    host.lockCamera(false)
    host.freeze(frozenBefore)
    split = false
    studio.exposureLock = null
    sync()
  }
  async function capture() {
    const first = preview.hidden
    busy = true
    sync()
    studio.exposureLock = exposure.checked ? host.read().exposure : null
    try {
      showA()
      // One GPU frame is copied to a static layer. Dragging changes only the clip.
      const still = await host.capture()
      if (split) {
        layer.replaceChildren(still)
        preview.hidden = false
      }
    } catch {
      exit()
      studio.notice('无法截取当前画面，已退出卷帘')
    } finally {
      showB()
      busy = false
      sync()
      if (first && split && innerWidth < 860) collapse()
    }
  }
  signal.addEventListener('abort', exit)
  return { controls: row(save, hold, curtain, lock), exit, restore: showB, get split() { return split } }
}
