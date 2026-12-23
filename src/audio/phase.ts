import type { Accents } from './types.ts'

// The narrow phase histogram can lock to one steady phrase of a performance
// whose tempo breathes. Only reconsider that choice when strong, regularly
// spaced kicks support a different straight grid across most of the song.
export function stabilizeGrid(grid:{bpm:number;offset:number},kick:readonly number[],duration:number) {
  const period=60/grid.bpm
  if(kick.length<48||duration<24*period)return grid
  const beats:number[]=[],times:number[]=[]
  let hits=0,consecutive=0
  for(let i=0;i<kick.length;i+=2){
    if(kick[i+1]<.44)continue
    hits++
    const n=times.length
    if(!n){beats.push(0);times.push(kick[i]);continue}
    const distance=(kick[i]-times[n-1])/period
    const gap=Math.round(distance)
    if(gap>16)return grid
    // Skip flams, syncopated pickups and subdivisions, keeping their
    // original timestamps in the separate accent stream.
    if(gap<1||Math.abs(gap-distance)>.08+.012*gap)continue
    if(gap===1)consecutive++
    beats.push(beats[n-1]+gap)
    times.push(kick[i])
  }
  const n=times.length
  if(n<24||n<hits*.73||n<duration/period*.56||consecutive<n*.7||
    times[n-1]-times[0]<duration*.73)return grid
  const x=beats.reduce((sum,b)=>sum+b,0)/n,y=times.reduce((sum,t)=>sum+t,0)/n
  let xx=0,xy=0
  for(let i=0;i<n;i++){
    xx+=(beats[i]-x)**2
    xy+=(beats[i]-x)*(times[i]-y)
  }
  const fitted=xy/xx,origin=y-x*fitted,bpm=60/fitted
  if(bpm<70||bpm>180||Math.abs(fitted/period-1)>.023)return grid
  // A constant half-beat displacement can be deliberate syncopation.
  // Require substantial accumulated drift, not just a different phase.
  if(Math.abs(fitted/period-1)*beats[n-1]<.23)return grid
  let was=0,now=0
  for(let i=0;i<n;i++){
    const p=(times[i]-grid.offset)/period
    if(Math.abs(p-Math.round(p))<=.15)was++
    if(Math.abs((times[i]-origin)/fitted-beats[i])<=.15)now++
  }
  // No change for a stable grid, sparse rhythms, a tempo change or ties.
  if(now<n*.93||now-was<n*.12)return grid
  const offset=origin+Math.round((Math.min(times[0],grid.offset)-origin)/fitted)*fitted
  return {bpm,offset:Math.max(0,offset)}
}

// A soft timing map for continuous movement. Attack and drop times remain
// on the sample clock, even for syncopation. No processing runs per frame
// except interpolation between the two surrounding anchors.
export function rhythmMap(bpm:number,offset:number,duration:number,accents?:Accents) {
  if(!accents || !Number.isFinite(bpm) || bpm<30 || bpm>360 || !(duration>0))return
  const spb=60/bpm, count=Math.ceil((duration-offset)/spb)+2
  if(count<4||count>50000)return
  const value=new Float64Array(count), weight=new Float64Array(count)
  // Do not let a snare flam count as two votes, or an eighth-note pickup
  // set the downbeat. Prefer the kick when both are close to the same beat.
  for(const [hits,priority] of [[accents.kick,1],[accents.snare,.79]] as const){
    for(let j=0;j<hits.length;j+=2){
      const position=(hits[j]-offset)/spb
      const k=Math.round(position), shift=position-k
      if(k<0 || k>=count || Math.abs(shift)>.16 || hits[j+1]<.34)continue
      const vote=priority*hits[j+1]*(1-1.7*Math.abs(shift))
      if(vote>weight[k]){value[k]=shift;weight[k]=vote}
    }
  }
  const target=new Float64Array(count)
  let active=false
  for(let k=0;k<count;k++){
    const votes:number[]=[]
    const from=Math.max(0,k-4),to=Math.min(count,k+5)
    for(let i=from;i<to;i++)if(weight[i])votes.push(value[i])
    if(votes.length<3)continue
    const median=votes.sort((a,b)=>a-b)[votes.length>>1]
    let found=0, sum=0, total=0
    for(let i=from;i<to;i++){
      const delta=Math.abs(value[i]-median)
      if(!weight[i] || delta>.064)continue
      const w=weight[i]*(5-Math.abs(k-i))*(1-9*delta)
      sum+=w*value[i]
      total+=w
      found++
    }
    if(found>=3 && found*2>votes.length && total>1.25){
      target[k]=sum/total
      if(Math.abs(target[k])>.003)active=true
    }
  }
  if(!active)return
  const result=new Array<number>(count)
  for(let k=0;k<count;k++){
    // Ramps back to the base grid during rests. Limiting the slope keeps
    // movement monotonic even where neighbouring phrases disagree.
    const v=(target[k]*2+(target[k-1]??target[k])+(target[k+1]??target[k]))*.25
    const prev=result[k-1]??0
    result[k]=Math.min(prev+.043,Math.max(prev-.043,v))
  }
  return result
}

// Invert the measured beat positions directly in constant time. Each
// correction is less than one beat, so at most one neighbour is needed.
export function musicalBeat(position:number,map?:readonly number[]){
  if(!map||position<=0)return Math.max(0,position)
  const nearest=Math.round(position)
  const k=position<nearest+(map[nearest]??0)?nearest-1:nearest
  const a=k+(map[k]??0), b=k+1+(map[k+1]??0)
  return Math.max(0,k+(position-a)/(b-a))
}
