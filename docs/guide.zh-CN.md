# LUMEN · 运行与验证指南

一座在浏览器里实时演出的电子音乐节舞台。站在调音塔听《潮汐引力》，或把自己的歌拖进来，给每一段编排灯光。

![调音塔实机画面，蓝绿色光束从中央花冠向上展开](visuals/foh-l06.jpg)

[实时调试台](#实时调试台) · [灯光编排手册](lighting.md) · [舞台图纸](engineering.md) · [Blender 工程](../art/README.md) · [MIT + No Claude 许可](license.zh-CN.md)

> **演出含强光与快速闪烁。** 入场前可开启「减少闪烁」。进入现场后，还可以在设置中开启「减少动态」。

## 从第一声底鼓开始

准备 Node.js 24 或更高版本、npm 和支持 WebGPU 或 WebGL 2 的浏览器。已下载源码时，从项目根目录执行最后两行即可。

```sh
git clone https://github.com/zawsstt/LUMEN-Stage.git
cd LUMEN-Stage
npm ci
npm run dev
```

打开[《潮汐引力》00:27 · 调音塔](http://127.0.0.1:5173/#track=tide&t=27&seat=3)，点「进入现场」。按 **H** 隐藏界面，等三秒。两翼先熄灭，第一声底鼓落下时，冰蓝色螺旋从圆屏穿过花瓣，铺到最外侧的翼屏。

开发服务默认使用 5173 端口。若端口已占用，用终端显示的地址加上 `#track=tide&t=27&seat=3` 即可。

| 想做什么 | 操作 |
| --- | --- |
| 换个位置看演出 | 按 **1–7** 直达前排、中场、调音塔、VIP 高台、DJ 台、后台和航拍，按 **C** 查看机位 |
| 走进人群 | 用 **W A S D** 移动，按住 **Shift** 加速。拖动环顾或点击地面前往，空格跳跃，长按举手 |
| 点歌和排队 | 按 **Tab** 打开现场曲库，浏览 4 位虚构艺人的 8 首程序合成曲目 |
| 编排自己的歌 | 打开「自定义」，选择或拖入最长 15 分钟的音频，比较 12 种编排变体，固定喜欢的段落 |
| 留下一个瞬间 | 在拍照模式保存带曲名、灯光预设和时间的照片。内置曲目还可以复制当前机位的播放链接 |

手机上可用左侧摇杆移动，在空白处滑动环顾。连接手柄后可用双摇杆和 A 键。

## 从在线曲库点歌

[![本机 musicdl 在现场曲库搜索 electronic，并播放 WAV 音频](visuals/online.jpg)](https://zawsstt.github.io/LUMEN-Stage/#library=online)

图中的波形由 Peter Ironlock 的 [Under The Spell](https://commons.wikimedia.org/wiki/File:Under_The_Spell.wav) 生成，作品采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可。点击图片进入网页版在线曲库。

1. 按 **Tab** 或点屏幕右侧的曲名，选择 **在线**。可以从十首 musicdl 精选开始，例如肖邦的《D 大调玛祖卡》。也可以先在「歌曲」中输入歌名或艺人，再点「在线搜索」。
2. 默认只显示 **FLAC 和 WAV**。同一录音有多个版本时，优先选择无损文件，有位深和采样率记录时按这两项从高到低尝试。若接受 MP3、M4A、OGG 或 Opus，可关闭「仅无损」。格式取决于来源和浏览器的解码能力，程序不会将有损文件转成无损。在线单曲上限为 15 分钟、160 MiB。
3. 点曲名后，播放器在后台下载、校验文件、解码并分析节拍与段落。原曲会继续播放，新歌就绪后自动切换灯光和音频。可以收起曲库看舞台，也可以点进度旁的 × 取消。点击 **＋** 只把曲目信息加入队列，轮到这首歌时才下载。
4. 点曲目下方的来源链接查看原作和许可。GitHub Pages 版从浏览器直接访问 Wikimedia Commons、Internet Archive 和 Audius。若音源限制访问或没有匹配的授权文件，可以更换来源，也可以用「自定义」导入自己已有的音频。

要在同一搜索框使用 Python 版 musicdl 查询 Wikimedia Commons 和 OpenGameArt，请按[本机曲库指南](../gateway/README.md)启动服务。该依赖仅供非商业学习与实验。搜索词会发给所选来源，本地导入文件不会上传。详见[第三方许可](../THIRD_PARTY_NOTICES.md)。

## 实时调试台

![实时调试台与舞台同屏，左侧可切换预设、选择颜色和调整屏幕效果](visuals/desk.jpg)

在开发版或调试版中按 **Ctrl + Shift + D**，打开「灯光与 Look」。一套 Look 记录一组配色、屏幕图案、灯光动作和击拍方式。试着在同一拍上比较两种颜色。

1. 指定 **L02 冰蓝螺旋**，点「冻结演出」和「记录 A」。用 **±20 ms** 查看首击与余辉之间的变化。
2. 选择 **L08 赤焰** 的配色并点「试色」。观察螺旋如何从冰蓝切到橙红，按住「按住看 A」对照原画面。
3. 展开「舞台分片」，给一块翼屏单独分配图案。可以撤销上一笔，也可以点「交回引擎」恢复自动编排。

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

内置曲目让合成器和灯光共用一份音符事件表。导入本地歌曲时，音频分析线程从混音中估计鼓点、旋律起音和段落。编排器再按播放时间计算每块屏的图案、亮度和余辉。将进度条拖回同一拍，就能反复看同一组灯光动作。

| 目录 | 从哪里读起 |
| --- | --- |
| [src/audio](../src/audio/) | [合成曲谱](../src/audio/catalog.ts)、[音频特征](../src/audio/features.ts)和[编排变体](../src/audio/lights.ts) |
| [src/engine](../src/engine/) | [演出时间线](../src/engine/director.ts)、[机位](../src/engine/positions.ts)与 Three.js 渲染 |
| [src/stage](../src/stage/) | [屏幕寻址](../src/stage/channels.ts)、[逐帧编排](../src/stage/sequence.ts)和[材质](../src/stage/optics.ts) |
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
| 浏览器回归 | 构建两版后运行 `npm run test:browser` | 移动端、调试台与正式版交互 |

浏览器测试默认调用本机 Chrome。可设置环境变量 `BROWSER_PATH` 指向 Chromium 可执行文件。使用软件渲染时，若音频分析尚未结束就出现等待超时，可将 `BROWSER_TIMEOUT_MS` 从默认的 `10000` 调到 `90000`。

部署正式版时，将整个 `dist/` 放到 HTTPS 静态服务器上，保留项目许可、第三方声明和字体许可。开发服务器的「固化 JSON」会写入 [src/config/presets](../src/config/presets/)，静态调试版可下载 JSON。

![《潮汐引力》终场，紫色花冠、火焰和烟花同时点亮](visuals/foh-l12.jpg)

## 部署完整站点

[在线演出](https://zawsstt.github.io/LUMEN-Stage/) · [调试台](https://zawsstt.github.io/LUMEN-Stage/desk/) · [宣传片](https://zawsstt.github.io/LUMEN-Stage/film/?lang=zh-CN)

`npm run build:pages` 生成完整的 `dist-pages/`。首页是正式演出，`desk/` 是静态调试台，`film/` 包含独立播放器和 60 秒手机预览版。演出离线缓存不包含调试台和影片。手动部署时，请把完整目录内容放在同一个 HTTPS 站点的根目录或项目子目录，保留 `.nojekyll` 和许可文件。

构建完整站点需要 Node.js 24 和网络连接。构建脚本从本仓库固定版本的 `media` 分支按序读取影片，逐字节拼接并核对 SHA-256。已持有原文件时，可用 `LUMEN_FILM` 指定本地 MP4 路径。单独运行 `npm run build` 或 `npm run build:debug` 无需获取影片。

不想安装 Node.js 时，可下载 [Releases](https://github.com/zawsstt/LUMEN-Stage/releases/latest) 中的 `web.zip`，解压后在含 `index.html` 的目录执行 `python3 -m http.server 8080 --bind 127.0.0.1`，访问 [localhost:8080](http://127.0.0.1:8080/)。直接双击 HTML 可能受到浏览器模块和音频权限限制。

## 许可与参与

原创代码、文档和素材使用 [LUMEN Source-Available License 1.0（MIT + No Claude）](../LICENSE)。许可不授予 Anthropic、符合条款定义的继任公司或当前 Claude 用户使用权，并禁止将项目交给 Claude 处理或用于其训练、微调、评测及改进。附加条件始终适用，不能单独选用标准 MIT。该许可不符合 OSI 的开放源代码定义。

[中文许可说明](license.zh-CN.md) · [第三方声明](../THIRD_PARTY_NOTICES.md) · [贡献指南](../CONTRIBUTING.md) · [行为准则](../CODE_OF_CONDUCT.md) · [安全报告](../SECURITY.md)
