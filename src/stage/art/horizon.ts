import { glow, noise, tau, type Brush } from './ink.ts'

const {sin,cos}=Math
// The picture of the distant galaxy crosses the petals. Its inner orbit
// is hidden under the gap at the rim, so resolve the photon ring in the
// 14-unit oculus itself. The far edge turns up behind the shadow while
// the near arc passes in front. Inner material orbits substantially faster.
export function horizon(c:Brush,t:number,pulse:number) {
  const time=t*tau, radius=3.74+.36*cos(time+.6)
  c.save()
  c.translate(0,.21)
  const occult=c.createRadialGradient(0,0,radius*.85,0,0,7.64)
  occult.addColorStop(0,'#01010b')
  occult.addColorStop(.42,'#070314db')
  occult.addColorStop(1,'#0b021500')
  c.fillStyle=occult
  c.fillRect(-8,-8,16,16)
  c.rotate(.27*sin(time*.95-.21))
  c.globalCompositeOperation='lighter'
  const light=c.createRadialGradient(0,0,radius*.94,0,0,radius*1.83)
  light.addColorStop(0,'#3e166000')
  light.addColorStop(.083,'#ffa465cc')
  light.addColorStop(.16,'#ca5e47a8')
  light.addColorStop(.29,'#612a547d')
  light.addColorStop(.7,'#43219130')
  light.addColorStop(1,'#27044400')
  c.fillStyle=light
  c.fillRect(-9,-9,18,18)
  const edge=c.createLinearGradient(-6,0,6,0)
  edge.addColorStop(0,'#6e34ff')
  edge.addColorStop(.29,'#ffaa72')
  edge.addColorStop(.72,'#fff2ce')
  edge.addColorStop(1,'#ff8b5c')
  c.strokeStyle=edge
  // Bright, fine secondary image of the underside of the disc.
  for(let k=0;k<4;k++){
    c.beginPath()
    c.ellipse(0,-.05,radius+.088*k,radius*(.965+.021*k),0,0,tau)
    c.globalAlpha=k===0?.93:.56/(k+.1)
    c.lineWidth=k===0?.079:.04
    c.stroke()
  }
  for(let i=0;i<84;i++){
    const u=noise(i+529)**2
    const r=4.7+7.4*u
    const angle=time*2.9*(4.7/r)**1.5+tau*noise(i+45)
    const span=.72+1.83*noise(i+119)
    const shear=.19*sin(.46*i+time*1.54)
    const thickness=(.05+.76*u)*(noise(i+512)-.5)
    const twist=.1*noise(i)
    c.beginPath()
    let x=0,y=0
    for(let j=0;j<28;j++){
      const delta=span*(27-j)/27
      const a=angle-delta,z=sin(a),d=r+delta*(.32+u*.47)
      x=d*cos(a)
      const rear=Math.max(0,-z)
      // Project the two halves at different depths. A grazing, edge-on
      // view leaves just the strongly bent rays visible above the ring.
      y=(.54+u*.43+thickness)*z+shear-
        (radius+.88+u*2.6+twist)*rear**1.63
      c.lineTo(x,y)
    }
    c.strokeStyle=i%5===0?'#bb95ff':i%3===0?'#ffe8b1':edge
    c.globalAlpha=(.33+noise(i+157)*.56)*(.36+.62*(1-u))
    c.lineWidth=.027+.056*noise(i+49)
    c.stroke()
    if(i%3===0)glow(c,x,y,.88,'#ffc178',.54,.56)
  }
  c.globalAlpha=1
  const flare=.5+.5*sin(time*2-.42),lift=.38+.18*pulse
  glow(c,radius+.58,0,4.83,'#f97f31',lift+.28*flare,.47)
  glow(c,-radius-.71,0,4.22,'#9845fd',lift-.27*flare,.41)
  glow(c,0,.38,11.5,'#ffaa66',.22+.23*flare,.084)
  c.restore()
}
