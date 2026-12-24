<p align="center">
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?lang=ko"><img src="docs/visuals/launch.jpg" width="100%" alt="LUMEN · 60초 홍보 영상 Drop Your Signal 재생"></a>
</p>

<p align="center">
  <strong><a href="https://zawsstt.github.io/LUMEN-Stage/film/?lang=ko">▶ 홍보 영상 보기 · 01:00</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/">공연 입장 ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/#library=online">온라인 선곡 ↗</a>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&amp;t=27&amp;seat=3">조명 콘솔 열기 ↗</a></strong>
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.en.md">English</a> · <a href="README.ja.md">日本語</a> · <b>한국어</b>
</p>

<h1 align="center">LUMEN · 일렉트로닉 뮤직 페스티벌</h1>

<p align="center">브라우저에 곡을 끌어다 놓고 음향 타워에 올라 보세요. 첫 킥이 울리는 순간 무대 전체가 빛납니다.</p>

<p align="center">
  <a href="https://github.com/zawsstt/LUMEN-Stage/releases/latest"><img alt="Release v1.5.1" src="https://img.shields.io/badge/release-v1.5.1-167c77?style=flat-square"></a>
  <img alt="Three.js r187" src="https://img.shields.io/badge/Three.js-r187-202833?style=flat-square">
  <img alt="Svelte 5" src="https://img.shields.io/badge/Svelte-5-cd4723?style=flat-square">
  <img alt="WebGPU / WebGL 2" src="https://img.shields.io/badge/WebGPU-WebGL%202-315d96?style=flat-square">
  <a href="LICENSE"><img alt="MIT + No Claude" src="https://img.shields.io/badge/license-MIT%20%2B%20No%20Claude-714c9b?style=flat-square"></a>
</p>

> 공연과 홍보 영상에는 강한 빛과 빠른 점멸이 포함되어 있습니다. 입장 전에 ‘减少闪烁’(깜빡임 줄이기)을 켤 수 있고, 입장 후에는 ‘减少动态’(동작 줄이기)도 켤 수 있습니다.

## 곡에 따라 달라지는 무대

[**내 음악 불러오기 ↗**](https://zawsstt.github.io/LUMEN-Stage/#library=custom&seat=3)　킥의 밀도, 잠시 멎었던 저음이 돌아오는 방식, 구간별 강약을 분석해 연출을 고릅니다. 잔잔한 팝의 벌스에서는 파노라마 한 장면을 길게 보여 줍니다. 빠른 댄스곡에서는 조명이 무대를 가로지르고 짧은 드롭이 이어져도 하나의 도형이 계속 움직입니다. 중간 성격의 곡은 벌스에 영상을, 빌드업에 조명을 강조합니다.

| 파노라마 · 쥐가오리 | 스윕 조명 · 프리즘 |
| --- | --- |
| ![파노라마 · 쥐가오리](docs/visuals/staging-manta.jpg) | ![스윕 조명 · 프리즘](docs/visuals/staging-prism.jpg) |

「舞台编排」에서 자동 선택 결과를 확인하세요. 「联屏」(파노라마), 「均衡」(균형), 「扫灯」(스윕 조명) 중에서 곡별로 바꿀 수 있습니다. 「换一版」을 눌러도 선택은 유지되며 다음 곡은 자동으로 돌아갑니다.

## LED 166개 채널이 하나로 이어지는 무대

**파노라마 장면 20개**와 드롭에 맞춰 움직이는 **애니메이션 패턴 12종**을 조합합니다. 〈Halide〉 00:48에는 주작이 날개를 펼치고 중앙 원형 스크린에서 빛이 물결처럼 퍼져 나갑니다. 이미지를 누르면 음향 타워의 **3번 카메라**로 해당 장면을 볼 수 있습니다.

[![〈Halide〉 00:48에 무대 전면에 걸쳐 날개를 펼치는 주작](docs/visuals/phoenix.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=halide&t=48&seat=3&scene=phoenix&relay=ripple&length=32)

<p align="center">
  <b><a href="https://zawsstt.github.io/LUMEN-Stage/guide/?lang=ko">장면 가이드 ↗</a></b> ·
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=stage&amp;lang=ko">▶ 구역별 연출과 불꽃 · 00:41</a> ·
  <a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=patterns&amp;lang=ko">▶ LED 패턴 12종 · 01:30</a>
</p>

| [00:31 · 붉은 금빛 조리개 · 3단 릴레이](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=rows) | [00:22.50 · 구름 위 열차 · 32박](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=rail&length=32) |
| :---: | :---: |
| [![기계식 조리개를 중심으로 양쪽 3단 스크린이 차례로 빛나는 장면](docs/visuals/relay.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=31&seat=3&scene=shutter&relay=rows) | [![양쪽 스크린에 펼쳐진 구름 위를 가로지르는 열차](docs/visuals/rail.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3&scene=rail&length=32) |

**음악에 맞춘 자동 연출.** 곡의 구성과 강약, 드럼 타격에 맞춰 장면을 고르고 크로스페이드로 자연스럽게 연결합니다. 불꽃은 모란, 고리, 수양버들 등 7가지 형태로 펼쳐집니다.

**직접 연출하기.** 입장 후 ‘现场设置’(공연 설정)를 열고 ‘联屏画面’에서 장면이나 패턴을 고르세요. ‘分块联动’에서는 무대 전체에 하나의 파노라마를 띄우거나 중앙과 꽃잎, 양쪽 날개가 박자를 주고받는 **8가지 릴레이 방식**을 선택할 수 있습니다. ‘单景时长’에서는 한 장면의 반복 주기를 자동 또는 **16박, 32박, 48박**으로 설정합니다.

### 처음 공개한 일곱 장면

[![원형 스크린에서 여의주를 쫓는 용](docs/visuals/dragon.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=33.75&seat=3)

<p align="center"><b><a href="https://zawsstt.github.io/LUMEN-Stage/film/?v=led&amp;lang=ko">▶ 첫 일곱 장면의 예고편 보기 · 00:52.5</a></b>　 · 　<a href="https://zawsstt.github.io/LUMEN-Stage/#track=tide&amp;t=33.75&amp;seat=3">무대에서 용과 여의주 보기 ↗</a></p>

| [00:22.50 · 빛의 궤적](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3) | [01:15.00 · 현과 빛의 공명](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=75&seat=3) |
| :---: | :---: |
| [![빛이 지나간 자리를 따라 켜지는 조명탑](docs/visuals/lance.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=22.5&seat=3) | [![음이 시작될 때마다 중앙에 닿는 빛의 구슬](docs/visuals/strings.jpg)](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=75&seat=3) |

**자동 연출** · [밀물과 달](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=7.5&seat=3) · [별의 궤도](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=15&seat=3)　 **수동 미리 보기** · [운해 위의 산봉우리](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=8&seat=3&scene=peaks) · [종이학](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=8&seat=3&scene=cranes)

**화면과 음향에 맞춰 조절하기.** 좁은 화면에서는 파노라마 해상도를 낮춥니다. 화면 지연은 자동으로 보정되며, 설정에서 조명 타이밍을 **±250 ms** 범위 안에서 5 ms 단위로 조절할 수 있습니다. 조명이 늦으면 오른쪽으로, 빠르면 왼쪽으로 옮기세요. 오디오 재생 위치는 그대로 유지됩니다.

## 댄스 플로어로 들어가기

[〈潮汐引力〉 00:27부터 시작](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3)해 ‘进入现场’(입장)을 누르고 **H** 키로 조작 메뉴를 숨겨 보세요. 양쪽 날개의 빛이 중앙으로 모인 뒤 **00:30** 첫 드롭에서 붉은 금빛 조리개가 나타납니다. **00:33.75**부터는 용이 여의주를 쫓는 장면으로 서서히 전환됩니다. 같은 드롭을 [기존의 얼음빛 소용돌이](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=30&seat=3&scene=classic)로도 볼 수 있습니다.

| [00:27 · 음향 타워](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=27&seat=3) | [01:42 · 피날레 불꽃놀이](https://zawsstt.github.io/LUMEN-Stage/#track=tide&t=102&seat=3) |
| --- | --- |
| ![무대 중앙의 꽃에서 솟아오르는 청록색 빛줄기](docs/visuals/foh-l06.jpg) | ![두 번째 드롭에서 폭죽과 불기둥이 동시에 솟아오르는 장면](docs/visuals/foh-l12.jpg) |

- **시점 바꾸기**　**1–7** 키로 맨 앞줄, 관객석, 음향 타워, VIP 데크, DJ 부스, 무대 뒤, 항공 시점을 오갈 수 있습니다. **W A S D** 키로 이동하고 스페이스바를 길게 누르면 손을 듭니다. 휴대폰에서는 왼쪽 조이스틱으로 이동하고 화면을 쓸어 주변을 둘러보세요.
- **곡 신청하기**　**Tab** 키로 음악 라이브러리를 열고 가상 아티스트 4팀의 합성 음악 8곡 중 한 곡을 골라 보세요. 내장 신시사이저와 조명이 같은 악보를 따라 움직입니다.
- **온라인에서 곡 찾기**　‘在线’(온라인)에서 곡명이나 아티스트 이름으로 Wikimedia Commons, Internet Archive, Audius, Dogmazic(Ampache)의 다운로드 가능한 곡을 검색하세요. 기본적으로 지원하는 모든 형식을 표시하고 FLAC과 WAV를 우선 선택합니다. ‘仅无损’을 켜면 무손실 음원만 표시됩니다. 곡을 선택하면 브라우저가 백그라운드에서 다운로드와 분석을 마친 뒤 자동으로 재생합니다. 재생이 시작되면 원본 파일도 저장할 수 있습니다.
- **음반 정보 찾기**　MusicBrainz, LRCLIB v2, Apple iTunes Search의 카탈로그 항목에는 곡 정보와 관련 링크만 표시됩니다. [로컬 서버](gateway/README.md)를 실행하면 musicdl을 사용하거나 개인 Navidrome / OpenSubsonic 라이브러리를 따로 검색할 수 있습니다.
- **내 음악으로 공연하기**　‘自定义’(사용자 설정)를 눌러 최대 15분 길이의 오디오를 불러오세요. 12가지 연출을 비교하고 마음에 드는 구간을 고정할 수 있습니다. 브라우저가 오디오를 분석하고 기기에는 수치화한 특징값만 캐시합니다. 사진을 공유하기 전에 화면에 표시되는 곡명을 확인하세요. 「本机音乐」에서 여러 파일을 한 번에 선택하고 업로드 없이 태그로 검색해 재생 대기열에 추가할 수 있습니다.

## 같은 박자에서 조명 조절하기

[실시간 조명 콘솔을 열고](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3) 입장한 뒤 **Ctrl + Shift + D** 키를 누르거나 왼쪽 탭을 클릭하세요. **L02 冰蓝螺旋** 프리셋을 선택한 다음 ‘冻结演出’으로 공연을 일시 정지하고 ‘记录 A’로 현재 상태를 저장합니다. 이제 **L08 赤焰** 프리셋의 색상을 골라 ‘试色’으로 적용해 보세요. ‘按住看 A’를 누르는 동안 원래 색상으로 돌아가므로 같은 프레임에서 차가운 색과 따뜻한 색을 비교할 수 있습니다.

[![무대와 실시간으로 연동되는 조명 콘솔. 왼쪽에서 조명과 패턴, A/B 비교를 설정할 수 있습니다](docs/visuals/desk.jpg)](https://zawsstt.github.io/LUMEN-Stage/desk/#track=tide&t=27&seat=3)

| [L02 · 아이스 블루 모자이크](docs/looks/L02-mosaic.json) | [L08 · 불꽃 통합 화면](docs/looks/L08-wall.json) |
| --- | --- |
| ![아이스 블루 모자이크 화면](docs/looks/L02-mosaic.jpg) | ![여러 스크린을 하나로 연결한 불꽃 연출](docs/looks/L08-wall.jpg) |

표의 제목을 눌러 JSON 파일을 내려받은 뒤 콘솔에 불러올 수 있습니다. **±20 ms** 버튼으로 시간을 앞뒤로 이동하거나 한쪽 날개의 스크린 한 장에만 패턴을 그려 보세요. [조명 연출 안내서](docs/lighting.md)에는 프리셋 2종과 화면 점멸 텍스처 4종, 박자별 연출 예시가 더 있습니다.

## 무대 도면부터 실시간 렌더링까지

무대 폭은 120m이고 중앙 원형 스크린의 지름은 14m입니다. 아래 두 도면은 실제 메시와 조명 기구의 좌표로 만들었습니다. 도면을 클릭하면 크게 볼 수 있습니다.

| [정면도 · LED 166채널](docs/visuals/channels.svg) | [평면도 · 조명 위치 264곳](docs/visuals/fixtures.svg) |
| --- | --- |
| [![원형 스크린과 테두리, 꽃잎, 양쪽 날개의 LED 채널](docs/visuals/channels.svg)](docs/visuals/channels.svg) | [![메인 빔, 스폿, 워시, 블라인더, 레이저의 배치](docs/visuals/fixtures.svg)](docs/visuals/fixtures.svg) |

[날개 스크린 095번 찾기](docs/engineering.md) · [Blender에서 무대 재구성하기](art/README.md) · [오디오 분석 코드 보기](src/audio/) · [프레임별 연출 코드 읽기](src/stage/sequence.ts)

## 다운로드 및 로컬 실행

| v1.5.1 · 다운로드 | 용도 및 요구 사항 |
| --- | --- |
| [게스트 버전](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.1/LUMEN-Stage-v1.5.1-guest.zip) | 세 음악 서비스의 로컬 검색에 Node.js 24 이상과 Python 3.10 이상이 필요합니다. |
| [빌드된 웹사이트](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.1/LUMEN-Stage-v1.5.1-web.zip) | 압축을 풀고 HTTPS 정적 사이트에 배포하세요. 공연, 조명 콘솔, 영상 두 편이 포함됩니다. |
| [소스 코드](https://github.com/zawsstt/LUMEN-Stage/releases/download/v1.5.1/LUMEN-Stage-v1.5.1-source.zip) | 개발과 테스트에 Node.js 24 이상이 필요합니다. |

처음에는 온라인으로 무대 캐시가 완료될 때까지 기다려 주세요. 이후에는 오프라인에서도 내장곡을 재생하고 기기의 음악을 불러올 수 있습니다. 사이트 데이터를 지우면 다시 접속해야 합니다. 온라인 검색과 다운로드에는 네트워크 연결이 필요합니다.

**로그인 없이 재생하기.** 압축을 푼 폴더에서 `macOS.command` 또는 `Windows.cmd`를 실행하세요. 터미널에서 `python3 start.py`로 시작해도 됩니다. 처음 실행할 때는 인터넷에 연결해 필요한 패키지를 설치합니다. 터미널을 열어 둔 채 입장한 다음 ‘在线 → 免登录点播 · 三平台’에서 검색하세요. 라이브러리가 닫혀 있으면 **Tab** 키로 여세요.

NetEase Cloud Music, QQ Music, Kugou 검색은 로컬 서비스에서만 지원합니다. 각 플랫폼이 로그인 없이 다운로드를 허용한 전체 곡만 표시합니다. 미리 듣기, 유료 음원, 로그인이 필요한 곡은 제외되어 인기곡도 검색되지 않을 수 있습니다. GitHub Pages에서는 브라우저 음악 라이브러리와 로컬 파일 가져오기를 사용할 수 있습니다.

**소스 코드로 실행하기.** WebGPU 또는 WebGL 2를 지원하는 브라우저를 사용하세요.

```sh
git clone https://github.com/zawsstt/LUMEN-Stage.git
cd LUMEN-Stage
npm ci
npm run dev
```

터미널에 표시된 주소를 여세요. 기본 주소는 [localhost:5173](http://127.0.0.1:5173/)입니다.

| 용도 | 명령어 |
| --- | --- |
| 일반 버전 | `npm run build` · `npm run preview` |
| 실시간 조명 콘솔 포함 | `npm run build:debug` · `npm run preview:debug` |
| 전체 정적 사이트 | `npm run build:pages` |
| 타입 검사 및 단위 테스트 | `npm run check` · `npm test` |

[실행 및 검증 안내서](docs/guide.zh-CN.md) · [기여 안내서](CONTRIBUTING.md) · [행동 강령](CODE_OF_CONDUCT.md) · [보안 취약점 신고](SECURITY.md)

## 라이선스

프로젝트에서 직접 제작한 코드, 문서, 자료에는 [MIT + No Claude 자체 라이선스](LICENSE)가 적용됩니다. Anthropic과 약관에 정의된 승계 회사, 현재 Claude를 사용하는 개인 및 조직은 LUMEN을 Claude와 별개로 사용하더라도 이용 권한을 받지 못합니다. 이 프로젝트를 Claude에 전달해 처리하거나 Claude의 학습, 미세 조정, 평가, 개선에 사용하는 행위도 금지됩니다. 추가 조건은 항상 적용되며 표준 MIT 라이선스만 따로 선택할 수 없습니다. 이 라이선스는 OSI의 오픈 소스 정의를 충족하지 않습니다.

[중국어 라이선스 해설](docs/license.zh-CN.md) · [제3자 고지](THIRD_PARTY_NOTICES.md)
