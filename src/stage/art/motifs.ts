import { fraction, glow, pin, tau, tint, type Brush, type Palette } from './ink.ts'
import { ramp, type Inks } from './motifsInk.ts'
import { shutter, scales, sails, mercury } from './motifsRelief.ts'
import { lenses, ridges, poles, spectrum } from './motifsLight.ts'
import { city, tunnel, speedway, crystals } from './motifsSpace.ts'

export const motifNames=[
  '赤金光阑','铜铸鳞甲','折面风帆','流银潮汐','琉璃回廊','音浪山脊',
  '悬城投影','极夜隧道','磁极列阵','分光晶栅','竞速天际','星棱矩阵'
] as const

// Each study has a pair of material colours. The score still controls the
// reflected light and the shadow tint, even across a change of material.
type Study=[paint:(inks:Inks)=>void,body:string,accent:string]
const studies:Study[]=[
  [shutter,'#ff6516','#52c4fa'],[scales,'#f4a341','#43d4c4'],
  [sails,'#02c6bf','#ff684e'],[mercury,'#4d8aff','#fd5891'],
  [lenses,'#3193fe','#fa9979'],[ridges,'#3ddfc3','#ff4e7a'],
  [city,'#f9632a','#64dcfc'],[tunnel,'#834aff','#4cfff3'],
  [poles,'#ff345b','#24aeff'],[spectrum,'#4497ff','#ff7146'],
  [speedway,'#dc1e65','#ffb037'],[crystals,'#04c9a4','#e452db']
]

/** All geometry is in the unfolded 128 x 48 LED wall. The caller owns
 * timing and routing. Repainting the same beat never advances a simulation. */
export function motif(c:Brush,p:Palette,t:number,pulse:number,variant:number):void{
  const [paint,body,accent]=studies[variant]??studies[0]
  const main=tint(p.main,body,.78),warm=tint(p.warm,accent,.79)
  const night=tint(p.deep,'#010412',.94),dim=tint(night,main,.24)
  const ice=tint(tint(p.light,'#ffffff',.79),main,.31),glint=tint(warm,'#fffde9',.77)
  const a=tau*fraction(t),k=pin(pulse)
  c.save()
  c.beginPath()
  c.rect(-64,-28,128,48)
  c.clip()
  c.lineCap=c.lineJoin='round'
  c.fillStyle=ramp(c,0,-28,0,20,night,tint(night,dim,.52),night)
  c.fillRect(-64,-28,128,48)
  glow(c,0,-2,59,main,.19,.53)
  paint({c,a,k,night,dim,main,ice,warm,glint})
  c.restore()
}
