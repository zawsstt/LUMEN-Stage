import test from 'node:test'
import assert from 'node:assert/strict'
import { tracks } from '../src/audio/catalog.ts'
import { Director, silent } from '../src/engine/director.ts'
import { config, daylight } from '../src/config/runtime.ts'

test('the last beat dims before the drop and the shell reaches its apex on the downbeat',()=>{
  const d = new Director(), t = tracks[0]
  const sample = (at:number) => d.cue(config.defaults,t,at,at,silent,true)
  sample(30)
  assert.equal(d.frame.burst,100)
  sample(103.16)
  assert.ok(Math.abs(d.frame.burst + 1.84)<1e-8)
  assert.equal(d.frame.blackout,0)
  const pre=sample(104.8)
  const half=d.frame.gather
  assert.ok(half>.5&&half<.8 && pre.led>0 && pre.beam>0)
  const held=sample(104.99)
  assert.ok(d.frame.gather>half && held.beam<.01 && held.led>.2)
  assert.equal(d.frame.blackout,0)
  sample(105)
  const drop = {...d.frame}
  assert.deepEqual([drop.bar,drop.look,drop.section,drop.blackout,drop.burst,drop.fire,drop.steam],[57,'L12','drop',0,0,0,0])
  sample(112.5)
  assert.equal(d.frame.single,true)
  assert.equal(d.frame.burst,0)
  sample(105)
  assert.deepEqual(d.frame,drop)
})

test('a chorus without a confident drop cues confetti only',()=>{
  const d=new Director(), track={...tracks[0],drops:[{t:6,score:0,fireworks:true}]}
  d.cue(config.defaults,track,6,6,silent,true)
  const {burst,drop,paper,fire,steam}=d.frame
  assert.deepEqual([burst,drop,paper,fire,steam],[100,100,0,100,100])
})

test('output limits apply after the cue, keeping the master Look and settings intact',()=>{
  const d=new Director(), before=structuredClone(config)
  const x=d.cue(config.defaults,tracks[0],105,105,silent,true)
  const original={...x}
  Object.assign(x,{reduceFlash:true,reduceMotion:true,flash:1,laserHeight:-1,beam:5})
  d.protect(x)
  assert.deepEqual([x.flash,x.laserHeight,x.shake],[0,5,0])
  assert.ok(x.beam<=.72)
  assert.deepEqual(config,before)
  assert.deepEqual(d.cue(config.defaults,tracks[0],105,105,silent,true),original)
})

test('daylight wraps continuously and stays deterministic on seek',()=>{
  const d=new Director(), state={...config.defaults,hour:23,cycle:24}
  assert.equal(daylight(config.curve,-1),daylight(config.curve,23))
  const s=d.cue(state,tracks[0],13,13,silent,true)
  assert.equal(s.hour,12)
  assert.equal(s.day,daylight(config.curve,12))
  assert.equal(state.hour,23)
})
