<script lang="ts">
  import { onMount } from 'svelte'
  import { tracks, matchTrack, type Track } from './audio'
  import { desk,session,say } from './session.svelte'
  import Icon from './Icon.svelte'
  import { hasGuest } from './audio/guest'
  import { hasGateway } from './audio/providers'
  import type { Choice } from './audio/discovery'
  import Online from './Online.svelte'
  import OnlineRow from './OnlineRow.svelte'
  import { stamp, cover, names } from './format'
  import { viewer } from './config/source'
  let composing=$state(false)
  let source=$state<Choice>(hasGuest()?'guest':hasGateway()?'musicdl':'all')
  let onlyLossless=$state(false)
  function change(next:Choice,text:string){
    term=text.slice(0,100)
    source=next
    records.scrollTop=0
  }
  function switchTab(tab:string){
    if(tab==='在线'){online();return}
    if(source==='personal'||source==='device')change(hasGuest()?'guest':hasGateway()?'musicdl':'all','')
    desk.tab=tab
    artist=''
    records.scrollTop=0
  }
  let records:HTMLDivElement
  function online(){
    desk.tab='在线'
    artist=''
    if(matchMedia('(max-width:680px)').matches)large=true
    if(records)records.scrollTop=0
  }
  let term=$state(''), artist=$state(''), large=$state(false)
  onMount(()=>{if(desk.tab==='在线')online()})
  const tabs=['歌曲','在线','艺人','阵容','队列']
  let items=$derived(tracks.filter(t=>!artist||t.artist===artist)
    .map(t=>({t,n:matchTrack(t,term)})).filter(v=>v.n>0).sort((a,b)=>b.n-a.n).map(v=>v.t))
  let times=tracks.map((_,i)=>tracks.slice(0,i).reduce((s,t)=>s+t.duration,0))
  const enqueue=(track:Track)=>{desk.queue.push(track);say('已加入播放队列　'+track.title)}
  const choose=(t:Track)=>{void session.choose(t,t.title===desk.pending)}
  function remove(i:number){desk.queue.splice(i,1)}
  function jump(e:MouseEvent){
    const rect=(e.currentTarget as HTMLElement).getBoundingClientRect()
    session.seek((e.clientX-rect.left)/rect.width*desk.track.duration)
  }
  let touch=0
  let lineup=$derived(desk.tab==='阵容')
  let artists=$derived([...new Set(items.map(t=>t.artist))].map(name=>tracks.find(t=>t.artist===name)!))
  let shown=$derived(desk.tab==='队列'?desk.queue.map(t=>'files' in t?t:tracks.find(v=>v.id===t.id)??t):items)
  let job=$derived(desk.transfer)
  let onlineCredit=$derived(desk.credit?.id===desk.track.id?desk.credit:null)
  let peaks=$derived(desk.track.waveform.filter((_,i)=>i%Math.ceil(desk.track.waveform.length/94)===0))
</script>
<aside class={['library pane',{large}]} aria-label="现场曲库">
  <button class="grip" aria-label={large?'收起抽屉':'展开抽屉'} onclick={()=>large=!large}
    ontouchstart={e=>touch=e.touches[0].clientY}
    ontouchend={e=>{const dy=e.changedTouches[0].clientY-touch;if(dy>50&&!large)desk.drawer=false;else if(Math.abs(dy)>36)large=dy<0}}></button>
  <div class="pane-title"><h2>现场曲库</h2><button class="icon" aria-label="收起曲库" onclick={()=>desk.drawer=false}><Icon name="close"/></button></div>
  <label class="search"><Icon name="search" size={17}/><input aria-label="搜索" type="search" maxlength="100" bind:value={term}
    oncompositionstart={()=>composing=true} oncompositionend={()=>composing=false}
    onkeydown={e=>{if(e.key==='Enter'&&!e.isComposing&&term.trim()&&desk.tab==='在线')e.currentTarget.blur()}}
    oninput={()=>{artist='';records.scrollTop=0;if(desk.tab==='队列')desk.tab='歌曲'}} placeholder={desk.tab==='在线'?'在线搜索歌曲或艺人':'搜索艺人、歌曲或风格'}/></label>
  <nav>{#each tabs as tab}<button class={{active:desk.tab===tab}} onclick={()=>switchTab(tab)}>{tab}{tab==='队列'&&desk.queue.length?' '+desk.queue.length:''}</button>{/each}</nav>
  <div class="records" bind:this={records}>
    {#if desk.tab==='在线'}
      <Online {source} {change} bind:onlyLossless term={composing?'':term}/>
    {:else}
    {#if desk.tab==='歌曲'&&term.trim()}
      <button class="search-online" onclick={online}><Icon name="search" size={14}/><span>在线搜索「{term.trim()}」</span><Icon name="right" size={14}/></button>
    {/if}
    {#if desk.tab==='艺人'&&!artist}
      {#each artists as rec}
        <button class="row musician" onclick={()=>{artist=rec.artist;term=''}}>
          <img src={cover(rec)} alt=""/><span><b>{rec.artist}</b><small>{rec.genre}　·　{rec.sections.find(v=>v.type==='drop')?.look}</small></span><Icon name="right" size={17}/>
        </button>
      {/each}
    {:else}
      {#if artist}<button class="back" onclick={()=>artist=''}><Icon name="back" size={16}/>{artist}</button>{/if}
      {#each shown as track,i}
        {#if 'files' in track}
          <OnlineRow song={track} remove={()=>remove(i)}/>
        {:else}
        <div class={['row',{selected:desk.track.id===track.id}]}>
          <button class="song" onclick={()=>{choose(track);if(desk.tab==='队列')remove(i)}}>
            {#if lineup}<time>{stamp(times[tracks.indexOf(track)])}</time>{:else}<img src={cover(track)} alt=""/>{/if}
            <span><b>{lineup?track.artist:track.title}</b><small>{lineup?track.genre:track.artist+'　·　'+track.bpm+' BPM'}</small></span>
            {#if desk.pending===track.title}<small>待切换</small>{:else if desk.track.id===track.id}<i class="equalizer"><i></i><i></i><i></i></i>{:else}<time>{stamp(track.duration)}</time>{/if}
          </button>
          {#if desk.tab==='队列'}
            <button class="icon" aria-label={'移除 '+track.title} onclick={()=>remove(i)}><Icon name="close" size={15}/></button>
          {:else}
            <button class="icon" aria-label={'加入队列 '+track.title} onclick={()=>enqueue(track)}><Icon name="plus" size={16}/></button>
          {/if}
        </div>
        {/if}
      {:else}
        {#if desk.tab==='队列'}<p class="empty">点击歌曲旁的 ＋ 加入播放队列</p>{/if}
      {/each}
    {/if}
    {#if !items.length&&desk.tab!=='队列'}<p class="empty">没有匹配的演出</p>{/if}
    {/if}
  </div>
  {#if job}
    <div class="transfer">
      <div><b>{job.song.title}</b>
        <small>{job.stage} · {job.format} {job.progress?Math.round(job.progress*100)+'%':job.received?(job.received/1048576).toFixed(1)+' MB':''}</small></div>
      <button class="icon" aria-label="取消加载" title="取消加载" onclick={()=>session.cancelOnline()}><Icon name="close" size={15}/></button>
      <progress max="1" value={job.progress||undefined} aria-label="在线歌曲加载进度"></progress>
    </div>
  {:else if desk.onlineError}
    <div class="transfer error"><div>{desk.onlineError}</div>
      <button class="icon" aria-label="关闭提示" onclick={()=>desk.onlineError=''}><Icon name="close" size={15}/></button>
    </div>
  {/if}
  <div class="player">
    {#if onlineCredit?.song.source==='本机音乐'}<span class="credit">{onlineCredit.format} · 本机音乐</span>
    {:else if onlineCredit}<div class="origin"><a class="credit" href={onlineCredit.song.page} rel="noopener noreferrer" target="_blank">{onlineCredit.format} · {onlineCredit.song.source} · {onlineCredit.song.license} ↗</a>
      <button class="save-file" onclick={()=>session.saveOriginal()} title="保存当前播放的原始文件"><Icon name="download" size={13}/>保存原文件</button>
    </div>{/if}
    <div class="row">
      <img src={cover(desk.track)} alt=""/>
      <span><b>{desk.title}</b><small>{desk.track.artist}　·　{names[desk.section]}</small></span>
      <button class="icon play" aria-label={desk.playing?'暂停':'播放'} onclick={()=>session.toggle()}><Icon name={desk.playing?'pause':'play'} size={17}/></button>
      <button class="icon" aria-label="下一首" onclick={()=>session.next()}><Icon name="next" size={18}/></button>
    </div>
    <div class="progress">
      <button class="wave" aria-label="跳转播放进度" onclick={jump}>
        {#each peaks as peak,i}
          <i style:height={Math.max(8,peak*100)+'%'} class={{played:i/peaks.length<=desk.t/desk.track.duration}}></i>
        {/each}
        {#each desk.track.sections as sec}<b style:left={sec.t/desk.track.duration*100+'%'} title={names[sec.type]}></b>{/each}
        {#each desk.track.drops as drop}<em class={{finale:drop.fireworks}} title={drop.fireworks?'烟花':'Drop'} style:left={drop.t/desk.track.duration*100+'%'}></em>{/each}
      </button>
      <input aria-label="播放进度" type="range" min="0" max={desk.track.duration} step=".05" value={desk.t} oninput={e=>session.seek(+e.currentTarget.value)}/>
    </div>
    <div class="mix"><time>{stamp(desk.t)} / {stamp(desk.track.duration)}</time>
      <Icon name={desk.volume?'volume':'mute'} size={16}/><input type="range" aria-label="音量" {...viewer.volume} value={desk.volume} oninput={e=>session.state.volume=desk.volume=+e.currentTarget.value}/>
    </div>
  </div>
</aside>


<style>
  :global(#app) .search-online{padding:10px 9px;width:100%;font-size:13px;color:var(--cyan);text-align:left}
  .search-online span,.transfer div{min-width:0;flex:1}
  .search-online span,.transfer b,.credit{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
  .transfer{background:#13405455;position:relative;display:flex;align-items:center;gap:12px;padding:5px 15px 7px 22px;font-size:12px}
  .transfer b{font-weight:500}
  .transfer progress{position:absolute;bottom:0;left:0;width:100%;height:2px;accent-color:var(--cyan)}
  .transfer.error{background:#80593344;color:#ffe2bc}
  .origin{display:flex;align-items:center;gap:10px;margin-bottom:4px}
  .credit{font-size:11px;color:#9fbac9;text-decoration:none;min-width:0;flex:1}
  :global(#app) .save-file{font-size:11px;color:var(--cyan);gap:4px;padding:4px 0}
  .credit:hover{text-decoration:underline}
</style>
