import type { Accents, BarCue, Track, ShellForm } from '../audio/types.ts'
import type { State } from '../config/runtime.ts'
import { config, daylight } from '../config/runtime.ts'
import { musicalBeat } from '../audio/phase.ts'
import { ScreenScore,type Take } from './phrases.ts'
import { Pulse } from './pulse.ts'
import { flameReplyBeats, shellWindow } from './cueSound.ts'

export const clamp = (x:number, a=0, b=1) => Math.max(a,Math.min(b,x))
export type Levels = {low:number;mid:number;high:number;mic:number}
export const silent = { low:0, mid:0, high:0, mic:0 }
export function random(seed:number) {
  return () => {
    seed = Math.imul(seed,1664525)+1013904223 | 0
    return (seed >>> 0) / 4294967296
  }
}

export class Director {
  private state = {...config.defaults}
  private pulse = new Pulse()
  private screens = new ScreenScore()
  frame = {
    time:0, cursor:0, attacks:undefined as Accents|undefined, beat:0, bar:1, section:'intro', look:'L00', energy:0, kick:0, build:0,
    songKey:0, drive:0, surge:0, sectionIndex:0, dropIndex:0, pinned:false, sectionEnergy:0,
    pictureBefore:false, pictureAfter:false, take:undefined as Take|undefined,
    barCues:null as BarCue[]|null,
    sectionBeat:0, progress:0, remaining:0, snare:0, hat:0, note:0, pitch:0,
    noteIndex:0, hitIndex:0, snareIndex:0, mic:0, spb:0,
    kickAge:100,snareAge:100,hatAge:100,noteAge:100,nextKick:100,nextSnare:100,
    low:0, mid:0, high:0, artist:'', motion:1, steady:false,
    burst:100, single:false, fire:100, steam:100, drop:100, paper:100, blackout:0, gather:0,
    burstForm:undefined as ShellForm|undefined, burstIndex:0, burstSection:0, burstDuration:3.7, burstStrength:1, burstRise:1.85,
  }

  // The same clock and score determine all action ages. Seeking into a shot
  // reconstructs the ascent, spark trails and smoke without re-simulating a loop.
  cue(base:State, track:Track, t:number, time:number, levels:Levels, inShow:boolean, fade=1) {
    const f=this.frame, spb=60/track.bpm, position=Math.max(0,(t-track.offset)/spb)
    const beat=musicalBeat(position,track.rhythm)
    const i=Math.max(0,track.sections.findLastIndex(v=>v.t<=t))
    const section=track.sections[i], next=track.sections[i+1]
    f.sectionIndex=i
    f.sectionEnergy=section.e
    f.pinned=!!section.pinned
    f.dropIndex=Math.max(0,track.drops.findLastIndex(v=>v.t<=t+1e-6))
    const progress=clamp((t-section.t)/Math.max(.01,(next?.t ?? track.duration)-section.t))
    let drop=100, burst=100, chorus=100, downbeat=-1
    f.single=false
    f.burstForm=undefined
    f.burstIndex=f.burstSection=0
    f.burstDuration=3.7
    f.burstRise=1.85
    f.burstStrength=1
    if(inShow) for(const [index,mark] of track.drops.entries()) {
      const age=t-mark.t
      if(mark.score===0){if(age>=0)chorus=Math.min(chorus,age);continue}
      if(age>=0 && age<drop){drop=age;downbeat=index}
      if(mark.fireworks && age>=-1.85 && age<burst) {
        // A second, isolated shell punctuates the end of the first four bars.
        const window=shellWindow(track,index)
        if(age< -window.rise)continue
        const follow=age-window.reply
        f.single=follow>=-1.85
        burst=f.single?follow:age
        f.burstForm=mark.form
        f.burstIndex=index
        f.burstSection=window.section
        f.burstStrength=clamp(mark.score)
        f.burstRise=f.single?1.85:window.rise
        const room=f.single?window.total-window.reply:Math.min(window.total,window.reply-1.85)
        f.burstDuration=clamp(room,0,3.7)
      }
    }
    f.burst=burst
    f.drop=drop
    // One flame answer per drop. Later bars belong to the LED image.
    const reply=flameReplyBeats*spb
    const window=downbeat>=0&&drop<Math.max(2.35,reply*2)?shellWindow(track,downbeat):undefined
    f.fire=window&&drop<window.fireRoom&&drop<reply*2?
      drop<reply?drop:drop>=window.flame?drop-reply:100:100
    f.steam=window&&drop<window.fireRoom?drop:100
    f.paper=Math.min(chorus,drop)
    f.beat=beat; f.bar=Math.floor(beat/4)+1
    f.time=time
    f.cursor=t
    f.build=section.type==='build'?progress:0
    f.progress=progress
    f.spb=spb
    // Evaluate both ends in the same musical coordinates as the cursor.
    // Blending back to a straight grid near a cut can shift a moving subject
    // by an entire frame, even when the attack itself was sample-accurate.
    const end=next?.t??track.duration
    if(track.rhythm){
      const first=musicalBeat((section.t-track.offset)/spb,track.rhythm)
      const last=musicalBeat((end-track.offset)/spb,track.rhythm)
      // A measured hit can miss the smoothed beat by a few milliseconds.
      // Resolve a near-integer cut to that beat over the adjacent half
      // beat, keeping the operator's exact timestamp and a constant length.
      const span=last-first, elapsed=Math.max(0,beat-first)
      const begin=span>=1&&Math.abs(first-Math.round(first))<.04?Math.round(first)-first:0
      const finish=span>=1&&Math.abs(last-Math.round(last))<.04?Math.round(last)-last:0
      const length=span+finish-begin
      f.sectionBeat=clamp(elapsed-begin*clamp(elapsed*2)+finish*clamp(1-(last-beat)*2),0,length)
      f.remaining=length-f.sectionBeat
    }else{
      f.sectionBeat=section.t===0?position:Math.max(0,(t-section.t)/spb)
      f.remaining=Math.max(0,(end-t)/spb)
    }
    f.section=section.type
    const screen=this.screens.read(track,i,f.sectionBeat,base,t)
    f.songKey=screen.key
    f.drive=inShow&&!f.pinned?screen.drive:0
    f.surge=f.drive>=.35?screen.surge:0
    // Resolve against the destination section even during the ascent.
    // Keep the score's manual form, enable switch and firing time intact.
    if(burst<100&&f.burstSection===screen.rings&&!track.sections[screen.rings].pinned&&!base.cinema)
      f.burstForm??='rings'
    f.take=inShow?screen.take:undefined
    f.pictureBefore=inShow&&screen.from
    f.pictureAfter=inShow&&screen.into
    f.look=inShow?section.look:'L00'
    f.artist=track.id.startsWith('local-')?'LUMEN':track.artist
    f.low=clamp(levels.low+levels.mic*.6); f.high=levels.high; f.mid=levels.mid
    f.energy=clamp(section.e*.86+f.low*.14+levels.mic*.55+f.build*.12)
    this.pulse.read(track,t)
    Object.assign(f,this.pulse)
    if(!inShow)f.kick=f.hat=f.snare=f.note=0
    f.mic=levels.mic
    const s=Object.assign(this.state,base)
    s.hour=(base.hour+(base.cycle>0?time*24/base.cycle:0))%24
    s.day=daylight(config.curve,s.hour)
    s.fog*=1+f.low*.1
    // The last beat draws the rig back to the oculus. A transport fade is
    // independent and is still allowed to extinguish every circuit.
    const pull=section.type==='build' && next?.type==='drop'?clamp(1-f.remaining):0
    f.gather=pull*pull*(3-2*pull)
    f.blackout=1-fade
    this.light(s,levels)
    if(inShow&&section.visual&&!section.pinned&&section.look===section.visual.look){
      // The song supplies the motif, independent of its palette. Keep the
      // live Look's intensities and read the current editable pattern.
      s.pattern=config.looks[section.visual.motif]?.pattern??s.pattern
      f.barCues=section.visual.bars
    }
    return s
  }
  light(s:State,levels:Levels){
    const f=this.frame
    f.barCues=null
    Object.assign(s,config.looks[f.look])
    const power=(1-f.blackout)*(.69+f.energy*.39+levels.mic*.35)
    s.led*=power*(.91+f.kick*.1+levels.mid*.13)
    s.beam*=power*(1+f.build*.45)*(1-f.gather)
    s.laser*=power*(f.section==='breakdown'?.42:1)*(1-f.gather)
    const barHit=f.section==='drop' && f.sectionBeat%4<.55
    s.flash*=clamp(Math.exp(-6*f.drop)+(barHit?f.kick*.52:0)+levels.mic*.35)*(1-f.blackout)
    // Meter the musical phrase, not the instantaneous white-light cue.
    s.exposure*=s.autoExposure?1/(.84+.17*f.energy+.18*s.day):1
    return s
  }

  // Deliberately downstream of all controls. Only the per-frame copy is touched.
  protect(s:State) {
    const f=this.frame
    f.motion=s.reduceMotion?.15:1; f.steady=s.reduceFlash
    if(s.reduceFlash||s.reduceMotion)f.surge=0
    s.laserHeight=Math.max(5,s.laserHeight)
    if(s.reduceFlash){
      s.flash=0; s.strobePeak=0; f.kick*=.07; f.low*=.35; f.hat=f.snare=f.note=f.mic=0
      s.fireworks*=.25; s.flame*=.38
      s.led=Math.min(s.led,1); s.beam=Math.min(s.beam,.72)
      s.laser=Math.min(s.laser,.55); s.bloom=Math.min(s.bloom,.32)
      s.exposure=Math.min(1,s.exposure)
    }
    if(s.reduceMotion) {
      s.shake=0; s.jump*=.08; s.sway*=.15; s.speed*=.32
      s.wind*=.15; s.rain*=.25
    }
  }
}
export type Frame = Director['frame']
