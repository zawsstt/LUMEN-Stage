import test from 'node:test'
import assert from 'node:assert/strict'
import { phoenixPose,plumage } from '../src/stage/art/phoenix-feathers.ts'
import type { Brush } from '../src/stage/art/ink.ts'

test('phoenix flight preserves bone length and varies wrist sweep through the stroke',()=>{
  for(let k=0;k<=64;k++){
    const {bones}=phoenixPose(k/64,k%2)
    for(const [index,b] of bones.entries()){
      const length=Math.hypot(b.xx,b.xy,b.xz)
      assert.ok(Math.abs(length-1)<1e-9)
      assert.ok(Math.abs(b.xx*b.yx+b.xy*b.yy+b.xz*b.yz)<1e-9)
      if(index){
        const a=bones[index-1]
        assert.ok(Math.abs(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)-(index+10))<1e-9)
      }
    }
  }
  assert.ok(phoenixPose(0,0).bones[2].z<phoenixPose(.5,0).bones[2].z-4)
  assert.ok(phoenixPose(1,0).bones[2].z<phoenixPose(.5,0).bones[2].z-4)
})

test('phoenix wings reach full span at midphrase and retain their colour at both ends',t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'OffscreenCanvas')
  t.after(()=>{
    if(old)Object.defineProperty(globalThis,'OffscreenCanvas',old)
    else Reflect.deleteProperty(globalThis,'OffscreenCanvas')
  })
  let reach=0,red=0,gold=0
  let frame=Buffer.alloc(0)
  class Canvas{
    width:number
    constructor(width:number){this.width=width}
    getContext(){
      const drawing={
        canvas:this,globalAlpha:1,createImageData:(w:number,h:number)=>({width:w,data:new Uint8ClampedArray(w*h*4)}),
        createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
        putImageData:(pixels:ImageData)=>{
          const a=pixels.data
          frame=Buffer.from(a)
          reach=red=gold=0
          for(let i=0;i<a.length;i+=4){
            if(!a[i+3])continue
            reach=Math.max(reach,i/4%pixels.width)
            if(a[i]>130&&a[i+1]<65)red++
            if(a[i]>180&&a[i+1]>109)gold++
          }
        }
      }
      return new Proxy(drawing,{get:(target,key)=>Reflect.get(target,key)??(()=>{})}) as unknown as Brush
    }
  }
  Object.defineProperty(globalThis,'OffscreenCanvas',{value:Canvas,configurable:true})
  const c=new Canvas(768).getContext()
  const draw=(t:number)=>{
    plumage(c,phoenixPose(t,.55))
    assert.ok(red>1500&&gold>500,'visible red and gold at '+t)
    return {reach,frame}
  }
  const full=draw(.5)
  assert.ok(full.reach>58*6&&full.reach<64*6)
  for(const t of [0,.22,.41,.475,.525,.69,.83,1]){
    const other=draw(t)
    assert.ok(other.reach<full.reach&&other.reach>39*6)
    assert.ok(!other.frame.equals(full.frame))
  }
  assert.ok(draw(.5).frame.equals(full.frame))
})
