# LUMEN · 屏幕与灯光编排

**演出和录像含强光与快速闪烁。** 实时演出可在入口和现场设置里开启「减少闪烁」。文中的图片均为静帧。

[导入编排](#导入歌曲的舞台编排) · [全部画面](#二十幅全景与十二套图案) · [分块联动](#八种分块联动) · [烟花时间表](#七种烟花) · [首批七景](#七套联屏画面) · [逐拍看演出](#从第一声底鼓开始) · [设备校准](#校准灯光提前量) · [选景优先级](#自动选景与手动覆盖) · [调试台](#单独搭配颜色与图案) · [实现与验证](#地址与实现)

## 导入歌曲的舞台编排

[打开自定义演出](https://zawsstt.github.io/LUMEN-Stage/#library=custom&seat=3)，进入现场并选歌。分析结束后，「舞台编排」会显示这首歌的自动选择。想听同一段在不同编排下的效果，选中波形下方的段落，切换编排，再点「从这段开始」。

| 编排 | 主歌与间奏 | 蓄势与高潮 |
| --- | --- | --- |
| 联屏 | 一幅全景通常保持一个完整乐句，灯架回应演奏声部 | 保持主体可读，让花瓣或两翼接拍 |
| 均衡 | 主歌用全景，开场和收尾给分区灯光留空间 | 先扫灯，接近强拍再让动态图形入场 |
| 扫灯 | 经典灯带和摇头灯带动现场，低频回归时成对向外追光 | 动态几何连续运转，连续短高潮可沿用同一个主体。烟花展开时给天空留出空间 |

自动判断会看每秒的底鼓密度、连击是否稳定、停顿后是否连续回鼓、军鼓与踩镲的活动、分段能量和速度。即使节拍器把一首快歌读成半速，短时间内的连续强拍仍然有效。歌名、艺人和文件名不参与判断。风格介于两类之间时，可以直接点选上表中的编排。这项选择只作用于当前导入，换配色时保留，导入新歌时回到自动。

在扫灯和均衡编排中，动态几何退出前会检查交界附近的鼓点、旋律和手动标记。如果高潮后留有空拍，几何图形会跨过底图换色点，再用最多两拍淡出。遇到下一次明确起音或已固定的乐段时，保留原来的切换点。

强拍有两种作用。鼓组在短暂停顿后重新进入时，追光会从中间向外扫，随后平滑交回当前编排。只有已启用烟花的高潮点才会升空。半速网格上，若一路安静到候选拍之后才出现成串低音和明确起音，自动标记会跟到实际起音。仍可拖动标记手动校准。减少动态或减少闪烁时，额外的追光响应关闭。

已固定的段落、指定主题、区域内容和调试台的手动控制优先。八首内置曲继续使用已排好的时间表。实现见[节奏分析](../src/engine/drive.ts)、[选景](../src/engine/phrases.ts)与[灯具编排](../src/stage/sequence.ts)。

## 二十幅全景与十二套图案

| 实录 | 从哪一刻看起 |
| --- | --- |
| [分块联动与烟花 · 41.25 秒](https://zawsstt.github.io/LUMEN-Stage/film/?v=stage&lang=zh-CN) | [00:08.75](https://zawsstt.github.io/LUMEN-Stage/film/?v=stage&t=8.75&lang=zh-CN) 看烟花升空和三排接力。[00:22.50](https://zawsstt.github.io/LUMEN-Stage/film/?v=stage&t=22.5&lang=zh-CN) 看两翼汇聚，随后转入左右应答。 |
| [12 套高潮图案 · 90 秒](https://zawsstt.github.io/LUMEN-Stage/film/?v=patterns&lang=zh-CN) | 每章 16 拍。试试 [00:37.50 的音浪山脊](https://zawsstt.github.io/LUMEN-Stage/film/?v=patterns&t=37.5&lang=zh-CN)和 [01:15 的竞速天际](https://zawsstt.github.io/LUMEN-Stage/film/?v=patterns&t=75&lang=zh-CN)。 |

点章节后，播放器底部的「进入现场」和「灯光调试台」均会定位到对应章节的起点。动态图案的入口会指定同一画面、全景同屏和 16 拍时长。想单独比较分块方式，入场后只改「分块联动」即可。

[打开现场选景手册](https://zawsstt.github.io/LUMEN-Stage/guide/?lang=zh-CN)后，按曲目浏览 8 首歌里的 85 个现场片段。点选带烟花标记的片段会提前 2.5 秒入场。切到「自选搭配」可从 32 个画面、整屏或 8 种分块联动、3 档时长中选择，组合出 864 种设置。手册用静帧展示画面风格，点入场按钮看实际演出，也能复制链接分享同一拍位。

从同一机位和拍位比较每幅画面。上面五排将一个完整场景铺在所有屏幕上，下面三排让第二路图案进入不同的翼屏或花瓣。点击名称即可在现场打开。

| 组别 | 01 | 02 | 03 | 04 |
| --- | --- | --- | --- | --- |
| 东方 | [游龙逐珠](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=dragon&length=32&relay=wall) | [千峰云海](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=peaks&length=32&relay=wall) | [折纸飞鸟](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=cranes&length=32&relay=wall) | [朱雀振翅](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=phoenix&length=32&relay=wall) |
| 海洋 | [潮汐月轮](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=moon&length=32&relay=wall) | [深海浮灯](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=jelly&length=32&relay=wall) | [碧海飞翼](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=manta&length=32&relay=wall) | [月港千帆](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=harbor&length=32&relay=wall) |
| 天象 | [星轨引力](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=orbit&length=32&relay=wall) | [鎏金浑仪](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=armillary&length=32&relay=wall) | [雪境极光](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=aurora&length=32&relay=wall) | [星际航标](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=voyager&length=32&relay=wall) |
| 远行 | [霓城夜航](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=city&length=32&relay=wall) | [沙海星门](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=dunes&length=32&relay=wall) | [云海列车](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=rail&length=32&relay=wall) | [光梭贯穿](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=lance&length=32&relay=wall) |
| 元素 | [弦光共振](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=strings&length=32&relay=wall) | [琉璃花信](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=bloom&length=32&relay=wall) | [风暴之眼](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=storm&length=32&relay=wall) | [熔岩铸星](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=caldera&length=32&relay=wall) |
| 金属与折面 | [赤金光阑](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=shutter&length=32&relay=answer) | [铜铸鳞甲](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=scales&length=32&relay=rows) | [折面风帆](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=sails&length=32&relay=iris) | [流银潮汐](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=mercury&length=32&relay=ripple) |
| 空间与波形 | [琉璃回廊](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=lenses&length=32&relay=converge) | [音浪山脊](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=ridges&length=32&relay=shuttle) | [悬城投影](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=skyline&length=32&relay=braid) | [极夜隧道](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=tunnel&length=32&relay=echo) |
| 色彩与速度 | [磁极列阵](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=poles&length=32&relay=answer) | [分光晶栅](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=spectrum&length=32&relay=rows) | [竞速天际](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=speedway&length=32&relay=iris) | [星棱矩阵](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=crystals&length=32&relay=ripple) |

内置曲按曲库顺序播放，前十二次主图案各不相同。本地导入和在线点播共用另一组编排。新曲首次排演时，系统会给每个高潮乐句分配主图案，每轮十二套用完后再重排。暂停、跳转和重播同一编排都会保留原来的选择。最近 128 个编排只在当前页面记忆，刷新后重新开始。短促的分块回应可提前引用其中的图案。

## 八种分块联动

用同一套「赤金光阑」试听不同分区。圆屏始终保留主画面，花瓣和两翼可以显示第二路内容。要把画面完整铺回整座舞台，选[全景同屏](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=wall)。

| 联动方式 | 观众席能看到的动作 |
| --- | --- |
| [左右应答](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=answer) | 底鼓选定一侧，另一侧用军鼓和切分音回应。 |
| [三排接力](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=rows) | 上下三排分开接拍，另一翼按小节错开一排。 |
| [花瓣开合](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=iris) | 相对的两组花瓣同时旋转，内外层交替接管亮纹。 |
| [圆心扩散](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=ripple) | 从圆心越过花瓣，向最外侧的翼屏传递。 |
| [两翼汇聚](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=converge) | 左右翼尖同时启动，亮纹沿灯带向内会合。 |
| [穿屏追光](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=shuttle) | 光头沿舞台宽度往返，三排略微错开。 |
| [交错编织](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=braid) | 上下两道斜纹逆向穿行，交叉处亮起第二幅图案。 |
| [分区回声](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=echo) | 四组相邻屏依次响应，保留上一组亮度的短尾。 |

## 七种烟花

[![冠形烟花从舞台中间向两翼错开绽放，圆屏保留夜航画面](visuals/crown.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=102&seat=3)

点击曲名从起爆前约 2.5 秒进入。每首歌的主烟花有独立造型，留有足够时间时，16 拍后再放一枚不同造型的单发烟花。《光的半径》保留安静的天空。

| 曲名 | 起爆位置 | 主烟花 |
| --- | ---: | --- |
| [潮汐引力](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=102.500&seat=3) | 1:45.00 | 金冠 · 两层长短不同的金红光线 |
| [Halide](https://zawsstt.github.io/LUMEN-Stage/#track=halide&t=52.357&seat=3) | 0:54.86 | 扇面 · 从低处向两侧依次展开 |
| [落日航线](https://zawsstt.github.io/LUMEN-Stage/#track=amber&t=101.284&seat=3) | 1:43.78 | 垂柳 · 长尾下垂 |
| [Prism Shift](https://zawsstt.github.io/LUMEN-Stage/#track=prism&t=88.929&seat=3) | 1:31.43 | 双环 · 两个带倾角的交圈 |
| [夜航漂流](https://zawsstt.github.io/LUMEN-Stage/#track=drift&t=60.451&seat=3) | 1:02.95 | 分裂 · 主枝先飞出，再爆出子星 |
| [Sector 09](https://zawsstt.github.io/LUMEN-Stage/#track=nine&t=96.324&seat=3) | 1:38.82 | 棕榈 · 七束上扬的弧线 |
| [Ignition](https://zawsstt.github.io/LUMEN-Stage/#track=ignition&t=84.773&seat=3) | 1:27.27 | 牡丹 · 双层球形星点 |

导入歌曲仍按分析置信度、阈值和标记决定是否放烟花。可以在自定义时间线上单独关闭某个节点。遇到紧邻的下一次起爆，系统会缩短升空和余焰时间，取消容不下的回声。调试台连续触发齐射可以轮看不同造型。

## 七套联屏画面

[▶ 手机观看七景联屏](https://zawsstt.github.io/LUMEN-Stage/film/?v=led&lang=zh-CN)　·　[光梭 00:07.5](https://zawsstt.github.io/LUMEN-Stage/film/?v=led&lang=zh-CN&t=7.5)　·　[星轨 00:22.5](https://zawsstt.github.io/LUMEN-Stage/film/?v=led&lang=zh-CN&t=22.5)　·　[天灯 00:30.0](https://zawsstt.github.io/LUMEN-Stage/film/?v=led&lang=zh-CN&t=30)

短片按主题依次展示映射前的完整联屏画布，每段 7.5 秒，配乐来自《潮汐引力》。下方的舞台图片展示映射结果，点击图片可进入对应演出乐句。短片与现场的编排顺序不同。

[![游龙逐珠，龙首和明珠经过舞台中央，龙身延伸至翼屏](visuals/dragon.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=33.75&seat=3)

**游龙逐珠**　点击上图，从《潮汐引力》00:33.75 开始看。明珠沿独立的弧线前行，龙首追向圆屏，颈部的转向沿脊背传到尾端。[直接看 00:37.50 的构图](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=37.5&seat=3)

| 潮汐月轮 · 浪花沿弧线落下，月光在水面散开 | 星轨引力 · 轨道越靠近中心，碎片绕行越快 |
| --- | --- |
| [![潮汐月轮](visuals/moon.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=7.5&seat=3) | [![星轨引力](visuals/orbit.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=15&seat=3) |
| **光梭贯穿** · 灯架沿途接力，梭尖经过后光环继续扩散 | **弦光共振** · 三组光点分别对应旋律、军鼓和底鼓 |
| [![光梭贯穿](visuals/lance.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3) | [![弦光共振](visuals/strings.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=75&seat=3) |
| **千峰云海** · 天灯分层升空，鸟群掠过山脊 | **折纸飞鸟** · 领鸟侧倾展翼，折痕依次反光 |
| [![手动选景，千峰云海](visuals/peaks.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=11.25&seat=3&scene=peaks) | [![手动选景，折纸飞鸟](visuals/cranes.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=11.25&seat=3&scene=cranes) |

图片链接均从 3 号调音塔进入网页版。最后两张在同一拍手动选景，便于比较。进入现场后打开 **设置 → 联屏画面**，可选任一主题、恢复「自动选景」或切换到「经典图案」。手动选景会让动画继续随音乐运行。要停在某个姿态，请用[调试台](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=11.25&seat=3&scene=cranes)的「冻结演出」。

## 从第一声底鼓开始

在项目根目录运行 `npm ci` 和 `npm run dev`。下表中的链接指向本机开发服务器。如果端口不同，请把从 `#` 开始的部分接到终端显示的地址后。用默认 Look 和「自动选景」观看，按 **H** 隐藏界面，按数字键切换机位。

《潮汐引力》每分钟 128 拍，16 拍正好是 7.5 秒。下表标出每段动画的起点和几处关键击拍。联屏画面会渐入，想直接看光梭、游龙或纸鸟经过中央，可跳到相应乐句开始后 3.75 秒。

| 歌曲时间 | 机位 | 观察什么 |
| --- | --- | --- |
| [00:00](http://127.0.0.1:5173/#track=tide&t=0&seat=3) | 3 | 开头没有底鼓。旋律音符先点亮部分花瓣和灯具，随后左右翼接力 |
| [00:03.75](http://127.0.0.1:5173/#track=tide&t=3.75&seat=2) | 2 | 两翼收暗，圆屏上的日蚀和轮廓成为主角 |
| [00:07.50](http://127.0.0.1:5173/#track=tide&t=7.5&seat=7) | 7 → 3 | 第一声底鼓落下，四点落光让位给潮汐月轮。切到 [3 号机位](http://127.0.0.1:5173/#track=tide&t=11.25&seat=3)看月轮与浪花 |
| [00:15.00](http://127.0.0.1:5173/#track=tide&t=15&seat=3) | 3 | 星轨引力进入第一段蓄势，碎片在圆盘前后穿行 |
| [00:22.50](http://127.0.0.1:5173/#track=tide&t=22.5&seat=3) | 3 | 光梭从左翼启动，00:26.25 梭尖越过中心。看沿途主光束怎样接力 |
| [00:27](http://127.0.0.1:5173/#track=tide&t=27&seat=3) | 3 | 光梭奔向右翼，军鼓滚奏加速。最后一拍收低两翼，光阑提前进入光梭的尾迹 |
| 00:30.000 | 3 | 第一段 Drop 到来，赤金光阑接过圆屏。灯束跟随亮纹，从花瓣传向两翼 |
| 00:30.104 | 3 | 光阑占据大部分画面，光梭的残影退出两侧 |
| 00:30.469 起 | 3 | 花瓣、扇区和翼屏分组应答。首个八拍留给灯光和舞台特效 |
| [00:33.75](http://127.0.0.1:5173/#track=tide&t=33.75&seat=3) | 3 | 游龙入画，00:37.50 经过中央。注意龙背的起伏怎样传向尾端 |
| [01:15.00](http://127.0.0.1:5173/#track=tide&t=75&seat=3) | 3 | 弦光共振中，左边的光点预告下一次起音，到达圆心后继续向右 |
| [01:22.50](http://127.0.0.1:5173/#track=tide&t=82.5&seat=3) | 3 | 千峰云海接过弦光。01:26.25 可见飞鸟剪影横越山脊 |
| [01:30.00](http://127.0.0.1:5173/#track=tide&t=90&seat=3) | 3 | 折纸飞鸟进入第二段蓄势，01:33.75 领鸟居中，随后转入星际航标 |
| [01:42](http://127.0.0.1:5173/#track=tide&t=102&seat=3) | 3 或 7 | 金冠升空，01:45 从中间向两侧绽放。三排屏幕接力，火焰避开圆屏 |

想单看四点落光，可以用 [00:07.50 · 经典图案](http://127.0.0.1:5173/#track=tide&t=7.5&seat=7&scene=classic)。听切分音可从[《落日航线》00:37](http://127.0.0.1:5173/#track=amber&t=37)开始。第一段 Drop 的底鼓落在第 0、1.5、2.75 拍，第 1、2 拍留空。

## 校准灯光提前量

1. 先接好实际使用的音箱、耳机和显示器。打开「现场设置」，把「灯光」滑块**归零**。保持舒适的亮度，用 [00:27 到 00:34](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3) 听几次稳定的底鼓，对照光阑展开和灯架换组。
2. **先听到鼓再看到灯，向右调正值。先看到灯再听到鼓，向左调负值。** 范围为 −250 至 +250 ms，步长 5 ms。可以先试 20 ms，再逐格细调。归零只清除手调值，自动补偿仍在运行。
3. 设置保存在当前浏览器中。换接蓝牙耳机、外接屏或投影仪后，重新检查。若偏差忽大忽小，先尝试降低「画质档位」。固定提前量只能校正常见的时间偏差，无法补回漏掉的帧。

**减少闪烁**会关闭屏闪和重拍闪光，限制光束、烟花、火焰和泛光的强度，并停用联屏主题随重音增强的效果。**减少动态**会将联屏主体保持在动作中点，停用弦光的移动音符，同时减弱镜头、观众和环境运动。两个开关可以一起用。换景、亮度与色彩变化仍会发生。

## 自动选景与手动覆盖

- **自动选景**会在曲目载入时按乐段、拍速、主要声部和编排版本排好主题。八首内置曲按曲库顺序播放时，前十二次高潮图案各不相同。多数主景持续 24 到 40 拍。《潮汐引力》的首批七景保留 16 拍的展示时点。密集小段可沿用同一主景，各次踩点改变局部输出。
- **相邻画面**共享一段重叠时间。新景在交接点前开始运动，旧景在交接点后继续走完动作。按屏幕地址进行线性光混合，从左右、中心或两翼分批接管。可从[第 14 秒](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=14&seat=3)看月轮转入星轨。暂停或跳转会按音频时钟重建两幅画面及每块屏的混合比例。
- **指定画面**可以配合「分块联动」与「单景时长」。默认情况下，首批七景按 16 拍循环，新增主景按 32 拍循环，节拍图案按 8 拍循环。选择 16、32、48 拍可直接调整整个动作的时长。以 128 BPM 为例，对应 7.5、15、22.5 秒。播放中换景会叠化，暂停中立即换景。分享内置曲时，链接带上手动选择，例如 [朱雀振翅与圆心扩散](https://zawsstt.github.io/LUMEN-Stage/#track=halide&t=48&seat=3&scene=phoenix&relay=ripple&length=32)。
- **经典图案**保留原有灯光程序。导入歌曲中已固定 Look 的段落跳过自动选景。开启「减少动态」或「减少闪烁」会让分区接力回到全景同屏。手动控制区域和分片时，先恢复「自动选景」便于检查。
- **调试台**指定 Look 后，优先预览该 Look 的图案或其中已设定的联屏主题。手动设置「屏幕图案」或「屏幕编排」也会让自动选景退场。想在这个 Look 上试联屏，请把「联屏画面」切至「手动」，再选主题。手动「光束编排」可以单独控制灯具。
- **选了主题却看不到**，请依次检查 LED 亮度、黑场、「00 待机环」和「硬切频闪」。将「屏幕编排」恢复为「自动」，四个区域内容恢复为「随编排」，并在备份后清空分片指定。分区、熄屏和分片控制优先，即使只指定了一块翼屏，整幅联屏也会让位。各区亮度和轮廓亮度仍然有效。

## 单独搭配颜色与图案

1. 在开发版选 L02 冰蓝螺旋。冻结演出并点「记录 A」。展开「灯光与 Look」，顶部会显示配色来源及四块色样。
2. 选择 L08 赤焰后点「试色」。主色、辅色、强调色和应答色进入手动模式。底图仍是五臂螺旋，亮度、屏闪颜色和分片编排保持原样。按住「按住看 A」比较冷暖，再松开。
3. 想只换形状，可把「屏幕图案」设为手动，选「11 切面」。接着试试 L06 或 L11 的颜色。点「颜色跟随」只解除四个颜色覆盖。如果改过这些颜色的手动值，先记录 A，以便对照。
4. 要保留效果，选好目标 Look 和预设域，点「合并覆盖到本域」，再固化或下载。合并会包含该域内的其他手动与偏移值。单独点「试色」不会改写源 Look 或目标 Look。点「交回引擎」会清除所有临时覆盖、指定 Look 和调试事件，冻结状态单独控制。

## 调整同一拍的质感

面板左侧小标签可拖动，快捷键为反引号或 **Ctrl+Shift+D**。选择 L02 后展开「灯光与 Look」。点「冻结演出」可按 **±20 ms** 或 **±¼ 拍** 步进。后者对应一个十六分音符。步进用于查看乐谱上的时刻，校准设备时请恢复播放。

「试屏闪」临时切回图案，触发一次选定的屏闪。冻结在触发时刻再按一次即可清除。它遵循屏闪关闭、熄屏、黑场和减少闪烁设置，不触发烟花或音效。点「火焰」或「CO₂」能在联屏画面上单独检查对应特效，强度仍取决于 Look 和最终输出限制。

- **击拍方式**默认「融入图案」。强光追随图案亮部，底图持续运动。「硬切频闪」保留打白、预先闭合和击拍后关屏的强对比，适合手动指定给少数段落。切换只影响所选 Look。
- **屏闪编排**决定时机。随乐句会在旋律点闪、军鼓分片、底鼓重拍和交错双击之间选择。双击的第二下晚半拍，换另一组屏。旋律开头和军鼓滚奏会自动收短脉宽。
- **图案染色**控制峰值取色。0 使用屏闪颜色，1 紧跟底图色调。默认 0.82。**流光尾长**控制首击后光带向外走多久，0 关闭，默认 0.36 拍，128 BPM 时约为 169 毫秒。两项作用于「融入图案」。
- **屏闪画面**决定纹理。纯色在融合模式下沿底图轮廓提亮，硬切时直接打入所选颜色。碎晶跨屏切割，切线跟随花瓣和翼屏本地坐标，反相取当前图案的暗部。下图来自 00:30.035 的同一台相机，使用「硬切频闪」以便看清四种纹理。
- **屏闪颜色、屏闪峰值、闪光宽度**独立。默认白色、5.6×、82 ms。峰值范围 0–16×，宽度范围 35–160 ms。涨到极亮时仍希望看到纹理，可以先换成碎晶或切线。缩短时要考虑设备每帧实际耗时。
- **减少闪烁**在最后输出时关闭屏闪并抑制其他光效，开启后仍保留明暗变化。两项[舒适度设置](#校准灯光提前量)都不会改动已编好的 Look。

| [纯色](looks/flash-solid.jpg) | [碎晶](looks/flash-crystal.jpg) |
| --- | --- |
| ![纯色](looks/flash-solid.jpg) | ![碎晶](looks/flash-crystal.jpg) |
| [切线](looks/flash-lines.jpg) | [反相](looks/flash-negative.jpg) |
| ![切线](looks/flash-lines.jpg) | ![反相](looks/flash-negative.jpg) |

## 画一套自己的屏幕

1. 在顶部指定要编辑的 Look，避免播到下一段后编辑对象随之切换。点「记录 A」，留下调整前的基准。
2. 屏幕编排选「分区混播」。圆屏、花瓣、左翼、右翼可以各放一路内容。选「合屏」会暂时忽略局部分配，使用连续的舞台坐标。切回分区后恢复保存的内容。被手动设为熄屏的区域会保持关闭。
3. 展开「舞台分片」，点「放大」。画笔可选全景画布、虹膜、棱镜、箭阵、频谱、光栅、深井、日蚀，也可以单独熄屏。拖过屏块连续上色，或聚焦画布后用方向键选地址、回车落笔。画笔选「恢复跟随」可释放某一块，「撤销」退回上一笔，「清空」释放所有分片。
4. 需要只显示自己画的几块时，屏幕编排选「仅绘制分片」。区域内容设为熄屏时，该区内已指定的分片也保持关闭。圆屏独奏只保留圆屏和相应轮廓。图上底色区分节目源，白边代表正在击拍的屏块，金色代表余辉，圆点表示灯位。下方读数分别为亮屏、击拍、余辉和摇头灯数量。
5. 光束编排可独立选扇形开合、镜像追光、奇偶交替、左右接力、四点落光或收灯。「追逐速率」调步进，「余辉时长」调每次开灯后留多久，「束宽」改雾中光锥宽度。外侧落点用应答色，内侧用辅色。
6. 播放中按住「按住看 A」，松开回到 B。用「卷帘」检查静帧细节，默认锁定曝光和机位。A 是一次缓存的画面。对比时只有一套动态渲染。
7. 跟随模式编辑的值会进入 Look 草稿。手动或偏移覆盖要先用「合并覆盖到本域」才会进入 JSON。「交回引擎」解除手动覆盖和强制 Look。「恢复当前模块」恢复当前组，「重置本域」只恢复选中的域。开发服务可「固化 JSON」，静态版可「下载 JSON」或复制。

![实际调校面板与分片图](routing.jpg)

## 四个可直接导入的 Look

从顶部选择对应的 Look，再点面板底部的「导入」并选 JSON。文件只改一个域。先导出原域，可随时还原。未固化的改动保留在该站点的浏览器草稿中。

| [L11 · 四点落光](looks/L11-pool.json) | [L02 · 拼屏](looks/L02-mosaic.json) |
| --- | --- |
| ![四点落光](looks/L11-pool.jpg) | ![拼屏](looks/L02-mosaic.jpg) |
| [L05 · 冷暖应答](looks/L05-reply.json) | [L08 · 赤焰合屏](looks/L08-wall.json) |
| ![冷暖应答](looks/L05-reply.jpg) | ![赤焰合屏](looks/L08-wall.jpg) |

## 地址与实现

### 一张画面怎样穿过三层翼屏

[舞台网格](../src/stage/crown.ts)为每块屏保存两套坐标。局部坐标沿花瓣或弯曲的翼屏展开，供单屏内容使用。联屏坐标则把三层翼屏映到同一幅画面的相邻条带，避免金属间隙截掉一段主体。圆屏和花瓣按舞台正面位置取景。光梭和灯架追光都读取同一条[横向轨迹](../src/stage/program.ts)，沿途的灯按实际横坐标依次亮起。

[本地 WebP 素材](../src/stage/art/plates/)包括用 ImageGen 生成的全景底图、龙首、龙爪、龙珠和鳞片纹理。浏览器[异步解码](../src/stage/art/plates.ts)，素材就绪后逐层补入画面。底图还未加载时，先绘制程序生成的天空，音乐和灯光可以先运行。

- [游龙](../src/stage/art/dragon.ts)将龙首图固定在颈部关节上。[三维脊柱](../src/stage/art/spine.ts)由等长的骨节连接而成，带动覆盖鳞片纹理的网格起伏。绘制时按深度处理遮挡，沿表面法线计算高光。
- [立体光梭](../src/stage/art/bolt.ts)由叶片、倒角和环形结构组成。梭体旋转时逐帧投影，按深度绘制可见面。尾焰随推力伸缩，梭尖依次经过 19 处位置，各自留下扩散的光环与火花。
- [折纸飞鸟](../src/stage/art/flock.ts)按三维折面绘制。翼根先发力，腕部稍后转向。近处保留折痕和金色反光，远处简化细褶。
- [月轮、星轨与千峰](../src/stage/art/scenes.ts)分别叠加水花与倒影、绕行碎片、落叶与鸟群。圆屏内的[光子环](../src/stage/art/horizon.ts)和翼屏上的星云共用一套坐标。[天灯](../src/stage/art/lanterns.ts)升空时，竹架、纸面和灯火随朝向改变。[弦光](../src/stage/art/strings.ts)直接读取音符表，按每次起音与当前画面时间的差值定位光点。

这些元素逐帧合成到一张[全景画布](../src/stage/art/panorama.ts)，再投到三维舞台的 LED 表面。换机位时能看到屏幕的弯曲和遮挡，屏内主体保留同一个投影视角。联屏退场或绘制参数未变化时，跳过画布重绘。

| 设备或档位 | 联屏画布尺寸 |
| --- | --- |
| 窗口宽度不超过 680 CSS 像素，或 Low | 768 × 288 |
| 宽屏 Medium | 1152 × 432 |
| 宽屏 High / Ultra | 1536 × 576 |

表中数值只对应联屏纹理。浏览器还会根据[持续帧耗时](../src/engine/resolution.ts)调整整个三维场景的渲染分辨率。

### 音乐时钟与动作

1. **确定音乐时间。** [音频引擎](../src/audio/index.ts)优先使用 Web Audio 的输出时间戳估算正在播放的采样位置。时间戳不可用或过期时，改用音频上下文时间和浏览器报告的延迟。内置合成器与灯光共用音符事件。导入歌曲时，分析线程从混音估计底鼓、军鼓、踩镲和旋律起音。弱声部、重压缩和多个乐器同时起音都可能造成漏检或误判。
2. **区分连续动作与单次击拍。** [节拍校正](../src/audio/phase.ts)先检查强底鼓是否贯穿全曲。只有新的节拍网格能显著解释更多底鼓，才修正整体速度。连续动作和自动段落边界共用同一张局部节拍图。出现明确的低频停顿和连续强鼓回归时，[自动高潮点](../src/audio/arrange.ts)会跟到实际底鼓。没有可靠参照时保留原编排。单次起音、切分音和手动标记的高潮点保留原时间。拖动进度后，引擎从[事件表](../src/engine/pulse.ts)重新定位动作，无需从头模拟。
3. **推算下一帧。** [画面时钟](../src/engine/sync.ts)根据近期帧间隔和本帧已耗时间，连续播放时自动提前 2–40 ms，再叠加手动提前量。曲首和曲尾一秒内平滑过渡，保护第一拍和最后一拍。暂停或冻结时取消预估。调试台的「画面领先」显示提交时画面时间减去估算的音频时间，负值表示画面落后。这个估算值无法反映显示器实际扫描和声音到达耳朵的全部延迟。
4. **触发音效。** [烟花、欢呼、火焰和 CO₂](../src/engine/cueSound.ts)由音频进度触发。引擎仅在进度跨过相应时刻时发出播放指令。来回移动灯光滑块不会重复触发音效。跳转、恢复播放和切回标签页时重新建立时间基准，避免补播已经过去的声音。

### 灯位与地址

| 屏组 | 面板编号 | JSON 索引 | 分法 |
| --- | --- | --- | --- |
| 圆屏 | 001–024 | 0–23 | 24 个扇区 |
| 轮廓 | 025–048 | 24–47 | 24 个弧段 |
| 外花瓣 | 049–078 | 48–77 | 15 片，各分左右两面 |
| 内花瓣 | 079–094 | 78–93 | 8 片，各分左右两面 |
| 左翼 | 095–130 | 94–129 | 3 排，每排 12 段 |
| 右翼 | 131–166 | 130–165 | 3 排，每排 12 段 |

左右以观众面向舞台为准。每个 Look 的 `routing` 在第二版 JSON 中是一串 166 位的十进制数字，0 跟随，1 全景，2 虹膜，3 棱镜，4 箭阵，5 频谱，6 熄屏，7 光栅，8 深井，9 日蚀。这些编号用于分片内容，与「联屏画面」的主题编号分开。旧配置缺少新增项时会沿用域中已有的设置。

三维网格直接带地址。除全景画面外，每帧还上传一张 166 × 3 的 RGBA8 数据纹理，共 1,992 字节。第一行包含亮度、轮廓、内容与应答色权重。第二行包含屏闪、相位、频谱和快门。第三行包含交接前的节目源及其权重、余辉和全景叠色。双路联屏时，余辉通道传递各块屏的第二路画面权重。两路画布供全部屏幕共用，单路时不重绘第二幅。交接按音乐时间反算。拖回同一拍可复现，不需要第二次场景渲染。HDR 值与颜色分存。暗纹使用场景目标的透明度通道限制局部泛光，外侧保留溢光。144 个摇头灯由 48 台主光束灯与 96 台 Spot 组成，另有 64 个染色灯、40 个致盲灯和 16 个激光位。

### 验证与参考

运行 `npm run build:pages` 后，执行 `node tests/guide.mjs`，用 Chromium 校验选景手册的入场链接、烟花拍位、语言切换、窄屏排版和复制链接功能。

播放器默认打包宣传片和首批七景。新增的两段实录单独托管，避免增加安装包体积。运行 `node tests/film.mjs` 会验证已打包的视频以及放在 `dist-pages/film/` 的可选录像。从 [媒体分支](https://github.com/zawsstt/LUMEN-Stage/tree/media/recordings/v1.4.0)复制原画、1080p 和 720p 三个 MP4 后，可设置环境变量 `LUMEN_TEST_RECORDINGS=1` 要求三份文件全部通过播放、跳章和下载验证。

运行 `npm run test:panorama`，用 Chromium 检查 20 个主景和 12 套图案在不同画质和窗口下的素材加载、选景、暂停、跳转重现、减少动态和减少闪烁。可用 `BROWSER_PATH` 指定本机浏览器可执行文件。

在默认编排下，按每拍 8 个时刻采样 8 首内置曲目，实时频谱输入设为静音。下表统计主光束、Spot 和激光中输出值大于 0.01 的通道数。数字反映同时工作的灯位数量，不能换算为照度、频闪强度或设备延迟。

| 19,968 个采样时刻 | v1.2.0 | v1.3.0 | v1.3.1 | v1.4.0 |
| --- | ---: | ---: | ---: | ---: |
| 平均同时开启 | 25.41 | 8.75 | 7.89 | 9.58 |
| 第 95 百分位 | 41 | 25 | 24 | 24 |
| 最大值 | 52 | 38 | 38 | 33 |

v1.4.0 的 76 次相邻联屏交接共覆盖 1,229 个采样时刻，联屏混合期间没有退回经典底图。普通叠化期间收起 Spot，分块接力时只打开对应区域的灯。调试台可单独指定光束编排。

在项目根目录运行 `node --test tests/program.ts tests/linkage.ts tests/fireworks.ts tests/sync.ts tests/drop-alignment.ts tests/director.ts tests/sequence.ts`，可检查选景时刻、灯架追光、8 拍与 24 拍的临界切换、提前量变化、屏闪保护和分片控制。测试使用乐谱与模拟帧时间，实际显示和听感需在目标设备上复核。

- 对称选灯和多步灯效可参考 grandMA3 的 [Wings](https://help.malighting.com/grandMA3/2.3/HTML/matricks_wings.html) 与 [Phasers](https://help.malighting.com/grandMA3/2.3/HTML/phaser.html)。分屏取景和按拍运动可参考 Resolume 的 [Input Selection](https://resolume.com/support/en/input-selection) 与 [BPM](https://resolume.com/support/en/bpm)。LUMEN 在浏览器内独立实现这些视觉效果，不连接实体控台。
- 音频时间与起音识别可查阅 [MDN · getOutputTimestamp](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/getOutputTimestamp) 和 [FMP · Onset Detection](https://www.audiolabs-erlangen.de/resources/MIR/FMP/C6/C6S1_OnsetDetection.html)。

[舞台图纸与灯位](engineering.md) · [在 Blender 中重建舞台](../art/README.md) · [返回 README](../README.md)
