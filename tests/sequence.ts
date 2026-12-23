import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { tracks } from '../src/audio/catalog.ts'
import { arrange } from '../src/audio/arrange.ts'
import { extract } from '../src/audio/features.ts'
import { config, type State } from '../src/config/runtime.ts'
import { validate,parsePreset,serialize,preset } from '../src/config/domains.ts'
import { Director,silent } from '../src/engine/director.ts'
import { Sequence,Layout,Move,Flash,shutter } from '../src/stage/sequence.ts'
import { CHANNELS, OFF, RIM, PETAL, WING, PANORAMA, panels, towers,
  wingAddress, petalAddress, floorHeads } from '../src/stage/channels.ts'

const first=tracks[0],spb=60/first.bpm
function sample(t:number,patch:Partial<State>={},track=first,s=new Sequence()){
  const d=new Director()
  const params=d.cue(config.defaults,track,t,t,silent,true)
  Object.assign(params,patch)
  d.protect(params)
  s.update({...params,...d.frame})
  return s
}
function visible(seq:Sequence){
  const d=seq.pixels
  const base=CHANNELS*4
  return panels.map(({id})=>(d[base+id*4] || !d[base+id*4+3]&&(d[id*4]||d[id*4+1]))?1:0)
}
const whites=(seq:Sequence)=>panels.filter(({id})=>seq.pixels[(CHANNELS+id)*4]>0).map(({id})=>id)
const lit=(a:Float32Array)=>[...a.keys()].filter(i=>a[i]>.001)
const feed=(seq:Sequence,id:number)=>seq.pixels[id*4+2]

test('166 physical channels are unique, with matching tower pairs and head indices',()=>{
  assert.equal(CHANNELS,166)
  const ids=panels.map(p=>p.wing?wingAddress(p.side,p.row,p.slot):
    p.petal?petalAddress(p.slot,p.inner,p.half===1?1:-1):p.id)
  assert.deepEqual(ids,Array.from({length:166},(_,i)=>i))
  assert.deepEqual([RIM,PETAL,WING],[24,48,94])
  for(let k=0;k<24;k++)assert.deepEqual(towers.filter(p=>p.pair===k).map(p=>p.side),[-1,1])
  assert.deepEqual(floorHeads,[56,51,87,92])
})

test('the score opens with notes, not four-on-the-floor, then switches sides and fixtures',()=>{
  const d=new Director()
  d.cue(config.defaults,first,0,0,silent,true)
  assert.equal(d.frame.kick,0)
  assert.equal(d.frame.note,1)
  const one=sample(.018),two=sample(spb*2+.018)
  assert.ok(lit(one.beams).length>0 && lit(one.beams).length<=8)
  assert.notDeepEqual(lit(one.beams),lit(two.beams))
  const l=sample(spb*4+.03),r=sample(spb*6+.03)
  assert.equal(l.layout,Layout.duet)
  assert.ok(l.left>l.right)
  assert.ok(r.right>r.left)
  const pool=sample(spb*16+.01)
  assert.equal(pool.move,Move.floor)
  assert.equal(lit(pool.beams).length,0)
  assert.deepEqual(lit(pool.spots),[...floorHeads].sort((a,b)=>a-b))
  assert.deepEqual(floorHeads.map(i=>pool.spots[i]),Array.from(pool.floor))
  const solo=sample(4.1)
  assert.ok(visible(solo).slice(PETAL).every(v=>!v))
  assert.equal(lit(solo.lasers).length,0)
})

test('hard strobe replaces the screen, closes it, then hands it back to panorama',()=>{
  assert.equal(shutter(-.00001,.08),0)
  assert.equal(shutter(.04,.08),1)
  assert.equal(shutter(.08,.08),0)
  const hard=(t:number)=>sample(t,{strikeStyle:1})
  const dark=hard(29.72)
  assert.equal(dark.bus,0)
  assert.ok(visible(dark).every(v=>!v))
  for(const a of [dark.beams,dark.spots,dark.wash,dark.blinders,dark.lasers])assert.equal(lit(a).length,0)
  const hit=hard(30.035),closed=hard(30.11),reopen=hard(30.36)
  assert.equal(whites(hit).length,CHANNELS)
  assert.ok(visible(closed).every(v=>!v))
  assert.ok(lit(closed.beams).length>0)
  assert.ok(visible(reopen).every(Boolean))
  assert.ok(panels.every(p=>feed(reopen,p.id)===PANORAMA))
  const a=whites(hard(30+spb+.025)),b=whites(hard(30+spb*2+.025))
  assert.equal(a.length,83)
  assert.equal(b.length,83)
  assert.equal(new Set([...a,...b]).size,CHANNELS)
  const fine=whites(hard(29.19))
  assert.ok(fine.length>=6&&fine.length<=20)
})

test('the classic downbeat reveals the artwork, then a glint travels from the iris to the wings',()=>{
  const house=(t:number,patch:Partial<State>={},track=first,s=new Sequence())=>
    sample(t,{cinema:8,...patch},track,s)
  const base=CHANNELS*4
  const trail=(s:Sequence,id:number)=>s.texture[2*base+id*4+2]
  const held=house(29.98)
  assert.ok(visible(held).slice(0,RIM).every(Boolean))
  assert.ok(visible(held).slice(WING).every(v=>!v))
  const attack=house(30.014),release=house(30.106)
  assert.equal(whites(attack).length,CHANNELS)
  assert.ok(trail(attack,0)>210&&trail(attack,WING)===0)
  assert.ok(trail(release,0)===0&&trail(release,WING+2)>40)
  assert.equal(whites(release).length,0)
  for(const s of [attack,release]){
    assert.ok(panels.every(p=>feed(s,p.id)===PANORAMA))
    assert.ok(panels.every(p=>s.pixels[p.id*4]>100 && !s.pixels[p.id*4+base+3]))
  }
  for(const fields of [{strobeTail:0},{strobeMode:1},{reduceFlash:true},{led:0},{strobePeak:0},
    {screenRoute:Layout.off},{coreLevel:0,wingLevel:0,petalLevel:0}]){
    const sampleAt=house(30.025,fields)
    assert.ok(panels.every(p=>!trail(sampleAt,p.id)))
  }
  for(const t of [29.88,30.003,30.106,31.89,32.7,35.68,105.012]){
    const direct=house(t),replay=house(t,{},first,house(t+3.48))
    assert.deepEqual(replay.texture,direct.texture)
    assert.equal(direct.trailPhase,replay.trailPhase)
  }
})

test('screen handovers are time-based, alternate the lead on the beat and honour manual patches',()=>{
  const at=30+4*spb,from=CHANNELS*8
  const begin=sample(at+.0001),mid=sample(at+.072),end=sample(at+.21)
  for(const s of [begin,mid,end])assert.equal(s.layout,Layout.mixed)
  assert.equal(begin.texture[from],PANORAMA)
  assert.equal(begin.texture[from+1],255)
  assert.ok(mid.texture[from+1]>0&&mid.texture[from+1]<255)
  assert.equal(end.texture[from+1],0)
  const painted=sample(at+.02,{routing:'9'+'0'.repeat(CHANNELS-1)})
  assert.equal(feed(painted,0),9)
  assert.equal(painted.texture[from+1],0)
  const disabled=sample(at+.02,{coreMedia:OFF})
  assert.ok(visible(disabled).slice(0,PETAL).every(v=>!v))
  const hand=sample(6*spb+.005)
  assert.ok(hand.right>hand.left)
})

test('a Look owns the attack style, tint and afterglow length including legacy input',()=>{
  const data=preset(config,'L02')
  assert.equal(data.values.strikeStyle,0)
  assert.ok((data.values.strobeTint??0)>.5)
  data.values.strikeStyle=1
  data.values.strobeTint=.43
  data.values.strobeTail=.49
  const out=parsePreset(JSON.parse(serialize(data)))
  assert.deepEqual(out,data)
  for(const [k,value] of [['strikeStyle',2],['strobeTint',1.01],['strobeTail',-1]] as const)
    assert.throws(()=>validate(k,value))
  assert.deepEqual(parsePreset({schemaVersion:2,domain:'L02',values:{strobePlate:2}}).values,{strobePlate:2})
})

test('paired hits alternate independently, and dark masters stay dark during flashes',()=>{
  const t=30+2*spb,opts={strobeMode:4,strobeWidth:70,strikeStyle:1}
  const first=whites(sample(t+.02,opts)),echo=whites(sample(t+spb*.5+.02,opts))
  assert.ok(first.length>0 && echo.length>0)
  assert.ok(echo.every(id=>!first.includes(id)))
  assert.ok(first.every(id=>!visible(sample(t+.11,opts))[id]))
  assert.ok(echo.every(id=>!visible(sample(t+spb*.5+.11,opts))[id]))
  for(const fields of [{led:0},{screenRoute:Layout.off},{coreLevel:0,wingLevel:0,petalLevel:0}]){
    assert.ok(visible(sample(30.025,fields)).every(v=>!v))
  }
  assert.ok(whites(sample(30.025,{screenRoute:Layout.solo})).every(id=>id<PETAL))
  assert.ok(whites(sample(30.025,{petalMedia:OFF})).every(id=>id<PETAL||id>=WING))
  assert.equal(whites(sample(30.025,{strobeMode:1})).length,0)
  assert.equal(whites(sample(30.025,{reduceFlash:true})).length,0)
  assert.ok((config.looks.L02.strobePeak??0)>1)
})

test('plate selection follows the strike and survives scrubbing without changing gates',()=>{
  const start=30.025,mid=start+spb*2
  const before=sample(start)
  assert.equal(before.plate,Flash.solid)
  const echo=sample(mid+.5*spb,{strobeMode:4})
  assert.equal(echo.plate,Flash.negative)
  assert.equal(sample(mid,{strobeMode:4,reduceFlash:true}).plate,0)
  for(const style of Object.values(Flash)){
    const settings={strobePlate:style}
    const shot=sample(start,settings)
    assert.equal(shot.plate,style)
    assert.deepEqual(shot.pixels,before.pixels)
    const replay=sample(start,settings,first,sample(86))
    assert.equal(shot.strikePosition,replay.strikePosition)
    assert.notEqual(shot.strikePosition,sample(start+.02,settings).strikePosition)
  }
  assert.throws(()=>validate('strobePlate',5))
  assert.throws(()=>validate('strobeColor','#zzz'))
})

test('address paint survives schema export/import, forced black and manual canvas take priority',()=>{
  const data=preset(config,'L02')
  const paint='9'.repeat(RIM)+'0'.repeat(CHANNELS-RIM-1)+'8'
  data.values.routing=paint
  const v=parsePreset(JSON.parse(serialize(data))).values
  assert.equal(v.routing,paint)
  for(const bad of ['1','0'.repeat(CHANNELS-1)+'?',[],null,1])assert.throws(()=>validate('routing',bad))
  const show=sample(4.23,{routing:paint,screenRoute:Layout.patch})
  assert.equal(visible(show).filter(Boolean).length,25)
  assert.equal(feed(show,0),9)
  assert.equal(feed(show,165),8)
  assert.equal(feed(sample(4.23,{routing:paint,screenRoute:Layout.canvas}),165),1)
  assert.ok(!visible(sample(29.86,{routing:paint,screenRoute:Layout.patch,strikeStyle:1})).some(Boolean))
})

test('region off blocks a painted white hit and a painted rim receives its own video',()=>{
  const routing='8'.repeat(CHANNELS)
  const dark=sample(30.031,{routing,coreMedia:OFF,petalMedia:OFF,rightMedia:OFF})
  assert.deepEqual(whites(dark),Array.from({length:36},(_,i)=>WING+i))
  assert.deepEqual(visible(dark),panels.map(p=>Number(p.wing && p.side<0)))
  const phase=(s:Sequence,i:number)=>s.pixels[(CHANNELS+i)*4+1]
  assert.equal(phase(sample(4.1),RIM),255)
  const painted=sample(4.1,{routing})
  for(let i=RIM;i<PETAL;i++){
    assert.equal(feed(painted,i),8)
    assert.ok(phase(painted,i)<255)
  }
})

test('seeking does not retain any shutter or light from a previous frame',()=>{
  const direct=sample(33.38)
  const replay=sample(33.38,{},first,sample(15,{},first,sample(104)))
  for(const k of ['texture','pixels','beams','spots','wash','blinders','lasers','floor'] as const)
    assert.deepEqual(replay[k],direct[k])
  for(const song of tracks){
    for(const t of song.sections.map(x=>x.t+.023)){
      const shut=sample(t,{beamRoute:Move.off},song)
      for(const a of [shut.beams,shut.spots,shut.wash,shut.blinders,shut.lasers])assert.ok(a.every(x=>x===0))
    }
  }
})

test('a syncopated score triggers shutters on real kicks; the off-grid note is not replaced by a grid pulse',()=>{
  const d=new Director(),song=tracks.find(t=>t.id==='amber')!
  const start=song.drops[0].t,period=60/song.bpm
  for(const [beat,kick] of [[0,1],[1,0],[1.5,1],[2,0],[2.75,1]]){
    const t=start+beat*period
    d.cue(config.defaults,song,t,t,silent,true)
    assert.equal(d.frame.kickAge<.001,Boolean(kick))
    assert.ok(Math.abs(d.frame.kick-kick)<.005)
  }
})

test('a custom track keeps band-specific attacks in seconds, with no leakage on isolated tone bursts',()=>{
  const rate=44100
  const hits=[.13,.661,1.56,2.42,3,3.1,3.27,4.9,5.02,5.25,6.1,6.96]
  for(const [hz,k] of [[88,'kick'],[1590,'note'],[6610,'hat']] as const){
    const pcm=new Float32Array(rate*8)
    for(const t of hits){
      const start=Math.round(rate*t)
      for(let i=0;i<rate*.095;i++)
        pcm[start+i]=.66*Math.sin(i/rate*hz*2*Math.PI)*Math.exp(-42*i/rate)
    }
    const stats=extract(pcm,rate),set=arrange(stats,config.defaults)
    assert.equal(set.accents,stats.accents)
    const pulses=set.accents!
    for(const [part,a] of Object.entries(pulses)){
      assert.equal(a.length,part===k?hits.length*2:0)
      for(let i=0;i<a.length;i+=2)assert.ok(Math.abs(a[i]-hits[i/2])<.003)
    }
  }
})

test('Blender hardware GLB preserves local pivots, vertex colour and reduced meshes',()=>{
  const file=readFileSync(new URL('../public/rig.glb',import.meta.url))
  assert.equal(file.subarray(0,4).toString(),'glTF')
  assert.equal(file.readUInt32LE(8),file.length)
  const data=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString())
  const names=new Map<string,number>()
  for(const mesh of data.meshes){
    const p=mesh.primitives[0]
    for(const attr of ['POSITION','NORMAL','COLOR_0'])assert.ok(p.attributes[attr]!==undefined)
    names.set(mesh.name,data.accessors[p.indices].count)
    if(mesh.name==='Optic')assert.ok(Math.abs(data.accessors[p.attributes.POSITION].max[2]-.272)<.001)
  }
  for(const name of ['Optic','Yoke','Array'])assert.ok(names.get(name+'Low')!<names.get(name)!/2)
})
