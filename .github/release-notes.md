[导入一首歌](https://zawsstt.github.io/LUMEN-Stage/#library=custom&seat=3) · [进入现场](https://zawsstt.github.io/LUMEN-Stage/) · [实时调试台](https://zawsstt.github.io/LUMEN-Stage/desk/) · [灯光手册](https://github.com/zawsstt/LUMEN-Stage/blob/v1.5.1/docs/lighting.md)

## v1.5.1 · 让动态画面跨过安静的换色点

[![分光晶栅与成对扫灯](https://raw.githubusercontent.com/zawsstt/LUMEN-Stage/v1.5.1/docs/visuals/staging-prism.jpg)](https://zawsstt.github.io/LUMEN-Stage/#library=custom&seat=3)

- **安静的收尾**　高潮结束后遇到空拍，原有几何画面可以跨过底图和配色切换点，最多再延续两拍。下一段有明确起音或手动标记时保留原落点。拖动标记会更新过渡，保留已经选好的图案。
- **联屏、均衡、扫灯**　按导入曲目的底鼓、停顿和段落强弱选择舞台编排。可以单独调整当前歌曲。原来的内置曲目和手动选景保留各自的编排。
- **短高潮**　连续几次重拍可以沿用同一个动态几何主体。鼓点回来时，两翼成对扫出，花瓣和灯带依次响应。烟花升空时，激光为它让出空间。
- **落点修正**　音频被识别为半速时，检查低频空隙、连续强拍和起音位置，减少灯光抢拍。手工指定的烟花在调整阈值后仍能保留。
- **手机操作**　从上方链接进入即可选择自己的音频。短乐段用紧凑标识，烟花开关和时间保持在一起。

**English** · During a quiet release, a moving motif now carries over the palette change for up to two beats. New attacks and manual cues keep their timing. Imported songs get a panoramic, balanced or beam-led arrangement based on the rhythm. Sweeps answer returning kicks, a moving motif can span multiple drops, and isolated half-time bursts get an extra timing check. You can override the choice per track.

## 下载与运行

GitHub Pages 提供内置曲目、本地导入和浏览器在线音源。网易云、QQ 音乐与酷狗的免登录完整音源查询需要本机点播版。可用曲目取决于平台和地区。安装包不含第三方录音。[本机服务指南](https://github.com/zawsstt/LUMEN-Stage/blob/v1.5.1/gateway/README.md)

| 文件 · Asset | 用途 · Contents |
| --- | --- |
| `*-guest.zip` | 本机点播版 · Python 3.10+ 与 Node.js 24+。解压运行 `macOS.command`、`Windows.cmd` 或 `python3 start.py`。首次启动需要联网安装依赖。 |
| `*-web.zip` | 已构建的正式现场、调试台和宣传片。解压到 HTTPS 静态主机，或在目录内执行 `python3 -m http.server 8080 --bind 127.0.0.1` 后打开 [localhost:8080](http://127.0.0.1:8080/)。 |
| `*-source.zip` | 项目源码、测试、建模脚本、图纸与联屏画廊。使用 Node.js 24 执行 `npm ci` 和 `npm run dev`。 |
| `LUMEN-Mobile.mp4` | 原版 60 秒宣传片 · 1280 × 720 · H.264 + AAC |
| `LUMEN-LED-Master.mp4` | 首批七景联屏 · 52.5 秒 · 1536 × 576 · 48 fps · H.264 + AAC |
| `SHA256SUMS.txt` | 构建时生成的三个 ZIP 和两条视频校验值。 |

**The guest ZIP** runs locally with Python 3.10+ and Node.js 24+. Run `python3 start.py` after extracting it. Initial setup needs internet access. For static hosting choose the web ZIP. The source ZIP includes tests, artwork and stage plans.

演出及宣传片包含强光与闪烁，入场前可开启「减少闪烁」。The show and film contain bright flashes. You can enable reduced flashes before entry.

[MIT + No Claude · 使用受限的源码公开许可](https://github.com/zawsstt/LUMEN-Stage/blob/main/LICENSE) · [Third-party notices](https://github.com/zawsstt/LUMEN-Stage/blob/v1.5.1/THIRD_PARTY_NOTICES.md)
