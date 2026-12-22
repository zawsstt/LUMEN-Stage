<script lang="ts">
  import type { OnlineSong } from './audio/onlineTypes'
  import { lookup, lossless, selectFiles, hasGateway, type Provider } from './audio/providers'
  import catalog from './audio/musicdl-picks.json'
  import OnlineRow from './OnlineRow.svelte'

  let {term}:{term:string}=$props()
  const gateway=hasGateway()
  const picks=selectFiles(catalog.tracks as OnlineSong[],true)
  const names={archive:'Internet Archive',commons:'Wikimedia Commons',audius:'Audius',musicdl:'musicdl'}
  let source=$state<Provider|'all'>(gateway?'musicdl':'all')
  let onlyLossless=$state(true)
  let pending=$state(0), retry=$state(0)
  let failed=$state<Provider[]>([])
  let chunks=$state.raw<OnlineSong[]>([])
  let query=$derived(term.trim())
  // Match the bundled titles immediately. This keeps a few playable results
  // available when the Commons search index is throttled.
  let songs=$derived.by(()=>{
    if(!query)return picks
    const q=query.toLowerCase()
    const featured=source==='all'||source==='commons'
      ?picks.filter(song=>(song.title+' '+song.artist).toLowerCase().includes(q)):[]
    const rank=(song:OnlineSong)=>song.title.toLowerCase()===q?0:
      song.title.toLowerCase().includes(q)?1:song.artist.toLowerCase().includes(q)?2:3
    return selectFiles([...featured,...chunks],onlyLossless,gateway)
      .sort((a,b)=>Number(lossless(b.files[0]))-Number(lossless(a.files[0]))||rank(a)-rank(b))
  })
  $effect(()=>{
    const q=query
    const targets:Provider[]=source==='all'?['commons','audius','archive']:[source]
    void retry
    failed=[]
    chunks=[]
    pending=q?targets.length:0
    if(!q)return
    const controller=new AbortController()
    const {signal}=controller
    const timer=setTimeout(()=>{
      for(const platform of targets){
        lookup(platform,q,signal).then(rows=>{
          if(!signal.aborted)chunks=[...chunks,...rows]
        }).catch(()=>{
          if(!signal.aborted)failed.push(platform)
        }).finally(()=>{if(!signal.aborted)pending--})
      }
    },420)
    return ()=>{clearTimeout(timer);controller.abort()}
  })
</script>
<div class="online-options">
  <select aria-label="在线曲库来源" bind:value={source}>
    {#if gateway}<option value="musicdl">musicdl · 本机</option>{/if}
    <option value="all">全部公开音源</option>
    <option value="commons">Wikimedia Commons</option>
    <option value="archive">Internet Archive</option>
    <option value="audius">Audius</option>
  </select>
  <label><input type="checkbox" bind:checked={onlyLossless}/>仅无损</label>
</div>
<div class="catalog-note">
  {#if !query}
    <strong>musicdl 精选</strong><span>{picks.length} 首 · FLAC / WAV</span>
    <p>{source==='musicdl'?'搜索词由本机 musicdl 发给音源。':'在线搜索会将关键词发给所选音源。'}点歌后才下载，自动分析并切歌。</p>
  {:else}
    <strong aria-live="polite">{pending?(songs.length?songs.length+' 首 · 继续搜索…':'正在搜索…'):songs.length+' 首可播放'}</strong>
    <span>{onlyLossless?'仅 FLAC / WAV':'无损优先'}</span>
  {/if}
</div>
{#if songs.length}
  {#each songs as song (song.files[0].url)}
    <OnlineRow {song}/>
  {/each}
{:else if !pending && (!failed.length||chunks.length)}
  <p class="message">{onlyLossless?'未找到可下载的无损版本。可取消「仅无损」或换个关键词。':'没有匹配的可下载音频，请换个歌名或艺人试试。'}</p>
{/if}
{#if failed.length}
  <div class="message">{failed.map(p=>names[p]).join('、')} 暂时不可用。
    <button class="link" onclick={()=>retry++}>重新搜索</button>
  </div>
{/if}
<style>
  .online-options,.catalog-note{display:flex;align-items:center;justify-content:space-between;gap:6px 8px;margin:4px 8px 9px;color:#b5c6d7;font-size:12px}
  :global(#app) .online-options select{flex:1;min-width:0;max-width:185px;font-size:12px;padding:6px 7px;background:#132230}
  label{display:flex;align-items:center;gap:5px;cursor:pointer;padding:7px 0}
  .catalog-note{flex-wrap:wrap;padding:4px 0 10px;border-bottom:1px solid var(--rule);margin-bottom:0}
  .catalog-note strong{color:var(--cyan);font-size:13px;font-weight:550}
  .catalog-note span{font-size:11px}
  .catalog-note p{line-height:1.7;font-size:11px;color:#9eb2c5}
  :global(#app) .message{padding:17px 9px;color:#b2c1d0;line-height:1.75;font-size:13px}
</style>
