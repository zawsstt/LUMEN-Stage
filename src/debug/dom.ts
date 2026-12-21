export function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

export function button(label: string, run: () => unknown, title = label) {
  const node = element('button', '', label)
  node.type = 'button'
  node.title = title
  node.addEventListener('click', () => run())
  return node
}

export function options<T extends string>(pairs: [T, string][], change: (id: T) => void) {
  const select = element('select')
  for (const [id, caption] of pairs) select.add(new Option(caption, id))
  select.onchange = () => change(select.value as T)
  return select
}

export function row(...items: (Node | string)[]) {
  const node = element('div', 'desk-row')
  node.append(...items)
  return node
}

export function recall(key: string) {
  try { return localStorage.getItem('festival.' + key) } catch { return null }
}

export function remember(key: string, value: string | null) {
  try {
    if (value == null) localStorage.removeItem('festival.' + key)
    else localStorage.setItem('festival.' + key, value)
    return true
  } catch { return false }
}

// Drag stays on the left rail. Keep the two corners clear of HUD controls.
export function dock(handle: HTMLButtonElement, toggle: () => void, signal: AbortSignal) {
  let position = Number(recall('rail') || .47)
  let start: { x: number, y: number, top: number } | undefined
  let moved = false
  const place = () => {
    const half = handle.offsetHeight / 2
    const min = Math.min(innerHeight * .3, 96 + half)
    const max = Math.max(min, innerHeight - Math.min(innerHeight * .34, 170 + half))
    handle.style.top = Math.max(min, Math.min(max, innerHeight * position)) + 'px'
  }
  place()
  window.addEventListener('resize', place, { signal })
  handle.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return
    handle.setPointerCapture(e.pointerId)
    moved = false
    start = { x: e.clientX, y: e.clientY, top: handle.offsetTop }
  }
  handle.onpointermove = e => {
    if (!start || !handle.hasPointerCapture(e.pointerId)) return
    if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 4) return
    moved = true
    position = (start.top + e.clientY - start.y) / innerHeight
    place()
  }
  handle.onlostpointercapture = () => {
    start = undefined
    if (moved) remember('rail', String(handle.offsetTop / innerHeight))
  }
  handle.onclick = e => {
    if (!moved || !e.detail) toggle()
    moved = false
  }
}

function chord(e: KeyboardEvent) {
  return [
    e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Meta',
    e.code.replace(/^(Key|Digit)/, '').replace('Backquote', '`')
  ].filter(Boolean).join('+')
}

export function shortcuts(root: HTMLElement, toggle: () => void, escape: () => void, signal: AbortSignal) {
  const defaults = ['`', 'Ctrl+Shift+D']
  let custom = recall('toggle')
  let recording = false
  const caption = () => custom || defaults.join(' 或 ')
  const key = button(caption(), () => {
    recording = true
    key.textContent = '按下新组合键'
  }, '修改面板快捷键，Esc 取消')
  const stop = () => {
    recording = false
    key.textContent = caption()
  }
  key.onblur = stop
  const reset = button('还原', () => {
    custom = null
    remember('toggle', null)
    stop()
  })
  window.addEventListener('keydown', e => {
    const shortcut = chord(e)
    if (recording) {
      e.stopImmediatePropagation()
      e.preventDefault()
      if (e.key === 'Escape') stop()
      else if (!e.repeat && !['Meta','Control','Alt','Shift','Tab'].includes(e.key) && e.code) {
        custom = shortcut
        remember('toggle', custom)
        stop()
      }
      return
    }
    if (e.isComposing || e.repeat) return
    const editing = (e.target as HTMLElement)?.matches?.('input:not([type=checkbox]), textarea, [contenteditable]')
    if (e.key === 'Escape' && (root.matches(':hover') || root.contains(document.activeElement))) {
      escape()
    } else if ((custom ? custom === shortcut : defaults.includes(shortcut)) && (!editing || e.ctrlKey || e.metaKey)) {
      toggle()
    } else return
    e.preventDefault()
    e.stopImmediatePropagation()
  }, { capture: true, signal })
  return row('快捷键', key, reset)
}
