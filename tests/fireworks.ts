import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import { tracks } from '../src/audio/catalog.ts'
import type { Track } from '../src/audio/types.ts'
import { config } from '../src/config/runtime.ts'
import { Director, silent } from '../src/engine/director.ts'
import { cueSounds, shellWindow } from '../src/engine/cueSound.ts'
import { effects } from '../src/engine/effects.ts'
import { forms, rayBuffers, shellPlan, trailSamples, writeRays, type ShellCue } from '../src/engine/fireworks.ts'
import { focusEffects } from '../src/stage/program.ts'

const cue:ShellCue={songKey:0,spb:60/128,burstIndex:0,burstSection:2,burstStrength:1,burstDuration:3.7,single:false}
const plan=(i:number,changes:Partial<ShellCue>={},budget=3600)=>shellPlan({...cue,burstIndex:i,...changes},budget,false,false)

test('Seven distinct three-dimensional shells cycle on the score, with a different solo answer',()=>{
  const sequence=forms.map((_,i)=>plan(i))
  assert.equal(new Set(sequence.map(p=>p.form)).size,7)
  assert.notEqual(plan(0).form,plan(0,{songKey:1}).form)
  assert.notEqual(plan(0).seed,plan(0,{burstSection:3}).seed)
  for(const [i,p] of sequence.entries()){
    const single=plan(i,{single:true})
    assert.notEqual(single.form,p.form)
    assert.equal(single.groups,1)
    assert.equal(single.comets,false)
    const rays=rayBuffers(p.count)
    writeRays(p,rays)
    const {velocity,origin,fork}=rays
    const tips=[],centres=new Set<number>(),delays=new Set<number>()
    for(let j=0;j<velocity.length;j+=4){
      centres.add(origin[j]);delays.add(origin[j+3])
      assert.ok(velocity[j+3]>=0&&velocity[j+3]<=1)
      const [x,y,z]=velocity.subarray(j,j+3)
      assert.ok(Math.hypot(x,y,z)>0&&Math.hypot(x,y,z)<45)
      if(origin[j]===0)tips.push({x,y,z,speed:Math.hypot(x,y,z)})
      assert.equal(fork[j+3],p.form==='split'?cue.spb:0)
      if(p.form==='split') assert.ok(Math.hypot(...fork.subarray(j,j+3))>8)
    }
    assert.equal(centres.size,p.groups)
    assert.ok(delays.has(0))
    assert.ok(tips.some(t=>t.z>3)&&tips.some(t=>t.z< -3))
    if(p.form==='rings')assert.ok(tips.every(t=>Math.abs(t.speed-25)<.6||Math.abs(t.speed-31)<.6))
    if(p.form==='peony')assert.ok(tips.every(t=>Math.abs(t.speed-16)<1.7||Math.abs(t.speed-29)<1.7))
    if(p.form==='palm')assert.ok(tips.every(t=>t.y>=19))
    if(p.form==='fan')assert.ok(tips.every(t=>t.y>0)&&delays.size>p.groups)
    if(p.form==='willow')assert.ok(tips.some(t=>t.y<0)&&p.style.trail>1)
    if(p.form==='crown')assert.ok(tips.some(t=>t.speed<15)&&tips.some(t=>t.speed>31))
    if(p.form==='split'){
      assert.equal(new Set(tips.map(t=>t.x)).size,7)
      assert.ok(p.overlap*p.count/p.groups<=21.001)
    }else assert.equal(p.overlap,1)
  }
})

test('The built-in scores expose every shape without requiring manual cues',()=>{
  const director=new Director(), seen=new Set<string>()
  for(const track of tracks)for(const [i,mark] of track.drops.entries()){
    if(!mark.fireworks)continue
    const {reply}=shellWindow(track,i)
    for(const t of [mark.t,mark.t+reply]){
      if(!Number.isFinite(t))continue
      director.cue(config.defaults,track,t,t,silent,true)
      const p=shellPlan(director.frame,680,false,false)
      assert.ok(Math.abs(director.frame.burst)<1e-6)
      seen.add(p.form)
    }
  }
  assert.deepEqual(seen,new Set(forms))
})

test('Ascent, playback, replay and the audible attack use the same score mark across a cut',()=>{
  const director=new Director(), track=tracks[0]
  const i=track.drops.findIndex(d=>d.fireworks), mark=track.drops[i].t
  const sample=(t:number)=>{
    director.cue(config.defaults,track,t,t,silent,true)
    const p=shellPlan(director.frame,680,false,false), rays=rayBuffers(p.count)
    writeRays(p,rays)
    return {p,rays}
  }
  const ascending=sample(mark-.5)
  assert.deepEqual(sample(mark+.8),ascending)
  assert.equal(cueSounds(track,mark-.04,mark).firework,true)
  assert.equal(cueSounds(track,mark,mark+.04).firework,false)
  const reply=mark+shellWindow(track,i).reply
  assert.equal(cueSounds(track,reply-.04,reply).firework,true)
  assert.equal(sample(reply).p.groups,1)
  sample(0)
  assert.deepEqual(sample(mark+.8),ascending)
})

function doubleDrop(gap:number,secondLength:number){
  const a=10,b=a+gap
  const track:Track={...tracks[0],bpm:120,duration:45,
    sections:[
      {t:0,type:'build',look:'L06',e:.65},{t:a,type:'drop',look:'L07',e:.8},
      {t:b,type:'drop',look:'L12',e:1},{t:b+secondLength,type:'verse',look:'L02',e:.4},
    ],
    drops:[{t:a,score:.8,fireworks:true},{t:b,score:1,fireworks:true}]}
  const director=new Director()
  const sample=(t:number)=>{
    director.cue(config.defaults,track,t,t,silent,true)
    const f=director.frame
    return {index:f.burstIndex,age:f.burst,single:f.single,rise:f.burstRise,duration:f.burstDuration,
      visible:f.burst>=-f.burstRise&&f.burst<f.burstDuration,
      sound:cueSounds(track,t-.01,t).firework}
  }
  return {track,sample,a,b}
}

test('Adjacent drops keep both main attacks and shorten the second ascent; no echo leaks into the verse',()=>{
  const {track,sample,a,b}=doubleDrop(1.5,2.5)
  const first=sample(a),second=sample(b)
  assert.ok(second.rise>0&&second.rise<1.5)
  assert.ok(Math.abs(first.duration+second.rise-1.5)<1e-6)
  assert.equal(sample(b-second.rise-.01).index,0)
  const launch=sample(b-second.rise+.01)
  assert.equal(launch.index,1)
  assert.ok(launch.visible&&launch.age<0&&!launch.sound)
  for(const [i,hit] of [first,second].entries()){
    assert.equal(hit.index,i)
    assert.equal(hit.age,0)
    assert.ok(hit.visible&&hit.sound&&!hit.single)
    assert.equal(shellWindow(track,i).reply,Infinity)
  }
  for(const t of [a+8,b+8]){
    const echo=sample(t)
    assert.ok(!echo.single&&!echo.visible&&!echo.sound)
  }
  assert.deepEqual(sample(a),first)
})

test('A four-bar answer fires only with enough sky before the next launch',()=>{
  // At 120 BPM the reply is at +8 s. The second main shell starts rising
  // 1.85 s before its mark. A gap of ten seconds leaves no room for its tail.
  for(const [gap,allowed] of [[10,false],[11,true]] as const){
    const {sample,a,b}=doubleDrop(gap,12)
    const answer=sample(a+8)
    assert.equal(answer.sound,allowed)
    assert.equal(answer.single,allowed)
    assert.equal(answer.visible,allowed)
    if(allowed){
      assert.equal(answer.age,0)
      assert.ok(answer.duration>0&&answer.duration<=b-sample(b).rise-a-8+1e-6)
    }
    assert.ok(sample(b).sound&&!sample(b).single)
    const final=sample(b+8)
    assert.ok(final.single&&final.visible&&final.sound)
    assert.equal(final.age,0)
    assert.equal(sample(b+8.1).sound,false)
  }
})

test('Short cues fit all delayed splits inside the visible window without accelerating the simulation',()=>{
  for(const duration of [.5,.8,1.56,2,3.7])for(let i=0;i<forms.length;i++){
    const p=plan(i,{burstDuration:duration,spb:.8},670)
    const rays=rayBuffers(p.count)
    writeRays(p,rays)
    assert.equal(p.style.drag,plan(i,{spb:.8}).style.drag)
    assert.ok(Number.isInteger(Math.log2(.8/p.step)))
    for(let j=3;j<rays.origin.length;j+=4)
      assert.ok(rays.origin[j]+rays.fork[j]<=duration*.5)
    if(duration<=1.56)assert.equal(p.comets,false)
    if(duration===.5)assert.equal(p.groups,1)
  }
  assert.ok(plan(1,{burstStrength:.42}).count<plan(1).count)
  assert.equal(plan(1,{},45).groups,1)
})

// Build the actual TSL materials and update their CPU-side state. A fake
// compute sink verifies dispatch bounds without requiring a GPU or a DOM.
test('Both effect paths respect particle limits, short launches, focus and reduced motion',t=>{
  const globals={innerHeight:1080,devicePixelRatio:1}
  for(const [name,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,name)
    Object.defineProperty(globalThis,name,{configurable:true,value})
    t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else Reflect.deleteProperty(globalThis,name)})
  }
  for(const webgpu of [false,true])for(const cap of [1000,15000,80000]){
    const scene=new T.Scene(),camera=new T.Camera(),texture=new T.Texture()
    let dispatched=0
    const renderer={backend:{isWebGPUBackend:webgpu},compute:(node:{count:number})=>{dispatched=node.count}}
    const fx=effects(scene,renderer as unknown as T.WebGPURenderer,texture,cap,false)
    const frame=Object.assign(new Director().frame,cue,{burstIndex:1,burstDuration:1.1,burstRise:.31})
    const [shells,comets]=scene.children as T.Sprite[]
    const s={...config.defaults,fireworks:1,reduceMotion:false,reduceFlash:false}
    const update=(age:number)=>{
      frame.burst=age;dispatched=0
      const n=fx.update(s,frame,camera,1)
      assert.ok(n>=0&&n<=cap)
      assert.equal(shells.count%trailSamples,0)
      assert.equal(dispatched,webgpu?shells.count:0)
      return shells.count
    }
    assert.equal(update(-.32),0)
    assert.ok(update(-.30)>0)
    assert.ok(update(.33)>0)
    assert.equal(comets.count,0)
    assert.equal(update(1.1),0)
    frame.burstDuration=3.7
    const full=update(.7)
    if(cap===80000)assert.ok(comets.count>0)
    s.reduceFlash=true
    assert.ok(update(.7)<=full)
    assert.equal(comets.count,0)
    s.reduceMotion=true
    assert.equal(update(-.1),0)
    assert.ok(update(.7)>0)
    assert.equal(comets.count,0)
    s.reduceFlash=s.reduceMotion=false
    frame.single=true
    focusEffects(s,1)
    assert.ok(update(.7)>0)
    assert.equal(comets.count,0)
    s.fireworks=0
    assert.equal(update(.7),0)
    fx.dispose()
    texture.dispose()
    assert.equal(scene.children.length,0)
  }
})

test('a short answer does not relaunch the previous jets over a new drop',()=>{
  const {track,a,b}=doubleDrop(1.5,1.42)
  const d=new Director()
  assert.equal(shellWindow(track,0).flame,Infinity)
  for(const t of [a+2,b+2]){
    assert.equal(cueSounds(track,t-.02,t).flame,false)
    d.cue(config.defaults,track,t,t,silent,true)
    assert.equal(d.frame.fire,t===a+2?.5:100)
  }
  const near=doubleDrop(.4,.24)
  assert.ok(near.sample(near.a).duration<.4)
  assert.equal(near.sample(near.b+.25).visible,false)
})

test('seven scored salvos are individually art directed, including the full range of shapes',()=>{
  const shots=tracks.flatMap(track=>track.drops.filter(c=>c.fireworks).map(c=>c.form))
  assert.equal(shots.length,7)
  assert.deepEqual(new Set(shots),new Set(forms))
})
