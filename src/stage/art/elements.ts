import { type Brush, type Palette } from './ink.ts'
import { plates } from './plates.ts'
import { ice, squall } from './elementsWeather.ts'
import { forge, relay } from './elementsMatter.ts'

const paint=[ice,squall,forge,relay]
const night=['#021627','#0a1023','#230906','#050b1c']

export function elements(c:Brush,p:Palette,t:number,pulse:number,variant:number):void{
  c.save()
  const image=variant<2?plates.tempest:plates.zenith
  c.fillStyle=night[variant]
  c.fillRect(-64,-28,128,48)
  if(image?.naturalWidth){
    // Both weather plates share the same shoreline. Lower the deep-space
    // plate to keep the spiral arm and the lunar limb in the wing displays.
    const half=image.naturalHeight/2
    const w=variant===2?148:128,h=w*(half-2)/image.naturalWidth
    const y=variant===3?-17.4:-28
    c.globalAlpha=[.93,.86,.83,.95][variant]
    c.drawImage(image,0,(variant%2)*half+1,image.naturalWidth,half-2,-w/2,y,w,h)
    c.globalAlpha=1
    if(variant!==2){
      const edge=variant===3?y:y+h
      const fade=c.createLinearGradient(0,edge,0,edge+(variant===3?6:-5))
      fade.addColorStop(0,night[variant]);fade.addColorStop(1,night[variant]+'00')
      c.fillStyle=fade
      c.fillRect(-64,edge+(variant===3?-.1:-5),128,6.2)
    }
  }
  paint[variant](c,p,t,pulse)
  c.restore()
}
