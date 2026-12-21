import GUI from 'lil-gui'
import type { Controller } from 'lil-gui'
import { groups, schema, keys, looks, paletteKeys } from '../config/schema.ts'
import type { StateKey, Group } from '../config/schema.ts'
import { button, element, options, row } from './dom.ts'
import { curveEditor } from './curve.ts'
import { patchEditor } from './patch.ts'
import { limits } from './overrides.ts'
import type { Mode } from './overrides.ts'
import type { Studio } from './studio.ts'
import { schemaVersion } from '../config/domains.ts'

const modes: [Mode,string][] = [['follow','跟随'],['manual','手动'],['offset','偏移']]

export function controls(studio: Studio, container: HTMLElement, selectDomain: (id:string) => void) {
  const gui = new GUI({ container, title:'参数', closeFolders:true })
  gui.$title.hidden = true
  const update: (() => void)[] = []
  const dispose: (()=>void)[]=[]
  const refresh = () => { for (const fn of update) fn() }
  const fail = (e: unknown) => studio.notice((e as Error).message)

  function bind(folder: GUI, k: StateKey) {
    const spec = schema[k]
    const current = () => studio.changes[k]?.value ?? studio.base(k)
    const mirror = { value: current() }
    const m = () => studio.changes[k]?.mode ?? 'follow'
    let mode = m(), ctrl: Controller
    const select = options(modes, mode => {
      studio.setMode(k, mode)
      refresh()
    })
    select.className = 'desk-mode'
    select.title = '跟随演出参数 / 手动覆盖 / 相对偏移'
    select.setAttribute('aria-label',spec.label + '控制模式')
    function build() {
      const anchor = ctrl?.domElement.nextSibling ?? null
      ctrl?.destroy()
      mirror.value = current()
      const offset = m() === 'offset'
      const unit = spec.kind === 'color' && offset ? 'Δ°' : spec.unit
      if (offset) {
        const { min, max, step } = limits(k)
        ctrl = folder.add(mirror, 'value', min, max, step)
      } else if (spec.kind === 'color') ctrl = folder.addColor(mirror, 'value')
      else if ('labels' in spec) ctrl = folder.add(mirror,'value',Object.fromEntries(spec.labels.map((label,i)=>[label,i])))
      else if ('choices' in spec) ctrl = folder.add(mirror, 'value', [...spec.choices])
      else if (spec.kind === 'boolean') ctrl = folder.add(mirror,'value')
      else ctrl = folder.add(mirror, 'value', spec.min, spec.max, spec.step)
      const label = [spec.label, unit, spec.effect === 'rebuild' ? '[重建]' : ''].filter(Boolean).join(' ')
      ctrl.name(label)
      ctrl.domElement.dataset.key = k
      ctrl.$name.title = spec.label + ' · ' + (spec.effect === 'rebuild' ? '停止操作后重建' : '实时生效')
      if (anchor) folder.$children.insertBefore(ctrl.domElement, anchor)
      if (spec.dynamic) {
        select.value = m()
        select.classList.toggle('active',m() !== 'follow')
        ctrl.domElement.append(select)
      }
      if (k === 'limiter') ctrl.disable()
      if (spec.derived && m() === 'follow') {
        ctrl.$widget.inert = true
        ctrl.$widget.title = '由日照曲线计算，可切换为手动或偏移'
      }
      ctrl.onChange((v: string | boolean | number) => {
        try {
          studio.edit(k,v)
          selectDomain(studio.id(k))
          if (k === 'quality') refresh()
        } catch (error) {
          fail(error)
          mirror.value = current()
          ctrl.updateDisplay()
        }
      })
    }
    build()
    update.push(() => {
      if (mode !== m()) { mode=m(); build() }
      if (ctrl.$widget.contains(document.activeElement)) return
      const next = current()
      if (mirror.value !== next) {
        mirror.value = next
        ctrl.updateDisplay()
      }
    })
  }

  function palette() {
    let selected=false
    const source = options<string>(Object.entries(looks).map(([id,name])=>[id,id+' · '+name]),()=>{
      selected=true
      draw()
    })
    source.setAttribute('aria-label','借用配色来源')
    source.value=studio.look
    const strip = element('span','desk-swatches')
    const chips=paletteKeys.map(k=>{
      const chip=element('i')
      strip.append(chip)
      return {chip,k}
    })
    function draw(){
      if(!selected&&document.activeElement!==source)source.value=studio.look
      const values=studio.host.config.looks[source.value]
      for (const {chip,k} of chips) {
        const hex=String(values[k])
        if(chip.dataset.hex===hex)continue
        chip.dataset.hex=hex
        chip.style.backgroundColor=hex
        chip.title=schema[k].label+' '+hex
      }
    }
    draw()
    update.push(draw)
    const audition=button('试色',()=>{
      studio.palette(source.value)
      selectDomain(studio.look)
      refresh()
      studio.notice('试用 '+source.value+' 配色，图案和亮度保持原样')
    },'将色样设为手动覆盖，保留当前图案和屏闪颜色')
    const restore=button('颜色跟随',()=>{
      studio.palette(null)
      refresh()
      studio.notice('颜色已跟随当前 Look')
    },'仅解除配色覆盖，保留其他调校')
    const tools=row(source,strip,audition,restore)
    tools.classList.add('desk-palette')
    return tools
  }

  function module(group: Group) {
    const folder = gui.addFolder(group)
    const subset = keys.filter(k => schema[k].group === group)
    if(paletteKeys.length&&subset.includes(paletteKeys[0])) folder.$children.append(palette())
    for (const k of subset) {
      if(schema[k].kind==='patch'){
        const editor=patchEditor(studio,selectDomain)
        folder.$children.append(editor.node)
        dispose.push(editor.destroy)
      } else if (k === 'curve') {
        const spec = schema[k]
        const editor = curveEditor(spec.label, spec.min, spec.max, spec.step, () => studio.host.config.curve,
          curve => {
            studio.apply({schemaVersion, domain: spec.domain, values:{ curve }})
            selectDomain(studio.id(k))
          })
        folder.$children.append(editor.node)
        let previous = studio.host.config.curve
        update.push(() => {
          if (previous === studio.host.config.curve) return
          previous = studio.host.config.curve
          editor.draw()
        })
      } else bind(folder,k)
    }
    folder.$children.append(row(button('恢复当前模块', () => {
      studio.resetGroup(subset)
      studio.notice(group + ' 已恢复')
      refresh()
    })))
  }
  for (const group of groups) module(group)
  return { refresh, destroy: () => {for(const stop of dispose)stop();gui.destroy()} }
}
