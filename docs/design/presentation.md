# 화면·아트·사운드

근거: `public/index.html`, `public/site.html`, `public/css/main.css`, `public/css/site*.css`, `public/js/ui/`, `public/js/site/`, `public/assets/`

## 화면 흐름

메인 게임(「부정행위」)은 **타이틀 → 세계지도 → 국가 지도(시·도) → 사건 개요 → 3D 현장** 순으로 이어집니다. PC 브라우저 기준이며 모바일 화면은 지원하지 않습니다.

- **타이틀 (`ui/title.js`)**: 이어하기, 새로 시작, 세이브 파일 불러오기, 도움말, AI 연결 상태 표시.
- **세계지도 · 국가 지도 (`ui/map.js`, `ui/nation.js`, `ui/fieldwork.js`)**: 내추럴 어스 도법으로 투영한 Canvas 세계지도에서 대한민국을 클릭해 시·도 지도를 열고, 서울의 사건 핀에서 개요를 확인한 뒤 3D 현장으로 이동합니다.
- **3D 현장 (`site.html`, `public/js/site/`)**: three.js 기반 1인칭 탐색, 대화창, 수첩(`Tab`), 추리 노트(`B`), 노트북(`N`), 연락처(`C`), 휴대폰 카메라(`F`), 견본 렌즈(`G`), 약도 이동. 자세한 구성과 조작은 [3D 현장](../dev/site.md)에 있습니다.

## 시각 방향과 문체

- **색상**: 어두운 남색 바탕 위에 바랜 종이색(수첩·문서·추리 노트)과 붉은색(`#c8321f` / `#e2452f`) 강조를 사용합니다.
- **문체**:
  - **UI 버튼·조작 안내·시스템 메시지**: 현대 표준 한국어 명사형/존댓말(`열기`, `닫기`, `제출하기`, `스크랩`, `필터 초기화`, `~습니다`/`~하세요`)로 통일합니다.
  - **사건 지문·인물 대사**: 현장감과 캐릭터 성격을 살린 자연스러운 구어·서술체를 사용합니다. 고유 명칭은 낫표(「 」)로 감쌉니다.

## 에셋

| 종류 | 위치 | 내용 |
|---|---|---|
| 3D 모델·라이트맵 | `public/assets/3d/` | 「부정행위」 5개 공간(`oq_*`)의 `.glb`, 블록아웃, 라이트맵(`lamp`, `sky`, `sun`), 인물·소품 모델. 제작 절차는 [3D 현장](../dev/site.md)과 `tools/3d/README.md` |
| 시·도 경계 | `public/assets/geo/` | 대한민국·일본 행정구역 GeoJSON (`tools/build-admin1.mjs`로 생성) |
| 배경·초상 | `public/assets/bg/`, `public/assets/portrait/` | 타이틀 배경 및 예전 방식용 삽화(`tools/process-art.py`로 가공) |

## 사운드

별도 음원 파일 없이 WebAudio API로 실행 중 절차 합성합니다.
- **타이틀·지도**: `public/js/audio.js` (메뉴에서 효과음·배경 음악 음량 개별 조절)
- **3D 현장**: `public/js/site/sfx.js`, `public/js/site/ambience.js` (`M` 키로 음소거 토글)

## 글꼴

- **UI 본문**: Pretendard
- **제목·문서·지문**: Noto Serif KR
- **3D 현장 손글씨 메모**: Nanum Pen Script

글꼴과 지도·3D 라이브러리는 `npm ci`로 설치하며 서버가 `/vendor/` 경로로 제공합니다. 버전과 라이선스는 [기술 구조](../dev/architecture.md)에 있습니다.
