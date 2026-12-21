export const targetRate=22050

// Only one packet is in flight, even for a 15 minute file. Source blocks span
// whole seconds, so the resampling phase is continuous across block boundaries.
export function appendMono(mono:Float32Array,written:number,channels:Float32Array[],frames:number,sourceRate:number){
  const length=Math.round(frames*targetRate/sourceRate)
  const ratio=sourceRate/targetRate
  for (const channel of channels) {
    for (let i=0;i<length;i++) {
      const p=i*ratio, j=Math.floor(p), blend=p-j
      const next=channel[Math.min(frames-1,j+1)]
      const a=channel[j] + blend*(next-channel[j])
      const b=next + blend*(channel[Math.min(frames-1,j+2)]-next)
      mono[written+i]+=(ratio>=2 ? .5*(a+b) : a)/channels.length
    }
  }
  return length
}
