import * as T from 'three/webgpu'
import { pass, uniform, uv, vec2, vec3, vec4, float, texture, screenUV, screenSize, hash, cameraProjectionMatrixInverse, cameraPosition, cameraWorldMatrix } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import type { State } from '../config/runtime'
import type { Frame } from './director'

export function lens(renderer:T.WebGPURenderer,scene:T.Scene,camera:T.Camera,noise:T.Texture,state:State) {
  const pipe=new T.RenderPipeline(renderer)
  const bright=uniform(.4),exposure=uniform(1), grain=uniform(0), radius=uniform(0), focus=uniform(0)
  const moment=uniform(0), haze=uniform(0), color=uniform(new T.Color())
  const view=pass(scene,camera)
  const base=view.getTextureNode('output'),z=view.getViewZNode().negate()
  // A compact bloom kernel keeps the panel edges readable during a hit.
  const glow=bloom(base,1,.23,.86)
  glow.setResolutionScale(state.quality==='Low'?.23:state.quality==='Medium'?.3:.36)
  const rel=screenUV.sub(.5),dist=rel.dot(rel)
  const offset=focus.mul(z.sub(62).abs().div(z.max(1)).min(1)).mul(.0035)
  const shift=state.quality==='Low'?vec2(0):rel.mul(dist).mul(.0037)
  const v=vec2(offset,offset.mul(.64)).add(vec2(.44,.26).div(screenSize))
  const w=vec2(v.y,v.x.negate())
  const l=base.sample(screenUV.add(v).add(shift)),r=base.sample(screenUV.sub(v).sub(shift))
  const clear=base.rgb.mul(.36).add(base.sample(screenUV.add(w)).rgb.mul(.14))
    .add(base.sample(screenUV.sub(w)).rgb.mul(.14)).add(vec3(l.r.mul(2),l.g.add(r.g),r.b.mul(2)).mul(.18))
  const dirt=texture(noise,uv().mul(4)).r.pow(3)
  const bleed=base.a.clamp().mul(.97).add(.03)
  let hdr=clear.add(glow.rgb.mul(bright).mul(bleed).mul(dirt.mul(.19).add(1)))
  if(state.volumetric){
    // Compiled only for the fog pipeline. Integrate ground haze up to scene
    // depth. The main scene and its depth texture are rendered exactly once.
    const proj=cameraProjectionMatrixInverse.mul(vec4(rel.x.mul(2),rel.y.mul(-2),1,1))
    const dir=cameraWorldMatrix.mul(vec4(proj.xyz.div(proj.z.abs()),0)).xyz
    let density:T.Node<'float'>=float(0)
    const steps=5
    for(let j=0;j<steps;j++){
      const p=dir.mul(z.min(152).mul((j+.5)/steps)).add(cameraPosition)
      const height=p.y.max(0).mul(-.099).exp()
      const n=texture(noise,p.xz.div(72).add(vec2(moment.mul(.004),p.y.mul(.025)))).r
      density=density.add(n.mul(n).mul(height))
    }
    hdr=hdr.add(color.mul(density).mul(z.min(152)).mul(.0021/steps).mul(haze))
  }
  const n=hash(screenUV.x.mul(16004).add(screenUV.y.mul(1.9e7)).add(moment.mul(7543))).sub(.5)
  pipe.outputNode=vec4(hdr.mul(exposure).mul(dist.mul(radius).mul(2).oneMinus()).mul(n.mul(grain).mul(3).add(1)),1)
  return {
    render(s:State,f:Frame){
      exposure.value=s.exposure;bright.value=s.bloom*.43;grain.value=s.grain;focus.value=s.focus;radius.value=s.vignette
      moment.value=f.time;color.value.set(s.secondary);haze.value=s.fog*(.23+Math.min(1,s.led)*.59)
      pipe.render()
    },
    dispose(){glow.dispose();view.dispose();pipe.dispose()}
  }
}
