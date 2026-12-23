import { fraction, glow, noise, smooth, tau, tint, type Brush, type Palette } from './ink.ts'

const {sin,cos,abs}=Math
// Radius, height (downwards), squareness of the four paper gores. The lip
// is a rigid bamboo circle. The tissue is fullest just below the shoulders.
const profile=[
  [1.48,-3.38,.25],[1.96,-3.16,.68],[2.27,-3.02,.91],[2.46,-2.77,1],
  [2.53,-2.32,1],[2.54,-1.74,1],[2.48,-.93,.96],[2.34,-.08,.82],
  [2.13,.81,.66],[1.91,1.57,.51],[1.64,2.27,.26],[1.39,2.87,.08],
  [1.34,3.04,0],[1.34,3.16,0]
]
const half=24,step=Math.PI/half,last=profile.length-1
const row=half+1
const x=new Float32Array(profile.length*row),y=new Float32Array(x.length)
const fiber=Float32Array.from({length:384},(_,i)=>noise(358+i))
const folds=Array.from({length:half},(_,i)=>noise(113+i))

// Project the turning envelope in perspective from just below its mouth.
// All lanterns share the scratch grid and are drawn back to front.
function project(yaw:number,tilt:number,breath:number){
  const ct=cos(tilt),st=sin(tilt)
  for(let i=0;i<=half;i++){
    const a=i*step-Math.PI/2,sa=sin(a),ca=cos(a)
    const seam=a-yaw
    const square=.052*cos(4*seam)+.016*cos(8*seam)
    const fold=.009*sin(23*seam)+.005*sin(37*seam)
    for(let j=0;j<=last;j++){
      const [r,h,k]=profile[j]
      const radius=r*(1+k*(square+fold+.01*breath*sin(9*seam+h)))
      const height=h+k*(.047*cos(4*seam)+.022*sin(11*seam+.65*h))
      const z=ca*radius,scale=32/(32-ct*z-st*height),idx=j*row+i
      x[idx]=scale*sa*radius
      y[idx]=scale*(ct*height-st*z)
    }
  }
}

function panel(c:Brush,i:number,k:number,top=0,bottom=last){
  c.moveTo(x[top*row+i],y[top*row+i])
  for(let j=top*row+i+row;j<=bottom*row+i;j+=row)c.lineTo(x[j],y[j])
  for(let j=bottom*row+i+1;j<=bottom*row+k;j++)c.lineTo(x[j],y[j])
  for(let j=(bottom-1)*row+k;j>=top*row+k;j-=row)c.lineTo(x[j],y[j])
  for(let j=top*row+k-1;j>top*row+i;j--)c.lineTo(x[j],y[j])
  c.closePath()
}

function band(c:Brush,j:number,color:string,width:number){
  c.beginPath()
  const a=j*row
  c.moveTo(x[a],y[a])
  for(let i=a+1;i<=a+half;i++)c.lineTo(x[i],y[i])
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}

function seam(c:Brush,u:number,width:number,color:string){
  if(u<0||u>=half)return
  const i=Math.floor(u),k=u-i
  c.beginPath()
  for(let j=i;j<x.length;j+=row)c.lineTo(x[j]+(x[j+1]-x[j])*k,y[j]+(y[j+1]-y[j])*k)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}

// View through the open underside. The burner sits on crossed wires,
// behind the front arc of bamboo and in front of the far arc.
function burner(c:Brush,tilt:number,flicker:number,phase:number){
  const h=3.16*cos(tilt)*1.024,r=1.37,d=r*sin(tilt)
  c.beginPath()
  c.ellipse(0,h,r,d,0,0,tau)
  c.fillStyle='#5b1710'
  c.fill()
  c.lineWidth=.085
  c.strokeStyle='#39110b'
  c.stroke()
  c.lineWidth=.033
  c.strokeStyle='#ffbc51'
  c.stroke()
  c.beginPath()
  c.ellipse(0,h-.045,r*.91,d*.81,0,0,tau)
  c.fillStyle='#b73808'
  c.fill()
  c.lineWidth=.055
  c.strokeStyle='#400e08'
  c.beginPath()
  for(let i=0;i<2;i++){
    const a=phase*.14+i*Math.PI/2
    c.moveTo(-r*cos(a),h-d*sin(a))
    c.quadraticCurveTo(0,h+.18,r*cos(a),h+d*sin(a))
  }
  c.stroke()
  c.beginPath()
  c.ellipse(0,h+.1,.35,.115,0,0,tau)
  c.fillStyle='#441310'
  c.fill()
  c.strokeStyle='#ec921e'
  c.stroke()
  const lean=.115*sin(phase*2.9)
  c.beginPath()
  c.moveTo(-.24,h+.02)
  c.bezierCurveTo(-.32,h-.23,lean,h-.27,lean,h-.91*flicker)
  c.quadraticCurveTo(.39,h-.22,.22,h+.02)
  c.fillStyle='#ffb71a'
  c.fill()
  c.save()
  c.globalCompositeOperation='lighter'
  glow(c,0,h-.18,1.18,'#ff7d12',.83,.66)
  glow(c,0,h-.09,.4,'#fff79a',1.2,1.32)
  c.restore()
}

// Narrow darker pleats, illuminated paper fibres and the doubled seams
// where adjacent sheets overlap the vertical cane.
function paper(c:Brush,yaw:number,hero:boolean){
  if(hero){
    for(let side=0;side<2;side++){
      c.beginPath()
      for(let i=1;i<half-1;i++){
        if(side?folds[i]<.74:folds[i]>.38)continue
        panel(c,i,i+1,1,last-1)
      }
      c.fillStyle=side?'#ffffb31e':'#76190518'
      c.fill()
      c.beginPath()
      for(let i=side*3;i<fiber.length;i+=6){
        const a=fiber[i],b=fiber[i+1],f=fiber[i+2]
        const idx=(2+Math.floor(a*10))*row+Math.floor(b*half)
        const xx=x[idx]+(x[idx+1]-x[idx])*f,yy=y[idx]+(y[idx+row]-y[idx])*f
        c.rect(xx,yy,.016+.04*a,.014+.068*b)
      }
      c.fillStyle=side?'#ffef9f55':'#87240444'
      c.fill()
    }
  }
  for(let n=-2;n<=2;n++){
    const u=half*.5+(yaw+n*Math.PI/2)/step
    if(hero)seam(c,u,.112,'#76130043')
    seam(c,u,.035,'#661404a8')
    seam(c,u+.27,.035,'#ffdf748f')
    if(hero)seam(c,u+half*.25,.026,'#fae39555')
  }
  band(c,3,'#6910076e',.06)
  if(hero)band(c,4,'#fcb4329a',.025)
  if(hero)band(c,11,'#a133068f',.048)
}

function lantern(c:Brush,phase:number,yaw:number,tilt:number,fire:number,hero:boolean){
  const flicker=.96+.077*sin(phase*5.4)+.04*sin(phase*9.2)+.05*fire
  project(yaw,tilt,sin(phase))
  c.save()
  c.globalCompositeOperation='lighter'
  glow(c,0,.9,5.79,'#ff6410',.49*flicker,1.16)
  c.restore()
  burner(c,tilt,flicker,phase)
  c.beginPath()
  panel(c,0,half)
  const film=c.createRadialGradient(.12,2,.04,.04,1.52,5.05)
  film.addColorStop(0,'#fffcc9')
  film.addColorStop(.21,'#ffda48fd')
  film.addColorStop(.45,'#ff8514f9')
  film.addColorStop(.68,'#f34209ed')
  film.addColorStop(.9,'#b91908ed')
  film.addColorStop(1,'#731109fb')
  c.fillStyle=film
  c.fill()
  c.strokeStyle='#501005d9'
  c.lineWidth=.077
  c.stroke()
  c.save()
  c.clip()
  const curve=c.createLinearGradient(-2.65,0,2.65,0)
  curve.addColorStop(0,'#681503cc')
  curve.addColorStop(.1,'#a624064f')
  curve.addColorStop(.39,'#ffcd4915')
  curve.addColorStop(.68,'#ff9b2803')
  curve.addColorStop(.94,'#740e056a')
  curve.addColorStop(1,'#420901d8')
  c.fillStyle=curve
  c.fillRect(-3,-4,6,8)
  c.restore()
  paper(c,yaw,hero)
  c.save()
  c.globalCompositeOperation='lighter'
  glow(c,.09*sin(phase*2),1.86,2.28*flicker,'#ff9a1e',.56+.13*fire,1.48)
  glow(c,.08,2.39,1.08*flicker,'#ffed84',.78,1.21)
  c.restore()
  if(hero)band(c,2,'#ffbe5477',.041)
  band(c,12,'#803415',.071)
  band(c,13,'#f3a72e',.048)
}

// Far lanterns cover a few pixels each. Keep the rounded silhouette and
// exposed fire but omit the subpixel tissue and interior structure.
function miniature(c:Brush|OffscreenCanvasRenderingContext2D,large:boolean){
  c.save()
  c.globalCompositeOperation='lighter'
  const halo=c.createRadialGradient(0,.6,0,0,.6,6.3)
  halo.addColorStop(0,'#ff7307bb')
  halo.addColorStop(.38,'#ff6e0b55')
  halo.addColorStop(1,'#ff701000')
  c.fillStyle=halo
  c.fillRect(-7,-7,14,14)
  c.restore()
  const g=c.createRadialGradient(0,2.37,0,0,1.5,5)
  g.addColorStop(0,'#ffffe1')
  g.addColorStop(.16,'#ffefa6')
  g.addColorStop(.42,'#ff9b11')
  g.addColorStop(.73,'#fd400c')
  g.addColorStop(1,'#a61307')
  c.beginPath()
  c.moveTo(-1.3,3)
  c.bezierCurveTo(-3,-1,-3.59,-3.42,0,-3.42)
  c.bezierCurveTo(3.59,-3.42,3,-1,1.3,3)
  c.quadraticCurveTo(0,2.56,-1.3,3)
  c.fillStyle=g
  c.fill()
  c.strokeStyle='#6d1a0db0'
  c.lineWidth=.16
  c.stroke()
  if(large){
    c.beginPath()
    c.moveTo(-.98,-3.34)
    c.quadraticCurveTo(-1.31,-1,-.59,2.9)
    c.strokeStyle='#92220682'
    c.stroke()
    c.beginPath()
    c.moveTo(-1.21,2.58)
    c.quadraticCurveTo(.08,2.21,1.23,2.58)
    c.strokeStyle='#fff1bb'
    c.stroke()
  }
  c.beginPath()
  c.ellipse(.06,2.82,.65,.19,0,0,tau)
  c.fillStyle='#fffaca'
  c.fill()
}

// At most 28 pixels high on the stage. Share just two small rasterizations
// across the distant procession; foreground lamps stay fully articulated.
const sprites:OffscreenCanvas[]=[]
function distant(c:Brush,size:number){
  const large=size>.18,id=large?1:0
  if(typeof OffscreenCanvas==='undefined')return miniature(c,large)
  if(!sprites[id]){
    const canvas=new OffscreenCanvas(84,84),ctx=canvas.getContext('2d')
    if(!ctx)return miniature(c,large)
    ctx.setTransform(6,0,0,6,42,42)
    miniature(ctx,large)
    sprites[id]=canvas
  }
  c.drawImage(sprites[id],-7,-7,14,14)
}

// Vary depth within each little procession. The second value is the
// altitude at the musical midpoint; nearer lamps climb past faster.
const fleet=[
  [-61,1.66,.21],[-57,4.31,.12],[-54.41,-2.71,.17],[-51,-4.4,.09],
  [-45,-1.43,.33],[-40.5,2.7,.17],[-38,4.4,.093],
  [-32,-7.65,.15],[-28,-4.15,.2],[-25,3.8,.31],[-22,1.9,.12],[-18,.08,.17],
  [-14,7.3,.24],[-9,4.44,.15],[-5.51,2.09,.12],[-4.14,-2.78,.19],
  [4.24,3.42,.22],[5.81,-.15,.11],[9.42,-3.6,.21],[13,-5.73,.115],
  [18,1.08,.17],[21.07,4.26,.22],[24,2.75,.09],[29,-2.56,.34],
  [32.5,-4.69,.15],[34,-6.1,.094],[39,.73,.24],[46,3.65,.3],
  [49,1.36,.156],[51.55,-.65,.104],[55,-3.93,.21],[61,2.5,.18]
].sort((a,b)=>a[2]-b[2])
const close=[[-12.4,.55,.29,3.5],[13.52,.62,.69,1.2],[0,1,.5,0]]

export function lanterns(c:Brush,p:Palette,t:number,pulse:number){
  const a=t*tau,u=t-.5
  c.save()
  c.lineJoin='round'
  c.lineCap='round'
  const alpha=c.globalAlpha
  for(let i=0;i<fleet.length;i++){
    const [anchor,h,s]=fleet[i]
    const phase=a*1.18+2.122*i
    const xx=anchor+u*(2.9+5*s)+(.45+.75*s)*sin(phase)
    const yy=28*fraction((h+16-u*(7+21*s))/28)-16+.22*sin(.64*phase)
    const fade=smooth((12-yy)/3)*smooth((yy+16)/4)
    if(!fade)continue
    c.save()
    c.globalAlpha=alpha*fade*(.57+1.16*s)*(.91+.056*pulse+.031*cos(phase*6))
    c.translate(xx,yy)
    c.rotate(.097*sin(phase+.64)-.056)
    c.scale(s,s)
    distant(c,s)
    c.restore()
  }
  for(const [anchor,k,mid,offset] of close){
    const phase=a+offset
    const d=t-mid,hero=k===1
    const xx=anchor+d*3.84+.48*sin(phase*1.37+1.97)
    const yy=-d*(13+5*k)+.22*sin(phase*1.7)
    const s=k*(1-.11*d+.026*sin(phase*.89))
    c.save()
    c.translate(xx,yy)
    c.rotate(-.054+.099*sin(phase*1.46+2.19))
    c.scale(s,s)
    lantern(c,phase,.33+.48*sin(phase*.89)+.33*d,.261+.051*cos(phase)-.078*d,pulse,hero)
    c.restore()
  }
  c.save()
  c.globalCompositeOperation='lighter'
  const amber=tint('#ffb242',p.light,.08)
  for(let i=0;i<52;i++){
    const life=fraction(noise(458+i)+t*(1.4+noise(i)))
    const s=noise(37+i)
    const xx=(noise(79+i)-.5)*123+3.33*life+.51*sin(a*3+i)
    const yy=8.34-life*(13+6*s)
    c.globalAlpha=alpha*(.37+.61*pulse)*sin(life*Math.PI)
    c.fillStyle=amber
    c.fillRect(xx,yy,.05+.076*s,.074+.121*s)
  }
  c.restore()
  c.restore()
}
