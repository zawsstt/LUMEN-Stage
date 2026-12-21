// Freeze the audio cursor before rendering. Never base an approval frame on
// wall clock arrival, automatic resolution or the speed of an input device.
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {withStage} from './stage-render.mjs'

await mkdir('docs',{recursive:true})
await mkdir('.qa',{recursive:true})
const checks=[['L00',6],['L04',13.82],['L06',23.5],['L12',106.155]]
const tiles=[]
const width=1600,height=900
await withStage(width,height,async page=>{
  for(const [n,[look,t]] of checks.entries()){
    const {jpg,...cue}=await page.evaluate(o=>window.renderShot(o),{t,seat:2,look,quality:.96})
    const data=Buffer.from(jpg,'base64')
    const img=sharp(data),meta=await img.metadata()
    assert.equal(meta.width,width)
    assert.equal(meta.height,height)
    const {channels}=await img.stats()
    assert.ok(channels.some(c=>c.max-c.min>70 && c.stdev>5),look+' looks blank')
    const actual=await page.evaluate(async()=>{
      const {session:s}=await import('/src/session.svelte.ts')
      return {look:s.field.frame.look,time:s.time}
    })
    assert.deepEqual(actual,{look,time:t})
    await writeFile('docs/FOH-'+look+'.jpg',data)
    tiles.push({input:await img.resize(480).png().toBuffer(),left:n%2*484,top:Math.floor(n/2)*274})
    console.log(look,t,cue)
  }
},{tier:'Ultra'})
await sharp({create:{width:964,height:544,channels:3,background:'#070a0d'}})
  .composite(tiles).jpeg({quality:93}).toFile('.qa/refs-small.jpg')
