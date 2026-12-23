import test from 'node:test'
import assert from 'node:assert/strict'
import { kinetic, kineticNames } from '../src/stage/art/kinetic.ts'
import { begin, finish, patch } from '../src/stage/art/kinetic-mesh.ts'
import type { Brush } from '../src/stage/art/ink.ts'

// Node has no canvas. Read the actual CPU depth pass before Canvas2D adds
// atmospheric effects. The last mesh of each shot is its central subject.
test('kinetic subjects occlude in depth and replay independently of the previous cue', t=>{
  let pixels=new Uint8ClampedArray(0)
  const previous=Object.getOwnPropertyDescriptor(globalThis,'OffscreenCanvas')
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'OffscreenCanvas',previous)
    else Reflect.deleteProperty(globalThis,'OffscreenCanvas')
  })
  class Tile{
    width:number
    constructor(width:number){this.width=width}
    getContext(){
      const ctx={
        canvas:this,globalAlpha:1,
        createImageData:(w:number,h:number)=>({width:w,data:new Uint8ClampedArray(w*h*4)}),
        putImageData:(image:ImageData,...args:number[])=>{
          const rows=args[5]??image.height
          pixels=image.data.slice(0,rows*image.width*4)
        },
        createLinearGradient:()=>({addColorStop(){}}),
        createRadialGradient:()=>({addColorStop(){}})
      }
      return new Proxy(ctx,{get:(target,key)=>Reflect.get(target,key)??(()=>{})}) as unknown as Brush
    }
  }
  Object.defineProperty(globalThis,'OffscreenCanvas',{value:Tile,configurable:true})
  const c=new Tile(768).getContext()
  function crossed(reverse:boolean){
    begin(c,4)
    for(const side of reverse?[1,-1]:[-1,1]){
      patch(2,2,(p,u,v)=>{
        p.x=(u-.5)*6
        p.y=(v-.5)*6
        p.z=(p.x+.19)*side
      },p=>{
        p.r=side>0?255:0
        p.g=0
        p.b=side<0?255:0
      })
    }
    finish(c)
    return pixels
  }
  const forward=crossed(false)
  assert.ok(forward.some((x,i)=>i%4===0&&x>0)&&forward.some((x,i)=>i%4===2&&x>0))
  assert.ok(Buffer.from(forward).equals(Buffer.from(crossed(true))))

  const palette={main:'#475492',deep:'#031128',warm:'#ffba62',light:'#fffbea'}
  function frame(variant:number,time:number,width:number){
    kinetic(new Tile(width).getContext(),palette,time,.25,variant)
    const visible=pixels.reduce((n,v,i)=>n+Number(i%4===3&&v>40),0)
    assert.ok(visible>350,kineticNames[variant]+' must stay visible in the centre')
    return Buffer.from(pixels)
  }
  assert.equal(new Set(kineticNames).size,4)
  for(const [i,name] of kineticNames.entries()){
    const still=frame(i,.5,768)
    assert.ok(!still.equals(frame(i,.56,768)),name+' should advance')
    frame((i+1)%4,.83,1536)
    assert.ok(still.equals(frame(i,.5,768)),name+' should replay at the same score time')
  }
})
