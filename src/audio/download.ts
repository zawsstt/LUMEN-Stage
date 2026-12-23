import { fileAllowed, hasGateway, lookup, maxAudioBytes } from './providers.ts'
import { hasGuest, lookupGuest } from './guest.ts'
import type { OnlineFile, OnlineSong } from './onlineTypes.ts'

// Check the response itself: an HTTP 200 can contain a login page, a preview
// or a differently encoded stream. Never relabel an MP3 as a lossless file.
export async function verifyAudio(file:Blob,format:OnlineFile['format']){
  const header=new Uint8Array(await file.slice(0,65536).arrayBuffer())
  const tag=(at:number,n:number)=>String.fromCharCode(...header.subarray(at,at+n))
  if(format==='flac')return tag(0,4)==='fLaC'
  if(format==='wav'){
    if(tag(0,4)!=='RIFF'||tag(8,4)!=='WAVE')return false
    const view=new DataView(header.buffer)
    for(let p=12;p+10<=header.length;){
      const size=view.getUint32(p+4,true)
      if(tag(p,4)==='fmt '){
        if(p+8+size>header.length)return false
        let codec=view.getUint16(p+8,true)
        if(codec===65534&&size>=40&&p+34<=header.length)codec=view.getUint16(p+32,true)
        return size>=16&&(codec===1||codec===3)
      }
      p+=8+size+size%2
    }
    return false
  }
  if(format==='ogg'||format==='opus')return tag(0,4)==='OggS'
  if(format==='m4a')return tag(4,4)==='ftyp'
  return tag(0,3)==='ID3'||(header[0]===255 && (header[1]&224)===224)
}

class ExpiredTicket extends Error {}

// A queued request can outlive the gateway's 15-minute ticket window. Only
// renew a ticket for the same recording, attribution and file variant.
export async function downloadSong(song:OnlineSong,file:OnlineFile,signal:AbortSignal,progress:(size:number,total:number)=>void){
  signal.throwIfAborted()
  if(file.local instanceof File && song.source==='本机音乐' && file.url.startsWith('device:')){
    if(file.local.size>maxAudioBytes||!await verifyAudio(file.local,file.format))throw new Error('请检查文件格式和大小')
    return file.local
  }
  try{return await downloadFile(file,signal,progress)}
  catch(error){
    if(!(error instanceof ExpiredTicket)||!song.search)throw error
    const rows=song.guest?(await lookupGuest(song.guest,song.search,signal)).songs:await lookup(song.source==='Navidrome'?'personal':'musicdl',song.search,signal)
    const exact=rows.find(s=>s.id===song.id&&s.page===song.page&&s.artist===song.artist&&
      s.title===song.title&&s.license===song.license&&s.duration===song.duration)
    const fresh=exact?.files.find(f=>f.url.startsWith('/')&&f.format===file.format&&
      f.size===file.size&&f.bits===file.bits&&f.rate===file.rate)
    if(!fresh)throw error
    return downloadFile(fresh,signal,progress)
  }
}

export async function downloadFile(file:OnlineFile,signal:AbortSignal,progress:(size:number,total:number)=>void){
  signal.throwIfAborted()
  if(!fileAllowed(file.url,hasGateway()||hasGuest()))throw new Error('此来源不支持直接下载')
  const local=file.url.startsWith('/')
  const large='文件超过 160 MiB，请选择较短的曲目'
  if(file.size>maxAudioBytes)throw new Error(large)
  const controller=new AbortController()
  const cancel=()=>controller.abort()
  signal.addEventListener('abort',cancel,{once:true})
  let timer=setTimeout(cancel,30000)
  try{
    const response=await fetch(file.url,{signal:controller.signal,credentials:'omit',cache:'no-store',
      redirect:local?'error':'follow',referrerPolicy:'no-referrer'})
    if(local&&response.status===410)throw new ExpiredTicket('该版本的下载链接已过期，请重新搜索')
    if(!response.ok||!response.body||response.status===206)throw new Error('音源暂不可用，请重新搜索或更换曲目')
    const actual=new URL(response.url)
    if((!local&&actual.protocol!=='https:')||(local&&actual.origin!==location.origin))throw new Error('无效的音频地址')
    const declared=Number(response.headers.get('Content-Length'))||0
    if(declared>maxAudioBytes)throw new Error(large)
    const reader=response.body.getReader()
    const parts:Uint8Array<ArrayBuffer>[]=[]
    let bytes=0
    let last=-Infinity
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      signal.throwIfAborted()
      bytes+=value.byteLength
      if(bytes>maxAudioBytes)throw new Error(large)
      parts.push(value)
      clearTimeout(timer)
      timer=setTimeout(cancel,30000)
      const now=performance.now()
      if(now-last>=100){progress(bytes,declared||file.size);last=now}
    }
    if(!bytes||(file.size&&bytes!==file.size))throw new Error('音频文件不完整，请重新搜索')
    const result=new File(parts,'online.'+file.format,{type:'audio/'+file.format})
    if(!await verifyAudio(result,file.format))throw new Error('音源返回的格式与标注不符')
    return result
  }catch(e){
    signal.throwIfAborted()
    if(controller.signal.aborted)throw new Error('下载超时，请稍后重试')
    if(e instanceof TypeError)throw new Error('无法连接此音源，请尝试其他歌曲')
    throw e
  }finally{
    clearTimeout(timer)
    controller.abort()
    signal.removeEventListener('abort',cancel)
  }
}
