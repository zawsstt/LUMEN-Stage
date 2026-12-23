import { sceneLabels,relayLabels } from '../engine/repertoire.ts'
import { CHANNELS } from '../stage/channels.ts'

export const groups = [
  '渲染与后处理', '昼夜与天气', '灯光与 Look', '烟花与特效',
  '人群与微动', '音频与分析', '机位与交互', '画质档位'
] as const

export type Group = typeof groups[number]
export type Domain = 'global' | 'look' | 'day' | 'analysis' | 'camera' | 'tier'
export const tiers = ['Low', 'Medium', 'High', 'Ultra'] as const
export type Quality = typeof tiers[number]
export const looks = {
  L00: '待机', L01: '轮廓开场', L02: '冰蓝螺旋', L03: '黑白欧普', L04: '冷银',
  L05: '白色重拍', L06: '激光穹顶', L07: '金色庆典', L08: '赤焰', L09: '霓虹水晶',
  L10: '紫色曼陀罗', L11: '粉晶', L12: '终场'
} as const

const [render, sky, light, effects, people, sound, camera, quality] = groups
type Options = { domain?: Domain, dynamic?: boolean, rebuild?: boolean, reanalyze?: boolean, derived?: boolean }
const live = { dynamic: true }
const perLook = { domain: 'look' } as const
const rebuild = { rebuild: true }
const analysis = { domain: 'analysis' } as const
const threshold = { ...analysis, reanalyze: true }

function base(group: Group, label: string, options: Options) {
  const domain: Domain = options.domain ?? (
    group === light ? 'look' : group === sky ? 'day' : group === camera ? 'camera' :
    group === quality ? 'tier' : 'global'
  )
  return {
    group, label, domain,
    effect: options.rebuild ? 'rebuild' as const : 'hot' as const,
    dynamic: options.dynamic ?? (domain === 'look'),
    derived: !!options.derived,
    reanalyze: !!options.reanalyze
  }
}
function number(group: Group, label: string, value: number, min: number, max: number, step: number,
  unit = '', opts: Options = {}) {
  return { ...base(group, label, opts), kind: 'number' as const, default: value, min, max, step, unit }
}
function toggle(group: Group, label: string, value: boolean, opts: Options = {}) {
  return { ...base(group, label, opts), kind: 'boolean' as const, default: value, unit: '', min: 0, max: 1, step: 1 }
}
function color(label: string, value: string, palette=true) {
  return { ...base(light, label, live), kind: 'color' as const, palette, default: value, unit: 'sRGB', min: 0, max: 255, step: 1 }
}
function program(label:string,labels:readonly string[]) {
  return {...number(light,label,0,0,labels.length-1,1),labels}
}
const feeds = ['随编排','全景画布','虹膜','棱镜','箭阵','频谱','熄屏','光栅','深井','日蚀']

export const schema = {
  exposure: number(render, '曝光', 1, .1, 4, .01, '×', live),
  autoExposure: toggle(render, '自动曝光', true),
  bloom: number(render, '泛光', .45, 0, 2, .01),
  grain: number(render, '胶片颗粒', .03, 0, .15, .001),
  vignette: number(render, '暗角', .34, 0, 1, .01),
  focus: number(render, '景深', 0, 0, 1, .01),
  reduceFlash: toggle(render, '减少闪烁', false),
  reduceMotion: toggle(render, '减少动态', false),

  hour: number(sky, '时刻', 22, 0, 24, .01, 'h', live),
  cycle: number(sky, '日长 · 0 停止', 0, 0, 3600, 1, 's'),
  day: number(sky, '日照', 0, 0, 1, .01, '', { ...live, derived: true }),
  curve: { ...base(sky, '日照曲线', {}), kind: 'curve' as const,
    default: [0, 0, .18, .84, 1, .88, .26, 0], min: 0, max: 1, step: .01, unit: '' },
  fog: number(sky, '雾密度', 1, 0, 3, .01, '×', live),
  wind: number(sky, '风速', 1, 0, 5, .01, '×'),
  rain: number(sky, '降雨', 0, 0, 1, .01),

  primary: color('主色', '#2241ed'),
  secondary: color('辅色', '#00c7fa'),
  accent: color('强调色', '#c2faff'),
  reply: color('应答色', '#ffab5c'),
  pattern: { ...number(light, '屏幕图案', 2, 0, 12, 1),
    labels:['00 待机环','01 轮廓','02 五臂螺旋','03 同心欧普','04 波纹','05 八臂旋涡','06 涟漪',
      '07 放射轮','08 焰舌','09 棱晶','10 曼陀罗','11 切面','12 十六瓣星芒'] },
  cinema: program('联屏画面',sceneLabels),
  cinemaRoute: program('分块联动',relayLabels),
  cinemaLength: program('单景时长',['自动时长','16 拍','32 拍','48 拍']),
  screenRoute: program('屏幕编排',['自动','合屏','分区混播','左右应答','逐片追逐','圆屏独奏','熄屏','仅绘制分片']),
  routing:{...base(light,'舞台分片',{dynamic:false}),kind:'patch' as const,
    labels:feeds,default:'0'.repeat(CHANNELS),min:0,max:feeds.length-1,step:1,unit:'路'},
  coreMedia: program('圆屏内容',feeds),
  petalMedia: program('花瓣内容',feeds),
  leftMedia: program('左翼内容',feeds),
  rightMedia: program('右翼内容',feeds),
  coreLevel: number(light,'圆屏亮度',1,0,2,.01,'×'),
  petalLevel: number(light,'花瓣亮度',1,0,2,.01,'×'),
  wingLevel: number(light,'侧翼亮度',1,0,2,.01,'×'),
  trimLevel: number(light,'轮廓灯带',1,0,2,.01,'×'),
  led: number(light, 'LED', 1, 0, 5, .01, '×'),
  strikeStyle: program('击拍方式',['融入图案','硬切频闪']),
  strobeMode: program('屏闪编排',['随乐句','关闭','底鼓重拍','军鼓分片','交错双击','音符点闪']),
  strobePlate: program('屏闪画面',['随乐句','纯色','碎晶','切线','反相']),
  strobeColor: color('屏闪颜色','#ffffff',false),
  strobeTint: number(light,'图案染色',.82,0,1,.01,'×'),
  strobeTail: number(light,'流光尾长',.36,0,.8,.01,'拍'),
  strobePeak: number(light,'屏闪峰值',5.6,0,16,.1,'×'),
  strobeWidth: number(light,'闪光宽度',82,35,160,1,'ms'),
  beamRoute: program('光束编排',['自动','扇形开合','镜像追光','奇偶交替','左右接力','四点落光','收灯']),
  chaseRate: number(light,'追逐速率',1,.25,2,.25,'×'),
  gateLength: number(light,'余辉时长',.68,.15,1.8,.01,'拍'),
  beamWidth: number(light,'束宽',1,.3,2,.01,'×'),
  spotLevel: number(light,'舞池落光',1,0,2,.01,'×'),
  beam: number(light, '光束', 1, 0, 5, .01, '×'),
  laser: number(light, '激光', 1, 0, 5, .01, '×'),
  laserHeight: number(light, '激光最低高度', 9, 5, 16, .1, 'm', { domain: 'global' }),
  speed: number(light, '运动速度', 1, 0, 3, .01, '×'),
  flash: number(light, '重拍闪光', .4, 0, 1, .01),

  fireworks: number(effects, '烟花', 1, 0, 3, .01, '×', perLook),
  gravity: number(effects, '重力', 9.8, 1, 20, .1, 'm/s²'),
  flame: number(effects, '火焰', 1, 0, 3, .01, '×', perLook),
  co2: number(effects, 'CO₂', 1, 0, 3, .01, '×', perLook),

  crowd: number(people, '人群密度', 1, 0, 1, .01),
  sway: number(people, '摆动', 1, 0, 3, .01, '×', live),
  jump: number(people, '跳跃', 1, 0, 2, .01, '×', live),

  volume: number(sound, '主音量', .6, 0, 1, .01),
  lightOffset: number(sound, '灯光提前量', 0, -250, 250, 5, 'ms'),
  spatial: toggle(sound, '空间音频', true),
  limiter: { ...toggle(sound, '主限幅 · 常开', true), default: true as const, min: 1 },
  dropThreshold: number(sound, 'Drop 阈值', .5, 0, 1, .01, '', threshold),
  buildThreshold: number(sound, 'Build 阈值', .3, 0, 1, .01, '', threshold),
  micGain: number(sound, '麦克风增益', 1, 0, 5, .01, '×', analysis),
  micThreshold: number(sound, '麦克风门限', .15, 0, 1, .01, '', analysis),

  fov: number(camera, '视场角', 55, 30, 100, 1, '°'),
  walkSpeed: number(camera, '步速', 4, 1, 12, .1, 'm/s'),
  sensitivity: number(camera, '灵敏度', 1, .1, 3, .01, '×'),
  shake: number(camera, '镜头微震', 1, 0, 2, .01, '×'),

  quality: { ...base(quality, '档位', { domain: 'global', ...rebuild }), kind: 'enum' as const,
    default: 'High' as Quality, choices: tiers, min: 0, max: tiers.length - 1, step: 1, unit: '' },
  resolution: number(quality, '渲染比例', .85, .4, 1.5, .01, '×', rebuild),
  particleCap: number(quality, '粒子上限', 80000, 1000, 300000, 1000, '', rebuild),
  shadowSize: { ...number(quality, '阴影分辨率', 1024, 256, 4096, 256, 'px', rebuild),
    choices: [256, 512, 1024, 2048, 4096] },
  volumetric: toggle(quality, '体积雾', false, rebuild)
}

export type Key = keyof typeof schema
export type ValueMap = { [K in Key]: typeof schema[K]['default'] }
export type State = Omit<ValueMap, 'curve'>
export type StateKey = keyof State
export const keys = Object.keys(schema) as Key[]
export const presetKeys = keys.filter(k => !schema[k].derived)
export const isStateKey = (key: Key): key is StateKey => key !== 'curve'
export const liveKeys = keys.filter(isStateKey).filter(k => schema[k].dynamic)
export const paletteKeys = liveKeys.filter(k => {
  const s=schema[k]
  return s.kind==='color'&&s.palette
})
export const defaults = Object.fromEntries(keys.map(k => [k, schema[k].default])) as ValueMap

const replies=['#9ddcff','#ffa754',defaults.reply,'#a4badc','#78dcff','#ffa15b','#608fff',
  '#fa4931','#ffb938','#49c7ff','#569dff','#ffac71','#ffa764']
const lookBase = Object.fromEntries(keys.filter(k=>schema[k].domain==='look').map(k=>[k,defaults[k]]))
// Palette and cue-specific defaults are separate from the invariant schema ranges.
const scene = (pattern: number, primary: string, secondary: string, accent: string,
  led: number, beam: number, laser: number, speed: number, flash: number,
  weights: Partial<Pick<State,'fireworks' | 'flame' | 'co2'>> = {}) =>
  ({ ...lookBase, pattern, primary, secondary, accent, reply:replies[pattern], led, beam, laser, speed, flash, ...weights })

export const lookDefaults = {
  L00: scene(0, '#6779ff','#ae9cff','#eef7ff', .08, 0, 0, .25, 0),
  L01: scene(1, '#596ecb','#bfcaff','#f4fbff', .5, .8, .08, .52, .05),
  L02: scene(defaults.pattern, defaults.primary, defaults.secondary, defaults.accent,
    defaults.led, defaults.beam, defaults.laser, defaults.speed, defaults.flash),
  L03: scene(3, '#29334c','#c2d0e3','#ffffff', .95, .94, .4, 1.3, .42),
  L04: scene(4, '#3d72ca','#a5d1fa','#f2fbff', .95, 1.45, .55, .88, .28, { flame:.72 }),
  L05: scene(5, '#5976b5','#cfecff','#ffffff', 1.35, 1.65, .3, 1.2, .8),
  L06: scene(6, '#5030fa','#00e8bd','#abfff9', .7, .6, 1.8, .98, .27),
  L07: scene(7, '#df3c08','#ffac24','#fff2bb', 1.15, 1.13, .25, .8, .44, { fireworks:1.08, co2:.86 }),
  L08: scene(8, '#c20519','#ff470a','#ffb751', 1.2, 1.07, 1.05, 1.28, .64, { flame:1.12, co2:.8 }),
  L09: scene(9, '#007e84','#38fd94','#c1ffd1', .96, .75, 1.3, 1.15, .46, { co2:1.08 }),
  L10: scene(10,'#4516df','#b546ee','#dcc8ff', .97, .84, .5, .72, .17),
  L11: scene(11,'#a30c79','#ff407f','#ffcfde', 1.1, .94, .78, .94, .27),
  L12: scene(12,'#6024fb','#c269fd','#ffe1f5', 1.22, 1.3, 1.15, 1.25, .6)
} satisfies Record<keyof typeof looks, Partial<State>>

export const tierDefaults: Record<Quality, Partial<State>> = {
  Low: { resolution: .6, particleCap: 15000, shadowSize: 256, volumetric: false },
  Medium: { resolution: .7, particleCap: 40000, shadowSize: 512, volumetric: false },
  High: { resolution: defaults.resolution, particleCap: defaults.particleCap, shadowSize: defaults.shadowSize, volumetric: defaults.volumetric },
  Ultra: { resolution: 1, particleCap: 200000, shadowSize: 2048, volumetric: true }
}
