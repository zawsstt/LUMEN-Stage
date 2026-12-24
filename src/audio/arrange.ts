import { rhythmMap } from './phase.ts'
import type { Accents, AudioSettings, Drop, Section, Track } from './types.ts'
import { moveMarker } from './markers.ts'
import { composeLights, phraseEnergy } from './lights.ts'

export interface Candidate {
  t: number
  rise: number
  confidence: number
  rank: number
}
export interface Analysis {
  bpm: number
  offset: number
  duration: number
  waveform: number[]
  candidates: Candidate[]
  loudest: number | null
  beatEnergy: number[]
  bass?: number[]
  air?: number[]
  accents?: Accents
}

// On a half-time grid, a short burst can have several kicks per beat.
// Require a quiet lead-in through the candidate beat, then two full beats
// of sustained energy and a run of strong low attacks. The wide-band edge
// can lead the low-frequency crest by a few tens of milliseconds.
function burstEdge(f:Analysis,index:number,beat:number,i:number) {
  const {bass,beatEnergy,accents}=f
  if(!bass||!accents)return
  const {kick,snare}=accents,start=kick[i]
  const level=Math.min(bass[index+1],bass[index+2],beatEnergy[index+1],beatEnergy[index+2])
  if(!(level>.4))return
  for(let k=index-2;k<=index;k++)
    if(!(Math.max(bass[k],beatEnergy[k])<level*.2))return
  let count=0,last=start
  for(let j=i;j<kick.length&&kick[j]<start+1.5*beat;j+=2){
    if(kick[j+1]<.55)continue
    if(kick[j]-last>.55*beat)return
    count++
    last=kick[j]
  }
  if(count<4||last-start<beat)return
  for(let j=0;j<snare.length;j+=2){
    if(snare[j]<start-.05)continue
    if(snare[j]>start+.025||snare[j+1]<.6||(j>0&&snare[j]-snare[j-2]<beat))return
    return Math.min(start,snare[j])
  }
}

// Four-beat energy windows can nominate the beat before the bass returns.
// Keep the original candidate unless a distinct restart confirms it.
function returningKick(f:Analysis,c:Candidate,beat:number) {
  const hits=f.accents?.kick, t=c.t
  if(!hits||c.rank<.6)return t
  const index=Math.round((t-f.offset)/beat)
  const regular=c.confidence>=.55&&c.rise>=.55&&f.beatEnergy[index-2]>.015&&f.beatEnergy[index-1]>.015
  const burst=c.confidence>=.45&&c.rise>.8
  if(!regular&&!burst)return t
  let i=0
  while(i<hits.length&&hits[i]<t-.35*beat)i+=2
  if(!i||i+5>=hits.length)return t
  const onset=hits[i]
  if(onset-hits[i-2]<2.5*beat||hits[i+1]<.65)return t
  if(burst&&Math.abs(onset-t-beat)<.15*beat){
    const edge=burstEdge(f,index,beat,i)
    if(edge!==undefined)return edge
  }
  // The regular pulse path still needs an audible build and three
  // consecutive downbeats. Isolated pickups and flams do not count.
  if(!regular||onset>t+beat)return t
  for(const j of [i+2,i+4]){
    if(hits[j+1]<.45||Math.abs(hits[j]-hits[j-2]-beat)>.14*beat)return t
  }
  return onset
}

/** Only this cheap pass runs on threshold edits. Candidates, tempo and structure
 * come from the worker. No PCM or file handle is needed to re-score the show. */
export function arrange(features: Analysis, settings: Pick<AudioSettings,'buildThreshold'|'dropThreshold'>, take=0) {
  const { bpm, offset, duration, waveform, candidates, loudest } = features
  const beat = 60/bpm
  const filtered = candidates.filter(c => c.confidence >= settings.buildThreshold)
  const drops: Drop[] = filtered.map(({t,rise,confidence,rank},i) => ({
    t, score: Math.min(1, rise*confidence*rank*(i === filtered.length-1 ? 1.3 : 1)), fireworks:false,
  }))
  const ranked = [...drops].sort((a,b) => b.score - a.score)
  for (const d of ranked.slice(0, duration <= 300 ? 1 : 2))
    d.fireworks = d.score >= settings.dropThreshold
  if (!drops.length && loudest !== null) drops.push({ t:loudest,score:0,fireworks:false })
  const sections: Section[] = []
  const add = (t:number, type: Section['type'], e:number) => {
    if (t >= duration || t < 0) return
    const last = sections.at(-1)
    if (last && t - last.t < .01) sections.pop()
    sections.push({t,type,look:'',e})
  }
  add(0,'intro',.33)
  let after = 0
  // Fill the space between high-energy passages in 8-bar lighting phrases.
  const fill = (until:number) => {
    let t = after > 0 ? after : offset + 32*beat
    while (t + 4*beat < until) {
      const e = phraseEnergy(features,t,Math.min(t+32*beat,until))
      if (until === duration && t + 32*beat >= duration) add(t,'outro',e*.66)
      else if (e < .5) add(t,'breakdown',e)
      else add(t,'verse',e)
      t += 32*beat
    }
  }
  for (let index = 0; index < drops.length; index++) {
    const d = drops[index]
    const next = drops[index+1]?.t ?? duration
    const from = d.score > 0 ? Math.max(after, d.t - 32*beat, Math.min(4*beat,d.t*.25)) : d.t
    fill(from)
    if (d.score && d.t - from >= 2*beat) add(from,'build',.64)
    if (d.score) add(d.t,'drop',.84+.16*d.score)
    else add(d.t,'verse',.74)
    after = d.t + Math.min(32*beat, (next-d.t)*.55)
    after = offset + Math.floor((after-offset)/(4*beat))*4*beat
    after = Math.max(d.t+beat, after)
  }
  fill(duration)
  // Refine only the automatic Drop and its own section, before composing
  // the bars. Keep neighbouring cuts on their original grid. The feature
  // cache and the timing map use unmodified attacks. Edits apply last.
  filtered.forEach((candidate,i)=>{
    const t=returningKick(features,candidate,beat)
    if(t===candidate.t)return
    const j=sections.findIndex(s=>s.type==='drop'&&s.t===candidate.t)
    if(j<1||t<sections[j-1].t+.1||t>(sections[j+1]?.t??duration)-.1)return
    sections[j].t=drops[i].t=t
  })
  const rhythm=rhythmMap(bpm,offset,duration,features.accents)
  // Place generated bar boundaries on the same map as the moving lights.
  // A measured attack stays at its exact sample. Markers and saved looks
  // are reapplied afterwards, never shifted by this automatic pass.
  if(rhythm)for(let i=1;i<sections.length;i++){
    const section=sections[i]
    if(section.type==='drop'||drops.some(d=>d.t===section.t))continue
    const position=(section.t-offset)/beat,k=Math.round(position)
    if(Math.abs(position-k)>1e-6||!rhythm[k])continue
    const t=section.t+rhythm[k]*beat
    if(t>sections[i-1].t+.1&&t<(sections[i+1]?.t??duration)-.1)section.t=t
  }
  const arrangement=composeLights(features,sections,take)
  return {bpm,offset,duration,waveform,sections,drops,accents:features.accents,arrangement,rhythm}
}

export class Edits {
  private times=new Map<number,number>()
  private pyros=new Map<number,boolean>()
  private looks=new Map<string,string>()
  apply(next:Track,baseline:Track,edited:Track) {
    // Keys refer to the original analysis times even after the marker moves.
    // A temporarily hidden candidate can reappear when a threshold is lowered.
    baseline.drops.forEach((base,i)=>{
      const mark=edited.drops[i]
      if (!mark) return
      if (base.t!==mark.t) this.times.set(base.t,mark.t)
      else this.times.delete(base.t)
      // The automatic choice may temporarily agree with the saved edit.
      // A paper-only fallback has no fireworks control at all.
      if (base.score>0 && this.pyros.get(base.t)!==mark.fireworks) {
        if (base.fireworks!==mark.fireworks) this.pyros.set(base.t,mark.fireworks)
        else this.pyros.delete(base.t)
      }
    })
    baseline.sections.forEach((base,i)=>{
      const section=edited.sections[i]
      if (!section) return
      const key=base.type+'-'+base.t
      if (section.pinned || section.look!==base.look) this.looks.set(key,section.look)
      else this.looks.delete(key)
    })
    for (const section of next.sections) {
      const manual=this.looks.get(section.type+'-'+section.t)
      if(manual){section.look=manual;section.pinned=true}
    }
    next.drops.forEach((mark,i)=>{
      const time=this.times.get(mark.t)
      if (mark.score>0) mark.fireworks=this.pyros.get(mark.t)??mark.fireworks
      if (time!==undefined) moveMarker(next,i,time)
    })
    return next
  }
}

export function retainEdits(next: Track, baseline: Track, edited: Track, history=new Edits()) {
  return history.apply(next,baseline,edited)
}
