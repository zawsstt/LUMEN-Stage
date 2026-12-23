import type { Score, Track } from './types.ts'

// Compositions are small event scores. The synthesizer and the lighting desk
// both read the same bar boundaries, including the last beat before a drop.
export const scores: Score[] = [
  {
    id: 'tide', title: '潮汐引力', artist: '澜序', aliases: 'lanxu lx tidal chaoxiyinli cxyl',
    genre: 'Melodic House', bpm: 128, tonic: 33, voice: 'glass',
    roots: [0, 5, 2, 6], hook: [9,-1,7,4, -1,7,9,11, 9,7,-1,6, 4,-1,2,4],
    cues: [[0,'intro','L02',.45], [8,'build','L06',.64], [16,'drop','L02',.91],
      [32,'breakdown','L10',.37], [40,'verse','L11',.52], [48,'build','L04',.78],
      [56,'drop','L12',1], [72,'outro','L01',.31]],
    bars: 80, pyro: {56:'crown'},
  },
  {
    id: 'halide', title: 'Halide', artist: 'NOMA/7', aliases: 'noma7 noma seven n7 卤光 luguang lg',
    genre: 'Peak Time Techno', bpm: 140, tonic: 29, voice: 'acid',
    roots: [0, 0, 5, 3, 0, 0, 6, 5], hook: [0,7,0,7, 0,4,0,6, 0,7,0,9, 0,7,11,4],
    cues: [[0,'intro','L03',.53],[8,'verse','L09',.67],[24,'build','L06',.8],
      [32,'drop','L08',1],[48,'breakdown','L01',.31],[56,'build','L04',.62],
      [64,'drop','L03',.91],[80,'outro','L02',.42]],
    bars: 88, pyro: {32:'fan'},
  },
  {
    id: 'amber', title: '落日航线', artist: '琥珀岛', aliases: 'hupodao hpd amber luorihangxian lrhx sunset',
    genre: 'Future Bass', bpm: 148, tonic: 31, voice: 'silk',
    roots: [5, 6, 0, 2], hook: [11,-1,9,7, 6,7,-1,4, 6,7,9,-1, 8,6,4,6],
    cues: [[0,'intro','L11',.36],[8,'verse','L02',.58],[16,'build','L04',.76],
      [24,'drop','L07',.9],[40,'breakdown','L11',.32],[56,'build','L10',.62],
      [64,'drop','L12',1],[80,'outro','L07',.3]],
    bars: 88, pyro: {64:'willow'},
  },
  {
    id: 'prism', title: 'Prism Shift', artist: 'KILO HZ', aliases: 'kilohz khz kilohertz 棱镜 lengjing lj',
    genre: 'Bass House', bpm: 126, tonic: 30, voice: 'brass',
    roots: [0, 0, 3, 5], hook: [7,4,-1,2, 0,-1,0,4, 7,4,-1,2, 4,5,4,2],
    cues: [[0,'intro','L09',.44],[8,'build','L03',.62],[16,'drop','L06',.9],
      [32,'verse','L10',.62],[40,'build','L04',.75],[48,'drop','L09',.96],[64,'outro','L03',.38]],
    bars: 72, pyro: {48:'rings'},
  },
  {
    id: 'drift', title: '夜航漂流', artist: '澜序', aliases: 'lanxu lx yehangpiaoliu yhpl drift',
    genre: 'Progressive', bpm: 122, tonic: 31, voice: 'glass',
    roots: [3, 5, 0, 6], hook: [4,6,7,11, 9,7,4,-1, 5,6,7,9, -1,7,6,4],
    cues: [[0,'intro','L01',.36],[8,'verse','L10',.5],[24,'build','L02',.77],
      [32,'drop','L06',.95],[48,'breakdown','L11',.39],[56,'build','L04',.68],
      [64,'drop','L07',.92],[80,'outro','L01',.28]],
    bars: 88, pyro: {32:'split'},
  },
  {
    id: 'nine', title: 'Sector 09', artist: 'NOMA/7', aliases: 'noma7 noma seven n7 sector09 第九区 dijiuqu djq',
    genre: 'Acid Techno', bpm: 136, tonic: 32, voice: 'acid',
    roots: [0, 0, 0, 6], hook: [0,4,0,7, 4,0,11,0, 4,7,0,4, 0,7,0,2],
    cues: [[0,'intro','L01',.33],[8,'verse','L09',.57],[16,'build','L03',.74],
      [24,'drop','L09',.93],[40,'breakdown','L02',.45],[48,'build','L06',.65],
      [56,'drop','L08',.99],[72,'outro','L03',.4]],
    bars: 80, pyro: {56:'palm'},
  },
  {
    id: 'halo', title: '光的半径', artist: '琥珀岛', aliases: 'hupodao hpd amber guangdebanjing gdbj halo',
    genre: 'Chillwave', bpm: 98, tonic: 34, voice: 'silk',
    roots: [2, 0, 6, 5], hook: [9,7,-1,4, 6,7,-1,9, 8,7,6,4, -1,-1,2,4],
    cues: [[0,'intro','L11',.37],[8,'verse','L07',.56],[16,'build','L10',.6],
      [24,'drop','L11',.82],[40,'breakdown','L02',.43],[48,'outro','L07',.31]],
    bars: 56, pyro: {},
  },
  {
    id: 'ignition', title: 'Ignition', artist: 'KILO HZ', aliases: 'kilohz khz kilohertz 点燃 dianran dr',
    genre: 'Big Room', bpm: 132, tonic: 29, voice: 'brass',
    roots: [0, 5, 6, 4], hook: [11,-1,9,7, -1,6,7,9, 11,-1,9,7, 6,4,6,7],
    cues: [[0,'intro','L08',.52],[8,'build','L04',.68],[16,'drop','L07',.87],
      [32,'verse','L11',.53],[40,'build','L06',.77],[48,'drop','L12',1],[64,'outro','L08',.38]],
    bars: 72, pyro: {48:'peony'},
  },
]

export const tracks: Track[] = scores.map(song => {
  const bar = 240 / song.bpm
  const sections = song.cues.map(([i, type, look, e]) => ({ t: i * bar, type, look, e }))
  const drops = song.cues.filter(cue => cue[1] === 'drop').map(([i,,,e]) =>
    ({ t: i * bar, score: e, fireworks: !!song.pyro[i], form:song.pyro[i] }))
  // Transport overview from section dynamics and the score's kick envelope.
  const waveform = Array.from({length: 384}, (_, i) => {
    const position = song.bars * i / 384
    const section = song.cues.filter(c => c[0] <= position).at(-1)!
    const kick = Math.exp(-4 * (4 * position % 1))
    return section[3] * (.56 + .34 * kick + .1 * Math.cos(position * Math.PI))
  })
  const {id, title, artist, genre, bpm} = song
  return { id, title, artist, genre, bpm, offset: 0, duration: song.bars * bar, sections, drops, waveform }
})

const normalize = (s: string) => s.toLowerCase().replace(/[\s./_-]+/g, '')
const index = new Map(scores.map(s => [s.id, [s.title, s.artist, s.genre, ...s.aliases.split(' ')].map(normalize)]))
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return a.slice(i + Number(a.length >= b.length)) === b.slice(i + Number(b.length >= a.length))
}
export function matchTrack(track: Track, query: string) {
  const q = normalize(query)
  if (!q) return 1
  const keys = index.get(track.id) ?? [normalize(track.title), normalize(track.artist)]
  let best = 0
  for (const key of keys) {
    if (key === q) return 10
    if (key.startsWith(q)) best = Math.max(best, 8)
    else if (key.includes(q)) best = Math.max(best, 5)
    else if (q.length >= 4 && near(q, key)) best = Math.max(best, 2)
  }
  return best
}
