<script lang="ts">
  import type { OnlineSong, CatalogHit } from './audio/onlineTypes'
  import { hasGateway, hasPersonal, selectFiles } from './audio/providers'
  import { mergeHits } from './audio/indices'
  import { type Source, type Choice, names, targets, isIndex, searchSource, rankAudio } from './audio/discovery'
  import { keyText, relatedTerms, searchTerm } from './audio/terms'
  import catalog from './audio/musicdl-picks.json'
  import { stamp } from './format'
  import Guest from './Guest.svelte'
  import { hasGuest, resolveRecording } from './audio/guest'
  import { desk, session } from './session.svelte'
  import DeviceLibrary from './DeviceLibrary.svelte'
  import OnlineRow from './OnlineRow.svelte'
  import Icon from './Icon.svelte'

  let {term,source,change,onlyLossless=$bindable()}:
    {term:string;source:Choice;change:(source:Choice,term:string)=>void;onlyLossless:boolean}=$props()
  const gateway=hasGateway(),library=hasPersonal(),guest=hasGuest()
  const picks=selectFiles(catalog.tracks as OnlineSong[],true)
  let pending=$state(0),retry=$state(0)
  let failed=$state<Source[]>([])
  let chunks=$state.raw<OnlineSong[]>([])
  let rows=$state.raw<CatalogHit[]>([])
  let selected=$state<'songs'|'index'|null>(null)
  let expanded=$state('')
  let limit=$state(12)
  let personal=$derived(source==='personal'||source==='device')
  let query=$derived(personal?term.trim():searchTerm(term))
  let suggestions=$derived(personal?[]:relatedTerms(query).filter(v=>searchTerm(v)!==query))
  let providers=$derived(targets(source,gateway))
  let indexOnly=$derived(providers.length>0&&providers.every(isIndex))
  let hits=$derived(mergeHits(rows,query))
  let matches=$derived.by(()=>{
    if(!query)return []
    const featured=providers.includes('commons')?picks.filter(song=>
      keyText(song.title+' '+song.artist).includes(keyText(query))):[]
    return rankAudio([...featured,...chunks],query,onlyLossless,gateway,personal)
  })
  let hidden=$derived(onlyLossless?rankAudio(chunks,query,false,gateway,personal)
    .filter(({song})=>!['flac','wav'].includes(song.files[0].format)).length:0)
  let showIndex=$derived(indexOnly||selected==='index'||(!selected&&hits.length>0&&
    (!matches.length||matches[0].rank>3||query.toLowerCase()==='mars'||
      (keyText(hits[0].artist)===keyText(query)&&!matches.some(m=>keyText(m.song.artist).includes(keyText(query)))))))
  function tab(value:'songs'|'index'){
    selected=value
    limit=12
    expanded=''
  }
  function chooseSource(value:Choice){
    change(value,personal||value==='personal'||value==='device'?'':term)
  }
  function playRecording(hit:CatalogHit){
    const selected=$state.snapshot(hit),lossless=onlyLossless
    void session.loadOnline({...selected,license:'',files:[]},signal=>resolveRecording(selected,lossless,signal))
  }
  function importFile(){
    desk.drawer=false
    desk.dialog='local'
  }
  $effect(()=>{
    const q=query, sources=providers
    void retry
    failed=[]
    chunks=[]
    rows=[]
    expanded=''
    limit=12
    selected=null
    pending=q?sources.length:0
    if(!q||!sources.length)return
    const controller=new AbortController()
    const {signal}=controller
    const timer=setTimeout(()=>{
      for(const platform of sources){
        searchSource(platform,q,signal).then(result=>{
          if(signal.aborted)return
          if(result.songs.length)chunks=[...chunks,...result.songs]
          if(result.hits.length)rows=[...rows,...result.hits]
        }).catch(()=>{
          if(!signal.aborted)failed.push(platform)
        }).finally(()=>{if(!signal.aborted)pending--})
      }
    },480)
    return ()=>{clearTimeout(timer);controller.abort()}
  })
</script>
<div class="online-options">
  <select aria-label="在线曲库来源" value={source} onchange={e=>chooseSource(e.currentTarget.value as Choice)}>
    {#if guest}<option value="guest">免登录点播 · 三平台</option>{/if}
    {#if library}<option value="personal">Navidrome · 个人曲库</option>{/if}
    {#if gateway}<option value="musicdl">musicdl · 本机</option>{/if}
    <option value="all">综合搜索</option>
    <option value="device">本机音乐</option>
    <option value="files">全部可下载音源</option>
    <option value="index">全部曲目索引</option>
    <optgroup label="可下载音源">
      <option value="commons">Wikimedia Commons</option>
      <option value="archive">Internet Archive</option>
      <option value="audius">Audius</option>
      <option value="dogmazic">Dogmazic</option>
    </optgroup>
    <optgroup label="曲目索引">
      <option value="apple">Apple Music</option>
      <option value="musicbrainz">MusicBrainz</option>
      <option value="lrclib">LRCLIB</option>
    </optgroup>
  </select>
  {#if !indexOnly||source==='guest'}<label><input type="checkbox" bind:checked={onlyLossless}/>仅无损</label>{/if}
</div>
{#if source==='guest'}
  <Guest {query} bind:onlyLossless choose={text=>change('guest',text)}/>
{:else if source==='device'}
  <DeviceLibrary {query} {onlyLossless}/>
{:else if !query}
  {#if personal}
    <div class="catalog-note"><strong>个人曲库</strong><p>只检索已连接的 Navidrome。切换到公开音源时会清空搜索词。</p></div>
  {:else}
    <div class="catalog-note">
      <strong>{indexOnly?'曲目索引':'musicdl 精选'}</strong>
      {#if !indexOnly}<span>{picks.length} 首 · FLAC / WAV</span>{/if}
      <p>{indexOnly?'索引用于查歌名、艺人和专辑，点击可查看来源。':'点歌后自动下载、分析并切歌。同一录音优先无损。'}搜索词会发送给所选来源。</p>
    </div>
    {#if !guest}<div class="explain">网易云音乐、QQ 音乐和酷狗音乐可通过<a href="https://github.com/zawsstt/LUMEN-Stage/releases/latest" target="_blank" rel="noreferrer noopener">本机点播版 ↗</a>查询免登录音源。</div>{/if}
    {#if !indexOnly}{#each picks as song (song.id)}<OnlineRow {song}/>{/each}{/if}
  {/if}
{:else}
  {#if !personal&&(suggestions.length||query!==term.trim())}
    <div class="suggest">
      {#if query!==term.trim()}<span>已搜索 {query}</span>{/if}
      {#each suggestions as q}<button onclick={()=>change(source,q)}><Icon name="search" size={12}/>{q}</button>{/each}
    </div>
  {/if}
  <div class="results" aria-live="polite">
    {#if !indexOnly}
      <button class={{chosen:!showIndex}} aria-pressed={!showIndex} onclick={()=>tab('songs')}>可播放 {matches.length}</button>
    {/if}
    {#if providers.some(isIndex)}
      <button class={{chosen:showIndex}} aria-pressed={showIndex} onclick={()=>tab('index')}>曲目索引 {hits.length}</button>
    {/if}
    <span>{pending?'搜索中…':indexOnly?'仅查曲目':onlyLossless?'仅无损':'无损优先'}</span>
  </div>
  {#if hidden}
    <button class="reveal" onclick={()=>{onlyLossless=false;tab('songs')}}>显示另 {hidden} 首有损版本 <Icon name="right" size={12}/></button>
  {/if}
  {#if showIndex&&hits.length}
    <div class="explain">{!pending&&!matches.length&&!indexOnly&&!hidden?'暂未找到可下载的匹配录音。':'索引仅提供曲目信息。'}点开可找音源，或<button class="link" onclick={importFile}>导入本地音乐</button>。</div>
    {#each hits.slice(0,limit) as hit (hit.id)}
      <div class="entry">
        <button class="hit" aria-expanded={expanded===hit.id} onclick={()=>{selected='index';expanded=expanded===hit.id?'':hit.id}}>
          <i><Icon name="track" size={16}/></i>
          <span><b>{hit.title}</b><small>{hit.artist}　·　{hit.source}</small></span>
          <time>{hit.duration?stamp(hit.duration):''}</time>
          <Icon name={expanded===hit.id?'up':'down'} size={13}/>
        </button>
        {#if expanded===hit.id}
          <div class="actions">
            {#if hit.album}<small>{hit.album}</small>{/if}
            <a href={hit.page} target="_blank" rel="noreferrer noopener">{hit.source==='LRCLIB'?'商店搜索':'查看来源'} ↗</a>
            {#if guest && hit.duration>=45}<button onclick={()=>playRecording(hit)}>查找同版并播放</button>{/if}
            <button onclick={()=>change('files',hit.title)}>搜同名音源</button>
            <button onclick={()=>change('device',hit.title)}>搜本机音乐</button>
            {#if library}<button onclick={()=>change('personal',hit.title)}>搜个人曲库</button>{/if}
          </div>
        {/if}
      </div>
    {/each}
    {#if hits.length>limit}<button class="reveal" onclick={()=>limit+=12}>显示更多曲目</button>{/if}
  {:else if !showIndex&&matches.length}
    {#each matches as row,i (row.song.files[0].url)}
      {#if row.rank>3&&(i===0||matches[i-1].rank<=3)}<div class="explain">相关结果 · 可能仅匹配专辑或风格</div>{/if}
      <OnlineRow song={row.song}/>
    {/each}
  {:else if !pending&&!hidden&&failed.length<providers.length}
    <p class="message">{showIndex?'没有匹配的曲目。':onlyLossless?'没有可下载的无损版本。':'没有匹配的可下载音频。'}{personal?'请检查个人曲库或换个歌名。':'可以尝试单独输入歌名或艺人。'}</p>
    {#if !personal&&source!=='all'}<button class="reveal" onclick={()=>change('all',term)}>在全部公开来源搜索</button>{/if}
  {/if}
  {#if failed.length}
    <div class="message">{failed.map(p=>names[p]).join('、')} 暂时不可用。
      <button class="link" onclick={()=>retry++}>重新搜索</button>
    </div>
  {/if}
{/if}
<style>
  .online-options,.catalog-note,.results,.suggest,.actions{display:flex;align-items:center;gap:6px 8px;margin:4px 8px 9px;color:#b5c6d7;font-size:12px}
  .online-options,.catalog-note{justify-content:space-between}
  :global(#app) .online-options select{flex:1;min-width:0;max-width:198px;font-size:12px;padding:6px 7px;background:#132230}
  label{display:flex;align-items:center;gap:5px;cursor:pointer;padding:7px 0}
  .catalog-note,.results{flex-wrap:wrap;padding:4px 0 10px;border-bottom:1px solid var(--rule);margin-bottom:0}
  .catalog-note strong{color:var(--cyan);font-size:13px;font-weight:550}
  .catalog-note span,.results span{font-size:11px;margin-left:auto;color:#9fb2c4}
  .catalog-note p,.explain{line-height:1.7;font-size:11px;color:#a8bacb}
  .explain{padding:8px}
  .explain a{color:var(--cyan)}
  :global(#app) .explain button{font-size:11px;padding:0}
  :global(#app) .message{padding:13px 9px;color:#b2c1d0;line-height:1.75;font-size:13px}
  :global(#app) .results button,:global(#app) .suggest button{color:#b5c6d7;background:#8eb6cb0e;border-radius:6px;font-size:12px;padding:6px 9px}
  :global(#app) .results .chosen{color:var(--cyan);background:#76deef1a}
  .actions,.suggest{flex-wrap:wrap;overflow-wrap:anywhere}
  .actions{margin:0 0 10px 47px;gap:9px 16px}
  .actions small{width:100%;font-size:11px;color:#a6bacd}
  :global(#app) .actions button,.actions a,:global(#app) .suggest button,:global(#app) .reveal{font-size:12px;color:var(--cyan);text-decoration:none}
  :global(#app) .reveal{width:100%;padding:10px}
  :global(#app) .hit{display:flex;gap:10px;align-items:center;text-align:left;width:100%;padding:9px 8px;color:#bfd1de}
  .entry{border-bottom:1px solid #aec5e013;border-radius:6px}
  .entry:hover{background:#cedaff0a}
  .hit i{background:#728fab1a;width:30px;height:30px;border-radius:9px;display:grid;place-items:center;flex:none;color:#9cc5d7}
  .hit span{min-width:0;flex:1}
  .hit b,.hit small{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;font-size:11px;color:#a5bbcb}
  .hit b{color:#e2edf5;font-size:14px;font-weight:500;margin-bottom:3px}
  .hit time{font-size:11px;letter-spacing:.03em}
</style>
