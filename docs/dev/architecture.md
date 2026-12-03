# 기술 구조

코드 배치와 확장 방법을 정리합니다. 검사 절차는 [검증](testing.md), 서버 API는 [서버와 공유](server.md), 3D 현장 상세 구조는 [3D 현장](site.md)을 참고합니다.

## 설계 원칙

1. **데이터와 규칙 분리**: 사건·장소·인물 데이터는 `public/js/data/`, 실행 로직은 `public/js/site/`(3D 현장)와 `public/js/sim/`(예전 방식 규칙 엔진)에 둡니다.
2. **단일 책임**: 기능별 파일 분리로 동시 작업 충돌을 줄입니다.
3. **규칙 엔진 우선 + 오프라인 대안**: 모든 LLM 호출에는 오프라인(규칙 모드) 대안을 함께 둡니다([LLM 연출](../design/llm.md)).

## 기술 스택 및 오픈소스

| 영역 | 구성 |
|---|---|
| 서버 | Node.js 22+, 표준 `node:http` (프레임워크·번들러 없음), `@anthropic-ai/sdk` (`claude-haiku-5-5`, `effort: low` 고정), Docker 구성에서 `pg`(서버 세이브)·`@redis/client`(한도 집계) |
| 클라이언트 | 브라우저 ES 모듈 (빌드 없음), 세계·국가 지도 Canvas 2D (`d3`, `topojson-client`, `world-atlas`), 3D 현장 WebGL (`three`) |
| 글꼴·사운드·저장 | Pretendard, Noto Serif KR, Nanum Pen Script (`/vendor/*` 제공), WebAudio 절차 합성, `localStorage`, 서버 세이브(이어하기 코드, `core/cloud-save.js`) |
| 테스트·린트 | `node --test`, ESLint 9 |

| 패키지 | 버전 | 라이선스 | 용도 |
|---|---|---|---|
| `three` | 0.187.0 | MIT | 3D 현장 렌더링, glb·Draco 로더 (`/vendor/three/`, `site.html` importmap) |
| `d3` | 7.9.2 | ISC | 세계·국가 지도 투영 및 렌더링 |
| `topojson-client` | 3.1.0 | ISC | TopoJSON 지도 데이터 해석 |
| `world-atlas` | 2.0.2 | ISC | 국가 경계 데이터 (50m) |
| Natural Earth 10m admin-1 | 2026-11-19 내려받음 | 퍼블릭 도메인 | 한국·일본 시·도 경계 (`tools/build-admin1.mjs`로 `public/assets/geo/`에 추출) |
| `pretendard` | 1.3.9 | OFL-1.1 | UI 본문 글꼴 |
| `@fontsource/noto-serif-kr` | 5.3.1 | OFL-1.1 | 제목·문서·지문 글꼴 |
| `@fontsource/nanum-pen-script` | 5.3.0 | OFL-1.1 | 3D 현장 수첩 손글씨 글꼴 |
| `@anthropic-ai/sdk` | 1.7.0 | Apache-2.0 | 서버 LLM API 호출 |
| `pg` | 8.23.1 | MIT | 서버 세이브를 PostgreSQL에 저장 (`server/db.js`) |
| `@redis/client` | 6.4.0 | MIT | 한도 집계를 Valkey에 저장 (`server/limits.js`) |
| `eslint`, `globals` | 9.39.5, 17.14.0 | MIT | 정적 분석 (개발 전용) |

## 폴더 구조

```
server/               index(진입점), config, tasks, static, access, limits, llm, health, http
public/
  index.html          타이틀 및 세계·국가 지도 진입 화면
  site.html           3D 현장 전용 화면
  assets/             3d/(glb·라이트맵), geo/(시·도 경계), bg/, portrait/, ui/
  css/                main.css, nation.css, site.css, site-paper.css, site-probe*.css, site-report.css
  js/
    main.js           부팅, 게임 시작, 디버그 유틸리티(__dev)
    audio.js          타이틀·지도 WebAudio 합성
    core/             store(상태 G, 저장), bus(이벤트), util(시드 난수·시간·문자열), geo(시·도 경계)
    data/             cases.js(국가 지도 사건 핀), sites/one-question.js(「부정행위」 데이터), 예전 방식 데이터
    llm/              api.js(호출·재시도·접속 코드), world-rules.js, tasks/(site-npc.js, site-verdict.js, limits.js 등)
    ui/               title.js, map.js, nation.js, fieldwork.js, hud.js, dom.js, panels.js 등
    site/             3D 현장 엔진(engine, state, nav, hud, markers, talk, npc, notebook, report, verdict,
                      travel, records, probe*, photos, fx, sfx, ambience, cheat, cheat-panel)
    sim/, campaign/   예전 방식 규칙 엔진 및 캠페인 엔진
tests/                규칙·콘텐츠·접근 제어·「부정행위」 자동 테스트 (LLM 미호출)
tools/                regression, balance, probe, share, share-check, build-admin1, 3d/(Blender 스크립트)
```

- 3D 에셋(`public/assets/3d/`)은 Git LFS 없이 일반 파일로 보관하며, 가공 전 원본(`tools/_raw/`)은 커밋하지 않습니다.

## 모듈 가져오기 규칙

- 영역 간 참조는 배럴 파일(`sim/world.js`, `sim/press.js`, `data/world.js`, `llm/prompts.js` 등)을 사용합니다.
- **같은 폴더 내에서는 인접 파일을 직접 가져옵니다.** 배럴 파일을 가져오면 순환 참조가 발생합니다.
- `data/`는 다른 영역을 가져오지 않으며, `sim/`과 `site/state.js`·`verdict.js`·`records.js` 등 규칙 모듈은 DOM/UI를 참조하지 않아 Node 테스트에서 직접 실행됩니다.

## 현장 취재 모드 진입 구조

`core/store.js`의 `FIELD_CHAPTERS` 장(현재 `prologue`, 지도에 표시되는 사건은 「부정행위」)에서는 본 게임이 **현장 취재 모드**로 실행됩니다.

- `ui/fieldwork.js`가 `#screen-game`에 `field` 클래스를 붙여 매체 경영 UI를 숨기고(`css/nation.css`), 세계지도에서 국가를 클릭하면 `ui/nation.js`의 시·도 지도를 엽니다.
- 사건 개요에서 `현장으로 이동`을 클릭하면 `/site.html?case=onequestion`으로 이동합니다(처음 시작 또는 다시 취재 시 `&fresh`를 1회 소비 후 URL에서 제거).
- 3D 현장의 약도나 첨삭 화면에서 `세계지도로 나가기`를 클릭하면 `/?resume`으로 복귀합니다.
- `localStorage` 키: `gijeongsasil.save.v1`(본 게임 저장), `gijeongsasil.site.onequestion`(3D 현장 진행), `gijeongsasil.code`(접속 코드), `gijeongsasil.audio`(음량).

## 주요 확장 지점

| 작업 | 수정 위치 | 검증 |
|---|---|---|
| 「부정행위」 사건 내용 수정 | `public/js/data/sites/one-question.js` | `npm run check`, 브라우저 |
| 새 3D 현장·사건 추가 | `data/sites/<이름>.js`, `data/sites/index.js`, `data/cases.js`, `tools/3d/` | `npm test`, `&blockout` |
| LLM 작업 추가·수정 | `llm/tasks/<이름>.js`, `llm/tasks/limits.js`, `server/tasks.js`, `tests/llm-tasks.test.mjs` | `npm test`, `node tools/probe.mjs` |
| 서버 API 추가 | `server/<이름>.js`, `server/index.js` | `node tools/share-check.mjs` |

## 코드 관례

- 주석과 화면 문구는 한국어, 식별자는 영어를 사용합니다. 들여쓰기 2칸, LF, UTF-8(`.editorconfig`).
- 규칙 엔진 난수는 `core/util.js`의 시드 난수를 사용해 테스트와 회귀 지문의 재현성을 유지합니다(오디오·시각 효과 제외).
- 수정 후 반드시 `npm run check`(린트·테스트·회귀 지문)를 실행합니다.
