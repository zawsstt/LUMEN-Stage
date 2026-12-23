import { scores } from '../audio/catalog.ts'
import { Step } from '../audio/step.ts'
import type { Accents, Track } from '../audio/types.ts'

const scoreParts = new Map<string,Accents>()
function part(track:Track):Accents|undefined {
  if (track.accents) return track.accents
  const ready=scoreParts.get(track.id)
  if (ready)return ready
  const song=scores.find(s=>s.id===track.id)
  if (!song)return
  const hits:Accents={kick:[],snare:[],hat:[],note:[]}
  const step=new Step()
  for(let i=0;i<song.bars*16;i++){
    const t=i*15/song.bpm+track.offset
    step.read(song,i)
    if(step.kick)hits.kick.push(t,1)
    if(step.roll||step.backbeat||step.fill)
      hits.snare.push(t,step.backbeat?1:step.roll?.51+.49*step.progress:.68)
    if(step.open||step.closed||step.crash)
      hits.hat.push(t,step.crash?1:step.open?.9:.58)
    if(step.hook>=0)hits.note.push(t,step.hook)
  }
  scoreParts.set(track.id,hits)
  return hits
}

// Last attack at the audible time. Binary search ensures a skipped frame, seek
// or restored A/B snapshot produces the same point in each dimmer envelope.
function latest(times:number[],t:number) {
  let a=0,b=times.length/2
  while(a<b) {
    const m=(a+b)>>>1
    if(times[m*2]<=t+1e-7)a=m+1
    else b=m
  }
  return (a-1)*2
}
function decay(age:number,width:number) {
  const x=Math.max(0,1-Math.max(0,age)/width)
  return x*x*(3-2*x)
}
export class Pulse {
  attacks?:Accents
  kick=0;snare=0;hat=0;note=0;pitch=0
  noteIndex=0;snareIndex=0;hitIndex=0
  kickAge=100;snareAge=100;hatAge=100;noteAge=100;nextKick=100;nextSnare=100
  read(track:Track,t:number){
    const hits=this.attacks=part(track)
    if(!hits) {
      this.kick=this.snare=this.hat=this.note=this.pitch=0
      this.noteIndex=this.snareIndex=this.hitIndex=0
      this.kickAge=this.snareAge=this.hatAge=this.noteAge=this.nextKick=this.nextSnare=100
      return
    }
    const k=latest(hits.kick,t),s=latest(hits.snare,t),h=latest(hits.hat,t),n=latest(hits.note,t)
    const spb=60/track.bpm
    this.kickAge=k<0?100:Math.max(0,t-hits.kick[k])
    this.snareAge=s<0?100:Math.max(0,t-hits.snare[s])
    this.hatAge=h<0?100:Math.max(0,t-hits.hat[h])
    this.noteAge=n<0?100:Math.max(0,t-hits.note[n])
    this.nextKick=k+2<hits.kick.length?hits.kick[k+2]-t:100
    this.nextSnare=s+2<hits.snare.length?hits.snare[s+2]-t:100
    this.kick=k<0?0:decay(t-hits.kick[k],spb*.52)*hits.kick[k+1]
    this.snare=s<0?0:decay(t-hits.snare[s],spb*.43)*hits.snare[s+1]
    this.hat=h<0?0:decay(t-hits.hat[h],spb*.29)*hits.hat[h+1]
    this.note=n<0?0:decay(t-hits.note[n],spb*.8)
    this.pitch=n<0?0:hits.note[n+1]
    this.noteIndex=n/2
    this.snareIndex=s/2
    this.hitIndex=k/2
  }
}
