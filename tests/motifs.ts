import assert from 'node:assert/strict'
import test from 'node:test'
import type { Brush } from '../src/stage/art/ink.ts'
import { motif, motifNames } from '../src/stage/art/motifs.ts'

const palette=Object.freeze({deep:'#213966',main:'#408edf',warm:'#ff6435',light:'#8bffff'})

// Record the drawing operations instead of depending on a platform-specific
// Canvas rasterizer. This also catches invalid geometry hidden by clipping.
function paint(id:number,t:number,pulse:number,width=768){
  const events:unknown[]=[]
  let depth=0
  const op=(name:string)=>(...args:unknown[])=>{
    for(const value of args)if(typeof value==='number')assert.ok(Number.isFinite(value),name)
    events.push(name,...args)
  }
  const gradient=(...points:number[])=>{
    op('gradient')(...points)
    return {addColorStop(offset:number,color:string){
      assert.ok(offset>=0&&offset<=1)
      assert.match(color,/^#[0-9a-f]{6}([0-9a-f]{2})?$/i)
      events.push(offset,color)
    }}
  }
  const mock={
    canvas:{width,height:width*3/8},globalAlpha:.7,
    save(){depth++},
    restore(){assert.ok(depth>0);depth--},
    createLinearGradient:gradient,createRadialGradient:gradient,
    beginPath:op('begin'),closePath:op('end'),clip:op('clip'),rect:op('rect'),
    moveTo:op('move'),lineTo:op('line'),bezierCurveTo:op('cubic'),quadraticCurveTo:op('quadratic'),
    arc:op('arc'),ellipse:op('ellipse'),stroke:op('stroke'),fill:op('fill'),fillRect:op('fillRect'),
    scale:op('scale'),rotate:op('rotate'),translate:op('translate')
  }
  motif(mock as unknown as Brush,palette,t,pulse,id)
  assert.equal(depth,0)
  assert.deepEqual(events.slice(0,6),['begin','rect',-64,-28,128,48])
  return JSON.stringify(events)
}

test('the wall offers distinct named studies that respond to both phase and strike',()=>{
  assert.ok(motifNames.length>=12)
  assert.equal(new Set(motifNames).size,motifNames.length)
  const variants=new Set<string>()
  for(const [id,name] of motifNames.entries()){
    const still=paint(id,.375,0)
    assert.notEqual(still,paint(id,.375,1),name+' strike')
    assert.notEqual(still,paint(id,.5,0),name+' phase')
    variants.add(still)
  }
  assert.equal(variants.size,motifNames.length)
})

test('each motif wraps exactly and can be repainted after seeking on both canvas tiers',()=>{
  for(const id of motifNames.keys()){
    for(const width of [768,1536]){
      const start=paint(id,0,.57,width)
      paint(id,.737,.7,width)
      assert.equal(paint(id,1,.57,width),start,motifNames[id])
    }
  }
  assert.equal(paint(-1,.25,0),paint(0,.25,0))
})
