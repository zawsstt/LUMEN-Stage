export class RateLimited extends Error {}
export async function metadata(url:URL|string,signal:AbortSignal) {
  signal.throwIfAborted()
  const resp=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error'})
  const limit=2*1024*1024
  if(!resp.ok||!resp.body||Number(resp.headers.get('Content-Length'))>limit){
    await resp.body?.cancel()
    if(resp.status===429)throw new RateLimited('请稍后再试')
    throw new Error('曲库暂不可用')
  }
  const reader=resp.body.getReader()
  const decoder=new TextDecoder()
  let text='',bytes=0
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    bytes+=value.byteLength
    if(bytes>limit){await reader.cancel();throw new Error('曲目信息过大')}
    text+=decoder.decode(value,{stream:true})
  }
  return JSON.parse(text+decoder.decode())
}
