// Capture the four sample Look documents and four different shutter images
// from the same renderer and score. No manual colour correction or overlays.
import {withStage} from './stage-render.mjs'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {parsePreset} from '../src/config/domains.ts'
import {Flash} from '../src/stage/sequence.ts'

const gl=process.argv.includes('--gl')
const dir=gl?'.qa/plates-gl':'docs/looks'
const width=1280,height=720
await mkdir(dir,{recursive:true})
await withStage(width,height,async page=>{
  async function picture(name,args){
    const {jpg,...info}=await page.evaluate(a=>window.renderShot(a),args)
    const bytes=Buffer.from(jpg,'base64')
    await writeFile(dir+'/'+name+'.jpg',bytes)
    const frame=await sharp(bytes).extract({left:width/2-72,top:height/2-8,width:144,height:126})
      .greyscale().raw().toBuffer()
    const mean=frame.reduce((s,v)=>s+v,0)/frame.length
    const dark=frame.filter(v=>v<138).length/frame.length
    console.log(name,info.layout,info.move,info.beams+info.spots,mean.toFixed(2),dark.toFixed(3))
    return {mean,dark,info}
  }
  const stamps=[]
  for(const [plate,id] of Object.entries(Flash)){
    stamps.push(await picture('flash-'+plate,{t:30.035,seat:2,params:{strikeStyle:1,strobePlate:id}}))
  }
  for(const [name,t,seat,layout,move] of [
    ['L11-pool',7.56,6,5,5],['L02-mosaic',11.66,2,7,4],
    ['L05-reply',30.964,2,2,3],['L08-wall',30.38,2,1,1]
  ]){
    const doc=parsePreset(JSON.parse(await readFile('docs/looks/'+name+'.json','utf8')))
    await page.evaluate(async data=>{
      const {config}=await import('/src/config/runtime.ts')
      Object.assign(config.looks[data.domain],data.values)
    },doc)
    const {info}=await picture(name,{t,seat,look:doc.domain})
    assert.equal(info.layout,layout)
    assert.equal(info.move,move)
  }
  const white=stamps[0]
  assert.ok(white.mean>215)
  for(const v of stamps.slice(1)){
    assert.ok(v.mean<white.mean-6,'Each textured flash must break up the solid field')
    assert.ok(v.dark>white.dark+.02,'Each pattern needs detail through the bloom')
  }
},{gl,tier:'Ultra'})
