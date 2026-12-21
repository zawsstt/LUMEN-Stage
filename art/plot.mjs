// Extract the actual stage builder's mesh coordinates, addresses and motion.
// No browser, screenshots or independently traced copy of the stage required.
import {createServer} from 'vite'
import * as T from 'three/webgpu'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {panels,CHANNELS} from '../src/stage/channels.ts'
import {Sequence} from '../src/stage/sequence.ts'
import {Director,silent} from '../src/engine/director.ts'
import {config} from '../src/config/runtime.ts'
import {tracks,scores} from '../src/audio/catalog.ts'
import {Orchestra} from '../src/audio/synth.ts'

async function rehearsal(song,start,seconds){
  const rate=48000,first=Math.round(start*rate),n=Math.round(seconds*rate)
  const l=new Float32Array(first+n),r=l.slice()
  new Orchestra(song,rate).render(l,r,0)
  const b=Buffer.alloc(44+4*n)
  b.write('RIFF');b.writeUInt32LE(36+4*n,4);b.write('WAVEfmt ',8)
  b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22)
  b.writeUInt32LE(rate,24);b.writeUInt32LE(4*rate,28)
  b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(4*n,40)
  let peak=0
  for(let i=first;i<first+n;i++)peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]))
  assert.ok(peak>.01)
  for(let i=0;i<n;i++){
    const k=25500/peak*Math.min(1,i/640,(n-i)/640)
    b.writeInt16LE(Math.round(k*l[first+i]),44+4*i)
    b.writeInt16LE(Math.round(k*r[first+i]),46+4*i)
  }
  await writeFile('.qa/Tide-Rehearsal.wav',b)
}

const server=await createServer({appType:'custom',server:{middlewareMode:true,hmr:false,watch:null},logLevel:'error'})
try{
  const load=file=>server.ssrLoadModule('/src/stage/'+file+'.ts')
  const [{rig},{buildCrown,mapScreens},{deck},{fixtures},{hardware},{pools},{consoleDeck},{performer}]=
    await Promise.all(['rig','crown','deck','fixtures','hardware','pools','booth','performer'].map(load))
  const group=new T.Group(),stage=rig(),show=new Sequence(),cam=new T.PerspectiveCamera()
  // Force a single distance band so instance IDs cannot change while baking.
  cam.position.set(0,3,200)
  const shape=new T.BoxGeometry(),kit=new Proxy({},{get:()=>shape})
  const mat=new T.MeshBasicNodeMaterial()
  buildCrown(stage)
  deck(stage)
  consoleDeck(group,stage,mat)
  const act=performer(group,kit,show)
  const rigging=hardware(group,stage,kit,mat,mat)
  const light=fixtures(group,stage,new T.DataTexture(),show,pools(),rigging)
  const structure=stage.metal.finish(group,mat,'Frame')
  const tape=stage.tape.finish(group,mat,'Edge')
  const tiny=stage.diodes.finish(group,mat,'Diodes')
  const mapping=stage.led.finish(group,mat,'Video').geometry
  mapScreens(mapping)
  const backing=stage.panels.finish(group,mat,'Cladding').geometry
  const d=new Director(),song=tracks.find(t=>t.id==='tide')
  const fps=48,seconds=7.5,start=26.25
  const count=seconds*fps
  const frame=Object.create(null)
  const decimals=v=>Math.round(v*1e5)/1e5
  const list=a=>Array.from(a,decimals)
  const point=a=>list(a.toArray())
  const sheet=geo=>Object.fromEntries(Object.entries(geo.attributes)
    .filter(([k])=>k!=='normal').map(([name,attr])=>[name,list(attr.array)]))
  const pick=name=>group.getObjectByName('Rig / '+name)
  const batch=obj=>{
    const mat=new T.Matrix4(),out=[]
    for(let i=0;i<obj.count;i++){
      obj.getMatrixAt(i,mat)
      out.push(list(mat.elements))
    }
    return {pose:out,color:obj.instanceColor?list(obj.instanceColor.array):null,
      channel:obj.geometry.attributes.address?list(obj.geometry.attributes.address.array):null}
  }
  const table={fps,count,start,panels,mapping:sheet(mapping),backing:sheet(backing),
    frame:batch(structure),tape:batch(tape),tiny:batch(tiny),console:batch(group.getObjectByName('Jog wheels')),
    fixtures:Object.fromEntries(['lasers','wash','beams','spots','blinders'].map(k=>[k,stage[k].map(point)])),
    fixed:{Array:batch(pick('Array')),RearTile:batch(pick('RearTile')),Twin:batch(pick('Twin'))},
    animation:[],poses:[],artist:[]}
  const color1=new T.Color(),color2=color1.clone(),color3=color1.clone(),white=color1.clone()
  const baseTint=color1.clone(),highlight=color1.clone(),lamp=color1.clone()
  const pack=(dst,tint,level)=>{
    dst.push(decimals(tint.r*level),decimals(tint.g*level),decimals(tint.b*level))
  }
  for(let i=0;i<count;i++){
    const t=start+i/fps
    const state=d.cue(config.defaults,song,t,t,silent,true)
    d.protect(state)
    Object.assign(frame,state,d.frame)
    show.update(frame)
    color1.set(state.primary);color2.set(state.secondary);color3.set(state.reply);white.set(state.strobeColor)
    const led=[],levels=[],a=show.pixels
    for(const p of panels){
      const k=p.id*4,j=k+4*CHANNELS
      const program=(a[j+3]?0:a[k]/127.5)*state.led
      baseTint.copy(color1).lerp(color2,(p.wing?p.row%2:p.petal?p.half:p.slot%2)?.67:.24)
        .lerp(color3,a[k+3]/255)
      const hard=state.strikeStyle===1
      const glint=show.texture[CHANNELS*8+k+2]/255
      const impulse=state.strobePeak*state.led*a[j]/255
      highlight.copy(white).lerp(color2,hard?0:state.strobeTint*.84)
      lamp.copy(baseTint).multiplyScalar(program)
        .add(highlight.multiplyScalar(impulse*(hard?1:.67)))
      lamp.add(highlight.copy(color2).multiplyScalar(glint*state.strobePeak*state.led*.36))
      pack(led,lamp,1)
      levels.push(decimals((a[j+3]?0:a[k+1]/127.5)*state.led+impulse*(hard?1:.52)))
    }
    table.animation.push({led,levels,heads:list([...show.beams,...show.spots]),look:frame.look,layout:show.layout})
    if(i%4!==0&&i!==count-1)continue
    light(frame,cam)
    act(frame)
    group.updateMatrixWorld(true)
    const head=pick('OpticLow'),base=pick('YokeLow')
    assert.equal(head.count,144)
    assert.equal(base.count,144)
    const pose={time:i+1},body=[]
    for(const [name,mesh] of [['Optic',head],['Yoke',base]]){
      if(!i)table.fixed[name]=batch(mesh)
      const values=pose[name]=[]
      const q=new T.Quaternion(),m=new T.Matrix4(),v=new T.Vector3(),s=v.clone()
      for(let j=0;j<mesh.count;j++){
        mesh.getMatrixAt(j,m)
        m.decompose(v,q,s)
        values.push(...point(q))
      }
    }
    group.getObjectByName('Headliner').traverse(obj=>{
      if(obj.isMesh)body.push([obj.name,list(obj.matrixWorld.elements)])
    })
    table.artist.push(body)
    table.poses.push(pose)
  }
  const ids=new Set(table.mapping.mapping.filter((_,i)=>i%3===2))
  assert.equal(ids.size,CHANNELS)
  assert.equal(table.tape.channel.length,table.tape.pose.length)
  assert.equal(table.animation.length,360)
  await mkdir('.qa',{recursive:true})
  const json=JSON.stringify(table)
  await writeFile('.qa/plot.json',json)
  await rehearsal(scores.find(s=>s.id===song.id),start,seconds)
  console.log('Metric stage',ids.size,'LEDs',table.frame.pose.length,'structural parts',table.tape.pose.length,
    'strips',table.fixed.RearTile.pose.length,'tile backs',table.poses.length,'mechanical poses',json.length,'bytes')
}finally{await server.close()}
