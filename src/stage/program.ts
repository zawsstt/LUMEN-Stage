import type { Accents } from '../audio/types.ts'
import { Scene,Relay,isStory,isMotif } from '../engine/repertoire.ts'
export { Scene,sceneId,sceneName } from '../engine/repertoire.ts'
import type { State } from '../config/runtime.ts'
import type { Change, Overrides } from '../debug/overrides.ts'
import type { Frame } from '../engine/director.ts'
import type { StageFrame } from './index.ts'

const fade=(x:number)=>{const a=Math.min(1,Math.max(0,x));return a*a*(3-2*a)}

// A desk audition takes over only the requested output. Apply these
// overrides to the frame, never to the saved Look or the spectator's choice.
const active=(change?:Change)=>change&&(change.mode==='manual'||change.value!==0)
export function deskRoute(s:State,forced:boolean,changes:Overrides) {
  if(active(changes.cinema))return
  if(active(changes.pattern)||active(changes.screenRoute)||(forced&&!s.cinema))s.cinema=Scene.classic
}

export function previewShutter(s:State,f:Frame,age:number) {
  if(s.reduceFlash||s.strobeMode===1||!s.strobePeak||age<0||age>=f.spb*.5+.23)return
  s.cinema=Scene.classic
  if(!s.strobeMode)s.strobeMode=2
  f.kickAge=f.snareAge=f.noteAge=age
  f.nextKick=f.nextSnare=100
}

export function focusEffects(s:State,focus:number,preview?:{flame:boolean;co2:boolean}) {
  s.flash*=1-focus
  if(!preview?.flame)s.flame*=1-focus
  if(!preview?.co2)s.co2*=1-focus
  s.bloom*=1-focus*.35
}

// The projectile and the tower dimmers share one trajectory. At the
// eighth beat the tip crosses zero on the unrolled LED wall.
export const projectileX=(phase:number)=>108*fade(phase*2-.5)-54

// Two live sources share a physical wall. The second is either an outgoing
// shot or a contrasting study on a set of answering panels, never both.
export type Selection=Pick<State,'cinema'|'cinemaLength'|'cinemaRoute'>&{at:number}
export type Picture={
  id:number;direction:number;phase:number;weight:number
  attacks?:Accents;cursor:number;period:number
}
const lengthOf=(id:number)=>isMotif(id)?8:id<=Scene.strings?16:32
const join=(span:number,id:number,slow:boolean)=>Math.min(span*.34,slow?2.5:isMotif(id)?.88:span>=24?2.4:1.75)
const clamp=(v:number)=>Math.min(1,Math.max(0,v))

// Keep the subject at the centre at the published midpoint. Reserve the
// last little arc of motion for the overlap, so neither player freezes.
function phaseAt(position:number,span:number,tail:number,head=0):number{
  if(position<span*.5)return 1-phaseAt(span-position,span,head)
  const x=position/span-.5,k=tail/span
  return clamp(.5+x-k*(x/(.5+k))**2)
}
export class Program implements Picture {
  id=0
  phase=0
  mix=0
  focus=0
  rigFocus=0
  direction=1
  weight=0
  cursor=0
  period=0
  attacks?:Accents
  route:number=Relay.wall
  seed=0
  position=0
  length=0
  accent=0
  transition=1
  ahead=false
  cutSeed=0
  cutDirection=1
  partnerMix=0
  partner=false
  second?:Picture

  // An audience edit is the only transient cue. While playing, re-sample
  // the old choice at the same song position as the new one. Scrubbing or
  // pausing cancels the edit, so a shared link always opens on the target.
  select(f:StageFrame,prior:Program){
    const request=f.selection
    if(!request)return
    const q=(f.cursor-request.at)/(f.steady||f.motion<1?.84:.62)
    if(q<0||q>=1)return
    prior.sample({...f,...request})
    if(!this.id&&!prior.id)return
    const u=fade(q)
    if(this.id&&prior.id&&(this.id!==prior.id||Math.abs(this.phase-prior.phase)>.0001)){
      this.second={id:prior.id,direction:prior.direction,phase:prior.phase,weight:prior.weight,
        period:prior.period,cursor:prior.cursor,attacks:prior.attacks}
      this.ahead=this.partner=false
      this.cutSeed=this.seed
      this.cutDirection=this.direction
      this.transition=q
      this.partnerMix=0
      this.accent*=u
      this.rigFocus=prior.rigFocus*(1-u)+this.rigFocus*u
    }else if(!this.id){
      Object.assign(this,prior)
      this.focus=this.mix=prior.mix*(1-u)
      this.rigFocus=prior.rigFocus*(1-u)
    }else if(!prior.id){
      this.focus=this.mix=this.mix*u
      this.rigFocus*=u
    }else if(prior.route!==this.route){
      // A routing edit keeps the picture in place while banks trade the
      // response. Both masks meet the uninterrupted panorama halfway.
      if(q<.5)Object.assign(this,prior)
      const gain=fade(Math.abs(q*2-1))
      this.accent*=gain
      this.partnerMix*=gain
    }
  }

  sample(f:StageFrame) {
    this.focus=this.rigFocus=this.mix=this.phase=this.id=this.weight=this.accent=0
    this.direction=this.transition=1
    this.route=Relay.wall
    this.attacks=this.second=undefined
    this.cursor=this.period=this.position=this.length=this.seed=0
    this.partnerMix=0
    this.partner=this.ahead=false
    this.cutSeed=0
    this.cutDirection=1
    if(f.pattern===0||!f.led||f.blackout>=1||f.cinema===Scene.classic||f.strikeStyle||
        f.screenRoute>1||f.coreMedia||f.petalMedia||f.leftMedia||f.rightMedia||/[1-9]/.test(f.routing))return
    const forced=f.cinema>0
    if(!forced&&(f.pattern===1||f.screenRoute||f.pinned))return
    const take=forced?undefined:f.take
    const id=forced?f.cinema:take?.id??0
    if(!isStory(id)&&!isMotif(id))return
    const still=f.motion<1,calm=f.steady||still,motif=isMotif(id)
    const length=take?.span??(f.cinemaLength?16*f.cinemaLength:lengthOf(id))
    const pos=take?Math.max(0,f.sectionBeat-take.start):f.beat%length
    const end=length-pos
    const loop=forced&&!motif&&id!==Scene.strings&&!still
    const prev=f.pictureBefore?take?.before:undefined
    const next=f.pictureAfter?take?.after:undefined
    const incoming=prev?Math.min(prev.span*.34,join(length,id,calm)):loop?join(length,id,calm):0
    const outgoing=next?Math.min(length*.34,join(next.span,next.id,calm)):loop?incoming:0
    // Introduce part of the next image on the pickup. The unlit tail of
    // a projectile needs a longer overlap than a slow scenic shot.
    const approach=(a:number,b:number)=>a===Scene.lance?.65:isMotif(b)?.55:.28
    const head=prev?incoming*approach(prev.id,id):0
    const anticip=next?outgoing*approach(id,next.id):0
    const entrance=forced||prev?1:fade(pos/Math.min(length*.36,motif?.72:1.7))
    const exit=forced||next?1:fade(end/Math.min(length*.36,2))
    // Only a real gap or an operator cut gives control to the house layers.
    // The last beat of a build draws in the wings, never the entire image.
    this.focus=this.mix=entrance*exit
    this.id=id
    this.length=length
    this.position=pos
    this.seed=take?.seed??f.songKey+id*37
    this.direction=take?.direction??1
    // An automatic geometric study can span several drops. Give it a
    // beat-locked motor independent of the shot length and the crossfade.
    // Both decoders sample the same motor on either side of a splice.
    this.phase=still?.5:take?.cycle?(f.beat/take.cycle)%1:phaseAt(pos,length,outgoing-anticip,head)
    this.weight=calm?0:clamp(Math.max(f.kick,.56*f.snare,.22*f.note))
    if(id===Scene.strings&&!still){
      this.cursor=f.cursor
      this.period=f.spb
      this.attacks=f.attacks
    }
    this.ahead=!!next&&end<anticip
    if(pos<incoming-head||this.ahead){
      const cue=this.ahead?next:prev
      const other=cue?.id??id,span=cue?.span??length
      this.transition=this.ahead?1-clamp((anticip-end)/outgoing):clamp((pos+head)/incoming)
      this.cutSeed=this.ahead?next!.seed:this.seed
      this.cutDirection=this.ahead?next!.direction:this.direction
      const strings=other===Scene.strings&&!still
      this.second={
        id:other,direction:cue?.direction??this.direction,
        phase:still?.5:cue?.cycle?(f.beat/cue.cycle)%1:
          this.ahead?phaseAt(-end,span,0,anticip):phaseAt(span+pos,span,incoming-head),
        weight:this.weight,attacks:strings?f.attacks:undefined,
        cursor:strings?f.cursor:0,period:strings?f.spb:0
      }
    }
    const adaptive=take?.adaptive
    const marked=!!take&&f.drop>=0&&f.drop<4*f.spb&&f.section!=='drop'
    const route=f.cinemaRoute||(marked?2+(f.songKey+f.dropIndex*3)%8:take?.route)||(motif?2+this.seed%8:Relay.wall)
    this.route=calm?Relay.wall:route
    const split=this.route>Relay.wall
    const attack=marked?1-fade(f.drop/(4*f.spb)):f.section==='drop'&&f.sectionBeat<2?1-fade(f.sectionBeat/2):0
    const level=motif?1:f.cinemaRoute?.82:f.section==='drop'?.74:f.section==='build'?.44+.37*f.build:.55
    if(split){
      // The first beat of a Drop belongs to its physical banks immediately.
      // Hold the background image through this accent, then open source B.
      this.accent=level*(marked?attack:Math.max(attack,fade(pos/.85)*fade(end/.96)))
      const back=this.accent*fade((pos+head-incoming)/.98)*fade((end-anticip)/1.26)
      if((!adaptive||f.cinemaRoute)&&!this.second&&back>.001&&
          (motif||marked||f.cinemaRoute||f.section==='drop'||f.build>.4)){
        const variant=motif?(id-Scene.shutter+5+this.seed%5)%12:this.seed%12
        this.partnerMix=back
        this.partner=true
        const source=take?.punctuation
        this.second={id:source&&source!==id?source:Scene.shutter+variant,phase:(pos%8)/8,direction:-this.direction,
          weight:this.weight*.65,cursor:0,period:0}
      }
    }
    const emphasis=motif?.73:0
    const adjacent=!this.partner&&isMotif(this.second?.id??0)?.73:0
    const stage=adjacent+(emphasis-adjacent)*fade(this.transition)
    this.rigFocus=calm?this.focus:this.focus*(1-Math.max(this.accent*.75,attack*.86,stage))
    if(adaptive&&!calm)this.rigFocus*=1-.87*fade((f.drive-.35)/.42)
  }
}
