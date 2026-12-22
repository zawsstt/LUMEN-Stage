# 第三方许可

以下许可只适用于对应的第三方组件。LUMEN 原创部分适用[项目许可](LICENSE)，其中的 Claude 使用限制不改变第三方组件原有的授权。

| 组件 | 用途 | 许可 |
| --- | --- | --- |
| Svelte | 应用界面与状态管理 | MIT |
| Three.js | 舞台与灯光渲染 | MIT |
| lil-gui | 开发环境和静态调校版的调试控件 | MIT |
| Barlow Condensed | 界面字体，由 `@fontsource/barlow-condensed` 提供 | [SIL Open Font License 1.1](public/Barlow-OFL.md) |

Barlow Condensed © 2017 The Barlow Project Authors。随字体分发的版权声明和许可全文见 [Barlow-OFL.md](public/Barlow-OFL.md)。

分发网页构建产物时，请保留 LUMEN 的 `LICENSE` 全文、Vite 生成的 `NOTICES.md` 和字体的 `Barlow-OFL.md`。下列声明覆盖应用及调试台所用的运行时组件。工具链和测试依赖的版本见 [package-lock.json](package-lock.json)，各自的授权条款以对应软件包内的许可为准。

## 在线曲库与可选的 musicdl 服务

[musicdl 2.14.2](https://github.com/CharlesPikachu/musicdl) 的版权归 CharlesPikachu 所有，独立适用 [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/)。使用 [Python 本机服务](gateway/README.md)或重新导出曲库时，请自行安装该依赖，并遵循[上游使用声明](https://github.com/CharlesPikachu/musicdl/blob/master/docs/Disclaimer.md)，限非商业的个人学习与实验。LUMEN 的源码包和网页包均不含 musicdl 库。

GitHub Pages 版使用通过 musicdl 导出的[搜索地址模板](src/audio/musicdl-routes.json)和[精选曲目元数据](src/audio/musicdl-picks.json)。浏览器可直接查询 Wikimedia Commons、Internet Archive 和 Audius。本机服务另可通过 musicdl 查询 Wikimedia Commons 和 OpenGameArt。搜索关键词会发送给所选来源，选曲后才请求音频。LUMEN 的发行包不分发这些来源的音频文件。

歌曲、录音和表演的权利归各自权利人所有。LUMEN 的项目许可不授予使用这些作品的权利。请查看曲目所链接的来源页面，核对下载许可、公有领域或 CC0 声明，以及 CC BY、CC BY-SA 等许可下的署名和相同方式共享要求。公开演出、改编或再分发前，请确认已取得所需授权。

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
