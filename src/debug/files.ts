import { domains, domain, parsePreset, applyPreset, preset, serialize } from '../config/domains.ts'
import { button, element, options, row } from './dom.ts'
import type { Studio } from './studio.ts'

function download(name: string, text: string) {
  const link = element('a')
  link.href = URL.createObjectURL(new Blob([text], {type:'application/json'}))
  link.download = name + '.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 15000)
}

export function files(studio: Studio, refresh: () => void) {
  const node = element('section','desk-presets')
  const select = options(domains.map(d => [d.id,d.label]), () => {})
  select.setAttribute('aria-label','预设域')
  const choose = (id: string) => { select.value = id }
  const file = element('input')
  file.type = 'file'
  file.accept = '.json,application/json'
  file.hidden = true
  file.onchange = async () => {
    const input = file.files?.[0]
    if (!input) return
    file.value = ''
    try {
      const data = parsePreset(JSON.parse(await input.text()))
      studio.apply(data)
      choose(data.domain)
      refresh()
      studio.notice('已导入 ' + domain(data.domain).label)
    } catch (e) { studio.notice('导入失败 · ' + (e as Error).message) }
  }
  function exportFile() { download(select.value, serialize(preset(studio.config, select.value))) }
  const commit = button(import.meta.env.DEV ? '固化 JSON' : '下载 JSON', async () => {
    const id = select.value
    const data = preset(studio.config,id)
    const body = serialize(data)
    if (import.meta.env.DEV) {
      commit.disabled = true
      try {
        const response = await fetch('/__presets/' + id, {
          method:'POST', headers:{ 'Content-Type':'application/json', 'X-Preset-Write':'1' }, body
        })
        if (response.status !== 204) throw new Error('未启用固化服务')
        applyPreset(studio.saved,data)
        if (body === serialize(preset(studio.config,id))) studio.dirty.delete(id)
        studio.flush()
        studio.notice('已写回 ' + id + '.json')
      } catch {
        download(id,body)
        studio.notice('无法直接写入，已下载 JSON')
      } finally { commit.disabled = false }
    } else download(id,body)
  })
  const copy = button('复制 JSON', async () => {
    try {
      await navigator.clipboard.writeText(serialize(preset(studio.config,select.value)))
      studio.notice('已复制 ' + domain(select.value).label)
    } catch { exportFile() }
  })
  const transfer = row(button('导入', () => file.click()), copy)
  if (import.meta.env.DEV) transfer.append(button('导出', exportFile))
  transfer.append(commit)
  node.append(
    row('预设域', select, button('重置本域', () => {
      studio.reset(select.value)
      studio.notice('已恢复 ' + domain(select.value).label)
      refresh()
    })),
    transfer,
    row(button('合并覆盖到本域', () => { studio.bake(select.value); refresh() },'仅将临时覆盖并入选中域的基础值'),
      button('恢复全部', () => {
        if (confirm('恢复所有已固化的默认配置并清除调试草稿？')) {
          studio.resetAll()
          studio.notice('已恢复全部默认值')
          refresh()
        }
      })), file
  )
  return { node, choose }
}
