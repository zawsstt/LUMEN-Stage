import * as T from 'three/webgpu'
import { uniform, varying, positionLocal, vec3, vec2, attribute, uv, texture, mix, sin, float, normalLocal, cameraPosition } from 'three/tsl'
import type { Pools } from '../stage/pools'
import { random, type Frame } from './director'
import type { State } from '../config/runtime'

// Backlit silhouettes, including a pixel channel for self-lit phone screens.
// Each cell is isolated by a gutter so its neighbours never bleed when minified.
function atlas(){
  const c=document.createElement('canvas')
  c.width=1024;c.height=1024
  const ctx=c.getContext('2d')!,r=random(561)
  for(let i=0;i<32;i++){
    ctx.save();ctx.translate(i%8*128+64,Math.floor(i/8)*256+238)
    ctx.lineCap='round';ctx.lineJoin='round'
    // R = warm skin response, G = phone, B = backlit edge. Keep the key
    // painted separately so the field can follow an actual light cue.
    ctx.fillStyle='#63008a';ctx.strokeStyle=['#440054','#760095','#560075','#290042'][i%4]
    const w=14+8*r(),x=r()*10-5
    for(const d of [-1,1]){
      ctx.beginPath()
      ctx.lineWidth=14;ctx.moveTo(d*7,-78);ctx.lineTo(d*10,-42);ctx.lineTo(d*11+r()*6,0);ctx.stroke()
      const up=r()>.73
      ctx.beginPath();ctx.moveTo(d*w,-132)
      const a=d*(23+r()*16), b=up?-141-r()*34:-108
      const m=d*(6+r()*45),n=up?-184-r()*27:-69
      ctx.lineTo(a,b);ctx.lineTo(m,n);ctx.lineWidth=8;ctx.stroke()
      ctx.beginPath();ctx.ellipse(m,n,4,7,.12,0,7);ctx.fill()
      if(up){
        for(let j=-2;j<=2;j++){
          ctx.lineWidth=1.28;ctx.beginPath();ctx.moveTo(m+j,n);ctx.lineTo(m+j*2.5,n-9-r()*5);ctx.stroke()
        }
        if(i%7===0){
          ctx.fillStyle='#00ff00';ctx.fillRect(m-3,n-12,6,10);ctx.fillStyle='#63008a'
        }
      }
    }
    const back=ctx.createLinearGradient(-w,0,w,0)
    back.addColorStop(0,'#9200ed');back.addColorStop(.14,'#2c0043')
    back.addColorStop(.52,'#17001a');back.addColorStop(.9,'#36002c');back.addColorStop(1,'#7b00de')
    ctx.fillStyle=back
    ctx.beginPath();ctx.moveTo(-w,-130);ctx.quadraticCurveTo(-w,-138,-6,-141)
    ctx.lineTo(0,-150);ctx.lineTo(6,-141);ctx.quadraticCurveTo(w,-138,w,-130)
    ctx.lineTo(w*.82,-72);ctx.lineTo(-w*.82,-72);ctx.closePath();ctx.fill()
    const head=ctx.createRadialGradient(x-2,-153,3,x,-154,13)
    head.addColorStop(0,'#110010');head.addColorStop(.69,'#1a001c');head.addColorStop(1,'#8a00bc')
    ctx.fillStyle=head
    ctx.beginPath();ctx.ellipse(x,-154,10+r()*2,14,r()*.45-.2,0,7);ctx.fill()
    if(i%3===0)ctx.fillRect(x-11,-151,22,24)
    if(i%5===1){
      ctx.fillStyle='#42008b'
      ctx.fillRect(x-12,-163,26,4)
      ctx.fillRect(x-7,-168,15,6)
    }
    ctx.restore()
  }
  const tex=new T.CanvasTexture(c);tex.magFilter=T.LinearFilter;return tex
}

// Near silhouettes are closed, tapered body sections. Vertex height weights
// give the neck, elbows and wrists different movement about the same feet.
function body(style:number) {
  const vertices:number[]=[],indices:number[]=[],zones:number[]=[]
  type Slice=[number,number,number,number,number]
  function limb(slices:Slice[],tag:number,segments=7){
    let first=vertices.length/3
    for(const [i,[x,y,z,w,d]] of slices.entries()){
      for(let j=0;j<segments;j++) {
        const a=j*2*Math.PI/segments
        vertices.push(x+Math.cos(a)*w,y,z+Math.sin(a)*d)
        zones.push(tag)
        if(i>0){
          const k=first+j,l=first+(j+1)%segments
          indices.push(k-segments,k,l,k-segments,l,l-segments)
        }
      }
      first+=segments
    }
  }
  const w=style%2?.217:.18
  limb([[0,.71,0,.19,.113],[0,.85,0,.19,.132],[0,1,0,.165,.104],[0,1.22,.01,w*.97,.135],[0,1.365,0,w,.107],[0,1.414,0,.16,.085],[0,1.448,0,.065,.061]],0,10)
  limb([[0,1.4,0,.062,.066],[0,1.49,-.01,.062,.061],[0,1.52,-.042,.079,.09],[0,1.6,-.03,.099,.111],[0,1.68,-.025,.093,.1],[0,1.72,-.02,.033,.05],[0,1.73,0,0,0]],1,12)
  limb([[0,style%2?1.57:1.24,.043,.092,.087],[0,1.62,0,.113,.126],[0,1.694,-.014,.099,.113],[0,1.744,-.017,.062,.068],[0,1.76,-.02,0,0]],0,11)
  for(const d of [-1,1]){
    limb([[d*.14,0,-.07,.062,.137],[d*.14,.063,-.065,.064,.13],[d*.14,.115,0,.051,.067],[d*.127,.28,.02,.065,.083],[d*.115,.45,-.015,.068,.083],[d*.092,.78,0,.098,.12]],0)
    const up=style===1||style===2&&d===1||style===3&&d===-1
    const x=style===1?.42:.25
    if(up){
      limb([[w*d,1.32,0,.063,.064],[d*.31,1.51,-.044,.05,.04],[d*.35,1.62,-.055,.041,.041],[d*x,1.853,-.12,.026,.029],[d*x,1.93,-.13,.044,.023],[d*x,1.948,-.13,.039,.022]],1)
      if(style===2){
        limb([[d*x,1.875,-.132,.063,.015],[d*x,2.041,-.13,.063,.015],[d*x,2.05,-.13,0,0]],0,4)
        limb([[d*x,1.898,-.118,.05,.007],[d*x,2.032,-.116,.05,.007]],2,4)
      }
      else for(let j=-2;j<=2;j++){
        limb([[d*x+j*.015,1.927,-.13,.011,.01],[d*x+j*.024,2.027-.017*Math.abs(j),-.158,.006,.008]],1,4)
      }
    }else limb([[d*w,1.407,0,.015,.011],[d*w,1.36,0,.063,.062],[d*(w+.035),1.1,0,.044,.047],[d*(w+.018),.87,-.13,.031,.028],[d*w,.78,-.16,.032,.021]],1)
  }
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('zone',new T.Float32BufferAttribute(zones,1))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}

export function crowd(scene:T.Scene,pool:Pools) {
  const r=random(82340), pop:number[]=[], area:number[][]=Array.from({length:12*16},()=>[])
  for(let i=0;i<29300;i++){
    const x=(r()-.5)*142,z=8+r()**1.45*184
    if((Math.abs(x)<6&&Math.abs(z-62)<6)||(Math.abs(x+54)<9&&Math.abs(z-48)<7)||Math.abs(Math.abs(x)-32)<1.6||Math.abs(z-82)<1.4)continue
    area[Math.floor((x+72)/12)+Math.floor(z/12)*12].push(pop.length)
    pop.push(x,z,r(),r())
  }
  const clock=uniform(0), beat=uniform(0), drive=uniform(0), bounce=uniform(0),sway=uniform(0),view=uniform(new T.Vector2()),light=uniform(new T.Color())
  const glow=uniform(0),show=uniform(0),heat=uniform(0),d=attribute('person','vec4')
  const amber=vec3(1,.155,.023)
  const dist=d.xy.sub(view).length(),phase=d.z.mul(43)
  const h=d.w.mul(.175).add(.872)
  const rock=sin(phase.add(clock.mul(2.7))).mul(sway).mul(.065)
  const lift=sin(beat.mul(Math.PI).sub(d.w.mul(1.4))).max(0).pow(1.8).mul(d.z.mul(.48).add(.5)).mul(drive)
    .add(bounce.mul(float(1).sub(dist.div(12)).max(0)))
  const tex=atlas()
  const geo=new T.InstancedBufferGeometry()
  const plane=new T.PlaneGeometry(1.28,2.56)
  geo.index=plane.index;geo.setAttribute('position',plane.attributes.position)
  geo.setAttribute('uv',plane.attributes.uv)
  geo.setAttribute('person',new T.InstancedBufferAttribute(new Float32Array(pop),4))
  const flat=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  const shift=positionLocal.y.add(1.1)
  const axis=cameraPosition.xz.sub(d.xy).normalize()
  const across=positionLocal.x.add(shift.mul(rock))
  flat.positionNode=vec3(d.x.add(across.mul(axis.y)),shift.mul(h).add(lift),d.y.sub(across.mul(axis.x)))
    .add(vec3(0,dist.lessThan(12).select(-7,0),0))
  const cell=d.z.mul(32).floor()
  const sample=texture(tex,uv().add(vec2(cell.mod(8),cell.div(8).floor())).div(vec2(8,4)))
  const lit=varying(pool.light(d.xy,1.45))
  const edge=sample.b.mul(sample.b)
  const selection=d.z.mul(61.3).sin().mul(.32).add(.66)
  const amount=d.w.mul(.81).add(.19).mul(shift.max(0).pow(1.57))
  const ember=selection.mul(amber).mul(heat).mul(amount)
  flat.colorNode=vec3(.001,.001,.002)
    .add(light.mul(edge.mul(.032).add(.003)).mul(amount).mul(show))
    .add(ember.mul(sample.r.pow(2).mul(.145).add(edge.mul(.09))))
    .add(lit.mul(amount).mul(edge.mul(.16).add(.034)))
    .add(sample.g.mul(glow).mul(vec3(.65,.83,1)))
  flat.opacityNode=sample.a;flat.alphaTest=.37
  const far=new T.Mesh(geo,flat);far.frustumCulled=false;scene.add(far)
  const near=Array.from({length:4},(_,i)=>{
    const g=body(i)
    const people=new T.InstancedBufferAttribute(new Float32Array(4*512),4)
    people.setUsage(T.DynamicDrawUsage);g.setAttribute('person',people)
    const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
    const y=positionLocal.y
    const arm=y.sub(1.4).max(0).mul(sin(clock.mul(4).add(phase))).mul(sway)
    const scale=dist.smoothstep(.55,1.46)
    mat.positionNode=vec3(d.x.add(positionLocal.x.mul(d.z.mul(.28).add(.84))).add(rock.mul(y)).add(arm.mul(.22)),
      y.mul(h).add(lift).sub(arm.abs().mul(.064)).mul(scale),d.y.add(positionLocal.z).add(arm.mul(.12)))
    const tag=attribute('zone','float')
    const rim=normalLocal.z.abs().oneMinus().pow(3).add(normalLocal.y.max(0).pow(2).mul(.48))
    const skin=mix(vec3(.0015,.001,.002),vec3(.007,.003,.002),tag.min(1)).mul(d.z.add(.4))
    const fleck=sin(y.mul(66).add(positionLocal.x.mul(17))).mul(.28).add(.7)
    const fabric=vec3(d.z,d.w,d.z.mul(d.w)).mul(fleck).mul(.006)
    const phone=sin(y.mul(134)).mul(.2).add(.75)
    mat.colorNode=skin.add(fabric).add(light.mul(rim.pow(2).mul(.062).add(.002)).mul(show))
      .add(amber.mul(heat).mul(rim.pow(2).mul(.33).add(tag.mul(.034))))
      .add(lit.mul(normalLocal.y.max(.01).mul(.48).add(rim.mul(.15))))
      .add(tag.greaterThan(1.5).select(vec3(.13,.28,.35).add(light).mul(phone).mul(glow),vec3(0)))
    const mesh=new T.Mesh(g,mat)
    mesh.frustumCulled=false;scene.add(mesh)
    return {g,people}
  })
  const accent=new T.Color()
  return (s:State,f:Frame,camera:T.Camera,jumpAt:number)=>{
    const {x,z}=camera.position
    view.value.set(x,z);clock.value=f.time;beat.value=f.beat
    light.value.set(s.secondary).lerp(accent.set(s.accent),.2)
    heat.value=Math.min(1,s.fireworks*Math.exp(-Math.abs(f.burst)*.64)*1.44+
      s.flame*Math.min(1,Math.max(0,f.fire*5))*Math.max(0,1-f.fire*.8)*.59)
    glow.value=f.section==='breakdown'?2.23:.32
    show.value=.32+s.day*1.2+s.led*.45+s.flash*2+Math.max(0,1-Math.abs(f.burst))*s.fireworks
    sway.value=s.sway
    drive.value=(f.section==='drop'?.39:.045)*s.jump
    bounce.value=Math.max(0,Math.sin(Math.min(1,(f.time-jumpAt)/.67)*Math.PI))*.36*s.jump
    for (const layer of near)layer.g.instanceCount=0
    geo.instanceCount=Math.floor(pop.length/4*s.crowd)
    for(let v=Math.max(0,Math.floor(z/12)-1); v<=Math.min(15,Math.floor(z/12)+1);v++)
      for(let u=Math.max(0,Math.floor((x+72)/12)-1);u<=Math.min(11,Math.floor((x+72)/12)+1);u++)
        for (const j of area[u+12*v]){
          if(j>=geo.instanceCount*4||(pop[j]-x)**2+(pop[j+1]-z)**2>=144)continue
          const pose=pop[j+2]
          const {g,people}=near[pose<.47?0:pose<.63?1:pose<.73?2:3]
          if(g.instanceCount<512)people.setXYZW(g.instanceCount++,pop[j],pop[j+1],pop[j+2],pop[j+3])
        }
    for (const {people} of near)people.needsUpdate=true
  }
}
