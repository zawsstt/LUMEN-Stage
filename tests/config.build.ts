import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'vite'

test('the module graph keeps the desk and schema out of a release build', async () => {
  for (const enabled of [false,true]) {
    const output = await build({
      mode: enabled ? 'panel' : 'production',
      define: { 'import.meta.env.VITE_DEBUG_PANEL': JSON.stringify(String(enabled)) },
      build: {write:false}, logLevel:'error'
    })
    if (!('output' in output)) throw new Error('Expected an in-memory Vite browser build')
    const graph = output.output.flatMap(chunk => chunk.type === 'chunk' ? Object.keys(chunk.modules) : [])
    const includes = (s: string) => graph.some(id => id.replaceAll('\\','/').includes(s))
    for (const path of ['src/bridge.ts','src/config/schema.ts','src/config/domains.ts','src/debug/','lil-gui']) {
      assert.equal(includes(path), enabled, path)
    }
    assert.ok(includes('src/config/source.ts'))
    for (const file of output.output) {
      const content = file.type === 'chunk' ? file.code : String(file.source)
      assert.ok(!content.includes('__presets/'),file.fileName)
      if (!enabled) assert.doesNotMatch(content,/mixdesk|调校面板|渲染与后处理|festival\.console|退出卷帘|分片画笔|试屏闪|desk-address|forcedLook|\.frozen|syncError|\.reanalyze/)
    }
  }
})
