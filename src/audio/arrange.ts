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
  const arrangement=composeLights(features,sections,take)
  return {bpm,offset,duration,waveform,sections,drops,accents:features.accents,arrangement}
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
      if (base.fireworks!==mark.fireworks) this.pyros.set(base.t,mark.fireworks)
      else this.pyros.delete(base.t)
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
