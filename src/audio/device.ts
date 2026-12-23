import type { IAudioMetadata } from 'music-metadata'
import type { AudioFormat, OnlineFile, OnlineSong } from './onlineTypes.ts'

// The file references belong to this tab. Never create a network URL, read
// webkitRelativePath, store the list, or copy artwork into the search results.
const maxSize=160*1024*1024
let batchId=0
type Entry={
  artist:string; title:string; album:string; isrc:string; duration:number
  file:OnlineFile; bitrate:number
}

function clean(raw:string|undefined,wave=false){
  if(!raw)return ''
  let s=raw
  // Some RIFF encoders store UTF-8 in an INFO block defined as Latin-1.
  if(wave&&/^[\x00-\xff]+$/.test(s)&&/[\x80-\xff]/.test(s)){
    try{s=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(s,ch=>ch.charCodeAt(0)))}catch{}
  }
  return s.normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ')
    .replace(/\s+/g,' ').trim()
}

function variant(ext:string,info:IAudioMetadata['format']):AudioFormat|undefined{
  if(!info.hasAudio||info.hasVideo)return
  const {container,codec,lossless}=info
  switch(ext){
    case 'flac':return container==='FLAC'&&codec==='FLAC'&&lossless?'flac':undefined
    case 'wav':return container==='WAVE'&&lossless&&(codec==='PCM'||codec==='IEEE_FLOAT')?'wav':undefined
    case 'mp3':return container==='MPEG'&&codec?.endsWith('Layer 3')?'mp3':undefined
    case 'm4a':return codec?.includes('MPEG-4')||codec==='ALAC'?'m4a':undefined
    case 'oga':case 'ogg':case 'opus':
      if(container==='Ogg'&&codec==='Opus')return 'opus'
      if(container==='Ogg'&&codec?.startsWith('Vorbis'))return 'ogg'
  }
}

async function describe(local:File,url:string,parse:typeof import('music-metadata').parseBlob,signal:AbortSignal):Promise<Entry|undefined>{
  if(local.size<=0||local.size>maxSize)return
  const name=local.name.split(/[\\/]/).pop()||''
  const suffix=/\.(flac|wav|mp3|m4a|ogg|oga|opus)$/i.exec(name)
  if(!suffix)return
  const {common,format:info}=await parse(local,{signal,skipCovers:true,duration:false,skipPostHeaders:true,
    maxMemoryAllocation:16*1024*1024,maxMetadataEntries:4096,maxWarnings:16,id3v23Separator:''})
  signal.throwIfAborted()
  const format=variant(suffix[1].toLowerCase(),info)
  const duration=info.duration??0
  if(!format||!Number.isFinite(duration)||duration<0||duration>900)return
  const stem=clean(name.slice(0,suffix.index))
  const pieces=/^(.+?)\s+[-–—]\s+(.+)$/.exec(stem)
  const wave=format==='wav'
  const title=clean(common.title,wave)||pieces?.[2]||stem
  const artist=clean(common.artist,wave)||pieces?.[1]||clean(common.albumArtist,wave)||'未知艺人'
  if(!title)return
  const file:OnlineFile={local,url,size:local.size,format}
  if(info.sampleRate&&Number.isFinite(info.sampleRate))file.rate=info.sampleRate
  if(info.lossless&&info.bitsPerSample)file.bits=info.bitsPerSample
  return {title,artist,duration,album:clean(common.album,wave),isrc:clean(common.isrcs?.[0]),file,bitrate:info.bitrate||0}
}

function compare(a:Entry,b:Entry){
  const lossless=(x:Entry)=>x.file.format==='flac'||x.file.format==='wav'
  const rank=Number(lossless(b))-Number(lossless(a))
  if(rank)return rank
  if(!lossless(a))return b.bitrate-a.bitrate
  return (b.file.bits||0)-(a.file.bits||0)||(b.file.rate||0)-(a.file.rate||0)||
    Number(b.file.format==='flac')-Number(a.file.format==='flac')
}

function group(entries:Entry[],batch:string){
  // Search tolerates spelling differences. Grouping deliberately keeps
  // punctuation, versions, accents and all artist credits distinct.
  const matching=new Map<string,Entry[][]>(),groups:Entry[][]=[]
  for(const e of entries){
    const key=e.artist.toLowerCase()+'\0'+e.title.toLowerCase()
    const variants=matching.get(key)??[]
    let group=variants.find(list=>list.every(r=>
      (!r.duration||!e.duration||Math.abs(r.duration-e.duration)<=1)&&
      (!r.album||!e.album||r.album===e.album)&&(!r.isrc||!e.isrc||r.isrc===e.isrc)))
    if(!group){
      group=[]
      variants.push(group)
      matching.set(key,variants)
      groups.push(group)
    }
    group.push(e)
  }
  return groups.map((list,i)=>{
    list.sort(compare)
    const {title,artist}=list[0]
    return {id:batch+'s'+i,title,artist,source:'本机音乐',license:'本机文件',page:'',
      duration:list.find(e=>e.duration)?.duration||0,files:list.map(e=>e.file)}
  })
}

export async function indexDevice(files:File[],signal:AbortSignal,progress:(done:number,total:number)=>void):Promise<OnlineSong[]>{
  signal.throwIfAborted()
  if(!files.length)return []
  const {parseBlob}=await import('music-metadata')
  const batch='device:'+(++batchId)+':',results:Entry[]=[]
  let next=0,done=0
  async function load(){
    while(next<files.length){
      signal.throwIfAborted()
      const i=next++
      try{
        const row=await describe(files[i],batch+'f'+i,parseBlob,signal)
        if(row)results[i]=row
      }catch{
        // One corrupt or unavailable file should not prevent reading the rest.
        signal.throwIfAborted()
      }
      signal.throwIfAborted()
      progress(++done,files.length)
      if(done%32===0)await new Promise(resolve=>setTimeout(resolve,0))
    }
  }
  await Promise.all([load(),load(),load()])
  signal.throwIfAborted()
  return group(results.filter(Boolean),batch)
}
