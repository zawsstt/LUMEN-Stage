import test from 'node:test'
import assert from 'node:assert/strict'
import { followLevels, PresentationClock } from '../src/engine/sync.ts'
import { cueSounds } from '../src/engine/cueSound.ts'
import { tracks } from '../src/audio/catalog.ts'
import { Director, silent } from '../src/engine/director.ts'
import { musicalBeat, rhythmMap, stabilizeGrid } from '../src/audio/phase.ts'
import type { Track } from '../src/audio/types.ts'
import { config } from '../src/config/runtime.ts'

test('predict presentation, reject long gaps and leave paused or scrubbed frames exact',()=>{
  for(const fps of [24,30,60,90,120]){
    const frame=1000/fps
    const clock=new PresentationClock()
    for(let i=0;i<100;i++){
      const t=i/fps
      const result=clock.sample(t,600,frame,2,0,true)
      if(i>30)assert.ok(Math.abs(result-t-(frame-2)/1000)<.001)
    }
    assert.ok(clock.sample(9,600,880,203,0,true)<9.003)
    assert.equal(clock.sample(8,600,frame,0,125,false),8)
    assert.equal(clock.sample(0,600,frame,0,-210,true),0)
    assert.ok(clock.sample(599.95,600,frame,0,200,true)<600)
    clock.reset()
    assert.ok(clock.sample(11,600,frame,0,120,true)>11.12)
    assert.ok(clock.sample(11,600,frame,0,-80,true)<11)
  }
})

test('large trims cannot hold the opening kick, skip frame zero, or freeze the last frame early',()=>{
  for(const fps of [24,30,60,120]){
    const frame=1000/fps
    for(const offset of [-250,0,250]){
      const clock=new PresentationClock()
      let previous=-1
      for(let i=0;i<=4*fps;i++){
        const t=i/fps
        const next=clock.sample(t,4,frame,1,offset,true)
        if(i===0||i===4*fps)assert.equal(next,t)
        assert.ok(next>previous)
        if(t<=.08||4-t<=.08)assert.ok(Math.abs(next-t)<.041)
        if(t>=1&&t<=3)assert.ok(Math.abs(next-t-(offset+clock.automatic)/1000)<1e-9)
        previous=next
      }
    }
  }
})

test('meter follows an attack quickly, and releases smoothly across different refresh rates',()=>{
  const hit={low:1,mid:.8,high:.55,mic:.38}
  for(const hz of [30,60,120]){
    const levels={...silent}
    for(let i=0;i<hz/30;i++)followLevels(levels,hit,1/hz)
    assert.ok(levels.low>.915&&levels.low<.935)
    assert.ok(levels.mid>.72&&levels.mic>.34)
    for(let i=0;i<hz/10;i++)followLevels(levels,silent,1/hz)
    assert.ok(levels.low>.43&&levels.low<.46)
  }
})

test('continuous lighting follows tempo drift while syncopation and programmed hits retain their times',()=>{
  for(const bpm of [75,108,128,165]){
    const step=60/bpm, offset=.213, duration=offset+step*96
    const accents={kick:[] as number[],snare:[] as number[],hat:[],note:[]}
    const hits:number[]=[]
    for(let i=0;i<96;i++){
      const at=offset+(i+.115*Math.sin(i*Math.PI/24))*step
      hits.push(at)
      const part=i%2?accents.snare:accents.kick
      part.push(at,.98)
      if(i%4===2)part.push(at+step*.46,.95)
    }
    const fingerprint=JSON.stringify(accents)
    const map=rhythmMap(bpm,offset,duration,accents)
    assert.ok(map)
    let worst=0
    for(let k=4;k<92;k++){
      const position=(hits[k]-offset)/step
      worst=Math.max(worst,Math.abs(musicalBeat(position,map)-k)*step)
    }
    assert.ok(worst<.005,'worst drift '+worst)
    for(let tick=0,previous=-1;tick<9600;tick++){
      const pos=musicalBeat(tick/100,map)
      assert.ok(pos>previous||pos===0)
      previous=pos
    }
    const cut=offset+step*37
    const track:Track={id:'local-clock',title:'',artist:'',genre:'',bpm,duration,offset,
      waveform:[],accents,rhythm:map,sections:[{t:0,type:'intro',look:'L02',e:.5},
        {t:cut,type:'drop',look:'L02',e:.9}],drops:[{t:cut,score:.9,fireworks:false}]}
    const director=new Director()
    director.cue(config.defaults,track,cut,cut,silent,true)
    assert.equal(director.frame.sectionBeat,0)
    assert.equal(director.frame.drop,0)
    // Once a cue is moved onto the measured drum, the continuous LED
    // phrase must still be on its eighth beat eight kicks later.
    track.sections[1].t=track.drops[0].t=hits[37]
    director.cue(config.defaults,track,hits[37],hits[37],silent,true)
    assert.equal(director.frame.sectionBeat,0)
    assert.equal(director.frame.drop,0)
    for(let i=39;i<88;i++){
      director.cue(config.defaults,track,hits[i],hits[i],silent,true)
      assert.ok(Math.abs(director.frame.sectionBeat-(i-37))*step<.005)
    }
    const off=hits[10]+step*.46
    director.cue(config.defaults,track,off,off,silent,true)
    assert.equal(director.frame.kickAge,0)
    assert.equal(director.frame.kick,.95)
    assert.equal(JSON.stringify(accents),fingerprint)
  }
})

test('isolated pickups, quiet backgrounds and swung eighths do not pull the timing grid',()=>{
  const bpm=120, step=.5, empty={kick:[],snare:[],hat:[],note:[]}
  assert.equal(rhythmMap(bpm,0,40,empty),undefined)
  assert.equal(rhythmMap(bpm,0,40,{...empty,kick:[3.053,.85,3.097,.9,3.57,.85]}),undefined)
  const off=Array.from({length:80},(_,k)=>[(k+.62)*step,1]).flat()
  assert.equal(rhythmMap(bpm,0,40,{...empty,kick:off}),undefined)
  assert.equal(musicalBeat(32.517),32.517)
})

const score={...tracks[0],bpm:120,drops:[
  {t:5,score:0,fireworks:true}, {t:30,score:1,fireworks:true}, {t:60,score:1,fireworks:false}
]}
const none={cheer:false,flame:false,co2:false,firework:false}
const hit={cheer:true,flame:true,co2:true,firework:true}

test('audible cue edges survive a moving ±250 ms picture trim, including repeated or late frames',()=>{
  for(const fps of [15,30,60,120]){
    const clock=new PresentationClock()
    const played:number[]=[]
    for(let i=-fps;i<9*fps;i++){
      const cursor=30+i/fps
      const trim=i%2?250:-250
      clock.sample(cursor,100,1000/fps,3,trim,true)
      const sounds=cueSounds(score,clock.previousCursor,cursor)
      if(Object.values(sounds).some(Boolean))played.push(cursor)
      if(cursor===30)assert.deepEqual(sounds,hit)
      if(cursor===32)assert.deepEqual(sounds,{...none,flame:true})
      if(cursor===38)assert.deepEqual(sounds,{...none,firework:true})
      clock.sample(cursor,100,1000/fps,3,-trim,true)
      assert.deepEqual(cueSounds(score,clock.previousCursor,cursor),none)
    }
    assert.deepEqual(played,[30,32,38])
  }
  assert.deepEqual(cueSounds(score,29.96,30.16),hit)
  assert.deepEqual(cueSounds(score,4.99,5.01),none)
  assert.deepEqual(cueSounds(score,59.96,60.01),{...hit,firework:false})
})

test('transport discontinuities, long stalls and paused audition frames cannot replay sound history',()=>{
  const clock=new PresentationClock()
  clock.sample(29.8,100,16,0,0,true)
  clock.reset()
  clock.sample(30.1,100,16,0,0,true)
  assert.deepEqual(cueSounds(score,clock.previousCursor,30.1),none)
  clock.sample(31,100,16,0,0,false)
  clock.sample(32.01,100,16,0,0,true)
  assert.deepEqual(cueSounds(score,clock.previousCursor,32.01),none)
  assert.deepEqual(cueSounds(score,30.15,30.05),none)
  assert.deepEqual(cueSounds(score,29.98,31.1),none)
  assert.deepEqual(cueSounds(score,30.21,30.25),none)
})

test('manual sounds are one-shot commands and shutter previews remain silent',()=>{
  assert.deepEqual(cueSounds(score,9,9.05,new Set(['shutter'])),none)
  assert.deepEqual(cueSounds(score,9,9.05,new Set(['drop'])),hit)
  assert.deepEqual(cueSounds(score,9,9.05,new Set(['single','co2'])),{...none,firework:true,co2:true})
  assert.deepEqual(cueSounds(score,9.05,9.1),none)
  assert.deepEqual(cueSounds(score,29.98,30.01,new Set(['drop','salvo','flame'])),hit)
})

test('regular kick returns correct a grid that followed just one phrase of a drifting tempo',()=>{
  for(const bpm of [75,108,128,165]){
    const spb=60/bpm,duration=96*spb+.3
    const at=(i:number)=>.213+spb*(i+.09*Math.sin(2*Math.PI*i/48))
    const hits:number[]=[]
    for(let i=0;i<96;i++){
      if(i>=40&&i<48)continue
      hits.push(at(i),.77)
      if(i%8===2)hits.push(at(i+.5),.64)
    }
    const original=[...hits]
    const grid=stabilizeGrid({bpm:bpm*1.0078,offset:.213+.55*spb},hits,duration)
    const map=rhythmMap(grid.bpm,grid.offset,duration,{kick:hits,snare:[],hat:[],note:[]})
    const errors=[]
    for(let i=4;i<92;i++){
      if(i>=39&&i<49)continue
      const actual=musicalBeat((at(i)-grid.offset)*grid.bpm/60,map)
      errors.push(Math.abs(actual-i)*spb)
    }
    errors.sort((a,b)=>a-b)
    assert.ok(errors[Math.floor(errors.length*.95)]<.006)
    assert.deepEqual(hits,original)
  }
})

test('a sparse passage, an offbeat ostinato and conflicting tempi leave the global grid intact',()=>{
  const grid={bpm:120,offset:.2}
  const make=(n:number,at:(i:number)=>number)=>Array.from({length:n},(_,i)=>[at(i),.88]).flat()
  const timing=(i:number)=>.37+i*.5
  for(const hits of [
    make(18,timing),make(96,i=>timing(i)+.08),make(96,i=>i<48?timing(i):timing(48)+(i-48)*.525),
    make(96,i=>timing(i)+(i%2?.13:0)),make(96,i=>timing(i)+.05*Math.sin(i*.59)).map((v,i)=>i%2?.2:v)
  ])assert.equal(stabilizeGrid(grid,hits,48),grid)
})
