import * as T from 'three/webgpu'
import {
  Fn, instanceIndex, instancedArray, instancedBufferAttribute, uniform, vec2, vec3, vec4,
  float, sin, mix, uv, texture, varying, cameraViewMatrix,atan,
} from 'three/tsl'
import { Relay } from './repertoire.ts'
import { random, type Frame } from './director.ts'
import { rayBuffers, shellPlan, trailSamples, writeRays, type ShellPlan } from './fireworks.ts'
import type { State } from '../config/runtime'

export function effects(scene:T.Scene, renderer:T.WebGPURenderer, noise:T.Texture, cap:number, volume:boolean) {
  const sprites:T.Sprite[]=[]
  const add=(material:T.SpriteNodeMaterial,normal=false)=>{
    material.transparent=true; material.depthWrite=false;material.fog=false
    material.blending=normal?T.NormalBlending:T.AdditiveBlending
    const sprite=new T.Sprite(material)
    sprite.frustumCulled=false;sprite.renderOrder=normal?4:5
    scene.add(sprite);sprites.push(sprite)
    return sprite
  }
  const t=uniform(0),burst=uniform(0),gravity=uniform(9.8),power=uniform(1)
  const wind=uniform(1),tint=uniform(new T.Color()), flame=uniform(0),gas=uniform(0),paper=uniform(0)
  const fireAge=uniform(0),mist=uniform(1)
  const fireSpread=uniform(0),fireDir=uniform(1),fireSide=uniform(0),fireFrame=uniform(0)
  const disk=uv().sub(.5).length().mul(2).oneMinus().max(0)
  const webgpu=!!(renderer.backend as {isWebGPUBackend?:boolean}).isWebGPUBackend
  // One velocity, origin and optional fork per ray, regardless of tail length.
  // Use an instancing divisor in WebGL and a read-only table in WebGPU.
  const budget=Math.floor(Math.min(cap*.82,Math.max(18000,innerHeight*devicePixelRatio*62))/trailSamples)
  const rays=rayBuffers(budget),capacity=budget*trailSamples
  const index=instanceIndex.toFloat().div(trailSamples).floor().toUint()
  const tail=instanceIndex.mod(trailSamples).toFloat().div(trailSamples)
  const bind=(array:Float32Array)=>{
    if(webgpu){
      const storage=instancedArray(array,'vec4').toReadOnly()
      return {node:storage.element(index),refresh:()=>{storage.value.needsUpdate=true}}
    }
    const attr=new T.InstancedBufferAttribute(array,4,false,trailSamples)
    return {node:instancedBufferAttribute<'vec4'>(attr,'vec4'),refresh:()=>{attr.needsUpdate=true}}
  }
  const velocity=bind(rays.velocity),origin=bind(rays.origin),fork=bind(rays.fork)
  const resistance=uniform(.8), fall=uniform(.3), trailLength=uniform(.8), wingDelay=uniform(.25)
  const motion=uniform(1),ramp=uniform(.08),fuel=uniform(1),duration=uniform(3.7),riseTime=uniform(1.85)
  const head=uniform(new T.Color()),ash=uniform(new T.Color()),overlap=uniform(1)
  // Analytic drag, gravity and delayed impulse. Sampling at an earlier age
  // produces a real curved trail that can be reconstructed after any seek.
  const distance=(age:T.Node<'float'>)=>age.mul(resistance).negate().exp().oneMinus().div(resistance)
  const calc=()=>{
    const age=burst.sub(origin.node.w).sub(tail.pow(1.42).mul(trailLength))
    const life=age.max(0)
    // With reduced motion, fade up an already open, very slowly drifting
    // flower. Do not simulate a launch or speed up a shortened cue.
    const clock=mix(life.mul(.12).add(.72),life,motion)
    const lift=age.min(0).div(riseTime).mul(motion).add(1).max(0)
    const center=origin.node.xyz.mul(vec3(lift.mul(.32).add(.68),lift.mul(2).sub(lift.mul(lift)),1))
    const p=center.add(velocity.node.xyz.mul(distance(clock)))
      .add(fork.node.xyz.mul(distance(clock.sub(fork.node.w).max(0))))
      .add(vec3(clock.mul(wind),clock.mul(clock).mul(gravity).mul(fall).negate(),0))
    return vec4(p,age)
  }
  const result=instancedArray(capacity,'vec4')
  const compute=Fn(()=>{result.element(instanceIndex).assign(calc())})().compute(capacity)
  const position=webgpu?result.toAttribute():calc()
  const age=position.w, trail=tail.oneMinus().pow(1.37)
  const curtain=burst.smoothstep(duration.mul(.68),duration).oneMinus()
  const dying=age.smoothstep(1.16,2.96).oneMinus().mul(curtain)
  // At ignition all rays occupy a single point. Ease in their contribution
  // as the tips separate, keeping the ascent far dimmer than the open flower.
  const light=trail.mul(dying).mul(age.smoothstep(0,ramp).add(motion.mul(.004)))
    .mul(age.smoothstep(riseTime.negate(),riseTime.mul(-.91)))
    .mul(mix(overlap,1,age.sub(wingDelay.mul(2)).smoothstep(-.025,.16)))
  const ember=new T.SpriteNodeMaterial()
  ember.positionNode=position.xyz
  // Align each spark to its instantaneous projected velocity. The tangent
  // changes after a split and as gravity bends the trail back down. Broader
  // spacing near the tail needs longer, dimmer streaks, not more particles.
  const elapsed=age.max(0)
  const v=velocity.node.xyz.mul(elapsed.mul(resistance).negate().exp())
    .add(fork.node.xyz.mul(elapsed.sub(fork.node.w).max(0).mul(resistance).negate().exp())
      .mul(elapsed.greaterThan(fork.node.w).select(1,0)))
    .add(vec3(wind,elapsed.mul(gravity).mul(fall).mul(-2),0))
  const local=cameraViewMatrix.mul(vec4(v,0)).xy
  const tangent=age.lessThan(0).select(vec2(0,1),local)
  const stroke=tail.add(.04).pow(.42).mul(trailLength).mul(1.42/trailSamples)
    .mul(tangent.length()).mul(motion).mul(age.smoothstep(.03,.2)).min(1.55)
  const sizeEmber=trail.mul(.17).add(.137).mul(age.lessThan(0).select(1.25,1))
  ember.rotationNode=atan(tangent.y,tangent.x.add(.0001))
  ember.scaleNode=vec2(stroke.mul(1.49).add(sizeEmber),sizeEmber).mul(dying)
  const warm=vec3(1,.44,.087)
  const tone=mix(head,ash,velocity.node.w)
  const edge=mix(tone,ash,tail.mul(.55))
  const sparkle=mix(edge,vec3(1,.78,.48),age.smoothstep(0,.26).oneMinus().mul(.52))
  ember.colorNode=varying(sparkle.mul(light).div(stroke.mul(2.75).add(1))).mul(2.85).mul(fuel).mul(power)
  ember.opacityNode=disk.pow(1.32)
  const shells=add(ember)

  // A second, slower fan of comet tails rises from behind the truss. Use a
  // fixed number of samples per lane so changing the budget never cuts a tail
  // in half. The two banks diverge behind the stage, with independent delays.
  const comet=new T.SpriteNodeMaterial()
  const plume=instanceIndex.toFloat().div(112).floor()
  const lane=plume.mod(11).sub(5)
  const slide=instanceIndex.mod(112).toFloat().div(112)
  const side=plume.lessThan(11).select(-1,1)
  const delay=lane.abs().mul(wingDelay).mul(.2)
  const ageFan=burst.sub(delay).sub(slide.mul(1.15))
  const clockFan=ageFan.max(0)
  const range=clockFan.mul(-.52).exp().oneMinus().mul(1.923)
  const turbulence=sin(slide.mul(811).add(plume.mul(41))).mul(slide).mul(.485)
  const xFan=lane.mul(7.4).add(side.mul(8.2)).mul(range).add(side.mul(26)).add(turbulence)
  const yFan=range.mul(lane.abs().mul(-3.25).add(62)).sub(clockFan.pow(2).mul(gravity).mul(.46)).add(5.6)
  comet.positionNode=vec3(xFan,yFan,float(-23).sub(clockFan.mul(8)))
  const fade=ageFan.smoothstep(.015,.11).mul(ageFan.smoothstep(1.21,1.8).oneMinus()).mul(slide.oneMinus().pow(.86))
  const capLight=slide.smoothstep(0,.046).oneMinus()
  const size=capLight.mul(.41).add(.26).mul(slide.mul(.54).oneMinus())
  comet.scaleNode=vec2(size,size.mul(1.93))
  comet.rotationNode=lane.mul(-.118).sub(side.mul(.142))
  comet.colorNode=varying(mix(head,ash,capLight)
    .mul(fade).mul(float(4).add(capLight.mul(3)))).mul(curtain).mul(power)
  comet.opacityNode=disk.pow(1.55)
  const comets=add(comet)

  const rnd=random(820)
  const bank=new T.InstancedBufferAttribute(Float32Array.from({length:Math.max(80,Math.ceil(cap*.06))*4},rnd),4)
  const seed=instancedBufferAttribute<'vec4'>(bank,'vec4')
  const offset=seed.x.sub(.5)
  const phase=seed.y.add(t.mul(.037)).fract()
  const cloud=texture(noise,uv().mul(.65).add(vec2(varying(seed.x),t.mul(-.045)))).r
  const smoke=new T.SpriteNodeMaterial()
  const layer=seed.w.greaterThan(.64)
  const ageHaze=burst.max(0)
  const width=layer.select(16,8).add(seed.z.mul(8))
  smoke.positionNode=vec3(offset.mul(126).add(phase.mul(wind).mul(8)),
    layer.select(float(27).add(seed.z.mul(19)).add(ageHaze.mul(1.5)),seed.y.mul(5)),seed.z.mul(-18).add(6))
  smoke.scaleNode=vec2(width)
  smoke.colorNode=tint.mul(.31).add(vec3(.038,.046,.07))
  const residual=burst.smoothstep(-.1,.4).mul(burst.smoothstep(1,8).oneMinus())
  smoke.opacityNode=disk.pow(1.8).mul(cloud).mul(varying(layer.select(residual,.55))).mul(mist).mul(.235)
  const haze=add(smoke,true)
  const jet=new T.SpriteNodeMaterial()
  // Group adjacent front jets in pairs. A launch leaves the central sight
  // line open and passes the heat to the outer bays (or in the reverse order).
  const nozzle=seed.x.mul(20).floor().sub(9.5)
  const x=nozzle.mul(5.15)
  const distanceJet=nozzle.abs().mul(.5).floor().mul(.25)
  const order=mix(distanceJet,distanceJet.oneMinus(),fireDir)
  const arrival=mix(order,nozzle.mul(fireSide).greaterThan(0).select(.08,.9),fireSide.abs())
  const localFire=fireAge.sub(arrival.mul(fireSpread))
  const ageJet=localFire.mul(4.2).sub(seed.y.mul(.54)).clamp()
  const puff=localFire.smoothstep(.25,.68).oneMinus()
  const quietCenter=nozzle.abs().smoothstep(.4,2.5).mul(.87).add(.13)
  const envelope=mix(float(1),puff.mul(quietCenter),fireFrame)
  const lean=nozzle.mul(.14).mul(ageJet).mul(seed.y).mul(fireFrame)
  jet.positionNode=vec3(x.add(seed.z.sub(.5).mul(ageJet)).add(lean),seed.y.mul(7.8).mul(ageJet).add(2.2),seed.w.add(.7))
  jet.scaleNode=vec2(seed.w.add(.6).mul(ageJet),seed.z.mul(2.9).add(1.6)).mul(envelope)
  jet.colorNode=mix(vec3(1,.087,.008),vec3(1,.54,.083),disk).mul(flame).mul(2.25)
  jet.opacityNode=disk.mul(cloud).mul(3).pow(2).mul(varying(seed.y.oneMinus().add(.1)))
  const jets=add(jet)
  const steam=new T.SpriteNodeMaterial()
  const vent=seed.x.mul(14).floor().sub(6.5)
  const outer=vent.abs().smoothstep(2.1,5.1)
  const rise=gas.sub(seed.y.mul(.55)).sub(outer.oneMinus().mul(fireSpread)).max(0)
  steam.positionNode=vec3(vent.mul(6.4).add(sin(seed.z.mul(16)).mul(rise)),rise.mul(11).add(2.15),seed.z.mul(3))
  steam.scaleNode=vec2(rise.mul(4).add(.7),rise.mul(4).add(2.1)).mul(mix(float(1),outer,fireFrame))
  steam.colorNode=vec3(.77,.91,1).add(tint.mul(.76))
  steam.opacityNode=disk.pow(1.7).mul(cloud).mul(varying(rise.smoothstep(0,.08).mul(rise.smoothstep(.41,1.44).oneMinus()))).mul(.24)
  const co2=add(steam,true)
  const confetti=new T.SpriteNodeMaterial()
  const a=paper.sub(seed.z.mul(1.24)).max(0)
  const falling=a.mul(-.8).exp().oneMinus()
  confetti.positionNode=vec3(offset.mul(96).add(wind.mul(a)),falling.mul(seed.w.mul(16).add(6)).add(2.8).sub(a.mul(2.68)),seed.y.mul(28).mul(falling))
  confetti.rotationNode=a.mul(seed.w.mul(14))
  confetti.scaleNode=vec2(.087,.18)
  confetti.colorNode=mix(warm,tint,varying(seed.y)).mul(4)
  confetti.opacityNode=varying(a.smoothstep(0,.18))
  const paperShot=add(confetti)
  const waterfall=new T.SpriteNodeMaterial()
  const fraction=seed.z.add(t.mul(1.3)).fract()
  waterfall.positionNode=vec3(seed.x.mul(40).floor().sub(19.5).mul(2.5).add(seed.y.sub(.5).mul(fraction).mul(2.75)),fraction.mul(fraction).mul(-10).add(12),seed.w.mul(-2))
  waterfall.scaleNode=vec2(.079,.39)
  waterfall.colorNode=vec3(6,2.76,.51).mul(power)
  waterfall.opacityNode=disk.mul(varying(fraction.oneMinus()))
  const sparks=add(waterfall)
  const rainMat=new T.SpriteNodeMaterial()
  const center=uniform(new T.Vector3())
  rainMat.positionNode=vec3(offset.mul(36),float(1).sub(t.mul(.79).add(seed.z).fract()).mul(26).sub(8),seed.y.sub(.5).mul(36)).add(center)
  rainMat.scaleNode=vec2(.012,.42);rainMat.rotationNode=wind.mul(.07);rainMat.colorNode=vec3(.37,.49,.64)
  rainMat.opacityNode=disk.mul(.48)
  const rain=add(rainMat)

  const hot=new T.Color(0xff5122)
  let last:ShellPlan|undefined
  return {
    dispose(){ for(const sprite of sprites){scene.remove(sprite);sprite.material.dispose()}compute.dispose() },
    update(s:State,f:Frame,camera:T.Camera,focus=0,route:number=Relay.wall){
      t.value=f.time;burst.value=f.burst;power.value=s.fireworks;gravity.value=s.gravity
      wind.value=s.wind;mist.value=s.fog
      const framed=route>Relay.wall&&!s.reduceMotion&&!s.reduceFlash
      fireSpread.value=framed?Math.min(.51,f.spb):0
      fireFrame.value=framed?1:0
      fireDir.value=Number(route===Relay.converge||route===Relay.iris)
      fireSide.value=route===Relay.answer||route===Relay.shuttle?(f.drop>=f.spb*4?1:-1):0
      flame.value=s.flame*Math.max(0,1-Math.max(0,f.fire-.52)*1.27); fireAge.value=f.fire; gas.value=f.steam;paper.value=f.paper
      center.value.copy(camera.position)
      shells.count=0
      const rise=f.burstRise
      const active=f.burst>=(s.reduceMotion?0:-rise)&&f.burst<3.7&&s.fireworks>0
      const plan=active?shellPlan(f,budget,s.reduceFlash,s.reduceMotion):undefined
      hot.setHex(plan?.style.head??0xff5122)
      tint.value.set(s.secondary).multiplyScalar(s.led).lerp(hot,Math.min(1,Math.exp(-Math.abs(f.burst)*.66)*s.fireworks*1.84))
      if(plan&&f.burst<plan.duration&&plan.duration>0){
        riseTime.value=Math.max(.01,rise)
        // No per-frame ray generation, analyser input or mutable RNG state.
        if(!last||last.seed!==plan.seed||last.form!==plan.form||last.groups!==plan.groups||
            last.count!==plan.count||last.step!==plan.step||last.strength!==plan.strength){
          writeRays(plan,rays)
          velocity.refresh();origin.refresh();fork.refresh()
          last=plan
        }
        const style=plan.style
        head.value.setHex(style.head);ash.value.setHex(style.ash)
        resistance.value=style.drag;fall.value=style.gravity;trailLength.value=style.trail
        wingDelay.value=plan.step;duration.value=plan.duration
        motion.value=plan.still?0:1;ramp.value=plan.still?.46:plan.quiet?.27:.095
        fuel.value=plan.gain;overlap.value=plan.overlap
        shells.count=plan.count*trailSamples
      }
      if(webgpu&&shells.count){
        compute.count=shells.count
        renderer.compute(compute)
      }
      let remaining=cap-shells.count
      comets.count=plan?.comets&&shells.count&&f.burst>=0&&f.burst<3.23&&remaining>=3464?2464:0
      remaining-=comets.count
      function draw(sprite:T.Sprite,count:number){
        sprite.count=Math.min(remaining,Math.ceil(cap*.06),Math.floor(count))
        remaining-=sprite.count
      }
      draw(haze,s.fog===0?0:volume?96:75)
      draw(jets,flame.value?530:0)
      draw(co2,f.steam<2.35?320*s.co2*(framed?.76:1):0)
      draw(paperShot,f.paper<8?Math.min(900,cap*.009)*(1-focus):0)
      draw(sparks,!s.reduceFlash&&!s.reduceMotion&&f.paper>1.9&&f.paper<5&&s.fireworks?cap*.014*(1-focus):0)
      draw(rain,s.rain*2100)
      return cap-remaining
    },
  }
}
