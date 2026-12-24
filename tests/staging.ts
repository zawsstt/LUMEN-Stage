import assert from 'node:assert/strict'
import test from 'node:test'
import { tracks } from '../src/audio/catalog.ts'
import type { Track,SectionType } from '../src/audio/types.ts'
import { config,type State } from '../src/config/runtime.ts'
import { Director,silent } from '../src/engine/director.ts'
import { bassReturns,stagingFor,surgeAt } from '../src/engine/drive.ts'
import { arrange } from '../src/engine/phrases.ts'
import { Scene,isMotif,isStory } from '../src/engine/repertoire.ts'
import { Sequence } from '../src/stage/sequence.ts'

// Analysis fixtures only: times and saliences, deliberately no audio files.
function song(gap=.353):Track {
  const kick:number[]=[]
  for(let t=.01;t<72;t+=gap)kick.push(t,1)
  const parts:[number,SectionType,number][]=[
    [0,'intro',.3],[8,'verse',.62],[20,'build',.65],[30,'drop',.96],
    [36,'build',.62],[41,'drop',.9],[47,'breakdown',.3],[55,'build',.65],
    [60,'drop',.91],[68,'outro',.21]
  ]
  return {id:'local-fixture',title:'',artist:'',genre:'',duration:72,bpm:168,offset:0,waveform:[],
    sections:parts.map(([t,type,e])=>({t,type,e,look:'L02',
      visual:{look:'L02',motif:'L11',voice:'kick',bars:Array(12).fill({gesture:'waves',voice:'kick'})}})),
    drops:[30,41,60].map(t=>({t,score:.8,fireworks:t===30})),
    accents:{kick,snare:[],hat:[],note:[]}}
}

function playback(track:Track){
  const d=new Director(),q=new Sequence()
  return (time:number,manual:Partial<State>={},live=true,fade=1)=>{
    const state=d.cue(config.defaults,track,time,time,silent,live,fade)
    Object.assign(state,manual)
    d.protect(state)
    q.update({...state,...d.frame})
    return {picture:{...q.program},frame:{...d.frame},panels:q.texture.slice(),beams:q.beams.slice()}
  }
}

test('one tempo and one set of sections supports three distinct shows without retiming the music',()=>{
  for(const [gap,mode] of [[1.61,'scenic'],[.69,'mixed'],[.353,'sweep']] as const){
    const track=song(gap),original=structuredClone(track)
    const score=arrange(track)
    assert.equal(stagingFor(score.drive),mode)
    const ids=score.cuts.flat().map(c=>c.id)
    assert.equal(ids.some(isStory),mode!=='sweep')
    assert.equal(ids.some(isMotif),mode!=='scenic')
    assert.ok(ids.includes(0))
    assert.deepEqual(track,original)
    assert.deepEqual(arrange({...track,id:'local-net-fixture'}).drive,score.drive)
  }
})

test('a pair of short peaks shares a moving prism, with live house chases either side',()=>{
  const track=song(),at=playback(track)
  assert.equal(at(25).picture.id,0)
  const start=at(30)
  assert.equal(start.picture.id,Scene.spectrum)
  assert.equal(start.picture.mix,1)
  assert.ok(start.picture.rigFocus<.1)
  for(let step=0;step<480;step++){
    const {picture:p}=at(30+step/30)
    assert.equal(p.id,start.picture.id)
    assert.equal(p.seed,start.picture.seed)
    assert.equal(p.second,undefined)
    assert.equal(p.partner,false)
  }
  const quarter=at(30+120/track.bpm)
  assert.ok(Math.abs((quarter.picture.phase-start.picture.phase+1)%1-.25)<1e-5)
  assert.equal(at(48).picture.id,0)
  assert.notEqual(at(60).picture.id,start.picture.id)
  assert.deepEqual(at(30),start)
  assert.deepEqual(at(30+.000001).picture.direction,at(29.999999).picture.direction)
  assert.ok(Math.abs(at(36).picture.phase-at(36-1e-6).picture.phase)<1e-5)
})

test('the ring shell knows its destination during the ascent and respects edits',()=>{
  const track=song(),at=playback(track)
  for(const t of [28.24,29.9,30,30.35])assert.equal(at(t).frame.burstForm,'rings')
  track.drops[0].form='palm'
  assert.equal(at(30).frame.burstForm,'palm')
  track.drops[0].fireworks=false
  assert.equal(at(30).frame.burst,100)
  assert.equal(at(30).picture.id,Scene.spectrum)
})

test('peak materials follow the chosen construction and a playlist rotates the full deck',()=>{
  const track=song()
  track.sections[3].visual!.motif='L04'
  assert.equal(playback(track)(30).picture.id,Scene.mercury)
  const d=new Director(),seen:number[]=[]
  for(let i=0;i<4;i++){
    const take={...track,id:'local-'+i}
    for(const t of [11,30,60]){
      d.cue(config.defaults,take,t,t,silent,true)
      const picture=d.frame.take!
      assert.ok(isMotif(picture.id))
      seen.push(picture.id)
    }
  }
  assert.equal(new Set(seen).size,12)
})

test('steady fast verses without a detected drop still alternate between the rig and moving studies',()=>{
  const track=song()
  track.sections=Array.from({length:6},(_,i)=>({...track.sections[1],t:i*12}))
  track.drops=[]
  const score=arrange(track)
  const ids=score.cuts.flat().map(c=>c.id)
  const patterns=ids.filter(isMotif)
  assert.ok(patterns.length>=2&&patterns.length<=4)
  assert.equal(new Set(patterns).size,patterns.length)
  assert.ok(ids.every(n=>!isStory(n)))
  assert.equal(score.rings,-1)
})

test('only a supported restart fires the fan, with no prefire or retrigger on the next hit',()=>{
  const track=song()
  track.accents!.kick=[.35,.8,1.74,.95,1.98,.83,2.1,.7,2.24,.9,3.4,1,5.74,.24,6.02,.22]
  track.drops=[{t:1.71,score:.55,fireworks:false}]
  const events=bassReturns(track)
  assert.deepEqual(events,[1.71])
  assert.equal(surgeAt(events,1.709999,168),0)
  assert.equal(surgeAt(events,1.71,168),1)
  assert.ok(surgeAt(events,1.98,168)<surgeAt(events,1.81,168))
  assert.equal(surgeAt(events,2.29,168),0)
  assert.equal(surgeAt(events,3.4,168),0)
  track.staging='sweep'
  const at=playback(track)
  assert.equal(at(1.71).frame.surge,1)
  assert.equal(at(1.71,{reduceFlash:true}).frame.surge,0)
  assert.equal(at(1.71,{reduceMotion:true}).frame.surge,0)
  assert.equal(at(1.71,{},false).frame.surge,0)
})

test('an override only changes this import and a pinned look retains control',()=>{
  const track=song(),at=playback(track)
  const before=at(30)
  track.staging='scenic'
  assert.ok(isStory(at(30).picture.id))
  track.staging='mixed'
  assert.ok(isStory(at(11).picture.id))
  assert.ok(isMotif(at(30).picture.id))
  track.staging=undefined
  assert.deepEqual(at(30),before)
  track.sections[3].pinned=true
  assert.equal(at(30).frame.drive,0)
  assert.equal(at(30).picture.id,0)
  assert.equal(at(30,{cinema:Scene.dragon}).picture.id,Scene.dragon)
  assert.equal(at(41,{cinema:Scene.classic}).picture.id,0)
  assert.equal(at(41,{coreMedia:2}).picture.id,0)
  assert.equal(at(41,{},true,0).picture.id,0)
  assert.equal(at(41,{reduceMotion:true}).picture.phase,.5)
  assert.equal(playback(tracks[0])(30).frame.drive,0)
})

test('a quiet release carries the same moving geometry across a change of Look',()=>{
  const track=song()
  track.staging='sweep'
  track.accents={kick:[46,1,48.5,1],snare:[],hat:[46.91,.12,47.1,.16],note:[]}
  track.sections[6].look=track.sections[6].visual!.look='L09'
  const ref=structuredClone(track),at=playback(track)
  const left=at(47-1e-6),join=at(47),mid=at(47+60/track.bpm)
  assert.ok(isMotif(join.picture.id))
  assert.equal(join.picture.id,left.picture.id)
  assert.equal(join.picture.seed,left.picture.seed)
  assert.equal(join.picture.route,left.picture.route)
  assert.equal(join.frame.look,'L09')
  assert.ok(Math.abs(join.picture.phase-left.picture.phase)<1e-5)
  assert.ok(join.picture.focus>.999&&left.picture.focus>.999)
  assert.ok(Math.abs(mid.picture.focus-.5)<.00001)
  assert.equal(at(47+120/track.bpm+.001).picture.id,Scene.idle)
  assert.deepEqual(at(47),join)
  assert.deepEqual(track,ref)
  const end=at(68)
  assert.ok(isMotif(end.picture.id))
  assert.equal(at(69).picture.id,Scene.idle)
})

test('a real attack, a manual mark or a locked section keeps the original cut',()=>{
  const run=(change:(t:Track)=>void)=>{
    const track=song()
    track.staging='sweep'
    track.accents={kick:[],snare:[],hat:[],note:[]}
    change(track)
    assert.equal(playback(track)(47).picture.id,Scene.idle)
  }
  run(t=>t.accents!.kick.push(47.03,.9))
  run(t=>t.accents!.snare.push(46.9,.7))
  run(t=>t.accents!.note.push(47.59,0))
  run(t=>t.accents!.hat.push(47,.6))
  run(t=>t.drops.push({t:47.01,fireworks:false,score:.77}))
  run(t=>t.sections[6].pinned=true)
  run(t=>t.sections[5].pinned=true)
  run(t=>t.sections[7].t=47.65)
})

test('moving a mark in place refreshes the handover without redealing the geometry',()=>{
  const track=song()
  track.staging='sweep'
  track.accents={kick:[],snare:[],hat:[],note:[]}
  const at=playback(track),held=at(47).picture
  assert.ok(isMotif(held.id))
  track.drops[1].t=47.025
  assert.equal(at(47).picture.id,Scene.idle)
  track.drops[1].t=41
  assert.deepEqual(at(47).picture,held)
})
