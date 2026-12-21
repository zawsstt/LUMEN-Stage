import { Matrix4,Quaternion } from 'three/webgpu'
import { point, sides, type Rig } from './rig'
import { RIM,wingAddress } from './channels'

const rubber = 0x13131b
const paint = 0x30323a
const edge = 0x858993
const handle = 0x454a52
const steel = 0xb6c0cc

function lineArray(rig: Rig, x: number, height: number, z: number, count: number) {
  const {metal} = rig
  const p = point(x, height + 3.25, z - 1.9)
  metal.truss(point(x, 0, z - 1.9), p, 1.24, .092, handle)
  metal.truss(p, point(x, p.y, z + .7), .86, .086)
  metal.box(x, height + .66, z, 1.65, .15, 1.16, handle)
  for (const s of sides) {
    metal.box(x + s * .69, height + 1.92, z, .05, 2.64, .05, steel)
    metal.bar(point(x + s * .69, height + .7, z), point(x + s * .69, height + 2.63, z - 1.62), .047)
  }
  // Increase the splay toward the pit to cover both rail and distant seats.
  let y = height + .17, d = z
  const tilt = new Quaternion(), along = point(1, 0, 0)
  for (let i = 0; i < count; i++) {
    const a = .63 * (i / count) ** 3
    tilt.setFromAxisAngle(along, a)
    rig.cabinets.push(new Matrix4().makeRotationFromQuaternion(tilt).setPosition(x,y,d))
    y -= .816 * Math.cos(a)
    d -= .816 * Math.sin(a)
  }
}

function flightCase(rig: Rig, x: number, y: number, z: number) {
  const {metal} = rig
  metal.box(x, y + .49, z, 1.34, .82, .83, paint)
  for (const sign of sides) {
    metal.box(x + sign * .64, y + .49, z, .062, .825, .85, edge)
    metal.box(x, y + .49 + sign * .39, z, 1.36, .056, .87, edge)
    metal.box(x + sign * .31, y + .49, z - .43, .23, .16, .04, handle)
    metal.box(x + sign * .31, y + .49, z - .47, .15, .044, .03, steel)
    metal.box(x + sign * .49, y + .05, z, .11, .16, .59, rubber)
    metal.box(x + sign * .43, y + .75, z - .44, .09, .18, .06, steel)
  }
  metal.box(x, y + .73, z, 1.36, .043, .864, edge)
  metal.box(x, y + .28, z - .43, .32, .096, .04, 0xd8c083)
}

function backstage(rig: Rig) {
  const {metal, diodes} = rig
  for (const sign of sides) {
    const x = sign * 13
    for (const y of [2.2, 9.5, 17.2]) {
      const cx = y === 9.5 ? x * 1.18 : x
      const width = y === 9.5 ? 7 : 12
      metal.box(cx, y - .16, -20.7, width, .32, 4.8, paint)
      for (const h of [y + 1.1, y + .55]) metal.box(cx, h, -23, width, .051, .06, edge)
      for (let i = 0; i <= width; i += 1.5) {
        metal.box(cx - width / 2 + i, y + .54, -23, .062, 1.11, .062, edge)
        metal.box(cx - width / 2 + i, y - .4, -20.7, .17, .16, 4.8, edge)
      }
      diodes.box(cx, y - .36, -22.94, 1.9, .064, .072, 0xbbeaff)
    }
    for (const col of [6.7, 18.7]) {
      metal.truss(point(sign * col, 0, -23.2), point(sign * col, 24.3, -23.2), 1.25, .095)
      metal.truss(point(sign * col, 23.7, -23.2), point(sign * col, 23.7, -13.6), 1.2, .088)
      metal.bar(point(sign * col, 11, -23.2), point(sign * col, 17, -14), .16, edge)
    }
    for (const y of [2.2, 9.5, 17.2]) {
      metal.bar(point(6.7 * sign, y, -23.2), point(18.7 * sign, y + 7, -23.2), .18, handle)
      metal.bar(point(18.7 * sign, y, -23.2), point(6.7 * sign, y + 7, -23.2), .18, handle)
    }
    for (let j = 0; j < 13; j++) metal.box(sign * 3.9, .166 + j * .168, -25 + j * .24, 2, .12, .26, edge)
    for (const s of sides) {
      const xx = sign * 3.9 + s * .97
      for (const h of [.17, 1.18]) metal.bar(point(xx, h, -25), point(xx, h + 2.02, -22.12), .06, steel)
      for (const j of [0, 6, 12]) metal.box(xx, .66 + j * .168, -25 + j * .24, .058, 1.16, .058)
    }
    for (let j = 0; j < 14; j++) {
      const z = -24.4 + (j % 3) * .27
      const cx = sign * (6.1 + j * 1.6)
      flightCase(rig, cx, 0, z)
      if (j % 3 === 0) flightCase(rig, cx, .93, z)
    }
    for (let j = 0; j < 5; j++) flightCase(rig, sign * (6.2 + j * 1.8), 2.2, -20)
  }
  for (const z of [-23.2, -17.8]) metal.truss(point(-19, 23.7, z), point(19, 23.7, z), 1.25, .088)
  metal.box(0, 17.07, -20.7, 14, .26, 4.75, paint)
  metal.box(0, 18.21, -23, 14, .053, .062, edge)
  for (let i = -6; i <= 6; i++) metal.box(i, 17.73, -23, .065, 1.04, .065, edge)
}

function stageFront(rig: Rig) {
  const {metal, tape, blinders} = rig
  metal.box(0, 1.09, -10.98, 120, 2.18, 21.96, 0x20222b)
  metal.box(0, 2.17, -10.98, 120, .06, 21.96, paint)
  for (let i = 0; i < 80; i++) {
    const x = (i - 39.5) * 1.49
    for (const y of [.58, 1.55]) {
      metal.box(x, y, .07, 1.45, .93, .18, rubber)
      metal.box(x, y, .18, 1.36, .84, .05, 0x22232a)
      for (const s of sides) metal.box(x + s * .665, y, .22, .026, .76, .018, handle)
    }
    if (i % 2 === 0) {
      const p = point(x + .75, 2.64, -.32)
      blinders.push(p)
      metal.box(p.x, 2.33, -.46, .77, .28, .58, rubber)
    }
    if (i % 5 === 0) {
      tape.channel=wingAddress(Math.sign(x),0,Math.min(11,Math.floor(Math.abs(x)/5)))
      metal.box(x, 2.45, -1.15, .74, .53, .96, rubber)
      tape.box(x, 2.25, -.67, .46, .048, .05)
    }
  }

  for (const side of sides) {
    lineArray(rig, side * 15.3, 20.26, -3.45, 14)
    lineArray(rig, side * 46.27, 17.38, -6.7, 12)
    metal.truss(point(side * 6.28, 2.2, -1.48), point(side * 6.28, 6.17, -1.48), .37, .052)
    metal.box(side * 4.29, 3.6, -1.28, 3.44, .11, .52, handle)
  }
  // Arch over the DJ riser and a series of ribs joining its two chords.
  const arch = (i: number, z: number) => {
    const angle = (i - 16) * .052
    return point(Math.sin(angle) * 8.8, Math.cos(angle) * 5 + 2.67, z)
  }
  for (let i = 0; i < 32; i++) {
    tape.channel=RIM+(Math.floor(i*.75)+12)%24
    for (const z of [-1.42, -3.1]) {
      metal.bar(arch(i, z), arch(i + 1, z), .118)
      metal.bar(arch(i, z).add(point(0, .35, 0)), arch(i + 1, z).add(point(0, .35, 0)), .1)
      metal.bar(arch(i, z).add(point(0, i % 2 ? .35 : 0, 0)), arch(i + 1, z).add(point(0, i % 2 ? 0 : .35, 0)), .052, steel)
    }
    metal.bar(arch(i, -1.42), arch(i, -3.1), .076)
    if (i % 2 === 0) tape.bar(arch(i, -1.43).add(point(0, -.06, 0)), arch(i, -3.1).add(point(0, -.06, 0)), .056)
    if (i % 4 === 0) {
      const p = arch(i, -1.67)
      metal.box(p.x, p.y - .25, p.z, .31, .44, .31, rubber)
    }
  }
}

export function deck(rig: Rig) {
  backstage(rig)
  stageFront(rig)
}
