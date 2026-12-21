import type { Track } from './types.ts'

// A marker and its corresponding section always move together. Keep distinct
// neighbouring sections at least 100 ms apart, including after re-analysis.
export function bounds(track: Track, i:number) {
  const mark=track.drops[i]
  const index=track.sections.findIndex(s=>Math.abs(s.t-mark.t)<.0001)
  const before=index>0 ? track.sections[index-1].t : 0
  const after=index>=0 ? track.sections[index+1]?.t : undefined
  const min=Math.ceil(Math.max(before,track.drops[i-1]?.t??0)*100+10)/100
  const max=Math.floor(Math.min(after??track.duration,track.drops[i+1]?.t??track.duration)*100-10)/100
  return {index,min,max}
}

export function moveMarker(track:Track,i:number,requested:number) {
  if (!track.drops[i]) return -1
  const {index,min,max}=bounds(track,i)
  if (index===0 || min>max || !Number.isFinite(requested)) return index
  const t=Math.max(min,Math.min(max,Math.round(requested*100)/100))
  track.drops[i].t=t
  if (index>0) track.sections[index].t=t
  return index
}
