import type { Levels } from './director.ts'

const clamp=(x:number,low:number,high:number)=>Math.min(high,Math.max(low,x))
const ease=(x:number)=>{const u=clamp(x,0,1);return u*u*(3-2*u)}

/** The audio cursor already estimates the sample reaching the speakers. Project
 * only the picture to the next presentation. A late callback, a hidden tab or
 * a slow asset upload must not add the entire stall to the cue position. */
export class PresentationClock {
  interval=1000/60
  automatic=0
  previousCursor=-1
  private last=-1
  private visual=0
  private adjustment=0
  reset(){
    this.interval=1000/60
    this.last=this.previousCursor=-1
    this.automatic=0
  }
  sample(cursor:number,duration:number,elapsed:number,work:number,offset:number,playing:boolean){
    if (!playing) {
      this.last=this.previousCursor=-1
      this.automatic=0
      return cursor
    }
    if(elapsed>3 && elapsed<=66)
      this.interval+=(elapsed-this.interval)*.16
    // A hard clamp would hold the first kick for 250 ms with a negative
    // trim, or jump past it with a positive one. Keep the first and last
    // attacks, then ease into the full trim without reversing the clock.
    const edge=Math.min(cursor,duration-cursor)
    this.automatic=clamp(this.interval-Math.max(0,work),2,40)*ease(edge/.14)
    const delta=(this.automatic+clamp(offset,-250,250)*ease((edge-.08)/.92))/1000
    const predicted=clamp(cursor+delta,0,duration)
    const continuous=this.last>=0 && cursor>=this.last && cursor-this.last<.25 && this.adjustment===offset
    // Avoid reversing a shutter when rAF delivery fluctuates. Explicit user
    // adjustments and seeks are applied on the first new frame.
    this.visual=continuous?Math.max(this.visual,predicted):predicted
    this.previousCursor=this.last
    this.last=cursor
    this.adjustment=offset
    return this.visual
  }
}

const bands=['low','mid','high','mic'] as const
export function followLevels(levels:Levels,measured:Levels,dt:number) {
  // Separate attack and decay. Percussion uses the score/onsets directly,
  // while the spectral layer follows dynamics without a second long attack.
  const attack=1-Math.exp(-dt/.013),release=1-Math.exp(-dt/.135)
  for (const key of bands) {
    const delta=measured[key]-levels[key]
    levels[key]+=delta*(delta>=0?attack:release)
  }
}
