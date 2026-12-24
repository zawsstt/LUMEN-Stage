<p align="center">
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?lang=ja"><img src="docs/visuals/launch.jpg" width="100%" alt="LUMEN · 60 秒のプロモーション映像「Drop Your Signal」を再生"></a>
</p>

<p align="center">
  <strong><a href="https://zawsstt.github.io/LUMEN-Stage/film/?lang=ja">▶ 映像を見る · 01:00</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/">会場へ ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/#library=online">オンライン選曲 ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&amp;t=27&amp;seat=3">照明卓を開く ↗</a></strong>
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.en.md">English</a> · <b>日本語</b> · <a href="README.ko.md">한국어</a>
</p>

<h1 align="center">LUMEN · エレクトロニック・ミュージック・フェス</h1>

<p align="center">ブラウザに曲をドロップして、音響卓のあるタワーへ。最初のキックでステージ全体が光り出す瞬間を見届けよう。</p>

<p align="center">
  <a href="https://github.com/zawsstt/LUMEN-Stage/releases/latest"><img alt="Release v1.5.0" src="https://img.shields.io/badge/release-v1.5.0-167c77?style=flat-square"></a>
  <img alt="Three.js r187" src="https://img.shields.io/badge/Three.js-r187-202833?style=flat-square">
  <img alt="Svelte 5" src="https://img.shields.io/badge/Svelte-5-cd4723?style=flat-square">
  <img alt="WebGPU / WebGL 2" src="https://img.shields.io/badge/WebGPU-WebGL%202-315d96?style=flat-square">
  <a href="LICENSE"><img alt="MIT + No Claude" src="https://img.shields.io/badge/license-MIT%20%2B%20No%20Claude-714c9b?style=flat-square"></a>
</p>

> 公演と映像には強い光や速い点滅が含まれます。入場前に「减少闪烁」（点滅を抑える）を、入場後は「减少动态」（動きを抑える）もオンにできます。

## 曲に合わせて変わるステージ

[**自分の曲を読み込む ↗**](https://zawsstt.github.io/LUMEN-Stage/#library=custom&seat=3)　キックの密度、ブレイク後の低音の戻り方、各区間の強弱から演出を選びます。ポップスのヴァースではパノラマを長く見せます。テンポの速いダンス曲ではビームが主役になり、短いドロップが続いても同じ図形が動き続けます。中間の曲ではヴァースは映像、ビルドアップは照明を中心に構成します。

| パノラマ · マンタ | ビーム · プリズム |
| --- | --- |
| ![パノラマ · マンタ](docs/visuals/staging-manta.jpg) | ![ビーム · プリズム](docs/visuals/staging-prism.jpg) |

「舞台编排」に自動選択の結果が表示されます。「联屏」（パノラマ）、「均衡」（バランス）、「扫灯」（ビーム）から曲ごとに変更できます。「换一版」で配色を変えても選択は維持され、次の曲は自動に戻ります。

## 166 系統の LED でつなぐパノラマ演出

**20 のパノラマシーン**と、ドロップを彩る **12 種類のアニメーションパターン**を組み合わせます。「Halide」の 00:48 では、朱雀が翼を広げると同時に、円形スクリーンから光の波が広がります。画像を選ぶと、音響タワーの **3 番カメラ**からその場面を再生できます。

[![「Halide」00:48 で朱雀がステージいっぱいに翼を広げる](docs/visuals/phoenix.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=halide&t=48&seat=3&scene=phoenix&relay=ripple&length=32)

<p align="center">
  <b><a href="https://zawsstt.github.io/LUMEN-Stage/guide/?lang=ja">演出ガイド ↗</a></b> ·
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=stage&amp;lang=ja">▶ 連動演出と花火 · 00:41</a> ·
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=patterns&amp;lang=ja">▶ 12 種の LED 演出 · 01:30</a>
</p>

| [00:31 · 赤金の絞り · 3 段リレー](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=rows) | [00:22.50 · 雲海列車 · 32 拍](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=rail&length=32) |
| :---: | :---: |
| [![機械式の絞りに合わせて両翼の 3 段のスクリーンが順に光る](docs/visuals/relay.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=rows) | [![列車が両翼のスクリーンに映る雲海を横切る](docs/visuals/rail.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=rail&length=32) |

**音楽に合わせて自動演出。** 曲の構成や強弱、ドラムの打点に合わせてシーンを選び、クロスフェードでつなぎます。花火は牡丹や輪、しだれ柳など 7 種類です。

**演出を手動で選ぶ。** 入場後に「现场设置」（会場設定）を開き、「联屏画面」でシーンやパターンを選びます。「分块联动」では全面に一つの映像を映すか、中央・花びら・両翼でリズムを受け渡す **8 種類のリレー演出**を選べます。「单景时长」で 1 周の長さを自動または **16・32・48 拍**に設定できます。

### 初公開時の 7 シーン

[![円形スクリーンで宝珠を追う龍](docs/visuals/dragon.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=33.75&seat=3)

<p align="center"><b><a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=led&amp;lang=ja">▶ 最初の 7 シーンの予告編を見る · 00:52.5</a></b>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/#track=tide&amp;t=33.75&amp;seat=3">ライブで龍と宝珠を見る ↗</a></p>

| [00:22.50 · 閃光の軌跡](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3) | [01:15.00 · 弦と光の共鳴](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=75&seat=3) |
| :---: | :---: |
| [![光の軌跡に沿って順に点灯する照明塔](docs/visuals/lance.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3) | [![音の立ち上がりに合わせて中心に届く光の粒](docs/visuals/strings.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=75&seat=3) |

**自動演出** · [潮騒と月](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=7.5&seat=3) · [星の軌道](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=15&seat=3)　 **手動プレビュー** · [雲海の峰々](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=8&seat=3&scene=peaks) · [折り鶴](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=8&seat=3&scene=cranes)

**照明とビートを合わせる。** 幅の狭い画面ではパノラマの描画解像度を下げます。表示の遅延は自動で補正され、設定から照明を **±250 ms** の範囲で 5 ms ずつ微調整できます。照明が遅ければ右へ、早ければ左へ動かします。音声の再生位置は変わりません。

## ダンスフロアへ

[「潮汐引力」の 00:27 からスタート](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3)。「进入现场」（入場）をクリックし、**H** キーで操作画面を隠します。両翼の光が中央に集まり、**00:30** のドロップで赤金の絞りが現れます。**00:33.75** からは龍が宝珠を追う場面へと移ります。同じドロップを[従来のアイスブルーの渦](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=30&seat=3&scene=classic)でも楽しめます。

| [00:27 · 音響タワー](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3) | [01:42 · フィナーレの花火](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=102&seat=3) |
| --- | --- |
| ![中央の花から青緑の光線が立ち上がる](docs/visuals/foh-l06.jpg) | ![2 回目のドロップで花火と炎が同時に上がる](docs/visuals/foh-l12.jpg) |

- **視点を変える**　**1–7** キーで最前列、観客の中、音響タワー、VIP デッキ、DJ ブース、舞台裏、上空に切り替えます。**W A S D** で移動し、スペースキーを長押しすると手を上げます。スマートフォンでは左のスティックで移動し、スワイプで周囲を見渡せます。
- **曲を選ぶ**　**Tab** キーでライブラリを開き、架空のアーティスト 4 組による全 8 曲から選びます。内蔵シンセサイザーと照明は同じ楽譜に合わせて動きます。
- **オンラインで曲を探す**　「在线」で曲名やアーティスト名を入力すると、Wikimedia Commons、Internet Archive、Audius、Dogmazic（Ampache）でダウンロード可能な曲を検索できます。初期設定では対応する全形式を表示し、FLAC と WAV を優先します。「仅无损」でロスレス音源に絞り込めます。選曲後はバックグラウンドでダウンロードと解析が進み、自動再生が始まると元のファイルを保存できます。
- **録音情報を調べる**　MusicBrainz、LRCLIB v2、Apple iTunes Search のカタログには、楽曲情報と関連リンクのみを表示します。[ローカルサーバー](gateway/README.md)を起動すると、musicdl の利用や個人の Navidrome / OpenSubsonic ライブラリの個別検索もできます。
- **自分の曲を使う**　「自定义」（カスタム）から最長 15 分の音声ファイルを読み込みます。12 通りの演出を見比べて、気に入った区間を固定できます。音声はブラウザ内で解析され、端末にキャッシュされるのは数値化した特徴量だけです。写真を共有する前に、画像に表示される曲名をご確認ください。 「本机音乐」では複数のファイルを選び、アップロードせずにタグで検索して再生キューに追加できます。

## 同じ拍で照明を調整する

[リアルタイム照明卓を開き](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)、入場後に **Ctrl + Shift + D** を押すか、左端のタブをクリックします。**L02 冰蓝螺旋** を選び、「冻结演出」で演出を止めて「记录 A」で状態を保存します。次に **L08 赤焰** の配色を「试色」で試します。「按住看 A」を押している間は元の配色に戻るので、同じフレームで寒色と暖色を比較できます。

[![舞台と連動する照明卓。左側で照明やパターン、A/B 比較を設定](docs/visuals/desk.jpg)](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)

| [L02 · アイスブルーのモザイク](docs/looks/L02-mosaic.json) | [L08 · 炎の一枚絵](docs/looks/L08-wall.json) |
| --- | --- |
| ![アイスブルーのモザイク表示](docs/looks/L02-mosaic.jpg) | ![複数のスクリーンを一体化した炎の演出](docs/looks/L08-wall.jpg) |

表の見出しから JSON をダウンロードして照明卓に読み込めます。**±20 ms** で時間を進めたり戻したり、片側のスクリーン 1 枚だけにパターンを描いたりしてみてください。[照明演出ガイド](docs/lighting.md)には、さらに 2 つのプリセットと 4 種類のフラッシュ用テクスチャ、拍ごとの作例を掲載しています。

## 舞台図面からリアルタイム描画まで

舞台の幅は 120 m、中央の円形スクリーンの直径は 14 m です。下の図面は実際のメッシュと照明器具の座標から生成しています。クリックすると拡大できます。

| [正面図 · LED 166 チャンネル](docs/visuals/channels.svg) | [平面図 · 照明位置 264 か所](docs/visuals/fixtures.svg) |
| --- | --- |
| [![円形スクリーン、外周、花びら、両翼の LED チャンネル](docs/visuals/channels.svg)](docs/visuals/channels.svg) | [![メインビーム、スポット、ウォッシュ、ブラインダー、レーザーの配置](docs/visuals/fixtures.svg)](docs/visuals/fixtures.svg) |

[両翼のスクリーンから 095 番を探す](docs/engineering.md) · [Blender で舞台を再構築する](art/README.md) · [音声解析のコードを見る](src/audio/) · [フレームごとの演出制御を読む](src/stage/sequence.ts)

## ダウンロードとローカル実行

| v1.5.0 · ダウンロード | 内容と動作環境 |
| --- | --- |
| [ゲスト版](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.0/LUMEN-Stage-v1.5.0-guest.zip) | 手元のパソコンから 3 サービスを検索。Node.js 24 以上と Python 3.10 以上が必要です。 |
| [ビルド済みサイト](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.0/LUMEN-Stage-v1.5.0-web.zip) | 展開して HTTPS 対応の静的サイトに配置します。ステージ、照明卓、映像 2 本を収録しています。 |
| [ソースコード](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.0/LUMEN-Stage-v1.5.0-source.zip) | 開発とテスト用。Node.js 24 以上が必要です。 |

初回はオンラインでステージのキャッシュが完了するまでお待ちください。内蔵曲の再生とローカル曲の読み込みはオフラインでも可能です。サイトデータの消去後、再度オンラインで開いてください。曲の検索やダウンロードにはネット接続が必要です。

**ログイン不要のゲスト再生。** 展開したフォルダーで `macOS.command` または `Windows.cmd` を実行します。ターミナルから `python3 start.py` でも起動できます。初回は依存パッケージをインストールするため、インターネット接続が必要です。ターミナルを開いたまま入場し、「在线 → 免登录点播 · 三平台」で検索します。ライブラリが閉じている場合は **Tab** キーで開きます。

NetEase Cloud Music、QQ Music、Kugou の検索はローカルサービス限定です。各サービスがログインなしでダウンロードを認めているフル音源だけを表示します。試聴用、有料、ログインが必要な音源は除外され、人気曲でも見つからない場合があります。GitHub Pages ではブラウザの音楽ライブラリとローカルファイルの読み込みを利用できます。

**ソースコードから起動する。** WebGPU または WebGL 2 に対応するブラウザを用意してください。

```sh
git clone https://github.com/zawsstt/LUMEN-Stage.git
cd LUMEN-Stage
npm ci
npm run dev
```

ターミナルに表示された URL を開いてください。既定のアドレスは [localhost:5173](http://127.0.0.1:5173/) です。

| 用途 | コマンド |
| --- | --- |
| 通常版 | `npm run build` · `npm run preview` |
| リアルタイム照明卓付き | `npm run build:debug` · `npm run preview:debug` |
| 静的サイト全体 | `npm run build:pages` |
| 型チェックと単体テスト | `npm run check` · `npm test` |

[実行・検証ガイド](docs/guide.zh-CN.md) · [貢献ガイド](CONTRIBUTING.md) · [行動規範](CODE_OF_CONDUCT.md) · [脆弱性の報告](SECURITY.md)

## ライセンス

独自に制作したコード、ドキュメント、素材には [MIT + No Claude 独自ライセンス](LICENSE) が適用されます。Anthropic、条項で定義する承継会社、および現在 Claude を利用している個人・組織には、LUMEN の利用に Claude が関わらない場合でも利用権を付与しません。Claude に本プロジェクトを処理させることや、Claude の学習、ファインチューニング、評価、改良に本プロジェクトを使用することも禁じています。追加条件は常に適用され、標準の MIT ライセンスだけを選ぶことはできません。本ライセンスは OSI のオープンソースの定義を満たしません。

[ライセンス解説（中国語）](docs/license.zh-CN.md) · [第三者の権利表記](THIRD_PARTY_NOTICES.md)
