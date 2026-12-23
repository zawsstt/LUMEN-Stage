// Wide diptychs each contain two independent full-width panoramas.
// URLs stay local in development, the static build and the offline cache.
const sources={
  claw:new URL('./plates/claw.webp',import.meta.url).href,
  pearl:new URL('./plates/pearl.webp',import.meta.url).href,
  head:new URL('./plates/head.webp',import.meta.url).href,
  scales:new URL('./plates/scales.webp',import.meta.url).href,
  mist:new URL('./plates/mist.webp',import.meta.url).href,
  titan:new URL('./plates/titan.webp',import.meta.url).href,
  land:new URL('./plates/land.webp',import.meta.url).href,
  void:new URL('./plates/void.webp',import.meta.url).href,
  lacquer:new URL('./plates/lacquer.webp',import.meta.url).href,
  meridian:new URL('./plates/meridian.webp',import.meta.url).href,
  passage:new URL('./plates/passage.webp',import.meta.url).href,
  tempest:new URL('./plates/tempest.webp',import.meta.url).href,
  zenith:new URL('./plates/zenith.webp',import.meta.url).href,
  vermillion:new URL('./plates/vermillion.webp',import.meta.url).href,
}
type Name=keyof typeof sources
export const plates:Partial<Record<Name,HTMLImageElement>>={}
export let generation=0
let loading:Promise<void>|undefined
export function loadPlates(){
  // Rendering can begin before the decor. A delayed or missing plate must
  // never hold the audio transport or leave the entrance button disabled.
  return loading??=Promise.all((Object.keys(sources) as Name[]).map(async name=>{
    const image=new Image()
    image.decoding='async'
    image.src=sources[name]
    try{
      await image.decode()
      if(image.naturalWidth){
        plates[name]=image
        generation++
      }
    }catch{ /* Keep the live rig available when a texture is offline. */ }
  })).then(()=>{})
}
