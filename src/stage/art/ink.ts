/** One 128 x 48 stage-space canvas. Up is negative Y. All animation
 * parameters are functions of the score, including particles and trails. */
export type Brush = CanvasRenderingContext2D
export type Paint = string|CanvasGradient
export type Palette = {deep:string; main:string; light:string; warm:string}
export const tau=Math.PI*2
export const pin=(v:number)=>Math.min(1,Math.max(0,v))
export const smooth=(v:number)=>{const x=pin(v);return x*x*(3-2*x)}
export const fraction=(x:number)=>x-Math.floor(x)
export const noise=(i:number)=>fraction(Math.sin(i*344.263+4.194)*45324.53)

export function tint(a:string,b:string,p:number){
  const l=parseInt(a.slice(1),16),r=parseInt(b.slice(1),16)
  const k=(i:number)=>Math.round(((l>>i)&255)*(1-p)+((r>>i)&255)*p)
  return '#'+(0x1000000+(k(16)<<16)+(k(8)<<8)+k(0)).toString(16).slice(1)
}
export function line(c:Brush,color:Paint,width:number,...xy:number[]){
  c.strokeStyle=color
  c.lineWidth=width
  c.beginPath()
  c.moveTo(xy[0],xy[1])
  for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
  c.stroke()
}
export function shape(c:Brush,color:Paint,...xy:number[]){
  c.fillStyle=color
  c.beginPath()
  c.moveTo(xy[0],xy[1])
  for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
  c.closePath()
  c.fill()
}
export function dot(c:Brush,x:number,y:number,r:number,color:Paint){
  c.fillStyle=color
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fill()
}
export function glow(c:Brush,x:number,y:number,r:number,color:string,alpha:number,aspect=1){
  c.save()
  c.translate(x,y)
  c.scale(1,aspect)
  const g=c.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,color)
  g.addColorStop(.33,color+'64')
  g.addColorStop(1,color+'00')
  c.fillStyle=g
  c.globalAlpha*=alpha
  c.fillRect(-r,-r,r*2,r*2)
  c.restore()
}
export function sky(c:Brush,p:Palette,t:number){
  const fill=c.createLinearGradient(0,-28,0,20)
  fill.addColorStop(0,'#01040e')
  fill.addColorStop(.52,tint(p.deep,'#030713',.75))
  fill.addColorStop(1,'#020510')
  c.fillStyle=fill
  c.fillRect(-64,-28,128,48)
  for(let i=0;i<145;i++){
    const x=128*fraction(noise(i)+.04*t)-64,y=34*noise(i+322)-25
    const r=.034+.092*noise(i+99)
    dot(c,x,y,r,i%7?p.light+'87':p.warm)
    if(i%16===0)line(c,p.light+'78',.06,x-.42,y,x+.42,y)
  }
}
