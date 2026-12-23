[▶ 播放七景联屏 · 52.5 秒](https://zawsstt.github.io/LUMEN-Stage/film/?v=led&lang=zh-CN) · [现场 · 游龙逐珠](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=33.75&seat=3) · [光梭贯穿](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3) · [调试台](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=33.75&seat=3) · [60 秒宣传片](https://zawsstt.github.io/LUMEN-Stage/film/?lang=zh-CN)

## v1.3.1 · 让联屏画面自然交接

在 [00:14](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=14&seat=3) 看月轮转入星轨，再看光梭从左翼出发。两幅动画交接时，屏幕短暂渐暗，Spot 和激光保持关闭。到 00:30 的第一声重拍，灯光和火焰一起回到舞台。

本机点播版还修正了网易云下载接口的错误提示。服务暂时失效时可重试，平台要求验证时暂停后续请求。同一批已经通过校验的文件仍可点播。

**English** · Consecutive LED scenes now fade through a dark stage. The spotlights and lasers stay off during the cut. Guest search also distinguishes temporary NetEase failures from restricted downloads and keeps other verified results available.

## 让一条龙游过整座舞台

从调音塔看《潮汐引力》。光梭在 00:22.5 从左翼蓄力，00:26.25 穿过圆心。第一轮火焰收起后，游龙从左侧入场，00:37.5 到达圆屏。按 **H** 可隐藏界面。

- 七套原创联屏画面共用 166 路屏幕。入场后在「设置 → 联屏画面」选景，或保留自动编排。试试 01:15 的[弦光共振](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=75&seat=3)，看三排光点怎样跟随歌曲的真实起音。
- 灯光按乐句分组，主画面经过时收起扫射和激光。导入歌曲保留切分音，并从邻近鼓点估计局部节奏。画面根据音频输出时钟和帧间隔预估下一帧，可微调 ±250 ms。
- 本机点播版可以查询网易云音乐、QQ 音乐和酷狗音乐的免登录完整音源。点歌后优先下载无损，在后台解码、分析并播放。需要登录、付费、验证或只能试听的条目会跳过。曲目可用性取决于平台和地区。文件包不含第三方歌曲。
- GitHub Pages 保留本地导入、内置音乐和原有的浏览器在线音源。三平台服务需要本机点播版。详见[启动指南](https://github.com/zawsstt/LUMEN-Stage/blob/v1.3.1/gateway/README.md)。

**English** · Seven original animations span the stage. Moving heads frame the LED subject, while note arrivals follow the score or the imported track. Adjust the lighting offset in 5 ms steps. The optional local guest edition lists eligible full downloads from NetEase Cloud Music, QQ Music and KuGou. Availability varies. No credentials or third-party recordings are included.

| 文件 · Asset | 用途 · Contents |
| --- | --- |
| `*-guest.zip` | 本机点播版 · Python 3.10+ 与 Node.js 24+。解压运行 `macOS.command`、`Windows.cmd` 或 `python3 start.py`。首次启动需要联网安装依赖。 |
| `*-web.zip` | 已构建的正式现场、调试台和宣传片。解压到 HTTPS 静态主机，或在目录内执行 `python3 -m http.server 8080 --bind 127.0.0.1` 后打开 [localhost:8080](http://127.0.0.1:8080/)。 |
| `*-source.zip` | 项目源码、测试、建模脚本、图纸与联屏画廊。使用 Node.js 24 执行 `npm ci` 和 `npm run dev`。 |
| `LUMEN-Mobile.mp4` | 原版 60 秒宣传片 · 1280 × 720 · H.264 + AAC |
| `LUMEN-LED-Master.mp4` | 七景联屏 · 52.5 秒 · 1536 × 576 · 48 fps · H.264 + AAC |
| `SHA256SUMS.txt` | 构建时生成的三个 ZIP 和两条视频校验值。 |

**The guest ZIP** runs locally with Python 3.10+ and Node.js 24+. Run `python3 start.py` after extracting it. Initial setup needs internet access. For static hosting choose the web ZIP. The source ZIP includes tests, artwork and stage plans.

演出及宣传片包含强光与闪烁，入场前可开启「减少闪烁」。The show and film contain bright flashes. You can enable reduced flashes before entry.

[MIT + No Claude · 使用受限的源码公开许可](https://github.com/zawsstt/LUMEN-Stage/blob/main/LICENSE) · [Third-party notices](https://github.com/zawsstt/LUMEN-Stage/blob/v1.3.1/THIRD_PARTY_NOTICES.md)
