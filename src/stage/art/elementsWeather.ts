import { dot,fraction,glow,line,noise,pin,smooth,tau,tint,type Brush,type Palette } from './ink.ts'
const {sin,cos,PI}=Math

// A projected vertical sheet. The folds double back on themselves rather
// than moving a flat sine wave. Regions viewed edge-on collect more light.
function veil(c:Brush,t:number,layer:number,pulse:number){
  const n=c.canvas.width<=800?220:380
  const a=t*tau+layer*2.3
  const high=layer===1?'#9759ff':'#3a82ff',low=layer===1?'#3bffee':'#49ff8e'
  const glowBand=c.createLinearGradient(0,0,0,-1)
  glowBand.addColorStop(0,low+'00')
  glowBand.addColorStop(.045,low+'de')
  glowBand.addColorStop(.18,low+'86')
  glowBand.addColorStop(.47,high+'70')
  glowBand.addColorStop(.85,high+'23')
  glowBand.addColorStop(1,high+'00')
  c.fillStyle=glowBand
  for(let i=0;i<n;i++){
    const u=(i/n-.5)*158
    const fold=u*.18-a*.91+1.45*sin(.086*u+.67*a)
    const z=7*cos(fold)+3*sin(.34*u+a*.91)+2*layer
    const scale=83/(83-z)
    const x=(u+6.8*sin(fold)+2*sin(.63*u-.63*a))*scale
    const y=(-2.4-4*layer+2.3*sin(.129*u-a*.96)+1.6*cos(fold)+1.12*cos(.51*u+.7*a))*scale+2.4*Math.exp(-x*x/135)
    const height=(13+9*noise(i+33)+4*layer+2*cos(a+u*.12))*scale
    const brightness=.58+.35*cos(u*.91-a*1.6)+.12*sin(u*1.8+a)
    const width=248/n
    const lean=x*.16+3*sin(a*.55+u*.074)
    c.save()
    c.globalAlpha=pin((.35+.14*pulse)*(.58+.7*noise(i+52))*brightness)
    c.transform(width,0,-lean,height,x,y)
    c.fillRect(-.72,-1,1.44,1)
    c.globalAlpha*=.64
    c.fillRect(-.12,-.88,.24,.85)
    c.restore()
  }
}

export function ice(c:Brush,p:Palette,t:number,pulse:number){
  const a=t*tau
  c.save()
  c.globalCompositeOperation='lighter'
  c.save()
  // Trace the distant ridgeline once in the art's source coordinates. The
  // moving curtain is behind the mountains, the snow is in front of them.
  const rim=[0,173,108,130,156,173,190,207,239,190,268,213,277,201,314,193,379,271,417,264,450,285,482,286,532,326,593,323,621,340,684,337,743,353,780,363,834,373,885,349,940,348,993,328,1057,306,1136,280,1178,296,1212,282,1250,265,1303,245,1330,209,1366,209,1463,148,1507,160,1536,169]
  c.beginPath();c.moveTo(-64,-28)
  for(let i=0;i<rim.length;i+=2)c.lineTo((rim[i]-768)/12,(rim[i+1]-2)/12-28)
  c.lineTo(64,-28);c.clip()
  glow(c,12*sin(a),-6,46,'#008fa0',.28,.34)
  veil(c,t,1,pulse);veil(c,t,0,pulse)
  for(let i=0;i<122;i++){
    const u=fraction(noise(i)+t*.72)
    const x=92*noise(i+351)-46+4*sin(a*.8+i)
    const y=-2-18*u+3*cos(x*.15-a)
    c.globalAlpha=.61*sin(PI*u)
    line(c,'#53ffdc',.042,x,y,x+x*.003,y-.27)
  }
  c.restore()
  // Broken reflections shimmer in perspective, only below the waterline.
  const center=12*sin(a*.76-2.4)
  glow(c,center,6.3,24,'#09e8cb',.29,.075)
  for(const sign of [-1,1])glow(c,sign*26+4*sin(a*1.42),5.2,19,'#249fd1',.23,.055)
  for(let i=0;i<143;i++){
    const d=fraction(noise(i+79)+t*.47)
    const x=center+(noise(86+i)-.5)*(19+d*27)+sin(11*d+a*3)
    const y=4.7+11*d*d
    c.globalAlpha=(1-d)*(.17+.31*noise(i))
    line(c,i%3?'#49fccc':'#5b9aff',.05+d*.095,x,y,x+.3+2*d*noise(i+39),y)
  }
  const snow=tint('#b3e9ff',p.light,.11)
  for(let i=0;i<178;i++){
    const z=noise(i+182),speed=.46+z*1.11
    const x=128*fraction(noise(i+47)+t*speed*.22)-64+sin(a*2+i)*z
    const y=48*fraction(noise(i+107)+t*speed)-28
    c.globalAlpha=.24+.52*z
    if(i%21===0)glow(c,x,y,.69,snow,.8)
    dot(c,x,y,.038+.114*z*z,snow)
  }
  c.restore()
}

// Generate the branches in fixed, local coordinates. All sub-paths retain
// their junctions as the entire discharge drifts with the cloud bank.
type Fork={xy:number[],delay:number,depth:number}
function channel(seed:number){
  const forks:Fork[]=[]
  function divide(x:number,y:number,X:number,Y:number,k:number,depth:number,delay:number){
    const dx=X-x,dy=Y-y,xy=[x,y]
    const length=depth===0?64:depth===1?19:6
    for(let j=1;j<=length;j++){
      const u=j/length
      const offset=sin(PI*u)*(.12*sin(u*(11+k%7)+k)+.06*sin((31+k%13)*u-k)+.065*(noise(k+j)-.5))
      const px=x+u*dx+dy*offset,py=y+u*dy-dx*offset
      xy.push(px,py)
      if(depth<2&&j%(depth?7:9)===3&&u<.91){
        const s=noise(k+j*3)>.5?1:-1
        const d=.13+.47*noise(k-j*5)
        divide(px,py,px+s*dy*d+dx*.25,py+dy*(.11+.31*noise(k-j))-s*dx*d,k*7+j,depth+1,delay+u*(depth?.04:.13))
      }
    }
    forks.push({xy,delay,depth})
  }
  divide(-1,-9.5,.4,4.05,seed,0,0)
  return forks
}
const forks=[channel(77),channel(58),channel(12)]
function discharge(c:Brush,n:number,t:number,pulse:number){
  const offset=n===0?0:n===1?-33:35
  const strength=n===0?.27+.72*Math.exp(-((t-.5)**2)/.055):.22+.45*Math.exp(-((t-(n===1?.19:.84))**2)/.031)
  const x=offset+3*sin((t-.5)*4+n)
  c.save()
  c.translate(x,0)
  c.transform(n===1?-.86:1,0,.22*sin(t*5+n),1,0,0)
  c.globalAlpha=strength
  glow(c,-1,-8,14,'#886bfb',.46,.55)
  glow(c,.4,4.1,7.5,'#3b7dfd',.78,.27)
  for(const {depth,delay,xy} of forks[n]){
    const life=.5+.5*sin(t*12-delay*19+n)
    c.globalAlpha=strength*(.32+life*.51+pulse*.13)/(1+.42*depth)
    const weight=1/(1+depth*1.4)
    if(depth<2)line(c,'#634bf943',1.14*weight,...xy)
    line(c,'#4285ffac',.43*weight,...xy)
    line(c,'#e9f7ff',.145*weight,...xy)
  }
  glow(c,.42,4.05,2.6,'#e7f9ff',.83,.39)
  c.restore()
}

export function squall(c:Brush,_p:Palette,t:number,pulse:number){
  const a=t*tau
  c.save()
  for(let i=0;i<16;i++){
    const x=fraction(noise(i+55)+t*.24)*150-75
    glow(c,x,-14+8*noise(i+63),11+8*noise(i+8),i%3?'#040717':'#b798e8',.29,.37)
  }
  c.globalCompositeOperation='lighter'
  for(let n=0;n<3;n++)discharge(c,n,t,pulse)
  // A broad, sheared column of ionised mist rolls under the storm eye.
  for(let i=0;i<30;i++){
    const u=i/29
    const x=sin(2*a-u*12)*(.35+u*1.54)+(1-u)*sin(a-.6)*2
    const y=4-12*u
    const w=1.18+9*u**3
    c.globalAlpha=.055+.064*(1-u)
    line(c,'#88aeff',.47,x-w,y-.27,x-.32*w,y+.23,x+.44*w,y+.19,x+w,y-.46)
  }
  for(let i=0;i<360;i++){
    const speed=.53+.82*noise(i+51),s=70*t*speed
    const x=128*fraction(noise(i+5)+s/92)-64
    const y=43*fraction(noise(i+34)+s/12)-26
    c.globalAlpha=(.09+.32*noise(74+i))*smooth((9-y)/7)
    line(c,'#a1c6ff',.035+.035*speed,x,y,x+.44*speed,y+1.29*speed)
  }
  for(let i=0;i<164;i++){
    const u=fraction(t*3.8+noise(i+25)),s=i%2?1:-1
    const x=s*(29+noise(i)*27)+u*(4+3*noise(i+215))+1.7*sin(a*1.4+s)
    const y=(s>0?8.2:4.9)+(i%4<2?2:0)-u*(5+8*noise(i+231))+13*u*u
    c.globalAlpha=sin(PI*u)*(.18+.44*noise(i+29))
    line(c,'#c4eaff',.05+.048*noise(i+46),x,y,x+.38,y+(2*u-.8)*.42)
  }
  for(let i=0;i<90;i++){
    const d=fraction(t*.79+noise(i+214)),x=(noise(i+81)-.5)*(4+17*d)+sin(a*3+23*d)
    const y=4.3+d*8
    c.globalAlpha=.62*noise(1+i)*(1-d)
    line(c,'#c1eaff',.084+d*.12,x,y,x+.76+d*1.5,y-.06)
  }
  c.restore()
}
