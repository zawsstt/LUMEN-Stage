import test from 'node:test'
import assert from 'node:assert/strict'
import { arrange, Edits, type Analysis } from '../src/audio/arrange.ts'
import { moveMarker } from '../src/audio/markers.ts'
import type { Track } from '../src/audio/types.ts'
import { config } from '../src/config/runtime.ts'
import { Director, silent } from '../src/engine/director.ts'
import { cueSounds } from '../src/engine/cueSound.ts'

const index=47
// Cached features only. The energy window nominates a quiet beat just
// before a burst. The first high-frequency edge precedes its bass crest.
function burst(bpm=103,delay=1.05):Analysis{
  const beat=60/bpm,offset=.137,t=offset+index*beat,onset=t+delay*beat
  const bass=Array(160).fill(.25),beatEnergy=Array(160).fill(.33)
  bass.splice(index-2,5,.003,.002,.02,.76,.69)
  beatEnergy.splice(index-2,5,.012,.004,.04,.82,.73)
  return {bpm,offset,duration:offset+160*beat,waveform:[],beatEnergy,bass,loudest:null,
    candidates:[{t,rise:.94,rank:.88,confidence:.49}],
    accents:{kick:[t-4*beat,.8,onset,.96,onset+.3*beat,.77,onset+.6*beat,.79,
      onset+.92*beat,.66,onset+1.25*beat,.8],
      snare:[t-4*beat,.78,onset-.037,.93,onset+.19*beat,.84],hat:[],note:[]}}
}
function score(f:Analysis,take=0,buildThreshold=.3,dropThreshold=.4):Track{
  return {id:'local-test',artist:'',title:'',genre:'',
    ...arrange(f,{buildThreshold,dropThreshold},take)}
}

test('a dense return follows its measured attack on different grids, with no tempo or global time shift',()=>{
  for(const [bpm,delay] of [[84,.97],[103,1.05],[142,1.09]]){
    const f=burst(bpm,delay),original=structuredClone(f)
    const track=score(f),edge=f.accents!.snare[2],candidate=f.candidates[0].t
    const baseline=score({...f,bass:undefined})
    assert.equal(baseline.drops[0].t,candidate)
    assert.deepEqual(track.drops,[{...baseline.drops[0],t:edge}])
    assert.equal(track.sections.find(s=>s.type==='drop')?.t,edge)
    const other=(a:Track)=>a.sections.filter(s=>s.type!=='drop').map(s=>s.t)
    assert.deepEqual(other(track),other(baseline))
    assert.equal(track.bpm,bpm)
    assert.deepEqual(track.rhythm,baseline.rhythm)
    assert.deepEqual(f,original)
    const d=new Director()
    d.cue(config.defaults,track,edge,edge,silent,true)
    assert.equal(d.frame.drop,0)
    assert.equal(d.frame.snareAge,0)
    assert.equal(cueSounds(track,candidate-.01,candidate).firework,false)
    assert.equal(cueSounds(track,edge-.01,edge).firework,true)
  }
})

test('skip continuous bass, isolated hits, weak or absent evidence and competing pickups',()=>{
  const changes:((f:Analysis)=>void)[]=[
    f=>{f.bass=undefined},
    f=>{f.bass![index]=.45},
    f=>{f.beatEnergy[index-1]=.45},
    f=>{f.bass![index+2]=.05},
    f=>{f.beatEnergy[index+2]=.03},
    f=>{f.accents!.kick[0]=f.candidates[0].t},
    f=>{f.accents!.kick[3]=.24},
    f=>{f.accents!.kick.splice(4,4)},
    f=>{f.accents!.kick.length=10},
    f=>{f.accents!.snare=[]},
    f=>{f.accents!.snare[2]-=.09},
    f=>{f.accents!.snare[3]=.18},
    f=>{f.accents!.snare[0]=f.accents!.snare[2]-.15},
    f=>{f.candidates[0].confidence=.36},
    f=>{f.candidates[0].rise=.52},
  ]
  for(const change of changes){
    const f=burst()
    change(f)
    assert.equal(score(f).drops[0].t,f.candidates[0].t,change.toString())
  }
  for(const delay of [.03,.56,1.33]){
    const f=burst(88,delay)
    assert.equal(score(f).drops[0].t,f.candidates[0].t)
  }
})

test('manual edits to a corrected burst survive variations and threshold changes',()=>{
  const f=burst(),history=new Edits()
  let base=score(f),edited=structuredClone(base)
  const i=moveMarker(edited,0,base.drops[0].t+.16)
  const chosen=edited.drops[0].t
  edited.sections[i].look='L04'
  edited.sections[i].pinned=true
  edited.drops[0].fireworks=false
  for(const threshold of [.3,.8,.3]){
    const next=score(f,5,threshold)
    edited=history.apply(structuredClone(next),base,edited)
    base=next
    if(threshold===.8){assert.equal(edited.drops.length,0);continue}
    assert.equal(edited.drops[0].t,chosen)
    assert.equal(edited.drops[0].fireworks,false)
    assert.equal(edited.sections[i].t,chosen)
    assert.equal(edited.sections[i].look,'L04')
  }
})

test('a temporary match with automatic fireworks does not erase a manual choice',()=>{
  for(const manual of [true,false]){
    const f=burst(),history=new Edits()
    const automatic=(on:boolean)=>score(f,0,.3,on?.4:.8)
    let base=automatic(!manual),edited=structuredClone(base)
    edited.drops[0].fireworks=manual
    for(const on of [manual,manual,!manual]){
      const next=automatic(on)
      assert.equal(next.drops[0].fireworks,on)
      edited=history.apply(structuredClone(next),base,edited)
      base=next
      assert.equal(edited.drops[0].fireworks,manual)
    }
    // Toggling back to the current automatic choice releases the edit.
    edited.drops[0].fireworks=!manual
    const result=history.apply(automatic(manual),base,edited)
    assert.equal(result.drops[0].fireworks,manual)
  }
})

test('a paper-only fallback at the same time cannot overwrite a hidden firework edit',()=>{
  const f=burst(),history=new Edits(),base=score(f,0,.3,.8),edited=structuredClone(base)
  edited.drops[0].fireworks=true
  f.loudest=base.drops[0].t
  const paper=score(f,0,1)
  const hidden=history.apply(structuredClone(paper),base,edited)
  assert.deepEqual(hidden.drops,[{t:f.loudest,score:0,fireworks:false}])
  assert.equal(history.apply(structuredClone(base),paper,hidden).drops[0].fireworks,true)
})
