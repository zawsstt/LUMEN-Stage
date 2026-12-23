<script lang="ts">
  import { desk,session,say } from './session.svelte'
  import { seats,typing } from './engine/positions'
  import { cover } from './format'
  import Icon from './Icon.svelte'
  import Gate from './Gate.svelte'
  import Library from './Library.svelte'
  import Local from './Local.svelte'
  import { config, type Quality } from './config/runtime'
  import { Scene, isStory, isMotif } from './engine/repertoire'
  import { viewer } from './config/source'
  let custom=$derived(desk.track.id.startsWith('local-')&&desk.credit?.id!==desk.track.id)
  let oldVolume=config.defaults.volume||viewer.volume.max,stickX=$state(0),stickY=$state(0)
  let sliders=$state({exposure:config.defaults.exposure,focus:config.defaults.focus,grain:config.defaults.grain})
  function thumbnail(node:HTMLCanvasElement){
    const frame=desk.highlight?.image
    if(!frame)return
    const ctx=node.getContext('2d')!,ratio=Math.min(node.width/frame.width,node.height/frame.height)
    const width=frame.width*ratio,height=frame.height*ratio
    ctx.clearRect(0,0,node.width,node.height)
    ctx.drawImage(frame,(node.width-width)/2,(node.height-height)/2,width,height)
  }
  function open(dialog=''){
    desk.toast=''
    desk.dialog=desk.dialog===dialog?'':dialog;desk.drawer=false
    session.field?.controls.clear()
    if(desk.dialog==='photo'){
      const {exposure,focus,grain}=session.state;sliders={exposure,focus,grain}
    }
  }
  function picture(key:'scene'|'relay'|'length',value:number){
    session.field.selectPicture()
    desk[key]=value
    if(key==='scene')session.sceneOverride=value
    if(key==='relay')session.routeOverride=value
    if(key==='length')session.lengthOverride=value
  }
  function library(){
    desk.toast=''
    desk.dialog='';desk.drawer=!desk.drawer;session.field.controls.clear()
  }
  async function fullscreen(){
    try{if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{say('当前浏览器不支持全屏模式')}
  }
  function mute(){
    if(session.state.volume>0){oldVolume=session.state.volume;session.state.volume=0}
    else session.state.volume=oldVolume
    desk.volume=session.state.volume
  }
  function key(e:KeyboardEvent){
    if(e.defaultPrevented||e.repeat||session.field?.controls.isBlocked)return
    if(e.key==='Escape'){
      desk.drawer=false;desk.dialog='';desk.visible=true
      if(typing(e.target))(e.target as HTMLElement).blur()
      return
    }
    if(!desk.entered||typing(e.target)||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='Tab'&&!desk.dialog){
      e.preventDefault();library()
    }else if(e.code==='KeyH')desk.visible=!desk.visible
    else if(e.code==='KeyC')open('seats')
  }
  function stick(e:PointerEvent){
    if(e.type==='pointerdown')e.currentTarget instanceof HTMLElement && e.currentTarget.setPointerCapture(e.pointerId)
    if(!e.buttons)return
    const rect=(e.currentTarget as HTMLElement).getBoundingClientRect()
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
    const scale=Math.max(29,Math.hypot(x,y))
    stickX=x/scale;stickY=y/scale
    session.field.controls.stick=[stickX,stickY]
  }
  function release(){stickX=stickY=0;session.field.controls.stick=[0,0]}
  function go(i:number){session.field.controls.go(i);open()}
</script>
<svelte:window onkeydown={key} ondragover={e=>e.preventDefault()} ondrop={e=>{
  e.preventDefault()
  if(desk.entered && desk.dialog!=='local' && e.dataTransfer?.files[0]){
    open('local');void session.analyze(e.dataTransfer.files[0])
  }
}}/>
<svelte:document onfullscreenchange={()=>desk.full=!!document.fullscreenElement}/>
{#snippet toggle(name:string,value:boolean,fn:()=>void)}
  <button class="setting" role="switch" aria-checked={value} onclick={fn}>{name}<i></i></button>
{/snippet}
{#snippet tool(name:string,label:string,fn:()=>void)}
  <button class="icon" title={label} aria-label={label} onclick={fn}><Icon {name}/></button>
{/snippet}
{#if !desk.entered}<Gate/>{/if}
{#if desk.visible}
  <header class={{entered:desk.entered, browsing:desk.drawer}}>
    <div class="brand"><img src="./lotus.svg" alt=""/>
      {#if desk.entered}<img src="./lumen.svg" class="compact" alt="LUMEN"/>{:else}<span>流明电音节</span>{/if}
    </div>
    {#if desk.entered}
      <div class="modes">
        <button class={{modeon:!custom}} onclick={()=>{if(!desk.drawer)library();else open()}}><i></i>现场演出</button>
        <button class={{modeon:custom}} onclick={()=>open('local')}><Icon name="file" size={15}/>自定义</button>
      </div>
    {/if}
    <div class={['tools',{covered:desk.drawer}]}>
      {#if desk.entered}{@render tool('camera','拍照模式',()=>open('photo'))}{/if}
      {@render tool(desk.volume>0?'volume':'mute',desk.volume?'静音':'打开声音',mute)}
      {@render tool('tune','设置',()=>open('settings'))}
      <span></span>{@render tool(desk.full?'exit':'full',desk.full?'退出全屏':'全屏',fullscreen)}
    </div>
  </header>
  {#if desk.entered}
    {#if !desk.drawer}
      <button class="rail" aria-label="打开现场曲库" title="现场曲库 · Tab" onclick={library}>
        <img src={cover(desk.track)} alt=""/><i class={['equalizer',{off:!desk.playing}]}><i></i><i></i><i></i><i></i></i>
        <span>{#if desk.transfer}{desk.transfer.stage}{desk.transfer.progress?' '+Math.round(100*desk.transfer.progress)+'%':''}{:else}{desk.title}{/if}</span><Icon name="list" size={18}/>
      </button>
    {:else}<Library/>{/if}
    <button class="map" onclick={()=>open('seats')} title="切换机位 · C" aria-label="切换机位">
      <svg viewBox="0 0 114 114" fill="none" aria-hidden="true">
        <defs>
          <pattern id="grid" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".55" fill="#99a5bb"/></pattern>
          <linearGradient id="cone" x2="0" y2="1"><stop stop-color="#6cedff" stop-opacity="0"/><stop offset="1" stop-color="#6cedff" stop-opacity=".5"/></linearGradient>
        </defs>
        <path d="M21 90V26Q57 16 93 26V90Z" fill="url(#grid)" stroke="#ffffff35"/>
        <path d="M29 31Q42 27 48 31L57 26 66 31Q76 27 85 31L85 36 66 35 57 39 48 35 29 36Z" fill="#9ddce8"/>
        <path d="M29 42H85V87H29ZM35 42V87M79 42V87M29 64H85" stroke="#ffffff52" stroke-width="1.2"/>
        <path d="M52 53h10v7H52ZM25 50h5v15h-5Zm59 0h5v15h-5Z" fill="#879598"/>
        <g transform={'translate('+(57+desk.x*.42)+' '+(37+desk.z*.29)+') rotate('+(-desk.yaw*180/Math.PI)+')'}>
          <path d="M0 0-18-28H18Z" fill="url(#cone)"/><path d="M0-6 4 5 0 3-4 5Z" fill="white"/>
        </g>
      </svg>
      <span>{seats[desk.position][0]}<Icon name="up" size={14}/></span>
    </button>
    <div class={['hintsbar',{covered:desk.drawer}]}>
      <button onclick={()=>open('seats')}><kbd>C</kbd>机位</button>
      <button onclick={library}><kbd>Tab</kbd>曲库</button>
      <button onclick={()=>desk.visible=false}><kbd>H</kbd>隐藏</button>
      {@render tool('help','操作说明',()=>open('help'))}
    </div>
    <button class="stick" aria-label="移动摇杆" onpointerdown={stick} onpointermove={stick} onlostpointercapture={release} onpointerup={release}><i style:transform={'translate('+stickX*29+'px,'+stickY*29+'px)'}></i></button>
    <button class="jump" aria-label="跳跃" onpointerdown={e=>{e.currentTarget.setPointerCapture(e.pointerId);session.field.controls.jump(true)}} onlostpointercapture={()=>session.field.controls.jump(false)}><Icon name="jump"/></button>
    {#if desk.holding}<div class="hands" aria-label="举手"><i></i><i></i></div>{/if}
  {/if}
{:else}
  <button class="icon uncover" aria-label="显示界面" onclick={()=>desk.visible=true}><Icon name="eye"/></button>
{/if}

{#if desk.dialog}
  <div class={['shade',{photo:desk.dialog==='photo'}]}>
    <button class="backdrop" aria-label="返回现场" onclick={()=>open()}></button>
    {#if desk.dialog==='local'}<Local/>
    {:else}
      <section class="pane pop">
        <div class="pane-title">
          <h2>{{settings:'现场设置',seats:'切换机位',help:'操作说明',photo:'拍照模式'}[desk.dialog]}</h2>
          {@render tool('close','关闭',()=>open())}
        </div>
        {#if desk.dialog==='settings'}
          <label class="setting">音量<input type="range" {...viewer.volume} value={desk.volume} oninput={e=>session.state.volume=desk.volume=+e.currentTarget.value}/></label>
          {@render toggle('减少闪烁',desk.reduceFlash,()=>session.comfort('reduceFlash'))}
          {@render toggle('减少动态',desk.reduceMotion,()=>session.comfort('reduceMotion'))}
          {#if desk.entered}
            <label class="setting">联屏画面<select value={desk.scene} onchange={e=>picture('scene',+e.currentTarget.value)}>
              <option value={Scene.idle}>{viewer.scenes[Scene.idle]}</option>
              <optgroup label="全景故事">
                {#each viewer.scenes as scene,id}{#if isStory(id)}<option value={id}>{scene}</option>{/if}{/each}
              </optgroup>
              <optgroup label="节拍图案">
                {#each viewer.scenes as scene,id}{#if isMotif(id)}<option value={id}>{scene}</option>{/if}{/each}
              </optgroup>
              <option value={Scene.classic}>{viewer.scenes[Scene.classic]}</option>
            </select></label>
            {#if desk.scene!==Scene.classic}
              <label class="setting">分块联动<select value={desk.relay} onchange={e=>picture('relay',+e.currentTarget.value)}>
                {#each viewer.relays as relay,id}<option value={id}>{relay}</option>{/each}
              </select></label>
              {#if desk.scene}
                <label class="setting">单景时长<select value={desk.length} onchange={e=>picture('length',+e.currentTarget.value)}>
                  {#each viewer.lengths as length,id}<option value={id}>{length}</option>{/each}
                </select></label>
              {/if}
            {/if}
            <label class="setting offset">灯光 {desk.lightOffset>0?'+':''}{desk.lightOffset} ms
              <input aria-label="灯光提前量" type="range" {...viewer.lightOffset} value={desk.lightOffset} oninput={e=>session.offset(+e.currentTarget.value)}/>
            </label>
            <p class="helptext">已跟随音频时钟。灯慢向右，灯快向左。<button class="link" onclick={()=>session.offset(0)}>归零</button></p>
            <label class="setting">画质档位<select value={desk.quality} onchange={e=>session.quality(e.currentTarget.value as Quality)}>
              {#each viewer.quality as q}<option value={q}>{q}</option>{/each}
            </select></label>
            {@render toggle('麦克风联动',desk.mic,()=>session.mic())}
            <p class="helptext">麦克风只在本机提取响度，用声音点亮舞台。</p>
            <div class="touch">{@render toggle('陀螺仪视角',desk.gyro,()=>session.field.controls.gyro())}</div>
            <button class="setting desktop" onclick={()=>{open();session.field.controls.pointerLock()}}>锁定鼠标视角 <Icon name="right" size={17}/></button>
            <button class="setting" onclick={()=>open('help')}>操作说明 <Icon name="right" size={17}/></button>
          {/if}
        {:else if desk.dialog==='seats'}
          {#each seats as s,i}
            <button class={['setting pos',{selected:desk.position===i}]} onclick={()=>go(i)}><em>0{i+1}</em>{s[0]}<Icon name={desk.position===i?'check':'right'} size={16}/></button>
          {/each}
        {:else if desk.dialog==='photo'}
          {#each viewer.photo as {key,label,range}}
            <label class="setting">{label}<input type="range" {...range} bind:value={sliders[key]} oninput={e=>session.state[key]=+e.currentTarget.value}/></label>
          {/each}
          <label class="setting">照片滤镜<select bind:value={desk.photoFilter}><option>原色</option><option>银盐</option><option>暖光</option></select></label>
          {#if desk.highlight}
            <button class="setting" onclick={()=>session.save()}>保存上一张高光
              <canvas width="136" height="76" style="width:68px;height:auto" aria-label="高光" {@attach thumbnail}></canvas>
            </button>
          {/if}
          <button class="setting" onclick={()=>session.share()}>复制此刻链接 <Icon name="link" size={17}/></button>
          <button class="solid" onclick={()=>session.photo()}><Icon name="camera"/> 拍摄并保存</button>
        {:else}
          {#each [['移动 / 加速','W A S D / Shift'],['视角 / 前往','拖动 / 点击地面'],['机位','1 – 7 / C'],['跳跃 / 举手','空格 / 长按'],['曲库','Tab'],['隐藏界面','H'],['退出锁定 / 返回','Esc']] as item}
            <div class="setting">{item[0]}<kbd>{item[1]}</kbd></div>
          {/each}
          <p class="helptext">触屏可用左侧摇杆移动，在空白处滑动环顾。支持手柄双摇杆和 A 键跳跃。</p>
        {/if}
      </section>
    {/if}
  </div>
{/if}
{#if desk.toast||desk.error}<output class={['toast',{error:!!desk.error}]}>{desk.error||desk.toast}</output>{/if}
