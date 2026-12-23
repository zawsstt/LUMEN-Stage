<script module lang="ts">
  import type { OnlineSong } from './audio/onlineTypes'
  // The page owns the user's File handles only until cleared or reloaded.
  let tracks=$state.raw<OnlineSong[]>([])
  let indexing=$state(''), error=$state('')
  let job:AbortController|undefined
  async function addFiles(files:File[]){
    if(!files.length)return
    job?.abort()
    const current=job=new AbortController()
    error=''
    indexing='读取曲目信息…'
    try{
      const {indexDevice}=await import('./audio/device')
      const next=await indexDevice(files,current.signal,(done,total)=>{
        if(current===job)indexing='读取曲目信息　'+done+' / '+total
      })
      if(job!==current)return
      if(!next.length){error='没有识别到支持的音频，请检查文件格式。';return}
      tracks=next
    }catch{
      if(job===current)error='读取失败，请重新选择音乐文件。'
    }finally{
      if(job===current){job=undefined;indexing=''}
    }
  }
  function stop(){
    job?.abort()
    job=undefined
    indexing=''
    error=''
  }
</script>
<script lang="ts">
  import { matchRank } from './audio/terms'
  import { lossless } from './audio/providers'
  import OnlineRow from './OnlineRow.svelte'
  import Icon from './Icon.svelte'
  let {query,onlyLossless}:{query:string;onlyLossless:boolean}=$props()
  let picker:HTMLInputElement
  let limit=$state(40)
  let filtered=$derived.by(()=>{
    const eligible=tracks.map(song=>onlyLossless?{...song,files:song.files.filter(lossless)}:song).filter(s=>s.files.length)
    if(!query)return eligible
    return eligible.map(song=>({song,n:matchRank(query,song.title,song.artist)})).filter(x=>x.n<5)
      .sort((a,b)=>a.n-b.n).map(x=>x.song)
  })
  function upload(){
    const files=Array.from(picker.files||[])
    picker.value=''
    void addFiles(files)
  }
</script>
<input hidden bind:this={picker} type="file" multiple accept=".mp3,.m4a,.wav,.flac,.ogg,.oga,.opus" onchange={upload}/>
<div class="toolbar">
  <button class="link" onclick={()=>picker.click()}><Icon name="file" size={14}/>{tracks.length?'重选音乐':'选择音乐文件'}</button>
  {#if indexing}<button class="link" onclick={stop}>取消</button>
  {:else if tracks.length}<span>{filtered.length} / {tracks.length} 首</span><button class="link" onclick={()=>{tracks=[];stop()}}>清空列表</button>{/if}
</div>
{#if error||indexing}<p aria-live="polite">{error||indexing}</p>
{:else if !tracks.length}<p>可一次选择多首歌曲，按艺人、曲名搜索并加入队列。文件和搜索词只在本机处理，刷新后列表清空。</p>
{:else if !filtered.length}<p>{onlyLossless?'没有匹配的无损文件，请尝试取消「仅无损」。':'本机列表没有匹配的歌曲。'}</p>{/if}
{#each filtered.slice(0,limit) as song (song.id)}
  <OnlineRow {song}/>
{/each}
{#if filtered.length>limit}<button class="link" onclick={()=>limit+=40}>显示更多曲目</button>{/if}
<style>
  .toolbar{display:flex;align-items:center;gap:12px;margin:0 8px;font-size:11px;color:#a5bbcb;border-bottom:1px solid var(--rule)}
  .toolbar span{margin-left:auto}
  p{padding:12px 9px;font-size:12px;color:#b5c6d7;line-height:1.8}
</style>
