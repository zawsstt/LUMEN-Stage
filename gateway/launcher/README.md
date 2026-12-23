# LUMEN Stage · 免登录点播版

本包包含已构建的演出、调试台和本机服务。请先安装 [Python 3.10 或更高版本](https://www.python.org/downloads/) 和 [Node.js 24 或更高版本（含 npm）](https://nodejs.org/)，然后将整个 ZIP 解压到可写入的文件夹。无需安装 Python 第三方库。

- macOS 双击 macOS.command。若系统不直接运行，在解压目录打开终端，执行 python3 start.py。
- Windows 双击 Windows.cmd，也可以在解压目录执行 py -3 start.py。
- Linux 在解压目录执行 python3 start.py。

首次启动需要联网，从 npm 和 GitHub 安装锁定的依赖，安装脚本已禁用。之后会复用依赖。保持终端开启，在浏览器点击「进入现场」，从「在线 → 免登录点播 · 三平台」选择平台再输入歌名或艺人。遇到端口冲突可运行 python3 start.py --port 0。只想复制地址可加 --no-open。结束演出时在终端按 Ctrl+C。

离线演出前，请先联网完成首次启动，保留整个解压目录。之后可在断网状态下再次启动，使用内置曲目或「自定义」导入本地音频。请提前备好音乐文件。在线搜索和下载仍需联网。删除已安装的依赖或升级 Node.js 主版本后，需要联网重新安装依赖。

搜索词发给选中的平台。仅提供平台允许匿名下载的完整版本，可能因地区、授权或服务状态而没有结果。不要输入账户、Cookie 或密钥。此服务只监听 127.0.0.1，请只在可信设备上使用，不要通过代理对外公开。搜索和音频地址仅暂存于内存。本机导入的文件不上传。请遵守平台条款及录音授权。演出包含强光与闪烁。

[项目文档](https://github.com/zawsstt/LUMEN-Stage/blob/main/gateway/README.md) · [项目许可](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
