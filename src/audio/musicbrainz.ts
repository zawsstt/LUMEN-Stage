import type { CatalogHit } from './onlineTypes.ts'
import { simplified, traditional } from './terms.ts'

const origin='https://musicbrainz.org'
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const isrcCode=/^[A-Z]{2}[A-Z0-9]{3}[0-9]{7}$/
const clean=(x:unknown)=>typeof x==='string'
  ? x.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,180):''
const list=(x:unknown):unknown[]=>Array.isArray(x)?x:[]
const record=(x:unknown):x is Record<string,unknown>=>x!=null && typeof x==='object' && !Array.isArray(x)

function variants(s:string){
  const simple=simplified(s), trad=traditional(simple)
  // The traditional spelling of names such as 周杰倫 can retain 杰.
  const forms=new Set([s,simple,trad,trad.replaceAll('傑','杰')])
  const parts=[...forms].map(v=>'"'+v+'"')
  return parts.length===1?parts[0]:'('+parts.join(' OR ')+')'
}

// The MusicBrainz default search is title-oriented and ORs the words.
// Require every part, allowing artist and title to appear in either order.
export function recordingQuery(query:string){
  const term=query.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim().slice(0,100)
  if(!term)return ''
  const tokens=term.split(' ')
  const field=(s:string)=>{
    const v=variants(s)
    return '(recording:'+v+' OR artist:'+v+')'
  }
  const value=variants(term)
  const phrase='(artist:'+value+'^7 OR recording:'+value+')'

  if(tokens.length===1){
    if(!/^\p{Script=Han}{4,8}$/u.test(term))return phrase
    // Chinese names and song titles are frequently typed without a space.
    const chars=[...term]
    const pairs=[2,3].map(n=>'(artist:'+variants(chars.slice(0,n).join(''))+
      ' AND recording:'+variants(chars.slice(n).join(''))+')')
    const joined=[phrase,...pairs].join(' OR ')
    return joined.length<520?joined:phrase
  }
  if(tokens.length>6)return phrase
  // Prefer an actual artist/title pair over a cover whose title contains
  // both names, for example Coldplay / Yellow versus "Yellow (Coldplay)".
  const pairs:string[]=[]
  for(let i=1;i<tokens.length;i++){
    const left=variants(tokens.slice(0,i).join(' ')),right=variants(tokens.slice(i).join(' '))
    pairs.push('(artist:'+left+' AND recording:'+right+')^9','(artist:'+right+' AND recording:'+left+')^9')
  }
  const specific=[phrase,...pairs].join(' OR ')
  if(specific.length<520)return specific
  const combined=tokens.map(field).join(' AND ')
  const joined=phrase+' OR ('+combined+')'
  return joined.length<520?joined:phrase
}

export function musicBrainzRows(rows:unknown[]):CatalogHit[]{
  const items:CatalogHit[]=[], ids=new Set<string>(), codes=new Set<string>()
  for(const row of rows){
    if(!record(row)||row.video===true||typeof row.id!=='string'||!uuid.test(row.id)||ids.has(row.id))continue
    const title=clean(row.title)
    const credits=list(row['artist-credit']).filter(record).map(c=>({
      name:clean(c.name)||(record(c.artist)?clean(c.artist.name):''),
      join:typeof c.joinphrase==='string'?c.joinphrase:', '
    })).filter(c=>c.name)
    const artist=clean(credits.map((c,i)=>c.name+(i<credits.length-1?c.join:'')).join(''))
    if(!title||!artist)continue
    const isrc=list(row.isrcs).map(x=>clean(x).toUpperCase()).find(x=>isrcCode.test(x))
    if(isrc&&codes.has(isrc))continue
    const releases=list(row.releases).filter(record)
    const release=releases.find(r=>r.status==='Official'&&clean(r.title))??releases[0]
    const album=clean(release?.title)
    const duration=typeof row.length==='number'&&Number.isSafeInteger(row.length)&&row.length>0?row.length/1000:0
    ids.add(row.id)
    if(isrc)codes.add(isrc)
    items.push({id:'mb:'+row.id,title,artist,duration,source:'MusicBrainz',
      page:origin+'/recording/'+row.id,...(album?{album}:{}),...(isrc?{isrc}:{})})
  }
  return items
}

// Honor MusicBrainz's one-request-per-second limit across searches in this tab.
// Cache previous successes briefly, without persisting queries on the device.
let nextStart=0, busyUntil=0
const cache=new Map<string,{rows:CatalogHit[],expires:number}>()
function wait(ms:number,signal:AbortSignal){
  return new Promise<void>((resolve,reject)=>{
    const timer=setTimeout(()=>{signal.removeEventListener('abort',cancel); resolve()},ms)
    function cancel(){clearTimeout(timer); reject(signal.reason)}
    signal.addEventListener('abort',cancel,{once:true})
  })
}
export async function searchMusicBrainz(query:string,signal:AbortSignal):Promise<CatalogHit[]>{
  signal.throwIfAborted()
  const q=recordingQuery(query)
  if(!q)return []
  const busy='MusicBrainz 繁忙，请稍后再试'
  for(;;){
    const hit=cache.get(q)
    if(hit && hit.expires>Date.now())return hit.rows.map(row=>({...row}))
    if(busyUntil>Date.now())throw new Error(busy)
    const delay=nextStart-Date.now()
    if(delay<=0)break
    await wait(delay,signal)
    signal.throwIfAborted()
  }
  nextStart=Date.now()+1100
  const params=new URLSearchParams({query:q,fmt:'json',limit:'12'})
  const r=await fetch(origin+'/ws/2/recording/?'+params,{signal,credentials:'omit',
    referrerPolicy:'no-referrer',cache:'no-store',redirect:'error'})
  const limit=2*1024*1024
  if(!r.ok||!r.body||Number(r.headers.get('Content-Length'))>limit){
    if(r.status===503||r.status===429){
      const seconds=Number(r.headers.get('Retry-After'))||5
      busyUntil=Date.now()+Math.max(5,seconds)*1000
    }
    await r.body?.cancel()
    throw new Error(busy)
  }
  const reader=r.body.getReader(), decoder=new TextDecoder()
  let body='',bytes=0
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    bytes+=value.byteLength
    if(bytes>limit){await reader.cancel();throw new Error('MusicBrainz 响应过大')}
    body+=decoder.decode(value,{stream:true})
  }
  signal.throwIfAborted()
  const result:unknown=JSON.parse(body+decoder.decode())
  if(!record(result)||!Array.isArray(result.recordings))throw new Error('MusicBrainz 响应异常')
  const rows=musicBrainzRows(result.recordings.slice(0,12))
  for(const [key,item] of cache)if(item.expires<=Date.now())cache.delete(key)
  if(cache.size>=24)cache.delete(cache.keys().next().value!)
  cache.set(q,{rows,expires:Date.now()+180000})
  return rows.map(row=>({...row}))
}
