import { sky, pin, type Brush, type Palette } from './ink.ts'
import { plates } from './plates.ts'
import { nightRide, train } from './voyagesTransit.ts'
import { gate } from './voyagesGate.ts'
import { harbor } from './voyagesHarbor.ts'

const scenes=[nightRide,gate,harbor,train]

// Hold the camera still on the painted horizon. Crop both sides equally
// and keep a small gutter between the two halves of each source sheet.
export function voyages(c:Brush,p:Palette,t:number,pulse:number,variant:number):void{
  const paint=scenes[variant]??scenes[0]
  const plate=variant<2?plates.meridian:plates.passage
  c.save()
  c.beginPath()
  c.rect(-64,-28,128,48)
  c.clip()
  c.lineCap=c.lineJoin='round'
  if(plate){
    // In the harbour, seat the waterline just above the keel in the
    // circular screen. Keep the same scale on both axes.
    const trim=variant===2?22:0
    const half=plate.naturalHeight/2,h=half-4-trim,w=h*128/48
    c.drawImage(plate,(plate.naturalWidth-w)/2,(variant%2)*half+2+trim,w,h,-64,-28,128,48)
  }else sky(c,p,t)
  paint(c,p,pin(t),pin(pulse))
  c.restore()
}
