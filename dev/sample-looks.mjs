// Generate standalone, importable examples. These do not overwrite the project's
// saved domains and are never loaded implicitly in production.
import {mkdir,writeFile} from 'node:fs/promises'
import {config} from '../src/config/runtime.ts'
import {preset,serialize} from '../src/config/domains.ts'
import {Layout,Move} from '../src/stage/sequence.ts'
import {panels,RIM,OFF,IRIS,ECLIPSE,SLITS,FACETS,METER,CHEVRON,TUNNEL} from '../src/stage/channels.ts'
const base='docs/looks'
await mkdir(base,{recursive:true})
function patch(p){
  if(p.wing){
    if(p.row===2)return (p.lane%3===1)?OFF:p.side<0?METER:SLITS
    if(p.row===1)return p.lane%2?TUNNEL:OFF
    return p.side<0?CHEVRON:METER
  }
  if(p.petal){
    if(p.inner)return p.half?ECLIPSE:FACETS
    if(p.lane%3===0)return OFF
    return p.half?SLITS:TUNNEL
  }
  return p.id<RIM?IRIS:ECLIPSE
}
const examples=[
  ['L11','pool',{primary:'#ed1f86',secondary:'#19e4ff',accent:'#e2fcff',reply:'#fc218f',
    screenRoute:Layout.solo,coreMedia:ECLIPSE,coreLevel:.54,trimLevel:.33,beamRoute:Move.floor,
    beamWidth:.79,spotLevel:1.68,led:.89,beam:1.36,laser:0,strobeMode:3,strobePeak:5.8,strobeWidth:65}],
  ['L05','reply',{primary:'#436aff',secondary:'#a2ebff',accent:'#ffffff',reply:'#ff5a31',
    screenRoute:Layout.mixed,coreMedia:TUNNEL,petalMedia:SLITS,leftMedia:CHEVRON,rightMedia:FACETS,
    led:1.22,strobeMode:4,strobeColor:'#e7fbff',strobePeak:9.1,strobeWidth:67,beamRoute:Move.alternate,gateLength:.49,laser:0}],
  ['L02','mosaic',{primary:'#1bbfb9',secondary:'#769aff',accent:'#ffe6ce',reply:'#ff6533',
    screenRoute:Layout.patch,routing:panels.map(patch).join(''),led:.84,trimLevel:.52,strobeMode:5,
    strobePeak:7,strobeWidth:63,beamRoute:Move.relay,chaseRate:1,beam:1.2,beamWidth:.83}],
  ['L08','wall',{primary:'#ad0808',secondary:'#ff421b',accent:'#ffc9a8',reply:'#ffbe1e',
    screenRoute:Layout.canvas,beamRoute:Move.fan,led:1.17,laser:.85,
    beamWidth:.61,strobeMode:2,strobePlate:2,strobeColor:'#ffddb3',strobePeak:7.3,strobeWidth:103,gateLength:.8}]
]
for(const [id,name,settings] of examples){
  const doc=preset(config,id)
  Object.assign(doc.values,settings)
  await writeFile(base+'/'+id+'-'+name+'.json',serialize(doc))
}
