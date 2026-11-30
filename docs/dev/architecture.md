# 기술 구조

코드 배치와 확장 방법을 정리합니다. 검사 절차는 [검증](testing.md), 서버 API는 [서버와 공유](server.md), 3D 현장 상세 구조는 [3D 현장](site.md)을 참고합니다.

## 설계 원칙

1. **데이터와 규칙 분리**: 사건·장소·인물 데이터는 `public/js/data/`, 실행 로직은 `public/js/site/`(3D 현장)와 `public/js/sim/`(예전 방식 규칙 엔진)에 둡니다.
2. **단일 책임**: 기능별 파일 분리로 동시 작업 충돌을 줄입니다.
3. **규칙 엔진 우선 + 오프라인 대안**: 모든 LLM 호출에는 오프라인(규칙 모드) 대안을 함께 둡니다([LLM 연출](../design/llm.md)).

## 기술 스택 및 오픈소스

| 영역 | 구성 |
|---|---|
| 서버 | Node.js 20.12 이상, 표준 `node:http`. 프레임워크와 번들러 없음. LLM은 `@anthropic-ai/sdk`로 `claude-haiku-5-5`, effort `low`만 부름(서버에서 고정) |
| 클라이언트 | 브라우저 기본 ES 모듈(빌드 단계 없음). 지도는 d3, topojson-client, world-atlas(50m)를 Canvas 2D에 그림. 3D 현장(`site.html`)은 three.js(WebGL) |
| 글꼴·소리·저장 | Pretendard, Noto Serif KR(`node_modules`에서 `/vendor/*`로 내보냄), WebAudio 합성, 브라우저 `localStorage` |
| 시험·린트 | Node 내장 시험 러너(`node --test`), ESLint 9 |

| 패키지 | 버전 | 라이선스 | 용도 |
|---|---|---|---|
| d3 | 7.9.2 | ISC | 세계지도 투영과 그리기 |
| three | 0.187 | MIT | 3D 현장. 본체와 glb·Draco 로더를 `/vendor/three/`로 내보내고 `site.html`의 importmap이 가리킨다 |
| topojson-client | 3.1.0 | ISC | 지도 데이터 해석 |
| world-atlas | 2.0.2 | ISC | 나라 경계 데이터 |
| Natural Earth 10m admin-1 | 2026-11-19에 내려받음 | 퍼블릭 도메인 | 시·도 경계 데이터(한국, 일본). npm 꾸러미가 아니다: `tools/build-admin1.mjs`가 뽑아 `public/assets/geo/`에 둔다 |
| pretendard | 1.3.9 | OFL-1.1 | 화면 글꼴 |
| @fontsource/noto-serif-kr | 5.3.1 | OFL-1.1 | 지면·내레이션 글꼴 |
| @fontsource/nanum-pen-script | 5.3.0 | OFL-1.1 | 3D 현장의 수첩과 증거판 손글씨. `/vendor/nanum-pen-script/`로 내보낸다 |
| @anthropic-ai/sdk | 1.7.0 | Apache-2.0 | 서버의 LLM 호출 |
| eslint, globals | 9.39.5, 17.14.0 | MIT | 린트(개발용) |

## 폴더

```
server/        index(진입점) config tasks static access limits llm health http
public/js/
  main.js      부팅, 게임 시작, 개발용 손잡이          audio.js  효과음·음악 합성
  core/        store(게임 상태 G, 저장, 현장 취재로 진행하는 장)  bus(이벤트)  util(씨앗 난수, 시간, 문자열)
               geo(시·도 경계 자료 읽기. 화면을 모름)
  data/        내용과 수치. 다른 영역을 가져오지 않는 순수 정의
               countries categories outlets cities actors agendas names labels progress
               cases(시·도 지도가 있는 나라, 국가 지도에 꽂히는 사건 핀과 개요)
    events/    사건 유형 40가지. 분야별 파일을 index.js가 EVENT_TYPES로 모음
  sim/         규칙 엔진. 화면을 모름
               clock director chronicle rivals canon lore
    world/     query actors feed seeds narrative events schedule tick
    press/     base notebook investigate trust disclosure travel money reach judge publish
               readership aftermath growth bureaus staff settlement draft
  llm/         api(호출, 재시도, 연결 상태, 접속 코드)  world-rules(모든 프롬프트의 세계 규칙)
    tasks/     작업별 스키마와 요청 조립. limits.js에 작업 목록과 출력 상한
  campaign/    engine(비트 진행, 목표 평가)  chapters(장 등록. 목록 순서 = 진행 순서)
    prologue/  ch1/    장마다 폴더 하나. prologue는 현장(3D)까지 데려가는 목표만 가진다(field: true)
  ui/          dom map hud drawers panels manage detail interview editor cutscene casefile title
               nation(국가 지도: 시·도, 사건 핀, 개요, 떠나는 연출)  fieldwork(현장 취재 모드: 세계지도 → 국가 지도 → 사건 → 현장을 잇는다)
  site/        3D 현장 (site.html에서 따로 열린다. 본 게임에서는 ui/fieldwork가 주소로 넘어오고, 약도의 "세계지도로 나간다"가 /?resume으로 돌아간다.
               저장은 따로다: 본 게임은 현장의 저장에서 지금 있는 곳과 시각만 읽는다)
               main engine(불러오기, 이동, 조사점, 빛) state(규칙. 화면을 모름) nav(길 찾기, 충돌)
               markers(색연필 표시) inspect(3D 열람) talk(대화 덮개) npc hud props ambience
               reason(잇기·판본 비교·시간 띠·빈칸 추리·수첩 쪽의 규칙. 화면을 모름)
               notebook(수첩) board(증거판) photos(화면을 잘라 증거 사진으로) sfx(합성 효과음)
               records(조사 방식의 규칙: 검색, 오려 두기, 장부·돈 흐름·답안 대조의 판정. 화면을 모름)
               probe(조사 방식 화면의 공통 틀) probe-web(공개 정보) probe-ledger(장부)
               probe-flow(금융 시간 띠) probe-answers(답안 대조)
               desk(임시 책상. 2D이고 three.js와 engine을 불러오지 않는다. 수첩과 증거판은 그대로 쓴다)
               travel(약도. 장소를 옮긴다. 갈 수 있는 곳과 걸리는 시간은 state가 정한다)
               현장의 내용(조사점, 인물, 열람, 물음, 시한, 연결, 추리, 기록)은 data/sites/에 있다
               index.js가 현장 목록(SITES)과 사건 목록(CASES)을 모은다. kind가 "desk"이면 main이 engine 대신 desk를 연다
               save가 같은 현장들은 한 사건이다(프롤로그의 네 장소). 상태 하나를 함께 쓰고,
               장소를 옮길 때마다 페이지를 새로 연다. 다음 사건으로는 state.carryInto가 상태를 넘긴다
               수첩과 증거판의 스타일은 css/site-paper.css, 조사 방식 화면과 책상은 css/site-probe.css
tests/         시험. LLM을 부르지 않음
tools/         regression balance probe / share share-check guest-preview / process-art
               build-admin1(시·도 경계 자료 만들기: Natural Earth 10m admin-1 → public/assets/geo/admin1-<나라 번호>.json)
  3d/          Blender 스크립트: 방 만들기, 조명 굽기, 소품, 내보내기 (README.md)
```

3D 에셋(`public/assets/3d/`, glb와 구운 조명 그림)은 Git LFS 없이 일반 파일로 저장소에 들어 있습니다. 가공 전 원본(`tools/_raw/`)은 올리지 않습니다. 만드는 순서는 [`tools/3d/README.md`](../../tools/3d/README.md)에 있습니다.

### 묶음 파일과 가져오기 규칙

## 모듈 가져오기 규칙

### 현장 취재 모드

`core/store.js`의 `FIELD_CHAPTERS`에 든 장(지금은 프롤로그)에서는 본 게임이 **현장 취재 모드**로 열립니다. `main.js`가 세계의 시계를 돌리지 않고, `ui/fieldwork.js`가 `#screen-game`에 `field`를 붙여 경영 화면을 치웁니다(`css/nation.css`). 세계지도는 `ui/map.js`의 `setField()`로 사건 수와 들어갈 수 있는 나라를 띄우고, 나라를 누르면(`map:country`) `ui/nation.js`의 국가 지도가 열립니다.

- 국가 지도는 지도를 그리고 고르게 할 뿐입니다. 어떤 사건이 어디에 있고 어디까지 했는지는 `fieldwork`가 넘겨줍니다(`data/cases.js`의 핀 + 현장의 저장에서 읽은 상태).
- 시·도 경계는 한 번만 투영해 `Path2D`로 두고, 옮기기와 확대는 변환만 바꿉니다(세계지도와 같은 방식). 둘레의 다른 나라는 세계지도의 자료를 같은 투영으로 흐리게 깝니다.
- 현장으로 떠나면 페이지가 `/site.html?case=<사건>`으로 바뀝니다. 처음 떠날 때와 "처음부터 다시"일 때만 `&fresh`가 붙고, 현장은 그것을 한 번 쓰고 주소에서 뗍니다(새로 고침해도 진행이 지워지지 않게).
- 진행 표시는 `G.campaign.flags`의 `nationOpened`, `caseSeen`, `departed`입니다. 프롤로그 장은 다음 장으로 넘어가지 않습니다(현장의 결과를 본 게임이 받는 방법이 **미정**입니다).
- 새 사건을 지도에 올리려면 `data/cases.js`의 `CASE_PINS`에 한 줄을 더합니다. 새 나라의 지도는 `tools/build-admin1.mjs`의 `COUNTRIES`와 `data/cases.js`의 `NATION_MAPS`에 더하고 도구를 다시 돌립니다.

- 다른 영역에서는 묶음 파일을 가져옵니다(`import { publish } from "../sim/press.js"`). **같은 폴더 안에서는 옆 파일을 직접 가져옵니다**(`sim/press/publish.js`에서 `import { notes } from "./notebook.js"`). 묶음 파일을 가져오면 서로 물립니다.
- 있는 파일에 함수를 더할 때는 `export`만 붙이면 됩니다(묶음 파일은 `export *`). 폴더에 파일을 새로 만들면 묶음 파일에 한 줄을 더합니다.
- `data`는 다른 영역을 가져오지 않습니다. `sim`과 장 정의(`campaign/<장>/`)는 `ui`를 가져오지 않고, 화면에 알릴 일은 이벤트로 내보냅니다. 그래서 규칙 엔진은 Node에서 그대로 돌고, 시험·밸런스 봇·회귀 도구가 이 성질에 기대고 있습니다. 화면을 아는 캠페인 코드는 `campaign/engine.js`뿐입니다.

## 현장 취재 모드 진입 구조

`core/store.js`의 `FIELD_CHAPTERS` 장(현재 `prologue`, 지도에 표시되는 사건은 「부정행위」)에서는 본 게임이 **현장 취재 모드**로 실행됩니다.

- `ui/fieldwork.js`가 `#screen-game`에 `field` 클래스를 붙여 매체 경영 UI를 숨기고(`css/nation.css`), 세계지도에서 국가를 클릭하면 `ui/nation.js`의 시·도 지도를 엽니다.
- 사건 개요에서 `현장으로 이동`을 클릭하면 `/site.html?case=onequestion`으로 이동합니다(처음 시작 또는 다시 취재 시 `&fresh`를 1회 소비 후 URL에서 제거).
- 3D 현장의 약도나 첨삭 화면에서 `세계지도로 나가기`를 클릭하면 `/?resume`으로 복귀합니다.
- `localStorage` 키: `gijeongsasil.save.v1`(본 게임 저장), `gijeongsasil.site.onequestion`(3D 현장 진행), `gijeongsasil.code`(접속 코드), `gijeongsasil.audio`(음량).

## 주요 확장 지점

| 작업 | 수정 위치 | 검증 |
|---|---|---|
| 사건 유형 추가 | `data/events/<분야>.js`에 항목 하나 | `npm test` (콘텐츠 검사) |
| 의제·행위자·도시·경쟁사 추가 | `data/agendas.js`, `actors.js`, `cities.js`, `outlets.js` | `npm test` |
| 설비·역량·각인 추가 | `data/progress.js`에 정의 + 효과를 읽는 규칙(`sim/press/…`, `sim/canon.js`) | `npm test`, 브라우저 |
| 취재·경영 규칙 고치기 | `sim/press/`의 해당 파일 | `npm test`. 지문이 바뀌면 기준선 갱신 |
| 세계 규칙 고치기 | `sim/world/`의 해당 파일 | 위와 같음 |
| LLM 작업 추가 | `llm/tasks/<이름>.js` + `llm/tasks/limits.js` + `llm/prompts.js` + `server/tasks.js` | `npm test`, `node tools/probe.mjs` |
| 프롬프트 고치기 | `llm/tasks/<이름>.js` | 브라우저에서 실제 응답 확인 |
| 캠페인 장 추가 | `campaign/<장>/` 폴더 + `campaign/chapters.js`에 한 줄 | `npm test` (캠페인 검사), 브라우저 |
| 3D 현장·장소 추가 | `data/sites/<이름>.js` + `data/sites/index.js` + 자리 이름을 적은 `tools/3d/<이름>_layout.py`와 블록아웃 glb. 엔진(`site/engine.js`)에는 특정 현장의 내용을 적지 않는다 | `npm test` (자리 이름, 카드의 맞물림, 규칙만으로 끝까지), 브라우저 `&blockout` |
| 서랍(도크) 추가 | `ui/drawers.js`에 한 줄 + `ui/panels.js`의 `RENDER`에 그리는 함수 | 브라우저 |
| 서버 주소(API) 추가 | `server/<이름>.js` + `server/index.js`의 분기 한 줄 | `node tools/share-check.mjs` |

**사건 유형.** 필드 설명은 `data/events/_helpers.js` 머리에 있습니다.

- 규칙 서사 틀(`fb`)은 LLM이 없을 때 쓰입니다. 빠뜨리면 규칙 모드에서 그 유형이 깨집니다(콘텐츠 검사가 잡음).
- 일정으로 잡히게 하려면 `data/agendas.js`의 `SCHEDULE_KINDS`에도 넣습니다.
- 파일 안의 항목 순서와 `index.js`의 펼치는 순서가 무작위 뽑기의 순서입니다. 유형을 더하거나 옮기면 같은 씨앗에서도 세계가 달라져 회귀 지문이 바뀝니다. 이것은 정상이고 기준선을 새로 적습니다.
- 종결 영향(`impact`)은 `stab`, `appr`, `econ`, `tens`, `rep`만 반영됩니다([알려진 문제](../roadmap/known-issues.md) A-18).

**LLM 작업.**

1. `llm/tasks/<이름>.js`에 스키마와 요청 조립 함수를 만듭니다. `task` 이름, `maxTokens: TASK_LIMITS.<이름>`을 넣고 시스템 프롬프트에 `WORLD_RULES_TEXT`를 넣습니다.
2. `llm/tasks/limits.js`의 `TASK_LIMITS`와 `server/tasks.js`의 `TASK_CAPS`에 같은 이름을 넣습니다. 서버 쪽을 빠뜨리면 공유 접속자의 호출이 거절됩니다.
3. `llm/prompts.js`에 `export * from "./tasks/<이름>.js"` 한 줄, `tests/llm-tasks.test.mjs`의 요청 목록에 한 줄을 더합니다.
4. 부르는 쪽에 규칙 기반 대안을 둡니다.

**캠페인 장.** 장이 내보내는 항목과 정할 것은 [사건 설계](../case-requirements.md)를 봅니다. 엔진과 화면에는 특정 장의 내용을 적지 않습니다.

## 코드 관례

- 주석과 화면 문구는 한국어, 식별자는 영어를 사용합니다. 들여쓰기 2칸, LF, UTF-8(`.editorconfig`).
- 규칙 엔진 난수는 `core/util.js`의 시드 난수를 사용해 테스트와 회귀 지문의 재현성을 유지합니다(오디오·시각 효과 제외).
- 수정 후 반드시 `npm run check`(린트·테스트·회귀 지문)를 실행합니다.
