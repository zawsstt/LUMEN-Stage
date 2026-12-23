import type { Accents } from '../audio/types.ts'
import type { State } from '../config/runtime.ts'
import type { Change, Overrides } from '../debug/overrides.ts'
import type { Frame } from '../engine/director.ts'
import type { StageFrame } from './index.ts'

export const Scene={idle:0,dragon:1,lance:2,moon:3,orbit:4,peaks:5,cranes:6,strings:7,classic:8} as const
export function sceneId(name:string|null):number{
  return name&&Object.hasOwn(Scene,name)?Scene[name as keyof typeof Scene]:Scene.idle
}
export const sceneName=(id:number)=>Object.keys(Scene).find(key=>sceneId(key)===id)
const {dragon,lance,moon,orbit,peaks,cranes,strings}=Scene
const soft=[moon,peaks,cranes,orbit]
const lead=[dragon,lance,orbit,cranes]
const opening=[orbit,strings,peaks,moon,cranes]
const arrival=[lance,dragon,strings,lance,orbit]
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

// A take is a 16-beat moving image with a beginning, a crossing and a
// resolution. Leave whole phrases for the house lighting and the original
// panel programs. These are score positions, never accumulated frame timers.
export class Program {
  id=0
  phase=0
  mix=0
  direction=1
  weight=0
  cursor=0
  period=0
  attacks?:Accents
  loop=false
  sample(f:StageFrame) {
    this.mix=this.phase=this.id=this.weight=0
    this.direction=1
    this.attacks=undefined
    this.cursor=this.period=0
    this.loop=false
    if(f.pattern===0||!f.led||f.blackout>=1||f.cinema>=Scene.classic||f.strikeStyle||
        f.screenRoute>1||f.coreMedia||f.petalMedia||f.leftMedia||f.rightMedia||/[1-9]/.test(f.routing))return
    const forced=f.cinema>0
    if(!forced && (f.pattern===1||f.screenRoute||f.pinned))return
    const beat=f.sectionBeat, key=f.songKey, section=f.section
    const voiceAt=(start:number)=>f.barCues?.[Math.floor(start/4)]?.voice
    let start=0,length=16,id=0
    if(forced){
      id=f.cinema
      this.loop=id!==strings
      start=beat-(f.beat%16)
    }else if(section==='drop'){
      // The initial hit belongs to the full rig. A long motif enters after
      // the shells, gas and front wash have cleared the central disk.
      const group=Math.floor(beat/32), within=beat%32
      start=group*32+(group%2?0:8)
      if(beat<start||within>=start-group*32+16)return
      const voice=voiceAt(start)
      const family=key+f.dropIndex+(voice==='note'?3:voice==='snare'?1:0)
      id=lead[(family+group)%4]
    }else if(section==='build'){
      // The two terms come from separate time differences. At an exact
      // 8/24-beat cut their sum can round either side on successive frames.
      const total=Math.round((f.sectionBeat+f.remaining)*1e6)/1e6
      if(total<8)return
      const first=total>=24 && beat<total-16
      const voice=voiceAt(0)
      const variation=key+Math.max(0,f.sectionIndex-1)+(voice==='note'?1:voice==='snare'?2:0)
      const index=variation%opening.length
      // Retain a breath between the two images. Very short builds only
      // have room for one complete approach and arrival.
      id=first?opening[index]:arrival[index]
      start=first?0:Math.max(0,total-16)
      length=first?total-16:Math.min(16,total)
    }else if(section==='intro'){
      if(beat<16)return
      start=16
      id=soft[key%4]
    }else if(section==='breakdown'||section==='verse'){
      const group=Math.floor(beat/16)
      if(group%3===2)return
      start=group*16
      const voice=voiceAt(start)
      const choice=key+f.sectionIndex+group+(voice==='note'?1:0)
      // Select from fixed phrase features. Never let instantaneous bass
      // or the microphone replace an image midway across the wall.
      if(section==='verse' && group===0 && f.attacks && (voice==='note'||choice%4===0))id=strings
      else id=section==='verse'&&group===1&&f.sectionEnergy>.58?lead[(choice+2)%4]:soft[choice%4]
    }
    if(!id)return
    const position=beat-start
    // Avoid showing only half a journey if a short section interrupts
    // the usual sixteen-beat window. A fragment leaves the desk in charge.
    if(!forced){
      length=Math.min(length,position+f.remaining)
      if(length<7.999)return
    }
    const end=length-position
    const blend=forced?1:fade(position/1.55)*fade(end/1.8)
    if(blend<=0)return
    this.id=id
    const still=f.motion<1
    this.phase=still?.5:position/length
    this.direction=id===lance||id===strings||forced?1:((key+f.dropIndex)%2===0?1:-1)
    if(id===strings && !still) {
      this.cursor=f.cursor
      this.period=f.spb
      this.attacks=f.attacks
    }
    this.mix=blend*(1-f.gather)
    this.weight=f.steady||still?0:Math.min(1,Math.max(f.kick,.56*f.snare,.22*f.note))
  }
}
