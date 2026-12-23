import test from 'node:test'
import assert from 'node:assert/strict'
import {arrange,Edits,type Analysis} from '../src/audio/arrange.ts'
import {moveMarker} from '../src/audio/markers.ts'
import {variationCount} from '../src/audio/lights.ts'
import type {Track} from '../src/audio/types.ts'
import {config} from '../src/config/runtime.ts'
import {Director,silent} from '../src/engine/director.ts'
import {Sequence,Layout} from '../src/stage/sequence.ts'
import {CHANNELS,RIM} from '../src/stage/channels.ts'

function sample():Analysis{
  return {bpm:120,duration:109,offset:0,waveform:[.21,.65,.74,.41],loudest:null,
    candidates:[32,76].map(t=>({t,rise:.96,rank:.91,confidence:.89})),
    beatEnergy:Array.from({length:218},(_,i)=>i<32||i>=96&&i<=114?.23:.84),
    accents:{kick:[.182,1,1.203,.9,32,1,32.391,.86,76,1],note:[4.15,2,4.46,4,5.12,6],
      snare:[2.212,.8,3.511,.9,16.21,1,16.33,1],hat:[3,.6,4,.6]}}
}
function song(features:Analysis,take=0):Track{
  return {id:'local-demo',title:'Lab',artist:'test',genre:'local',...arrange(features,config.defaults,take)}
}
function inspect(track:Track,t:number,steady=false) {
  const d=new Director(),seq=new Sequence()
  const s=d.cue({...config.defaults,reduceFlash:steady,reduceMotion:steady},track,t,t,silent,true)
  d.protect(s)
  seq.update({...s,...d.frame})
  return {s,seq,d}
}
const strikes=(s:Sequence)=>s.pixels.some((x,i)=>i>=CHANNELS*4&&i%4===0&&x>0)

test('each adjacent version, including wraparound, changes palette and motif but never song time or effects',()=>{
  const data=sample()
  for(const f of [data,{...data,duration:1.2,candidates:[]},{...data,duration:17,candidates:[],accents:undefined}]){
    const versions=Array.from({length:variationCount},(_,i)=>song(f,i))
    const fingerprint=JSON.stringify(f)
    assert.equal(variationCount,12)
    for(let j=0;j<versions[0].sections.length;j++){
      const cards=versions.map(s=>s.sections[j])
      assert.equal(new Set(cards.map(s=>s.look+s.visual?.motif)).size,variationCount)
    }
    assert.deepEqual(song(f,variationCount),versions[0])
    assert.deepEqual(song(f,-1),versions.at(-1))
    for(const [i,show] of versions.entries()){
      const next:Track=versions[(i+1)%variationCount]
      assert.equal(show.arrangement?.index,i)
      assert.notEqual(show.arrangement?.name,next.arrangement?.name)
      assert.deepEqual(show.drops,next.drops)
      assert.equal(show.accents,f.accents)
      assert.deepEqual(show.sections.map(s=>s.t),next.sections.map(s=>s.t))
      for(const [j,sec] of show.sections.entries()){
        const b=next.sections[j]
        assert.notEqual(sec.look,b.look)
        assert.notEqual(sec.visual?.motif,b.visual?.motif)
        assert.ok(sec.visual?.bars.length)
        assert.notEqual(sec.look,show.sections[j-1]?.look)
        assert.notEqual(sec.visual.motif,show.sections[j-1]?.visual?.motif)
        assert.ok(Object.hasOwn(config.looks,sec.look))
        assert.ok(Object.hasOwn(config.looks,sec.visual.motif))
        assert.ok(sec.visual.bars.every(bar=>!!bar.gesture))
      }
    }
    assert.equal(JSON.stringify(f),fingerprint)
  }
})

test('local cues follow the measured instrument, including off-grid hits and rests at fixed BPM',()=>{
  const f=sample(),show=song(f)
  assert.deepEqual(show.sections[0].visual!.bars.slice(0,4).map(x=>x.voice),['kick','snare','note','rest'])
  for(const t of [.182,2.212,4.15]){
    assert.equal(strikes(inspect(show,t+.02).seq),true)
    assert.equal(strikes(inspect(show,t-.08).seq),false)
    assert.equal(strikes(inspect(show,t+.02,true).seq),false)
  }
  const swapped=song({...f,accents:{kick:[],snare:f.accents!.kick,hat:[],note:[]}})
  assert.equal(swapped.sections[0].visual!.bars[0].voice,'snare')
  assert.equal(swapped.sections[0].visual!.bars[1].voice,'rest')
  assert.equal(strikes(inspect(swapped,2.232).seq),false)
  assert.equal(inspect(show,32.01).seq.layout,Layout.canvas)
  assert.equal(strikes(inspect(show,32.01).seq),true)
  const layouts=new Set<number>(),heads=new Set<number>()
  for(let i=0;i<variationCount;i++){
    const {seq}=inspect(song(f,i),32.01)
    layouts.add(seq.layout);heads.add(seq.move)
    assert.ok(strikes(seq))
  }
  assert.ok(layouts.size>=3 && heads.size>=3)
  const precise=song({...f,accents:{kick:[.181,1,1.253,1],snare:[],note:[],hat:[]}})
  const hits=(t:number)=>inspect(precise,t).seq.beams.map(v=>Number(v>.01))
  precise.sections[0].visual!.bars[0].gesture='split'
  assert.deepEqual(hits(.205),hits(.551))
  assert.notDeepEqual(hits(.551),hits(1.28))
})

test('the picture entrance cannot light the towers before an imported note or renew a silent bar',()=>{
  const showing=song(sample())
  const open=(t:number)=>{
    const {beams}=inspect(showing,t).seq
    return [...beams.keys()].filter(i=>beams[i]>.01)
  }
  assert.deepEqual(open(.175),[])
  assert.equal(open(.205).length,4)
  assert.deepEqual(open(.205),open(.551))
  assert.deepEqual(open(1.14),[])
  assert.equal(open(2.23).length,4)
  assert.equal(open(4.18).length,4)
  assert.deepEqual(open(6.2),[])
  assert.deepEqual(open(7.85),[])
})

test('edits survive rerolls, even an explicit pin equal to its automatic value, and can rejoin automatic mode',()=>{
  const f=sample(),history=new Edits()
  let base=song(f), edited=structuredClone(base)
  const keep=edited.sections[0].look
  edited.sections[0].pinned=true
  edited.drops[1].fireworks=false
  const index=moveMarker(edited,0,32.125)
  edited.sections[index].look='L07'
  edited.sections[index].pinned=true
  for(const n of [1,7,3]){
    const next=song(f,n)
    edited=history.apply(structuredClone(next),base,edited)
    base=next
    assert.equal(edited.sections[0].look,keep)
    assert.equal(edited.sections[index].look,'L07')
    assert.equal(edited.sections[index].t,32.13)
    assert.equal(edited.drops[1].fireworks,false)
    const {s,d}=inspect(edited,32.16)
    assert.equal(s.pattern,config.looks.L07.pattern)
    assert.equal(d.frame.barCues,null)
  }
  edited.sections[0].pinned=false
  edited.sections[0].look=edited.sections[0].visual!.look
  const released=history.apply(song(f,4),base,edited)
  assert.equal(released.sections[0].look,song(f,4).sections[0].look)
  assert.ok(inspect(released,.45).d.frame.barCues)
})

test('local directions are seekable, respect a forced Look and leave continuous imagery under accents',()=>{
  const f=sample()
  for(let i=0;i<variationCount;i++){
    const show=song(f,i),d=new Director(),seq=new Sequence()
    const capture=(t:number)=>{
      const state=d.cue(config.defaults,show,t,t,silent,true)
      d.protect(state)
      seq.update({...state,...d.frame})
      return seq.texture.slice()
    }
    const first=capture(2.234)
    for(const t of [32.015,32.1,75.92,76,.19,4.16,6,12,23,1.214]){
      const data=capture(t)
      assert.ok(data.subarray(0,RIM*4).some((v,n)=>n%4===0&&v>6))
      assert.ok(data.subarray(CHANNELS*4,CHANNELS*8).every((v,n)=>n%4!==3||v===0))
    }
    assert.deepEqual(capture(2.234),first)
    const state=d.cue(config.defaults,show,2,2,silent,true)
    d.frame.look='L08';d.light(state,silent)
    assert.equal(state.pattern,config.looks.L08.pattern)
    assert.equal(d.frame.barCues,null)
  }
})
