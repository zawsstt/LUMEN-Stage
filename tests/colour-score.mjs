// Equal camera, time, meter and exposure. Proof both the continuous and
// the sectional mapping of each Look on the actual LED materials.
import {withStage} from './stage-render.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {looks} from '../src/config/schema.ts'
import {moments} from '../dev/moments.mjs'
const save=process.argv.includes('--save')
const gl=process.argv.includes('--gl')
const dir=save?'.qa/plates-book':gl?'.qa/gallery-gl':'.qa/gallery'
await mkdir(dir,{recursive:true})
const width=save?1280:832
const height=width*9/16
const live=[.035,1.04,2.71,3.94,6.65,7.51,11.31,13.98,15.06,18.98,21.65,23.8,26.46,28.42,29.54,29.78,30.03,30.81,31.99,32.45,33.25,35.94,36.98,42.93,60.58,78.04,94.15,99.13,103.45,105.085,105.72,106.155]
const thumb=async (name,buffer,wide=400)=>({name,input:await sharp(buffer).resize(wide).jpeg({quality:92}).toBuffer()})
async function print(frames,name,cols,wide=400){
  const tall=wide*9/16
  const items=frames.map(({input},i)=>({input,left:i%cols*(wide+4),top:Math.floor(i/cols)*(tall+4)}))
  await sharp({create:{width:cols*(wide+4)-4,height:Math.ceil(items.length/cols)*(tall+4)-4,
    channels:3,background:'#05080b'}}).composite(items).jpeg({quality:94}).toFile(dir+'/'+name+'.jpg')
}
await withStage(width,height,async page=>{
  const image=async(name,args)=>{
    const shot=await page.evaluate(o=>window.renderShot(o),{seat:2,...args})
    const b=Buffer.from(shot.jpg,'base64')
    await writeFile(dir+'/'+name+'.jpg',b)
    assert.ok(b.length>12000)
    return b
  }
  if(!process.argv.includes('--live')){
    const all=[]
    for(const id of Object.keys(looks).slice(2)){
      const samples=[]
      for(const [mode,screenRoute] of [['wall',1],['split',2]]){
        for(const [index,moment] of moments.entries()){
          if(!save&&index)break
          const name=id+'-'+mode+moment.suffix
          const bytes=await image(name,{t:moment.time,look:id,params:{screenRoute,exposure:1}})
          if(!index){
            samples.push(await sharp(bytes).resize(96,54).extract({top:15,left:16,width:64,height:19}).greyscale().raw().toBuffer())
            all.push(await thumb(name,bytes,336))
          }
        }
      }
      const difference=samples[0].reduce((n,value,i)=>n+Math.abs(value-samples[1][i]),0)/samples[0].length
      assert.ok(difference>10,id+' did not update between layouts ('+difference.toFixed(2)+')')
      console.log(id,'layout difference',difference.toFixed(2))
    }
    await print(all.slice(0,12),'palette1',4,336)
    await print(all.slice(12),'palette2',4,336)
  }
  if(!process.argv.includes('--palette')){
    const seq=[]
    for(const t of live)seq.push(await thumb(String(t),await image(String(t),{t}),336))
    await print(seq.slice(0,16),'moments1',4,336)
    await print(seq.slice(16),'moments2',4,336)
  }
},{gl,tier:'Ultra'})
