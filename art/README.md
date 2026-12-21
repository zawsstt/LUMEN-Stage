# LUMEN · 在 Blender 中重建舞台

![舞台装配视图](../docs/visuals/assembly.jpg)

## 从源码生成工程

网页运行所需的 [rig.glb](../public/rig.glb) 已随源码提供。只运行网页时可以跳过这一步。完整工程由下列脚本生成，构建需要本机 Chrome 或通过环境变量 `BROWSER_PATH` 指定 Chromium。Windows 可把命令中的 `blender` 替换为 `blender.exe`。

在项目根目录运行。以下命令会重新生成同名文件，手工改过的工程请先另存为。已安装 Node.js 24、项目依赖和 Blender 5.3 时，无需网络。如需用 Cycles 输出预览图，可在构建零件或装配的命令末尾加上 `-- --plate`。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python art/build_stage.py
node art/plot.mjs
node art/led-atlas.mjs
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python art/assemble.py
blender --background --disable-autoexec art/LUMEN-Stage.blend --python-exit-code 1 --python art/check_stage.py
```

`art/build_stage.py` 生成零件工程和网站 GLB。`art/plot.mjs` 提取网格、UV、灯位、关节、LED 调光数据和排练音轨，写入 `.qa/`。`art/led-atlas.mjs` 在独立的浏览器画布上仅绘制屏幕，保留 8 倍亮度余量。`art/assemble.py` 把素材装配为独立工程，使用材质节点和常量关键帧索引每一格，无需脚本驱动或外链文件。图集只进入 Blender 工程。舞台造型的参数源在 `src/stage/crown.ts` 和 `deck.ts`，对整台 .blend 的修改不会自动同步到网页。

## 排练时间线

用 Blender 5.3 打开 生成的 `art/LUMEN-Stage.blend`。工程采用米制，默认停在合屏的第 198 帧。按空格播放 7.5 秒排练，时间轴是《潮汐引力》26.25–33.75 秒。立体声 WAV 和 360 帧 LED 画面都已打包。实体模式用对象颜色显示各路亮度，材质预览或渲染模式可看到整套屏幕图案。按小键盘 0 进入当前相机，另有前后正投影、俯视和 DJ 近景相机。

| 帧 | 时间点 | 重点 |
| --- | --- | --- |
| 1 | 26.250 秒 | 军鼓逐渐加密 |
| 159 | 29.542 秒 | 两翼先向圆心收光 |
| 180 | 29.979 秒 | 38 路保留，主灯收束 |
| 181 | 30.000 秒 | Drop，166 路沿螺旋图案提亮 |
| 186 | 30.104 秒 | 底图保持，光带推向两翼，46 个摇头灯仍亮 |
| 198 | 30.354 秒 | 冰蓝色与金色细线跨屏流动 |
| 271 | 31.875 秒 | 进入下一小节 |

- **02 / Video** 中有 166 个独立对象，对象名称从 001 起，`webID` 从 0 起。每个对象保留两层 UV。`Local` 沿曲面或花瓣展开，`Panorama` 贯穿舞台正立面。用 Shader Editor 替换 LED 材质的自发光输入，就能试别的屏幕素材。批量改之前可将目标对象的材质独立化。
- **03 / LED contour** 保存有实际灯带的分片。**04 / Pan + tilt** 下的 Beam 和 Spot 分开存放。每个灯位含支架、镜筒、发光镜片和聚光灯。开关与亮度按 48 Hz 烘焙，机械姿态按 12 Hz 取样并插值。音频时钟和关键帧共用同一拍点。
- **05 / Touring PA** 是四组线阵，**06 / DJ** 是按演出动作摆放的 DJ 和打碟盘。隐藏 **07 / Reference cameras and light** 可移除摄影棚参考环境。
- LED 材质中的「Bus • 0     Film • 1」控制预览。1 读取内嵌图集，0 显示独立分片的动画颜色。图集按正投影视图烘焙，用来检查正面的接缝、颜色和节奏。单帧有效画面为 540 × 198，使用零输入音频电平配合原曲事件，重叠处以正面可见的屏为准。需要特写、调光、换歌或查看背面时，请用网页实时演出。体积光、天气、粒子、烟花和观众由 Three.js 实时计算。

## 修改零部件

`art/LUMEN.blend` 保存灯具、音箱、LED 箱体和 DJ 的独立网格。镜筒的局部原点在俯仰轴上，镜片距转轴 272 毫米。网页只载入 [rig.glb](../public/rig.glb)，根据机位切换远近模型并复用网格。保留网格名称、顶点色 `Albedo`、法线和各零件的局部坐标。网页的正 Y 为上，正 Z 指向观众，Blender 中相应为正 Z 和负 Y。

[从同一套数据重绘正立面和灯位图](../docs/engineering.md) · [返回 README](../README.md)
