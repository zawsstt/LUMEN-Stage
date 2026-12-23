import {
  Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter,
  MeshBasicNodeMaterial, NearestFilter, RepeatWrapping, Vector4,
} from 'three/webgpu'
import {
  atan, attribute, cos, float, fract, fwidth, length, mix, normalViewGeometry,
  normalWorld, output as surfaceOutput, positionLocal, positionViewDirection, sin, smoothstep, texture, uniform, varying, vec2, vec3, vec4,
} from 'three/tsl'
import { panorama as createPanorama } from './art/panorama'
import type { StageFrame } from './index'
import { Flash, type Sequence } from './sequence'
import { CHANNELS, RIM, PETAL, PANORAMA, IRIS, FACETS, CHEVRON, METER, SLITS, TUNNEL } from './channels'

// Periodic turbulence for both the LED glass and the haze inside the beams.
// The same seed is used on replay and when re-entering an A/B comparison.
function turbulence() {
  const n = 256, data = new Uint8Array(n * n * 4)
  let seed = 1942
  for (let stride = 64, weight = 92; stride >= 1; stride /= 2, weight *= .66) {
    const m = n / stride
    const values = Float32Array.from({length: m * m}, () => {
      seed = Math.imul(1664525, seed) + 1013904223 | 0
      return (seed >>> 0) / 4294967296
    })
    const get = (x: number, y: number) => values[(x % m) + (y % m) * m]
    const ease = (x: number) => x * x * (3 - 2 * x)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = Math.floor(i / stride), y = Math.floor(j / stride)
      const a = ease(i % stride / stride), b = ease(j % stride / stride)
      const u = get(x, y) * (1 - a) + a * get(x + 1, y)
      const v = get(x, y + 1) * (1 - a) + a * get(x + 1, y + 1)
      const idx = (i + j * n) * 4
      data[idx] += Math.round(weight * (u * (1 - b) + v * b))
      data[idx + 1] = Math.floor(get(x, y) * 255)
      data[idx + 3] = 255
    }
  }
  const result = new DataTexture(data, n, n)
  result.wrapS = result.wrapT = RepeatWrapping
  result.minFilter = LinearMipmapLinearFilter
  result.magFilter = LinearFilter
  result.generateMipmaps = result.needsUpdate = true
  return result
}

// Angular order, radial frequency, petal modulation and turbulence. The four
// coefficients morph between an iris, a spiral, op art and a mandala without
// switching programs. The response wheel on the central screen is independent.
const motifs = [
  [0, 0, 0, 0], [0, 1, 0, 0], [5, 1.08, .27, .069], [0, 3.9, 1.25, 0],
  [0, .62, .49, .18], [8, .54, .12, .12], [0, 2.1, .17, .038],
  [16, .26, .5, .07], [4, .72, 1.4, .13], [8, 1.17, 2.2, 0],
  [12, 1.18, 3.4, .055], [8, 1.05, .62, 0], [8, .61, .67, .045],
]
const spokes=[9,9,6,6,9,12,12,9,6,12,15,9,9]
const gilt=[0,0,.52,0,.23,.45,.31,.55,.89,.61,.81,.93,1]

export function optics(show:Sequence) {
  const noise = turbulence()
  const reel=createPanorama()
  const story=uniform(0), exposure=uniform(0), dual=uniform(0)
  const c1 = uniform(new Color()), c2 = uniform(new Color()), c3 = uniform(new Color())
  const brightness = uniform(0), daylight = uniform(0), wheel = uniform(0), trim = uniform(0)
  const phase = uniform(0), impact = uniform(0), charge = uniform(0), detail = uniform(0)
  const reply=uniform(new Color()), throb=uniform(0), beat=uniform(0), tapeFlash=uniform(0)
  const mixLight=uniform(0),tint=uniform(0),travel=uniform(0)
  const bus=new DataTexture(show.texture,CHANNELS,3)
  bus.magFilter=bus.minFilter=NearestFilter
  bus.generateMipmaps=false
  const mode = uniform(new Vector4()), contrast = uniform(0), centerGain = uniform(0)
  const face=uniform(new Vector4()), counter=uniform(0)
  const plate=uniform(new Vector4()),white=uniform(new Color())
  const materials = {
    metal: new MeshBasicNodeMaterial(),
    hardware:new MeshBasicNodeMaterial({vertexColors:true}),
    grille:new MeshBasicNodeMaterial({vertexColors:true}),
    panels: new MeshBasicNodeMaterial({side: DoubleSide}),
    led: new MeshBasicNodeMaterial({side: DoubleSide}),
    tape: new MeshBasicNodeMaterial({fog: false}),
    diodes: new MeshBasicNodeMaterial({fog: false}),
  }
  const {metal, panels, tape, led, diodes} = materials
  const p = positionLocal.xy.sub(vec2(0, 16))
  const map = attribute('mapping', 'vec3')
  const local=attribute('panelUv','vec2')
  const index=map.z.add(.5).div(CHANNELS)
  // Fetch at vertices. Every triangle carries one flat hardware address.
  const output=varying(texture(bus,vec2(index,1/6)).level(float(0)))
  const flags=varying(texture(bus,vec2(index,.5)).level(float(0)))
  const handoff=varying(texture(bus,vec2(index,5/6)).level(float(0)))
  const feed=output.b.mul(255).round()
  const gate=output.r.mul(2).mul(flags.a.oneMinus())
  const address=attribute('address','float')
  const patch=address.add(.5).div(CHANNELS)
  const annulus=address.greaterThanEqual(RIM).and(address.lessThan(PETAL))
  const trimOutput=varying(texture(bus,vec2(patch,1/6)).level(float(0)))
  const trimFlag=varying(texture(bus,vec2(patch,.5)).level(float(0)))
  const norm = normalViewGeometry
  const rim = norm.dot(positionViewDirection).abs().oneMinus().clamp(0, 1).pow(2)
  const reflection = norm.y.add(norm.x.mul(.21)).abs().mul(.38).add(.095).add(rim.mul(.6))
  const base = vec3(.38, .47, .6).mul(daylight.mul(2.9).add(.18))
  const spill = mix(c1, c3, .21).mul(charge)
  const brushed = texture(noise, positionLocal.xy.mul(.05)).r.add(.48)
  metal.colorNode = base.add(spill).mul(reflection)
  // Paint, aluminium edges and lens glass use the linear vertex albedos in the GLB.
  const key=normalWorld.dot(vec3(-.41,.84,.36)).clamp()
  const fill=normalWorld.dot(vec3(.4,.3,-.82)).clamp()
  const studio=vec3(.41,.5,.7).mul(key.mul(1.15).add(.19))
    .add(vec3(.79,.52,.31).mul(fill).mul(.92)).mul(daylight.mul(2.6).add(.76))
    .add(spill.mul(norm.x.abs().add(.3))).add(vec3(.67,.83,1).mul(rim).mul(.83))
  materials.hardware.colorNode=studio
  const grilleCell=positionLocal.xy.mul(82)
  const dot=length(fract(grilleCell).sub(.5))
  const grilleDepth=smoothstep(.185,.381,dot).mul(.65).add(.35)
  const filter=length(fwidth(grilleCell)).smoothstep(.22,1)
  const weave=mix(grilleDepth,float(.78),filter)
  materials.grille.colorNode=studio.mul(positionLocal.z.greaterThan(.51).select(weave,float(1)))
  panels.colorNode = base.add(spill).mul(reflection).mul(map.x).mul(brushed)
  diodes.colorNode = vec3(3, 3, 3)

  const r = length(p).max(.0001)
  const theta = atan(p.y, p.x)
  const arc = theta.mul(mode.x)
  const strip = map.y.equal(2)
  const wing = map.y.equal(3)
  const drift = phase.mul(.024)
  const dust = texture(noise, p.mul(.081).add(vec2(drift, drift.mul(-.37)))).r
  const ray = arc.add(r.mul(mode.y)).sub(phase)
  const fold = sin(theta.mul(16).add(phase.mul(.34))).mul(mode.z)
  const bend = dust.sub(.5).mul(13).mul(mode.w)
  // The phase contours are large enough to read from the mix position.
  // Fire runs up each radial vane, a rose-cut stone has planar facets,
  // and the closing star opens on the sixteen real petal axes.
  const path=ray.add(fold).add(bend)
  const vane=theta.mul(16)
  const current=r.mul(.66).sub(phase.mul(1.44))
  const tongue=vane.add(sin(current).mul(1.12)).add(sin(current.mul(.61).sub(vane.mul(.5))).mul(.79))
    .add(bend).add(r.mul(.55).mul(smoothstep(12,48,r)))
  const pitch=fract(theta.mul(2.54647909).add(.5)).sub(.5).abs().mul(2)
  const distance=fract(r.mul(.126).sub(beat.mul(.16))).sub(.5).abs().mul(2)
  const jewel=pitch.add(distance).sub(1).abs().mul(4.36)
  const fan=vane.add(sin(current.mul(.55)).mul(.87)).sub(phase.mul(.22))
  const flarePath=mix(arc.add(current),fan.add(cos(vane).mul(.47)).add(current.mul(.61)),
    smoothstep(4.4,11,r))
  const weavePhase=mix(mix(mix(path,tongue,face.x),jewel,face.y),flarePath,face.z)
  const crest=cos(weavePhase).mul(.5).add(.5)
  const iris = r.mul(.47).sub(phase.mul(.38)).sub(throb.mul(.43))
  const spiral = theta.mul(face.w).add(r.mul(2.15)).add(sin(iris).mul(2.3)).sub(phase.mul(1.42))
  const curve = cos(spiral).abs()
  const sweep = cos(r.mul(3.8).add(sin(spiral.mul(.666667))).sub(phase.mul(1.2))).mul(.5).add(.5)
  const vortex = curve.pow(12).mul(.65).add(sweep.pow(4).mul(.45)).add(sweep.pow(40))
    .mul(smoothstep(.45, 4.65, r)).mul(centerGain)
  const halo=cos(r.mul(3.26).sub(phase.mul(1.4)).sub(throb)).abs().pow(28)
    .mul(smoothstep(1.6,6.9,r)).mul(centerGain.oneMinus())
  const foundation = mix(crest.mul(.43).add(.23), smoothstep(.36, .55, crest), contrast)
  const flare = smoothstep(.82, .992, crest).mul(.46).add(crest.pow(34).mul(1.68))
  const sheen = sin(norm.x.mul(12).add(norm.y.mul(7)).add(phase.mul(.65))).mul(.25).add(.75)
  const flakes = texture(noise, p.mul(.013).sub(vec2(drift.mul(.3), 0))).g
  const stars = flakes.pow(21).mul(2.4).mul(detail)
  const hue = sin(r.mul(.84).sub(phase.mul(.5)).add(arc)).mul(.44).add(.49)
  const dyed=mix(hue,hue.mul(.64).add(crest.mul(.36)).pow(1.7),mixLight)
  const main = mix(mix(c1,c2,dyed),reply,output.a)
  const bright=mix(main,c3,mixLight.mul(-.36).add(.68))
  // One continuous length of light crosses the curved wings and the centre.
  // Fine lines follow the same phase field as the broad bands, so a highlight
  // reveals the shape beneath it even at the strongest point of an attack.
  const etching=cos(weavePhase.mul(3).sub(.84)).mul(.5).add(.5).pow(19)
  const filament=etching.mul(smoothstep(.18,.86,crest)).mul(.79)
  // A fine counter-line draws from the same warm/cool response colour as
  // the floor heads. Keep its highlights separate from the primary gradient.
  const glint=cos(weavePhase.add(2.26)).mul(.5).add(.5).pow(44)
  const inlay=glint.mul(counter).mul(smoothstep(4,11,r)).mul(cos(current.mul(.38)).mul(.42).add(.58))
  const band=main.mul(crest.pow(2).mul(.94).add(.029))
    .add(mix(c2,main,.19).mul(smoothstep(.65,.94,crest)).mul(.61))
    .add(bright.mul(filament.add(crest.pow(31).mul(1.35)).add(stars)))
    .add(reply.mul(inlay).mul(2.5))
  const panorama=mix(main.mul(foundation).add(bright.mul(flare.add(stars))),band,
    mixLight.mul(contrast.oneMinus()))
  const center=mix(main,c3,vortex.mul(.32).min(.71)).mul(vortex.add(halo).mul(2.41).add(.052))

  // Three distinct local feeds. A luminous keel opens through each petal, a
  // chevron moves across the ribbon, and the meter draws discrete cells.
  const x=local.x, y=local.y, foldX=x.sub(.5).abs().mul(2), distY=y.sub(.5).abs().mul(2)
  const geode=fract(y.mul(3).sub(foldX.mul(.58)).sub(beat.mul(.24)).add(flags.g.mul(.17)))
  const ridge=geode.pow(14).add(foldX.mul(13).sin().abs().pow(16).mul(.22))
  const vein=smoothstep(.72,.98,foldX).add(smoothstep(.0,.095,foldX).oneMinus())
  const crystal=main.mul(geode.pow(2).add(.076)).add(bright.mul(ridge.add(vein.mul(.67)).mul(1.65)))
    .add(reply.mul(inlay).mul(vein.mul(.5).add(1)))
  const arrow=fract(x.mul(2).add(distY.mul(.53)).sub(beat.mul(.67)))
  const sweepX=p.x.abs().mul(.31).sub(beat.mul(1.5))
  const bow=distY.mul(1.85).add(sweepX).add(cos(sweepX.mul(.57)).mul(.61))
  const silk=cos(bow).mul(.5).add(.5)
  const ribbon=main.mul(silk.pow(2).add(.048)).add(bright.mul(silk.pow(22).mul(1.6)))
    .add(c2.mul(cos(bow.mul(4).sub(.72)).mul(.5).add(.5).pow(17).mul(silk).mul(.68)))
  const glyph=mix(main.mul(smoothstep(.35,.8,arrow)).add(bright.mul(smoothstep(.82,.96,arrow).mul(2.15))),
    ribbon,wing.select(mixLight,float(0)))
  const column=x.mul(9)
  const top=flags.b.mul(.76).add(sin(column.floor().mul(3.4).add(phase).add(flags.g.mul(8))).mul(.23)).add(.075)
  const line=top.sub(y)
  const lattice=smoothstep(.03,.125,fract(column)).mul(smoothstep(.01,.17,fract(y.mul(8))))
  const bars=mix(main,bright,y).mul(lattice).mul(smoothstep(-.03,.02,line).add(.03))
    .add(bright.mul(smoothstep(.015,.06,line.abs()).oneMinus()).mul(2.1))
  // Polar eclipse, perspective tunnel and serrated blinds. Local coordinates
  // meet on both halves of a petal and round the 24 sectors of the oculus.
  const locus=vec2(foldX,distY)
  const radius=length(locus)
  const wind=theta.mul(12).add(phase).add(bend.mul(.43))
  const orbit=radius.sub(throb.mul(.082)).sub(.562).add(sin(wind).mul(.034)).add(dust.sub(.5).mul(.16))
  const corona=orbit.abs().mul(-12).exp().add(orbit.abs().mul(-55).exp().mul(2.81))
  const prominences=sin(wind.mul(6).add(orbit.mul(14))).abs().pow(10)
    .mul(orbit.mul(-3.7).exp()).mul(smoothstep(-.009,.04,orbit))
  const eclipse=main.mul(corona).add(bright.mul(prominences.mul(.97).add(corona.pow(2).mul(.13))))
    .add(main.mul(smoothstep(.79,1,radius)).mul(.15))
  const depth=foldX.max(distY).mul(.43).add(radius.mul(.37)).max(.025)
  const tunnelZ=depth.log2().mul(2.25).sub(beat.mul(1.4)).add(throb.mul(.28))
  const ledge=fract(tunnelZ)
  const ribs=foldX.sub(distY).abs().div(depth).mul(-24).exp().mul(.45)
  const tunnel=main.mul(ledge.pow(3).add(ribs).mul(1.6)).add(bright.mul(ledge.pow(15).mul(2.3)))
    .mul(smoothstep(.02,.45,radius))
  const saw=fract(y.mul(8).add(foldX.mul(1.34)).sub(beat.mul(1.36)).add(flags.g))
  const blades=bright.mul(smoothstep(.66,.85,saw)).add(main.mul(saw.pow(2)))
    .mul(smoothstep(.21,.55,fract(x.mul(4).add(phase.mul(.21)))).mul(1.4).add(.22))
  const levels=map.x.mul(sheen).mul(wing.select(1.45,1.82))
  // Reuse every motif node between the two tiny selectors. Only address
  // weights and gains change. There is one LED draw and one image output.
  function film(input:typeof feed){
    const artB=input.equal(METER).select(bars,input.equal(SLITS).select(blades,input.equal(TUNNEL).select(tunnel,eclipse)))
    const localArt=input.equal(IRIS).select(center,input.equal(FACETS).select(crystal,input.equal(CHEVRON).select(glyph,artB)))
    return input.equal(PANORAMA).select(panorama,localArt.mul(levels))
  }
  const outgoing=handoff.r.mul(255).round()
  const program=mix(mix(film(feed),film(outgoing),handoff.g),panorama,handoff.a)
  const outline=bright.mul(wheel).mul(map.x)

  // Fade the physical LED cell mask before it becomes sub-pixel.
  const cell = p.mul(23)
  const mask = smoothstep(.15, .55, length(fract(cell).sub(.5))).mul(.47)
    .mul(smoothstep(.18, 1, length(fwidth(cell))).oneMinus()).oneMinus()
  const glass = base.add(spill).mul(reflection).mul(.106).mul(brushed)
  // The shutter temporarily replaces the local video bus. Facets use stage
  // coordinates across the curved wings. Slashes follow each physical panel.
  const fragment=fract(theta.mul(2.2281692).add(dust.mul(.87)).sub(r.mul(.077)).add(plate.w))
  const shard=fract(r.mul(.267).add(fragment.mul(1.12)).add(flakes.mul(.18)).sub(plate.w))
  const fracture=smoothstep(.28,.312,shard).mul(smoothstep(.054,.084,fragment))
  const slash=fract(y.mul(3.2).add(foldX.mul(.71)).sub(plate.w))
  const stripes=smoothstep(.32,.355,slash)
  const negative=smoothstep(.205,.32,program.dot(vec3(.21,.72,.07))).oneMinus()
  const ink=plate.xyz.dot(vec3(fracture,stripes,negative).oneMinus()).oneMinus()
  const border=wing.select(smoothstep(.0,.022,x).mul(smoothstep(.98,1,x).oneMinus()),float(1))
  const outlineOnly=strip.and(flags.g.greaterThan(.99))
  const energy=program.r.max(program.g).max(program.b)
  const stroke=outlineOnly.select(float(.65),smoothstep(.32,1.58,energy))
  const ribbonEdge=cos(r.mul(.84).add(fold.mul(.24)).sub(travel.mul(8.5))).mul(.5).add(.5).pow(6)
  const hot=stroke.mul(.79).add(.035).mul(ink.mul(.72).add(.28))
    .add(negative.mul(plate.z).mul(.53))
  const trace=handoff.b.mul(dual.oneMinus()).mul(ribbonEdge.mul(.62).add(stroke.mul(.32)))
  const shade=mix(mix(mix(c2,main,.37),c3,stroke.mul(.095)),reply,inlay)
  const front=mix(white,shade,tint)
  const accentLight=front.mul(flags.r.mul(hot)).add(shade.mul(trace).mul(.77))
  const burst=mix(white.mul(flags.r).mul(ink),accentLight,mixLight).mul(impact)
  // The composition uses continuous stage coordinates. Physical pixel masks,
  // facets, trims, blackout and master levels still act after the video mix.
  const uv=attribute('stageUv','vec2')
  const imageA=texture(reel.image,uv).rgb.pow(2.12)
  const imageB=texture(reel.secondary,uv).rgb.pow(2.12)
  const movie=mix(imageA,imageB,handoff.b.mul(dual)).mul(exposure)
  const original=outlineOnly.select(outline,program.mul(brightness))
  const wall=mix(original,movie,story).mul(gate).add(burst.mul(story.oneMinus()))
  led.colorNode = wall.mul(mask).mul(border).add(glass)
  // The scene target is opaque. Its unused alpha channel carries the local
  // bloom transmittance at cutouts. Surrounding haze still sees full radiance.
  const resist=mix(flags.r.mul(18).clamp().mul(ink.oneMinus()),
    stroke.oneMinus().mul(.71).mul(gate.mul(9).clamp()),mixLight)
  // A source-B handover must not leave the legacy pattern in the bloom mask.
  const cinemaResist=movie.dot(vec3(.21,.72,.07)).mul(gate).clamp().oneMinus().mul(.47)
  led.outputNode=vec4(surfaceOutput.rgb,mix(resist,cinemaResist,story).oneMinus())
  tape.colorNode = mix(mix(c2,c3,.43),reply,trimOutput.a)
    .mul(trimOutput.g.mul(2).mul(trim).mul(trimFlag.a.oneMinus()))
    .add(mix(white,mix(white,c2,tint).mul(.52),mixLight).mul(trimFlag.r).mul(annulus.select(impact,tapeFlash)))

  return {
    materials, noise,
    update(f: StageFrame) {
      const k = Math.round(f.pattern)
      reel.update(f,show.program)
      story.value=show.program.focus
      dual.value=Number(!!show.program.second)
      exposure.value=f.led*(f.steady?1.11:1.96+.19*show.program.weight)
      c1.value.set(f.primary)
      c2.value.set(f.secondary)
      c3.value.set(f.accent)
      white.value.set(f.strobeColor)
      mixLight.value=f.strikeStyle===0?1:0
      tint.value=f.strobeTint
      travel.value=show.trailPhase
      plate.value.set(Number(show.plate===Flash.crystal),Number(show.plate===Flash.lines),
        Number(show.plate===Flash.negative),show.strikePosition)
      mode.value.fromArray(motifs[k] ?? motifs[2])
      face.value.set(Number(k===8),Number(k===11),Number(k===12),spokes[k]??9)
      counter.value=(gilt[k]??0)*mixLight.value
      bus.needsUpdate=true
      reply.value.set(f.reply)
      phase.value = show.clock*1.21
      beat.value = show.clock
      throb.value = f.kick*.83+f.low*.62
      const pulse = f.steady ? 0 : f.kick * .26 + f.low * .16
      const power = f.led * (1.12 + f.mid * .38 + pulse)
      daylight.value = f.day
      charge.value = ((f.led*.38+f.beam*.2)*show.spill+f.flash*.79)*(1-story.value*.42)
      impact.value = f.strobePeak*f.led*(f.strikeStyle?1:.72)*(1-.85*story.value)
      tapeFlash.value=impact.value*f.trimLevel
      brightness.value = k < 2 ? 0 : power * (k === 3 ? 1.48 : 1.26)
      contrast.value = k === 3 ? 1 : 0
      centerGain.value = [0, 1, 3, 4, 7].includes(k) ? 0 : 1
      detail.value = [7, 10, 11, 12].includes(k) ? .34 + f.high * .36 : .035
      wheel.value = k === 0 ? f.led * 68 : power * 4.9
      trim.value = k === 0 ? .008 : power * (k === 1 ? 18 : 5.8) * (1-.61*story.value)
    },
  }
}
