[▶ 观看 60 秒宣传片](https://zawsstt.github.io/LUMEN-Stage/film/?lang=zh-CN) · [进入现场](https://zawsstt.github.io/LUMEN-Stage/) · [在线点歌](https://zawsstt.github.io/LUMEN-Stage/#library=online) · [灯光调试台](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)

LUMEN 在浏览器里实时演出。你可以导入本地音乐，也可以从《潮汐引力》的第一次 Drop 开始，尝试七个机位、166 路 LED 和 264 个灯位。

### 多源搜歌 · Music discovery

在[在线曲库](https://zawsstt.github.io/LUMEN-Stage/#library=online)输入艺人或歌名。可以试试 `Coldplay Yellow`，或用 `techno` 找适合舞台的电子音乐。

- **可播放** 汇集 Wikimedia Commons、Internet Archive、Audius 和 Dogmazic 的下载候选。同一录音优先使用无损文件，默认也显示有损版本。选曲后浏览器自动下载、分析、播放。点「保存原文件」可保留当前播放的文件，无需再下载或转码。
- **曲目索引** 从 MusicBrainz、LRCLIB 和 Apple iTunes Search 查找曲目。支持中英文、简繁体、常见别名和拼写纠正。索引只提供资料和链接，无法保证每首歌都有开放下载。
- **本机音乐** 支持一次选入多个文件，按艺人和曲名搜索、排队和点播。文件与本机搜索词留在浏览器中。原来的「自定义」入口保留。
- [可选本机服务](https://github.com/zawsstt/LUMEN-Stage/blob/v1.2.0/gateway/README.md)支持独立搜索 Navidrome / OpenSubsonic 个人曲库。原有 musicdl 服务继续支持 Wikimedia Commons 和 OpenGameArt。
- 每首在线歌曲和本机曲库文件最长 15 分钟、最大 160 MiB。录音和许可取决于各自来源，下载包不含第三方歌曲。请特别留意署名、非商业及相同方式共享的要求。

**English** · The library now separates playable files from catalog matches. Search across four public audio providers and three recording indexes. Lossless versions take priority, and the original file can be saved after playback starts. Select multiple files locally or connect your own Navidrome server via the optional gateway. Availability and rights vary by recording.

| 文件 · Asset | 用途 · Contents |
| --- | --- |
| `*-source.zip` | 项目源码、舞台建模脚本、工程图和测试。解压后用 Node.js 24 运行 `npm ci` 和 `npm run dev`。 |
| `*-web.zip` | 已构建网页，含正式现场、灯光调试台和完整宣传片。解压到 HTTPS 静态网站即可。 |
| `LUMEN-Mobile.mp4` | 手机预览版原文件 · 60 s · 1280 × 720 · H.264 + AAC |
| `SHA256SUMS.txt` | 两个 ZIP 与 MP4 的 SHA-256 校验值。 |

**English** · Download the **web ZIP** for the complete, ready-to-host show, lighting console and film. Serve the extracted files over HTTPS or run `python3 -m http.server 8080 --bind 127.0.0.1` inside the extracted folder and open [localhost:8080](http://127.0.0.1:8080/). Choose the **source ZIP** for development with Node.js 24. Building the full site fetches the verified trailer from the repository.

演出及宣传片包含强光和闪烁。The show and film contain bright flashes.

[MIT + No Claude · 使用受限的源码公开许可](https://github.com/zawsstt/LUMEN-Stage/blob/main/LICENSE) · [Third-party notices](https://github.com/zawsstt/LUMEN-Stage/blob/main/THIRD_PARTY_NOTICES.md)
