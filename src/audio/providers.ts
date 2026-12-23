import routes from './musicdl-routes.json' with { type: 'json' }
import type { AudioFormat, OnlineFile, OnlineSong } from './onlineTypes.ts'
import { metadata, RateLimited } from './metadata.ts'
import { dogmazicFile, dogmazicPage, searchDogmazic } from './dogmazic.ts'
import { archiveFile, searchArchive } from './archive.ts'

export const maxAudioBytes=160*1024*1024
const formats = new Set(['flac','wav','mp3','ogg','m4a','opus'])
export const lossless = (f:OnlineFile) => f.format==='flac'||f.format==='wav'
export const losslessFirst = (a:OnlineFile,b:OnlineFile) =>
  Number(lossless(b))-Number(lossless(a)) || (b.bits||0)-(a.bits||0) ||
  (b.rate||0)-(a.rate||0) || Number(b.format==='flac')-Number(a.format==='flac')

function extension(name:string):AudioFormat|undefined {
  let ext=name.toLowerCase().split('.').pop()
  if(ext==='oga')ext='ogg'
  return formats.has(ext||'')?ext as AudioFormat:undefined
}
function clean(v:unknown,n=160) {
  if(typeof v!=='string')return ''
  // Never insert provider HTML into the document, even in a detached DOM.
  return v.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"')
    .replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().slice(0,n)
}
function safeHttps(raw:string) {
  try{
    const u=new URL(raw)
    if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash)return u
  }catch{}
}
export function fileAllowed(url:string,local=false) {
  if(local && /^\/api\/musicdl\/audio\/[a-zA-Z0-9_-]{12,128}$/.test(url))return true
  const u=safeHttps(url)
  if(!u)return false
  if(u.hostname==='upload.wikimedia.org')return !u.search && !!extension(u.pathname)
    && !/%(?:2f|5c|25|0[0-9a-f]|1[0-9a-f]|7f)/i.test(u.pathname) && /^\/wikipedia\/commons\/[a-f0-9]\/[a-f0-9]{2}\/[^/]+$/i.test(u.pathname)
  if(u.hostname==='api.audius.co')return /^\/v1\/tracks\/[A-Za-z0-9]+\/download$/.test(u.pathname)&&u.search==='?app_name=musicdl'
  return archiveFile(u)||dogmazicFile(u)
}
function pageAllowed(raw:string){
  const u=safeHttps(raw)
  if(!u)return false
  switch(u.hostname) {
    case 'commons.wikimedia.org': return u.pathname.startsWith('/wiki/File:')
    case 'opengameart.org': return u.pathname.startsWith('/content/')
    case 'archive.org': return u.pathname.startsWith('/details/')
    case 'audius.co': return u.pathname.length>2
    default:return dogmazicPage(u)
  }
}

export function selectFiles(songs:OnlineSong[],onlyLossless:boolean,local=false):OnlineSong[] {
  const out:OnlineSong[]=[]
  const seen=new Set<string>()
  for(const song of songs){
    const personal=local&&song?.source==='Navidrome'&&song.page==='/api/musicdl/library'
    if(!song||!clean(song.id)||!clean(song.title)||!clean(song.license)||(!personal&&!pageAllowed(song.page))
      ||!Number.isFinite(song.duration)||song.duration<0||song.duration>900||!Array.isArray(song.files))continue
    const files=song.files.filter(f=>f&&!f.local&&formats.has(f.format)&&typeof f.url==='string'&&fileAllowed(f.url,local)
      &&(!personal||f.url.startsWith('/api/musicdl/audio/'))
      &&Number.isFinite(f.size)&&f.size>=0&&f.size<=maxAudioBytes&&(!onlyLossless||lossless(f)))
      .sort(losslessFirst)
    if(!files.length||seen.has(files[0].url))continue
    seen.add(files[0].url)
    out.push({...song,title:clean(song.title),artist:clean(song.artist)||'佚名',source:clean(song.source,50),
      license:clean(song.license,60),files})
  }
  return out
}
type WikiPage={
  pageid:number, title:string,
  imageinfo?:{url:string,mime:string,descriptionurl:string,size:number,duration:number,
    extmetadata?:Record<string,{value?:string}>}[]
}
export function commonsSongs(pages:WikiPage[]):OnlineSong[] {
  return pages.flatMap(p=>{
    const i=p.imageinfo?.[0]
    if(!i||!i.url||i.duration<15||!/^audio\/|^application\/ogg$/i.test(i.mime))return []
    const url=safeHttps(i.url)
    if(!url||url.hostname!=='upload.wikimedia.org')return []
    url.search=''
    const format=extension(url.pathname)
    const m=i.extmetadata
    const license=clean(m?.LicenseShortName?.value)
    if(!format||!/^(Public domain|CC0(?: 1\.0)?|CC BY(?:-SA)? [1-4]\.\d)$/i.test(license))return []
    const title=clean(m?.ObjectName?.value)||clean(p.title).replace(/^File:/,'').replace(/\.[^.]+$/,'')
    if(/(?:NASA\/JPL|NASA\/Jet Propulsion|sounds.of.perseverance)/i.test(clean(m?.Artist?.value)+' '+title))return []
    if(/(?:-article(?:\.|$)|spoken[ _-]+(?:wikipedia|article)|pronunciation|朗读|朗讀|维基百科有声|維基百科有聲|发音示范)/i.test(p.title+' '+title))return []
    const artist=clean(m?.Artist?.value||m?.Author?.value)
    if(!artist&&/^CC BY/i.test(license))return []
    return [{id:'commons:'+p.pageid,artist:artist||'Wikimedia Commons',title,license,
      page:i.descriptionurl,source:'Wikimedia Commons',duration:Number(i.duration),
      files:[{format,url:url.href,size:Number(i.size)}]}]
  })
}
async function commons(q:string,signal:AbortSignal) {
  const api=new URL(routes.commons.replace('LUMEN_QUERY',encodeURIComponent(q)))
  // Resolve IDs through the REST search index. The MediaWiki generator can
  // reject an otherwise valid query when its search cluster is busy.
  const search=new URL('https://commons.wikimedia.org/w/rest.php/v1/search/page')
  search.searchParams.set('q',api.searchParams.get('gsrsearch')!)
  search.searchParams.set('limit',api.searchParams.get('gsrlimit')!)
  let ids:number[]
  try{
    const r=await metadata(search,signal)
    ids=r.pages.map((p:{id:number})=>p.id).filter(Number.isSafeInteger)
  }catch(error){
    signal.throwIfAborted()
    if(error instanceof RateLimited)throw error
    const r=await metadata(api,signal)
    if(r.error)throw new Error('Commons 搜索服务繁忙')
    return commonsSongs(r.query?.pages||[])
  }
  if(!ids.length)return []
  for(const k of [...api.searchParams.keys()])if(k.startsWith('gsr')||k==='generator'||k==='iiurlwidth')api.searchParams.delete(k)
  api.searchParams.set('pageids',ids.join('|'))
  const result=await metadata(api,signal)
  if(result.error)throw new Error('Commons 元数据暂不可用')
  const pages:WikiPage[]=result.query?.pages||[]
  return commonsSongs(pages.sort((a,b)=>ids.indexOf(a.pageid)-ids.indexOf(b.pageid)))
}

interface AudiusTrack {
  id:string; title:string; user:{name:string}; duration:number; permalink:string
  access?:{download?:boolean}; is_available:boolean; is_downloadable:boolean
  is_download_gated:boolean; download_conditions:unknown; is_unlisted:boolean
  is_original_available:boolean; orig_filename:string; license?:string
}
export function audiusSongs(rows:AudiusTrack[]):OnlineSong[]{
  return rows.flatMap(r=>{
    if(!r.is_available||r.is_unlisted||!r.is_downloadable||r.is_download_gated!==false||
      r.access?.download!==true||r.download_conditions!=null||!r.is_original_available||
      !/^[a-zA-Z0-9]+$/.test(r.id)||!r.orig_filename||!r.permalink?.startsWith('/'))return []
    const format=extension(r.orig_filename)
    if(!format)return []
    // Use the artist-enabled original download endpoint, never a preview or a stream.
    return [{id:'audius:'+r.id,title:r.title,artist:r.user?.name,license:r.license||'作者开放下载',
      source:'Audius',page:'https://audius.co'+r.permalink,duration:Number(r.duration),
      files:[{format,url:'https://api.audius.co/v1/tracks/'+r.id+'/download?app_name=musicdl',size:0}]}]
  })
}
async function audius(query:string,signal:AbortSignal) {
  const api=new URL(routes.audius.replace('LUMEN_QUERY',encodeURIComponent(query)))
  api.searchParams.set('limit','100')
  const r=await metadata(api,signal)
  return audiusSongs(r.data||[])
}

export function hasGateway(){
  return typeof document!=='undefined' &&
    document.querySelector('meta[name="lumen-musicdl"]')?.getAttribute('content')==='/api/musicdl/'
}
export function hasPersonal(){
  return hasGateway()&&document.querySelector('meta[name="lumen-personal"]')?.getAttribute('content')==='navidrome'
}
async function gatewaySearch(q:string,signal:AbortSignal,personal:boolean):Promise<OnlineSong[]>{
  if(!hasGateway()||personal&&!hasPersonal())throw new Error('尚未启用本机曲库')
  const args=new URLSearchParams({q})
  if(personal)args.set('source','personal')
  const r=await metadata('/api/musicdl/search?'+args,signal)
  if(!Array.isArray(r.tracks))throw new Error('musicdl 响应异常')
  return r.tracks.filter((song:OnlineSong)=>song&&personal===(song.source==='Navidrome')&&
    Array.isArray(song.files)&&song.files.every(f=>typeof f.url==='string'&&f.url.startsWith('/api/musicdl/audio/')))
    .map((song:OnlineSong)=>({...song,search:q}))
}

export const providers = {
  musicdl:(q:string,s:AbortSignal)=>gatewaySearch(q,s,false),
  personal:(q:string,s:AbortSignal)=>gatewaySearch(q,s,true),
  commons,audius,archive:searchArchive,dogmazic:searchDogmazic
}
export type Provider = keyof typeof providers
export async function lookup(provider:Provider,query:string,signal:AbortSignal){
  signal.throwIfAborted()
  const scope=new AbortController()
  const stop=()=>scope.abort()
  const timer=setTimeout(stop,provider==='musicdl'?45000:18000)
  signal.addEventListener('abort',stop,{once:true})
  try {
    const rows=await providers[provider](query.trim().slice(0,100),scope.signal)
    scope.signal.throwIfAborted()
    return selectFiles(rows,false,provider==='musicdl'||provider==='personal')
  }finally{
    clearTimeout(timer)
    signal.removeEventListener('abort',stop)
  }
}
