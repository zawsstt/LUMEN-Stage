<script lang="ts">
  import { desk, session, say } from './session.svelte'
  import type { OnlineSong } from './audio/onlineTypes'
  import { stamp } from './format'
  import Icon from './Icon.svelte'

  let {song,remove}:{song:OnlineSong;remove?:()=>void}=$props()
  let file=$derived(song.files[0])
  let playing=$derived(desk.credit?.id===desk.track.id && desk.credit?.song.id===song.id)
  function select(){
    if(desk.transfer?.song.id===song.id)return
    void session.loadOnline($state.snapshot(song))
    remove?.()
  }
  function enqueue(){
    desk.queue.push($state.snapshot(song))
    say('已加入播放队列　'+song.title)
  }
</script>

<div class={['row','remote-row',{selected:playing}]}>
  <button class="song online-song" onclick={select} title={song.title+' · '+song.artist}>
    <i class={["record",{active:playing}]}><Icon name={playing?'volume':'play'} size={16}/></i>
    <span>
      <b>{song.title}</b>
      <small>{song.artist}</small>
    </span>
    <span class="encoding">
      <strong>{file.format.toUpperCase()}</strong>
      <small>{song.duration?stamp(song.duration):file.size?(file.size/1048576).toFixed(1)+' MB':'—'}</small>
    </span>
  </button>
  {#if remove}
    <button class="icon" aria-label={'移除 '+song.title} onclick={remove}><Icon name="close" size={15}/></button>
  {:else}
    <button class="icon" aria-label={'加入队列 '+song.title} onclick={enqueue}><Icon name="plus" size={16}/></button>
  {/if}
  {#if !file.local}<a href={song.page} target="_blank" rel="noopener noreferrer" title="打开来源及许可">
    {song.source} · {song.license} ↗
  </a>{/if}
</div>

<style>
  :global(#app) .remote-row{display:grid;grid-template-columns:minmax(0,1fr) 38px;gap:0 4px;padding-block:8px}
  :global(#app) .online-song{justify-content:flex-start;gap:11px}
  .record{display:grid;place-items:center;flex:none;width:37px;height:37px;border:1px solid #99efff33;border-radius:50%;
    color:#9adced;background:radial-gradient(circle,#20587155,#11273766 55%,#69deff22)}
  .record.active,.online-song:hover .record{color:#07161f;background:var(--cyan)}
  :global(#app) .encoding{flex:none;align-items:flex-end;font-variant-numeric:tabular-nums}
  .encoding strong{color:#8edcca;font:500 14px var(--font);letter-spacing:.05em}
  a{grid-column:1/3;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#9fb6c8;font-size:11px;text-decoration:none;padding:2px 0 2px 48px}
  a:hover{color:var(--cyan);text-decoration:underline}
</style>
