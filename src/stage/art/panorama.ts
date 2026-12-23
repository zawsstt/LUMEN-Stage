import { CanvasTexture, LinearFilter } from 'three/webgpu'
import type { StageFrame } from '../index.ts'
import type { Picture,Program } from '../program.ts'
import { Scene,isMotif } from '../../engine/repertoire.ts'
import { strings } from './strings.ts'
import { sky,tint,type Brush,type Palette } from './ink.ts'
import { dragon } from './dragon.ts'
import { loadPlates, generation } from './plates.ts'
import { backdrop, lance, moon, orbit, peaks, cranes } from './scenes.ts'
import { kinetic } from './kinetic.ts'
import { elements } from './elements.ts'
import { voyages } from './voyages.ts'
import { phoenix } from './phoenix.ts'
import { motif } from './motifs.ts'

const paint=[null,dragon,lance,moon,orbit,peaks,cranes,strings]
const grades=[
  ['#001428','#00c9e8'],['#023139','#03e3b3'],['#2c1147','#ff476c'],
  ['#061955','#2591ec'],['#240c57','#9b61eb'],['#621836','#e95c34'],['#1e2340','#84baf0'],['#2a0f39','#ed5a80']
]
export function drawArt(c:Brush,p:Palette,show:Picture){
  const scale=c.canvas.width/128,{id,phase:t,weight:k}=show
  c.save()
  c.setTransform(scale,0,0,scale,c.canvas.width*.5,28*scale)
  c.lineJoin=c.lineCap='round'
  if(show.direction<0)c.scale(-1,1)
  if(isMotif(id))motif(c,p,t,k,id-Scene.shutter)
  else if(id===Scene.phoenix)phoenix(c,p,t,k)
  else if(id>=Scene.city)voyages(c,p,t,k,id-Scene.city)
  else if(id>=Scene.aurora)elements(c,p,t,k,id-Scene.aurora)
  else if(id>=Scene.armillary)kinetic(c,p,t,k,id-Scene.armillary)
  else if(id>0&&id<Scene.classic){
    const grade=grades[id]
    p={...p,deep:tint(p.deep,grade[0],.8),main:tint(p.main,grade[1],.74)}
    if(!backdrop(c,id))sky(c,p,t)
    paint[id]?.(c,p,t,k,show)
  }else sky(c,p,t)
  c.restore()
}

function source(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1
  const ctx=canvas.getContext('2d',{alpha:false})!
  const image=new CanvasTexture(canvas)
  image.generateMipmaps=false
  image.magFilter=image.minFilter=LinearFilter
  let last='',density=0
  let hits:Picture['attacks']
  return {image,update(f:StageFrame,show:Picture,size:number){
    if(density!==size){
      density=size
      canvas.width=128*size
      canvas.height=48*size
      image.dispose()
      last=''
    }
    const next=[generation,show.id,show.phase,show.weight,show.direction,show.cursor,show.period,
      f.primary,f.secondary,f.accent,f.reply].join('|')
    if(next===last&&hits===show.attacks)return
    last=next
    hits=show.attacks
    drawArt(ctx,{deep:f.primary,main:f.secondary,light:f.accent,warm:f.reply},show)
    image.needsUpdate=true
  }}
}

// At most two images for all 166 addresses. The second decoder only works
// during a dissolve or an actual split. Its material is mixed at the hardware
// address so the seams follow real panel edges, even from a side balcony.
export function panorama(){
  void loadPlates()
  const a=source(),b=source()
  return {image:a.image,secondary:b.image,update(f:StageFrame,show:Program){
    if(!show.mix)return
    const size=f.quality==='Low'||innerWidth<=680?6:f.quality==='Medium'?9:12
    a.update(f,show,size)
    if(show.second)b.update(f,show.second,size)
  }}
}
