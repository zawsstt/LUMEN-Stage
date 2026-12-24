import type { Track,Staging } from '../audio/types.ts'

export const stagingFor=(drive:number):Staging=>drive>=.7?'sweep':drive>=.35?'mixed':'scenic'
export function stagingDrive(track:Track){
  if(!track.id.startsWith('local-')||!track.accents)return 0
  switch(track.staging){
    case 'sweep':return .92
    case 'mixed':return .52
    case 'scenic':return .16
    default:return trackDrive(track)
  }
}

const unit=(v:number)=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0
const strength=(v:number)=>unit((v-.12)/.45)

// A bass return opens a moving fan, never a new picture or a pyro cue.
// Require a quiet gap and a run of confirmed attacks. A regular backbeat,
// a lone pickup or a single loud note in a breakdown cannot open the fan.
export function bassReturns(track:Track) {
  const k=track.accents?.kick??[],starts:number[]=[],hits:number[]=[]
  for(let i=0;i+1<k.length;i+=2){
    if(k[i+1]<.45||!(k[i]>=0&&k[i]<track.duration)||k[i]-(hits.at(-1)??-1)<.08)continue
    hits.push(k[i])
    const n=hits.length-4
    if(n<0)continue
    const t=hits[n]
    if(t-(hits[n-1]??0)<.72||hits[n+1]-t>.66||hits[n+2]-t>.96||hits[n+3]-t>1.42)continue
    // Resolve the bass filter's attack delay against a nearby full-band
    // downbeat. Do not quantize the other returns onto the tempo grid.
    const mark=track.drops.find(d=>d.score>0&&Math.abs(d.t-t)<.075)
    starts.push(mark?.t??t)
  }
  return starts
}

export function surgeAt(starts:number[],t:number,bpm:number) {
  let low=0,high=starts.length
  while(low<high){
    const mid=(low+high)>>>1
    if(starts[mid]<=t)low=mid+1
    else high=mid
  }
  if(!low)return 0
  const envelope=unit(1-(t-starts[low-1])/Math.min(.8,Math.max(.45,96/bpm)))
  return envelope*envelope*(3-2*envelope)
}

// Read once when assembling the show. Measure in seconds so the same attacks
// keep their pace when the beat tracker chooses the half-time grid.
export function trackDrive(track:Track):number{
  const {duration,sections,accents}=track
  if(!(duration>0&&Number.isFinite(duration)))return 0
  let energy=0,crests=0
  for(let i=0;i<sections.length;i++){
    const s=sections[i]
    const span=unit(((sections[i+1]?.t??duration)-s.t)/duration)
    energy+=span*unit(s.e)
    if(s.type==='drop')crests+=span*unit((s.e-.6)/.25)
  }
  const body=unit((energy-.34)/.37),tempo=unit((track.bpm-92)/72)
  if(!accents){
    // Authored sets carry genres and scored drops instead of an attack list.
    // Never infer a dance set from a fast BPM or unsupported metadata alone.
    const genre=/\b(techno|big room|bass house)\b/i.test(track.genre)?.5:
      /\b(house|progressive|future bass)\b/i.test(track.genre)?.3:0
    const structure=unit(crests/.32)*unit(track.drops.length/2)*body
    return unit(.18*body+.08*tempo+genre*structure)
  }

  const {kick,snare,hat}=accents
  let count=0,weight=0,flow=0,regular=0,returns=0
  let previous=-Infinity,previousWeight=0,interval=0,run=0,start=0
  for(let i=0;i+1<kick.length;i+=2){
    const t=kick[i],w=unit((kick[i+1]-.18)/.5)
    if(!(t>=0&&t<duration)||!w||t-previous<.08)continue
    const gap=t-previous
    // A driving run needs consecutive close attacks. Long rests and a
    // regular but slow half-note part should not score as a steady beat.
    const close=unit((.68-gap)/.26)*Math.min(w,previousWeight)
    flow+=close
    if(count>1)regular+=close*unit(1-Math.abs(gap-interval)/.09)
    // Require four closely spaced hits following an actual bass gap.
    // Isolated pickups and single fills do not earn a repeated-peak bonus.
    if(count&&gap>.8){start=t;run=1}
    else if(run){
      run++
      if(run===4){
        returns+=unit((1.46-(t-start))/.38)
        run=0
      }
    }
    count++
    weight+=w
    previous=t
    previousWeight=w
    interval=gap
  }
  if(!count)return 0
  function rate(events:number[]){
    let sum=0
    for(let i=0;i+1<events.length;i+=2)
      if(events[i]>=0&&events[i]<duration)sum+=strength(events[i+1])
    return sum/duration
  }
  const density=weight/duration
  const support=unit((.75*rate(snare)+.37*rate(hat))/1.75)
  const continuity=flow/count
  const bursts=unit((returns-1)/3)*unit(returns*12/duration)*unit((continuity-.4)/.45)
  const drive=.30*unit((density-.4)/1.5)+.25*continuity+.09*regular/count+
    .12*support+.14*body+.10*tempo+.18*bursts
  // A brief fill or a busy line made of weak bass notes is insufficient.
  const evidence=unit(weight/10)*unit(density/.9)*unit(weight/count/.75)*(.62+.38*unit(body+support))
  return unit(drive*evidence)
}

// A change of material in a rest must not read as an extra downbeat.
// Test both sides of the join, including the pickup of the next phrase.
export function quietRelease(track:Track,index:number){
  const a=track.accents,at=track.sections[index]?.t
  if(!a||at==null||track.sections[index-1]?.type!=='drop'||track.sections[index].type==='drop')return false
  const lead=Math.min(.52,Math.max(.32,36/track.bpm))
  const until=at+120/track.bpm
  if(track.drops.some(d=>d.t>=at-lead&&d.t<=until))return false
  for(const hits of [a.kick,a.snare,a.hat,a.note]){
    let lo=0,hi=hits.length>>1
    while(lo<hi){
      const i=(lo+hi)>>>1
      if(hits[i*2]<at-lead)lo=i+1
      else hi=i
    }
    for(let i=lo*2;i+1<hits.length&&hits[i]<=until;i+=2)
      if(hits===a.note||hits[i+1]>=.42)return false
  }
  return true
}
