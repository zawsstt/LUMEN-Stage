<script lang="ts">
  import { desk, session } from './session.svelte'
  import { viewer } from './config/source'
  import { config } from './config/runtime'
  import { bounds,moveMarker } from './audio/markers'
  import { stagingFor,trackDrive } from './engine/drive'
  import type { Staging } from './audio/types'
  import { stamp,names } from './format'
  import Icon from './Icon.svelte'
  let input:HTMLInputElement
  let hovering=$state(false), selected=$state(0)
  let hint=$state('')
  let track=$derived(desk.upload)
  let active=$derived(track?.sections[selected])
  let plan=$derived(track?.arrangement)
  const styles={scenic:'联屏',mixed:'均衡',sweep:'扫灯'} as const
  const modes:Staging[]=['scenic','mixed','sweep']
  const compact={intro:'开',verse:'主',build:'蓄',breakdown:'间',drop:'峰',outro:'尾'}
  let detected=$derived(track?.accents?stagingFor(trackDrive(track)):undefined)
  let locked=$derived(track?.sections.every(s=>s.pinned))
  let playing=$derived(!!track&&desk.track.id===track.id&&desk.playing)
  let palette=$derived(active&&config.looks[active.look])
  let motif=$derived(active&&config.looks[!active.pinned&&active.visual?active.visual.motif:active.look].pattern)
  const lead={kick:'底鼓领拍',snare:'军鼓领拍',note:'旋律领拍',rest:'留白'}
  let colours=$derived.by(()=>{
    const t=track
    if(!t)return []
    let i=0
    return t.waveform.map((_,n)=>{
      const time=(n+.5)*t.duration/t.waveform.length
      while(t.sections[i+1]?.t<=time)i++
      return config.looks[t.sections[i].look].secondary
    })
  })
  function changeLook(e:Event){
    if(!active?.visual)return
    const id=(e.currentTarget as HTMLSelectElement).value
    active.pinned=!!id
    active.look=id||active.visual.look
    hint=''
  }
  function shift(n:number){
    if(locked)return
    session.rearrange(n)
    hint=''
  }
  let basic=$derived(track?.genre==='基础联动')
  let chorus=$derived(track && track.drops.length>0 && track.drops.every(mark=>mark.score===0))
  function read(files?:FileList|null) {
    if (!files?.length) return
    selected=0
    hint=files.length>1?'每次分析一首歌，已选择第一首。':''
    void session.analyze(files[0])
  }
  function dropFile(e:DragEvent) {
    const files=e.dataTransfer?.files
    if (!files?.length) return
    e.preventDefault()
    e.stopPropagation()
    hovering=false
    read(files)
  }
  $effect(()=>{
    const count=desk.upload?.sections.length??0
    if (selected>=count && selected!==0) selected=0
  })
  function move(i:number,e:Event){
    if (!track?.drops[i]) return
    const field=e.currentTarget as HTMLInputElement
    const t=field.valueAsNumber
    const index=moveMarker(track,i,t)
    const actual=track.drops[i].t
    field.value=actual.toFixed(2)
    if (index>=0) selected=index
    hint=!Number.isFinite(t)?'请输入有效秒数，已保留原位置。':
      Math.abs(t-actual)>.005?'标记不能跨过相邻段落，已移到最近的可用位置。':''
  }
</script>
<svelte:window ondrop={dropFile}/>
<section class="pane local">
  <div class="pane-title"><h2>自定义演出</h2><button class="icon" aria-label="关闭自定义演出" onclick={()=>desk.dialog=''}><Icon name="close"/></button></div>
  <input hidden bind:this={input} type="file" accept=".mp3,.m4a,.aac,.flac,.wav,.ogg,.opus" onchange={()=>{read(input.files);input.value=''}}/>
  {#if desk.analyzing}
    <div class="analyzing"><div>正在分析歌曲结构　{Math.round(desk.analyzing*100)}%</div><progress aria-label="分析进度" value={desk.analyzing} max="1"></progress></div>
  {:else if track}
    <div class="row chosen"><span><b title={track.title}>{track.title}</b><small>{basic?'实时音量联动':track.bpm.toFixed(1)+' BPM'}　·　{stamp(track.duration)}　·　{desk.credit?.id===track.id?desk.credit.format:'本地音频'}</small></span>
      <button class="link" onclick={()=>input.click()}>重新选择</button></div>
    {#if plan}
      <div class="take">
        <span aria-live="polite"><b>{String(plan.index+1).padStart(2,'0')}</b><small>/ {plan.count}</small>{plan.name}</span>
        <button class="undo" aria-label="上一版" title="上一版" disabled={locked} onclick={()=>shift(-1)}><Icon name="previous" size={16}/></button>
        <button class="variation" disabled={locked} onclick={()=>shift(1)}><Icon name="shuffle" size={16}/>换一版</button>
      </div>
    {/if}
    {#if detected}
      <div class="staging" role="group" aria-label="舞台编排">
        <span>舞台编排</span>
        <div>
          <button disabled={locked} aria-pressed={!track.staging}
            onclick={()=>{if(track)track.staging=undefined}}>自动 · {styles[detected]}</button>
          {#each modes as mode}
            <button disabled={locked} aria-pressed={track.staging===mode}
              onclick={()=>{if(track)track.staging=mode}}>{styles[mode]}</button>
          {/each}
        </div>
      </div>
    {/if}
    <div class="timeline">
      <div class="shape">
        {#each track.waveform as peak,i}<i style:background-color={colours[i]} style:height={Math.max(1,peak*96)+'%'}></i>{/each}
      </div>
      {#each track.sections as sec,i}
        <button title={stamp(sec.t)+' '+names[sec.type]+' · '+sec.look+(sec.pinned?' · 已固定':'')} class={['part',{current:i===selected}]}
          aria-label={stamp(sec.t)+' '+names[sec.type]} aria-pressed={i===selected} data-kind={sec.type}
          style:--hue={config.looks[sec.look].secondary}
          style:left={sec.t/track.duration*100+'%'} style:width={((track.sections[i+1]?.t??track.duration)-sec.t)/track.duration*100+'%'}
          onclick={()=>selected=i}><span data-short={compact[sec.type]}>{names[sec.type]}</span></button>
      {/each}
      {#each track.drops as mark,i}
        <input type="range" class={['dragmark',{pyro:mark.fireworks}]} min="0" max={track.duration} step=".01" value={mark.t}
          aria-label={(mark.score===0?'彩纸点 ':'高潮点 ')+(i+1)} aria-valuetext={mark.t.toFixed(2)+' 秒'} title={stamp(mark.t)} oninput={e=>move(i,e)}/>
      {/each}
    </div>
    <div class="hints" aria-live="polite">{hint || (locked?'全部段落已固定，选择「自动」可恢复编排。':basic?'节拍分析不可用，灯光将跟随实时音量。':chorus?'已标出彩纸点，换版保留手动设置。':track.drops.length?'拖动标记调整高潮点。换版保留手动设置。':'选择分段指定 Look，换版时保留。')}</div>
    <div class="adjust">
      <select aria-label="选择段落" bind:value={selected}>
        {#each track.sections as sec,i}<option value={i}>{stamp(sec.t)}　{names[sec.type]}</option>{/each}
      </select>
      {#if active}
        <select aria-label="该段 Look" value={active.pinned?active.look:''} onchange={changeLook}>
          <option value="">自动 · {active.visual?.look}</option>
          {#each Object.entries(viewer.looks) as [id,title]}<option value={id}>{id}　{title}</option>{/each}
        </select>
      {/if}
    </div>
    {#if active&&palette}
      <div class="take-detail">
        <span class="inks" aria-hidden="true">{#each [palette.primary,palette.secondary,palette.accent,palette.reply] as swatch}<i style:background-color={swatch}></i>{/each}</span>
        <span>{viewer.patterns[motif??0]?.slice(3)} · {active.pinned?'已固定':lead[active.visual?.voice??'rest']}</span>
        <button onclick={()=>session.launch(active?.t)}><Icon name="play" size={12}/>从这段开始</button>
      </div>
    {/if}
    <div class="marks">
      {#each track.drops as mark,i}
        <div class="mark">
          {#if mark.score===0}
            <span>{stamp(mark.t)} 彩纸</span>
          {:else}
            <label><input type="checkbox" bind:checked={mark.fireworks}/> {stamp(mark.t)} 烟花</label>
          {/if}
          <input type="number" inputmode="decimal" step=".01" min={bounds(track,i).min} max={bounds(track,i).max}
            aria-label={(mark.score===0?'彩纸秒数 ':'高潮秒数 ')+(i+1)} value={+mark.t.toFixed(2)}
            onchange={e=>move(i,e)} onkeydown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/>
        </div>
      {:else}<span>{basic?'本次不触发烟花。':'未识别到明显高潮，使用常规灯光演出。'}</span>{/each}
    </div>
    <button class="solid" onclick={()=>session.launch()}>{playing?'应用并返回':'开始演出'} <Icon name="arrow"/></button>
  {:else}
    <button class={['zone',{hovering}]} ondragover={e=>{e.preventDefault();hovering=true}}
      ondragleave={()=>hovering=false} ondrop={dropFile}
      onclick={()=>input.click()}>
      <Icon name="file" size={33}/><b>选择歌曲或拖放至此</b>
      <small>MP3　M4A　AAC　FLAC　WAV　OGG　OPUS</small>
      <small>最长 15 分钟</small>
    </button>
    {#if desk.failed}<p role="alert">{desk.failed}</p>{/if}
  {/if}
  <div class="notice"><Icon name="shield" size={16}/>仅在本机解码与分析，音频不会上传。</div>
</section>
