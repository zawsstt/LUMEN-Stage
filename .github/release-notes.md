[▶ 观看 60 秒宣传片](https://zawsstt.github.io/LUMEN-Stage/film/?lang=zh-CN) · [进入现场](https://zawsstt.github.io/LUMEN-Stage/) · [在线点歌](https://zawsstt.github.io/LUMEN-Stage/#library=online) · [灯光调试台](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)

LUMEN 在浏览器里实时演出。你可以导入本地音乐，也可以从《潮汐引力》的第一次 Drop 开始，尝试七个机位、166 路 LED 和 264 个灯位。

### 在线曲库 · Online library

- 打开「现场曲库 → 在线」或按 **Tab**，搜索歌名、艺人，也可以直接点一首 musicdl 精选。默认只显示 FLAC 和 WAV。同一录音优先使用可用的最高规格无损文件。每首最多 15 分钟、160 MiB。
- 点歌后原曲继续播放。浏览器下载、解码、分析完成后，舞台随新歌自动切换。可取消加载或点 **＋** 排队。「自定义」仍可导入本地音乐。
- 网页可直接查询 Wikimedia Commons、Internet Archive 和 Audius。可选的 [Python 本机服务](https://github.com/zawsstt/LUMEN-Stage/blob/v1.1.0/gateway/README.md)通过 musicdl 搜索 Wikimedia Commons 和 OpenGameArt。该依赖须自行安装，限非商业学习与实验。
- 音源和许可见每首歌曲的来源链接。下载包不含第三方歌曲。使用作品须遵守各自授权。

**Online library** · Open **现场曲库 → 在线** to find downloadable music. FLAC and WAV are selected by default. Playback switches once the next song has been downloaded, decoded and analyzed. Local import still works. Pages queries public providers directly. The optional Python service runs musicdl on your own computer for noncommercial study.

| 文件 · Asset | 用途 · Contents |
| --- | --- |
| `*-source.zip` | 项目源码、舞台建模脚本、工程图和测试。解压后用 Node.js 24 运行 `npm ci` 和 `npm run dev`。 |
| `*-web.zip` | 已构建网页，含正式现场、灯光调试台和完整宣传片。解压到 HTTPS 静态网站即可。 |
| `LUMEN-Mobile.mp4` | 手机预览版原文件 · 60 s · 1280 × 720 · H.264 + AAC |
| `SHA256SUMS.txt` | 两个 ZIP 与 MP4 的 SHA-256 校验值。 |

**English** · Download the **web ZIP** for the complete, ready-to-host show, lighting console and film. Serve the extracted files over HTTPS or run `python3 -m http.server 8080 --bind 127.0.0.1` inside the extracted folder and open [localhost:8080](http://127.0.0.1:8080/). Choose the **source ZIP** for development with Node.js 24. Building the full site fetches the verified trailer from the repository.

演出及宣传片包含强光和闪烁。The show and film contain bright flashes.

[MIT + No Claude · 使用受限的源码公开许可](https://github.com/zawsstt/LUMEN-Stage/blob/main/LICENSE) · [Third-party notices](https://github.com/zawsstt/LUMEN-Stage/blob/main/THIRD_PARTY_NOTICES.md)
