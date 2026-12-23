// These services identify recordings. No preview, stream or lyrics are imported.
import type { CatalogHit } from './onlineTypes.ts'
import { searchMusicBrainz } from './musicbrainz.ts'
import { keyText, matchRank, normalizeQuery } from './terms.ts'
import { metadata } from './metadata.ts'

type Row=Record<string,unknown>
const clean=(s:unknown)=>typeof s==='string'?normalizeQuery(s):''
const row=(s:unknown):s is Row=>!!s&&typeof s==='object'
const validId=(x:unknown)=>Number.isSafeInteger(x)&&Number(x)>0
const storefront=(q:string)=>/\p{Script=Han}/u.test(q)?'tw':'us'
const apple='https://music.apple.com/'

export function appleRows(data:unknown):CatalogHit[]{
  if(!Array.isArray(data))return []
  const out:CatalogHit[]=[]
  for(const item of data){
    if(!row(item)||item.kind!=='song'||!validId(item.trackId)||typeof item.trackViewUrl!=='string')continue
    const title=clean(item.trackName),artist=clean(item.artistName)
    if(!title||!artist)continue
    try{
      const link=new URL(item.trackViewUrl)
      if(link.origin!=='https://music.apple.com'||link.username||link.password||
        !/^\/[a-z]{2}\/(?:album|song)\//.test(link.pathname))continue
      if(link.searchParams.get('i')!==String(item.trackId)&&!link.pathname.endsWith('/'+item.trackId))continue
      link.searchParams.delete('uo')
      out.push({id:'apple:'+item.trackId,title,artist,album:clean(item.collectionName),
        page:link.href,source:'Apple Music',duration:Math.round(Number(item.trackTimeMillis)/1000)||0})
    }catch{continue}
  }
  return out
}
export function lrRows(data:unknown):CatalogHit[]{
  if(!Array.isArray(data))return []
  const out:CatalogHit[]=[]
  for(const item of data){
    if(!row(item)||!validId(item.id))continue
    const artist=clean(item.artistName)
    let title=clean(item.trackName)
    if(!title||!artist)continue
    const parts=title.split(/\s+[-–—]\s+/)
    if(parts.length>1 && keyText(parts[0])===keyText(artist))title=parts.slice(1).join(' - ')
    if(keyText(artist)===keyText(title)||!title)continue
    // Link to an explicit store search, not to a misleading audio URL.
    const page=apple+storefront(artist+title)+'/search?'+new URLSearchParams({term:artist+' '+title})
    out.push({id:'lr:'+item.id,title,artist,album:clean(item.albumName),duration:Number(item.duration)||0,
      source:'LRCLIB',page})
  }
  return out
}
const indexes={
  apple:async(q:string,signal:AbortSignal)=>{
    const args=new URLSearchParams({country:storefront(q),media:'music',entity:'song',limit:'25',term:q})
    const r=await metadata('https://itunes.apple.com/search?'+args,signal)
    return appleRows(r.results)
  },
  lrclib:async(q:string,signal:AbortSignal)=>lrRows(await metadata(
    'https://lrclib.net/api/v2/search?'+new URLSearchParams({q}),signal)),
  musicbrainz:searchMusicBrainz,
}
export type IndexSource=keyof typeof indexes
export const catalogSources=Object.keys(indexes) as IndexSource[]
const cache=new Map<string,{expires:number;values:CatalogHit[]}>()
export async function lookupIndex(provider:IndexSource,term:string,signal:AbortSignal){
  const q=normalizeQuery(term)
  signal.throwIfAborted()
  if(!q)return []
  if(provider==='musicbrainz')return searchMusicBrainz(q,signal)
  const key=provider+'|'+q.toLowerCase(), cached=cache.get(key)
  if(cached&&cached.expires>Date.now())return cached.values
  const stop=new AbortController(), cancel=()=>stop.abort()
  const timer=setTimeout(cancel,14000)
  signal.addEventListener('abort',cancel,{once:true})
  try {
    const values=await indexes[provider](q,stop.signal)
    stop.signal.throwIfAborted()
    if(cache.size>=36)cache.delete(cache.keys().next().value!)
    cache.set(key,{values,expires:Date.now()+180000})
    return values
  }finally{
    clearTimeout(timer)
    signal.removeEventListener('abort',cancel)
  }
}
export function mergeHits(rows:CatalogHit[],query:string){
  // Prefer direct store links when the same credit and title recur. Never
  // merge alternate versions based solely on a fuzzy artist match.
  const order=(r:CatalogHit)=>r.source==='Apple Music'?0:r.source==='MusicBrainz'?1:2
  const seen=new Set<string>(),ids=new Set<string>()
  const ranked=rows.map(r=>({r,score:matchRank(query,r.title,r.artist)}))
    .sort((a,b)=>a.score-b.score||order(a.r)-order(b.r))
  const hits:CatalogHit[]=[]
  for(const {r,score} of ranked){
    const k=keyText(r.artist)+'|'+keyText(r.title)
    if(seen.has(k)||ids.has(r.id)||score>3)continue
    seen.add(k)
    ids.add(r.id)
    hits.push(r)
  }
  return hits
}
