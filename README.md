<p align="center">
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?lang=zh-CN"><img src="docs/visuals/launch.jpg" width="100%" alt="LUMEN 流明电音节 · 播放 60 秒宣传片 Drop Your Signal"></a>
</p>

<p align="center">
  <strong><a href="https://zawsstt.github.io/LUMEN-Stage/film/?lang=zh-CN">▶ 观看宣传片 · 01:00</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/">进入现场 ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/#library=online">在线点歌 ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&amp;t=27&amp;seat=3">打开灯光调试台 ↗</a></strong>
</p>

<p align="center">
  <b>简体中文</b> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.en.md">English</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

<h1 align="center">LUMEN · 流明电音节</h1>

<p align="center">把一首歌拖进浏览器，站到调音塔，看第一声底鼓如何点亮整座舞台。</p>

<p align="center">
  <a href="https://github.com/zawsstt/LUMEN-Stage/releases/latest"><img alt="Release v1.5.0" src="https://img.shields.io/badge/release-v1.5.0-167c77?style=flat-square"></a>
  <img alt="Three.js r187" src="https://img.shields.io/badge/Three.js-r187-202833?style=flat-square">
  <img alt="Svelte 5" src="https://img.shields.io/badge/Svelte-5-cd4723?style=flat-square">
  <img alt="WebGPU / WebGL 2" src="https://img.shields.io/badge/WebGPU-WebGL%202-315d96?style=flat-square">
  <a href="LICENSE"><img alt="MIT + No Claude" src="https://img.shields.io/badge/license-MIT%20%2B%20No%20Claude-714c9b?style=flat-square"></a>
</p>

> 演出和宣传片含强光与快速闪烁。可在入场前开启「减少闪烁」，进入现场后还可开启「减少动态」。

## 根据歌曲节奏自动编排

[**导入自己的歌 ↗**](https://zawsstt.github.io/LUMEN-Stage/#library=custom&seat=3)　LUMEN 会看底鼓有多密、停顿后怎么回来，再结合乐段强弱选择编排。抒情歌让一幅画面铺过主歌。鼓点密的电音让扫灯接管舞台，连续几个短高潮可以共用一个几何主体。介于两者之间时，主歌给联屏，蓄势和落点给灯光。

| 联屏 · 碧海飞翼 | 扫灯 · 分光晶栅 |
| --- | --- |
| ![联屏 · 碧海飞翼](docs/visuals/staging-manta.jpg) | ![扫灯 · 分光晶栅](docs/visuals/staging-prism.jpg) |

在「舞台编排」里能看到本次自动选择。点「联屏」「均衡」或「扫灯」可单独调整这首歌。「换一版」保留这个选择，下一首重新判断。

## 20 景、12 套动态图案，横跨 166 路 LED

在《Halide》的第 48 秒，朱雀的双翼沿着三排屏幕展开。圆屏保留眉冠和胸甲，两侧的光从翼根向外传。点击下图，在 **3 号机位** 看这一段。

[![调音塔视角，朱雀在联屏展翼，两侧灯束随光圈向舞台边缘传递](docs/visuals/phoenix.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=halide&t=48&seat=3&scene=phoenix&relay=ripple&length=32)

<p align="center">
  <b><a href="https://zawsstt.github.io/LUMEN-Stage/guide/?lang=zh-CN">选景手册 ↗</a></b> ·
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=stage&amp;lang=zh-CN">▶ 分块联动与烟花 · 00:41</a> ·
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=patterns&amp;lang=zh-CN">▶ 12 套高潮图案 · 01:30</a>
</p>

| [00:31 · 赤金光阑 × 三排接力](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=rows) | [00:22.50 · 云海列车 × 32 拍](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=rail&length=32) |
| :---: | :---: |
| [![三排屏幕依次接过光阑的亮纹](docs/visuals/relay.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=rows) | [![列车穿过圆屏，车厢沿左翼向云海延伸](docs/visuals/rail.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=rail&length=32) |

**跟着音乐换景**　自动编排让一个主体跨越多小节。遇到连续的短高潮，第二路画面接过局部屏幕，灯束和喷口响应同一组鼓点。七种烟花分配在七首内置曲里，[从这里看演出时间表](docs/lighting.md#七种烟花)。

**自己编一段**　进入现场，打开「设置 → 联屏画面」。选定主题后，可选 16、32 或 48 拍，再从「分块联动」选全景同屏或八种分区动作。按 **H** 隐藏界面。分享内置曲的链接可以保留画面、联动方式、时长和机位。

<p align="center"><b><a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=led&amp;lang=zh-CN">▶ 首批七景短片 · 00:52.5</a></b>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/#track=tide&amp;t=33.75&amp;seat=3">游龙逐珠 ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/#track=tide&amp;t=22.5&amp;seat=3">光梭贯穿 ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/#track=tide&amp;t=75&amp;seat=3">弦光共振 ↗</a></p>

**适配屏幕和音响。** 手机窄屏会降低全景画布的分辨率。系统会预估下一帧的显示时间，还可在设置里用 **±250 ms** 微调灯光，步长 5 ms。灯慢往右，灯快往左，音频播放位置保持不变。

## 走进舞池

[从《潮汐引力》00:27 开始](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3)，点击「进入现场」，按 **H** 隐藏界面。光梭飞向右翼时，下一幅光阑已经从圆屏浮现。第一声底鼓带动两翼，八拍后游龙入场。想找回冰蓝螺旋，可以切到[经典图案](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3&scene=classic)。

| [00:27 · 调音塔](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3) | [01:42 · 终场烟花](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=102&seat=3) |
| --- | --- |
| ![青绿色光束从中央花冠升起](docs/visuals/foh-l06.jpg) | ![烟花与火焰在第二次 Drop 同时升起](docs/visuals/foh-l12.jpg) |

- **换机位**　按 **1–7** 在前排、人群、调音塔、VIP 高台、DJ 台、后台和航拍之间切换。用 **W A S D** 移动，长按空格举手。手机上用左侧摇杆移动，滑动环顾。
- **点一首歌**　按 **Tab** 打开曲库，挑选 4 位虚构艺人的 8 首合成曲目。内置合成器和灯光共用同一份乐谱。
- **在线点歌**　在「在线」里输入歌名或艺人，搜索 Wikimedia Commons、Internet Archive、Audius 和 Dogmazic（Ampache）开放下载的曲目。默认显示所有支持的格式，优先选用 FLAC 和 WAV。勾选「仅无损」即可筛选。选曲后浏览器会在后台下载和分析，自动开播后还可保存原始文件。
- **查找录音**　MusicBrainz、LRCLIB v2 和 Apple iTunes Search 补充曲名、艺人和专辑信息。目录条目只提供资料和查询链接。启动[本机服务](gateway/README.md)还可使用 musicdl，或单独搜索自己的 Navidrome / OpenSubsonic 私人曲库。
- **用自己的音乐**　点击「自定义」，导入最长 15 分钟的音频。比较 12 种编排变体，锁定喜欢的段落。音频在浏览器内分析，设备只缓存数值特征。分享照片前请检查画面中的曲名。选「本机音乐」可批量添加文件，按标签检索和排队，文件不会上传。

## 在同一拍上调灯

[打开实时调试台](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)，入场后按 **Ctrl + Shift + D** 或点击左侧标签。选择 **L02 冰蓝螺旋**，冻结演出并记录 A，再用 **L08 赤焰** 试色。按住「按住看 A」就能在同一帧上比较冷暖。

[![随舞台实时更新的调试台，左侧为灯光、图案与 A/B 对照参数](docs/visuals/desk.jpg)](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)

| [L02 · 冰蓝拼屏](docs/looks/L02-mosaic.json) | [L08 · 赤焰合屏](docs/looks/L08-wall.json) |
| --- | --- |
| ![冰蓝拼屏](docs/looks/L02-mosaic.jpg) | ![赤焰合屏](docs/looks/L08-wall.jpg) |

可下载上表的 JSON 导入调试台，按 **±20 ms** 步进，或给一块翼屏单独绘制图案。[灯光编排手册](docs/lighting.md)收录了另外两套预设、四种屏闪纹理和逐拍示例。

## 从舞台图纸到实时渲染

舞台横跨 120 米，圆屏直径 14 米。下面两张图从实际网格和灯具坐标生成。点击图纸可查看大图。

| [正立面 · 166 路 LED](docs/visuals/channels.svg) | [俯视图 · 264 个灯位](docs/visuals/fixtures.svg) |
| --- | --- |
| [![圆屏、轮廓、花瓣与两翼的 LED 通道](docs/visuals/channels.svg)](docs/visuals/channels.svg) | [![主光束灯、Spot、染色灯、致盲灯和激光位](docs/visuals/fixtures.svg)](docs/visuals/fixtures.svg) |

[查找第 095 块翼屏](docs/engineering.md) · [在 Blender 中重建舞台](art/README.md) · [查看音频分析代码](src/audio/) · [阅读逐帧编排器](src/stage/sequence.ts)

## 下载与本机运行

| v1.5.0 · 下载 | 用途与环境 |
| --- | --- |
| [免登录点播版](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.0/LUMEN-Stage-v1.5.0-guest.zip) | 本机三平台点播，需要 Node.js 24+ 和 Python 3.10+。 |
| [预构建网页包](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.0/LUMEN-Stage-v1.5.0-web.zip) | 解压后部署到 HTTPS 静态网站，含演出、调试台和宣传片。 |
| [源码包](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.0/LUMEN-Stage-v1.5.0-source.zip) | 开发与调试，需要 Node.js 24+。 |

首次联网打开后，等待主舞台缓存完成，即可离线播放内置音乐和导入本地歌曲。清除站点数据后需重新联网。在线搜索与点播始终需要网络。

**免登录点播**　解压后运行 `macOS.command` 或 `Windows.cmd`，也可在解压目录执行 `python3 start.py`。首次启动需联网安装依赖，请保持终端开启。入场后按 **Tab**，选择「在线 → 免登录点播 · 三平台」。

只有本机服务能查询网易云音乐、QQ 音乐和酷狗音乐。仅列出平台允许免登录下载的完整曲目，跳过试听、付费和需要登录的版本。热门歌曲也可能没有可用版本。GitHub Pages 保留浏览器曲库和本地导入。

**从源码运行**　请使用支持 WebGPU 或 WebGL 2 的浏览器。

```sh
git clone https://github.com/zawsstt/LUMEN-Stage.git
cd LUMEN-Stage
npm ci
npm run dev
```

打开终端显示的地址，默认是 [localhost:5173](http://127.0.0.1:5173/)。

| 用途 | 命令 |
| --- | --- |
| 正式版 | `npm run build` · `npm run preview` |
| 实时调试台 | `npm run build:debug` · `npm run preview:debug` |
| 完整静态站点 | `npm run build:pages` |
| 类型检查和单元测试 | `npm run check` · `npm test` |

[运行与验证指南](docs/guide.zh-CN.md) · [贡献指南](CONTRIBUTING.md) · [行为准则](CODE_OF_CONDUCT.md) · [安全报告](SECURITY.md)

## 许可

原创代码、文档和素材适用 [MIT + No Claude 自定义许可](LICENSE)。该许可排除 Anthropic、条款所定义的继任公司和当前 Claude 用户，并禁止将项目交给 Claude 处理或用于其训练、微调、评测及改进。附加条件始终适用，不能单独选用标准 MIT。该许可不符合 OSI 的开放源代码定义。

[中文许可说明](docs/license.zh-CN.md) · [第三方声明](THIRD_PARTY_NOTICES.md)
