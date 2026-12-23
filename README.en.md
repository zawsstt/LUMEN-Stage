<p align="center">
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?lang=en"><img src="docs/visuals/launch.jpg" width="100%" alt="LUMEN Electronic Music Festival · Play Drop Your Signal, the 60-second film"></a>
</p>

<p align="center">
  <strong><a href="https://zawsstt.github.io/LUMEN-Stage/film/?lang=en">▶ Watch the film · 01:00</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/">Enter the show ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/#library=online">Online library ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&amp;t=27&amp;seat=3">Open the lighting desk ↗</a></strong>
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <b>English</b> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

<h1 align="center">LUMEN · Electronic Music Festival</h1>

<p align="center">Drag a track into your browser, take your place at the mixing tower, and watch the first kick light up the stage.</p>

<p align="center">
  <a href="https://github.com/zawsstt/LUMEN-Stage/releases/latest"><img alt="Release v1.2.0" src="https://img.shields.io/badge/release-v1.2.0-167c77?style=flat-square"></a>
  <img alt="Three.js r187" src="https://img.shields.io/badge/Three.js-r187-202833?style=flat-square">
  <img alt="Svelte 5" src="https://img.shields.io/badge/Svelte-5-cd4723?style=flat-square">
  <img alt="WebGPU / WebGL 2" src="https://img.shields.io/badge/WebGPU-WebGL%202-315d96?style=flat-square">
  <a href="LICENSE"><img alt="MIT + No Claude" src="https://img.shields.io/badge/license-MIT%20%2B%20No%20Claude-714c9b?style=flat-square"></a>
</p>

> The show and the film contain bright lights and rapid flashes. You can turn on Reduce flashes (减少闪烁) before entering. Once inside, you can also enable Reduce motion (减少动态).

## Step onto the dance floor

[Start “Tide” (潮汐引力) at 00:27](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3), click **进入现场** to enter, then press **H** to hide the controls. Over the next three seconds, the lights draw inward from the wings. When the kick hits, an ice-blue spiral sweeps through the petals and out across all three tiers of the wing screens.

| [00:27 · Front of house](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3) | [01:42 · Finale fireworks](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=102&seat=3) |
| --- | --- |
| ![Teal beams rise from the central flower](docs/visuals/foh-l06.jpg) | ![Fireworks and flames rise together on the second drop](docs/visuals/foh-l12.jpg) |

- **Change your view.** Press **1–7** to jump to the front row, the crowd, the mixing tower, the VIP platform, the DJ booth, backstage, or a drone view. Move with **W A S D** and hold **Space** to raise your hands. On mobile, use the left joystick to move and swipe to look around.
- **Pick a track.** Press **Tab** to browse eight synthesized tracks by four fictional artists. The built-in synthesizer and the lights follow the same score.
- **Search online.** Open **在线** (Online) to find downloadable tracks by title or artist on Wikimedia Commons, Internet Archive, Audius, and Dogmazic (Ampache). All supported formats appear by default, with FLAC and WAV preferred. Select **仅无损** for lossless files only. Choose a track to download and analyze it in the background. Once playback starts, you can save the original file.
- **Look up recordings.** MusicBrainz, LRCLIB v2, and Apple iTunes Search supply catalog entries with metadata and links to learn more. The [optional local gateway](gateway/README.md) lets you use musicdl or search your private Navidrome / OpenSubsonic library separately.
- **Bring your own music.** Select **自定义** (Custom) to import up to 15 minutes of audio. Compare 12 lighting arrangements and lock in your favorite sections. Your browser analyzes the audio locally and caches only the numerical features it extracts. Check the track title in the frame before sharing a photo. Choose **本机音乐** to select multiple files, search by their tags and queue tracks without uploading them.

## Compare lighting on the same beat

[Open the live lighting desk](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3). After entering, press **Ctrl + Shift + D** or click the tab on the left. Select **L02 Ice Blue Spiral**, freeze the show (冻结演出), and save a reference (记录 A). Choose **L08 Red Flame** and preview its palette (试色). Hold **按住看 A** to compare the warm and cool colors on the same frame.

[![Live stage preview with lighting, pattern, and A/B comparison controls on the left](docs/visuals/desk.jpg)](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)

| [L02 · Ice Blue Mosaic](docs/looks/L02-mosaic.json) | [L08 · Red Flame Panorama](docs/looks/L08-wall.json) |
| --- | --- |
| ![An ice-blue mosaic across the stage screens](docs/looks/L02-mosaic.jpg) | ![A single red flame pattern spans the entire video wall](docs/looks/L08-wall.jpg) |

Download either JSON preset linked above and import it into the desk. Use **±20 ms** to step forward or back, or paint a pattern on a single wing panel. The [lighting guide](docs/lighting.md) includes two more presets, four screen flash textures, and beat-by-beat examples.

## From stage plans to real-time rendering

The stage spans 120 meters, with a 14-meter circular screen at its center. Both drawings use the actual stage mesh and fixture coordinates. Click either drawing to enlarge it.

| [Front elevation · 166 LED channels](docs/visuals/channels.svg) | [Overhead plan · 264 fixtures](docs/visuals/fixtures.svg) |
| --- | --- |
| [![LED channels for the circular screen, rim, petals, and wings](docs/visuals/channels.svg)](docs/visuals/channels.svg) | [![Positions of beams, spots, washes, blinders, and lasers](docs/visuals/fixtures.svg)](docs/visuals/fixtures.svg) |

[Find wing panel 095](docs/engineering.md) · [Rebuild the stage in Blender](art/README.md) · [Explore the audio analysis code](src/audio/) · [Read the frame-by-frame sequencer](src/stage/sequence.ts)

## Run locally

Use Node.js 24 or later and a browser with WebGPU or WebGL 2 support. You can also download the [source code](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.2.0/LUMEN-Stage-v1.2.0-source.zip) or the [prebuilt site](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.2.0/LUMEN-Stage-v1.2.0-web.zip) for v1.2.0.

```sh
git clone https://github.com/zawsstt/LUMEN-Stage.git
cd LUMEN-Stage
npm ci
npm run dev
```

Open the URL printed in your terminal. The default is [localhost:5173](http://127.0.0.1:5173/).

| Task | Commands |
| --- | --- |
| Production build | `npm run build` · `npm run preview` |
| Live lighting desk | `npm run build:debug` · `npm run preview:debug` |
| Full static site | `npm run build:pages` |
| Type checks and unit tests | `npm run check` · `npm test` |

[Setup and testing guide](docs/guide.zh-CN.md) · [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Report a security issue](SECURITY.md)

## License

The original code, documentation, and assets are covered by the [custom MIT + No Claude license](LICENSE). It grants no rights to Anthropic, corporate successors as defined in the license, or current Claude users. It prohibits submitting the project to Claude for processing or using it to train, fine-tune, evaluate, or improve Claude. The additional conditions always apply. There is no separate grant under the standard MIT License. This license does not meet the OSI Open Source Definition.

[License summary in Chinese](docs/license.zh-CN.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)
