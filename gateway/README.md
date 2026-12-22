# musicdl 本机曲库

这是一个可选的本机服务。启动后，在「现场曲库 → 在线」中选择 **musicdl · 本机**，搜索框会通过 Python 调用 [musicdl](https://github.com/CharlesPikachu/musicdl) 的 Wikimedia Commons 和 OpenGameArt 客户端。自定义导入仍然只在浏览器中处理。

GitHub Pages 只能托管静态文件。未运行此服务时，线上版仍可使用浏览器支持的公开音源、预先生成的 musicdl 精选曲目和自定义导入。

[查看现场搜索和播放演示图](../docs/guide.zh-CN.md#从在线曲库点歌)

## 启动

建议使用 Python 3.12、Node.js 24 或更高版本的 Node.js。在仓库根目录运行以下命令。

```sh
python3 -m venv ../lumen-music-env
source ../lumen-music-env/bin/activate
python -m pip install -r gateway/requirements.txt
npm ci
npm run build
python gateway/server.py
```

在 Windows PowerShell 中，用 `..\lumen-music-env\Scripts\Activate.ps1` 激活环境。若已有完整静态站点，也可以跳过 npm 步骤，运行 `python gateway/server.py --root dist-pages`，或将路径换成网页部署包的解压目录。

打开 [本机演出](http://127.0.0.1:8787/)。已有完整站点时还可以打开[本机调试台](http://127.0.0.1:8787/desk/)。在「在线」里搜索 `Chopin`、`electronic` 或 `Techno`，点击一首歌，浏览器将自动下载、分析并播放。默认只展示 FLAC / WAV，关闭「仅无损」后也会展示支持的有损格式。同一录音的多个文件优先选无损版本，不进行转码。录音的实际质量和可用格式取决于来源，文件扩展名无法证明母带质量。

## 使用范围

- [musicdl 2.14.2](https://github.com/CharlesPikachu/musicdl) 是通过 pip 独立安装的可选依赖。其版权归原作者 CharlesPikachu 所有，适用 [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/)。请遵循[上游声明](https://github.com/CharlesPikachu/musicdl/blob/master/docs/Disclaimer.md)，限非商业的个人学习与实验，不随项目打包分发该库。
- 仅查询公开提供原始下载且标注公有领域、CC0、CC BY 或 CC BY-SA 的作品。许可来自各作品页面，使用前请核对署名、相同方式共享等具体要求。项目许可不授予录音或歌曲的权利。
- 搜索时会向对应来源发送关键词。只有选中歌曲时才会请求音频。本站没有用户账户，不接收登录凭据、音频上传或任意 URL。不要向外网暴露此服务。
- 服务仅监听回环地址，默认端口 8787，可通过 `--port` 变更。只接受同源请求。音频地址由本机短期随机票据引用，最多保留 512 条、15 分钟。票据过期时，播放器会在本机重新查询，只有曲目、作者、许可和文件规格都匹配时才会重试下载。服务不保留搜索日志、搜索历史或下载文件。来源未提供文件长度时，会在回复前临时缓冲文件并检查体积，传输结束后清除。
- 已知时长超过 15 分钟、超过 160 MiB 或不支持的音频会被过滤。未知时长由浏览器在解码时检查。若某个来源临时不可用，可更换音源或自行导入。

## 更新精选与验证

在上述独立环境中执行下列命令。模板由两个原生客户端的搜索规则生成。精选使用固定的 Commons 作品编号，只导出可供浏览器读取的元数据、来源和原文件地址。发布前应先复查曲名、许可与可访问性。

```sh
python gateway/export_routes.py > routes.json
python gateway/server.py --export catalog.json
python gateway/test_gateway.py
```

与 [musicdl-routes.json](../src/audio/musicdl-routes.json) 和 [musicdl-picks.json](../src/audio/musicdl-picks.json) 比较后再更新项目中的文件。测试使用模拟的上游响应和真实 musicdl 解析器，不需要联网。
