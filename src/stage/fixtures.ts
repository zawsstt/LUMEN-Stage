import {
  AdditiveBlending, Color, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute,
  InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Vector3,
  type Camera, type DataTexture, type Group,
} from 'three/webgpu'
import {
  attribute, cameraPosition, cameraWorldMatrix, cross, length, mix, smoothstep,
  texture, uniform, uv, varying, vec2, vec3, vec4,
} from 'three/tsl'
import type { StageFrame } from './index'
import { TAU, point, type Rig } from './rig'
import { Move, type Sequence } from './sequence'
import { floorHeads } from './channels'
import type { Pools } from './pools'
import type { Hardware } from './hardware'

// One quad per beam, projected perpendicular to the view and the beam axis.
// Its profile is the line integral of a tapered radial density. The broad
// lobe represents scattered light; a second narrow lobe models the core.
function lightMesh(root: Group, kind: 'cone' | 'fan' | 'flare', count: number, noise: DataTexture) {
  const geometry = new InstancedBufferGeometry()
  const plane = new PlaneGeometry(1, 1)
  geometry.setIndex(plane.index)
  for (const [key, value] of Object.entries(plane.attributes)) geometry.setAttribute(key, value)
  const create = (key: string, stride: number) => {
    const a = new InstancedBufferAttribute(new Float32Array(count * stride), stride)
    a.setUsage(DynamicDrawUsage)
    geometry.setAttribute(key, a)
    return a
  }
  const starts = create('beamStart', 4), spans = create('beamSpan', 4), powers = create('lamp', 4)
  const start = attribute('beamStart', 'vec4')
  const span = attribute('beamSpan', 'vec4')
  const lamp = attribute('lamp', 'vec4')
  const power = lamp.rgb
  const material = new MeshBasicNodeMaterial({
    side: DoubleSide, transparent: true, fog: false, blending: AdditiveBlending, depthWrite: false,
  })
  material.forceSinglePass = true
  const time = uniform(0)
  const coord = uv().mul(2).sub(1)
  const t = uv().y
  const local = start.xyz.add(span.xyz.mul(t))
  const width = mix(start.w, span.w, t)
  if (kind === 'flare') {
    const offset = cameraWorldMatrix.mul(vec4(coord, 0, 0))
    material.positionNode = start.xyz.add(offset.xyz.mul(start.w))
    const r = length(coord)
    const glow = r.mul(6.5).negate().exp().mul(.57)
    const heart = r.mul(-34).exp().mul(24)
    const streak = coord.y.mul(46).abs().negate().exp().mul(coord.x.abs().oneMinus().pow(3)).mul(.5)
    const rays = coord.x.add(coord.y.mul(.61)).abs().mul(-91).exp()
      .add(coord.y.sub(coord.x.mul(.61)).abs().mul(-91).exp())
      .mul(r.oneMinus().clamp().pow(1.5)).mul(span.w)
    material.colorNode = power.mul(glow.add(heart).add(streak).add(rays))
  } else {
    const direction = kind === 'fan' ? vec3(1, 0, 0) : cross(span.xyz, cameraPosition.sub(start.xyz)).normalize()
    const lateral = width.mul(coord.x)
    const surface = local.add(direction.mul(lateral))
    material.positionNode = surface
    // Interpolating UV directly across a trapezoid leaves a diagonal seam.
    // Interpolate signed distance and normalize by the local cone radius.
    const x = varying(lateral).abs().div(width.max(.001))
    const world = varying(surface)
    const scatterUV = world.xy.mul(.063).add(world.z.mul(.029)).add(vec2(time.mul(-.026), time.mul(.013)))
    const haze = texture(noise, scatterUV).r
    const profile = kind === 'fan'
      ? smoothstep(.73, 1, x).oneMinus().mul(haze.pow(2))
      : x.mul(x).mul(-5.4).exp().mul(.62).add(x.mul(x).mul(-81).exp().mul(.19))
    // Downlights end at the projected spot. Only sky beams dissolve in air.
    const decay = t.mul(lamp.a.mul(1.13).sub(2.4)).exp()
      .mul(smoothstep(.51, 1, t).mul(lamp.a.oneMinus()).oneMinus())
    const scattering = haze.mul(2.15).pow(2)
    material.colorNode = power.mul(profile).mul(decay).mul(scattering)
  }
  const mesh = new Mesh(geometry, material)
  mesh.name = 'Stage / ' + kind
  mesh.frustumCulled = false
  mesh.renderOrder = kind === 'flare' ? 10 : 9
  root.add(mesh)

  let n = 0
  return {
    add(p: Vector3, dx: number, dy: number, dz: number, w0: number, w1: number, color: Color, strength: number,ground=0) {
      if (strength <= .0001) return
      starts.setXYZW(n, p.x, p.y, p.z, w0)
      spans.setXYZW(n, dx, dy, dz, w1)
      powers.setXYZW(n, color.r * strength, color.g * strength, color.b * strength,ground)
      n++
    },
    end(seconds: number) {
      time.value = seconds
      geometry.instanceCount = n
      starts.needsUpdate = spans.needsUpdate = powers.needsUpdate = true
      n = 0
    },
  }
}

export function fixtures(root: Group, rig: Rig, noise: DataTexture,show:Sequence,pool:Pools,devices:Hardware) {
  const { beams, spots, wash, blinders, lasers, metal } = rig
  const cone = lightMesh(root, 'cone', 48 + 96 + 16 * 7, noise)
  const fan = lightMesh(root, 'fan', 16, noise)
  const flare = lightMesh(root, 'flare', 48 + 96 + 64 + 40 + 16, noise)
  for (const points of [wash, lasers]) {
    const r = .32
    for (const p of points) {
      metal.box(p.x, p.y, p.z - .23, r, r, .39, 0x161923)
      metal.box(p.x, p.y - .24, p.z - .31, r * 1.4, .13, .46, 0x282c32)
    }
  }
  const c1 = new Color(), c2 = new Color(), c3 = new Color(), tone = new Color(), reply=new Color()
  const ice=new Color(0xdff7ff),gold=new Color(0xffb453),edge=new Color(0xe793ff),targetTone=new Color()
  const pos = point(0, 0, 0)
  const forward=point(0,0,1)
  const lens = (p: Vector3, r: number, c: Color, v: number,ray=0) => flare.add(p, 0, 0, 0, r, ray, c, v)
  const view=new Vector3(),axis=new Vector3()
  return (f: StageFrame,camera:Camera) => {
    devices.begin(f,camera)
    c1.set(f.primary)
    c2.set(f.secondary)
    c3.set(f.accent)
    reply.set(f.reply)
    const beat = show.clock
    const theta = beat * TAU / 16
    const pulse = f.steady ? 0 : f.kick * .26 + f.high * .07
    const haze = Math.min(2, f.fog)
    const mono = f.pattern === 3 || f.pattern === 4 || f.pattern === 1
    const calm = f.pattern === 7
    const width=f.beamWidth
    const fanOut=show.move===Move.fan
    const relay=show.move===Move.relay
    const floor=show.move===Move.floor
    const directed=!f.beamRoute&&!f.strikeStyle
    const {mix:steer,swing:roll,cross:close}=show.beamPose
    const focus=directed?show.program.rigFocus:0
    // Map opposed banks to one pair of axes. Each bank interpolates between
    // architectural positions over a phrase while individual shutters play
    // subdivisions. During the panoramic number both axes hold a proscenium.
    const sweep=theta*.5
    const breadth=(.5-.5*Math.cos(sweep*2))*f.motion
    const pan=(.18+.78*breadth)*(1-focus)+.56*focus

    for (let i = 0; i < beams.length; i++) {
      const p = beams[i]
      const bank = i < 24, side = Math.sign(p.x), lane = Math.abs(p.x) / 60
      const wave = Math.sin(theta*1.75 + lane * 5) * f.motion
      const swing=(mono?12:27)*wave
      let dx = fanOut ? p.x*(1.45+.66*Math.sin(theta)*f.motion)+side*swing :
        relay ? -p.x*1.47+side*swing : side*swing+(i%2?1:-1)*(bank?12:24)
      let dy = (bank ? 86 : 62+19*wave)+f.build*27
      let dz = mono ? 12 : 16+14*(1+Math.cos(theta+i%2))
      if(directed){
        const angle=sweep+(bank?0:.5)
        const fan=bank?6+lane*92:17+lane*23
        const follow=Math.sin(angle+lane*.52)*f.motion
        const crossing=(bank?5:13)*follow*(1-focus)
        dx=side*(fan*pan+crossing+(bank?-4:3))
        dy=(bank?85:70)+10*follow+f.build*17
        dz=bank?31:22+12*(1-pan)
      }
      const gain = show.beams[i]*(1+pulse)
      const white = mono ? .74 : .25+f.build*.5
      tone.copy(directed?(bank?c2:c1):relay&&side!==show.hand?reply:i%3?c2:c1).lerp(c3, white)
      let radius=calm?6.3:mono?2.1:fanOut?4.9:3.5
      if(steer){
        // Facing out, four parallel wing pairs frame the image. Their odd
        // and even axes then pass one another high above the ribbon. The
        // pair on the arch closes into a narrow X every second pass.
        const column=Math.floor(i%12/3)
        const reach=bank?18-55*close:
          10+4*column-(14+20*column)*roll*roll+(column%2?-15:15)*roll
        dx+=(side*reach-dx)*steer
        dy+=((bank?79:71+roll*5)-dy)*steer
        dz+=((bank?16:21)-dz)*steer
        radius+=((bank?1.55:3.25)-radius)*steer
        if(bank)targetTone.copy(c3).lerp(ice,.67)
        else{
          targetTone.copy(c2).lerp(c3,.23)
          if(column===3)targetTone.lerp(edge,.25)
        }
        tone.lerp(targetTone,steer)
      }
      const source=devices.point(p,dx,dy,dz)
      cone.add(source,dx,dy,dz,.14*width,radius*width,tone,gain*haze*.78)
      lens(source,2.19,c3,gain*1.6)
    }

    for (let i = 0; i < spots.length; i++) {
      const p = spots[i]
      const ring = i < 24, side = Math.sign(p.x)
      const phase = i % 12 / 12 * TAU
      const color = i % 2 ? c1 : c2
      const gain = show.spots[i]
      const spot=floorHeads.indexOf(i)
      if(spot>=0){
        const outer=spot===0||spot===3
        let x=side*((outer?29:6)+(outer?10:6)*Math.sin((directed?sweep*1.5:theta*2.1)+(outer?0:1.4))*f.motion)
        let z=(outer?46:60)+Math.cos((directed?sweep:theta*2.2)+(outer?.62:0))*16*f.motion
        if(outer&&steer){
          x+=(side*(31+roll*9)-x)*steer
          z+=(42+close*16-z)*steer
        }
        const source=devices.point(p,x-p.x,-p.y,z-p.z,true,.81)
        const dx=x-source.x,dy=-source.y,dz=z-source.z
        const radius=width*(outer?4.1:3.32)
        tone.copy(outer?reply:c2).lerp(c3,mono?.64:.025)
        if(outer&&steer)tone.lerp(gold,.82*steer)
        pool.set(spot,x,z,radius,dx,dy,dz,tone,gain)
        axis.set(dx,dy,dz).normalize()
        view.subVectors(camera.position,source).normalize()
        const facing=f.steady?0:Math.max(0,(view.dot(axis)-.984)/.016)**3
        cone.add(source,dx,dy,dz,.14,radius*1.72,tone,gain*haze*1.72,1)
        lens(source,2.7+6.9*facing,tone,gain*(1.29+facing*5.6),facing*.86)
        continue
      }
      const lane=ring?Math.abs(p.x)/9:Math.abs(p.x)/60
      const dx = directed?side*((ring?16:7)+lane*pan*33):
        side * ((ring ? 36 : 14) + 23 * Math.cos(theta + phase) * f.motion)
      const dy = directed?32+lane*14+f.build*18+8*Math.sin(sweep)*f.motion:
        16 + 19 * Math.sin(theta + phase) * f.motion + f.build * 21
      const source=devices.point(p,dx,dy,68,!ring,.76)
      lens(source,ring?1.86:1.49,color,gain*1.8)
      if (floor|| (ring && p.y < 10)) continue
      cone.add(source, dx, dy, 68, .12, 3.8*width, color, gain * haze * (ring ? .59 : .51))
    }
    devices.end()
    for (let i = 0; i < wash.length; i++) {
      lens(wash[i], 2.65, i % 3 ? c2 : c1,show.wash[i])
    }
    for (let i=0;i<blinders.length;i++)lens(pos.copy(blinders[i]).addScaledVector(forward,.046),1.86+f.flash*4.7,c3,show.blinders[i]*5.6,.38)

    const canopy = f.pattern === 6 || f.pattern === 9
    const guided=steer>0&&show.program.focus>.68
    const density = canopy && !guided ? 7 : 3
    const safe = Math.max(5, f.laserHeight)
    for (let i = 0; i < lasers.length; i++) {
      const p = lasers[i]
      pos.set(p.x, Math.max(safe + .3, p.y), p.z)
      const side = Math.sign(p.x)
      const color = guided?tone.copy(c2).lerp(ice,.22):i%2?c1:c2
      const index = Math.abs(p.x) / 55
      const dx = guided ? side*(-Math.abs(p.x)*2.7-16+roll*29):
        side * ((i % 2 ? -1 : 1) * 39 + 38 * Math.sin(theta + index * 3) * f.motion)
      // The safety line applies to the entire cone, including its outer edge.
      const target = guided?safe+39+22*close:safe + 4 + (1 + Math.sin(theta * .62 + index * 4) * f.motion) * (canopy ? 27 : 9)
      const spread = guided?12+9*close:canopy ? 42 : 17
      const dy = target - pos.y
      const gain = show.lasers[i] * (guided?.86:canopy ? 1.06 : mono || calm ? .21 : .72)
      fan.add(pos, dx, dy, 174, .08, spread, color, gain * haze * (guided?.19:canopy ? .78 : .12))
      for (let j = 0; j < density; j++) {
        cone.add(pos, dx + (j / (density - 1) * 2 - 1) * spread, dy, 174,
          .093, .42, color, gain * haze * (j === 0 || j === density - 1 ? 1.76 : .82))
      }
      lens(pos, 2, color, gain * 1.5)
    }
    const seconds = f.time * f.motion
    cone.end(seconds)
    fan.end(seconds)
    flare.end(seconds)
  }
}
