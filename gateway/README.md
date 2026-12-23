# LUMEN 本机曲库

| 运行方式 | 可以搜索什么 | 需要安装什么 |
| --- | --- | --- |
| [免登录点播包](https://github.com/zawsstt/LUMEN-Stage/releases/latest) | 网易云音乐、QQ 音乐、酷狗音乐的免登录完整下载版本 | Python 3.10+、Node.js 24+（含 npm） |
| 源码版 musicdl | Wikimedia Commons 和 OpenGameArt | Python、musicdl，以及预构建网页或前端构建工具 |
| 源码版个人曲库 | 自己有下载权限的 Navidrome 或 OpenSubsonic 音乐库 | 在 musicdl 版中配置个人服务器 |

所有版本均保留「自定义」导入，文件只在浏览器内读取。[GitHub Pages](https://zawsstt.github.io/LUMEN-Stage/#library=online) 只提供静态网页，可直连公开音源和目录服务。三平台搜索需要在本机服务打开的页面上操作。

## 免登录点播

1. 从 [Releases](https://github.com/zawsstt/LUMEN-Stage/releases/latest) 下载文件名以 `-guest.zip` 结尾的压缩包，完整解压到有写入权限的文件夹。安装 [Python 3.10+](https://www.python.org/downloads/) 和 [Node.js 24+](https://nodejs.org/)。无需安装 musicdl。
2. macOS 双击 `macOS.command`，Windows 双击 `Windows.cmd`。也可在解压目录运行 `python3 start.py`，Windows 可用 `py -3 start.py`。首次运行会联网从 npm 与 GitHub 安装锁文件指定的依赖，禁用安装脚本。再次启动时会复用已安装的版本。
3. 保持终端开启，点击「进入现场」，在「在线 → 免登录点播 · 三平台」输入歌名或艺人。也可只选一个平台。点击歌曲后，浏览器下载、分析并自动播放。结束时，在终端按 **Ctrl+C**。

默认地址是 [本机在线曲库](http://127.0.0.1:8787/#library=online)。端口被占用时可运行 `python3 start.py --port 0`，以终端显示的地址为准。加 `--no-open` 可关闭自动打开浏览器的行为。若系统提示找不到 Python 或 Node.js，安装后重新打开终端，再运行启动命令。

### 音源与隐私

- 只尝试平台允许免登录下载的完整录音，长度为 45 秒至 15 分钟，文件上限为 160 MiB。可用格式取决于平台和地区。无损优先，勾选「仅无损」会隐藏其余版本。预览片段、需付费或登录的版本不会作为整曲播放。
- 三平台结果与歌名目录分开。目录中有曲名不代表平台提供免费文件。点「查找同版并播放」会按艺人、曲名和时长核对录音。若没有合适结果，请改用自己有权使用的本地文件。
- 选择「全部」时搜索词会发往三个平台。单选时只查询对应平台。平台可见请求和 IP 地址。遇到平台要求验证时，本机服务暂停向该平台发起新查询 10 分钟。成功或无结果的查询最多缓存 2 分钟。停止服务会释放内存中的搜索结果与临时下载票据。
- 不需要提供音乐平台登录信息。每次查询运行在独立进程和临时目录中。网页只获得曲目信息、作品页面及短期本机票据。请勿公开这些票据、把服务暴露到公网或在不可信设备上运行。请遵守各平台条款和录音授权，详见[第三方声明](../THIRD_PARTY_NOTICES.md)。

### 在源码目录启用三平台

使用下列命令构建完整站点并启动免登录服务。

```sh
npm ci
npm run build:pages
python3 gateway/launcher/start.py
```

若已有 `dist-pages/`，可直接执行最后一行。也可以使用以下两个命令自行安装锁定依赖并启动服务。

```sh
npm ci --prefix gateway/guest --ignore-scripts --no-fund --no-audit
python3 gateway/server.py --root dist-pages --guest-only
```

`--guest-only` 不加载 musicdl 或个人服务器配置。若已按下一节安装 musicdl，也可将此选项改为 `--guest`，在同一页面保留 musicdl 与已配置的个人曲库。

在完整源码目录执行 `python3 gateway/test_guest.py` 可离线检查接口、票据、进程隔离与打包规则，不需要安装 Python 第三方库或音乐 SDK。构建完整网页后，`python3 dev/guest-zip.py` 会根据项目版本在 `packages/` 下生成免登录点播包。压缩包只含网页、启动文件、声明和必要的服务代码，不含依赖目录、个人音乐和账户配置。

## musicdl 本机服务

[查看现场搜索和播放演示图](../docs/guide.zh-CN.md#从在线曲库点歌)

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

打开 [本机演出](http://127.0.0.1:8787/)。已有完整站点时还可以打开[本机调试台](http://127.0.0.1:8787/desk/)。在「在线」里搜索 `Chopin`、`electronic` 或 `Techno`，点击一首歌，浏览器将自动下载、分析并播放。默认展示支持的全部格式。勾选「仅无损」可只看 FLAC / WAV。同一录音的多个文件优先选无损版本，不进行转码。录音的实际质量和可用格式取决于来源，文件扩展名无法证明母带质量。

## 连接个人曲库

如果你已经在 [Navidrome](https://github.com/navidrome/navidrome) 里管理自己的音乐，可以用同一个搜索框点播原文件。此功能只在本机服务中启用。它也适用于支持 [OpenSubsonic API Key Authentication](https://opensubsonic.netlify.app/docs/extensions/apikeyauth/)、[search3](https://opensubsonic.netlify.app/docs/endpoints/search3/) 和 [download](https://opensubsonic.netlify.app/docs/endpoints/download/) 的兼容服务器。已用 Navidrome v0.66.0 验证中文搜索和 FLAC 原件下载。

1. 在 Navidrome 使用有权下载所需音乐的账户，打开「播放器」，创建名为 LUMEN 的播放器，复制界面生成的 API Key 并保存。建议为它分配专用账户，只开放所需的音乐库。
2. 按上面步骤准备依赖和网页文件。启动服务时设置 `LUMEN_NAVIDROME_URL` 和 `LUMEN_NAVIDROME_API_KEY`。地址应为服务器主页，可带部署子路径，例如 `https://music.example.org/collection/`。远程地址必须使用 HTTPS。只有回环地址可以使用 HTTP。
3. 打开[本机现场](http://127.0.0.1:8787/#library=online)，在输入歌名或艺人前先将来源切换到 **Navidrome**。点击曲名会下载原文件，服务器不允许下载时无法取回。点击来源链接会打开曲库主页，可能需要单独登录。

以下 Bash 命令会隐藏密钥输入，退出服务后自动清除子 Shell 中的配置。地址请换成自己的服务器地址。

```bash
(
  export LUMEN_NAVIDROME_URL='http://127.0.0.1:4533'
  read -r -s -p 'Navidrome API Key > ' LUMEN_NAVIDROME_API_KEY
  printf '\n'
  export LUMEN_NAVIDROME_API_KEY
  python gateway/server.py
)
```

PowerShell 7.1 或更新版本也可以隐藏输入。

```powershell
$env:LUMEN_NAVIDROME_URL = 'http://127.0.0.1:4533'
$env:LUMEN_NAVIDROME_API_KEY = Read-Host 'Navidrome API Key' -MaskInput
try { python gateway/server.py }
finally {
    Remove-Item Env:LUMEN_NAVIDROME_API_KEY
    Remove-Item Env:LUMEN_NAVIDROME_URL
}
```

个人搜索词只发送给配置的服务器，失败时不会转交公开音源。播放器密钥保留在本机服务进程内，网页只收到曲目信息和临时下载票据。OpenSubsonic 的密钥随接口查询参数传输，请将服务器和反向代理设为不记录这些参数。不要在网页代码、仓库或问题报告中粘贴密钥。无需继续使用时，可在 Navidrome 的播放器设置中撤销密钥，然后移除这两个环境变量并重启本机服务。

## musicdl 与个人曲库的使用范围

- [musicdl 2.14.2](https://github.com/CharlesPikachu/musicdl) 是通过 pip 独立安装的可选依赖。其版权归原作者 CharlesPikachu 所有，适用 [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/)。请遵循[上游声明](https://github.com/CharlesPikachu/musicdl/blob/master/docs/Disclaimer.md)，限非商业的个人学习与实验，不随项目打包分发该库。
- musicdl 仅查询公开提供原始下载且标注公有领域、CC0、CC BY 或 CC BY-SA 的作品。许可来自各作品页面，使用前请核对署名、相同方式共享等具体要求。项目许可不授予录音或歌曲的权利。
- 搜索时会向对应来源发送关键词。只有选中歌曲时才会请求音频。本机服务不接受浏览器提交的登录凭据、音频上传或任意 URL。本机上的其他应用也可能访问回环服务，请只在可信设备上运行。不要向外网暴露此服务。
- 服务仅监听回环地址，默认端口 8787，可通过 `--port` 变更。只接受同源请求。音频地址由本机短期随机票据引用，最多保留 512 条、15 分钟。票据过期时，播放器会在本机重新查询，只有曲目、作者、许可和文件规格都匹配时才会重试下载。服务不写入搜索日志或长期存储下载文件。来源未提供文件长度时，会在回复前临时缓冲文件并检查体积，传输结束后清除。
- 已知时长超过 15 分钟、超过 160 MiB 或不支持的音频会被过滤。未知时长由浏览器在解码时检查。若某个来源临时不可用，可更换音源或自行导入。

## 更新精选与验证

在上述独立环境中执行下列命令。模板由两个原生客户端的搜索规则生成。精选使用固定的 Commons 作品编号，只导出可供浏览器读取的元数据、来源和原文件地址。发布前应先复查曲名、许可与可访问性。

```sh
python gateway/export_routes.py > routes.json
python gateway/server.py --export catalog.json
python gateway/test_gateway.py
```

与 [musicdl-routes.json](../src/audio/musicdl-routes.json) 和 [musicdl-picks.json](../src/audio/musicdl-picks.json) 比较后再更新项目中的文件。测试使用本机 OpenSubsonic 测试服务、模拟的公开音源响应和真实 musicdl 解析器，不需要连接公网或个人曲库。
