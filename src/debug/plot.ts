import { panels, CHANNELS, RIM, towers, OFF } from '../stage/channels.ts'
import type { Sequence } from '../stage/sequence.ts'

const tau=2*Math.PI
const cx=220,cy=108,w=440,h=214
function wing(side:number,lane:number,row:number){
  const phase=(lane/12*1.55-.28+row*.04)*Math.PI
  return [cx+side*(94+lane*9.7),134-row*23-13*Math.cos(phase)]
}
function polar(angle:number,r:number){
  return [cx+r*Math.sin(angle),cy-r*Math.cos(angle)] as const
}
export function shape(p:typeof panels[number]){
  const path=new Path2D()
  const {wing:ribbon,petal,slot,side,row,inner,half,id}=p
  if(ribbon){
    const [x,y]=wing(side,slot,row),[u,v]=wing(side,slot+1,row)
    path.moveTo(x,y)
    path.lineTo(u,v)
    path.lineTo(u,v+14)
    path.lineTo(x,y+14)
  }else if(petal){
    const a=slot*tau/16
    const s=half?1:-1
    const start=inner?42:slot%2?60:42
    const end=inner?59:slot%2?88:91
    path.moveTo(...polar(a,start))
    path.lineTo(...polar(a+s*.15,start+1))
    path.lineTo(...polar(a+s*.166,(start+end)*.5))
    path.lineTo(...polar(a+s*.124,end-5))
    path.lineTo(...polar(a,end))
  }else{
    const a=slot*tau/24,b=a+tau/24
    const start=id>=RIM?30:1,end=id>=RIM?39:29
    path.moveTo(...polar(a,start))
    path.arc(cx,cy,end,a-tau/4,b-tau/4)
    path.arc(cx,cy,start,b-tau/4,a-tau/4,true)
  }
  path.closePath()
  return path
}

export const names=panels.map(p=>{
  const zone=p.wing?(p.side<0?'左翼':'右翼')+' '+(p.row+1)+' 排':
    p.petal?p.inner?'内花瓣':'外花瓣':p.id>=RIM?'轮廓':'圆屏'
  return zone+' · '+String(p.id+1).padStart(3,'0')
})
const ink=['#263031','#81cfbc','#67b9ff','#ba9afd','#63f6dc','#ffb971','#233033','#ff7c87','#bbd952','#f197db']
export const size={w,h}
// A residual slope below one percent is still rendered. Use the same
// reporting threshold as the cue sheet and the Blender light plot.
export const lightThreshold=.01

export function renderPlot(ctx:CanvasRenderingContext2D,paths:Path2D[],show:Readonly<Sequence>,values:string,cursor:number){
  function lamp(x:number,y:number,gain:number,r:number,color:string){
    ctx.fillStyle=gain>lightThreshold?color:'#284042'
    ctx.globalAlpha=gain>lightThreshold?Math.min(1,.58+gain):.71
    ctx.beginPath()
    ctx.arc(x,y,r,0,tau)
    ctx.fill()
  }
  ctx.clearRect(0,0,w,h)
  const data=show.pixels
  let lit=0,flash=0,heads=0,flow=0
  for(const p of panels){
    const i=p.id,k=i*4,j=k+4*CHANNELS
    const bright=data[j]>0,closed=data[j+3]>0
    const tail=show.texture[k+8*CHANNELS+2]/255
    if(tail>.04)flow++
    const level=data[j+3]?0:Math.max(data[k],data[k+1])
    const feed=data[k+2]
    const picked=Number(values[i])
    if(bright)flash++
    if(level||bright)lit++
    ctx.globalAlpha=bright?1:level?Math.min(1,.38+level/178):.42
    ctx.fillStyle=bright&&closed?'white':level?ink[feed]:ink[0]
    ctx.fill(paths[i])
    const mix=show.texture[k+8*CHANNELS+1]/255
    if(level&&mix>0){
      ctx.fillStyle=ink[show.texture[k+8*CHANNELS]]
      ctx.globalAlpha*=mix
      ctx.fill(paths[i])
    }
    if((bright&&!closed)||tail>.04){
      ctx.fillStyle=bright?'#ffffff':'#ffd695'
      ctx.globalAlpha=bright?.56*data[j]/255:Math.min(.85,.24+tail)
      ctx.fill(paths[i])
    }
    ctx.globalAlpha=1
    ctx.strokeStyle=cursor===i||bright?'white':picked===OFF?'#fa6d69':picked?ink[picked]:'#0c161a'
    ctx.lineWidth=cursor===i?1.75:bright?1.32:picked?1:.81
    ctx.stroke(paths[i])
  }
  for(let i=0;i<towers.length;i++){
    const p=towers[i],strength=show.beams[i]
    const [x,y]=p.crown?polar((i-11.5)*tau/61,99):wing(p.side,p.pair-11.5,2)
    lamp(x,p.crown?y:y-7,strength,2.45,'#f6eab6')
    if(strength>lightThreshold)heads++
  }
  for(let i=0;i<show.spots.length;i++){
    const gain=show.spots[i]
    const [x,y]=i<24?polar(i*tau/24,40.5):wing(i<60?-1:1,(i-24)%12+.5,Math.floor((i-24)%36/12))
    lamp(x,y+(i<24?0:18),gain,1.58,'#77efff')
    if(gain>lightThreshold)heads++
  }
  for(let i=0;i<show.lasers.length;i++)lamp(25+i*7.8,193,show.lasers[i],2,'#89ff85')
  for(let i=0;i<show.blinders.length;i++)lamp(305+i*2.86,193,show.blinders[i],1.19,'#fff')
  ctx.globalAlpha=1
  return {lit,flash,heads,flow}
}
