import type { CatalogHit, OnlineFile, OnlineSong } from './onlineTypes.ts'
import { keyText, matchRank, normalizeQuery, searchTerm, simplified } from './terms.ts'
import { metadata } from './metadata.ts'
import { lossless, losslessFirst, maxAudioBytes } from './providers.ts'

export const guests = ['netease','qq','kugou'] as const
export type Guest = typeof guests[number]
export const guestNames = {netease:'网易云音乐',qq:'QQ 音乐',kugou:'酷狗音乐'}
export const reasons = {
  unavailable:'连接失败', verification:'要求验证，已跳过', restricted:'无免登录下载', empty:'未匹配', ok:'可下载'
}
export type Reason = keyof typeof reasons
const pageTemplates = {
  netease:'https://music.163.com/song?id=',qq:'https://y.qq.com/n/ryqq/songDetail/',
  kugou:'https://www.kugou.com/song/#album_audio_id='
}
export const hasGuest = () => typeof document !== 'undefined' &&
  document.querySelector('meta[name="lumen-guest"]')?.getAttribute('content') === 'v1'
export const guestTerm = (term:string) => simplified(searchTerm(term)).replace(/^mars(?=\s|$)/i,'Bruno Mars')
// Reject incomplete files and explicitly different takes even when providers
// describe them with the same duration and the same artist.
const excerpt = /翻唱|翻弹|伴奏|片段|铃声|预览|现场版|串烧|剪辑|试听|DJ版|加速版|减速版|慢速版|混音|节选|重录版|混剪|\b(?:mix|bootleg|rmx|re[- ]?mix|sped[- ]?up|slowed|cover|mashup|karaoke|instrumental|live|edit|rework|demo|preview|snippet|teaser|tribute|trailer|clip|excerpt|remaster(?:ed)?|acoustic|re-?recorded)\b/i
const complete = (s:Recording) => typeof s.artist==='string' && typeof s.title==='string' &&
  !!keyText(s.artist) && !!keyText(s.title) && !excerpt.test(s.title) &&
  Number.isFinite(s.duration) && s.duration>=45 && s.duration<=900
function quality(a:OnlineFile,b:OnlineFile) {
  return losslessFirst(a,b) || (!lossless(a)&&a.format===b.format?b.size-a.size:0)
}

export function guestRows(rows:OnlineSong[],source:Guest,q:string) {
  if (!Array.isArray(rows)) return []
  return rows.slice(0,6).flatMap(song => {
    if (!song || typeof song.id!=='string' || !song.id.startsWith(source+':') ||
        song.source!==guestNames[source] || song.guest!==source || !complete(song) ||
        !Array.isArray(song.files)) return []
    const id=song.id.slice(source.length+1)
    if (!(source==='qq'?/^[a-zA-Z0-9]{6,32}$/:/^[0-9]{1,16}$/).test(id) || id==='undefined' ||
        (source!=='qq' && !Number(id)) ||
        song.page!==pageTemplates[source]+id) return []
    const files=song.files.slice(0,3).filter(f=>f && !f.local && typeof f.url==='string' &&
      typeof f.format==='string' && /^(?:flac|mp3|m4a|ogg)$/.test(f.format) &&
      (f.bits==null || Number.isSafeInteger(f.bits)&&f.bits>=8&&f.bits<=64) &&
      (f.rate==null || Number.isSafeInteger(f.rate)&&f.rate>=8000&&f.rate<=768000) &&
      Number.isSafeInteger(f.size) && f.size>=32000 && f.size<=maxAudioBytes &&
      /^\/api\/musicdl\/audio\/[a-zA-Z0-9_-]{32}$/.test(f.url)).sort(quality)
    if(!files.length) return []
    return [{id:song.id,artist:song.artist,title:song.title,duration:song.duration,source:song.source,
      license:'免登录下载',page:song.page,files,guest:source,search:q}]
  })
}

export async function lookupGuest(source:Guest,term:string,signal:AbortSignal){
  signal.throwIfAborted()
  const q=guestTerm(term)
  if(!q||!hasGuest())throw new Error('请在免登录点播版里使用')
  const stop=new AbortController(),cancel=()=>stop.abort()
  signal.addEventListener('abort',cancel,{once:true})
  const timer=setTimeout(cancel,37000)
  try{
    const r=await metadata('/api/musicdl/guest?'+new URLSearchParams({q,provider:source}),stop.signal)
    stop.signal.throwIfAborted()
    const songs=guestRows(r.tracks,source,q)
    const reason:Reason=songs.length?'ok':Object.hasOwn(reasons,r.reason)&&r.reason!=='ok'?r.reason:'unavailable'
    return {songs,reason}
  }finally{
    clearTimeout(timer)
    signal.removeEventListener('abort',cancel)
  }
}

type Recording = Pick<OnlineSong,'title'|'artist'|'duration'>
function credits(s:string){
  const names=s.split(/\s*(?:、|&|,|，|;|；|\/|\b(?:feat|ft|featuring)\.?\s+)\s*/i).map(keyText).filter(Boolean)
  return [...new Set(names)].sort().join('|')
}

export function sameRecording(a:Recording,b:Recording){
  return complete(a)&&complete(b)&&keyText(a.title)===keyText(b.title)&&
    credits(a.artist)===credits(b.artist)&&Math.abs(a.duration-b.duration)<=2
}

export function guestMatches(songs:OnlineSong[],query:string,onlyLossless:boolean){
  // Rank recordings by relevance, then rank files *within* each recording
  // by quality. Keep all lossless files ahead of any compressed fallback.
  const groups:{rank:number; candidates:OnlineSong[]}[]=[]
  const seen=new Set<string>()
  for(const song of songs){
    if(!complete(song))continue
    const rank=matchRank(query,song.title,song.artist)
    for(const file of song.files){
      if((onlyLossless&&!lossless(file))||seen.has(file.url))continue
      seen.add(file.url)
      let group=groups.find(g=>g.candidates.every(other=>sameRecording(other,song)))
      if(!group){
        group={rank,candidates:[]}
        groups.push(group)
      }
      group.rank=Math.min(rank,group.rank)
      const copy={...song,files:[file]}
      delete copy.alternates
      group.candidates.push(copy)
    }
  }
  const compare=(a:OnlineSong,b:OnlineSong)=>quality(a.files[0],b.files[0])||a.id.localeCompare(b.id)
  for(const group of groups)group.candidates.sort(compare)
  groups.sort((a,b)=>a.rank-b.rank||compare(a.candidates[0],b.candidates[0]))
  return groups.map(({candidates:[first,...alternates]})=>alternates.length?{...first,alternates}:first)
}

export async function resolveRecording(hit:CatalogHit,onlyLossless:boolean,signal:AbortSignal){
  signal.throwIfAborted()
  if(!complete(hit))throw new Error('需提供完整录音的歌名、艺人及有效时长')
  const query=normalizeQuery(hit.artist+' '+hit.title)
  const sources=await Promise.allSettled(guests.map(p=>lookupGuest(p,query,signal)))
  signal.throwIfAborted()
  const available=sources.flatMap(x=>x.status==='fulfilled'?x.value.songs:[]).filter(s=>sameRecording(hit,s))
  const selected=guestMatches(available,query,onlyLossless)[0]
  if(!selected)throw new Error(onlyLossless?'没有可免登录下载的同版无损原唱':'三个平台都没有可免登录下载的同版录音')
  return selected
}
