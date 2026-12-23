// Derive the guide from the same score as the stage. No private recordings,
// user preferences or downloaded tracks are needed for a build.
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tracks } from '../src/audio/catalog.ts'
import { shellForms } from '../src/audio/types.ts'
import { config } from '../src/config/runtime.ts'
import { Director, silent } from '../src/engine/director.ts'
import { shellPlan } from '../src/engine/fireworks.ts'
import { arrange } from '../src/engine/phrases.ts'
import { sceneLabels, sceneName, relayLabels, relayName, isStory, isMotif } from '../src/engine/repertoire.ts'
import { Program } from '../src/stage/program.ts'

const root = fileURLToPath(new URL('../', import.meta.url))
const src = join(root, 'docs/guide')
const read = name => readFileSync(join(src, name), 'utf8')
const locales = ['zh-CN','zh-TW','en','ja','ko']
const parts = ['intro','verse','breakdown','build','drop','outro']
const ms = t => Math.round(t * 1000) / 1000
const placeholder = s => JSON.stringify(s).match(/\{[a-z]+\}/g)?.sort().join()
const scenes = sceneLabels.map((_,id) => ({
  id, slug:sceneName(id), type:isStory(id)?'story':isMotif(id)?'motif':''
}))
const motion = relayLabels.map((_,id) => relayName(id))

function songPlan(track) {
  const { id, bpm, duration, sections, drops, waveform } = track
  const director = new Director(), show = new Program(), spb = 60 / bpm
  const cues = []
  function sample(t) {
    const s = director.cue(config.defaults, track, t, t, silent, true)
    director.protect(s)
    show.sample({ ...s, ...director.frame })
  }
  for (const [n,row] of arrange(track).cuts.entries()) for (const cue of row) {
    if (!cue.id) continue
    const section = sections[n]
    const t = section.t + cue.start * spb
    sample(t + .002)
    if (!show.id) continue // An outline-only Look can reserve an unplayed cue.
    assert.equal(show.id,cue.id)
    assert.equal(show.route,cue.route)
    cues.push({
      t:ms(t), seek:ms(Math.max(0, t-2*spb)), id:cue.id, beats:Math.round(cue.span),
      kind:parts.indexOf(section.type), route:cue.route
    })
  }
  for (const mark of drops.filter(m => m.fireworks)) {
    sample(mark.t + .02)
    const form = shellPlan(director.frame, 8192, false, false).form
    const entry = cues.find(c => c.t===ms(mark.t))
    assert(entry, 'Missing firework cue for '+id)
    entry.fire = shellForms.indexOf(form)
    entry.seek = ms(Math.max(0, mark.t-2.5))
  }
  return {
    id, bpm, duration:ms(duration), cues, first:ms(drops.find(m => m.score>0)?.t ?? 0),
    wave:waveform.filter((_,i)=>i%3===0).map(v=>Math.round(100*v))
  }
}

export function buildGuide(out) {
  const translations = {}
  for (const lang of locales) {
    const dict = JSON.parse(read('translations/'+lang+'.json'))
    const original = translations['zh-CN'] ?? dict
    assert.deepEqual(Object.keys(dict).sort(),Object.keys(original).sort(),lang)
    for (const [k,v] of Object.entries(dict)) {
      assert.equal(typeof v,typeof original[k],lang+'/'+k)
      if (Array.isArray(v)) assert.equal(v.length,original[k].length,lang+'/'+k)
      assert.equal(placeholder(v),placeholder(original[k]),lang+'/'+k)
    }
    translations[lang] = dict
  }
  const original = translations['zh-CN']
  assert.deepEqual(original.sceneNames,sceneLabels)
  assert.deepEqual(original.motion,relayLabels)
  assert.equal(original.songNames.length,tracks.length)
  assert.equal(original.shells.length,shellForms.length)
  const files = [
    ...scenes.filter(s=>s.type).map(s=>s.slug),
    ...motion.slice(2).map(m=>'bank-'+m),
    ...shellForms.map(f=>'fire-'+f)
  ]
  mkdirSync(join(out,'assets'),{recursive:true})
  const shots = {}
  for (const name of files) {
    assert.match(name,/^[a-z-]+$/)
    const file = 'assets/'+name+'.webp'
    copyFileSync(join(src,file), join(out,file))
    shots[name] = './'+file
  }
  const data = { scenes, motion, translations, shots, forms:shellForms, songbook:tracks.map(songPlan) }
  const json = JSON.stringify(data).replaceAll('<','\\u003c')
  const version = JSON.parse(readFileSync(join(root,'package.json'),'utf8')).version
  const html = read('index.html').replace('%%version%%',version).replace('%%data%%',()=>json)
  writeFileSync(join(out,'index.html'),html)
  copyFileSync(join(root,'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2'),join(out,'barlow.woff2'))
  for (const name of ['guide.css','guide.js'])copyFileSync(join(src,name),join(out,name))
  return data
}

// Match the two films to the same scene names and route IDs as the live
// performance. Film times are relative to each take, stage times to Tide.
export function buildFilmPlayer(out, { translations }) {
  const order = ['shutter','mercury','tunnel','spectrum','sails','ridges',
    'skyline','poles','scales','lenses','speedway','crystals']
  const ids = order.map(slug=>scenes.find(s=>s.slug===slug && s.type==='motif')?.id)
  assert.equal(new Set(ids).size,12)
  assert.ok(ids.every(Number.isInteger))
  const labels = {}
  for (const [locale,d] of Object.entries(translations)) {
    const scene = slug => d.sceneNames[scenes.find(s=>s.slug===slug).id]
    const shell = form => d.shells[shellForms.indexOf(form)]
    const action = slug => d.motion[motion.indexOf(slug)]
    labels[locale] = {
      guide:d.guide, patterns:d.patternFilm, stage:d.stageFilm,
      art:ids.map(i=>d.sceneNames[i]),
      cues:[scene('cranes'),scene('voyager'),shell('crown')+' · '+action('rows'),
        scene('city')+' · '+shell('palm'),scene('ridges')+' · '+action('converge'),
        scene('bloom')+' · '+action('answer')]
    }
    assert.ok(!JSON.stringify(labels[locale]).includes('undefined'))
  }
  const source = readFileSync(join(root,'docs/film/index.html'),'utf8')
  const marker = '/*__RECORDINGS__*/null'
  assert.equal(source.split(marker).length,2)
  const json = JSON.stringify({ order,labels }).replaceAll('<','\\u003c')
  writeFileSync(join(out,'index.html'),source.replace(marker,()=>json))
}
