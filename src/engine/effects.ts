import * as T from 'three/webgpu'
import {
  Fn, instanceIndex, instancedArray, instancedBufferAttribute, uniform, vec2, vec3, vec4,
  float, sin, mix, uv, texture, varying,
} from 'three/tsl'
import { random, type Frame } from './director'
import type { State } from '../config/runtime'

// An analytic trajectory, evaluated at the show clock, makes seek and replay
// exact. Samples on the same ray have different ages to form a persistent tail.
function rays(count:number) {
  const rnd=random(15411), data=new Float32Array(count*4)
  for(let i=0;i<count;i+=18) {
    const shell=Math.floor(i/18)%13
    const a=rnd()*Math.PI*2
    const z=shell%4===0?0:rnd()*2-1
    const v=(shell%4===1?17:26)*(1-z*z)**.5*(.74+rnd()*.61)
    for(let j=0;j<18&&i+j<count;j++)data.set([v*Math.cos(a),v*Math.sin(a),z*14,shell+j/20],(i+j)*4)
  }
  return data
}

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
  const t=uniform(0),burst=uniform(0),gravity=uniform(9.8),power=uniform(1),spread=uniform(1)
  const wind=uniform(1),tint=uniform(new T.Color()), flame=uniform(0),gas=uniform(0),paper=uniform(0)
  const fireAge=uniform(0),mist=uniform(1)
  const disk=uv().sub(.5).length().mul(2).oneMinus().max(0)
  const capacity=Math.floor(cap*.82),seeds=rays(capacity)
  // A ray has 18 trail samples. Subpixel samples only accumulate brightness.
  // Keep a fixed prefix for each viewport, independent of adaptive resolution.
  const rayBudget=Math.min(capacity,Math.max(18000,Math.ceil(innerHeight*devicePixelRatio*62)))
  const webgpu=!!(renderer.backend as {isWebGPUBackend?:boolean}).isWebGPUBackend
  const data=instancedArray(seeds,'vec4'),result=instancedArray(capacity,'vec4')
  const calc=(v:T.Node<'vec4'>)=>{
    const tail=v.w.fract(), shell=v.w.floor().sub(6).mul(spread)
    const age=burst.sub(shell.abs().mod(3).mul(.127)).sub(tail.pow(1.42).mul(.83))
    const life=age.max(0)
    const lift=age.min(0).div(1.85).add(1).max(0)
    const height=sin(shell.mul(2.47)).mul(7).add(49).sub(shell.abs().mul(1.07))
    const center=vec3(shell.mul(8.85).mul(lift.mul(.32).add(.68)),height.mul(lift.mul(2).sub(lift.mul(lift))),shell.abs().mul(-2).sub(19))
    const drag=life.mul(-.83).exp().oneMinus().mul(1.22)
    const p=center.add(v.xyz.mul(drag)).add(vec3(life.mul(wind),life.mul(life).mul(gravity).mul(-.28),0))
    return vec4(p,age)
  }
  const compute=Fn(()=>{result.element(instanceIndex).assign(calc(data.element(instanceIndex)))})().compute(capacity)
  const input=instancedBufferAttribute<'vec4'>(new T.InstancedBufferAttribute(seeds,4),'vec4')
  const position=webgpu?result.toAttribute():calc(input)
  const age=position.w, tail=input.w.fract()
  const trail=tail.oneMinus().pow(1.37)
  const dying=age.smoothstep(1.1,2.85).oneMinus()
  const light=trail.mul(dying).mul(age.lessThan(0).select(.014,1)).mul(age.smoothstep(-1.85,-1.68))
  const ember=new T.SpriteNodeMaterial()
  ember.positionNode=position.xyz
  ember.scaleNode=vec2(dying.mul(trail.mul(.17).add(.137)).mul(age.lessThan(0).select(1.25,1)))
  const warm=vec3(1,.44,.087)
  const ruby=vec3(1,.013,.008)
  const tone=mix(warm,ruby,input.w.floor().mod(3).lessThan(1).select(.94,.29))
  const edge=mix(tone,ruby,tail.smoothstep(.01,.16).oneMinus().mul(.83))
  const sparkle=mix(edge,vec3(1,.8,.51),age.max(0).mul(3.8).min(1).oneMinus())
  ember.colorNode=varying(sparkle.mul(light)).mul(3.1*Math.min(1.65,65600/rayBudget)).mul(power)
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
  const delay=lane.abs().mul(.058)
  const ageFan=burst.add(.08).sub(delay).sub(slide.mul(1.15))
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
  comet.colorNode=varying(mix(vec3(1,.52,.136),vec3(1,.012,.005),capLight)
    .mul(fade).mul(float(6).add(capLight.mul(5)))).mul(power)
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
  const ageJet=fireAge.mul(2.58).sub(seed.y.mul(.72)).clamp()
  const x=seed.x.mul(20).floor().sub(9.5).mul(5.15)
  jet.positionNode=vec3(x.add(seed.z.sub(.5).mul(ageJet)),seed.y.mul(7.8).mul(ageJet).add(2.2),seed.w.add(.7))
  jet.scaleNode=vec2(seed.w.add(.6).mul(ageJet),seed.z.mul(2.9).add(1.6))
  jet.colorNode=mix(vec3(1,.087,.008),vec3(1,.54,.083),disk).mul(flame).mul(2.25)
  jet.opacityNode=disk.mul(cloud).mul(3).pow(2).mul(varying(seed.y.oneMinus().add(.1)))
  const jets=add(jet)
  const steam=new T.SpriteNodeMaterial()
  const rise=gas.sub(seed.y.mul(.55)).max(0)
  steam.positionNode=vec3(seed.x.mul(14).floor().sub(6.5).mul(6.4).add(sin(seed.z.mul(16)).mul(rise)),rise.mul(11).add(2.15),seed.z.mul(3))
  steam.scaleNode=vec2(rise.mul(4).add(.7),rise.mul(4).add(2.1))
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
  return {
    dispose(){ for(const sprite of sprites){scene.remove(sprite);sprite.material.dispose()}compute.dispose() },
    update(s:State,f:Frame,camera:T.Camera,focus=0){
      t.value=f.time;burst.value=f.burst;power.value=s.fireworks;gravity.value=s.gravity
      spread.value=f.single?0:1;wind.value=s.wind;mist.value=s.fog
      tint.value.set(s.secondary).multiplyScalar(s.led).lerp(hot,Math.min(1,Math.exp(-Math.abs(f.burst)*.66)*s.fireworks*1.84))
      flame.value=s.flame*Math.max(0,1-Math.max(0,f.fire-.52)*1.27); fireAge.value=f.fire; gas.value=f.steam;paper.value=f.paper
      center.value.copy(camera.position)
      shells.count=f.burst>=-1.85&&f.burst<3.7&&s.fireworks?Math.floor(rayBudget/(f.single?9:1)):0
      if(webgpu&&shells.count){
        compute.count=shells.count
        renderer.compute(compute)
      }
      let remaining=cap-shells.count
      comets.count=!f.single&&f.burst>=-.08&&f.burst<3.23&&s.fireworks&&remaining>=2464?2464:0
      remaining-=comets.count
      function draw(sprite:T.Sprite,count:number){
        sprite.count=Math.min(remaining,Math.ceil(cap*.06),Math.floor(count))
        remaining-=sprite.count
      }
      draw(haze,s.fog===0?0:volume?96:75)
      draw(jets,flame.value?530:0)
      draw(co2,f.steam<2.35?320*s.co2:0)
      draw(paperShot,f.paper<8?Math.min(900,cap*.009)*(1-focus):0)
      draw(sparks,f.paper>1.9&&f.paper<5&&s.fireworks?cap*.014*(1-focus):0)
      draw(rain,s.rain*2100)
      return cap-remaining
    },
  }
}
