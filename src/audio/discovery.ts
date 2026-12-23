import type { OnlineSong } from './onlineTypes.ts'
import { type Provider, hasGateway, lookup, losslessFirst, selectFiles } from './providers.ts'
import { type IndexSource, catalogSources, lookupIndex } from './indices.ts'
import { matchRank, keyText, normalizeQuery, searchTerm } from './terms.ts'

export type Source=Provider | IndexSource
export type Choice=Source|'all'|'files'|'index'|'device'|'guest'
export const names: Record<Source,string>={
  archive:'Internet Archive',commons:'Wikimedia Commons',audius:'Audius',dogmazic:'Dogmazic',
  musicdl:'musicdl',personal:'Navidrome',apple:'Apple Music',lrclib:'LRCLIB',musicbrainz:'MusicBrainz'
}
export const isIndex=(p:Source):p is IndexSource=>(catalogSources as string[]).includes(p)

export function targets(choice:Choice,local=hasGateway()): Source[]{
  // Never include a personal library in a federated request in either direction.
  if(choice==='device'||choice==='guest')return []
  if(choice==='index')return catalogSources
  if(choice!=='all'&&choice!=='files')return [choice]
  const live:Provider[]=local?['musicdl','archive','audius','dogmazic']:['commons','archive','audius','dogmazic']
  return choice==='all'?[...live,...catalogSources]:live
}

export async function searchSource(source:Source,term:string,signal:AbortSignal){
  const q=source==='personal'?normalizeQuery(term):searchTerm(term)
  if(isIndex(source))return {songs:[],hits:await lookupIndex(source,q,signal)}
  return {songs:await lookup(source,q,signal),hits:[]}
}

export function rankAudio(items:OnlineSong[],query:string,losslessOnly:boolean,local=false,personal=false){
  const songs=selectFiles(items.filter(s=>(s.source==='Navidrome')===personal),losslessOnly,local)
  const ranked=songs.filter(song=>{
    // Short excerpts and pronunciation examples in Commons aren't full tracks.
    if(song.source==='Wikimedia Commons'&&!song.files[0].url.startsWith('/')&&song.duration>0&&song.duration<45)return false
    if(song.source==='Navidrome')return true
    return !/(?:^|[ _-])(?:preview|sample|试听片段|試聽片段)(?:[ ._-]|$)/i.test(song.title)
  }).map(song=>({song,rank:matchRank(query,song.title,song.artist)}))
  // Full-text engines also return tracks by genre and album. Keep these for
  // exploration, but reject single-character CJK false positives from Audius.
  const han=/\p{Script=Han}/u.test(query)
  const filtered=ranked.filter(({song,rank})=>rank<5||personal||(!han&&song.source!=='Audius'&&song.source!=='Internet Archive'))
  const ordered=filtered.sort((a,b)=>a.rank-b.rank||losslessFirst(a.song.files[0],b.song.files[0]))
  const seen=new Set<string>()
  return ordered.filter(({song})=>{
    const key=[song.id,keyText(song.title),keyText(song.artist),Math.round(song.duration)].join('|')
    if(seen.has(key))return false
    seen.add(key)
    return true
  })
}
