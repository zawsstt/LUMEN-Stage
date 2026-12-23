import { shellForms as forms, type ShellForm as Form } from '../audio/types.ts'
import { random } from './director.ts'

// Only score data can select a shell. In particular, neither the section
// currently on screen during ascent nor the live analyser is part of the key.
export type ShellCue = {
  burstForm?:Form; songKey:number; spb:number; burstIndex:number; burstSection:number
  burstStrength:number; burstDuration:number; single:boolean
}
export const trailSamples=18
export { forms }
// Head and ember colours. Concentrated bundles (especially
// the unsplit comet heads) need less fuel than a diffuse peony.
const styles = {
  palm:  {head:0xffdf87, ash:0xe85f30, drag:.73, gravity:.49, trail:.92, fuel:.72, height:37},
  split: {head:0xb7f3ff, ash:0x576dff, drag:.78, gravity:.35, trail:.48, fuel:.70, height:46},
  rings: {head:0x56dfec, ash:0xff788e, drag:.82, gravity:.25, trail:.23, fuel:.67, height:47},
  crown: {head:0xffcb6e, ash:0xf63926, drag:.85, gravity:.29, trail:.77, fuel:.95, height:50},
  peony: {head:0xff7aaf, ash:0xb789ff, drag:.78, gravity:.27, trail:.15, fuel:.85, height:48},
  fan:   {head:0xffad56, ash:0xff4334, drag:.70, gravity:.40, trail:.85, fuel:.68, height:32},
  willow:{head:0xffdf83, ash:0xe88b31, drag:.91, gravity:.48, trail:1.13, fuel:.82, height:53},
} as const

export function shellPlan(cue:ShellCue, budget:number, quiet:boolean, still:boolean) {
  const {songKey,burstIndex,burstSection,single}=cue
  const strength=Math.min(1,Math.max(0,cue.burstStrength))
  const spb=Number.isFinite(cue.spb)&&cue.spb>0?cue.spb:.5
  const duration=Math.min(3.7,Math.max(0,cue.burstDuration))
  // Move around the seven forms in score order. Alternate the solo reply
  // between three places forward and backward on successive sections.
  const reply=burstSection%2?3:4
  const primary=cue.burstForm?forms.indexOf(cue.burstForm):songKey+Math.round(60/spb)+burstIndex
  const slot=primary+(single?reply:0)
  const form:Form=forms[(slot%forms.length+forms.length)%forms.length]
  const style=styles[form]
  const seed=1387+songKey*2131+burstIndex*971+burstSection*31+(single?977:0)
  const wide=form==='crown'||form==='fan'
  const groups=single||still||duration<.7||budget<96 ? 1
    : quiet||strength<.72||duration<1.55||budget<220||form==='rings'||form==='split' ? 3
    : wide&&strength>.93&&budget>=440 ? 7 : 5
  // Never cut a trail in half. At the smallest custom budget keep a single
  // legible flower; high-DPI devices need no more than 440 rays per shell.
  const count=Math.min(budget,Math.max(56,Math.floor(Math.min(440,budget/6)*groups*(.65+.35*strength))))
  const gain=style.fuel*(.58+.42*strength)*Math.min(1.55,230*groups/Math.max(count,1))
  // Seven comet heads, each shared by many daughter rays until the split.
  // Compensate for that additive overlap before the daughters separate.
  const overlap=form==='split'?Math.min(1,21*groups/Math.max(count,1)):1
  // Wing pairs answer on half beats. If the window is too short, subdivide
  // the beat instead of scaling the entire simulation's clock.
  const last=(groups-1)/2+(form==='fan'?1:form==='split'?2:0)
  let step=spb/2
  while(step*last>duration*.48&&step>.01)step/=2
  const comets=wide&&groups>=5&&!quiet&&!still&&duration>1.8
  return {form,style,seed,groups,count,step,duration,gain,overlap,comets,quiet,still,strength}
}
export type ShellPlan=ReturnType<typeof shellPlan>

export function rayBuffers(capacity:number) {
  return {
    velocity:new Float32Array(capacity*4),
    origin:new Float32Array(capacity*4),
    fork:new Float32Array(capacity*4),
  }
}

// One record per ray; the renderer samples its trajectory at 18 ages.
// The fourth components hold colour weight, beat delay and separation time.
// A fork is an extra impulse applied *after* separation, so children remain
// coincident with the parent right up to the split.
export function writeRays(plan:ShellPlan, rays:ReturnType<typeof rayBuffers>) {
  const {form,seed,groups,count,style,step,strength}=plan
  const rng=random(seed), turn=(seed%23)*.21
  const tau=2*Math.PI, golden=Math.PI*(3-Math.sqrt(5))
  const {velocity,origin,fork}=rays
  for(let i=0;i<count;i++){
    const lane=i%groups, n=Math.floor(i/groups), pair=Math.ceil(lane/2)
    const side=lane%2?-1:1, wing=pair*side
    const x0=wing*(groups===7?18:groups===5?25:37)
    const y0=style.height-pair*(form==='fan'?1.5:4.1)
    const z0=-25-pair*3.5+(pair===1?5:0)
    const size=(.81+.19*strength)*(pair?.68+.04*(pair%2):1)
    const offset=turn+wing*.63, a=n*golden+offset
    let x=0,y=0,z=0,dx=0,dy=0,dz=0,split=0,delay=pair*step
    let ink=.11+.76*rng()
    switch(form){
      case 'willow': {
        // A hanging umbrella with long, heavy descending trails.
        const bend=rng()*1.42
        const radius=29*Math.cos(bend)*(1+rng()*.18)
        x=radius*Math.cos(a);z=radius*Math.sin(a)*.78
        y=18*Math.sin(bend)-6+rng()*2
        break
      }
      case 'rings': {
        // Two actual tilted great circles. Their diameter, depth slope and
        // roll differ, so the crossing changes with the viewer's seat.
        const sign=n%2?1:-1, roll=sign*.54+Math.sin(offset)*.18
        const radius=(n%2?31:25)*(1+rng()*.018)
        const u=radius*Math.cos(a), v=radius*Math.sin(a)
        x=u*Math.cos(roll)-v*.47*Math.sin(roll)
        y=u*Math.sin(roll)+v*.47*Math.cos(roll)
        z=v*sign*.88
        ink=n%2?.02:.98
        break
      }
      case 'crown': {
        // A tight core under a red/gold corona of longer radial spokes.
        const core=n%4===3
        const angle=core?a:Math.floor(n/4)*golden+offset+rng()*.036
        const depth=(rng()-.5)*(core?1.8:.98)
        const speed=core?11+rng()*6:24+rng()*10
        const r=speed*Math.sqrt(1-depth*depth)
        x=r*Math.cos(angle);y=r*Math.sin(angle);z=depth*speed
        ink=core?.08:n%3?.65:.97
        break
      }
      case 'palm': {
        // Seven arcing fronds spread around a vertical axis.
        const angle=(n%7)*tau/7+offset+rng()*.07
        const slope=(n%7)%3
        const radius=17+slope*5+rng()*2.5
        x=radius*Math.cos(angle);z=radius*Math.sin(angle)
        y=29-slope*5+rng()*2
        ink=slope*.36
        break
      }
      case 'fan': {
        // A low rake opening from its central lance to both edges.
        const tooth=n%9-4
        const angle=tooth*.301+rng()*.042-.021+side*pair*.052
        const speed=28+rng()*7
        x=speed*Math.sin(angle);y=speed*Math.cos(angle)
        z=7*Math.sin(tooth*1.5+offset)+rng()*2
        delay+=Math.abs(tooth)*step/4
        ink=Math.abs(tooth)/4
        break
      }
      case 'split': {
        const arm=(n%7)*tau/7+offset
        x=23*Math.cos(arm);y=23*Math.sin(arm)+4;z=10*Math.sin(arm*2)
        const depth=rng()*2-1,radius=14*Math.sqrt(1-depth*depth)
        dx=radius*Math.cos(a);dy=radius*Math.sin(a);dz=14*depth
        split=step*2
        break
      }
      case 'peony': {
        // Two spherical layers with pin-point tips and almost no streaks.
        const depth=rng()*2-1,speed=(n%3?29:16)+rng()*1.6
        const radius=speed*Math.sqrt(1-depth*depth)
        x=radius*Math.cos(a);y=radius*Math.sin(a);z=speed*depth
        ink=n%3?.93:.08
        break
      }
    }
    const j=i*4
    velocity[j]=x*size; velocity[j+1]=y*size; velocity[j+2]=z*size; velocity[j+3]=ink
    origin[j]=x0; origin[j+1]=y0; origin[j+2]=z0; origin[j+3]=delay
    fork[j]=dx*size; fork[j+1]=dy*size; fork[j+2]=dz*size; fork[j+3]=split
  }
}
