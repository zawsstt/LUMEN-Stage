import { CanvasTexture, LinearFilter } from 'three/webgpu'
import type { StageFrame } from '../index.ts'
import type { Program } from '../program.ts'
import { strings } from './strings.ts'
import { sky, smooth, tint, type Brush, type Palette } from './ink.ts'
import { dragon } from './dragon.ts'
import { loadPlates, generation } from './plates.ts'
import { backdrop, lance, moon, orbit, peaks, cranes } from './scenes.ts'

const paint=[null,dragon,lance,moon,orbit,peaks,cranes,strings]
// A small amount of the house palette remains in each grade. Light and
// screen thus keep a shared hue when moving between cold and warm scenes.
const grades=[
  ['#001428','#00c9e8'],['#023139','#03e3b3'],['#2c1147','#ff476c'],
  ['#061955','#2591ec'],['#240c57','#9b61eb'],['#621836','#e95c34'],['#1e2340','#84baf0'],['#2a0f39','#ed5a80']
]
export function drawArt(c:Brush,p:Palette,show:Program){
  const scale=c.canvas.width/128
  c.save()
  c.setTransform(scale,0,0,scale,c.canvas.width*.5,28*scale)
  c.lineJoin=c.lineCap='round'
  if(show.direction<0)c.scale(-1,1)
  const grade=grades[show.id]
  p={...p,deep:tint(p.deep,grade[0],.8),main:tint(p.main,grade[1],.74)}
  const opacity=show.loop?smooth(Math.min(show.phase,1-show.phase)*15):1
  if(!backdrop(c,show.id))sky(c,p,show.phase*opacity)
  paint[show.id]?.(c,p,show.phase,show.weight,show)
  if(opacity<1){
    c.globalAlpha=1-opacity
    c.fillStyle=tint(p.deep,'#040819',.57)
    c.fillRect(-64,-28,128,48)
  }
  c.restore()
}

export function panorama(){
  void loadPlates()
  const canvas=document.createElement('canvas')
  // The display is 128 stage units wide. One texture upload serves all 166
  // surfaces. At rest and during the house program there is no canvas work.
  let density=innerWidth<=680?6:12
  canvas.width=128*density
  canvas.height=48*density
  const ctx=canvas.getContext('2d',{alpha:false})!
  const image=new CanvasTexture(canvas)
  image.generateMipmaps=false
  image.magFilter=image.minFilter=LinearFilter
  let last=''
  return {image,update(f:StageFrame,show:Program){
    if(!show.mix)return
    const size=f.quality==='Low'||innerWidth<=680?6:f.quality==='Medium'?9:12
    if(density!==size){
      density=size
      canvas.width=128*size
      canvas.height=48*size
      image.dispose()
      last=''
    }
    const next=[generation,show.id,show.phase,show.weight,show.direction,show.loop,show.cursor,f.primary,f.secondary,f.accent,f.reply].join('|')
    if(next===last)return
    last=next
    drawArt(ctx,{deep:f.primary,main:f.secondary,light:f.accent,warm:f.reply},show)
    image.needsUpdate=true
  }}
}
