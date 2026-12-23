// Numeric addresses are part of saved desk files. Keep 8 for the legacy bus.
export const Scene={
  idle:0,dragon:1,lance:2,moon:3,orbit:4,peaks:5,cranes:6,strings:7,classic:8,
  armillary:9,jelly:10,manta:11,bloom:12,aurora:13,storm:14,caldera:15,voyager:16,
  city:17,dunes:18,harbor:19,rail:20,phoenix:21,
  shutter:22,scales:23,sails:24,mercury:25,lenses:26,ridges:27,skyline:28,tunnel:29,
  poles:30,spectrum:31,speedway:32,crystals:33,
} as const

export const sceneLabels=[
  '自动选景','游龙逐珠','光梭贯穿','潮汐月轮','星轨引力','千峰云海','折纸飞鸟','弦光共振','经典图案',
  '鎏金浑仪','深海浮灯','碧海飞翼','琉璃花信','雪境极光','风暴之眼','熔岩铸星','星际航标',
  '霓城夜航','沙海星门','月港千帆','云海列车','朱雀振翅',
  '赤金光阑','铜铸鳞甲','折面风帆','流银潮汐','琉璃回廊','音浪山脊','悬城投影','极夜隧道',
  '磁极列阵','分光晶栅','竞速天际','星棱矩阵'
] as const
export const isMotif=(id:number)=>id>=Scene.shutter&&id<=Scene.crystals
export const isStory=(id:number)=>id>0&&id!==Scene.classic&&id<Scene.shutter

export const Relay={auto:0,wall:1,answer:2,rows:3,iris:4,ripple:5,converge:6,shuttle:7,braid:8,echo:9} as const
export const relayLabels=['跟随乐句','全景同屏','左右应答','三排接力','花瓣开合','圆心扩散','两翼汇聚','穿屏追光','交错编织','分区回声'] as const
// URL slugs are deliberately independent of translated labels.
function lookup(library:Record<string,number>,name:string|null){
  return name&&Object.hasOwn(library,name)?library[name]:0
}
export const sceneId=(name:string|null)=>lookup(Scene,name)
export const sceneName=(id:number)=>Object.keys(Scene).find(key=>sceneId(key)===id)
export const relayId=(name:string|null)=>lookup(Relay,name)
export const relayName=(id:number)=>Object.keys(Relay).find(key=>relayId(key)===id)
