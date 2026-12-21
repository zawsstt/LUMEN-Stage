<script lang="ts">
  import { desk,session } from './session.svelte'
  import Icon from './Icon.svelte'
  import { cover } from './format'
</script>
<section class="gate" aria-label="流明电音节入场">
  <div class={['halo',{still:desk.reduceMotion}]}></div>
  {#if !desk.reduceMotion}
    <div class="embers" aria-hidden="true">
      {#each Array(66) as _,i}<b style:left={((i*43.7)%100)+'%'} style:top={((i*i*31.2)%83)+'%'} style:animation-delay={-i*.51+'s'} style:animation-duration={7+i%8+'s'}></b>{/each}
    </div>
  {/if}
  <div class="wordmark">
    <h1><img src="./lumen.svg" alt="LUMEN"/></h1>
    <div class="descriptor"><i></i>ELECTRONIC MUSIC FESTIVAL<i></i></div>
  </div>
  <div class="arrival">
    <button class="enter" onclick={()=>session.enter()} disabled={desk.entering || !!desk.error}>
      <span>{desk.entering?'正在入场':'进入现场'}</span>
      {#if !desk.entering}<Icon name="arrow" size={24}/>{:else}<i class="spinner"></i>{/if}
    </button>
    <div class="warning">
      <Icon name="alert" size={14}/><span>演出含强光与闪烁</span>
      <button class="comfort" role="switch" aria-checked={desk.reduceFlash} onclick={()=>session.comfort('reduceFlash')}><i></i>减少闪烁</button>
    </div>
  </div>
  <footer class="gatefoot">
    <div class="opening"><img src={cover(desk.track)} alt=""/><div><small>HEADLINE SET</small><div>{desk.track.artist} <em>/</em> {desk.track.title}</div></div></div>
    <div class="advice"><Icon name="headphones" size={18}/>建议佩戴耳机</div>
  </footer>
</section>
