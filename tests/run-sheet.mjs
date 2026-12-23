// This inspects logical outputs at the score clock, independent of refresh rate.
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {config} from '../src/config/runtime.ts'
import {Director,silent} from '../src/engine/director.ts'
import {Sequence} from '../src/stage/sequence.ts'
import {tracks} from '../src/audio/catalog.ts'
import {CHANNELS} from '../src/stage/channels.ts'
const report=[]
const arms=['beams','spots','wash','lasers','blinders']
function count(a){
  let n=0
  for(const value of a){
    if(!Number.isFinite(value)||value<0)throw Error('Non-finite or negative dimmer')
    if(value>.01)n++
  }
  return n
}
for(const song of tracks){
  const director=new Director(),show=new Sequence(),frame={}
  const record={id:song.id,samples:0,black:0,hits:0,broad:0,panorama:0,independent:0,dissolves:0,banks:0,
    layouts:{},moves:{},heads:{min:144,max:0,mean:0},longestAllOn:0}
  const rate=48
  let on=0,wasWhite=0
  for(let i=0;i<Math.floor(song.duration*rate);i++){
    const time=i/rate,s=director.cue(config.defaults,song,time,time,silent,true)
    director.protect(s)
    show.update(Object.assign(frame,s,director.frame))
    const values=arms.map(k=>count(show[k]))
    const heads=values[0]+values[1]
    record.heads.max=Math.max(heads,record.heads.max)
    record.heads.min=Math.min(heads,record.heads.min)
    record.heads.mean+=heads
    if(values.every(n=>n===0))record.black++
    if(heads===144)on++;else on=0
    record.longestAllOn=Math.max(on,record.longestAllOn)
    record.layouts[show.layout]=(record.layouts[show.layout]||0)+1
    record.moves[show.move]=(record.moves[show.move]||0)+1
    let white=0,program=null,multi=false
    for(let j=0;j<CHANNELS*4;j+=4){
      const b=show.pixels[j+CHANNELS*4]
      if(b>63)white++
      const value=show.pixels[j+2]
      if(show.pixels[j]<12||show.pixels[j+CHANNELS*4+3]||!value)continue
      if(!program)program=value
      if(program!==value)multi=true
    }
    if(white&&!wasWhite)record.hits++
    if(white===CHANNELS&&wasWhite!==CHANNELS)record.broad++
    const picture=show.program
    const banking=picture.partner&&show.banks.sourceB.some(value=>value>.02)
    if(picture.second&&!picture.partner)record.dissolves++
    if(banking)record.banks++
    if(program===1&&!multi&&!banking)record.panorama++
    if(multi||banking)record.independent++
    wasWhite=white
    record.samples++
  }
  record.heads.mean=Number((record.heads.mean/record.samples).toFixed(2))
  assert.equal(record.longestAllOn,0)
  assert.ok(record.black>0&&record.independent>0&&record.hits>0&&record.panorama>0)
  console.log(song.id,record.samples,record.heads,record.broad,record.independent)
  report.push(record)
}
await mkdir('docs',{recursive:true})
await writeFile('docs/cues.json',JSON.stringify({samplesPerSecond:48,levels:silent,report},null,2)+'\n')
