import assert from 'node:assert/strict'
import test from 'node:test'
import type { Track } from '../src/audio/types.ts'
import { config,type State } from '../src/config/runtime.ts'
import { Director,silent,type Frame } from '../src/engine/director.ts'
import { floorHeads,towers } from '../src/stage/channels.ts'
import { Move,Sequence } from '../src/stage/sequence.ts'

// Detector output with a bass gap and four off-grid attacks. No Drop marker
// or firework is needed for an actual kick to open the overhead rig.
const start=2.103
const track:Track={
  id:'local-rig',title:'',artist:'',genre:'',bpm:168,duration:14,offset:0,
  waveform:[],staging:'sweep',drops:[],
  sections:[{type:'drop',t:0,e:.94,look:'L02',visual:{look:'L02',motif:'L02',
    voice:'kick',bars:Array(10).fill({voice:'kick',gesture:'split'})}}],
  accents:{kick:[start,1,2.477,.91,2.826,.9,3.186,.83],snare:[],hat:[],note:[]}
}
function sample(t:number,patch:Partial<State>={},frame:Partial<Frame>={},show=new Sequence()){
  const d=new Director()
  const state=d.cue(config.defaults,track,t,t,silent,true)
  Object.assign(state,patch)
  d.protect(state)
  show.update({...state,...d.frame,...frame})
  return show
}
const lit=(a:Float32Array)=>[...a.keys()].filter(i=>a[i]>.01)
const power=(a:Float32Array)=>a.reduce((s,x)=>s+x,0)

test('a measured return opens mirrored wings, a crest pair and two outer floor heads',()=>{
  const before=sample(start-.001),hit=sample(start),rest=sample(4.2)
  for(const s of [before,rest]){
    assert.equal(s.program.focus,1)
    assert.equal(power(s.beams)+power(s.lasers)+power(s.floor),0)
  }
  const open=lit(hit.beams).map(i=>towers[i])
  assert.equal(open.length,10)
  assert.equal(open.filter(h=>h.crown).length,2)
  for(const h of open)assert.ok(open.some(k=>k.side!==h.side&&k.pair===h.pair))
  assert.deepEqual(lit(hit.lasers),[9,13])
  assert.deepEqual(lit(hit.floor),[0,3])
  assert.deepEqual(floorHeads.map(i=>hit.spots[i]),[...hit.floor])
  assert.ok(power(hit.beams)>power(sample(start+.3).beams))
  assert.ok(Math.abs(before.beamPose.swing-hit.beamPose.swing)<.002)
  assert.ok(Math.abs(hit.beamPose.swing-rest.beamPose.swing)>1.4)
})

test('fireworks get clear sky while the wing groups stay on the beat',()=>{
  const shell=sample(start,{fireworks:1},{burst:0})
  const clean=sample(start,{fireworks:0},{burst:0})
  assert.equal(power(shell.lasers),0)
  assert.ok(power(clean.lasers)>0)
  assert.ok(power(shell.beams)>0&&power(shell.beams)<power(clean.beams))
  const dark=sample(start,{beam:0,laser:0})
  assert.equal(power(dark.beams)+power(dark.spots)+power(dark.floor)+power(dark.lasers),0)
  assert.equal(power(sample(start,{spotLevel:0}).floor),0)
})

test('a house pickup sweeps outward on the existing axes and hands the chase back',()=>{
  const house:Partial<Frame>={section:'build',take:{id:0,start:0,span:32,seed:2,direction:1,route:1}}
  const at=(t:number)=>sample(t,{},house)
  for(const delay of [0,1/30,2/30,.12]){
    const s=at(start+delay)
    assert.equal(s.program.id,0)
    assert.equal(s.beamPose.mix,0)
    assert.equal(lit(s.beams).length,10)
    for(let i=0;i<12;i++)assert.equal(s.beams[i+24],s.beams[i+36])
  }
  const early=at(start),late=at(start+.28)
  assert.ok(early.beams[25]>early.beams[31])
  assert.ok(late.beams[25]<late.beams[31])
  for(const t of [start-.001,start+.81]){
    const old=sample(t,{},{...house,drive:0})
    assert.deepEqual(at(t).beams,old.beams)
    assert.deepEqual(at(t).lasers,old.lasers)
  }
  for(const patch of [{beamRoute:Move.fan},{wingLevel:0,leftMedia:3},{reduceFlash:true},{cinema:8}]){
    assert.deepEqual(sample(start,patch,house).beams,sample(start,patch,{...house,drive:0}).beams)
  }
})

test('beam staging preserves LED data, manual routing and comfort settings across seeks',()=>{
  const hit=sample(start),plain=sample(start,{beamRoute:Move.off})
  assert.deepEqual(hit.texture,plain.texture)
  assert.deepEqual(hit.banks.sourceB,plain.banks.sourceB)
  for(const patch of [{beamRoute:Move.relay},{beamRoute:Move.off},{strikeStyle:1},{cinema:1},
    {cinemaRoute:2},{speed:0},{reduceMotion:true},{reduceFlash:true},{pattern:0}]){
    const old=sample(start,patch,{drive:0})
    const now=sample(start,patch,{},sample(2.15))
    assert.equal(now.beamPose.mix,0)
    for(const k of ['beams','floor','lasers','spots'] as const)assert.deepEqual(now[k],old[k])
  }
  assert.equal(sample(start,{},{pinned:true}).beamPose.mix,0)
  assert.equal(sample(start,{},{barCues:null}).beamPose.mix,0)
  const again=sample(start,{},{},sample(4.7))
  assert.deepEqual(again.beamPose,hit.beamPose)
  assert.deepEqual(again.beams,hit.beams)
  assert.deepEqual(again.lasers,hit.lasers)
})
