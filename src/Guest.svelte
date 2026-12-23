<script lang="ts">
  import { guests, guestNames, guestMatches, guestTerm, lookupGuest, reasons, type Guest, type Reason } from './audio/guest'
  import type { OnlineSong } from './audio/onlineTypes'
  import OnlineRow from './OnlineRow.svelte'
  let {query,onlyLossless=$bindable(),choose}:{query:string;onlyLossless:boolean;choose:(text:string)=>void}=$props()
  let provider=$state<Guest|'all'>('all')
  let retry=$state(0)
  let status=$state<Partial<Record<Guest,Reason>>>({})
  let chunks=$state.raw<OnlineSong[]>([])
  let q=$derived(guestTerm(query))
  let selected=$derived(provider==='all'?guests:[provider])
  let loading=$derived(!!q&&selected.some(k=>!status[k]))
  let matches=$derived(guestMatches(chunks,q,onlyLossless))
  $effect(()=>{
    const text=q, list=selected
    void retry
    chunks=[]
    status={}
    if(!text)return
    const controller=new AbortController(), signal=controller.signal
    const timer=setTimeout(()=>{
      for(const k of list) lookupGuest(k,text,signal).then(({songs,reason})=>{
        if(signal.aborted)return
        chunks=[...chunks,...songs]
        status[k]=reason
      }).catch(()=>{if(!signal.aborted)status[k]='unavailable'})
    },520)
    return ()=>{clearTimeout(timer);controller.abort()}
  })
</script>
<div class="guest-sources" aria-label="免登录点播平台">
  <button aria-pressed={provider==='all'} onclick={()=>provider='all'}>全部</button>
  {#each guests as k}<button aria-pressed={provider===k} onclick={()=>provider=k}>{guestNames[k]}</button>{/each}
</div>
{#if !q}
  <div class="hint"><b>搜歌手或歌名</b><p>关键词发给所选平台。仅列出平台允许免登录下载的完整音源，优先无损。点击后自动下载、分析并开播。</p>
    <div class="suggestions">{#each ['徐梦圆','南征北战','Alan Walker','Bruno Mars','Coldplay'] as artist}
      <button onclick={()=>choose(artist)}>{artist}</button>
    {/each}</div>
  </div>
{:else}
  <div class="hint" aria-live="polite">
    <b>{loading?'正在核验音源…':matches.length?'可点播 '+matches.length+' 首':'暂无可点播版本'}</b>
    {#if q!==query}<span>　{q}</span>{/if}
    <p>{selected.map(p=>guestNames[p]+' '+(status[p]?reasons[status[p]!]: '核验中')).join('　')}</p>
    {#if !loading&&!matches.length}
      {#if onlyLossless&&chunks.length}<button onclick={()=>onlyLossless=false}>显示其他音质</button>
      {:else}<p>已过滤试听和需要登录的结果。可单独搜艺人，看看还有哪些歌曲开放下载。</p>
        <button onclick={()=>retry++}>重试</button>{/if}
    {/if}
  </div>
  {#each matches as song (song.id)}<OnlineRow {song}/>{/each}
{/if}
<style>
  .guest-sources,.suggestions{display:flex;gap:5px;flex-wrap:wrap}
  .guest-sources{margin:2px 7px 8px}
  :global(#app) .guest-sources button,:global(#app) .hint button{padding:7px 8px;font-size:11px;border-radius:6px;color:#c2d4e4;background:#a9deff0d}
  :global(#app) .guest-sources button[aria-pressed=true],:global(#app) .hint button{color:var(--cyan);background:#81e4ff17}
  .hint{margin:0 8px 6px;padding:9px 0;border-block:1px solid var(--rule);font-size:11px;color:#a8bacb}
  .hint b{font-weight:550;font-size:13px;color:var(--cyan)}
  .hint p{margin:6px 0;line-height:1.8}
</style>
