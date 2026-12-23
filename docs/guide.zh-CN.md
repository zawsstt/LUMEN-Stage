# LUMEN · 运行与验证指南

一座在浏览器里实时演出的电子音乐节舞台。站在调音塔听《潮汐引力》，或把自己的歌拖进来，给每一段编排灯光。

![调音塔实机画面，蓝绿色光束从中央花冠向上展开](visuals/foh-l06.jpg)

[联屏与校准](#联屏与校准) · [本机免登录点播](#本机免登录点播) · [实时调试台](#实时调试台) · [灯光编排手册](lighting.md) · [舞台图纸](engineering.md) · [Blender 工程](../art/README.md) · [MIT + No Claude 许可](license.zh-CN.md)

> **演出含强光与快速闪烁。** 入场前可开启「减少闪烁」。进入现场后，还可以在设置中开启「减少动态」。

## 从第一声底鼓开始

准备 Node.js 24 或更高版本、npm 和支持 WebGPU 或 WebGL 2 的浏览器。已下载源码时，从项目根目录执行最后两行即可。

```sh
git clone https://github.com/zawsstt/LUMEN-Stage.git
cd LUMEN-Stage
npm ci
npm run dev
```

打开[《潮汐引力》00:27 · 调音塔](http://127.0.0.1:5173/#track=tide&t=27&seat=3)，点「进入现场」。按 **H** 隐藏界面，看光梭驶向右翼。最后一拍，灯光从两翼收向圆心。00:30 第一段 Drop 到来，冰蓝色螺旋穿过花瓣，铺到最外侧的翼屏。再过八拍，游龙入画。

开发服务默认使用 5173 端口。若端口已占用，用终端显示的地址加上 `#track=tide&t=27&seat=3` 即可。

| 想做什么 | 操作 |
| --- | --- |
| 换个位置看演出 | 按 **1–7** 直达前排、中场、调音塔、VIP 高台、DJ 台、后台和航拍，按 **C** 查看机位 |
| 走进人群 | 用 **W A S D** 移动，按住 **Shift** 加速。拖动环顾或点击地面前往，空格跳跃，长按举手 |
| 点歌和排队 | 按 **Tab** 打开现场曲库，浏览 4 位虚构艺人的 8 首程序合成曲目 |
| 编排自己的歌 | 打开「自定义」，选择或拖入最长 15 分钟的音频，比较 12 种编排变体，固定喜欢的段落 |
| 留下一个瞬间 | 在拍照模式保存带曲名、灯光预设和时间的照片。内置曲目还可以复制当前机位的播放链接 |

手机上可用左侧摇杆移动，在空白处滑动环顾。连接手柄后可用双摇杆和 A 键。

## 联屏与校准

[![立体光梭从左翼穿过圆心，沿途灯架依次亮起](visuals/lance.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3)

点击上图，从 3 号调音塔看光梭贯穿。打开 **设置 → 联屏画面**，可以让音乐自动换景，也可以固定一套动画。想回到原来的灯光与屏幕图案，选「经典图案」。

| 观察重点 | 从这里进入《潮汐引力》 |
| --- | --- |
| 观察不同远近的水花和碎片 | [潮汐月轮](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=7.5&seat=3) · [星轨引力](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=15&seat=3) |
| 跟随梭尖追光，或看龙身从翼屏游向圆心 | [光梭贯穿](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3) · [游龙逐珠](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=33.75&seat=3) |
| 听旋律、军鼓和底鼓，看三组光点抵达圆心 | [弦光共振](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=75&seat=3) |
| 在同一拍手动对比两种构图 | [千峰云海](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=11.25&seat=3&scene=peaks) · [折纸飞鸟](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=11.25&seat=3&scene=cranes) |

**听到鼓声后灯才亮**，将设置中的「灯光」滑块向右调。**灯先亮、鼓声后到**，向左调。系统已自动估算下一帧的时间，手动范围为 ±250 ms，每格 5 ms。点「归零」可清除手动偏移。调整只改变画面时间，歌曲和音效仍按原时间播放。更换耳机或显示器后，可以[重新校准](lighting.md#校准灯光提前量)。

**减少闪烁**关闭屏闪并限制强光，**减少动态**让联屏主体保持在动作中点，同时减弱镜头和环境运动。两项可同时开启，场景和亮度仍会变化。窄屏会自动缩小联屏画布。如果手机持续掉帧，可将「画质档位」调至 Low。

## 从在线曲库点歌

[![本机 musicdl 在现场曲库搜索 electronic，并播放 WAV 音频](visuals/online.jpg)](https://zawsstt.github.io/LUMEN-Stage/#library=online)

图中的波形由 Peter Ironlock 的 [Under The Spell](https://commons.wikimedia.org/wiki/File:Under_The_Spell.wav) 生成，作品采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可。点击图片进入网页版在线曲库。

按 **Tab** 或点击屏幕右侧的曲名，选择 **在线**。也可以在「歌曲」里输入关键词，再点「在线搜索」。在「综合搜索」中输入歌名、艺人或两者的组合，例如 `Coldplay Yellow`。简繁体可以混用。遇到同名艺人时，可点击搜索框下方的相关词，例如从 `Mars` 进一步搜索 `Bruno Mars`。

| 入口 | 可以做什么 |
| --- | --- |
| **可播放** | 点一首歌，或用 **＋** 加入队列。播放前自动下载、校验、解码，分析节拍和段落。准备期间原曲继续播放，点击进度旁的 × 可取消。轮到排队歌曲时才下载。 |
| **曲目索引** | 查找歌名、艺人和专辑。展开条目可以查看来源、搜索同名音源或转到本机音乐。不同艺人可能录制过同名歌曲，请核对版本。 |
| **本机音乐** | 从来源菜单选择「本机音乐」，再点「选择音乐文件」。支持多选，按文件标签或「艺人 - 歌名」文件名检索。重选会替换列表，清空列表不影响已经播放和排队的文件。刷新页面后需重新选取。 |
| **自定义** | 保留原有单曲导入和灯光编排。可以比较编排、手动调整段落并切入现场。 |

同一录音的多个文件会按无损优先、已知位深和采样率排序。勾选「仅无损」可只看 FLAC、WAV。也支持 MP3、M4A、OGG、Opus，实际可播放格式取决于浏览器。在线曲目和批量选入的本机文件上限为 15 分钟、160 MiB。播放在线曲目后，点击播放器里的 **保存原文件** 可保存本次使用的原始字节。程序不将有损音频转成无损文件。

**网页版** 直接查询 Wikimedia Commons、Internet Archive、Audius 和 Dogmazic。MusicBrainz、LRCLIB 和 Apple iTunes Search 只用于识别录音，索引数量不代表可下载数量。点击曲目来源查看原始页面和许可。来源标记、可用性、下载权限和实际录音版本可能发生变化。

**本机服务** 可通过 musicdl 搜索 Wikimedia Commons 和 OpenGameArt，或按[网关指南](../gateway/README.md)连接自己的 Navidrome / OpenSubsonic 服务器。个人曲库需单独选中。网页不会把本机文件或私人曲库搜索词发送给公开音源。参阅[第三方许可](../THIRD_PARTY_NOTICES.md)和[隐私说明](../SECURITY.md)。

### 本机免登录点播

要搜索网易云音乐、QQ 音乐和酷狗音乐，请从 [Releases](https://github.com/zawsstt/LUMEN-Stage/releases/latest) 下载以 `-guest.zip` 结尾的点播包。GitHub Pages 和纯网页包没有三平台入口。

1. 安装 Python 3.10+ 和 Node.js 24+（含 npm），完整解压点播包。macOS 双击 `macOS.command`，Windows 双击 `Windows.cmd`，也可在解压目录运行 `python3 start.py`。首次启动会联网安装依赖，无需安装 musicdl。已有项目源码时可按[源码启动说明](../gateway/README.md#在源码目录启用三平台)操作。
2. 保持终端开启，打开终端显示的[本机曲库](http://127.0.0.1:8787/#library=online)，点「进入现场」。在「在线 → 免登录点播 · 三平台」先选「全部」或单个平台，再输入艺人和歌名，例如 `徐梦圆 第五人格`。停止输入后会自动查询所选平台。
3. 点曲名即可下载原文件、分析节拍与灯光并开播。同一录音优先选无损文件，下载或解码失败时会尝试已有的同版备选。勾选「仅无损」后，就算只有 MP3 可用，也不会自动改播 MP3。结束时在终端按 **Ctrl+C**。

在「曲目索引」展开带时长的条目，若有「查找同版并播放」按钮，点击后会用艺人和歌名同时查询三个平台。匹配时要求规范化后的曲名、艺人一致，时长相差不超过 2 秒。标明翻唱、现场版、混音或试听片段的结果会被过滤。

| 看到的提示 | 接下来可以做什么 |
| --- | --- |
| 未匹配 | 核对艺人和曲名，也可以只搜艺人，浏览其他开放下载的录音。 |
| 无免登录下载 | 找到了候选，但未确认有允许游客下载的完整文件。可切换到「本机音乐」或「自定义」，导入自己有权使用的版本。 |
| 要求验证，已跳过 | 本机服务会暂停向该平台发起新查询 10 分钟。其他平台可继续使用。 |
| 显示其他音质 | 当前筛选隐藏了有损文件。点击即可取消「仅无损」。 |

游客点播只接受 **45 秒至 15 分钟、最大 160 MiB** 的完整录音。可用范围随平台、地区、时间和授权变化。一次发布前实测中，15 首热门歌曲均能找到候选，但都没有可确认的免登录完整下载。另选的 11 首可下载歌曲全部完成下载、解码、分析和起播，其中 8 首为 FLAC、3 首为 MP3，均来自网易云音乐。这两组样本不能用于估算整个平台的可用率。

## 实时调试台

![实时调试台与舞台同屏，左侧可切换预设、选择颜色和调整屏幕效果](visuals/desk.jpg)

打开[在线调试台](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)或本机开发版，入场后按 **Ctrl + Shift + D**，展开「灯光与 Look」。一套 Look 记录配色、屏幕图案、灯光动作和击拍方式。试着在同一拍上比较两种颜色。

1. 指定 **L02 冰蓝螺旋**，点「冻结演出」和「记录 A」。用 **±20 ms** 或 **±¼ 拍** 步进，查看首击与余辉。
2. 选择 **L08 赤焰** 的配色并点「试色」。观察螺旋如何从冰蓝切到橙红，按住「按住看 A」对照原画面。
3. 展开「舞台分片」，给一块翼屏单独分配图案。用「撤销」退回上一笔。指定分片会让整幅联屏暂时退场。
4. 恢复分片跟随和自动屏幕编排后，把「联屏画面」设为手动，选一套主题。点「火焰」或「CO₂」查看叠加效果。「试屏闪」临时切回图案，仍遵守减少闪烁设置。

「交回引擎」解除指定 Look、临时覆盖和调试事件。冻结状态、已编辑的 Look 草稿和分片分配需单独恢复。详细规则见[自动选景与手动覆盖](lighting.md#自动选景与手动覆盖)。

| [L02 · 冰蓝拼屏](looks/L02-mosaic.json) | [L08 · 赤焰合屏](looks/L08-wall.json) |
| --- | --- |
| ![冰蓝色拼屏与白色光束](looks/L02-mosaic.jpg) | ![赤焰合屏与前场火焰](looks/L08-wall.jpg) |

上表的标题链接到可导入的 JSON。阅读[编排手册](lighting.md)可找到另外两套预设、四种屏闪纹理及分区绘制的步骤。

## 舞台图纸

最下层两翼横跨 120 米，中央圆屏直径 14 米。下图由舞台网格直接投影生成，调试台的编号比图中的代码地址大 1。

![舞台正立面，标出圆屏、轮廓、内外层花瓣和两侧翼屏的 166 路 LED 地址](visuals/channels.svg)

144 台摇头灯中有 48 台主光束灯和 96 台 Spot。再加上 64 台染色灯、40 台致盲灯和 16 个激光位，整座舞台共有 264 个灯位。

![舞台灯位俯视图，观众席在下方，按类别标出全部灯具](visuals/fixtures.svg)

[按地址找到左翼第 095 块屏](engineering.md) · [在 Blender 里查看装配和 7.5 秒排练](../art/README.md)

## 从乐谱到屏幕

内置曲目的合成器和灯光共用一份音符事件表。导入音乐后，分析线程从混音估计鼓点、旋律起音和段落。连续动作跟随节拍的缓慢变化，单次击拍保留切分音的时间。编排器根据乐句选择画面，瞬时音量只影响表现强弱。将进度条拖回同一拍，可反复查看相同的编排动作。

联屏画面将 Image 生成的本地 WebP 纹理与实时运动层结合。龙身和纸鸟的三维关节、旋转的立体光梭逐帧投影到同一张画布，再映射到舞台 LED。详见[画面合成、屏幕寻址与音乐时钟](lighting.md#地址与实现)。

| 目录 | 从哪里读起 |
| --- | --- |
| [src/audio](../src/audio/) | [合成曲谱](../src/audio/catalog.ts)、[音频特征](../src/audio/features.ts)和[编排变体](../src/audio/lights.ts) |
| [src/engine](../src/engine/) | [演出时间线](../src/engine/director.ts)、[画面时钟](../src/engine/sync.ts)、[机位](../src/engine/positions.ts)与 Three.js 渲染 |
| [src/stage](../src/stage/) | [自动选景](../src/stage/program.ts)、[联屏画面](../src/stage/art/)、[屏幕寻址](../src/stage/channels.ts)、[逐帧编排](../src/stage/sequence.ts)和[材质](../src/stage/optics.ts) |
| [src/debug](../src/debug/) | [分片画布](../src/debug/plot.ts)、调光、A/B 对照与预设编辑 |
| [src/App.svelte](../src/App.svelte) | Svelte 5 现场界面，连接曲库、相机和[会话状态](../src/session.svelte.ts) |

**本地数据**　音频在浏览器内解码和分析。应用只把按文件指纹索引的数值特征存入 IndexedDB。偏好和调试草稿保存在浏览器的本地存储中。分享自定义演出的照片前，请检查画面上的曲名是否包含私人文件名。

## 构建与验证

| 用途 | 命令 | 输出 |
| --- | --- | --- |
| 正式版 | `npm run build` 然后 `npm run preview` | `dist/` · [本机 4173](http://127.0.0.1:4173/) |
| 带实时调试台 | `npm run build:debug` 然后 `npm run preview:debug` | `dist-panel/` · [本机 4174](http://127.0.0.1:4174/) |
| 类型与单元测试 | `npm run check` 和 `npm test` | Svelte、TypeScript、音频和舞台逻辑 |
| 在线曲库 | 先执行 `npm run build`，再运行 `npm run test:online` | Chromium 模拟网关，检查搜索、取消、排队、自动播放和本地导入。可用 `BROWSER_PATH` 指定浏览器 |
| 编排与识别 | `npm run test:cues` 和 `npm run test:mix` | 内置曲目灯位统计与混音识别对照 |
| 双片播放器 | 先执行 `npm run build:pages`，再执行 `npm run test:film` | 验证手机窄屏、五种语言、七景跳转和下载链接 |
| 联屏动画 | `npm run test:panorama` | Chromium 检查九张本地纹理、七景编排、暂停和降闪设置 |
| 浏览器回归 | 构建两版后运行 `npm run test:browser` | 移动端、调试台与正式版交互 |

浏览器测试默认调用本机 Chrome。可设置环境变量 `BROWSER_PATH` 指向 Chromium 可执行文件。使用软件渲染时，若音频分析尚未结束就出现等待超时，可将 `BROWSER_TIMEOUT_MS` 从默认的 `10000` 调到 `90000`。

部署正式版时，将整个 `dist/` 放到 HTTPS 静态服务器上，保留项目许可、第三方声明和字体许可。开发服务器的「固化 JSON」会写入 [src/config/presets](../src/config/presets/)，静态调试版可下载 JSON。

![《潮汐引力》终场，紫色花冠、火焰和烟花同时点亮](visuals/foh-l12.jpg)

## 部署完整站点

[在线演出](https://zawsstt.github.io/LUMEN-Stage/) · [调试台](https://zawsstt.github.io/LUMEN-Stage/desk/) · [宣传片](https://zawsstt.github.io/LUMEN-Stage/film/?lang=zh-CN)

`npm run build:pages` 生成完整的 `dist-pages/`。首页是正式演出，`desk/` 是静态调试台，`film/` 包含独立播放器、60 秒宣传片和[52.5 秒七景联屏](https://zawsstt.github.io/LUMEN-Stage/film/?v=led&lang=zh-CN)。演出离线缓存不包含调试台和影片。手动部署时，请把完整目录内容放在同一个 HTTPS 站点的根目录或项目子目录，保留 `.nojekyll` 和许可文件。

构建完整站点需要 Node.js 24 和网络连接。构建脚本从本仓库固定版本的 `media` 分支按序读取两条影片，逐字节拼接并核对 SHA-256。已有原文件时，可用 `LUMEN_FILM` 指定本地宣传片路径，用 `LUMEN_WALL_FILM` 指定联屏预览 MP4 路径。单独运行 `npm run build` 或 `npm run build:debug` 无需获取影片。

不想安装 Node.js 时，可下载 [Releases](https://github.com/zawsstt/LUMEN-Stage/releases/latest) 中的 `web.zip`，解压后在含 `index.html` 的目录执行 `python3 -m http.server 8080 --bind 127.0.0.1`，访问 [localhost:8080](http://127.0.0.1:8080/)。直接双击 HTML 可能受到浏览器模块和音频权限限制。

## 许可与参与

原创代码、文档和素材使用 [LUMEN Source-Available License 1.0（MIT + No Claude）](../LICENSE)。许可不授予 Anthropic、符合条款定义的继任公司或当前 Claude 用户使用权，并禁止将项目交给 Claude 处理或用于其训练、微调、评测及改进。附加条件始终适用，不能单独选用标准 MIT。该许可不符合 OSI 的开放源代码定义。

[中文许可说明](license.zh-CN.md) · [第三方声明](../THIRD_PARTY_NOTICES.md) · [贡献指南](../CONTRIBUTING.md) · [行为准则](../CODE_OF_CONDUCT.md) · [安全报告](../SECURITY.md)
