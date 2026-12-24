<p align="center">
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?lang=zh-TW"><img src="docs/visuals/launch.jpg" width="100%" alt="LUMEN 流明電音節 · 播放 60 秒宣傳片 Drop Your Signal"></a>
</p>

<p align="center">
  <strong><a href="https://zawsstt.github.io/LUMEN-Stage/film/?lang=zh-TW">▶ 觀看宣傳片 · 01:00</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/">進入現場 ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/#library=online">線上點歌 ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&amp;t=27&amp;seat=3">開啟燈光控制台 ↗</a></strong>
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <b>繁體中文</b> · <a href="README.en.md">English</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

<h1 align="center">LUMEN · 流明電音節</h1>

<p align="center">將一首歌拖進瀏覽器，站上調音塔，看第一聲大鼓如何點亮整座舞台。</p>

<p align="center">
  <a href="https://github.com/zawsstt/LUMEN-Stage/releases/latest"><img alt="Release v1.5.0" src="https://img.shields.io/badge/release-v1.5.0-167c77?style=flat-square"></a>
  <img alt="Three.js r187" src="https://img.shields.io/badge/Three.js-r187-202833?style=flat-square">
  <img alt="Svelte 5" src="https://img.shields.io/badge/Svelte-5-cd4723?style=flat-square">
  <img alt="WebGPU / WebGL 2" src="https://img.shields.io/badge/WebGPU-WebGL%202-315d96?style=flat-square">
  <a href="LICENSE"><img alt="MIT + No Claude" src="https://img.shields.io/badge/license-MIT%20%2B%20No%20Claude-714c9b?style=flat-square"></a>
</p>

> 演出和宣傳片含強光與快速閃爍的畫面。入場前可開啟「減少閃爍」，進入現場後還可開啟「減少動態」。

## 讓舞台跟著歌曲走

[**匯入自己的歌 ↗**](https://zawsstt.github.io/LUMEN-Stage/#library=custom&seat=3)　LUMEN 會依底鼓密度、停頓後的鼓點和段落強弱選擇編排。抒情歌讓同一幅畫面陪著主歌展開。鼓點密集的電音以掃燈為主，連續幾個短高潮可共用一個幾何主題。節奏介於兩者之間時，主歌保留全景，蓄勢和重拍交給燈光。

| 聯屏 · 碧海飛翼 | 掃燈 · 分光晶柵 |
| --- | --- |
| ![聯屏 · 碧海飛翼](docs/visuals/staging-manta.jpg) | ![掃燈 · 分光晶柵](docs/visuals/staging-prism.jpg) |

「舞台编排」會顯示這首歌的自動選擇。點「联屏」「均衡」或「扫灯」可手動調整。按「换一版」保留選擇，下一首會重新判斷。

## 166 路 LED 連成一座全景舞臺

**20 個聯屏主景**搭配 **12 套高潮動態圖案**。〈Halide〉來到 00:48，朱雀振翅，光波從中央圓形螢幕向兩翼擴散。點選下圖，就能從 調音塔的 **3 號機位**觀看對應片段。

[![〈Halide〉00:48，朱雀在聯屏舞臺上展翅](docs/visuals/phoenix.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=halide&t=48&seat=3&scene=phoenix&relay=ripple&length=32)

<p align="center">
  <b><a href="https://zawsstt.github.io/LUMEN-Stage/guide/?lang=zh-TW">選景手冊 ↗</a></b> ·
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=stage&amp;lang=zh-TW">▶ 分區連動與煙火 · 00:41</a> ·
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=patterns&amp;lang=zh-TW">▶ 12 組高潮圖案 · 01:30</a>
</p>

| [00:31 · 赤金光闌 · 三排接力](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=rows) | [00:22.50 · 雲海列車 · 32 拍](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=rail&length=32) |
| :---: | :---: |
| [![赤金光闌開合，兩翼的三排螢幕依序亮起](docs/visuals/relay.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=rows) | [![列車穿越兩翼螢幕上的雲海](docs/visuals/rail.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=rail&length=32) |

**自動編排。** LUMEN 依樂曲段落、強弱與鼓點選景，讓前後畫面自然疊化。煙火共有 7 種造型，包括牡丹、光環與垂柳。

**手動選景。** 入場後開啟「现场设置」（現場設定），在「联屏画面」選取主景或圖案。「分块联动」可選擇全幅顯示同一畫面，或用 **8 種分區接力**讓圓心、花瓣和兩翼輪流呼應節拍。「单景时长」可設為自動，或指定每輪 **16、32 或 48 拍**。

### 首批七景

[![游龍在中央圓形螢幕追逐明珠](docs/visuals/dragon.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=33.75&seat=3)

<p align="center"><b><a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=led&amp;lang=zh-TW">▶ 播放首批七景聯屏預告片 · 00:52.5</a></b>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/#track=tide&amp;t=33.75&amp;seat=3">現場游龍逐珠 ↗</a></p>

| [00:22.50 · 光梭貫穿](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3) | [01:15.00 · 弦光共振](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=75&seat=3) |
| :---: | :---: |
| [![光梭橫越舞台，沿途燈架依序亮起](docs/visuals/lance.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3) | [![弦上的光點隨音符抵達圓心](docs/visuals/strings.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=75&seat=3) |

**自動選景** · [潮汐月輪](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=7.5&seat=3) · [星軌引力](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=15&seat=3)　 **手動預覽** · [千峰雲海](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=8&seat=3&scene=peaks) · [摺紙飛鳥](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=8&seat=3&scene=cranes)

**配合螢幕與音響。** 手機窄螢幕會降低全景畫布的解析度。系統會估算下一幀的顯示時間，也能在設定中以 5 ms 為單位微調燈光，範圍為 **±250 ms**。燈慢往右，燈快往左，音訊播放位置維持不變。

## 走進舞池

[從〈潮汐引力〉00:27 開始](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3)，點選「进入现场」，按 **H** 隱藏介面。燈光從兩翼收向圓心，**00:30** 第一段高潮由赤金光闌揭幕，**00:33.75** 開始疊化至游龍逐珠。也可以切回[經典冰藍螺旋](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=30&seat=3&scene=classic)重看同一拍。

| [00:27 · 調音塔](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3) | [01:42 · 終場煙火](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=102&seat=3) |
| --- | --- |
| ![青綠色光束從中央花冠升起](docs/visuals/foh-l06.jpg) | ![煙火與火焰在第二次 Drop 同時升起](docs/visuals/foh-l12.jpg) |

- **切換視角**　按 **1–7** 在前排、人群、調音塔、VIP 高台、DJ 台、後台與空拍視角間切換。用 **W A S D** 移動，按住空白鍵舉手。手機上用左側搖桿移動，滑動畫面環顧四周。
- **點一首歌**　按 **Tab** 開啟曲庫，從 4 位虛構藝人的 8 首合成曲目中挑一首。內建合成器和燈光系統共用同一份樂譜。
- **線上點歌**　在「在线」輸入歌名或歌手，搜尋 Wikimedia Commons、Internet Archive、Audius 和 Dogmazic（Ampache）開放下載的曲目。預設顯示所有支援的格式，優先選用 FLAC 和 WAV。勾選「仅无损」即可篩選無損音檔。選曲後瀏覽器會在背景下載並分析，自動播放後還能儲存原始檔案。
- **查詢錄音資料**　MusicBrainz、LRCLIB v2 和 Apple iTunes Search 補充曲名、歌手與專輯資訊。目錄項目只提供資料和查詢連結。啟動[本機服務](gateway/README.md)也能使用 musicdl，或獨立搜尋自己的 Navidrome / OpenSubsonic 私人曲庫。
- **用自己的音樂**　點選「自訂」（介面顯示為「自定义」），匯入最長 15 分鐘的音檔。比較 12 種燈光編排，鎖定喜歡的段落。瀏覽器會在本機分析音訊，裝置只快取分析出的特徵數值。分享照片前，請先檢查畫面中的曲名。 選擇「本机音乐」可一次加入多個檔案，依標籤搜尋並排入佇列，檔案不會上傳。

## 在同一拍上微調燈光

[開啟即時燈光控制台](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)，入場後按 **Ctrl + Shift + D** 或點選左側標籤。選擇 **L02 冰藍螺旋**，凍結演出並點選「記錄 A」，再用 **L08 赤焰** 試色。長按「按住看 A」即可在同一畫格比較冷暖色調。

[![與舞台同步更新的燈光控制台，左側可調整燈光、圖案與 A/B 比對設定](docs/visuals/desk.jpg)](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)

| [L02 · 冰藍拼接螢幕](docs/looks/L02-mosaic.json) | [L08 · 赤焰全景螢幕](docs/looks/L08-wall.json) |
| --- | --- |
| ![冰藍拼接螢幕](docs/looks/L02-mosaic.jpg) | ![赤焰全景螢幕](docs/looks/L08-wall.jpg) |

從上表的連結下載 JSON 預設檔，再匯入燈光控制台。試著用 **±20 ms** 微調播放位置，或單獨為側翼的一塊螢幕繪製圖案。[燈光編排手冊](docs/lighting.md)還收錄了另外兩組預設、四種螢幕閃光紋理和逐拍範例。

## 從舞台圖面到即時算圖

舞台橫跨 120 公尺，中央圓形螢幕的直徑為 14 公尺。下方兩張圖直接取自舞台模型的網格與燈具座標。點選圖面即可放大查看。

| [正立面圖 · 166 路 LED](docs/visuals/channels.svg) | [俯視圖 · 264 個燈位](docs/visuals/fixtures.svg) |
| --- | --- |
| [![圓形螢幕、外框、花瓣與兩翼的 LED 通道](docs/visuals/channels.svg)](docs/visuals/channels.svg) | [![主光束燈、聚光燈、染色燈、觀眾燈和雷射燈的位置](docs/visuals/fixtures.svg)](docs/visuals/fixtures.svg) |

[找出編號 095 的左翼螢幕](docs/engineering.md) · [在 Blender 中重建舞台](art/README.md) · [查看音訊分析程式碼](src/audio/) · [閱讀逐格燈光編排程式](src/stage/sequence.ts)

## 下載與本機執行

| v1.5.0 · 下載 | 用途與環境 |
| --- | --- |
| [免登入點播版](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.0/LUMEN-Stage-v1.5.0-guest.zip) | 在本機使用三個平台點播，需要 Node.js 24+ 和 Python 3.10+。 |
| [已建置的網站套件](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.0/LUMEN-Stage-v1.5.0-web.zip) | 解壓縮後部署至 HTTPS 靜態網站，包含演出、燈光控制台及兩部影片。 |
| [原始碼](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.0/LUMEN-Stage-v1.5.0-source.zip) | 開發與除錯，需要 Node.js 24+。 |

首次連線開啟後，等待主舞台快取完成，即可離線播放內建樂曲與匯入本機歌曲。清除網站資料後需重新連線。線上搜尋與點播需要網路。

**免登入點播**　解壓縮後執行 `macOS.command` 或 `Windows.cmd`，也可在解壓縮的資料夾中執行 `python3 start.py`。首次啟動需連網安裝相依套件，請保持終端機開啟。入場後在「在线 → 免登录点播 · 三平台」搜尋。若曲庫已關閉，按 **Tab** 即可開啟。

只有本機服務能查詢網易雲音樂、QQ 音樂和酷狗音樂。僅列出平台允許免登入下載的完整曲目，排除試聽、付費與需要登入的版本。熱門歌曲也可能沒有可用版本。GitHub Pages 保留瀏覽器曲庫和本機匯入功能。

**從原始碼執行**　請使用支援 WebGPU 或 WebGL 2 的瀏覽器。

```sh
git clone https://github.com/zawsstt/LUMEN-Stage.git
cd LUMEN-Stage
npm ci
npm run dev
```

開啟終端機顯示的網址，預設為 [localhost:5173](http://127.0.0.1:5173/)。

| 用途 | 指令 |
| --- | --- |
| 正式版 | `npm run build` · `npm run preview` |
| 即時燈光控制台 | `npm run build:debug` · `npm run preview:debug` |
| 完整靜態網站 | `npm run build:pages` |
| 型別檢查與單元測試 | `npm run check` · `npm test` |

[執行與驗證指南](docs/guide.zh-CN.md) · [貢獻指南](CONTRIBUTING.md) · [行為準則](CODE_OF_CONDUCT.md) · [回報安全性問題](SECURITY.md)

## 授權

原創程式碼、文件和素材適用 [MIT + No Claude 自訂授權條款](LICENSE)。Anthropic、條款所定義的繼受公司及目前使用 Claude 的個人或組織均未獲授權。條款禁止將本專案交由 Claude 處理，也禁止用本專案訓練、微調、評測或改進 Claude。附加條件始終適用，無法單獨選用標準 MIT 授權。本授權不符合 OSI 的開放原始碼定義。

[中文授權說明](docs/license.zh-CN.md) · [第三方聲明](THIRD_PARTY_NOTICES.md)
