// Inspect physical screen output, rather than counting beat events.
// A closed address has a feed, but its program is cut and there is no flash.
// A gap is measured only on the oculus, excluding L00, L01, and the final bar.
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {tracks} from '../src/audio/catalog.ts'
import {Director,silent} from '../src/engine/director.ts'
import {config} from '../src/config/runtime.ts'
import {Sequence} from '../src/stage/sequence.ts'
import {CHANNELS,RIM} from '../src/stage/channels.ts'
const sampling=48,base=CHANNELS*4
const baseline=process.argv.includes('--baseline')
const file='docs/continuity.json'
const result=[]
for(const track of tracks){
  const dir=new Director(),seq=new Sequence(),frame={}
  const stats={id:track.id,frames:0,screenHits:0,closed:0,closedOutsideDrop:0,
    darkCoreFrames:0,darkestCoreMs:0,fullWhiteFrames:0,litAtHits:0,underlaySamples:0}
  let dip=0,previous=false
  for(let i=0;i<Math.floor(track.duration*sampling);i++){
    const t=i/sampling
    const s=dir.cue(config.defaults,track,t,t,silent,true)
    dir.protect(s);seq.update(Object.assign(frame,s,dir.frame))
    if(s.pattern<2 || frame.section==='outro'&&frame.remaining<4)continue
    let core=0,all=0,hit=0
    const nearTransition=track.drops.some(mark=>Math.abs(mark.t-t)<60/track.bpm)
    const a=seq.pixels
    for(let k=0;k<base;k+=4){
      const flash=a[base+k]/255
      const program=a[k]/127.5*(1-a[base+k+3]/255)
      if(a[k+2]&&a[base+k+3]===255&&flash===0){
        stats.closed++
        if(!nearTransition)stats.closedOutsideDrop++
      }
      if(flash>.1){
        hit++
        stats.underlaySamples++
        if(program>.035)stats.litAtHits++
      }
      if(flash>.73&&program<.035)all++
      if(k<4*RIM)core+=Math.max(flash,program)
    }
    if(hit&&!previous)stats.screenHits++
    previous=!!hit
    if(all===CHANNELS)stats.fullWhiteFrames++
    if(core/RIM<.01&&!nearTransition){
      stats.darkCoreFrames++
      stats.darkestCoreMs=Math.max(stats.darkestCoreMs,Math.round(++dip*1000/sampling))
    }else dip=0
    stats.frames++
  }
  result.push(stats)
}
function total(name){return result.reduce((a,b)=>a+b[name],0)}
const summary={frames:total('frames'),hits:total('screenHits'),
  closedAddressFrames:total('closed'),closedOutsideDrop:total('closedOutsideDrop'),
  darkCoreFrames:total('darkCoreFrames'),fullWhiteFrames:total('fullWhiteFrames'),
  retainedAtHits:Number((100*total('litAtHits')/total('underlaySamples')).toFixed(2))}
const data={sampling,summary,tracks:result}
console.log(JSON.stringify(summary))
if(baseline){
  await writeFile('.qa/continuity-before.json',JSON.stringify(data,null,2)+'\n')
}else{
  const raw=JSON.parse(await readFile('.qa/continuity-before.json','utf8')
    .catch(()=>readFile(file,'utf8')))
  const prev=raw.before??raw
  assert.ok(summary.hits>=prev.summary.hits*.8,'Preserve the programmed accents')
  assert.equal(summary.closedOutsideDrop,0,'No unlit pre/post strobe shutters in ordinary passages')
  assert.equal(summary.darkCoreFrames,0,'Keep a continuous central image')
  assert.ok(summary.retainedAtHits>82,'Maintain programme below highlights')
  await writeFile(file,JSON.stringify({before:prev,after:data},null,2)+'\n')
}
