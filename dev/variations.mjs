import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root='.qa/custom/'
const report=JSON.parse(await readFile(root+'takes.json','utf8'))
const other=JSON.parse(await readFile('.qa/custom-gl/takes.json','utf8'))
assert.deepEqual(other,report,'WebGPU and WebGL 2 selected different cues')
const {takes,times}=report
const pictures=await Promise.all(takes.map(t=>Promise.all(times.map(async(_,i)=>
  (await readFile(root+t.index+'-'+i+'.jpg')).toString('base64')))))
const html=await readFile('dev/variations.html','utf8')
const logo=(await readFile('public/lumen.svg')).toString('base64')
const output=html.replace('LOGO_DATA',()=>logo).replace('SOURCE_DATA',()=>JSON.stringify({takes,times,pictures}))
await writeFile('docs/同曲换版.html',output)
await writeFile('docs/custom-shows.json',JSON.stringify({...report,webglMatches:true},null,2)+'\n')
console.log(takes.length,'arrangements x',times.length,'frames verified,',Buffer.byteLength(output),'bytes')
