import test from 'node:test'
import assert from 'node:assert/strict'
import { arrange, Edits, type Analysis } from '../src/audio/arrange.ts'
import { extract } from '../src/audio/features.ts'
import { moveMarker } from '../src/audio/markers.ts'
import type { Track } from '../src/audio/types.ts'
import { config } from '../src/config/runtime.ts'
import { Director, silent } from '../src/engine/director.ts'
import { cueSounds } from '../src/engine/cueSound.ts'

function score(f:Analysis,take=0,threshold=.3):Track {
  return {id:'local-test',artist:'',title:'',genre:'',...arrange(f,{...config.defaults,buildThreshold:threshold},take)}
}

// Audio only. Deliberately keep the reference sample positions out of the
// detector. The bass cuts out for eight beats while the snare keeps rolling.
test('a drifting build re-enters on the measured kick, even between grid points',()=>{
  const rate=22050,period=60/128
  const sample=(i:number)=>Math.round(rate*(.213+period*(i+.09*Math.sin(i*Math.PI/24))))
  const pcm=new Float32Array(sample(96))
  let seed=12345678
  function hit(i:number,voice:'kick'|'snare'|'hat',gain:number) {
    const start=sample(i)
    for(let j=0;j<rate*(voice==='hat'?.07:.22);j++){
      const t=j/rate
      const noise=(seed=Math.imul(seed,1664525)+1013904223|0)/2147483648
      const x=voice==='kick'?Math.exp(-17*t)*Math.sin(.14+2*Math.PI*(54*t+1.58*(1-Math.exp(-61*t)))):
        voice==='snare'?Math.exp(-28*t)*(.39*Math.sin(2*Math.PI*183*t)+.83*noise):
        Math.exp(-74*t)*(.2*noise+.54*Math.sin(2*Math.PI*8427*t)+.4*Math.sin(2*Math.PI*6901*t))
      pcm[start+j]+=gain*x
    }
  }
  for(let i=0;i<96;i++){
    const build=i>=32&&i<40
    if(!build)hit(i,'kick',i<32?.49:i%4===0?.79:.69)
    if(i%2||build)hit(i,'snare',.31)
    if(build)hit(i+.5,'snare',.22)
    if(!build&&i%8===2)hit(i+.5,'kick',.6)
    else hit(i+.5,'hat',.14)
  }
  const f=extract(pcm,rate),track=score(f),at=track.drops[0].t
  assert.ok(Math.abs(at-sample(40)/rate)<.003)
  assert.equal(track.sections.find(s=>s.type==='drop')?.t,at)
  const d=new Director()
  d.cue(config.defaults,track,at,at,silent,true)
  assert.equal(d.frame.drop,0)
  assert.equal(d.frame.kickAge,0)
  assert.equal(cueSounds(track,at-.01,at).cheer,true)
  assert.equal(cueSounds(track,at,at+.02).cheer,false)
})

function build(t=32.46):Analysis{
  return {bpm:120,duration:90,offset:0,waveform:[],beatEnergy:Array(180).fill(.23),loudest:null,
    candidates:[{t:32,rise:.78,rank:.91,confidence:.82}],
    accents:{kick:[26,.8,26.5,.81,27,.92,t,.95,t+.5,.87,t+1,.8],snare:[],hat:[],note:[]}}
}

test('refine only clear bass returns, preserving the original features and adjacent cuts',()=>{
  for(const t of [31.913,32.461]){
    const f=build(t),original=structuredClone(f)
    const baseline=score({...f,accents:undefined}),next=score(f)
    assert.equal(next.drops[0].t,t)
    const cuts=(s:Track)=>s.sections.filter(e=>e.type!=='drop').map(e=>e.t)
    assert.deepEqual(cuts(next),cuts(baseline))
    assert.equal(next.drops[0].score,baseline.drops[0].score)
    assert.deepEqual(f,original)
  }
})

test('skip continuous, faint, isolated, syncopated or ambiguous hits and silent passages',()=>{
  for(const mutate of [
    (f:Analysis)=>{f.accents!.kick.splice(0,6,30.96,.8,31.46,.81,31.96,.92)},
    (f:Analysis)=>{f.accents!.kick[7]=.23},
    (f:Analysis)=>{f.accents!.kick.length=8},
    (f:Analysis)=>{f.accents!.kick[8]=32.71},
    (f:Analysis)=>{f.accents!.kick.splice(8,0,32.58,.97)},
    (f:Analysis)=>{f.candidates[0].confidence=.31},
    (f:Analysis)=>{f.candidates[0].rise=.38},
    (f:Analysis)=>{f.beatEnergy.fill(0)},
    (f:Analysis)=>{f.accents=undefined},
  ]){
    const f=build()
    mutate(f)
    assert.equal(score(f).drops[0].t,32,mutate.toString())
  }
  for(const t of [31.78,32.64])assert.equal(score(build(t)).drops[0].t,32)
  const f=build()
  f.loudest=32
  assert.deepEqual(score(f,0,1).drops,[{t:32,score:0,fireworks:false}])
})

test('manual timing and pinned looks survive variations and hiding the automatic drop',()=>{
  const f=build(),history=new Edits()
  let base=score(f),edited=structuredClone(base)
  const i=moveMarker(edited,0,32.18)
  edited.sections[i].look='L07'
  edited.sections[i].pinned=true
  edited.sections[i-1].pinned=true
  edited.drops[0].fireworks=false
  const saved=edited.sections[i-1]
  for(const threshold of [.3,1,.3]){
    const next=score(f,3,threshold)
    edited=history.apply(structuredClone(next),base,edited)
    base=next
    if(threshold===1){assert.equal(edited.drops.length,0);continue}
    assert.equal(edited.drops[0].t,32.18)
    assert.equal(edited.drops[0].fireworks,false)
    assert.equal(edited.sections[i].t,32.18)
    assert.equal(edited.sections[i].look,'L07')
    assert.equal(edited.sections[i-1].t,saved.t)
    assert.equal(edited.sections[i-1].look,saved.look)
    assert.deepEqual(edited.rhythm,next.rhythm)
  }
})
