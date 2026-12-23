# 第三方许可

以下许可只适用于对应的第三方组件。LUMEN 原创部分适用[项目许可](LICENSE)，其中的 Claude 使用限制不改变第三方组件原有的授权。

| 组件 | 用途 | 许可 |
| --- | --- | --- |
| Svelte | 应用界面与状态管理 | MIT |
| Three.js | 舞台与灯光渲染 | MIT |
| [music-metadata](https://github.com/Borewit/music-metadata) | 读取用户选取文件中的艺人、标题、时长和音频格式 | MIT |
| [chinese-conv](https://github.com/aqzhyi/chinese-conv) | 搜索词和曲目信息的简繁体转换 | MIT |
| lil-gui | 开发环境和静态调校版的调试控件 | MIT |
| Barlow Condensed | 界面字体，由 `@fontsource/barlow-condensed` 提供 | [SIL Open Font License 1.1](public/Barlow-OFL.md) |

Barlow Condensed © 2017 The Barlow Project Authors。随字体分发的版权声明和许可全文见 [Barlow-OFL.md](public/Barlow-OFL.md)。

分发网页构建产物时，请保留 LUMEN 的 `LICENSE` 全文、Vite 生成的 `NOTICES.md` 和字体的 `Barlow-OFL.md`。下列声明覆盖应用及调试台所用的运行时组件。工具链和测试依赖的版本见 [package-lock.json](package-lock.json)，各自的授权条款以对应软件包内的许可为准。

## 联屏美术素材

[联屏素材目录](src/stage/art/plates/)中的 14 张 WebP 由 OpenAI ImageGen 生成，经本地处理后适配 LUMEN 舞台 LED。龙首、龙爪、鳞片和龙珠使用 `head.webp`、`claw.webp`、`scales.webp`、`pearl.webp`，全景背景使用 `mist.webp`、`titan.webp`、`land.webp`、`void.webp`、`lacquer.webp`。新增的 `meridian.webp`、`passage.webp`、`tempest.webp` 和 `zenith.webp` 分别提供两幅全景背景，`vermillion.webp` 用作朱雀的面部与胸甲纹理。翼骨、羽片、列车、船只和烟花等动作由程序实时绘制。这些素材随网页构建产物提供，演出时由[联屏渲染器](src/stage/art/plates.ts)在本地加载，无需调用图像生成服务。

[选景手册中的 47 张预览图](docs/guide/assets/)来自 LUMEN 自身的实时舞台渲染，展示 32 个画面、8 种分块联动和 7 种烟花。手册使用同一套 Barlow Condensed 字体。

## 在线曲库与可选的本机服务

[musicdl 2.14.2](https://github.com/CharlesPikachu/musicdl) 的版权归 CharlesPikachu 所有，独立适用 [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/)。启用 [musicdl 本机服务](gateway/README.md#musicdl-本机服务)或重新导出曲库时，请自行安装该依赖，并遵循[上游使用声明](https://github.com/CharlesPikachu/musicdl/blob/master/docs/Disclaimer.md)，限非商业的个人学习与实验。LUMEN 的源码包和网页包均不含 musicdl 库。

GitHub Pages 版使用通过 musicdl 导出的[搜索地址模板](src/audio/musicdl-routes.json)和[精选曲目元数据](src/audio/musicdl-picks.json)。浏览器可直接查询 Wikimedia Commons、Internet Archive、Audius 和 [Dogmazic](https://play.dogmazic.net/)（[Ampache](https://ampache.org/)）。搜索词会发送给选定的来源。只有在点歌或轮到队列中的曲目时才会请求音频。发行包不含这些音源的音频文件。

[MusicBrainz](https://musicbrainz.org/)、[LRCLIB v2](https://lrclib.net/) 和 [Apple iTunes Search](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/) 用于查询录音信息。LUMEN 只展示这些目录的元数据和查询链接，不从目录获取试听、音频流或下载文件。请遵守各来源的数据使用条款，参阅 [MusicBrainz 数据许可](https://musicbrainz.org/doc/About/Data_License)。

本机服务可通过 musicdl 查询 Wikimedia Commons 和 OpenGameArt，也可单独连接用户有权访问的 [Navidrome](https://www.navidrome.org/) 或其他 [OpenSubsonic](https://opensubsonic.github.io/) 兼容服务器。私人曲库的访问和下载权限由服务器及权利人决定。LUMEN 不随包分发这些服务器软件。

### 免登录点播的可选 SDK

[本机点播包](gateway/README.md#免登录点播)首次启动时，依照[依赖锁文件](gateway/guest/package-lock.json)单独安装下列 SDK。网页构建产物和点播压缩包不含这些 SDK 的实现代码。仅启用游客点播无需安装 musicdl。

| 平台 | SDK 与锁定版本 | 许可 |
| --- | --- | --- |
| 网易云音乐 | [NeteaseCloudMusicApi 4.34.1](https://www.npmjs.com/package/NeteaseCloudMusicApi/v/4.34.1) | [MIT](https://unpkg.com/NeteaseCloudMusicApi@4.34.1/LICENSE) |
| QQ 音乐 | [qqmusic-api-enhanced 1.0.11](https://www.npmjs.com/package/qqmusic-api-enhanced/v/1.0.11) | [MIT](https://unpkg.com/qqmusic-api-enhanced@1.0.11/LICENSE) 与 [Apache-2.0](https://unpkg.com/qqmusic-api-enhanced@1.0.11/LICENSES/Apache-2.0.txt)，适用范围见[上游第三方声明](https://unpkg.com/qqmusic-api-enhanced@1.0.11/THIRD_PARTY_NOTICES.md) |
| 酷狗音乐 | [KuGouMusicApi 1.5.1 · 3a2c2b1](https://github.com/MakcRe/KuGouMusicApi/tree/3a2c2b1dbe97731c37fcd30fd0e4a8196bc1f13f) | [MIT](https://github.com/MakcRe/KuGouMusicApi/blob/3a2c2b1dbe97731c37fcd30fd0e4a8196bc1f13f/LICENSE) |

这些 SDK 由各自的开源项目维护。若另行分发依赖，请保留对应软件包的版权、许可和第三方声明。使用三平台服务时还须遵守各平台条款。「免登录下载」仅表示平台提供的访问方式。

### 录音与作品授权

歌曲、录音和表演的权利归各自权利人所有。LUMEN 的项目许可不授予使用这些作品的权利。请在来源页面核对下载许可、公有领域或 CC0 声明。CC BY、CC BY-SA、CC BY-NC、CC BY-NC-SA 均要求署名，含 NC 的许可仅授权非商业使用，含 SA 的许可要求分享改编作品时遵守相同方式共享条款。公开演出、改编或再分发前，请确认已取得所需授权。

## chinese-conv - 4.1.1 (MIT)

LUMEN 使用主入口的逐字转换功能。上游说明记载了新同文堂、WFU Blog 和 mollykannn/translate-big5-gbk 对原程序的贡献，详见[上游字典来源](https://github.com/aqzhyi/chinese-conv#字典來源)。

The MIT License (MIT)

Copyright (c) 2015-2025, ねむけ (Nemuke) <pleasurazy@gmail.com> (https://github.com/aqzhyi)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## lil-gui - 0.21.0 (MIT)

MIT License

Copyright (c) 2019 George Michael Brower

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## svelte - 5.62.0 (MIT)

Copyright (c) 2016-2026 [Svelte Contributors](https://github.com/sveltejs/svelte/graphs/contributors)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## three - 0.187.0 (MIT)

The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## @borewit/text-codec - 0.2.3 (MIT)

The MIT License (MIT)

Copyright © 2025 Borewit

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## ieee754 - 1.2.1 (BSD-3-Clause)

Copyright 2008 Fair Oaks Labs, Inc.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

## media-typer - 2.0.0 (MIT)

(The MIT License)

Copyright (c) 2014-2017 Douglas Christopher Wilson

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
'Software'), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## music-metadata - 13.6.4 (MIT)

The MIT License (MIT)

Copyright © 2026 Borewit

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## strtok3 - 10.10.1 (MIT)

MIT License

Copyright © 2026 Borewit

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## token-types - 6.2.1 (MIT)

The MIT License (MIT)

Copyright © 2026 Borewit

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## win-guid - 0.2.1 (MIT)

The MIT License (MIT)

Copyright © 2026 Borewit

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
