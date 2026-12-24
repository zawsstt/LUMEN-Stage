import { CHANNELS,panels } from './channels.ts'
import type { StageFrame } from './index.ts'
import type { Program } from './program.ts'
import { Relay as R,isMotif } from '../engine/repertoire.ts'

const {abs,floor,min,max,PI,cos}=Math
const clamp=(x:number)=>min(1,max(0,x))
const ease=(x:number)=>{const u=clamp(x);return u*u*(3-2*u)}
const wave=(distance:number,width:number)=>ease(1-abs(distance)/width)
const circle=(v:number)=>abs(v-Math.round(v))
const expel=(v:number)=>ease(1-v)

// Signed distance is continuous from the outer tip of the left wing through
// the iris and out the other side. Height follows the three real ribbon rows.
// The upper and lower halves of the same petal can answer independently.
const geometry=panels.map(({id,lane,slot,wing,row,half,petal,inner,side})=>{
  const angle=(slot+.5)/24
  const core=!wing&&!petal
  const radius=wing?.39+.61*(lane+.5)/12:petal?(inner?.16:.245)+lane*.017:id<24?.049:.128
  const x=core?.11*Math.sin(angle*PI*2):radius*side
  const h=wing?row:petal?(lane>4?2:half):Math.round(1-cos(2*PI*angle))
  const sector=core?angle:petal?.5+.03*slot+.012*half:side<0?.13+.045*h:.87-.045*h
  return {id,wing,petal,core,side,h,radius,x,sector,inner,half,lane}
})

// The local accent uses measured attacks, including off-grid ones. Empty
// beats move a ribbon continuously but cannot fire a new strobe or shell.
function trigger(f:StageFrame){
  const voice=f.barCues?.[floor(f.sectionBeat/4)]?.voice
  const roll=f.section==='build'&&f.build>.52
  const snare=voice==='snare'||(!voice&&roll)
  const note=voice==='note'||(!voice&&f.section==='intro')
  const event=snare?f.snareIndex:note?f.noteIndex:f.hitIndex
  const age=snare?f.snareAge:note?f.noteAge:f.kickAge
  const measured=voice!=='rest'&&!!f.attacks&&event>=0&&age<=f.sectionBeat*f.spb+.0001
  const clock=f.sectionBeat*f.chaseRate*(roll?2:1)
  const tick=measured?floor(event*f.chaseRate):floor(clock)
  const since=measured?age/f.spb:(clock%1)/(roll?2:1)
  const attack=measured?max(snare?f.snare:note?f.note:f.kick,expel(since/.44)*.59):
    f.attacks?0:expel(since/.49)*.54
  const reply=max(f.snare*.82,f.hat*.4,f.note*.47)
  const impact=max(attack,reply,f.kick,f.mic*.66,f.section==='drop'?expel(f.drop/(.64*f.spb)):0)
  return {tick,since,impact:clamp(impact),reply}
}

// A second, independently sourced picture can run on a physical bank. Every
// addressing decision is made on the score, including the transition itself.
export class Banks {
  readonly energy=new Float32Array(CHANNELS)
  readonly sourceB=new Float32Array(CHANNELS)
  impact=0
  update(f:StageFrame,show:Program){
    this.impact=0
    if(!show.mix||!show.accent&&!show.second){
      this.energy.fill(0)
      this.sourceB.fill(0)
      return
    }
    const {tick,since,impact,reply}=trigger(f)
    this.impact=impact
    const route=show.route
    const sign=(tick%2?1:-1)*show.direction
    const bar=floor(show.position/4)
    const speed=f.spb<.42?1:1.25
    const position=show.position*speed*f.chaseRate
    const lead=position%2
    const stroke=.5-.5*cos(PI*(position%2))
    const shell=f.fireworks>0&&f.burst>=0&&f.burst<f.burstDuration?f.burst/f.spb:-10
    const column=(tick+show.seed)%3
    const phase=(tick%8)/8+min(since,.8)*.12
    const accented=show.accent
    const dissolve=show.second&&!show.partner
    const motif=isMotif(show.id)
    const echo=show.partnerMix
    const calm=f.steady||f.motion<1
    const surge=!calm&&!f.cinema&&!f.cinemaRoute&&motif?f.surge:0
    for(const {id,side,h,x,core,wing,petal,half,inner,radius,sector,lane} of geometry){
      let band=0
      switch(route){
        case R.answer:{
          // One side plays the kick. A delayed reply lights its partner.
          const call=side===sign
          band=call?.59+.38*impact:.13+.76*max(reply,wave(since-.53,.34))
          if(petal)band*=half===tick%2?1:.58
          break
        }
        case R.rows:{
          const match=(column+(side<0?0:bar%2))%3
          const pass=wave(radius-clamp(since*1.51),.36)
          band=h===match?.68+.31*impact:max(.14,pass*.82)
          break
        }
        case R.iris:{
          const arc=wave(circle(sector-phase),.18)+wave(circle(sector-phase-.5),.18)
          const bud=Number(inner===(tick%2===0))
          band=wing?.2+.55*arc:petal?.08+arc*.62+bud*(.16+.3*impact):.3+.7*arc
          break
        }
        case R.ripple:case R.converge:{
          const distance=route===R.ripple?radius:1-radius
          const wavefront=wave(distance*1.21-(lead*1.11-.32),.39)
          const accent=wave(distance-clamp(since*1.16),.31)*expel(since/1.35)
          band=.12+.82*max(wavefront,accent)
          break
        }
        case R.shuttle:{
          const tip=(2*stroke-1)*show.direction
          band=.12+.88*wave(x-tip+(h-1)*.078,.42)
          break
        }
        case R.braid:{
          const u=sector*2+position*.24+side*h/3
          const thread=wave(circle(u),.36)
          band=.12+thread*(.69+.22*impact)+.27*Number(half===tick%2)*reply
          break
        }
        case R.echo:{
          const cell=wing?1+floor(lane/4):petal?0:3
          const delay=(cell+(side>0?2:0)+4-tick%4)%4
          band=delay===0?.7+.3*impact:delay===1?.29+.5*reply:delay===3?.38*expel(since):.08
          break
        }
      }
      // During the opening chord the centre stays legible. A real shell
      // passes its ignition outward in half-beat pairs, along the upper bank.
      const fire=wave(shell-1.5*radius,.52)*(h===0?1:.46)
      // The prism stays intact as its centre sends a single paired wave
      // through the petals and out across the upper and lower ribbons.
      const front=surge?wave(1.68*(1-surge)-radius-.09*h,.43):0
      const energy=clamp(max(band,fire,front))
      this.energy[id]=energy*accented
      let second=0
      if(dissolve){
        const order=show.cutSeed%3===0?(1+x*show.cutDirection)*.5:show.cutSeed%3===1?radius:1-radius
        const target=show.ahead?isMotif(show.second!.id):motif
        const lag=calm?0:target?.19:.27
        const q=show.ahead?1-show.transition:show.transition
        const cross=ease((q-lag*order)/(1-lag))
        second=show.ahead?cross:1-cross
      }else if(echo&&!core){
        const allowed=wing?1:inner?.18:.51
        second=allowed*echo*(motif?.92:.63)*ease((energy-.28)/.54)
      }
      this.sourceB[id]=second
    }
  }
}
