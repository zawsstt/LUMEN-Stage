import type { Track } from '../audio/types.ts'
import type { Cue } from '../debug/host.ts'

// A single score supplies the response times for both the lights and sound.
export const flameReplyBeats=4, shellReplyBeats=16
export type Audition={flame:boolean;co2:boolean;triggers:ReadonlySet<Cue>}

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
  const spb=60/track.bpm
  for(const mark of track.drops){
    if(mark.score===0)continue
    if(crossed(previous,cursor,mark.t))sounds.cheer=sounds.flame=sounds.co2=true
    if(crossed(previous,cursor,mark.t+flameReplyBeats*spb))sounds.flame=true
    if(mark.fireworks&&(crossed(previous,cursor,mark.t,1)||crossed(previous,cursor,mark.t+shellReplyBeats*spb,1)))
      sounds.firework=true
  }
  return sounds
}
