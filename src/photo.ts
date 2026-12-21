import type { Track } from './audio'
export type Photograph=Pick<Track,'id'|'title'|'artist'>&{
  image:HTMLCanvasElement;look:string;time:number;filter:string
}

export async function exposePhoto({image,title,artist,look,time,filter}:Photograph) {
  const w=image.width,h=image.height, pad=w*.027
  // Always export a fresh copy. Saving twice must not stack the filter,
  // gradient or lettering over the captured frame.
  const sheet=document.createElement('canvas')
  sheet.width=w;sheet.height=h
  const ctx=sheet.getContext('2d')!
  if(filter!=='原色'){
    ctx.filter=filter==='银盐'?'grayscale(1) contrast(1.18)':'sepia(.4) saturate(1.34)'
  }
  ctx.drawImage(image,0,0)
  ctx.filter='none'
  const grad=ctx.createLinearGradient(0,h*.69,0,h)
  grad.addColorStop(0,'transparent');grad.addColorStop(1,'#000c')
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#fff';ctx.font='bold '+w*.024+'px sans-serif'
  ctx.fillText('L U M E N',pad,h-pad)
  ctx.textAlign='right';ctx.font=w*.015+'px sans-serif'
  ctx.fillText(artist+'   /   '+title+'     ·     '+look+'     ·     '+Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0'),w-pad,h-pad,w*.6)
  const blob=await new Promise<Blob|null>(resolve=>sheet.toBlob(resolve,'image/jpeg',.94))
  if(!blob)throw new Error('照片生成失败')
  return URL.createObjectURL(blob)
}
