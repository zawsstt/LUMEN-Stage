// One portable proof, built from actual 1280 x 720 renderings and factory
// Look definitions. No remote images, libraries or running Vite server.
import {readFile,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {config} from '../src/config/runtime.ts'
import {looks,schema,paletteKeys} from '../src/config/schema.ts'
import {serialize,preset} from '../src/config/domains.ts'
import {films} from '../src/stage/sequence.ts'
import {moments} from './moments.mjs'

const deck=[]
const colors=paletteKeys.map(k=>[k,schema[k]])
for(const [id,name] of Object.entries(looks).slice(2)){
  const doc=preset(config,id),v=doc.values
  async function data(mode){
    const frames=[]
    for(const {suffix} of moments){
      const input=await readFile('.qa/plates-book/'+id+'-'+mode+suffix+'.jpg')
      const img=sharp(input),detail=await img.metadata()
      assert.equal(detail.width,1280);assert.equal(detail.height,720)
      const webp=async (image,quality)=>'data:image/webp;base64,'+(await image.webp({quality,effort:3}).toBuffer()).toString('base64')
      frames.push({photo:await webp(img.clone(),92),thumb:await webp(img.resize(208,117),81)})
    }
    return frames
  }
  const [a,b,c,d]=films[v.pattern].map(i=>schema.routing.labels[i])
  deck.push({id,name,palette:colors.map(([key,label])=>[label.label,v[key]]),
    maps:[a,b,c===d?c:c+' / '+d],
    wall:await data('wall'),split:await data('split'),json:serialize(doc)})
}
const base=await readFile('dev/lookbook.html','utf8')
const html=base.replace('/*PLATES*/',()=>JSON.stringify(deck).replaceAll('<','\\u003c'))
  .replace('/*MOMENTS*/',()=>JSON.stringify(moments))
await writeFile('docs/Look色卡.html',html)
console.log('Colour book',deck.length,'looks',deck.length*moments.length*2,'plates',Buffer.byteLength(html),'bytes')
