import type { Track } from '../audio/types.ts'
import type { Cue } from '../debug/host.ts'

// A single score supplies the response times for both the lights and sound.
export const flameReplyBeats=4, shellReplyBeats=16
export type Audition={flame:boolean;co2:boolean;triggers:ReadonlySet<Cue>}

// Keep the shell, its cue sound and the available sky on one timeline.
// Short drops resolve with the first burst, without a stray reply in a verse.
export function shellWindow(track:Track,index:number){
  const t=track.drops[index].t,spb=60/track.bpm
  const section=track.sections.findLastIndex(s=>s.t<=t+1e-6)
  const boundary=track.sections[section]?.type==='drop'?track.sections[section+1]?.t:undefined
  const prev=track.drops[index-1],next=track.drops[index+1]
  const rise=prev?Math.min(1.85,Math.max(0,t-prev.t)*.35):1.85
  const lead=next?.fireworks&&next.score?Math.min(1.85,(next.t-t)*.35):0
  const end=Math.min(boundary??track.duration,(next?.t??track.duration)-lead)
  const total=Math.max(0,end-t)
  const answer=shellReplyBeats*spb
  const fireRoom=Math.max(0,Math.min(boundary??track.duration,next?.t??track.duration)-t)
  const flame=fireRoom>=(flameReplyBeats+.5)*spb?flameReplyBeats*spb:Infinity
  return {section:Math.max(0,section),total,rise,fireRoom,flame,reply:total>=answer+2*spb?answer:Infinity}
}

function crossed(previous:number,cursor:number,at:number,limit=.5) {
  return previous<at && cursor>=at && cursor-at<limit
}

// Only a rising edge on the audible timeline may launch a sound. Seeking,
// resuming and returning from a hidden tab establish a new baseline. Manual
// triggers are consumed by the desk in one frame and can coincide with a hit.
export function cueSounds(track:Track,previous:number,cursor:number,triggers?:ReadonlySet<Cue>) {
  const drop=!!triggers?.has('drop')
  const sounds={
    cheer:drop, flame:drop||!!triggers?.has('flame'), co2:drop||!!triggers?.has('co2'),
    firework:drop||!!triggers?.has('single')||!!triggers?.has('salvo')
  }
  if(previous<0||cursor<=previous)return sounds
  for(const [i,mark] of track.drops.entries()){
    if(mark.score===0)continue
    if(crossed(previous,cursor,mark.t))sounds.cheer=sounds.flame=sounds.co2=true
    if(cursor<mark.t||previous>=mark.t+shellReplyBeats*60/track.bpm)continue
    const window=shellWindow(track,i)
    if(crossed(previous,cursor,mark.t+window.flame))sounds.flame=true
    if(mark.fireworks&&(crossed(previous,cursor,mark.t,1)||crossed(previous,cursor,mark.t+window.reply,1)))
      sounds.firework=true
  }
  return sounds
}
