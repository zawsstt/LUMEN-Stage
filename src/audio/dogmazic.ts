import type { AudioFormat, OnlineSong } from './onlineTypes.ts'

// Dogmazic publishes an Ampache OpenSearch endpoint and per-recording
// MusicRecording JSON-LD. These public pages work without an Ampache account.
const host='https://play.dogmazic.net'
const page=(id:string)=>host+'/song.php?action=show_song&song_id='+id
const file=(id:string)=>host+'/stream.php?action=download&song_id='+id
const formats=new Set(['flac','wav','mp3','ogg','m4a','opus'])
const text=(value:unknown)=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,160):''

export function dogmazicPage(u:URL){
  const id=u.searchParams.get('song_id')||''
  return /^[1-9]\d{0,9}$/.test(id)&&u.href===page(id)
}
export function dogmazicFile(u:URL){
  const id=u.searchParams.get('song_id')||''
  return /^[1-9]\d{0,9}$/.test(id)&&u.href===file(id)
}

function license(value:unknown){
  if(typeof value!=='string')return ''
  if(/^https?:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/?$/.test(value))return 'CC0 1.0'
  const match=/^https?:\/\/creativecommons\.org\/licenses\/(by(?:-nc)?(?:-sa)?)\/(1\.0|2\.0|2\.5|3\.0|4\.0)(?:\/([a-z]{2}))?(?:\/(?:deed\.[a-z]{2})?)?$/.exec(value)
  if(!match)return ''
  const [,type,version,region]=match
  return 'CC '+type.toUpperCase()+' '+version+(region?' '+region.toUpperCase():'')+(type.includes('-nc')?' · 仅限非商业':'')
}

async function read(url:string,signal:AbortSignal){
  signal.throwIfAborted()
  const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error'})
  const limit=1024*1024, body=response.body
  if(!response.ok||!body||!/^text\/html\b/i.test(response.headers.get('Content-Type')||'')||
    Number(response.headers.get('Content-Length'))>limit){
    await body?.cancel()
    throw new Error('Dogmazic 曲库暂不可用')
  }
  const reader=body.getReader(),decoder=new TextDecoder()
  let size=0,html=''
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    size+=value.byteLength
    if(size>limit){await reader.cancel();throw new Error('曲目信息过大')}
    html+=decoder.decode(value,{stream:true})
  }
  signal.throwIfAborted()
  return html+decoder.decode()
}

interface Candidate { id:string; terms:string; rank:number; repeat:number }
const offered=(html:string,id:string)=>html.includes('href="'+file(id).replace('&','&amp;')+'"')

function candidates(html:string,query:string){
  // Read only the list fields and JSON-LD as text. Never mount the provider's
  // HTML, launch embedded media requests, or use an arbitrary URL from a row.
  const rows:Candidate[]=[]
  const artists=new Map<string,number>()
  const ids=new Set<string>()
  const term=query.toLowerCase()
  for(const [,id,row] of html.matchAll(/<tr id="song_([1-9]\d{0,9})">([\s\S]*?)<\/tr>/g)){
    if(ids.has(id)||!offered(row,id))continue
    const terms=license(/class="cel_license">\s*<a href="([^"]+)"/.exec(row)?.[1])
    const duration=/class="cel_time">\s*(\d{1,2}):([0-5]\d)\s*</.exec(row)
    if(!terms||!duration)continue
    const seconds=Number(duration[1])*60+Number(duration[2])
    if(seconds<15||seconds>900)continue
    const title=text(/class="cel_song">\s*<a [^>]+>([^<]+)/.exec(row)?.[1]).toLowerCase()
    const artist=text(/class="cel_artist">\s*<a [^>]+>([^<]+)/.exec(row)?.[1]).toLowerCase()
    const rank=title===term?0:title.includes(term)?1:artist.includes(term)?2:3
    const repeat=artists.get(artist)??0
    artists.set(artist,repeat+1)
    ids.add(id)
    rows.push({id,terms,rank,repeat})
    if(rows.length===50)break
  }
  return rows.sort((a,b)=>a.rank-b.rank||a.repeat-b.repeat||
    Number(a.terms.includes('-NC'))-Number(b.terms.includes('-NC'))).slice(0,6)
}

function recording({id,terms}:Candidate,html:string):OnlineSong|undefined{
  const json=/<script type="application\/ld\+json">([^<]{1,8192})<\/script>/.exec(html)?.[1]
  if(!json||!offered(html,id))return
  const meta=JSON.parse(json)
  if(meta?.['@type']!=='MusicRecording'||meta.url!==page(id)||license(meta.license)!==terms)return
  const title=text(meta.name),artist=text(meta.byArtist?.name)
  const time=/^PT(?:(\d{1,2})M)?(?:(\d{1,2})S)?$/.exec(meta.duration)
  if(!artist||!title||!time)return
  const duration=Number(time[1]||0)*60+Number(time[2]||0)
  if(duration<15||duration>900)return
  // The public file link supplies only the format. Use the advertised
  // original download action, never the play/stream link, for the actual file.
  const prefix=host+'/play/type/song/oid/'+id+'/uid/-1/name/'
  const name=[...html.matchAll(/href="([^"]{1,2048})"/g)].find(x=>x[1].startsWith(prefix))?.[1]
  const format=name?.slice(prefix.length).match(/^[^/?#]+\.([a-z0-9]+)$/i)?.[1].toLowerCase()
  if(!format||!formats.has(format))return
  return {id:'dogmazic:'+id,title,artist,license:terms,source:'Dogmazic',page:page(id),duration,
    files:[{url:file(id),format:format as AudioFormat,size:0}]}
}

export async function searchDogmazic(query:string,signal:AbortSignal):Promise<OnlineSong[]>{
  signal.throwIfAborted()
  const term=query.normalize('NFKC').trim().slice(0,100)
  if(!term)return []
  const params=new URLSearchParams({type:'song',rule_1:'anywhere',rule_1_operator:'0',rule_1_input:term,action:'search'})
  const jobs=candidates(await read(host+'/search.php?'+params,signal),term)
  const songs:OnlineSong[]=[]
  let next=0,errors=0
  // Resolve only six metadata pages, at most two at once. No audio probes.
  async function load(){
    while(next<jobs.length){
      signal.throwIfAborted()
      const i=next++, row=jobs[i]
      try{
        const song=recording(row,await read(page(row.id),signal))
        if(song)songs[i]=song
      }catch{
        signal.throwIfAborted()
        errors++
      }
    }
  }
  await Promise.all([load(),load()])
  signal.throwIfAborted()
  if(jobs.length&&errors===jobs.length)throw new Error('暂时无法获取 Dogmazic 曲目')
  return songs.filter(Boolean)
}
