<script lang="ts">
  import { tracks, matchTrack, type Track } from './audio'
  import { desk,session,say } from './session.svelte'
  import Icon from './Icon.svelte'
  import { stamp, cover, names } from './format'
  import { viewer } from './config/source'
  let term=$state(''), artist=$state(''), large=$state(false)
  const tabs=['歌曲','艺人','阵容','队列']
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
  let shown=$derived(desk.tab==='队列'?desk.queue.map(t=>tracks.find(v=>v.id===t.id)!):items)
  let peaks=$derived(desk.track.waveform.filter((_,i)=>i%Math.ceil(desk.track.waveform.length/94)===0))
</script>
<aside class={['library pane',{large}]} aria-label="现场曲库">
  <button class="grip" aria-label={large?'收起抽屉':'展开抽屉'} onclick={()=>large=!large}
    ontouchstart={e=>touch=e.touches[0].clientY}
    ontouchend={e=>{const dy=e.changedTouches[0].clientY-touch;if(dy>50&&!large)desk.drawer=false;else if(Math.abs(dy)>36)large=dy<0}}></button>
  <div class="pane-title"><h2>现场曲库</h2><button class="icon" aria-label="收起曲库" onclick={()=>desk.drawer=false}><Icon name="close"/></button></div>
  <label class="search"><Icon name="search" size={17}/><input aria-label="搜索" type="search" bind:value={term} oninput={()=>{artist='';if(desk.tab==='队列')desk.tab='歌曲'}} placeholder="搜索艺人、歌曲或风格"/></label>
  <nav>{#each tabs as tab}<button class={{active:desk.tab===tab}} onclick={()=>{desk.tab=tab;artist=''}}>{tab}{tab==='队列'&&desk.queue.length?' '+desk.queue.length:''}</button>{/each}</nav>
  <div class="records">
    {#if desk.tab==='艺人'&&!artist}
      {#each artists as rec}
        <button class="row musician" onclick={()=>{artist=rec.artist;term=''}}>
          <img src={cover(rec)} alt=""/><span><b>{rec.artist}</b><small>{rec.genre}　·　{rec.sections.find(v=>v.type==='drop')?.look}</small></span><Icon name="right" size={17}/>
        </button>
      {/each}
    {:else}
      {#if artist}<button class="back" onclick={()=>artist=''}><Icon name="back" size={16}/>{artist}</button>{/if}
      {#each shown as track,i}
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
      {:else}
        {#if desk.tab==='队列'}<p class="empty">点击歌曲旁的 ＋ 加入播放队列</p>{/if}
      {/each}
    {/if}
    {#if !items.length&&desk.tab!=='队列'}<p class="empty">没有匹配的演出</p>{/if}
  </div>
  <div class="player">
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
