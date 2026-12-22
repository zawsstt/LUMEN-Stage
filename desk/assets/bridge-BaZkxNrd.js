import{i as e,n as t}from"./channels-C8G7DRCp.js";import{g as n,h as r,o as i,s as a}from"./index-CdyJuCfb.js";var o=[`渲染与后处理`,`昼夜与天气`,`灯光与 Look`,`烟花与特效`,`人群与微动`,`音频与分析`,`机位与交互`,`画质档位`],s=[`Low`,`Medium`,`High`,`Ultra`],c={L00:`待机`,L01:`轮廓开场`,L02:`冰蓝螺旋`,L03:`黑白欧普`,L04:`冷银`,L05:`白色重拍`,L06:`激光穹顶`,L07:`金色庆典`,L08:`赤焰`,L09:`霓虹水晶`,L10:`紫色曼陀罗`,L11:`粉晶`,L12:`终场`},[l,u,d,f,p,m,h,g]=o,_={dynamic:!0},v={domain:`look`},y={rebuild:!0},b={domain:`analysis`},x={...b,reanalyze:!0};function S(e,t,n){let r=n.domain??(e===d?`look`:e===u?`day`:e===h?`camera`:e===g?`tier`:`global`);return{group:e,label:t,domain:r,effect:n.rebuild?`rebuild`:`hot`,dynamic:n.dynamic??r===`look`,derived:!!n.derived,reanalyze:!!n.reanalyze}}function C(e,t,n,r,i,a,o=``,s={}){return{...S(e,t,s),kind:`number`,default:n,min:r,max:i,step:a,unit:o}}function w(e,t,n,r={}){return{...S(e,t,r),kind:`boolean`,default:n,unit:``,min:0,max:1,step:1}}function T(e,t,n=!0){return{...S(d,e,_),kind:`color`,palette:n,default:t,unit:`sRGB`,min:0,max:255,step:1}}function E(e,t){return{...C(d,e,0,0,t.length-1,1),labels:t}}var D=[`随编排`,`全景画布`,`虹膜`,`棱镜`,`箭阵`,`频谱`,`熄屏`,`光栅`,`深井`,`日蚀`],O={exposure:C(l,`曝光`,1,.1,4,.01,`×`,_),autoExposure:w(l,`自动曝光`,!0),bloom:C(l,`泛光`,.45,0,2,.01),grain:C(l,`胶片颗粒`,.03,0,.15,.001),vignette:C(l,`暗角`,.34,0,1,.01),focus:C(l,`景深`,0,0,1,.01),reduceFlash:w(l,`减少闪烁`,!1),reduceMotion:w(l,`减少动态`,!1),hour:C(u,`时刻`,22,0,24,.01,`h`,_),cycle:C(u,`日长 · 0 停止`,0,0,3600,1,`s`),day:C(u,`日照`,0,0,1,.01,``,{..._,derived:!0}),curve:{...S(u,`日照曲线`,{}),kind:`curve`,default:[0,0,.18,.84,1,.88,.26,0],min:0,max:1,step:.01,unit:``},fog:C(u,`雾密度`,1,0,3,.01,`×`,_),wind:C(u,`风速`,1,0,5,.01,`×`),rain:C(u,`降雨`,0,0,1,.01),primary:T(`主色`,`#2241ed`),secondary:T(`辅色`,`#00c7fa`),accent:T(`强调色`,`#c2faff`),reply:T(`应答色`,`#ffab5c`),pattern:{...C(d,`屏幕图案`,2,0,12,1),labels:[`00 待机环`,`01 轮廓`,`02 五臂螺旋`,`03 同心欧普`,`04 波纹`,`05 八臂旋涡`,`06 涟漪`,`07 放射轮`,`08 焰舌`,`09 棱晶`,`10 曼陀罗`,`11 切面`,`12 十六瓣星芒`]},screenRoute:E(`屏幕编排`,[`自动`,`合屏`,`分区混播`,`左右应答`,`逐片追逐`,`圆屏独奏`,`熄屏`,`仅绘制分片`]),routing:{...S(d,`舞台分片`,{dynamic:!1}),kind:`patch`,labels:D,default:`0`.repeat(166),min:0,max:D.length-1,step:1,unit:`路`},coreMedia:E(`圆屏内容`,D),petalMedia:E(`花瓣内容`,D),leftMedia:E(`左翼内容`,D),rightMedia:E(`右翼内容`,D),coreLevel:C(d,`圆屏亮度`,1,0,2,.01,`×`),petalLevel:C(d,`花瓣亮度`,1,0,2,.01,`×`),wingLevel:C(d,`侧翼亮度`,1,0,2,.01,`×`),trimLevel:C(d,`轮廓灯带`,1,0,2,.01,`×`),led:C(d,`LED`,1,0,5,.01,`×`),strikeStyle:E(`击拍方式`,[`融入图案`,`硬切频闪`]),strobeMode:E(`屏闪编排`,[`随乐句`,`关闭`,`底鼓重拍`,`军鼓分片`,`交错双击`,`音符点闪`]),strobePlate:E(`屏闪画面`,[`随乐句`,`纯色`,`碎晶`,`切线`,`反相`]),strobeColor:T(`屏闪颜色`,`#ffffff`,!1),strobeTint:C(d,`图案染色`,.82,0,1,.01,`×`),strobeTail:C(d,`流光尾长`,.36,0,.8,.01,`拍`),strobePeak:C(d,`屏闪峰值`,5.6,0,16,.1,`×`),strobeWidth:C(d,`闪光宽度`,82,35,160,1,`ms`),beamRoute:E(`光束编排`,[`自动`,`扇形开合`,`镜像追光`,`奇偶交替`,`左右接力`,`四点落光`,`收灯`]),chaseRate:C(d,`追逐速率`,1,.25,2,.25,`×`),gateLength:C(d,`余辉时长`,.68,.15,1.8,.01,`拍`),beamWidth:C(d,`束宽`,1,.3,2,.01,`×`),spotLevel:C(d,`舞池落光`,1,0,2,.01,`×`),beam:C(d,`光束`,1,0,5,.01,`×`),laser:C(d,`激光`,1,0,5,.01,`×`),laserHeight:C(d,`激光最低高度`,9,5,16,.1,`m`,{domain:`global`}),speed:C(d,`运动速度`,1,0,3,.01,`×`),flash:C(d,`重拍闪光`,.4,0,1,.01),fireworks:C(f,`烟花`,1,0,3,.01,`×`,v),gravity:C(f,`重力`,9.8,1,20,.1,`m/s²`),flame:C(f,`火焰`,1,0,3,.01,`×`,v),co2:C(f,`CO₂`,1,0,3,.01,`×`,v),crowd:C(p,`人群密度`,1,0,1,.01),sway:C(p,`摆动`,1,0,3,.01,`×`,_),jump:C(p,`跳跃`,1,0,2,.01,`×`,_),volume:C(m,`主音量`,.6,0,1,.01),spatial:w(m,`空间音频`,!0),limiter:{...w(m,`主限幅 · 常开`,!0),default:!0,min:1},dropThreshold:C(m,`Drop 阈值`,.5,0,1,.01,``,x),buildThreshold:C(m,`Build 阈值`,.3,0,1,.01,``,x),micGain:C(m,`麦克风增益`,1,0,5,.01,`×`,b),micThreshold:C(m,`麦克风门限`,.15,0,1,.01,``,b),fov:C(h,`视场角`,55,30,100,1,`°`),walkSpeed:C(h,`步速`,4,1,12,.1,`m/s`),sensitivity:C(h,`灵敏度`,1,.1,3,.01,`×`),shake:C(h,`镜头微震`,1,0,2,.01,`×`),quality:{...S(g,`档位`,{domain:`global`,...y}),kind:`enum`,default:`High`,choices:s,min:0,max:s.length-1,step:1,unit:``},resolution:C(g,`渲染比例`,.85,.4,1.5,.01,`×`,y),particleCap:C(g,`粒子上限`,8e4,1e3,3e5,1e3,``,y),shadowSize:{...C(g,`阴影分辨率`,1024,256,4096,256,`px`,y),choices:[256,512,1024,2048,4096]},volumetric:w(g,`体积雾`,!1,y)},k=Object.keys(O),A=k.filter(e=>!O[e].derived),j=e=>e!==`curve`,M=k.filter(j).filter(e=>O[e].dynamic),N=M.filter(e=>{let t=O[e];return t.kind===`color`&&t.palette}),P=Object.fromEntries(k.map(e=>[e,O[e].default])),ee=[`#9ddcff`,`#ffa754`,P.reply,`#a4badc`,`#78dcff`,`#ffa15b`,`#608fff`,`#fa4931`,`#ffb938`,`#49c7ff`,`#569dff`,`#ffac71`,`#ffa764`],te=Object.fromEntries(k.filter(e=>O[e].domain===`look`).map(e=>[e,P[e]])),F=(e,t,n,r,i,a,o,s,c,l={})=>({...te,pattern:e,primary:t,secondary:n,accent:r,reply:ee[e],led:i,beam:a,laser:o,speed:s,flash:c,...l});F(0,`#6779ff`,`#ae9cff`,`#eef7ff`,.08,0,0,.25,0),F(1,`#596ecb`,`#bfcaff`,`#f4fbff`,.5,.8,.08,.52,.05),F(P.pattern,P.primary,P.secondary,P.accent,P.led,P.beam,P.laser,P.speed,P.flash),F(3,`#29334c`,`#c2d0e3`,`#ffffff`,.95,.94,.4,1.3,.42),F(4,`#3d72ca`,`#a5d1fa`,`#f2fbff`,.95,1.45,.55,.88,.28,{flame:.72}),F(5,`#5976b5`,`#cfecff`,`#ffffff`,1.35,1.65,.3,1.2,.8),F(6,`#5030fa`,`#00e8bd`,`#abfff9`,.7,.6,1.8,.98,.27),F(7,`#df3c08`,`#ffac24`,`#fff2bb`,1.15,1.13,.25,.8,.44,{fireworks:1.08,co2:.86}),F(8,`#c20519`,`#ff470a`,`#ffb751`,1.2,1.07,1.05,1.28,.64,{flame:1.12,co2:.8}),F(9,`#007e84`,`#38fd94`,`#c1ffd1`,.96,.75,1.3,1.15,.46,{co2:1.08}),F(10,`#4516df`,`#b546ee`,`#dcc8ff`,.97,.84,.5,.72,.17),F(11,`#a30c79`,`#ff407f`,`#ffcfde`,1.1,.94,.78,.94,.27),F(12,`#6024fb`,`#c269fd`,`#ffe1f5`,1.22,1.3,1.15,1.25,.6),P.resolution,P.particleCap,P.shadowSize,P.volumetric;function I(e,t=``,n=``){let r=document.createElement(e);return r.className=t,r.textContent=n,r}function L(e,t,n=e){let r=I(`button`,``,e);return r.type=`button`,r.title=n,r.addEventListener(`click`,()=>t()),r}function R(e,t){let n=I(`select`);for(let[t,r]of e)n.add(new Option(r,t));return n.onchange=()=>t(n.value),n}function z(...e){let t=I(`div`,`desk-row`);return t.append(...e),t}function B(e){try{return localStorage.getItem(`festival.`+e)}catch{return null}}function V(e,t){try{return t==null?localStorage.removeItem(`festival.`+e):localStorage.setItem(`festival.`+e,t),!0}catch{return!1}}function ne(e,t,n){let r=Number(B(`rail`)||.47),i,a=!1,o=()=>{let t=e.offsetHeight/2,n=Math.min(innerHeight*.3,96+t),i=Math.max(n,innerHeight-Math.min(innerHeight*.34,170+t));e.style.top=Math.max(n,Math.min(i,innerHeight*r))+`px`};o(),window.addEventListener(`resize`,o,{signal:n}),e.onpointerdown=t=>{t.isPrimary&&t.button===0&&(e.setPointerCapture(t.pointerId),a=!1,i={x:t.clientX,y:t.clientY,top:e.offsetTop})},e.onpointermove=t=>{i&&e.hasPointerCapture(t.pointerId)&&(!a&&Math.hypot(t.clientX-i.x,t.clientY-i.y)<4||(a=!0,r=(i.top+t.clientY-i.y)/innerHeight,o()))},e.onlostpointercapture=()=>{i=void 0,a&&V(`rail`,String(e.offsetTop/innerHeight))},e.onclick=e=>{a&&e.detail||t(),a=!1}}function re(e){return[e.ctrlKey&&`Ctrl`,e.altKey&&`Alt`,e.shiftKey&&`Shift`,e.metaKey&&`Meta`,e.code.replace(/^(Key|Digit)/,``).replace(`Backquote`,"`")].filter(Boolean).join(`+`)}function ie(e,t,n,r){let i=["`",`Ctrl+Shift+D`],a=B(`toggle`),o=!1,s=()=>a||i.join(` 或 `),c=L(s(),()=>{o=!0,c.textContent=`按下新组合键`},`修改面板快捷键，Esc 取消`),l=()=>{o=!1,c.textContent=s()};c.onblur=l;let u=L(`还原`,()=>{a=null,V(`toggle`,null),l()});return window.addEventListener(`keydown`,r=>{let s=re(r);if(o){r.stopImmediatePropagation(),r.preventDefault(),r.key===`Escape`?l():!r.repeat&&![`Meta`,`Control`,`Alt`,`Shift`,`Tab`].includes(r.key)&&r.code&&(a=s,V(`toggle`,a),l());return}if(r.isComposing||r.repeat)return;let c=r.target?.matches?.(`input:not([type=checkbox]), textarea, [contenteditable]`);if(r.key===`Escape`&&(e.matches(`:hover`)||e.contains(document.activeElement)))n();else if((a?a===s:i.includes(s))&&(!c||r.ctrlKey||r.metaKey))t();else return;r.preventDefault(),r.stopImmediatePropagation()},{capture:!0,signal:r}),z(`快捷键`,c,u)}var H=[{id:`global`,label:`全局默认`,kind:`global`},...Object.entries(c).map(([e,t])=>({id:e,label:e+` · `+t,kind:`look`})),{id:`day`,label:`昼夜曲线`,kind:`day`},{id:`analysis`,label:`分析阈值`,kind:`analysis`},{id:`camera`,label:`机位`,kind:`camera`},...s.map(e=>({id:e,label:`画质 · `+e,kind:`tier`}))];function U(e){let t=H.find(t=>t.id===e);if(!t)throw Error(`未知配置域`);return t}function W(e){return!!e&&typeof e==`object`&&!Array.isArray(e)}function ae(e,t){let n=O[e],r=e=>typeof e==`number`&&Number.isFinite(e)&&e>=n.min&&e<=n.max,i;switch(n.kind){case`patch`:i=typeof t==`string`&&t.length===n.default.length&&[...t].every(e=>r(e.charCodeAt(0)-48));break;case`color`:i=typeof t==`string`&&/^#[0-9a-f]{6}$/i.test(t);break;case`boolean`:i=typeof t==`boolean`&&Number(t)>=n.min;break;case`enum`:i=n.choices.some(e=>e===t);break;case`curve`:i=Array.isArray(t)&&t.length===n.default.length&&t.every(r);break;case`number`:i=r(t)&&(n.step<1||Number.isInteger(t))&&(!(`choices`in n)||n.choices.includes(t))}if(!i)throw Error(n.label+` 超出有效范围`)}function oe(e){if((e.schemaVersion??e.version)!==1)return e;let t=e.values??e.params??e.data;if(!W(t))throw Error(`旧版预设缺少参数`);let n={color:`primary`,intensity:`led`,laserMinHeight:`laserHeight`,maxParticles:`particleCap`,masterLimiter:`limiter`,daylight:`curve`};return{schemaVersion:2,domain:String(e.domain).replace(/^(look|tier):/,``),values:Object.fromEntries(Object.entries(t).map(([e,t])=>[Object.hasOwn(n,e)?n[e]:e,t]))}}function G(e){if(!W(e))throw Error(`预设格式有误`);let t=oe(e);if(t.schemaVersion!==2)throw Error(`不支持的预设版本`);if(typeof t.domain!=`string`||!W(t.values))throw Error(`缺少配置域或数值`);let{id:n,kind:r}=U(t.domain),i={};for(let e of A){if(!Object.hasOwn(t.values,e))continue;let n=t.values[e];ae(e,n),O[e].domain===r&&Object.assign(i,{[e]:structuredClone(n)})}if(!Object.keys(i).length)throw r===`day`&&Object.hasOwn(t.values,`day`)?Error(`日照由曲线计算，请提供日照曲线`):Error(`预设中没有对应参数`);return{schemaVersion:2,domain:n,values:i}}function K(e,t){let{kind:n}=U(t),r=n===`look`?e.looks[t]:n===`tier`?e.tiers[t]:e.defaults;return G({schemaVersion:2,domain:t,values:Object.fromEntries(A.filter(e=>O[e].domain===n).map(t=>[t,t===`curve`?e.curve:r[t]]))})}function se(e,{domain:t,values:n}){let{kind:r}=U(t);if(r===`look`)Object.assign(e.looks[t],n);else if(r===`tier`)Object.assign(e.tiers[t],n);else{let{curve:t,...r}=n;Object.assign(e.defaults,r),t&&(e.curve=t.slice())}}function ce(e){return JSON.stringify(G(e),null,2)+`
`}function le(e){let t=O[e],n=t.kind===`color`?180:t.max-t.min;return{min:-n,max:n,step:t.step}}function ue(e){let t={};for(let n of M){let r=e[n];if(!r)continue;let{mode:i,value:a}=r;if(i===`manual`)ae(n,a);else if(i!==`offset`||!Number.isFinite(a)||Math.abs(Number(a))>le(n).max)throw Error(`覆盖值无效`);t[n]={mode:i,value:a}}return t}function de(e,t){let n=parseInt(e.slice(1),16),r=n>>16,i=n>>8&255,a=n&255,o=Math.min(r,i,a),s=Math.max(r,i,a),c=s-o;if(!c)return e;let l=((s===r?(i-a)/c:s===i?2+(a-r)/c:4+(r-i)/c)+t/60+6)%6,u=e=>{let t=(l+e)%6;return Math.round(s-c*Math.max(0,Math.min(t,4-t,1)))};return`#`+(u(5)<<16|u(3)<<8|u(1)).toString(16).padStart(6,`0`)}function fe(e,t,n){if(n.mode===`manual`)return n.value;let r=O[e],i=Number(n.value);return r.kind===`color`?de(String(t),i):e===`hour`?(Number(t)+i+24)%24:Math.min(r.max,Math.max(r.min,Number(t)+i))}function pe(e,t,r,i){for(let i of M){let a=r[i];!a||a.mode===`offset`&&a.value===0||(e[i]=fe(i,e[i],a),i===`hour`&&(e.day=n(t,e.hour)))}i!==null&&(e.autoExposure=!1,e.exposure=i)}var me=`console.v2`,he=class{host;saved;engine;changes={};exposureLock=null;forced=null;dirty=new Set;notice;pending;timer=0;analyzer=0;autosave=0;unreadable=null;constructor(e,t){this.host=e,this.notice=t,this.saved=structuredClone(e.config),this.engine={...e.state},e.override(t=>{Object.assign(this.engine,t),pe(t,e.config.curve,this.changes,this.exposureLock),this.changes.day||(this.engine.day=t.day)})}get look(){let e=this.forced??this.host.read().look;return Object.hasOwn(c,e)?e:`L00`}get tier(){return this.pending??this.host.state.quality}get config(){return{...this.host.config,defaults:{...this.host.state,...this.host.config.tiers[this.tier],quality:this.tier}}}id(e){let t=O[e].domain;return t===`tier`?this.tier:t===`look`?this.look:t}base(e){let{state:t,config:n}=this.host,r=O[e];return r.domain===`look`?n.looks[this.look][e]??r.default:r.domain===`tier`?n.tiers[this.tier][e]??r.default:e===`quality`?this.tier:r.derived?this.engine[e]:t[e]}setMode(e,t){if(t===`follow`)delete this.changes[e];else if(t===`offset`)this.changes[e]={mode:t,value:0};else{let n=this.engine[e],{min:r,max:i}=O[e];this.changes[e]={mode:t,value:typeof n==`number`?Math.max(r,Math.min(i,n)):String(n)}}this.saveSoon()}release(){this.changes={},this.force(null),this.host.clearCues?.(),this.saveSoon()}palette(e){if(e!==null&&!Object.hasOwn(c,e))throw Error(`未知配色`);for(let t of N)e===null?delete this.changes[t]:this.changes[t]={mode:`manual`,value:String(this.host.config.looks[e][t])};this.saveSoon()}force(e){this.forced=e,this.host.look(e)}edit(e,t){let n=this.changes[e];n?(n.mode===`manual`&&ae(e,t),n.value=t,this.saveSoon()):this.apply(G({schemaVersion:2,domain:this.id(e),values:{[e]:t}}))}bake(e){let t={};for(let n of M){let r=this.changes[n];this.id(n)===e&&r&&!O[n].derived&&(t[n]=fe(n,this.base(n),r))}if(!Object.keys(t).length)this.notice(`本域没有可写入的覆盖值`);else{this.apply(G({schemaVersion:2,domain:e,values:t}));for(let e of M)Object.hasOwn(t,e)&&delete this.changes[e];this.notice(`已将临时覆盖并入本域草稿`)}}apply(e){let{domain:t,values:n}=e,{state:r,config:i}=this.host,a=U(t).kind,o={...i,defaults:r},{quality:s,...c}=n;se(o,{...e,values:c}),n.curve&&(i.curve=o.curve);let l=k.filter(e=>Object.hasOwn(n,e));l.some(e=>O[e].effect===`rebuild`)&&(a!==`tier`||t===this.tier)&&this.rebuild(s||this.tier),l.some(e=>O[e].reanalyze)&&(clearTimeout(this.analyzer),this.analyzer=window.setTimeout(()=>this.host.reanalyze(),140)),this.dirty.add(t),this.saveSoon()}rebuild(e){this.pending=e,clearTimeout(this.timer),this.timer=window.setTimeout(()=>{this.pending=void 0;let t={quality:e,...this.host.config.tiers[e]};k.some(e=>e!==`curve`&&e in t&&t[e]!==this.host.state[e])&&(Object.assign(this.host.state,t),this.host.rebuild())},320)}reset(e,t=k){let n=K(this.saved,e),r=Object.keys(n.values).every(e=>t.includes(e));for(let r of k)t.includes(r)?r!==`curve`&&this.id(r)===e&&delete this.changes[r]:delete n.values[r];Object.keys(n.values).length?this.apply(n):this.saveSoon(),r&&this.dirty.delete(e)}resetGroup(e){for(let t of new Set(e.map(e=>this.id(e))))this.reset(t,e)}resetAll(){this.release();for(let{id:e}of H)this.reset(e);this.dirty.clear(),this.flush()}saveSoon(){clearTimeout(this.autosave),this.autosave=window.setTimeout(()=>this.flush(),160)}flush(){clearTimeout(this.autosave);let e=this.config,t=[...this.dirty].map(t=>K(e,t)),n=t.length||Object.keys(this.changes).length?JSON.stringify({schemaVersion:2,presets:t,changes:this.changes}):null;if(this.unreadable!==null){if(!n)return;if(!V(me+`.backup.`+Date.now(),this.unreadable)){this.notice(`旧草稿未覆盖，存储空间不足，请导出新参数`);return}this.unreadable=null}V(me,n)||this.notice(`存储不可用，请导出 JSON`)}restore(){let e=B(me);if(e!==null)try{let t=JSON.parse(e);if(t.schemaVersion!==2||!Array.isArray(t.presets)||!t.changes||typeof t.changes!=`object`||Array.isArray(t.changes))throw Error(`草稿不兼容`);let n=t.presets.map(G);this.changes=ue(t.changes);for(let e of n)this.apply(e);this.notice(`已恢复本机草稿`)}catch{this.unreadable=e,this.notice(`草稿无法读取，已保留原始数据`)}}cleanup(){clearTimeout(this.timer),clearTimeout(this.analyzer),this.flush()}},q=class e{constructor(t,n,r,i,a=`div`){this.parent=t,this.object=n,this.property=r,this._disabled=!1,this._hidden=!1,this.initialValue=this.getValue(),this.domElement=document.createElement(a),this.domElement.classList.add(`lil-controller`),this.domElement.classList.add(i),this.$name=document.createElement(`div`),this.$name.classList.add(`lil-name`),e.nextNameID=e.nextNameID||0,this.$name.id=`lil-gui-name-${++e.nextNameID}`,this.$widget=document.createElement(`div`),this.$widget.classList.add(`lil-widget`),this.$disable=this.$widget,this.domElement.appendChild(this.$name),this.domElement.appendChild(this.$widget),this.domElement.addEventListener(`keydown`,e=>e.stopPropagation()),this.domElement.addEventListener(`keyup`,e=>e.stopPropagation()),this.parent.children.push(this),this.parent.controllers.push(this),this.parent.$children.appendChild(this.domElement),this._listenCallback=this._listenCallback.bind(this),this.name(r)}name(e){return this._name=e,this.$name.textContent=e,this}onChange(e){return this._onChange=e,this}_callOnChange(){this.parent._callOnChange(this),this._onChange!==void 0&&this._onChange.call(this,this.getValue()),this._changed=!0}onFinishChange(e){return this._onFinishChange=e,this}_callOnFinishChange(){this._changed&&(this.parent._callOnFinishChange(this),this._onFinishChange!==void 0&&this._onFinishChange.call(this,this.getValue())),this._changed=!1}reset(){return this.setValue(this.initialValue),this._callOnFinishChange(),this}enable(e=!0){return this.disable(!e)}disable(e=!0){return e===this._disabled||(this._disabled=e,this.domElement.classList.toggle(`lil-disabled`,e),this.$disable.toggleAttribute(`disabled`,e)),this}show(e=!0){return this._hidden=!e,this.domElement.style.display=this._hidden?`none`:``,this}hide(){return this.show(!1)}options(e){let t=this.parent.add(this.object,this.property,e);return t.name(this._name),this.destroy(),t}min(e){return this}max(e){return this}step(e){return this}decimals(e){return this}listen(e=!0){return this._listening=e,this._listenCallbackID!==void 0&&(cancelAnimationFrame(this._listenCallbackID),this._listenCallbackID=void 0),this._listening&&this._listenCallback(),this}_listenCallback(){this._listenCallbackID=requestAnimationFrame(this._listenCallback);let e=this.save();e!==this._listenPrevValue&&this.updateDisplay(),this._listenPrevValue=e}getValue(){return this.object[this.property]}setValue(e){return this.getValue()!==e&&(this.object[this.property]=e,this._callOnChange(),this.updateDisplay()),this}updateDisplay(){return this}load(e){return this.setValue(e),this._callOnFinishChange(),this}save(){return this.getValue()}destroy(){this.listen(!1),this.parent.children.splice(this.parent.children.indexOf(this),1),this.parent.controllers.splice(this.parent.controllers.indexOf(this),1),this.parent.$children.removeChild(this.domElement)}},ge=class extends q{constructor(e,t,n){super(e,t,n,`lil-boolean`,`label`),this.$input=document.createElement(`input`),this.$input.setAttribute(`type`,`checkbox`),this.$input.setAttribute(`aria-labelledby`,this.$name.id),this.$widget.appendChild(this.$input),this.$input.addEventListener(`change`,()=>{this.setValue(this.$input.checked),this._callOnFinishChange()}),this.$disable=this.$input,this.updateDisplay()}updateDisplay(){return this.$input.checked=this.getValue(),this}};function _e(e){let t,n;return(t=e.match(/(#|0x)?([a-f0-9]{6})/i))?n=t[2]:(t=e.match(/rgb\(\s*(\d*)\s*,\s*(\d*)\s*,\s*(\d*)\s*\)/))?n=parseInt(t[1]).toString(16).padStart(2,0)+parseInt(t[2]).toString(16).padStart(2,0)+parseInt(t[3]).toString(16).padStart(2,0):(t=e.match(/^#?([a-f0-9])([a-f0-9])([a-f0-9])$/i))&&(n=t[1]+t[1]+t[2]+t[2]+t[3]+t[3]),n?`#`+n:!1}var ve={isPrimitive:!0,match:e=>typeof e==`string`,fromHexString:_e,toHexString:_e},J={isPrimitive:!0,match:e=>typeof e==`number`,fromHexString:e=>parseInt(e.substring(1),16),toHexString:e=>`#`+e.toString(16).padStart(6,0)},ye=[ve,J,{isPrimitive:!1,match:e=>Array.isArray(e)||ArrayBuffer.isView(e),fromHexString(e,t,n=1){let r=J.fromHexString(e);t[0]=(r>>16&255)/255*n,t[1]=(r>>8&255)/255*n,t[2]=(r&255)/255*n},toHexString([e,t,n],r=1){r=255/r;let i=e*r<<16^t*r<<8^n*r;return J.toHexString(i)}},{isPrimitive:!1,match:e=>Object(e)===e,fromHexString(e,t,n=1){let r=J.fromHexString(e);t.r=(r>>16&255)/255*n,t.g=(r>>8&255)/255*n,t.b=(r&255)/255*n},toHexString({r:e,g:t,b:n},r=1){r=255/r;let i=e*r<<16^t*r<<8^n*r;return J.toHexString(i)}}];function be(e){return ye.find(t=>t.match(e))}var xe=class extends q{constructor(e,t,n,r){super(e,t,n,`lil-color`),this.$input=document.createElement(`input`),this.$input.setAttribute(`type`,`color`),this.$input.setAttribute(`tabindex`,-1),this.$input.setAttribute(`aria-labelledby`,this.$name.id),this.$text=document.createElement(`input`),this.$text.setAttribute(`type`,`text`),this.$text.setAttribute(`spellcheck`,`false`),this.$text.setAttribute(`aria-labelledby`,this.$name.id),this.$display=document.createElement(`div`),this.$display.classList.add(`lil-display`),this.$display.appendChild(this.$input),this.$widget.appendChild(this.$display),this.$widget.appendChild(this.$text),this._format=be(this.initialValue),this._rgbScale=r,this._initialValueHexString=this.save(),this._textFocused=!1,this.$input.addEventListener(`input`,()=>{this._setValueFromHexString(this.$input.value)}),this.$input.addEventListener(`blur`,()=>{this._callOnFinishChange()}),this.$text.addEventListener(`input`,()=>{let e=_e(this.$text.value);e&&this._setValueFromHexString(e)}),this.$text.addEventListener(`focus`,()=>{this._textFocused=!0,this.$text.select()}),this.$text.addEventListener(`blur`,()=>{this._textFocused=!1,this.updateDisplay(),this._callOnFinishChange()}),this.$disable=this.$text,this.updateDisplay()}reset(){return this._setValueFromHexString(this._initialValueHexString),this}_setValueFromHexString(e){if(this._format.isPrimitive){let t=this._format.fromHexString(e);this.setValue(t)}else this._format.fromHexString(e,this.getValue(),this._rgbScale),this._callOnChange(),this.updateDisplay()}save(){return this._format.toHexString(this.getValue(),this._rgbScale)}load(e){return this._setValueFromHexString(e),this._callOnFinishChange(),this}updateDisplay(){return this.$input.value=this._format.toHexString(this.getValue(),this._rgbScale),this._textFocused||(this.$text.value=this.$input.value.substring(1)),this.$display.style.backgroundColor=this.$input.value,this}},Se=class extends q{constructor(e,t,n){super(e,t,n,`lil-function`),this.$button=document.createElement(`button`),this.$button.appendChild(this.$name),this.$widget.appendChild(this.$button),this.$button.addEventListener(`click`,e=>{e.preventDefault(),this.getValue().call(this.object),this._callOnChange()}),this.$button.addEventListener(`touchstart`,()=>{},{passive:!0}),this.$disable=this.$button}},Ce=class extends q{constructor(e,t,n,r,i,a){super(e,t,n,`lil-number`),this._initInput(),this.min(r),this.max(i);let o=a!==void 0;this.step(o?a:this._getImplicitStep(),o),this.updateDisplay()}decimals(e){return this._decimals=e,this.updateDisplay(),this}min(e){return this._min=e,this._onUpdateMinMax(),this}max(e){return this._max=e,this._onUpdateMinMax(),this}step(e,t=!0){return this._step=e,this._stepExplicit=t,this}updateDisplay(){let e=this.getValue();if(this._hasSlider){let t=(e-this._min)/(this._max-this._min);t=Math.max(0,Math.min(t,1)),this.$fill.style.width=t*100+`%`}return this._inputFocused||(this.$input.value=this._decimals===void 0?e:e.toFixed(this._decimals)),this}_initInput(){this.$input=document.createElement(`input`),this.$input.setAttribute(`type`,`text`),this.$input.setAttribute(`aria-labelledby`,this.$name.id),window.matchMedia(`(pointer: coarse)`).matches&&(this.$input.setAttribute(`type`,`number`),this.$input.setAttribute(`step`,`any`)),this.$widget.appendChild(this.$input),this.$disable=this.$input;let e=()=>{let e=parseFloat(this.$input.value);isNaN(e)||(this._stepExplicit&&(e=this._snap(e)),this.setValue(this._clamp(e)))},t=e=>{let t=parseFloat(this.$input.value);isNaN(t)||(this._snapClampSetValue(t+e),this.$input.value=this.getValue())},n=e=>{e.key===`Enter`&&this.$input.blur(),e.code===`ArrowUp`&&(e.preventDefault(),t(this._step*this._arrowKeyMultiplier(e))),e.code===`ArrowDown`&&(e.preventDefault(),t(this._step*this._arrowKeyMultiplier(e)*-1))},r=e=>{this._inputFocused&&(e.preventDefault(),t(this._step*this._normalizeMouseWheel(e)))},i=!1,a,o,s,c,l,u=e=>{a=e.clientX,o=s=e.clientY,i=!0,c=this.getValue(),l=0,window.addEventListener(`mousemove`,d),window.addEventListener(`mouseup`,f)},d=e=>{if(i){let t=e.clientX-a,n=e.clientY-o;Math.abs(n)>5?(e.preventDefault(),this.$input.blur(),i=!1,this._setDraggingStyle(!0,`vertical`)):Math.abs(t)>5&&f()}if(!i){let t=e.clientY-s;l-=t*this._step*this._arrowKeyMultiplier(e),c+l>this._max?l=this._max-c:c+l<this._min&&(l=this._min-c),this._snapClampSetValue(c+l)}s=e.clientY},f=()=>{this._setDraggingStyle(!1,`vertical`),this._callOnFinishChange(),window.removeEventListener(`mousemove`,d),window.removeEventListener(`mouseup`,f)};this.$input.addEventListener(`input`,e),this.$input.addEventListener(`keydown`,n),this.$input.addEventListener(`wheel`,r,{passive:!1}),this.$input.addEventListener(`mousedown`,u),this.$input.addEventListener(`focus`,()=>{this._inputFocused=!0}),this.$input.addEventListener(`blur`,()=>{this._inputFocused=!1,this.updateDisplay(),this._callOnFinishChange()})}_initSlider(){this._hasSlider=!0,this.$slider=document.createElement(`div`),this.$slider.classList.add(`lil-slider`),this.$fill=document.createElement(`div`),this.$fill.classList.add(`lil-fill`),this.$slider.appendChild(this.$fill),this.$widget.insertBefore(this.$slider,this.$input),this.domElement.classList.add(`lil-has-slider`);let e=(e,t,n,r,i)=>(e-t)/(n-t)*(i-r)+r,t=t=>{let n=this.$slider.getBoundingClientRect(),r=e(t,n.left,n.right,this._min,this._max);this._snapClampSetValue(r)},n=e=>{this._setDraggingStyle(!0),t(e.clientX),window.addEventListener(`mousemove`,r),window.addEventListener(`mouseup`,i)},r=e=>{t(e.clientX)},i=()=>{this._callOnFinishChange(),this._setDraggingStyle(!1),window.removeEventListener(`mousemove`,r),window.removeEventListener(`mouseup`,i)},a=!1,o,s,c=e=>{e.preventDefault(),this._setDraggingStyle(!0),t(e.touches[0].clientX),a=!1},l=e=>{e.touches.length>1||(this._hasScrollBar?(o=e.touches[0].clientX,s=e.touches[0].clientY,a=!0):c(e),window.addEventListener(`touchmove`,u,{passive:!1}),window.addEventListener(`touchend`,d))},u=e=>{if(a){let t=e.touches[0].clientX-o,n=e.touches[0].clientY-s;Math.abs(t)>Math.abs(n)?c(e):(window.removeEventListener(`touchmove`,u),window.removeEventListener(`touchend`,d))}else e.preventDefault(),t(e.touches[0].clientX)},d=()=>{this._callOnFinishChange(),this._setDraggingStyle(!1),window.removeEventListener(`touchmove`,u),window.removeEventListener(`touchend`,d)},f=this._callOnFinishChange.bind(this),p;this.$slider.addEventListener(`mousedown`,n),this.$slider.addEventListener(`touchstart`,l,{passive:!1}),this.$slider.addEventListener(`wheel`,e=>{if(Math.abs(e.deltaX)<Math.abs(e.deltaY)&&this._hasScrollBar)return;e.preventDefault();let t=this._normalizeMouseWheel(e)*this._step;this._snapClampSetValue(this.getValue()+t),this.$input.value=this.getValue(),clearTimeout(p),p=setTimeout(f,400)},{passive:!1})}_setDraggingStyle(e,t=`horizontal`){this.$slider&&this.$slider.classList.toggle(`lil-active`,e),document.body.classList.toggle(`lil-dragging`,e),document.body.classList.toggle(`lil-${t}`,e)}_getImplicitStep(){return this._hasMin&&this._hasMax?(this._max-this._min)/1e3:.1}_onUpdateMinMax(){!this._hasSlider&&this._hasMin&&this._hasMax&&(this._stepExplicit||this.step(this._getImplicitStep(),!1),this._initSlider(),this.updateDisplay())}_normalizeMouseWheel(e){let{deltaX:t,deltaY:n}=e;return Math.floor(e.deltaY)!==e.deltaY&&e.wheelDelta&&(t=0,n=-e.wheelDelta/120,n*=this._stepExplicit?1:10),t+-n}_arrowKeyMultiplier(e){let t=this._stepExplicit?1:10;return e.shiftKey?t*=10:e.altKey&&(t/=10),t}_snap(e){let t=0;return this._hasMin?t=this._min:this._hasMax&&(t=this._max),e-=t,e=Math.round(e/this._step)*this._step,e+=t,e=parseFloat(e.toPrecision(15)),e}_clamp(e){return e<this._min&&(e=this._min),e>this._max&&(e=this._max),e}_snapClampSetValue(e){this.setValue(this._clamp(this._snap(e)))}get _hasScrollBar(){let e=this.parent.root.$children;return e.scrollHeight>e.clientHeight}get _hasMin(){return this._min!==void 0}get _hasMax(){return this._max!==void 0}},we=class extends q{constructor(e,t,n,r){super(e,t,n,`lil-option`),this.$select=document.createElement(`select`),this.$select.setAttribute(`aria-labelledby`,this.$name.id),this.$display=document.createElement(`div`),this.$display.classList.add(`lil-display`),this.$select.addEventListener(`change`,()=>{this.setValue(this._values[this.$select.selectedIndex]),this._callOnFinishChange()}),this.$select.addEventListener(`focus`,()=>{this.$display.classList.add(`lil-focus`)}),this.$select.addEventListener(`blur`,()=>{this.$display.classList.remove(`lil-focus`)}),this.$widget.appendChild(this.$select),this.$widget.appendChild(this.$display),this.$disable=this.$select,this.options(r)}options(e){return this._values=Array.isArray(e)?e:Object.values(e),this._names=Array.isArray(e)?e:Object.keys(e),this.$select.replaceChildren(),this._names.forEach(e=>{let t=document.createElement(`option`);t.textContent=e,this.$select.appendChild(t)}),this.updateDisplay(),this}updateDisplay(){let e=this.getValue(),t=this._values.indexOf(e);return this.$select.selectedIndex=t,this.$display.textContent=t===-1?e:this._names[t],this}},Te=class extends q{constructor(e,t,n){super(e,t,n,`lil-string`),this.$input=document.createElement(`input`),this.$input.setAttribute(`type`,`text`),this.$input.setAttribute(`spellcheck`,`false`),this.$input.setAttribute(`aria-labelledby`,this.$name.id),this.$input.addEventListener(`input`,()=>{this.setValue(this.$input.value)}),this.$input.addEventListener(`keydown`,e=>{e.code===`Enter`&&this.$input.blur()}),this.$input.addEventListener(`blur`,()=>{this._callOnFinishChange()}),this.$widget.appendChild(this.$input),this.$disable=this.$input,this.updateDisplay()}updateDisplay(){return this.$input.value=this.getValue(),this}},Ee=`.lil-gui {
  font-family: var(--font-family);
  font-size: var(--font-size);
  line-height: 1;
  font-weight: normal;
  font-style: normal;
  text-align: left;
  color: var(--text-color);
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
  --background-color: #1f1f1f;
  --text-color: #ebebeb;
  --title-background-color: #111111;
  --title-text-color: #ebebeb;
  --widget-color: #424242;
  --hover-color: #4f4f4f;
  --focus-color: #595959;
  --number-color: #2cc9ff;
  --string-color: #a2db3c;
  --font-size: 11px;
  --input-font-size: 11px;
  --font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  --font-family-mono: Menlo, Monaco, Consolas, "Droid Sans Mono", monospace;
  --padding: 4px;
  --spacing: 4px;
  --widget-height: 20px;
  --title-height: calc(var(--widget-height) + var(--spacing) * 1.25);
  --name-width: 45%;
  --slider-knob-width: 2px;
  --slider-input-width: 27%;
  --color-input-width: 27%;
  --slider-input-min-width: 45px;
  --color-input-min-width: 45px;
  --folder-indent: 7px;
  --widget-padding: 0 0 0 3px;
  --widget-border-radius: 2px;
  --checkbox-size: calc(0.75 * var(--widget-height));
  --scrollbar-width: 5px;
}
.lil-gui, .lil-gui * {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}
.lil-gui.lil-root {
  width: var(--width, 245px);
  display: flex;
  flex-direction: column;
  background: var(--background-color);
}
.lil-gui.lil-root > .lil-title {
  background: var(--title-background-color);
  color: var(--title-text-color);
}
.lil-gui.lil-root > .lil-children {
  overflow-x: hidden;
  overflow-y: auto;
}
.lil-gui.lil-root > .lil-children::-webkit-scrollbar {
  width: var(--scrollbar-width);
  height: var(--scrollbar-width);
  background: var(--background-color);
}
.lil-gui.lil-root > .lil-children::-webkit-scrollbar-thumb {
  border-radius: var(--scrollbar-width);
  background: var(--focus-color);
}
@media (pointer: coarse) {
  .lil-gui.lil-allow-touch-styles, .lil-gui.lil-allow-touch-styles .lil-gui {
    --widget-height: 28px;
    --padding: 6px;
    --spacing: 6px;
    --font-size: 13px;
    --input-font-size: 16px;
    --folder-indent: 10px;
    --scrollbar-width: 7px;
    --slider-input-min-width: 50px;
    --color-input-min-width: 65px;
  }
}
.lil-gui.lil-force-touch-styles, .lil-gui.lil-force-touch-styles .lil-gui {
  --widget-height: 28px;
  --padding: 6px;
  --spacing: 6px;
  --font-size: 13px;
  --input-font-size: 16px;
  --folder-indent: 10px;
  --scrollbar-width: 7px;
  --slider-input-min-width: 50px;
  --color-input-min-width: 65px;
}
.lil-gui.lil-auto-place, .lil-gui.autoPlace {
  max-height: 100%;
  position: fixed;
  top: 0;
  right: 15px;
  z-index: 1001;
}

.lil-controller {
  display: flex;
  align-items: center;
  padding: 0 var(--padding);
  margin: var(--spacing) 0;
}
.lil-controller.lil-disabled {
  opacity: 0.5;
}
.lil-controller.lil-disabled, .lil-controller.lil-disabled * {
  pointer-events: none !important;
}
.lil-controller > .lil-name {
  min-width: var(--name-width);
  flex-shrink: 0;
  white-space: pre;
  padding-right: var(--spacing);
  line-height: var(--widget-height);
}
.lil-controller .lil-widget {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  min-height: var(--widget-height);
}
.lil-controller.lil-string input {
  color: var(--string-color);
}
.lil-controller.lil-boolean {
  cursor: pointer;
}
.lil-controller.lil-color .lil-display {
  width: 100%;
  height: var(--widget-height);
  border-radius: var(--widget-border-radius);
  position: relative;
}
@media (hover: hover) {
  .lil-controller.lil-color .lil-display:hover:before {
    content: " ";
    display: block;
    position: absolute;
    border-radius: var(--widget-border-radius);
    border: 1px solid #fff9;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
  }
}
.lil-controller.lil-color input[type=color] {
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}
.lil-controller.lil-color input[type=text] {
  margin-left: var(--spacing);
  font-family: var(--font-family-mono);
  min-width: var(--color-input-min-width);
  width: var(--color-input-width);
  flex-shrink: 0;
}
.lil-controller.lil-option select {
  opacity: 0;
  position: absolute;
  width: 100%;
  max-width: 100%;
}
.lil-controller.lil-option .lil-display {
  position: relative;
  pointer-events: none;
  border-radius: var(--widget-border-radius);
  height: var(--widget-height);
  line-height: var(--widget-height);
  max-width: 100%;
  overflow: hidden;
  word-break: break-all;
  padding-left: 0.55em;
  padding-right: 1.75em;
  background: var(--widget-color);
}
@media (hover: hover) {
  .lil-controller.lil-option .lil-display.lil-focus {
    background: var(--focus-color);
  }
}
.lil-controller.lil-option .lil-display.lil-active {
  background: var(--focus-color);
}
.lil-controller.lil-option .lil-display:after {
  font-family: "lil-gui";
  content: "↕";
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  padding-right: 0.375em;
}
.lil-controller.lil-option .lil-widget,
.lil-controller.lil-option select {
  cursor: pointer;
}
@media (hover: hover) {
  .lil-controller.lil-option .lil-widget:hover .lil-display {
    background: var(--hover-color);
  }
}
.lil-controller.lil-number input {
  color: var(--number-color);
}
.lil-controller.lil-number.lil-has-slider input {
  margin-left: var(--spacing);
  width: var(--slider-input-width);
  min-width: var(--slider-input-min-width);
  flex-shrink: 0;
}
.lil-controller.lil-number .lil-slider {
  width: 100%;
  height: var(--widget-height);
  background: var(--widget-color);
  border-radius: var(--widget-border-radius);
  padding-right: var(--slider-knob-width);
  overflow: hidden;
  cursor: ew-resize;
  touch-action: pan-y;
}
@media (hover: hover) {
  .lil-controller.lil-number .lil-slider:hover {
    background: var(--hover-color);
  }
}
.lil-controller.lil-number .lil-slider.lil-active {
  background: var(--focus-color);
}
.lil-controller.lil-number .lil-slider.lil-active .lil-fill {
  opacity: 0.95;
}
.lil-controller.lil-number .lil-fill {
  height: 100%;
  border-right: var(--slider-knob-width) solid var(--number-color);
  box-sizing: content-box;
}

.lil-dragging .lil-gui {
  --hover-color: var(--widget-color);
}
.lil-dragging * {
  cursor: ew-resize !important;
}
.lil-dragging.lil-vertical * {
  cursor: ns-resize !important;
}

.lil-gui .lil-title {
  height: var(--title-height);
  font-weight: 600;
  padding: 0 var(--padding);
  width: 100%;
  text-align: left;
  background: none;
  text-decoration-skip: objects;
}
.lil-gui .lil-title:before {
  font-family: "lil-gui";
  content: "▾";
  padding-right: 2px;
  display: inline-block;
}
.lil-gui .lil-title:active {
  background: var(--title-background-color);
  opacity: 0.75;
}
@media (hover: hover) {
  body:not(.lil-dragging) .lil-gui .lil-title:hover {
    background: var(--title-background-color);
    opacity: 0.85;
  }
  .lil-gui .lil-title:focus {
    text-decoration: underline var(--focus-color);
  }
}
.lil-gui.lil-root > .lil-title:focus {
  text-decoration: none !important;
}
.lil-gui.lil-closed > .lil-title:before {
  content: "▸";
}
.lil-gui.lil-closed > .lil-children {
  transform: translateY(-7px);
  opacity: 0;
}
.lil-gui.lil-closed:not(.lil-transition) > .lil-children {
  display: none;
}
.lil-gui.lil-transition > .lil-children {
  transition-duration: 300ms;
  transition-property: height, opacity, transform;
  transition-timing-function: cubic-bezier(0.2, 0.6, 0.35, 1);
  overflow: hidden;
  pointer-events: none;
}
.lil-gui .lil-children:empty:before {
  content: "Empty";
  padding: 0 var(--padding);
  margin: var(--spacing) 0;
  display: block;
  height: var(--widget-height);
  font-style: italic;
  line-height: var(--widget-height);
  opacity: 0.5;
}
.lil-gui.lil-root > .lil-children > .lil-gui > .lil-title {
  border: 0 solid var(--widget-color);
  border-width: 1px 0;
  transition: border-color 300ms;
}
.lil-gui.lil-root > .lil-children > .lil-gui.lil-closed > .lil-title {
  border-bottom-color: transparent;
}
.lil-gui + .lil-controller {
  border-top: 1px solid var(--widget-color);
  margin-top: 0;
  padding-top: var(--spacing);
}
.lil-gui .lil-gui .lil-gui > .lil-title {
  border: none;
}
.lil-gui .lil-gui .lil-gui > .lil-children {
  border: none;
  margin-left: var(--folder-indent);
  border-left: 2px solid var(--widget-color);
}
.lil-gui .lil-gui .lil-controller {
  border: none;
}

.lil-gui label, .lil-gui input, .lil-gui button {
  -webkit-tap-highlight-color: transparent;
}
.lil-gui input {
  border: 0;
  outline: none;
  font-family: var(--font-family);
  font-size: var(--input-font-size);
  border-radius: var(--widget-border-radius);
  height: var(--widget-height);
  background: var(--widget-color);
  color: var(--text-color);
  width: 100%;
}
@media (hover: hover) {
  .lil-gui input:hover {
    background: var(--hover-color);
  }
  .lil-gui input:active {
    background: var(--focus-color);
  }
}
.lil-gui input:disabled {
  opacity: 1;
}
.lil-gui input[type=text],
.lil-gui input[type=number] {
  padding: var(--widget-padding);
  -moz-appearance: textfield;
}
.lil-gui input[type=text]:focus,
.lil-gui input[type=number]:focus {
  background: var(--focus-color);
}
.lil-gui input[type=checkbox] {
  appearance: none;
  width: var(--checkbox-size);
  height: var(--checkbox-size);
  border-radius: var(--widget-border-radius);
  text-align: center;
  cursor: pointer;
}
.lil-gui input[type=checkbox]:checked:before {
  font-family: "lil-gui";
  content: "✓";
  font-size: var(--checkbox-size);
  line-height: var(--checkbox-size);
}
@media (hover: hover) {
  .lil-gui input[type=checkbox]:focus {
    box-shadow: inset 0 0 0 1px var(--focus-color);
  }
}
.lil-gui button {
  outline: none;
  cursor: pointer;
  font-family: var(--font-family);
  font-size: var(--font-size);
  color: var(--text-color);
  width: 100%;
  border: none;
}
.lil-gui .lil-controller button {
  height: var(--widget-height);
  text-transform: none;
  background: var(--widget-color);
  border-radius: var(--widget-border-radius);
}
@media (hover: hover) {
  .lil-gui .lil-controller button:hover {
    background: var(--hover-color);
  }
  .lil-gui .lil-controller button:focus {
    box-shadow: inset 0 0 0 1px var(--focus-color);
  }
}
.lil-gui .lil-controller button:active {
  background: var(--focus-color);
}

@font-face {
  font-family: "lil-gui";
  src: url("data:application/font-woff2;charset=utf-8;base64,d09GMgABAAAAAALkAAsAAAAABtQAAAKVAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHFQGYACDMgqBBIEbATYCJAMUCwwABCAFhAoHgQQbHAbIDiUFEYVARAAAYQTVWNmz9MxhEgodq49wYRUFKE8GWNiUBxI2LBRaVnc51U83Gmhs0Q7JXWMiz5eteLwrKwuxHO8VFxUX9UpZBs6pa5ABRwHA+t3UxUnH20EvVknRerzQgX6xC/GH6ZUvTcAjAv122dF28OTqCXrPuyaDER30YBA1xnkVutDDo4oCi71Ca7rrV9xS8dZHbPHefsuwIyCpmT7j+MnjAH5X3984UZoFFuJ0yiZ4XEJFxjagEBeqs+e1iyK8Xf/nOuwF+vVK0ur765+vf7txotUi0m3N0m/84RGSrBCNrh8Ee5GjODjF4gnWP+dJrH/Lk9k4oT6d+gr6g/wssA2j64JJGP6cmx554vUZnpZfn6ZfX2bMwPPrlANsB86/DiHjhl0OP+c87+gaJo/gY084s3HoYL/ZkWHTRfBXvvoHnnkHvngKun4KBE/ede7tvq3/vQOxDXB1/fdNz6XbPdcr0Vhpojj9dG+owuSKFsslCi1tgEjirjXdwMiov2EioadxmqTHUCIwo8NgQaeIasAi0fTYSPTbSmwbMOFduyh9wvBrESGY0MtgRjtgQR8Q1bRPohn2UoCRZf9wyYANMXFeJTysqAe0I4mrherOekFdKMrYvJjLvOIUM9SuwYB5DVZUwwVjJJOaUnZCmcEkIZZrKqNvRGRMvmFZsmhP4VMKCSXBhSqUBxgMS7h0cZvEd71AWkEhGWaeMFcNnpqyJkyXgYL7PQ1MoSq0wDAkRtJIijkZSmqYTiSImfLiSWXIZwhRh3Rug2X0kk1Dgj+Iu43u5p98ghopcpSo0Uyc8SnjlYX59WUeaMoDqmVD2TOWD9a4pCRAzf2ECgwGcrHjPOWY9bNxq/OL3I/QjwEAAAA=") format("woff2");
}`;function De(e){let t=document.createElement(`style`);t.innerHTML=e;let n=document.querySelector(`head link[rel=stylesheet], head style`);n?document.head.insertBefore(t,n):document.head.appendChild(t)}var Oe=!1,ke=class e{constructor({parent:e,autoPlace:t=e===void 0,container:n,width:r,title:i=`Controls`,closeFolders:a=!1,injectStyles:o=!0,touchStyles:s=!0}={}){this.parent=e,this.root=e?e.root:this,this.children=[],this.controllers=[],this.folders=[],this._closed=!1,this._hidden=!1,this.domElement=document.createElement(`div`),this.domElement.classList.add(`lil-gui`),this.$title=document.createElement(`button`),this.$title.classList.add(`lil-title`),this.$title.setAttribute(`aria-expanded`,!0),this.$title.addEventListener(`click`,()=>this.openAnimated(this._closed)),this.$title.addEventListener(`touchstart`,()=>{},{passive:!0}),this.$children=document.createElement(`div`),this.$children.classList.add(`lil-children`),this.domElement.appendChild(this.$title),this.domElement.appendChild(this.$children),this.title(i),this.parent?(this.parent.children.push(this),this.parent.folders.push(this),this.parent.$children.appendChild(this.domElement)):(this.domElement.classList.add(`lil-root`),s&&this.domElement.classList.add(`lil-allow-touch-styles`),!Oe&&o&&(De(Ee),Oe=!0),n?n.appendChild(this.domElement):t&&(this.domElement.classList.add(`lil-auto-place`,`autoPlace`),document.body.appendChild(this.domElement)),r&&this.domElement.style.setProperty(`--width`,r+`px`),this._closeFolders=a)}add(e,t,n,r,i){if(Object(n)===n)return new we(this,e,t,n);let a=e[t];switch(typeof a){case`number`:return new Ce(this,e,t,n,r,i);case`boolean`:return new ge(this,e,t);case`string`:return new Te(this,e,t);case`function`:return new Se(this,e,t)}console.error(`gui.add failed
	property:`,t,`
	object:`,e,`
	value:`,a)}addColor(e,t,n=1){return new xe(this,e,t,n)}addFolder(t){let n=new e({parent:this,title:t});return this.root._closeFolders&&n.close(),n}load(e,t=!0){return e.controllers&&this.controllers.forEach(t=>{t instanceof Se||t._name in e.controllers&&t.load(e.controllers[t._name])}),t&&e.folders&&this.folders.forEach(t=>{t._title in e.folders&&t.load(e.folders[t._title])}),this}save(e=!0){let t={controllers:{},folders:{}};return this.controllers.forEach(e=>{if(!(e instanceof Se)){if(e._name in t.controllers)throw Error(`Cannot save GUI with duplicate property "${e._name}"`);t.controllers[e._name]=e.save()}}),e&&this.folders.forEach(e=>{if(e._title in t.folders)throw Error(`Cannot save GUI with duplicate folder "${e._title}"`);t.folders[e._title]=e.save()}),t}open(e=!0){return this._setClosed(!e),this.$title.setAttribute(`aria-expanded`,!this._closed),this.domElement.classList.toggle(`lil-closed`,this._closed),this}close(){return this.open(!1)}_setClosed(e){this._closed!==e&&(this._closed=e,this._callOnOpenClose(this))}show(e=!0){return this._hidden=!e,this.domElement.style.display=this._hidden?`none`:``,this}hide(){return this.show(!1)}openAnimated(e=!0){return this._setClosed(!e),this.$title.setAttribute(`aria-expanded`,!this._closed),requestAnimationFrame(()=>{let t=this.$children.clientHeight;this.$children.style.height=t+`px`,this.domElement.classList.add(`lil-transition`);let n=e=>{e.target===this.$children&&(this.$children.style.height=``,this.domElement.classList.remove(`lil-transition`),this.$children.removeEventListener(`transitionend`,n))};this.$children.addEventListener(`transitionend`,n);let r=e?this.$children.scrollHeight:0;this.domElement.classList.toggle(`lil-closed`,!e),requestAnimationFrame(()=>{this.$children.style.height=r+`px`})}),this}title(e){return this._title=e,this.$title.textContent=e,this}reset(e=!0){return(e?this.controllersRecursive():this.controllers).forEach(e=>e.reset()),this}onChange(e){return this._onChange=e,this}_callOnChange(e){this.parent&&this.parent._callOnChange(e),this._onChange!==void 0&&this._onChange.call(this,{object:e.object,property:e.property,value:e.getValue(),controller:e})}onFinishChange(e){return this._onFinishChange=e,this}_callOnFinishChange(e){this.parent&&this.parent._callOnFinishChange(e),this._onFinishChange!==void 0&&this._onFinishChange.call(this,{object:e.object,property:e.property,value:e.getValue(),controller:e})}onOpenClose(e){return this._onOpenClose=e,this}_callOnOpenClose(e){this.parent&&this.parent._callOnOpenClose(e),this._onOpenClose!==void 0&&this._onOpenClose.call(this,e)}destroy(){this.parent&&(this.parent.children.splice(this.parent.children.indexOf(this),1),this.parent.folders.splice(this.parent.folders.indexOf(this),1)),this.domElement.parentElement&&this.domElement.parentElement.removeChild(this.domElement),Array.from(this.children).forEach(e=>e.destroy())}controllersRecursive(){let e=Array.from(this.controllers);return this.folders.forEach(t=>{e=e.concat(t.controllersRecursive())}),e}foldersRecursive(){let e=Array.from(this.folders);return this.folders.forEach(t=>{e=e.concat(t.foldersRecursive())}),e}};function Ae(e,t,n,r,i,a){let o=I(`div`,`desk-curve`),s=I(`div`,`desk-row`,e),c=I(`output`);s.append(c);let l=I(`canvas`);l.width=640,l.height=148;let u=l.getContext(`2d`);o.append(s,l);let{width:d,height:f}=l,p=d-38,m=f-48,h=-1;function g(){let e=i(),r=u;r.clearRect(0,0,d,f),r.fillStyle=`#75908e`,r.font=`18px monospace`,r.textAlign=`center`;for(let e=0;e<=4;e++)r.fillRect(19,12+m*e/4,p,1),r.fillRect(19+p*e/4,12,1,m),r.fillText(String(e*6).padStart(2,`0`),19+p*e/4,f-8);r.fillStyle=r.strokeStyle=`#acffe8`,r.lineWidth=3,r.beginPath();for(let i=0;i<=e.length;i++){let a=19+i*p/e.length,o=12+m*(n-e[i%e.length])/(n-t);r.lineTo(a,o),r.fillRect(a-5,o-5,10,10)}r.stroke(),c.textContent=h<0?`拖动节点`:Math.floor(24*h/e.length)+`h · `+e[h].toFixed(2)}function _(e){if(!l.hasPointerCapture(e.pointerId))return;let o=i().slice(),s=l.getBoundingClientRect();if(h<0){let t=((e.clientX-s.left)/s.width*d-19)/p;h=Math.round(Math.max(0,Math.min(1,t))*o.length)%o.length}let c=n-((e.clientY-s.top)/s.height*f-12)/m*(n-t);o[h]=Number(Math.max(t,Math.min(n,r*Math.round(c/r))).toFixed(5)),a(o),g()}return l.onpointerdown=e=>{e.isPrimary&&e.button===0&&(l.setPointerCapture(e.pointerId),_(e))},l.onpointermove=_,l.onlostpointercapture=()=>{h=-1},g(),{node:o,draw:g}}var Y=2*Math.PI,X=220,je=108,Me=440,Ne=214;function Z(e,t,n){let r=(t/12*1.55-.28+n*.04)*Math.PI;return[X+e*(94+t*9.7),134-n*23-13*Math.cos(r)]}function Q(e,t){return[X+t*Math.sin(e),je-t*Math.cos(e)]}function Pe(e){let t=new Path2D,{wing:n,petal:r,slot:i,side:a,row:o,inner:s,half:c,id:l}=e;if(n){let[e,n]=Z(a,i,o),[r,s]=Z(a,i+1,o);t.moveTo(e,n),t.lineTo(r,s),t.lineTo(r,s+14),t.lineTo(e,n+14)}else if(r){let e=i*Y/16,n=c?1:-1,r=s?42:i%2?60:42,a=s?59:i%2?88:91;t.moveTo(...Q(e,r)),t.lineTo(...Q(e+n*.15,r+1)),t.lineTo(...Q(e+n*.166,(r+a)*.5)),t.lineTo(...Q(e+n*.124,a-5)),t.lineTo(...Q(e,a))}else{let e=i*Y/24,n=e+Y/24,r=l>=24?30:1,a=l>=24?39:29;t.moveTo(...Q(e,r)),t.arc(X,je,a,e-Y/4,n-Y/4),t.arc(X,je,r,n-Y/4,e-Y/4,!0)}return t.closePath(),t}var Fe=t.map(e=>(e.wing?(e.side<0?`左翼`:`右翼`)+` `+(e.row+1)+` 排`:e.petal?e.inner?`内花瓣`:`外花瓣`:e.id>=24?`轮廓`:`圆屏`)+` · `+String(e.id+1).padStart(3,`0`)),$=[`#263031`,`#81cfbc`,`#67b9ff`,`#ba9afd`,`#63f6dc`,`#ffb971`,`#233033`,`#ff7c87`,`#bbd952`,`#f197db`],Ie={w:Me,h:Ne};function Le(n,r,i,a,o){function s(e,t,r,i,a){n.fillStyle=r>.01?a:`#284042`,n.globalAlpha=r>.01?Math.min(1,.58+r):.71,n.beginPath(),n.arc(e,t,i,0,Y),n.fill()}n.clearRect(0,0,Me,Ne);let c=i.pixels,l=0,u=0,d=0,f=0;for(let e of t){let t=e.id,s=t*4,d=s+664,p=c[d]>0,m=c[d+3]>0,h=i.texture[s+1328+2]/255;h>.04&&f++;let g=c[d+3]?0:Math.max(c[s],c[s+1]),_=c[s+2],v=Number(a[t]);p&&u++,(g||p)&&l++,n.globalAlpha=p?1:g?Math.min(1,.38+g/178):.42,n.fillStyle=p&&m?`white`:g?$[_]:$[0],n.fill(r[t]);let y=i.texture[s+1328+1]/255;g&&y>0&&(n.fillStyle=$[i.texture[s+1328]],n.globalAlpha*=y,n.fill(r[t])),(p&&!m||h>.04)&&(n.fillStyle=p?`#ffffff`:`#ffd695`,n.globalAlpha=p?.56*c[d]/255:Math.min(.85,.24+h),n.fill(r[t])),n.globalAlpha=1,n.strokeStyle=o===t||p?`white`:v===6?`#fa6d69`:v?$[v]:`#0c161a`,n.lineWidth=o===t?1.75:p?1.32:v?1:.81,n.stroke(r[t])}for(let t=0;t<e.length;t++){let n=e[t],r=i.beams[t],[a,o]=n.crown?Q((t-11.5)*Y/61,99):Z(n.side,n.pair-11.5,2);s(a,n.crown?o:o-7,r,2.45,`#f6eab6`),r>.01&&d++}for(let e=0;e<i.spots.length;e++){let t=i.spots[e],[n,r]=e<24?Q(e*Y/24,40.5):Z(e<60?-1:1,(e-24)%12+.5,Math.floor((e-24)%36/12));s(n,r+(e<24?0:18),t,1.58,`#77efff`),t>.01&&d++}for(let e=0;e<i.lasers.length;e++)s(25+e*7.8,193,i.lasers[e],2,`#89ff85`);for(let e=0;e<i.blinders.length;e++)s(305+e*2.86,193,i.blinders[e],1.19,`#fff`);return n.globalAlpha=1,{lit:l,flash:u,heads:d,flow:f}}var{w:Re,h:ze}=Ie;function Be(e,n){let r=O.routing,i=e.host.sequence,a=I(`details`,`desk-address`);a.dataset.key=`routing`,a.open=!0;let o=I(`summary`,``,r.label),s=I(`span`);o.append(s);let c=I(`canvas`);c.width=Re*2,c.height=ze*2,c.tabIndex=0,c.setAttribute(`aria-label`,`分片画布，方向键选屏，回车应用画笔`);let l=c.getContext(`2d`);l.scale(2,2);let u=t.map(Pe),d=I(`div`,`desk-stage-read`);d.title=`摇头灯计数包含调光输出超过 1% 的灯头`;let f=I(`div`,`desk-stage-caption`,`拖画屏块 · 白边击拍 · 金色余辉 · 圆点灯位`),p=-1,m=``,h=``,g=``,_=``,v=``,y=!1,b=0,x=()=>String(e.base(`routing`)),S=R([[`-1`,`查看灯位`],...r.labels.map((e,t)=>[String(t),t?`画笔 · `+e:`恢复跟随`])],()=>{c.style.cursor=S.value===`-1`?`crosshair`:`cell`});S.setAttribute(`aria-label`,`分片画笔`);function C(t){e.edit(`routing`,t),n(e.look)}function w(){m=x(),h=e.look,v=``}function T(){if(p<0||S.value===`-1`||e.look!==h)return;let t=x();t[p]!==S.value&&(v||(g=m,_=h),v=t.slice(0,p)+S.value+t.slice(p+1),C(v))}let E=0,D=0;function k(e,t=!1){let n=c.getBoundingClientRect(),r=(e.clientX-n.left)*c.width/n.width,i=(e.clientY-n.top)*c.height/n.height,a=r-E,o=i-D,s=t?Math.max(1,Math.min(256,Math.ceil(Math.hypot(a,o)/4))):1;for(let e=1;e<=s;e++){let n=E+a*e/s,r=D+o*e/s;p=u.findIndex(e=>l.isPointInPath(e,n,r)),t&&T()}E=r,D=i}c.onpointerdown=e=>{e.isPrimary&&e.button===0&&(c.setPointerCapture(e.pointerId),k(e),w(),T())},c.onpointermove=e=>{if(!e.isPrimary)return;let t=c.hasPointerCapture(e.pointerId)&&S.value!==`-1`;if(t)for(let t of e.getCoalescedEvents?.()??[])k(t,!0);k(e,t)},c.onpointerup=e=>{e.isPrimary&&c.hasPointerCapture(e.pointerId)&&k(e,!0)},c.onpointerleave=()=>{p=-1},c.onkeydown=e=>{if(e.key.startsWith(`Arrow`)){let t=e.key===`ArrowLeft`||e.key===`ArrowUp`?-1:1;p=p===-1?0:(p+166+t)%166}else if(e.key===`Enter`||e.code===`Space`)w(),T();else return;e.preventDefault()};let A=L(`撤销`,()=>{g&&e.look===_&&(C(g),g=``)},`撤销上一笔`),j=L(`清空`,()=>{g=x(),_=e.look,C(r.default)},`让全部分片跟随编排`),M=L(`放大`,()=>{let e=a.classList.toggle(`wide`);M.textContent=e?`缩小`:`放大`,a.scrollIntoView({block:`nearest`})},`切换画布大小`);a.append(o,c,d,z(S,A,j,M),f);function N(){if(!y||(b=requestAnimationFrame(N),!i))return;let t=x(),n=i.pixels,{lit:a,flash:o,heads:c,flow:f}=Le(l,u,i,t,p),m=p<0?`亮屏 `+a+`　击拍 `+o+`　余辉 `+f+`　摇头灯 `+c:Fe[p]+`　`+(n[p*4+2]?r.labels[n[p*4+2]]:`已关`)+`　`+(t[p]===`0`?`随编排`:`已指定 `+r.labels[Number(t[p])]);m!==d.textContent&&(d.textContent=m);let h=O.screenRoute.labels[i.layout]+`　`+O.beamRoute.labels[i.move];s.textContent!==h&&(s.textContent=h),A.disabled=!g||e.look!==_,j.disabled=t===r.default}let P=new IntersectionObserver(([e])=>{y=e.isIntersecting,cancelAnimationFrame(b),y&&N()});return P.observe(c),{node:a,destroy(){y=!1,cancelAnimationFrame(b),P.disconnect()}}}var Ve=[[`follow`,`跟随`],[`manual`,`手动`],[`offset`,`偏移`]];function He(e,t,n){let r=new ke({container:t,title:`参数`,closeFolders:!0});r.$title.hidden=!0;let i=[],a=[],s=()=>{for(let e of i)e()},l=t=>e.notice(t.message);function u(t,r){let a=O[r],o=()=>e.changes[r]?.value??e.base(r),c={value:o()},u=()=>e.changes[r]?.mode??`follow`,d=u(),f,p=R(Ve,t=>{e.setMode(r,t),s()});p.className=`desk-mode`,p.title=`跟随演出参数 / 手动覆盖 / 相对偏移`,p.setAttribute(`aria-label`,a.label+`控制模式`);function m(){let i=f?.domElement.nextSibling??null;f?.destroy(),c.value=o();let d=u()===`offset`,m=a.kind===`color`&&d?`Δ°`:a.unit;if(d){let{min:e,max:n,step:i}=le(r);f=t.add(c,`value`,e,n,i)}else f=a.kind===`color`?t.addColor(c,`value`):`labels`in a?t.add(c,`value`,Object.fromEntries(a.labels.map((e,t)=>[e,t]))):`choices`in a?t.add(c,`value`,[...a.choices]):a.kind===`boolean`?t.add(c,`value`):t.add(c,`value`,a.min,a.max,a.step);let h=[a.label,m,a.effect===`rebuild`?`[重建]`:``].filter(Boolean).join(` `);f.name(h),f.domElement.dataset.key=r,f.$name.title=a.label+` · `+(a.effect===`rebuild`?`停止操作后重建`:`实时生效`),i&&t.$children.insertBefore(f.domElement,i),a.dynamic&&(p.value=u(),p.classList.toggle(`active`,u()!==`follow`),f.domElement.append(p)),r===`limiter`&&f.disable(),a.derived&&u()===`follow`&&(f.$widget.inert=!0,f.$widget.title=`由日照曲线计算，可切换为手动或偏移`),f.onChange(t=>{try{e.edit(r,t),n(e.id(r)),r===`quality`&&s()}catch(e){l(e),c.value=o(),f.updateDisplay()}})}m(),i.push(()=>{if(d!==u()&&(d=u(),m()),f.$widget.contains(document.activeElement))return;let e=o();c.value!==e&&(c.value=e,f.updateDisplay())})}function d(){let t=!1,r=R(Object.entries(c).map(([e,t])=>[e,e+` · `+t]),()=>{t=!0,l()});r.setAttribute(`aria-label`,`借用配色来源`),r.value=e.look;let a=I(`span`,`desk-swatches`),o=N.map(e=>{let t=I(`i`);return a.append(t),{chip:t,k:e}});function l(){!t&&document.activeElement!==r&&(r.value=e.look);let n=e.host.config.looks[r.value];for(let{chip:e,k:t}of o){let r=String(n[t]);e.dataset.hex!==r&&(e.dataset.hex=r,e.style.backgroundColor=r,e.title=O[t].label+` `+r)}}l(),i.push(l);let u=z(r,a,L(`试色`,()=>{e.palette(r.value),n(e.look),s(),e.notice(`试用 `+r.value+` 配色，图案和亮度保持原样`)},`将色样设为手动覆盖，保留当前图案和屏闪颜色`),L(`颜色跟随`,()=>{e.palette(null),s(),e.notice(`颜色已跟随当前 Look`)},`仅解除配色覆盖，保留其他调校`));return u.classList.add(`desk-palette`),u}function f(t){let o=r.addFolder(t),c=k.filter(e=>O[e].group===t);N.length&&c.includes(N[0])&&o.$children.append(d());for(let t of c)if(O[t].kind===`patch`){let t=Be(e,n);o.$children.append(t.node),a.push(t.destroy)}else if(t===`curve`){let r=O[t],a=Ae(r.label,r.min,r.max,r.step,()=>e.host.config.curve,i=>{e.apply({schemaVersion:2,domain:r.domain,values:{curve:i}}),n(e.id(t))});o.$children.append(a.node);let s=e.host.config.curve;i.push(()=>{s!==e.host.config.curve&&(s=e.host.config.curve,a.draw())})}else u(o,t);o.$children.append(z(L(`恢复当前模块`,()=>{e.resetGroup(c),e.notice(t+` 已恢复`),s()})))}for(let e of o)f(e);return{refresh:s,destroy:()=>{for(let e of a)e();r.destroy()}}}function Ue(e,t){let n=I(`a`);n.href=URL.createObjectURL(new Blob([t],{type:`application/json`})),n.download=e+`.json`,n.click(),window.setTimeout(()=>URL.revokeObjectURL(n.href),15e3)}function We(e,t){let n=I(`section`,`desk-presets`),r=R(H.map(e=>[e.id,e.label]),()=>{});r.setAttribute(`aria-label`,`预设域`);let i=e=>{r.value=e},a=I(`input`);a.type=`file`,a.accept=`.json,application/json`,a.hidden=!0,a.onchange=async()=>{let n=a.files?.[0];if(n){a.value=``;try{let r=G(JSON.parse(await n.text()));e.apply(r),i(r.domain),t(),e.notice(`已导入 `+U(r.domain).label)}catch(t){e.notice(`导入失败 · `+t.message)}}};function o(){Ue(r.value,ce(K(e.config,r.value)))}let s=L(`下载 JSON`,async()=>{let t=r.value;Ue(t,ce(K(e.config,t)))}),c=L(`复制 JSON`,async()=>{try{await navigator.clipboard.writeText(ce(K(e.config,r.value))),e.notice(`已复制 `+U(r.value).label)}catch{o()}}),l=z(L(`导入`,()=>a.click()),c);return l.append(s),n.append(z(`预设域`,r,L(`重置本域`,()=>{e.reset(r.value),e.notice(`已恢复 `+U(r.value).label),t()})),l,z(L(`合并覆盖到本域`,()=>{e.bake(r.value),t()},`仅将临时覆盖并入选中域的基础值`),L(`恢复全部`,()=>{confirm(`恢复所有已固化的默认配置并清除调试草稿？`)&&(e.resetAll(),e.notice(`已恢复全部默认值`),t())})),a),{node:n,choose:i}}var Ge=k.filter(j).filter(e=>O[e].effect===`hot`&&O[e].group!==o[5]&&e!==`reduceFlash`&&e!==`reduceMotion`);function Ke(e){let{config:t,state:n}=e.host;return structuredClone({values:Object.fromEntries(Ge.map(e=>[e,n[e]])),looks:t.looks,curve:t.curve,changes:e.changes,forced:e.forced})}function qe(e,t,n,r){let{host:i}=e,a=Ke(e),o,s=!1,c=!1,l=!1,u=I(`div`,`desk-screen`);u.hidden=!0,t.append(u);let d=I(`input`);d.type=`range`,d.min=`0`,d.max=`100`,d.value=`50`,d.setAttribute(`aria-label`,`左右拖动卷帘`);let f=I(`div`,`desk-divider`),p=L(`×`,()=>T(),`退出卷帘并恢复时间`);p.className=`desk-exit`,p.setAttribute(`aria-label`,`退出卷帘并恢复时间`);let m=I(`div`,`desk-before`);u.append(m,f,d,p);function h(){let e=d.value;m.style.clipPath=`inset(0 `+(100-Number(e))+`% 0 0)`,f.style.left=e+`%`}d.oninput=h,f.onpointerdown=e=>{e.isPrimary&&f.setPointerCapture(e.pointerId)},f.onpointermove=e=>{f.hasPointerCapture(e.pointerId)&&(d.value=String(100*e.clientX/innerWidth),h())},h();function g(t){let{values:n,looks:r,curve:a,changes:o,forced:s}=structuredClone(t);Object.assign(i.state,n),Object.assign(i.config.looks,r),i.config.curve=a,e.changes=o,e.force(s)}function _(){o||(e.flush(),o=Ke(e),g(a),b.classList.add(`active`),t.classList.add(`desk-in-a`))}function v(){o&&(g(o),o=void 0,b.classList.remove(`active`),t.classList.remove(`desk-in-a`))}let y=L(`记录 A`,()=>{a=Ke(e),e.notice(`已记录当前画面参数为 A`)},`记录当前视觉参数，画质与音频保持不变`),b=L(`按住看 A`,()=>{},`松开回到 B，播放与粒子时间连续`);b.onpointerdown=e=>{e.button!==0||!e.isPrimary||l||s||(b.setPointerCapture(e.pointerId),_())},b.onlostpointercapture=v,b.onkeydown=e=>{(e.code===`Space`||e.code===`Enter`)&&(e.preventDefault(),_())},b.onkeyup=b.onblur=v,b.oncontextmenu=e=>e.preventDefault(),window.addEventListener(`blur`,()=>{l||v()},{signal:n});let x=I(`input`);x.type=`checkbox`,x.checked=!0;let S=I(`label`);S.append(x,`锁曝光`),x.onchange=()=>{s&&E()};let C=L(`卷帘`,()=>{l||(s?T():(c=i.read().frozen,i.freeze(!0),i.lockCamera(!0),s=!0,E()))},`静帧卷帘，冻结演出并锁定相机`);function w(){x.disabled=l,y.disabled=b.disabled=l||s,C.disabled=l,C.classList.toggle(`active`,s),C.textContent=s?`退出卷帘`:`卷帘`,t.classList.toggle(`desk-split`,s)}function T(){v(),s&&(u.hidden=!0,u.contains(document.activeElement)&&document.activeElement.blur(),m.replaceChildren(),i.lockCamera(!1),i.freeze(c),s=!1,e.exposureLock=null,w())}async function E(){let t=u.hidden;l=!0,w(),e.exposureLock=x.checked?i.read().exposure:null;try{_();let e=await i.capture();s&&(m.replaceChildren(e),u.hidden=!1)}catch{T(),e.notice(`无法截取当前画面，已退出卷帘`)}finally{v(),l=!1,w(),t&&s&&innerWidth<860&&r()}}return n.addEventListener(`abort`,T),{controls:z(y,b,C,S),exit:T,restore:v,get split(){return s}}}var Je=[[`single`,`单发`],[`salvo`,`齐射`],[`drop`,`Drop`],[`flame`,`火焰`],[`co2`,`CO₂`]];function Ye(e){let t=new AbortController,{signal:n}=t,r=I(`div`,`mixdesk`),i=I(`aside`,`desk-sheet`);i.setAttribute(`aria-label`,`演出调校`),i.hidden=!0;let a=L(``,()=>{},`演出调校 · 拖动调整位置`);a.className=`desk-handle`,a.setAttribute(`aria-label`,`演出调校`),a.setAttribute(`aria-expanded`,`false`),a.innerHTML=`<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 2v16M10 2v16M16 2v16"/><path d="M4 5v4M10 11v4M16 7v4" stroke-width="4"/></svg>`,r.append(a,i),document.body.append(r);let o=0,s=I(`output`,`desk-status`);s.setAttribute(`aria-live`,`polite`);let l=new he(e,e=>{s.textContent=e,clearTimeout(o),o=window.setTimeout(()=>{s.textContent=``},3400)}),u=qe(l,r,n,()=>{i.hidden||M()});l.restore();let d=I(`div`,`desk-header`),f=I(`strong`,``,`现场调校`),p=I(`code`),m=L(`×`,()=>M(),`收起调校面板`);d.append(f,p,m);let h=I(`div`,`desk-meters`),g=[`FPS`,`帧时`,`粒子`,`音画差`,`小节`,`段落`].map(e=>{let t=I(`div`),n=I(`b`);return t.append(I(`span`,``,e),n),h.append(t),n});function _(){if(i.hidden)return;let t=e.read(),n=[Math.round(t.fps),t.ms.toFixed(1)+`ms`,t.particles.toLocaleString(),t.drift.toFixed(1)+`ms`,t.bar,t.section];g.forEach((e,t)=>e.textContent=String(n[t]));let a=Object.keys(l.changes).length;p.textContent=t.look+(l.dirty.size?` · 草稿`:``)+(a?` · 覆盖 `+a:``),b.textContent=t.frozen?`解冻`:`冻结演出`,E.hidden=!t.frozen||u.split||!e.nudge,w.textContent=(t.time??0).toFixed(3)+`s`,b.classList.toggle(`active`,t.frozen),b.disabled=u.split,r.classList.contains(`desk-in-a`)||A()}let v=R([[``,`跟随当前 Look`],...Object.entries(c).map(([e,t])=>[e,e+` · `+t])],e=>{l.force(e||null),D.choose(l.look),A()});v.setAttribute(`aria-label`,`指定 Look`);let y=L(`交回引擎`,()=>{l.release(),A(),l.notice(`全部临时覆盖已解除`)}),b=L(`冻结演出`,()=>{e.freeze(!e.read().frozen),_()}),x=L(`锁定时刻`,()=>{l.setMode(`hour`,l.changes.hour?.mode===`manual`?`follow`:`manual`),A()}),S=Je.map(([t,n])=>L(n,()=>e.trigger(t),t===`single`||t===`salvo`?n+`烟花`:`模拟 `+n)),C=L(`试屏闪`,()=>e.trigger(`shutter`),`测试一次当前屏闪，冻结时再次点击解除`),w=I(`code`),T=(t,n,r)=>L(t,()=>{e.nudge?.(n,r),_()},r===`beat`?`移动一个十六分音符`:`移动 20 毫秒`),E=z(T(`−¼拍`,-.25,`beat`),T(`−20ms`,-.02,`seconds`),w,T(`+20ms`,.02,`seconds`),T(`+¼拍`,.25,`beat`));E.classList.add(`desk-nudge`);let D=We(l,A),O=I(`div`,`desk-controls`),k=He(l,O,D.choose);function A(){v.value=l.forced??``;let e=l.changes.hour?.mode===`manual`;x.textContent=e?`时刻已锁`:`锁定时刻`,x.classList.toggle(`active`,e),k.refresh()}let j=I(`div`,`desk-body`);j.append(z(v,y),z(...S),z(x,b,C),E,u.controls,O,D.node,ie(r,M,()=>{i.hidden||M()},n)),i.append(d,h,s,j),ne(a,M,n);function M(){i.hidden=!i.hidden,a.hidden=!i.hidden,a.setAttribute(`aria-expanded`,String(!i.hidden)),i.hidden?(u.restore(),r.contains(document.activeElement)&&document.activeElement.blur()):(document.pointerLockElement&&document.exitPointerLock(),m.focus({preventScroll:!0}),_()),requestAnimationFrame(P)}let N=!1;function P(){let t=r.matches(`:hover`)||r.contains(document.activeElement);t!==N&&e.blockInput(N=t)}r.addEventListener(`pointerenter`,P),r.addEventListener(`pointerleave`,P),r.addEventListener(`focusin`,P),r.addEventListener(`focusout`,()=>queueMicrotask(P));for(let e of[`keydown`,`keyup`,`wheel`,`pointerdown`,`dblclick`])r.addEventListener(e,e=>e.stopPropagation());window.addEventListener(`pagehide`,()=>{u.restore(),l.flush()},{signal:n});let ee=window.setInterval(_,220);function te(){t.abort(),l.cleanup(),clearInterval(ee),clearTimeout(o),e.blockInput(!1),k.destroy(),r.remove()}return te}function Xe(e,t){let n=e.submit.bind(e),o=e.controls.update,s=e.advance,{audio:c}=t,l=!1,u=!1,d=!1,f=!1,p=!1,m=null,h=0,g=1,_=0,v=t.track,y=new Map,b=t=>e.frame.time-(y.get(t)??-100),x={loadOnline:t.loadOnline,toggle:t.toggle,seek:t.seek,next:t.next,choose:t.choose,launch:t.launch,enter:t.enter,rearrange:t.rearrange},S=async()=>{a(`请先退出卷帘或解冻演出`)};function C(){l?p=!0:(p=!1,t.rearrange())}function w(){e.canvas.inert=d||f,e.canvas.inert&&e.controls.clear()}Ye({config:r,state:t.state,canvas:e.canvas,sequence:e.stage.show,read:()=>({fps:e.ms?1e3/e.ms:0,ms:e.ms,particles:e.scene.children.reduce((e,t)=>e+(t.isSprite?t.count:0),0),time:t.time,drift:h,bar:e.frame.bar,section:e.frame.section,look:e.frame.look,frozen:l,exposure:g}),nudge(n,r){if(!l||f||!i.entered)return;let a=r===`beat`?n*60/t.track.bpm:n;x.seek.call(t,t.time+a),e.clock=t.time},override(r){e.submit=i=>{let a=e.frame;(_>a.time||t.track!==v)&&y.clear(),_=a.time,v=t.track;let o=b(`drop`),s=Math.min(o,b(`salvo`)),l=b(`single`),u=o<480/v.bpm;u&&(a.section=`drop`,a.energy=1,a.blackout=a.gather=0,a.build=0,a.drop=o,a.sectionBeat=o/a.spb,a.progress=a.sectionBeat/8,a.remaining=8-a.sectionBeat,a.kick=Math.max(a.kick,Math.exp(-6*(a.sectionBeat%1))),a.kickAge=o%a.spb,a.nextKick=a.spb-a.kickAge,a.hitIndex=Math.floor(a.sectionBeat)),(m||u)&&(a.look=m??`L12`,i.exposure=t.state.exposure,e.director.light(i,e.levels)),Math.min(s,l)<8&&(a.burst=Math.min(s,l),a.single=l<s),a.paper=Math.min(a.paper,s),a.fire=Math.min(a.fire,b(`flame`),o),a.steam=Math.min(a.steam,b(`co2`),o),r(i);let d=b(`shutter`);d>=0&&d<a.spb*.5+.23&&(i.strobeMode||=2,a.kickAge=a.snareAge=a.noteAge=d,a.nextKick=a.nextSnare=100),n(i),g=i.exposure,h=c.playing?Math.abs(c.time()-t.time)*1e3:0}},trigger:t=>{t===`shutter`?l&&b(t)===0?y.delete(t):y.set(t,e.frame.time):(y.set(t,e.frame.time-(l?.54:0)),t===`single`&&y.delete(`salvo`),(t===`salvo`||t===`drop`)&&y.delete(`single`))},clearCues:()=>y.clear(),look:e=>{m=e},freeze(n){n!==l&&(l=n,n?(t.cancelOnline(),u=c.playing,u&&c.pause(),e.advance=()=>{},Object.assign(t,Object.fromEntries(Object.keys(x).map(e=>[e,S])))):(Object.assign(t,x),e.advance=s,p&&C(),u&&c.play(t.track,t.time)))},lockCamera(t){f=t,e.controls.update=t?()=>{}:o,w()},blockInput(e){d=e,w()},rebuild:()=>e.rebuild(),reanalyze:C,capture:()=>e.capture()})}export{Xe as connect};