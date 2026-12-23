import assert from 'node:assert/strict'
import test from 'node:test'
import { tracks } from '../src/audio/catalog.ts'
import { config,type State } from '../src/config/runtime.ts'
import { Director,silent } from '../src/engine/director.ts'
import { Sequence } from '../src/stage/sequence.ts'
import { Program, Scene, sceneId, sceneName, projectileX, deskRoute, previewShutter, focusEffects } from '../src/stage/program.ts'
import { notes } from '../src/stage/art/strings.ts'
import { isMotif,isStory } from '../src/engine/repertoire.ts'
import { towers } from '../src/stage/channels.ts'

const tide=tracks.find(x=>x.id==='tide')!
const count=(a:Float32Array)=>a.filter(v=>v>.01).length
function cue(t:number,patch:Partial<State>={},show=new Sequence(),track=tide,fade=1){
  const d=new Director()
  const state=d.cue(config.defaults,track,t,t,silent,true,fade)
  Object.assign(state,patch)
  d.protect(state)
  show.update({...state,...d.frame})
  return show
}

test('all seven panoramic pieces can be cued, shared, frozen and recalled from the audio clock',()=>{
  for(let cinema=1;cinema<=7;cinema++){
    assert.equal(sceneId(sceneName(cinema)!),cinema)
    const s=cue(11.25,{cinema})
    assert.equal(s.program.id,cinema)
    assert.equal(s.program.phase,.5)
    assert.equal(s.program.mix,1)
    assert.ok(!count(s.spots)&&!count(s.lasers)&&!count(s.blinders))
    if(cinema!==Scene.lance)assert.equal(count(s.beams),4)
    const frozen=cue(12.23,{cinema,reduceMotion:true})
    assert.equal(frozen.program.phase,.5)
    assert.equal(frozen.program.weight,0)
    assert.equal(frozen.program.attacks,undefined)
    const gentle=cue(11.25,{cinema,reduceFlash:true})
    assert.equal(gentle.program.weight,0)
    assert.equal(gentle.plate,0)
    const saved=structuredClone({program:{...s.program},beams:s.beams})
    cue(30,{cinema:Scene.classic},s)
    cue(11.25,{cinema},s)
    assert.deepEqual({program:{...s.program},beams:s.beams},saved)
  }
  for(const input of [null,'constructor','__proto__','toString','44','lance&extra=1'])
    assert.equal(sceneId(input),0)
})

test('physical routing, transport blackout and explicit controls own their fixtures',()=>{
  const cinema=Scene.dragon
  for(const patch of [{cinema:Scene.classic},{screenRoute:6},{strikeStyle:1},{led:0},{pattern:0},
      {leftMedia:2},{rightMedia:3},{coreMedia:4},{petalMedia:1},{routing:'000001000'}]){
    assert.equal(cue(37.5,{cinema,...patch}).program.mix,0)
  }
  const blackout=cue(37.5,{cinema},new Sequence(),tide,0)
  assert.equal(blackout.program.id,Scene.idle)
  assert.equal(count(blackout.beams),0)
  const s=cue(37.5,{cinema,beamRoute:6})
  assert.equal(s.program.id,cinema)
  assert.equal(count(s.beams)+count(s.spots)+count(s.lasers),0)
  const split=cue(30.035)
  assert.equal(split.program.id,Scene.shutter)
  assert.equal(split.program.focus,1)
  assert.ok(count(split.beams)>0&&count(split.spots)>0&&!count(split.lasers))
  const anchor=cue(30.035,{cinema:Scene.classic})
  assert.equal(anchor.program.id,0)
  assert.deepEqual([anchor.beams,anchor.spots,anchor.lasers].map(count),[16,10,0])
})

test('the tip crosses the centre on beat eight, and its lights track actual tower positions',()=>{
  for(const [t,id] of [[11.25,Scene.moon],[18.75,Scene.orbit],[26.25,Scene.lance],[37.5,Scene.dragon],[78.75,Scene.strings]]){
    const s=cue(t)
    assert.equal(s.program.id,id)
    assert.equal(s.program.phase,.5)
    assert.equal(s.program.mix,1)
  }
  assert.equal(projectileX(.5),0)
  let last=-Infinity
  for(let i=2;i<15;i++){
    const s=cue(22.5+i*60/128)
    const x=projectileX(s.program.phase)
    assert.ok(x>=last)
    last=x
    assert.ok(count(s.beams)>0)
    for(const [j,lamp] of s.beams.entries())if(lamp>.01)
      assert.ok(Math.abs(towers[j].canvasX-x)<9,'lamp does not follow the tip')
  }
})

test('adjacent pictures stay fully lit throughout a moving dissolve, even after a seek',()=>{
  const show=new Sequence()
  for(const t of [15,22.5,75,82.5,90,97.5]){
    for(const delta of [0,-.001,.001,-.375,.375,-.7,.7]){
      const s=cue(t+delta,{},show)
      assert.equal(s.program.focus,1,'lost the wall at '+(t+delta))
      assert.equal(count(s.lasers)+count(s.spots)+count(s.blinders),0)
      assert.equal(s.program.mix,1)
      if(!delta){
        assert.ok(s.program.second)
        assert.ok(!s.program.partner)
        assert.ok(s.program.transition>0&&s.program.transition<1)
      }
      const before=s.texture.slice()
      cue(30.035,{},show)
      cue(t+delta,{},show)
      assert.deepEqual(s.texture,before)
    }
  }
  for(const t of [7.7,7.97,134.48,134.91]){
    const {mix,focus}=cue(t).program
    assert.ok(mix>0&&mix<1)
    assert.equal(focus,mix,'the house rig should own the adjoining gap')
  }
})

test('a short build holds the picture while a locked section retains control',()=>{
  const sections=tide.sections.map(s=>({...s}))
  const song={...tide,sections}
  sections[1].pinned=true
  assert.ok(cue(14.96,{},new Sequence(),song).program.focus<.1)
  assert.equal(cue(15.04,{},new Sequence(),song).program.focus,0)
  sections[1].pinned=false
  sections[0].pinned=true
  assert.ok(cue(15.04,{},new Sequence(),song).program.focus<.1)
  sections[0].pinned=false
  sections[2].t=18
  const prior=cue(14.96,{},new Sequence(),song).program
  const brief=cue(15.11,{},new Sequence(),song).program
  assert.equal(prior.focus,1)
  assert.equal(brief.id,prior.id)
  assert.ok(brief.phase>prior.phase)
  for(const patch of [{cinema:Scene.classic},{pattern:1},{screenRoute:2},{strikeStyle:1},{led:0}])
    assert.equal(cue(22.5,patch).program.focus,0)
  const manual=cue(22.5,{cinema:Scene.moon}).program
  assert.equal(manual.mix,1)
  assert.equal(manual.focus,1)
})

test('strings show both upcoming and past notes, aligned with the unquantized event',()=>{
  const times=[.1,.2,2,.6,2.003,.4,2.5,.83,8,.9]
  const result:number[][]=[]
  notes(times,2.003,.5,(x,v)=>result.push([+x.toFixed(2),v]))
  assert.deepEqual(result,[[57.09,.2],[.09,.6],[0,.4],[-14.91,.83]])
})

test('the local picture is selected once per phrase, independent of changing sound levels',()=>{
  const bars=Array.from({length:16},(_,i)=>({gesture:'split' as const,voice:(i===2?'snare':'note') as 'snare'|'note'}))
  const section={t:0,e:.56,look:'L02',visual:{look:'L02',bars,motif:'L02',voice:'kick' as const}}
  for(const type of ['drop','verse'] as const){
    const song={...tide,id:'local-a',sections:[{...section,type}],duration:45}
    const d=new Director(),s=new Sequence(),ids=new Set<number>()
    for(let i=0;i<32;i++){
      const t=((type==='drop'?14:18)+i/8)*60/song.bpm
      const state=d.cue(config.defaults,song,t,t,{...silent,low:i%2,mic:i%2},true)
      d.protect(state)
      s.update({...state,...d.frame})
      ids.add(s.program.id)
    }
    assert.equal(ids.size,1)
    assert.ok(!ids.has(Scene.idle))
  }
})

test('all built-in scores visit the twenty stories and twelve studies with a dedicated house outro',()=>{
  const ids=new Set<number>(),routes=new Set<number>()
  for(const track of tracks){
    const show=new Sequence(),d=new Director()
    let lit=0,steps=0,last=0
    for(let beat=0;beat<track.duration*track.bpm/60;beat+=.5){
      const t=beat*60/track.bpm
      const state=d.cue(config.defaults,track,t,t,silent,true)
      d.protect(state)
      show.update({...state,...d.frame})
      const p=show.program
      if(p.id){
        assert.ok(!last||last===p.id||p.mix<.3||p.second?.id===last,track.id+' at '+t)
        assert.ok(p.phase>=0&&p.phase<=1)
        ids.add(p.id)
        routes.add(p.route)
        if(p.mix>.5)lit++
      }
      if(p.mix===1){
        assert.equal(count(show.lasers),0)
        if(!p.accent)assert.equal(count(show.spots),0)
      }
      if(d.frame.section==='outro')assert.equal(p.id,0)
      last=p.id
      steps++
    }
    assert.ok(lit/steps>.59&&lit/steps<.94,track.id)
  }
  assert.equal([...ids].filter(isStory).length,20)
  assert.equal([...ids].filter(isMotif).length,12)
  assert.equal(routes.size,9)
})

test('exact eight and twenty-four beat builds never toggle their image between frames',()=>{
  const bpm=130,offset=.23,spb=60/bpm,start=offset+32*spb
  const d=new Director(), p=new Program()
  for(const length of [8,24])for(const reduceFlash of [false,true]){
    const track={...tide,id:'local-a',bpm,offset,duration:75,drops:[],sections:[
      {type:'verse' as const,look:'L02',t:0,e:.6},
      {type:'build' as const,look:'L02',t:start,e:.8},
      {type:'drop' as const,look:'L02',t:offset+(32+length)*spb,e:1}
    ]}
    const ids=new Set<number>()
    for(let i=0;i<=6*spb*60;i++){
      const t=start+spb+i/60
      const state=d.cue({...config.defaults,reduceFlash},track,t,t,silent,true)
      d.protect(state)
      p.sample({...state,...d.frame})
      ids.add(p.id)
      assert.ok(p.mix>.1,'interrupted picture at '+t)
    }
    assert.equal(ids.size,1)
  }
})

test('a desk Look or explicit routing takes precedence, and the cinema selector remains available',()=>{
  const s={...config.defaults}
  deskRoute(s,false,{})
  assert.equal(cue(11.25,s).program.id,Scene.moon)
  deskRoute(s,true,{})
  assert.equal(cue(11.25,s).program.mix,0)
  s.cinema=Scene.lance
  const pattern={mode:'manual' as const,value:2}
  deskRoute(s,false,{pattern:{mode:'offset',value:0}})
  assert.equal(s.cinema,Scene.lance)
  deskRoute(s,false,{pattern})
  assert.equal(cue(11.25,s).program.mix,0)
  s.cinema=Scene.cranes
  deskRoute(s,true,{pattern,cinema:{mode:'manual',value:Scene.cranes}})
  assert.equal(cue(11.25,s).program.id,Scene.cranes)
  s.screenRoute=6
  assert.equal(cue(11.25,s).program.mix,0)
})

test('shutter and jet auditions remain visible over a full panorama and honor output protection',()=>{
  const d=new Director(), show=new Sequence()
  for(const reduceFlash of [false,true]){
    const s=d.cue({...config.defaults,reduceFlash},tide,11.25,11.25,silent,true)
    s.cinema=Scene.lance
    previewShutter(s,d.frame,0)
    d.protect(s)
    show.update({...s,...d.frame})
    if(reduceFlash){
      assert.equal(show.program.id,Scene.lance)
      assert.equal(show.plate,0)
      assert.equal(s.strobePeak,0)
    }else{
      assert.equal(show.program.mix,0)
      assert.ok(show.plate)
    }
    const jets={...s}
    focusEffects(jets,1,{flame:true,co2:true})
    assert.equal(jets.flame,s.flame)
    assert.equal(jets.co2,s.co2)
    if(reduceFlash)assert.ok(jets.flame<=.38)
    focusEffects(s,1)
    assert.equal(s.flame,0)
    assert.equal(s.co2,0)
  }
  const next=d.cue(config.defaults,tide,11.25,11.25,silent,true)
  next.strobeMode=1
  previewShutter(next,d.frame,0)
  d.protect(next)
  show.update({...next,...d.frame})
  assert.equal(show.plate,0)
  assert.equal(show.program.id,Scene.moon)
})
