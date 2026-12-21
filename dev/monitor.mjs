// Build a file://-friendly companion. Nothing under dev/monitor goes in dist.
import {readFile,writeFile} from 'node:fs/promises'
import {build} from 'vite'
import assert from 'node:assert/strict'
const dir='.qa/reel'
const [template,mix,levels,timeline]=await Promise.all([
  readFile('dev/monitor/index.html','utf8'),readFile(dir+'/mix.wav'),
  readFile(dir+'/levels.json','utf8').then(JSON.parse),
  readFile(dir+'/timeline.json','utf8').then(JSON.parse)
])
assert.equal(levels.length,timeline.frames)
assert.equal(levels.length,2520)
const data=Buffer.alloc(levels.length*4)
for(const [i,frame] of levels.entries()){
  for(const [j,k] of ['low','mid','high'].entries())
    data[i*4+j]=Math.min(255,Math.round(255*frame[k]))
  let peak=0
  for(let start=i*4000+44,p=start;p<start+4000;p+=2)peak=Math.max(peak,Math.abs(mix.readInt16LE(p)))
  data[i*4+3]=Math.round(255*peak/32768)
}
const bundle=await build({configFile:false,logLevel:'error',build:{write:false,target:'es2022',
  lib:{entry:'dev/monitor/index.ts',formats:['iife'],name:'LumenCueMonitor'}}})
const chunks=(Array.isArray(bundle)?bundle:[bundle]).flatMap(r=>r.output)
const code=chunks.find(c=>c.type==='chunk'&&c.isEntry).code
assert.ok(code && !code.includes('fetch(')&&!code.includes('lil-gui'))
const app=template.replace('<script>/*APP*/</script>',()=>
  '<script type="application/octet-stream" id="frames">'+data.toString('base64')+'</script>\n<script>'+code+'</script>')
await writeFile('docs/逐帧看灯.html',app)
console.log('Review page',Buffer.byteLength(app),'bytes',levels.length,'meter samples')
