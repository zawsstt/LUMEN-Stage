import { Float32BufferAttribute, Matrix4, type BufferGeometry, type Vector3 } from 'three/webgpu'
import { TAU, point, polar, sides, type Rig } from './rig'
import { panels as addresses, RIM,petalAddress,wingAddress } from './channels'

const span=[26,25.4,26,27.5,28.7,23.83,16.8,13.8]
const short=[0,18.42,0,18.9,0,18.2,0,12.7]

// Local playback coordinates follow each bent ribbon or the axis of its
// petal. The shared panoramic feed uses stage coordinates instead.
export function mapScreens(geo:BufferGeometry){
  const pos=geo.getAttribute('position'),mapping=geo.getAttribute('mapping')
  const uv=new Float32Array(pos.count*2)
  const stageUv=new Float32Array(pos.count*2)
  for(let i=0;i<pos.count;i++){
    const {wing,petal,slot,row,inner,side}=addresses[mapping.getZ(i)]
    const x=pos.getX(i), y=pos.getY(i)
    let u=0,v=0,canvasX=x,canvasY=y-16
    if(wing){
      const t=(Math.abs(x)-15)/(45-row*2.4)
      u=t*12-slot
      v=(y-wingPoint(t,side,row,0).y)/2.16+.5
      // Unfold all three curved ribbons onto adjacent slices of the same
      // picture. The metal gaps contain no missing part of the subject.
      canvasX=side*(15+45*t)
      canvasY=(row-1+v-.5)*4.55
    }else if(petal){
      const a=slot*TAU/16, along=x*Math.sin(a)+(y-16)*Math.cos(a)
      const across=x*Math.cos(a)-(y-16)*Math.sin(a)
      const from=inner?8.85:9.35,to=(inner?short:span)[Math.abs(slot)]
      u=.5+across/(along*.32)
      v=(along-from)/(to-from)
    }else{
      u=.5+x/14
      v=.5+(y-16)/14
    }
    uv[i*2]=u;uv[i*2+1]=v
    stageUv[i*2]=(canvasX+64)/128
    stageUv[i*2+1]=(canvasY+20)/48
  }
  geo.setAttribute('stageUv',new Float32BufferAttribute(stageUv,2))
  geo.setAttribute('panelUv',new Float32BufferAttribute(uv,2))
}

// Mirror a single profile across the radial spine. Each exposed facet is a
// separate LED plane, with a powder-coated return and a strip inset in the rim.
const profile = [
  [0, .13], [.18, .155], [.4, .179], [.57, .181], [.67, .155],
  [.78, .108], [1, 0],
]

function petal(rig: Rig, angle: number, length: number, front: boolean, slot: number) {
  const { metal, panels, led, tape } = rig
  const sin = Math.sin(angle), cos = Math.cos(angle)
  const base = front ? 8.85 : 9.35
  const depth = front ? -7.45 : -10.4
  const thrust = front ? 1.05 : 1.85
  const scale = front ? 1.07 : 1
  const ridge = (t: number, side: number, z: number) => {
    const r = base + t * (length - base)
    const x = side * r * scale
    return point(sin * r + cos * x, 16 + cos * r - sin * x, depth - t * thrust + z)
  }
  const joint = ridge(.45, 0, 1.3)
  const peak = ridge(.83, 0, .47)
  const root = ridge(.036, 0, .14)
  for (const side of sides) {
    const address=petalAddress(slot,front,side)
    tape.channel=address
    const outside: Vector3[] = [], inside: Vector3[] = []
    for (const [t, w] of profile) {
      const skew = -.55 * Math.sin(t * Math.PI)
      outside.push(ridge(t, w * side, skew))
      inside.push(ridge(t * .884 + .036, .824 * w * side, skew + .08))
    }
    for (let i = 0; i < outside.length - 1; i++) {
      const a = outside[i], b = outside[i + 1], c = inside[i + 1], d = inside[i]
      const backA = a.clone(), backB = b.clone()
      backA.z -= .84
      backB.z -= .84
      panels.quad(a, b, c, d, .33 + .12 * (i % 2))
      panels.quad(a, backA, backB, b, .16)
      const spineA=ridge(profile[i][0],0,-1.19)
      const spineB=ridge(profile[i+1][0],0,-1.19)
      panels.quad(backA,backB,spineB,spineA,.122+.04*(i%2))
      metal.bar(backA,spineA,.081,0x51555b)
      if(side===1)metal.bar(spineA,spineB,.108)
      if(i%2===1)metal.bar(backA,spineB,.064)
      if(i===0)panels.quad(backA,spineA,root,a,.17)
      if(i===5)panels.triangle(backB,b,spineB,.17)
      metal.bar(backA, backB, .12)
      metal.bar(a, d, .038, 0xa7a5ba)
      metal.bar(a, b, .15, 0x424755)
      metal.bar(d, c, .096, 0xa7b9c5)
      // Edge lighting is above, not coplanar with the cladding.
      const offset = point(0, 0, .095)
      tape.bar(a.clone().add(offset), b.clone().add(offset), front ? .064 : .085)
      const tint = .58 + .34 * (i % 2) + .16 * side
      const plane = i < 4 ? joint : peak
      led.triangle(d, c, plane, tint, 0, address)
      if (i === 3) {
        led.triangle(peak, joint, c, .79 - side * .25, 0, address)
        metal.bar(c, peak, .07, 0x424955)
      }
      if (i === 1 || i === 3) metal.bar(c, joint, .075, 0x14181e)
    }
    led.triangle(inside[0], root, joint, .54, 0, address)
    metal.bar(inside[0], joint, .055)
    // A steel hanger on the back carries the outer LED frame.
    if (!front) metal.bar(outside[3], ridge(.42, 0, -2.1), .16)
  }
  metal.bar(joint, peak, .13, 0x222636)
  metal.bar(root, joint, .1, 0x323544)
  metal.bar(peak, ridge(.92, 0, .08), .125, 0x323544)
}

function oculus(rig: Rig) {
  const { metal, tape, panels, led, spots } = rig
  const n = 144
  const center = polar(0, 0, -6.5)
  for(let ix=-7;ix<7;ix++)for(let iy=-7;iy<7;iy++){
    if(Math.hypot(ix+.5,iy+.5)>7.16)continue
    rig.tiles.push(new Matrix4().makeTranslation(ix+.5,16.5+iy,-7.3))
  }
  for(let k=-6;k<=6;k+=2){
    const h=Math.sqrt(7.6**2-k*k)
    metal.bar(point(k,16-h,-7.68),point(k,16+h,-7.68),.142)
    metal.bar(point(h,16+k,-7.83),point(-h,16+k,-7.83),.128)
  }
  for (let i = 0; i < n; i++) {
    const sector=Math.floor(i/6)
    tape.channel=RIM+sector
    const a = i * TAU / n, b = (i + 1) * TAU / n
    const ring = (r: number, z: number, width: number, color: number) =>
      metal.bar(polar(a, r, z), polar(b, r, z), width, color)
    const strip = (r: number, z: number, width: number, gain: number) =>
      led.quad(polar(a, r, z), polar(b, r, z), polar(b, r + width, z), polar(a, r + width, z), gain, 2,RIM+sector)
    led.triangle(center, polar(a, 7, -6.5), polar(b, 7, -6.5), 1, 1, sector)
    panels.triangle(point(0,16,-7.19),polar(a,7.6,-7.19),polar(b,7.6,-7.19),.088)
    panels.quad(polar(a,7.6,-7.19),polar(b,7.6,-7.19),polar(b,7.6,-9.6),polar(a,7.6,-9.6),.14)
    panels.quad(polar(a,7.6,-9.6),polar(b,7.6,-9.6),polar(b,9.2,-9.6),polar(a,9.2,-9.6),.2)
    if(i%4===0)metal.bar(polar(a,7.6,-9.61),polar(a,9.21,-9.61),.106)
    panels.quad(polar(a, 7, -6.5), polar(b, 7, -6.5), polar(b, 7.06, -5.74), polar(a, 7.06, -5.74), .36)
    panels.quad(polar(a, 7.06, -5.74), polar(b, 7.06, -5.74), polar(b, 9.2, -5.72), polar(a, 9.2, -5.72), .29)
    panels.quad(polar(a, 9.2, -5.72), polar(b, 9.2, -5.72), polar(b, 9.2, -9.6), polar(a, 9.2, -9.6), .18)
    strip(6.88, -5.695, .17, 1)
    strip(7.24, -5.68, .048, .21)
    ring(7.4, -5.56, .077, 0x9699a8)
    ring(8.1, -5.56, .093, 0xafaec2)
    ring(8.98, -5.64, .105, 0x9195ac)
    if (i % 2 === 0) ring(8.71, -5.52, .13, 0x10151c)
    metal.bar(polar(a, i % 2 ? 7.43 : 8.07, -5.56), polar(b, i % 2 ? 8.07 : 7.43, -5.56), .048, 0xabb7c4)
    tape.bar(polar(a, 9.12, -5.68), polar(b, 9.12, -5.68), .063)
    if (i % 6 === 0) {
      const p = polar(a, 8.51, -5.08)
      metal.bar(point(p.x,p.y-.325,-5.61),point(p.x,p.y-.325,-5.08),.12)
      spots.push(p)
    }
  }
}

// Three courses share the same spline, with the upper two tapering at the
// shoulder. Their ends project towards the audience along the sides of the pit.
function wingPoint(t: number, side: number, row: number, v: number, dz = 0) {
  const x = 15 + t * (45 - row * 2.4)
  const phase = (t * 1.55 - .28 + row * .042) * Math.PI
  const y = 7.56 + row * 5.13 - Math.cos(phase) * 3.49 - 5.25 * t ** 5 + row * 1.03 * t ** 3
  const z = -14.8 + Math.sin(t * 2 - .48) * 6.4 - row * 1.04
  return point(side * x, y + v, z + dz)
}

function wings(rig: Rig) {
  const { metal, panels, led, tape, spots, wash, lasers, beams } = rig
  for (const side of sides) {
    for (let r = 0; r < 3; r++) {
      const p = (t: number, v: number, z?: number) => wingPoint(t, side, r, v, z)
      for (let j = 0; j < 48; j++) {
        const a = j / 48, b = (j + 1) / 48
        tape.channel=wingAddress(side,r,Math.floor(j/4))
        led.quad(p(a, -1.08), p(a, 1.08), p(b, 1.08), p(b, -1.08), .8, 3, tape.channel)
        panels.quad(p(a,-1.68,-.28),p(a,1.68,-.28),p(b,1.68,-.28),p(b,-1.68,-.28),.107)
        const along=p(b,0).sub(p(a,0)).multiplyScalar(side)
        for(const h of [-.54,.54]){
          rig.tiles.push(new Matrix4().makeBasis(along,point(0,1.08,0),point(0,0,1))
            .setPosition(p((a+b)/2,h,-.36)))
        }
        metal.bar(p(a,-1.08,.018),p(a,1.08,.018),j%4===0?.035:.012,0x171b22)
        for (const s of sides) {
          panels.quad(p(a, s * 1.08), p(a, s * 1.68, .13), p(b, s * 1.68, .13), p(b, s * 1.08), .42)
          panels.quad(p(a, s * 1.68, .13), p(a, s * 1.68, -1.6), p(b, s * 1.68, -1.6), p(b, s * 1.68, .13), .22)
          metal.bar(p(a, s * 1.08), p(b, s * 1.08), .068, 0x8c8e99)
          metal.bar(p(a, s * 1.68, -1.6), p(b, s * 1.68, -1.6), .105)
          if (j % 3 === 0) metal.bar(p(a, s * 1.08), p(a, s * 1.68, .13), .04, 0x0d0f18)
          if (r === 2 || r === 0) tape.bar(p(a, s * 1.64, .17), p(b, s * 1.64, .17), .065)
        }
        if (j % 2 === 0) {
          metal.bar(p(a, -1.7, -1.6), p(a + 2 / 48, 1.7, -1.6), .08)
          metal.bar(p(a, -1.7, -1.6), p(a, 1.7, -1.6), .074)
        }
      }
      panels.quad(p(1, -1.68, -1.6), p(1, 1.68, -1.6), p(1, 1.68, .13), p(1, -1.68, .13), .36)
      panels.quad(p(0, -1.68, -1.6), p(0, 1.68, -1.6), p(0, 1.68, .13), p(0, -1.68, .13), .29)
      for (let j = 0; j < 12; j++) {
        const t = (j+.5)/12
        spots.push(p(t, -2.05, .24))
        metal.bar(p(t,-1.68,-.18),p(t,-1.68,.27),.09)
        if (r > 0) wash.push(p(t, 1.94, .19))
        if (r === 2) {
          beams.push(p(t, 2.15, -.84))
          if (j % 3 === 1) lasers.push(p(t, -.25, .6))
        }
      }
    }
    for (const x of [23, 35, 49]) {
      const t = (x - 15) / 40.2
      const peak = wingPoint(t, side, 2, 1.45, -2.5)
      metal.truss(point(peak.x, .2, peak.z), peak, 1.4)
      for (let row = 0; row < 3; row++) {
        const p = wingPoint((x - 15) / (45 - row * 2.4), side, row, 0, -1.5)
        metal.bar(p, point(p.x, p.y, peak.z), .2)
      }
    }
  }
}

export function buildCrown(rig: Rig) {
  const { metal, beams, lasers, wash } = rig
  for (let i = -7; i <= 7; i++) {
    const k = Math.abs(i)
    const angle = i * TAU / 16
    const length = span[k]
    petal(rig, angle, length, false, i)
    if (k % 2) petal(rig, angle, short[k], true, i)
    metal.bar(polar(angle, 9, -10.2), polar(angle, length - 1, -13.2), .3)
  }
  for (let i = -12; i < 12; i++) {
    const a = (i + .5) * TAU / 68
    const p = polar(a, 25.5, -13.17).add(point(0,.315,0))
    metal.bar(p.clone().add(point(0,-.48,0)),polar(a,25.3,-13.25),.13)
    beams.push(p)
    metal.bar(polar(a - TAU / 136, 25.3, -13.25), polar(a + TAU / 136, 25.3, -13.25), .22)
    if ((i + 12) % 3 === 1) {
      const source = polar(a, 24.35, -6.85)
      const back=polar(a,25.3,-13.25)
      metal.bar(source, back, .14)
      metal.bar(source, polar(a-.049,25.3,-13.25), .076)
      metal.bar(source, polar(a+.049,25.3,-13.25), .076)
      metal.bar(source,polar(a-.032,22.1,-11.7),.038,0x272c3a)
      lasers.push(source)
    }
  }
  for (let i = 0; i < 16; i++) wash.push(polar(i * TAU / 16, 9.35, -5.7))
  oculus(rig)
  wings(rig)
}
