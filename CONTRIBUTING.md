# 参与 LUMEN

提交前请先阅读[完整许可](LICENSE)和[行为准则](CODE_OF_CONDUCT.md)。提交贡献时，请确保你有权提供相关代码、文档或素材，并同意将原创贡献按同一份 MIT + No Claude 自定义许可分发。不要把项目、提交内容或日志交给 Claude 处理。

## 复现与验证

1. 用 Node.js 24 或更高版本运行 `npm ci` 和 `npm run dev`。新建一个分支，每次集中处理一项改动。
2. 调整灯光时，请记录曲目、秒数、机位、Look 和是否启用「减少闪烁」。例如，可用 `#track=tide&t=27&seat=3` 重现第一次 Drop 前的三秒。
3. 提交前运行 `npm run check`、`npm test`、`npm run build` 和 `npm run build:debug`。如改动交互，再用本机 Chrome 运行 `npm run test:browser`。
4. 如果调整了灯位、LED 地址或舞台形状，请依照[重绘步骤](docs/engineering.md)更新图纸，并检查调试台的编号。改变节拍识别时，可用 `npm run test:mix` 比对已知鼓点。

## 提交变更

说明用户能观察到的变化、复现方法和实际运行过的测试。画面改动请在相同机位、时间和画质下提供前后对照。注明是否含强光或快速闪烁，优先使用静帧。

请仅使用可公开分发的输入。不要提交个人歌曲、私有工程、原始日志、环境文件和测试输出。新增第三方素材时，请补上来源、许可证及必要的署名，更新[第三方声明](THIRD_PARTY_NOTICES.md)。

安全或隐私问题请遵循[安全报告说明](SECURITY.md)。
