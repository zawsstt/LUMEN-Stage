import type { AudioFormat, OnlineFile, OnlineSong } from './onlineTypes.ts'

import { matchRank, relatedTerms } from './terms.ts'

// Public, read-only search. No audio request is made until the user chooses a track.
const origin = 'https://archive.org'
function license(value:unknown) {
  if(typeof value!=='string')return
  if(/^https?:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/?$/.test(value))return 'CC0 1.0'
  const match=/^https?:\/\/creativecommons\.org\/licenses\/(by(?:-nc)?(?:-sa)?)\/(1\.0|2\.0|2\.5|3\.0|4\.0)(?:\/([a-z]{2}))?\/?$/.exec(value)
  if(!match)return
  const [,type,version,region]=match
  return 'CC '+type.toUpperCase()+' '+version+(region?' '+region.toUpperCase():'')+(type.includes('-nc')?' · 仅限非商业':'')
}
const formats: AudioFormat[] = ['flac','wav','mp3','m4a','opus','ogg']
const identifier = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/
const extension = /\.(flac|wav|mp3|m4a|opus|ogg)$/i
const maxBytes = 160 * 1024 * 1024
type Row = Record<string,unknown>
const object = (x:unknown): x is Row => typeof x === 'object' && x !== null && !Array.isArray(x)
const string = (x:unknown) => typeof x === 'string' ? x : ''
const text = (x:unknown) => (Array.isArray(x) ? x.map(string).filter(Boolean).join(', ') : string(x))
  .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,180)
const restricted = (x:Row) => ['private','is_private','is_dark','is_restricted','access-restricted-item','noindex','nodownload','requires_login']
  .some(k => x[k] != null && !/^(false|0|no|)$/i.test(String(x[k]))) ||
  /all rights reserved|no redistribution|no downloads?|no derivatives/i.test(text(x.rights))

function safeSegment(s:string) {
  return s.length>0 && s!=='.' && s!=='..' && !/[\\/?#\u0000-\u001f\u007f]|%[\da-f]{2}/i.test(s)
}

export function archiveFile(url:URL):boolean {
  if(url.origin !== origin || url.protocol!=='https:' || url.username || url.password || url.search || url.hash) return false
  const [,section,id,...path] = url.pathname.split('/')
  try {
    return section==='download' && identifier.test(id) && path.length>0 &&
      path.every(s=>safeSegment(decodeURIComponent(s))) && extension.test(path.at(-1)!)
  } catch { return false }
}

async function read(url:string, signal:AbortSignal):Promise<Row> {
  signal.throwIfAborted()
  const response = await fetch(url, { signal, credentials:'omit', referrerPolicy:'no-referrer', redirect:'error' })
  const limit=2*1024*1024, reader=response.body?.getReader()
  if(!response.ok || !reader || Number(response.headers.get('content-length'))>limit) {
    await reader?.cancel()
    throw new Error('暂时无法获取开放曲库信息')
  }
  const decoder=new TextDecoder()
  let bytes=0, body=''
  for(;;) {
    const {done,value}=await reader.read()
    if(done)break
    bytes+=value.byteLength
    if(bytes>limit){await reader.cancel(); throw new Error('曲目信息过大')}
    body+=decoder.decode(value,{stream:true})
  }
  const data:unknown=JSON.parse(body+decoder.decode())
  if(!object(data) || data.error)throw new Error('开放曲库查询失败')
  return data
}

function duration(raw:unknown) {
  const s=typeof raw==='number' ? String(raw) : string(raw)
  if(!/^(?:\d+|(?:\d+:){1,2}[0-5]?\d)(?:\.\d+)?$/.test(s))return 0
  return s.split(':').reduce((total,n) => total*60+Number(n),0)
}

function positiveInt(v:unknown, low:number, high:number) {
  const n=typeof v==='number' ? v : Number(string(v))
  return Number.isSafeInteger(n) && n>=low && n<=high ? n : undefined
}

const lossless = (f:OnlineFile) => f.format==='flac' || f.format==='wav'

function songs(id:string, expected:string, item:Row):OnlineSong[] {
  const m=item.metadata
  if(!object(m) || m.identifier!==id || m.mediatype!=='audio' || !Array.isArray(item.files) ||
      restricted(item) || restricted(m) || license(m.licenseurl)!==expected)return []
  const allowed = (f:Row) => !restricted(f) && (f.licenseurl==null || license(f.licenseurl)===expected)
  const originals=new Map<string,Row>()
  for(const f of item.files) {
    if(object(f) && f.source==='original' && allowed(f))originals.set(string(f.name),f)
  }
  const page=origin+'/details/'+id
  const byTrack=new Map<string,OnlineSong>()
  for(const f of item.files) {
    if(!object(f) || !allowed(f) || (f.source!=='original' && f.source!=='derivative'))continue
    const name=string(f.name)
    const format=extension.exec(name)?.[1].toLowerCase() as AudioFormat | undefined
    if(!format || name.length>600 || !name.split('/').every(safeSegment) || /[\ud800-\udfff]/u.test(name))continue
    const original=f.source==='original'?name:string(f.original)
    const source=originals.get(original)
    if(!source)continue
    const size=positiveInt(f.size,1,maxBytes)
    const seconds=duration(f.length??source.length)
    if(!size || seconds<=0 || seconds>900)continue
    const url=origin+'/download/'+id+'/'+name.split('/').map(encodeURIComponent).join('/')
    const file:OnlineFile={url,format,size}
    // Archive also creates derivatives from lossy sources. Never upgrade those by filename.
    if(lossless(file)) {
      if(!/\.(flac|wav|aiff?)$/i.test(original) || !/^(?:\d+bit )?(?:flac|wave?|aiff?)$/i.test(string(source.format)))continue
      if(format==='flac' && !/^(?:\d+bit )?flac$/i.test(string(f.format)))continue
      if(format==='wav' && !/^wave?$/i.test(string(f.format)))continue
      const bits=positiveInt(f.bits_per_sample??f.bitdepth??string(f.format).match(/^(\d+)bit/i)?.[1],8,32)
      const rate=positiveInt(f.samplerate??f.sample_rate,8000,384000)
      if(bits)file.bits=bits
      if(rate)file.rate=rate
    }
    const stem=original.replace(/\.[^./]+$/,'')
    const artist=text(source.artist)||text(source.creator)||text(m.creator)
    // A short store excerpt and a full original are not interchangeable.
    if(seconds<45&&(/apple music|itunes|preview|sample|试听|试播/i.test(name+' '+text(m.title))||Math.round(seconds)===30))continue
    const title=text(source.title)||(originals.size===1?text(m.title):'')||text(stem.split('/').at(-1))||text(m.title)
    if(!artist || !title || /\bpodcasts?\b|NASA\/JPL/i.test(artist+' '+title))continue
    let song=byTrack.get(stem)
    if(!song) {
      song={id:'ia:'+id+':'+stem,title,artist,license:expected,page,source:'Internet Archive',duration:seconds,files:[]}
      byTrack.set(stem,song)
    }
    if(Math.abs(song.duration-seconds)>1 || song.files.some(other=>other.url===url))continue
    song.files.push(file)
  }
  return [...byTrack.values()].filter(song=>{
    song.files.sort((a,b)=>Number(lossless(b))-Number(lossless(a)) ||
      (b.bits??0)-(a.bits??0) || (b.rate??0)-(a.rate??0) || formats.indexOf(a.format)-formats.indexOf(b.format))
    return song.files.length>0
  })
}

export async function searchArchive(query:string,signal:AbortSignal):Promise<OnlineSong[]> {
  signal.throwIfAborted()
  const term=query.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim().slice(0,80)
  if(!term)return []
  // Do not exclude albums that are distributed only as MP3 or Ogg. A loose
  // index query is always followed by strict item and file license checks.
  const variants=[term,...relatedTerms(term)].slice(0,3)
  const fields=variants.flatMap(v=>['title','creator'].map(k=>k+':"'+v+'"'))
  const words=term.split(' ')
  if(words.length>1 && words.length<7){
    const pair=(a:string,t:string)=>'(creator:"'+a+'" AND title:"'+t+'")'
    const head=words.slice(0,-1).join(' '),tail=words.slice(1).join(' ')
    fields.push(pair(head,words.at(-1)!),pair(words[0],tail),pair(tail,words[0]),pair(words.at(-1)!,head))
  }
  if(/^(electronic|edm|jazz|techno|pop|rock|soul|ambient|classical|hip hop|house|trance|lofi|rap|电子|钢琴|古典)$/i.test(term)){
    fields.push('subject:"'+term+'"')
  }
  const q='mediatype:audio AND licenseurl:(*creativecommons.org*) AND ('+[...new Set(fields)].join(' OR ')+')'
  const params=new URLSearchParams({q,fl:'identifier,title,creator,licenseurl,format,rights',rows:'40',output:'json'})
  const {response}=await read(origin+'/advancedsearch.php?'+params,signal)
  if(!object(response) || !Array.isArray(response.docs))throw new Error('开放曲库搜索结果异常')
  const rank=(t:string,a:string)=>matchRank(term,t,a)
  const albums=new Map<string,string>()
  const score=(d:Row)=>rank(text(d.title),text(d.creator))*4+
    (text(d.creator)?0:2)+
    Number(!/flac|wave/i.test(text(d.format)))
  for(const d of response.docs.filter(object).sort((a,b)=>score(a)-score(b))) {
    const id=string(d.identifier), label=license(d.licenseurl)
    if(identifier.test(id) && label && !restricted(d))albums.set(id,label)
    if(albums.size===4)break
  }
  // Albums may contain several recordings. Fetch metadata for at most four, two at a time.
  const jobs=[...albums], result:OnlineSong[][]=[]
  let next=0
  async function load() {
    while(next<jobs.length) {
      signal.throwIfAborted()
      const i=next++, [id,label]=jobs[i]
      try { result[i]=songs(id,label,await read(origin+'/metadata/'+id,signal)) }
      catch { signal.throwIfAborted() }
    }
  }
  await Promise.all([load(),load()])
  signal.throwIfAborted()
  if(jobs.length && !result.length)throw new Error('暂时无法加载开放曲库的曲目')
  // Exact track matches come first. Interleave albums at equal relevance so
  // one long compilation cannot monopolize the sixteen visible results.
  // Compilation-level credits are not evidence that a particular artist
  // performed every track. Keep short-title, album and genre searches usable.
  const choices=result.flatMap(album=>album.map((song,index)=>({song,index,score:rank(song.title,song.artist)}))
    .filter(({song,score})=>album.length<=3||score!==2||rank(song.title,'')<5||
      album.some(other=>other.artist!==song.artist)))
  return choices.sort((a,b)=>a.score-b.score || a.index-b.index).slice(0,16).map(row=>row.song)
}
