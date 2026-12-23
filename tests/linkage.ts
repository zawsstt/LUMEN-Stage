import assert from 'node:assert/strict'
import test from 'node:test'
import { tracks } from '../src/audio/catalog.ts'
import type { Track } from '../src/audio/types.ts'
import { config,type State } from '../src/config/runtime.ts'
import { arrange,ScreenScore } from '../src/engine/phrases.ts'
import { Director,silent } from '../src/engine/director.ts'
import { Scene,isMotif,isStory,sceneName,sceneId,sceneLabels,Relay,relayId,relayName,relayLabels } from '../src/engine/repertoire.ts'
import { kineticNames } from '../src/stage/art/kinetic.ts'
import { motifNames } from '../src/stage/art/motifs.ts'
import { Sequence } from '../src/stage/sequence.ts'
import { CHANNELS,panels,wingAddress,WING } from '../src/stage/channels.ts'

const tide=tracks[0]
const opts={cinema:Scene.shutter,cinemaLength:2}
const sum=(values:Float32Array)=>values.reduce((t,x)=>t+x,0)
function rig(track:Track=tide){
  const director=new Director(),show=new Sequence()
  return (t:number,patch:Partial<State>={})=>{
    const s=director.cue(config.defaults,track,t,t,silent,true)
    Object.assign(s,patch)
    director.protect(s)
    show.update({...s,...director.frame})
    return show
  }
}

test('scene addresses are stable, unique and shareable, including the legacy selection',()=>{
  assert.equal(Scene.classic,8)
  assert.deepEqual(sceneLabels.slice(Scene.shutter),motifNames)
  assert.deepEqual(sceneLabels.slice(Scene.armillary,Scene.aurora),kineticNames)
  assert.equal(new Set(sceneLabels).size,34)
  for(const [i] of sceneLabels.entries())assert.equal(sceneId(sceneName(i)!),i)
  for(const [i] of relayLabels.entries())assert.equal(relayId(relayName(i)!),i)
  for(const s of ['__proto__','toString','-1','1','wall&scene=classic',''])
    assert.equal(relayId(s),0)
})

test('twelve different peak studies precede any repeat in album order and static levels cannot change the plan',()=>{
  const deck:number[]=[],shots:number[]=[]
  for(const track of tracks){
    const take=arrange(track).cuts.flat()
    const scenes=take.filter(s=>isStory(s.id))
    assert.equal(new Set(scenes.map(cue=>cue.id)).size,scenes.length,track.id)
    for(const cue of take){
      if(isMotif(cue.id))deck.push(cue.id)
      if(isStory(cue.id))shots.push(cue.span)
    }
    assert.deepEqual(arrange(structuredClone(track)).cuts.flat(),take)
  }
  assert.equal(new Set(deck.slice(0,12)).size,12)
  assert.ok(shots.filter(span=>span>=24).length/shots.length>.8)
  const imported={...tide,id:'local-refrain',title:'demo',arrangement:{name:'I',index:0,count:3}}
  const a=arrange(imported),b=arrange({...imported,title:'remix'})
  const c=arrange({...imported,arrangement:{name:'II',index:1,count:3}})
  const ids=(run:typeof a)=>run.cuts.flat().map(v=>v.id)
  assert.notDeepEqual(ids(a),ids(b))
  assert.notDeepEqual(ids(a),ids(c))
})

test('a set of imported songs uses complete rounds without spending another pattern on a seek or replay',()=>{
  const screen=new ScreenScore()
  const sample=(i:number):Track=>({...tide,id:(i%2?'local-net-':'local-')+i,bpm:120,
    title:'Test '+i,duration:24,drops:[],sections:[0,8,16].map((t,k)=>({
      type:k===1?'verse':'drop',look:'L02',e:.8,t
    }))})
  const read=(track:Track)=>[0,2].map(i=>{
    const shot=screen.read(track,i,0,config.defaults).take!
    assert.ok(isMotif(shot.id))
    return shot.id
  })
  const first=read(sample(0)),deck=[...first]
  for(let i=1;i<18;i++){
    const song=sample(i)
    // The first encounter may be a jump into the second drop.
    screen.read(song,2,12,config.defaults)
    const picks=read(song)
    deck.push(...picks)
    assert.deepEqual(read(structuredClone(song)),picks)
    assert.deepEqual(read(sample(0)),first)
    const track=tracks[i%tracks.length]
    assert.equal(screen.read(track,0,0,config.defaults).take?.id,arrange(track).cuts[0][0].id)
  }
  for(let i=0;i<deck.length;i+=12){
    assert.equal(new Set(deck.slice(i,i+12)).size,12)
    if(i)assert.ok(!deck.slice(i-3,i).includes(deck[i]))
  }
})

test('both sides of a splice resolve to the same live poses and complementary per-panel weights',()=>{
  const cue=rig()
  for(const t of [15,22.5,30,33.75,41.25,60,75,82.5,90,97.5,105]){
    const out=cue(t-.000001),before=structuredClone(out.program),weights=out.banks.sourceB.slice()
    assert.ok(before.ahead&&before.second&&!before.partner)
    const after=cue(t)
    const p=after.program
    assert.ok(p.second&&!p.partner&&!p.ahead)
    assert.equal(p.second.id,before.id)
    assert.equal(p.id,before.second.id)
    assert.ok(Math.abs(p.phase-before.second.phase)<.00001)
    assert.ok(Math.abs(p.second.phase-before.phase)<.00001)
    for(const [i,w] of weights.entries())assert.ok(Math.abs(1-w-after.banks.sourceB[i])<.00003)
    assert.equal(before.mix,1)
    assert.equal(p.mix,1)
    assert.ok(Math.max(...weights)-Math.min(...weights)>.01)
    const texture=after.texture.slice()
    cue(11.25)
    assert.deepEqual(cue(t).texture,texture)
  }
})

test('all eight bank programs have distinct physical output and keep the foreground on the iris',()=>{
  const cue=rig(),signatures=new Set<string>()
  for(let route=2;route<=9;route++){
    const read=(t:number)=>cue(t,{...opts,cinemaRoute:route})
    const shots:number[]=[]
    for(const t of [31.04,31.15,31.46,31.95,32.17,32.82]){
      const show=read(t)
      assert.equal(show.program.route,route)
      assert.ok(show.program.partner)
      assert.notEqual(show.program.id,show.program.second?.id)
      assert.ok(show.banks.sourceB.slice(0,48).every(w=>!w))
      assert.ok(show.banks.sourceB.every(w=>w>=0&&w<=1))
      shots.push(...show.banks.sourceB.map(x=>Math.round(x*100)))
    }
    assert.ok(shots.some(n=>n>30))
    signatures.add(shots.join(','))
    const held=read(32.15)
    const tex=held.texture.slice(),beams=held.beams.slice(),spots=held.spots.slice()
    cue(10.2,{cinema:Scene.rail})
    const replay=read(32.15)
    assert.deepEqual(replay.texture,tex)
    assert.deepEqual(replay.beams,beams)
    assert.deepEqual(replay.spots,spots)
    assert.equal(sum(replay.lasers),0)
  }
  assert.equal(signatures.size,8)
})

test('measured syncopation hands the wing to its partner at the actual kick',()=>{
  const hits=[0,1,.64,1,1.73,1,2.14,1,3.052,.85,3.42,.86,4.277,1]
  const song:Track={...tide,bpm:156,id:'local-shift',duration:18,drops:[],
    sections:[{t:0,type:'verse',look:'L02',e:.6}],
    accents:{kick:hits,snare:[],note:[],hat:[]}}
  const cue=rig(song)
  const side=(t:number)=>{
    const a=cue(t,{...opts,cinemaRoute:Relay.answer})
    return Math.sign(sum(a.banks.energy.slice(WING+36))-sum(a.banks.energy.slice(WING,WING+36)))
  }
  assert.notEqual(side(3.051),side(3.052))
  assert.equal(side(3.052),side(3.064))
  assert.equal(side(3.05),side(3.051))
  assert.equal(side(3.42),-side(3.052))
})

test('brief peaks share the main shot but change physical banks, never a legacy or black frame',()=>{
  const spb=60/174
  const song:Track={...tide,bpm:174,id:'local-rapid',duration:44*spb,
    sections:[0,16,19,23,26,30,32].map((beat,i)=>({t:beat*spb,
      type:i===0||i===6?'verse':i%2?'drop':'build',e:i%2?.95:.56,look:'L02'})),
    drops:[16,23,30].map(b=>({t:b*spb,score:.9,fireworks:true}))}
  const read=rig(song)
  const main=read(9*spb).program.id
  const routes=new Set<number>()
  let phase=0
  for(let j=10;j<32;j+=.125){
    const a=read(j*spb)
    assert.equal(a.program.id,main)
    assert.equal(a.program.focus,1)
    assert.ok(a.program.phase>phase)
    phase=a.program.phase
    if([16,23,30].includes(j)){
      routes.add(a.program.route)
      assert.ok(sum(a.beams)>0)
    }
  }
  assert.equal(routes.size,3)
})

test('manual duration, regional masters, rig mutes and comfort controls survive a split',()=>{
  const cue=rig()
  for(const length of [1,2,3]){
    const show=cue(length*8*60/tide.bpm,{cinema:Scene.phoenix,cinemaLength:length})
    assert.equal(show.program.length,length*16)
    assert.equal(show.program.phase,.5)
  }
  const patch={...opts,cinemaRoute:Relay.rows}
  const muted=cue(31.6,{...patch,wingLevel:0,beamRoute:6})
  assert.equal(sum(muted.beams)+sum(muted.spots)+sum(muted.lasers),0)
  for(const {id,wing} of panels)if(wing){
    assert.equal(muted.pixels[4*id],0)
    assert.equal(muted.pixels[4*id+1],0)
    assert.equal(muted.pixels[4*(id+CHANNELS)],0)
  }
  assert.equal(wingAddress(1,2,11),165)
  for(const calm of [{reduceFlash:true},{reduceMotion:true},{cinemaRoute:Relay.wall}]){
    const s=cue(31.6,{...patch,...calm})
    assert.equal(s.program.route,Relay.wall)
    assert.equal(s.program.accent,0)
    assert.equal(sum(s.banks.sourceB),0)
    assert.equal(sum(s.spots),0)
  }
  for(const mask of [{screenRoute:6},{leftMedia:4},{routing:'3'+'0'.repeat(165)},{led:0},{strikeStyle:1}]){
    const s=cue(31.6,{...patch,...mask})
    assert.equal(s.program.id,0)
    assert.equal(sum(s.banks.energy)+sum(s.banks.sourceB),0)
  }
})

test('a manual edit plays both choices against the same advancing clock and releases the old bus',()=>{
  const d=new Director(),show=new Sequence()
  const selection={cinema:Scene.phoenix,cinemaRoute:1,cinemaLength:2,at:10}
  const sample=(t:number,cinema:number)=>{
    const s=d.cue(config.defaults,tide,t,t,silent,true)
    d.protect(s)
    show.update({...s,...d.frame,cinema,selection})
    return show.program
  }
  for(const t of [10,10.2,10.45]){
    const frame=sample(t,Scene.rail)
    assert.equal(frame.second?.id,Scene.phoenix)
    assert.equal(frame.id,Scene.rail)
    assert.ok(Math.abs(frame.transition-(t-10)/.62)<.0001)
    const expected=rig()(t,selection).program
    assert.equal(frame.second.phase,expected.phase)
  }
  assert.equal(sample(10.63,Scene.rail).second,undefined)
  assert.equal(sample(9,Scene.rail).second,undefined)
  assert.equal(sample(10.31,Scene.classic).id,Scene.phoenix)
  assert.ok(Math.abs(show.program.focus-.5)<.0001)
  assert.equal(sample(10.7,Scene.classic).focus,0)
})
