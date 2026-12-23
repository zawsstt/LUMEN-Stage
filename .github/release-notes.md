[进入现场](https://zawsstt.github.io/LUMEN-Stage/) · [朱雀振翅](https://zawsstt.github.io/LUMEN-Stage/#track=halide&t=48&seat=3&scene=phoenix&relay=ripple&length=32) · [三排接力](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=rows) · [金冠烟花](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=102&seat=3) · [实时调试台](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)

## v1.4.0 · 联屏接力与七种烟花

[![朱雀振翅](https://raw.githubusercontent.com/zawsstt/LUMEN-Stage/v1.4.0/docs/visuals/phoenix.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=halide&t=48&seat=3&scene=phoenix&relay=ripple&length=32)

- **20 幅全景**覆盖山海、星际和城市。多数主景持续 24 至 40 拍。相邻画面在拍点两侧继续运动，逐区交接。原有游龙、光梭等七景的入口仍然可用。
- **12 套动态图案**按曲目和高潮位置编排。连续短高潮可保留圆屏的主体，另一路画面沿翼屏和花瓣完成踩点。内置曲按曲库顺序播放，前十二次主图案各不相同。
- **8 种分块联动**可在「现场设置」里单独选择，手动主题还可切换 16、32 或 48 拍的循环时长。分享内置曲会保留选择。经典图案、局部指定、减少动态和减少闪烁继续生效。
- **7 种烟花**有各自的轨迹、颜色和分组延时。火焰喷口分批启动，遇到过短的段落会收掉后续回应。查看[七首内置曲对应的烟花时间表](https://github.com/zawsstt/LUMEN-Stage/blob/v1.4.0/docs/lighting.md#七种烟花)。

**English** · This release adds overlapping transitions, 20 panoramic scenes, 12 animated peak patterns and eight ways to pass a beat between the 166 LED channels. Keep a subject on the central screen while the wings answer the drums. Choose a 16, 32 or 48 beat cycle, or follow the score. Seven different fireworks have their own timing and trajectories.

## 下载与运行

GitHub Pages 提供内置曲目、本地导入和浏览器在线音源。网易云、QQ 音乐与酷狗的免登录完整音源查询需要本机点播版。可用曲目取决于平台和地区。安装包不含第三方录音。[本机服务指南](https://github.com/zawsstt/LUMEN-Stage/blob/v1.4.0/gateway/README.md)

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

[MIT + No Claude · 使用受限的源码公开许可](https://github.com/zawsstt/LUMEN-Stage/blob/main/LICENSE) · [Third-party notices](https://github.com/zawsstt/LUMEN-Stage/blob/v1.4.0/THIRD_PARTY_NOTICES.md)
