import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Resolution} from '../src/engine/resolution.ts'

function sample(device:Resolution,ms:number,frames:number,live=true,budget=1000/60){
  let resizes=0
  for(let i=0;i<frames;i++)if(device.sample(ms,live,budget))resizes++
  return resizes
}

test('a photo or a single missed frame is measured but does not soften the screen',()=>{
  const device=new Resolution()
  sample(device,0,1)
  for(let i=0;i<12;i++){
    sample(device,16,32)
    sample(device,162,1)
    assert.ok(device.ms>20,'HUD must include the long frame')
    assert.equal(device.scale,1)
  }
  sample(device,22,31)
  sample(device,16,80)
  assert.equal(device.scale,1)
})
test('sustained load steps down, pauses hold, and a 60 Hz display can recover resolution',()=>{
  const device=new Resolution()
  sample(device,0,1)
  assert.equal(sample(device,20,66),1)
  assert.equal(device.scale,.9375)
  assert.equal(sample(device,45,300),4)
  assert.equal(device.scale,.5)
  assert.equal(sample(device,8,2000,false),0)
  assert.equal(device.scale,.5)
  assert.equal(sample(device,1000/60,5500),8)
  assert.equal(device.scale,1)
  device.reset(true)
  assert.equal(sample(device,1000/30,1800,true,34),0)
  assert.equal(device.scale,1)
})
