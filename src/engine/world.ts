import * as T from 'three/webgpu'
import { vec2, vec3, uniform, mix, positionLocal, positionWorld, texture, uv, sin, attribute } from 'three/tsl'
import { Parts, Sheet, point } from '../stage/rig'
import { random, type Frame } from './director'
import type { State } from '../config/runtime'
import type { Pools } from '../stage/pools'

// A single tileable fractal field supplies the sky, drifting vapour, ground and haze.
export function turbulence() {
  const rand=random(2101), size=256, pixels=new Float32Array(size*size)
  for(let n=4;n<=size;n*=2) {
    const lattice=Float32Array.from({length:n*n},rand)
    const read=(x:number,y:number)=>lattice[(y%n)*n+x%n]
    const smooth=(a:number)=>a*a*(3-2*a)
    for(let i=0;i<pixels.length;i++) {
      const x=i%size*n/size, y=Math.floor(i/size)*n/size
      const u=Math.floor(x),v=Math.floor(y),sx=smooth(x-u),sy=smooth(y-v)
      const row=(h:number)=>read(u,h)*(1-sx)+read(u+1,h)*sx
      pixels[i]+=(row(v)*(1-sy)+row(v+1)*sy-.5)*Math.pow(4/n,.58)
    }
  }
  const data=Uint8Array.from(pixels,x=>Math.max(0,Math.min(255,128+x*135)))
  const map=new T.DataTexture(data,size,size,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping; map.magFilter=T.LinearFilter
  map.generateMipmaps=true; map.minFilter=T.LinearMipMapLinearFilter;map.needsUpdate=true
  return map
}

export function world(scene:T.Scene, noise:T.Texture,pool:Pools){
  const rnd=random(722),root=new T.Group(), boxes=new Parts(),lights=new Parts()
  scene.add(root)
  const time=uniform(0),day=uniform(0),dusk=uniform(0),tint=uniform(new T.Color()),mist=uniform(1)
  const sky=new T.MeshBasicNodeMaterial({side:T.BackSide,fog:false,depthWrite:false})
  const altitude=positionLocal.normalize().y.max(0)
  const horizon=altitude.mul(-5).exp()
  const clouds=texture(noise,uv().mul(vec2(6,4)).add(vec2(time.mul(.0015),0))).r
    .mul(texture(noise,uv().mul(vec2(14,12)).sub(vec2(time.mul(.002),0))).r).pow(1.7)
  const night=vec3(.001,.002,.006).add(vec3(.029,.022,.044).add(tint.mul(.042)).mul(horizon))
  const sun=vec3(.05,.28,.68).add(vec3(.58,.48,.34).mul(horizon))
  sky.colorNode=mix(night,sun,day).add(vec3(.83,.23,.077).mul(dusk).mul(horizon))
    .add(clouds.mul(vec3(.035,.041,.064).add(tint.mul(.096)).add(day)).mul(mist))
  const dome=new T.Mesh(new T.SphereGeometry(408,56,28),sky)
  dome.renderOrder=-100;scene.add(dome)
  const starPos=[]
  for(let i=0;i<1700;i++){
    const a=rnd()*6.283,y=rnd(),r=Math.sqrt(1-y*y)
    starPos.push(325*r*Math.cos(a),325*y,325*r*Math.sin(a))
  }
  const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(starPos,3)),
    new T.PointsMaterial({color:0xa0c1ff,fog:false,transparent:true,size:.22,depthWrite:false}))
  scene.add(stars)
  const ground=new T.MeshStandardNodeMaterial({roughness:.92})
  const grass=texture(noise,positionWorld.xz.mul(.42)).r.mul(.75).add(.25)
  ground.colorNode=vec3(.085,.078,.058).mul(grass)
  ground.emissiveNode=tint.mul(.037).mul(grass).mul(positionWorld.z.abs().mul(-.02).exp())
    .add(pool.light(positionWorld.xz).mul(grass).mul(.74))
  const lawn=new T.Mesh(new T.PlaneGeometry(640,640),ground)
  lawn.rotation.x=-Math.PI/2;lawn.receiveShadow=true;root.add(lawn)
  const dark=0x20222a
  // Stagger the backlit tree line and skyline, with separate parallax from
  // the moving cloud dome. A folded strip gives a fine silhouette in one draw.
  const trees=new Sheet()
  for(let i=0;i<320;i++){
    const a=rnd()*Math.PI*2, r=235+55*rnd()
    const x=Math.cos(a)*r,z=72+Math.sin(a)*r,h=5+rnd()**3*(18+10*Math.cos(a*7))
    const w=5+rnd()*7, d=8
    boxes.box(x,h/2,z,w,h,d,0x32313e)
    if(h>23){
      boxes.box(x,h+1,z,.16,3,.16,dark)
      lights.box(x,h+2.5,z,.33,.32,.32,0xf84b39)
    }
    for(let j=0;j<h*.85;j++){
      const u=Math.round((rnd()-.5)*4)*.17
      const front=Math.abs(x)<Math.abs(z-72)
      lights.box(x+(front?u:-Math.sign(x)*.51)*w,2*Math.floor(rnd()*h/2),z+(front?-Math.sign(z-72)*.51:u)*d,
        front?.76:.14,.36,front?.14:.76,rnd()>.4?0xeaa15a:0x7895c7)
    }
  }
  for(let layer=0;layer<2;layer++){
    const radius=162+layer*42
    const v=(a:number,h:number)=>point(radius*Math.cos(a),h,76+radius*Math.sin(a))
    let y=4
    for(let i=0;i<3200;i++){
      const a=i*Math.PI/1600,b=(i+1)*Math.PI/1600
      const h=4+layer*3+1.65*Math.cos(a*8)+1.19*Math.sin(a*33)+.63*Math.cos(a*87)+rnd()**2*2
      trees.quad(v(a,-1),v(a,y),v(b,h),v(b,-1),0)
      y=h
    }
  }
  trees.finish(root,new T.MeshStandardMaterial({color:0x122324,side:T.DoubleSide}),'woodland')
  for(const side of [-1,1]){
    for(const z of [70,130]){
      const x=side*31
      boxes.truss(point(x,0,z),point(x,13,z),1.1)
      for(let j=0;j<12;j++)boxes.box(x,12-j*.39,z+.87,1.32,.35,.65,0x14161a)
      lights.box(x,13.1,z,.23,.2,.25,0xff2b16)
      lights.box(x+.58,6,z,.05,11,.05,0x7f8bff)
    }
    for (let i=0;i<18;i++){
      const z=i*11+4,x=side*(84+3*rnd()), c=[0xff984a,0x49ddff,0xff84c1,0xffde84][i%4]
      boxes.box(x,1.5,z,6,3,8,0x523742)
      boxes.box(x,3.35,z,7,.5,9,0xede3dd)
      lights.box(x-side*3.35,2,z,.4,.56,6.5,c)
      for(let j=0;j<5;j++)boxes.box(x-side*3.57,1.94,z-3.2+j*1.6,.09,1.51,.08,dark)
      for (const sign of [-1,1]){
        boxes.bar(point(x-side*3.5,3.55,z+sign*4.5),point(x,5.22,z),.18,0xdddbe0)
        lights.box(x-side*3.4,1.28,z+sign*2,.22,.09,3.6,0xff9e50)
      }
      lights.box(x,3.1,z,7.3,.09,9.2,c)
      for(let j=0;j<12;j++)lights.box(side*79,4.6+.6*Math.cos(j*Math.PI/6),z+j*.92,.098,.133,.1,0xffb053)
      boxes.box(side*79,2.6,z,.1,5.2,.1)
    }
    for(let i=0;i<84;i++)boxes.box(side*75,.69,i*3-47,.08,1.37,.12)
    for(const h of [.45,.88,1.3])boxes.box(side*75,h,76,.09,.05,247)
    for(let i=0;i<55;i++)boxes.box(1.1*side*i,.62,6.8,.052,1.24,.06)
  }
  for(const z of [6.8,200,-47])for (const h of [.47,.88,1.19]) boxes.box(0,h,z,z===6.8?120:150,.06,.072)
  for(const [x,h,z,w,d] of [[0,6,62,10,10],[-54,4,48,16,12]]){
    boxes.box(x,h-.17,z,w,.34,d,dark)
    for(const sign of [-1,1]){
      for(const j of [-1,1]){
        const ax=x+sign*w/2,az=z+j*d/2
        boxes.truss(point(ax,0,az),point(ax,h+1,az),.48)
      }
      boxes.box(x+sign*w/2,h+1,z,.06,.06,d)
      boxes.box(x,h+1,z+sign*d/2,w,.055,.055)
      lights.box(x,h-.08,z+sign*d/2,w,.048,.1,0x6ddaff)
    }
    boxes.box(x,h+.47,z-d*.46,w*.6,.94,.87,dark)
    for(let i=0;i<200;i++)lights.box(x+(rnd()-.5)*w*.5,h+.95,z-d*.46+(rnd()-.5)*.8,.06,.02,.05,i%3?0x61ffeb:0xff9054)
  }
  const wheel=new T.Group(), spokes=new Parts(),rim=new Parts()
  for(let i=0;i<36;i++){
    const a=i*Math.PI/18
    const p=point(Math.sin(a)*20,Math.cos(a)*20,0)
    spokes.bar(point(0,0,0),p,.16)
    rim.bar(p,point(Math.sin(a+.175)*20,Math.cos(a+.175)*20,0),.35,i%2?0xff7587:0xffce82)
    rim.bar(point(0,0,.14),p,.11,0x729fff)
    spokes.box(p.x,p.y,0,1.55,1.6,2,dark)
  }
  const steel=new T.MeshStandardMaterial({metalness:.45,roughness:.6})
  const emissive=new T.MeshBasicMaterial({color:new T.Color(2.6,2.6,2.6)})
  spokes.finish(wheel,steel,'wheel'); rim.finish(wheel,emissive,'neon')
  wheel.position.set(110,24,123);wheel.rotation.y=-1;root.add(wheel)
  for (const x of [102,118])boxes.bar(point(x,0,122),wheel.position,1)
  const flags=new Sheet()
  for(let j=0;j<34;j++) {
    const x=(j%2?1:-1)*(22+rnd()*50),z=19+rnd()*165,h=3.3+rnd()*3
    boxes.box(x,h/2,z,.037,h,.037)
    for(let i=0;i<8;i++){
      const u=x+i*.19
      flags.quad(point(u,h,z),point(u,h-.91,z),point(u+.19,h-.91,z),point(u+.19,h,z),i/8,j)
    }
  }
  const cloth=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  const attr=attribute('mapping','vec3')
  cloth.positionNode=positionLocal.add(vec3(0,sin(time.add(positionLocal.x)).mul(.11),sin(time.mul(3.4).sub(attr.x.mul(6)).add(attr.y)).mul(.31)).mul(attr.x))
  cloth.colorNode=mix(tint,vec3(.58,.26,.095),attribute('mapping','vec3').y.sin().mul(.5).add(.5)).mul(.17)
  flags.finish(root,cloth,'flags')
  const structures=boxes.finish(root,steel,'site')
  structures.castShadow=true
  lights.finish(root,emissive,'festival lights')
  const ambient=new T.HemisphereLight(0xcedfff,0xe5afff,.48)
  const key=new T.DirectionalLight(0xffefd9,1.8)
  key.position.set(-28,54,28);key.castShadow=true
  Object.assign(key.shadow.camera,{left:-70,right:70,top:70,bottom:-70,near:.1,far:200})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias=-.0006;key.shadow.normalBias=.15
  key.shadow.autoUpdate=false
  scene.add(ambient,key)
  const bounce = new T.PointLight(0x719fff,400,95)
  bounce.position.set(0,11,4);scene.add(bounce)
  const fog=scene.fog=new T.FogExp2(0x15192e,.004)
  const cold=new T.Color(),warm=new T.Color(0xff6d32)
  return {
    shadow(size:number){
      if(key.shadow.mapSize.x!==size) {key.shadow.map?.dispose(); key.shadow.map=null}
      key.shadow.mapSize.set(size,size);key.shadow.needsUpdate=true
    },
    update(s:State,f:Frame,camera:T.Camera){
      const heat=Math.min(1,Math.max(Math.exp(-Math.abs(f.burst)*.74)*s.fireworks,Math.exp(-f.fire*2)*s.flame))
      tint.value.set(s.primary).lerp(cold.set(s.secondary),.35).multiplyScalar(s.led).lerp(warm,heat*.64)
      time.value=f.time*s.wind;mist.value=s.fog; day.value=s.day
      dusk.value=Math.exp(-Math.min((s.hour-6)**2,(s.hour-18)**2)*.7)
      dome.position.copy(camera.position);stars.position.copy(camera.position)
      stars.material.opacity=(1-s.day)*.52
      wheel.rotation.z=f.time*.047*f.motion
      ambient.intensity=.29+s.day*1.9+s.flash*.6
      key.intensity=.33+s.day*2.7
      bounce.color.copy(tint.value)
      bounce.intensity=480+960*heat+s.flash*1150
      fog.density=.0024+.0022*s.fog+.0012*s.rain
      fog.color.setRGB(.006,.009,.017)
      fog.color.lerp(cold.set(0xbad8ff),s.day).lerp(tint.value,.011)
    }
  }
}
