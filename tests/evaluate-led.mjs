// Verify what survived the output transform, glare and compression. Use the
// centre screen at the locked mix position. These are image samples, not lux.
import {withStage} from './stage-render.mjs'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const baseline=process.argv.includes('--baseline')
const draft=process.argv.includes('--draft')
const gl=process.argv.includes('--gl')
const prefix=gl?'gl-':''
const file=i=>String(i+1).padStart(5,'0')+'.jpg'
const before='.qa/hard-edition/frames/'
const after=draft?'.qa/'+prefix+'dimmer/':'.qa/reel/'
const fps=48
const stamps=[-96,-72,-52,-40,-32,-23,-15,-8,-4,-1,0,1,2,3,4,5,7,10,13,16,19,21,23,25,27,31,40,44,46,50,52,64,69,79,89,91,97,108,115,123,132,136,141,146,160,171]
const id=i=>file(30*fps+i)
const stats=async path=>{
  const img=sharp(path)
  const {width:w,height:h}=await img.metadata()
  const side=Math.round(h*.129)
  const a=await img.extract({width:side,height:side,left:Math.round(w*.5-side/2),top:Math.round(h*.554-side/2)}).removeAlpha().raw().toBuffer()
  let sum=0,sat=0,hot=0
  const ys=[]
  for(let i=0;i<a.length;i+=3){
    const r=a[i],g=a[i+1],b=a[i+2]
    const y=r*.2126+g*.7152+b*.0722
    ys.push(y)
    sum+=y;sat+=Math.max(r,g,b)-Math.min(r,g,b);if(y>230)hot++
  }
  ys.sort((a,b)=>a-b)
  const n=ys.length
  return {luma:Math.round(sum/n),spread:Math.round(ys[Math.floor(n*.92)]-ys[Math.floor(n*.08)]),
    colour:Math.round(sat/n),clipped:Math.round(100*hot/n)}
}

if(baseline){
  await mkdir(before,{recursive:true})
  for(const i of stamps)await copyFile('.qa/reel/'+id(i),before+id(i))
}
if(draft&&!baseline){
  await mkdir(after,{recursive:true})
  const levels=JSON.parse(await readFile('.qa/reel/levels.json','utf8'))
  await withStage(1024,576,async page=>{
    for(const i of stamps){
      const args={t:30+i/fps,seat:2,levels:levels[30*fps+i]}
      const shot=await page.evaluate(o=>window.renderShot(o),args)
      await writeFile(after+id(i),Buffer.from(shot.jpg,'base64'))
    }
  },{gl,tier:'Ultra'})
}
async function summarize(where){
  const out=[]
  for(const i of stamps)out.push({frame:i,...await stats(where+id(i))})
  const passage=out.filter(r=>r.frame>=0)
  const avg=k=>Math.round(passage.reduce((a,v)=>a+v[k],0)/passage.length)
  const lumas=passage.map(x=>x.luma)
  return {floor:Math.min(...lumas),peak:Math.max(...lumas),spread:avg('spread'),colour:avg('colour'),
    nearWhite:Math.max(...passage.map(x=>x.clipped)),samples:out}
}
const old=await summarize(before)
const current=baseline?old:await summarize(after)
for(const v of [old,current]){
  const {samples,...summary}=v
  console.log(summary,samples.map(r=>r.luma).join(' '))
  if(baseline)break
}
const saved=baseline?'.qa/hard-edition/metrics':draft?'.qa/'+prefix+'dimmer':'docs/led-detail'
await writeFile(saved+'.json',JSON.stringify({fps,before:old,after:current},null,2)+'\n')
const slots=[-8,1,5,16,23,27,46,52,91,97,136,146]
const cells=[]
for(const [n,i] of slots.entries()){
  const bytes=await sharp((baseline?before:after)+id(i)).resize(400,225).toBuffer()
  cells.push({input:bytes,left:n%3*404,top:Math.floor(n/3)*229})
}
await sharp({create:{width:1208,height:912,channels:3,background:'#060917'}}).composite(cells).jpeg({quality:94}).toFile(saved+'.jpg')
if(!baseline){
  // Ensure one cannot pass with an always-white wall, or a dim static picture.
  assert.ok(current.floor>old.floor+23,'The oculus should stay visible after impact')
  assert.ok(current.nearWhite<70,'Retain contours through the hit')
  assert.ok(current.peak-current.floor>35,'Keep a distinct downbeat')
  assert.ok(current.samples.find(v=>v.frame===1).spread>40,'Preserve local detail at peak')
  assert.ok(current.colour>old.colour,'Recover the palette')
}
