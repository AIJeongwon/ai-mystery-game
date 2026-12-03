# 검증

코드나 데이터를 수정한 뒤에는 `npm run check`를 실행합니다. 자동 검사는 모두 LLM을 호출하지 않고 오프라인(규칙 모드)으로 실행됩니다.

## 검사 명령

| 명령 | 용도 | API 키 |
|---|---|---|
| `npm run check` | `lint` → `test` → `regress` 순차 실행 | 불필요 |
| `npm run lint` | ESLint 정적 분석 (`no-undef`, 중복 키, 미사용 변수) | 불필요 |
| `npm test` | 자동 테스트 206건 실행 (`tests/*.test.mjs`) | 불필요 |
| `npm run test:http` | 서버 HTTP 테스트 11건 실행 (`tests/http/*.test.mjs`) | 불필요 |
| `npm run regress` | 시뮬레이션 회귀 지문 비교 (`tests/fixtures/regression-baseline.json`) | 불필요 |
| `node tools/share-check.mjs` | 외부 접속 코드·한도·파일 보호 19항목 점검 ([서버와 공유](server.md)) | 필요 |
| `node tools/probe.mjs` | 실행 중인 서버의 실제 LLM 응답 형식 확인 | 필요 |

- `npm test`는 Node 22+ 호환을 위해 `"tests/*.test.mjs"` 글롭 패턴을 사용합니다.
- 회귀 지문이 의도한 규칙·데이터 변경으로 달라졌다면 `node tools/regression.mjs --update`로 기준선을 갱신하고 PR에 사유를 적습니다.

## 주요 테스트 (`tests/`)

| 영역 | 파일 | 확인 내용 |
|---|---|---|
| **「부정행위」 3D 현장** | `one-question.test.mjs` (22) | 노드·블록아웃 정합성, 목표 단일화·정답 비노출, 기록 메모, 깜빡임 정렬, 숨은 IR 반응, 대화 공개 규칙, 추리 평가·최소 보장 점수·무고 지목, 오프라인 완주 |
| **3D 진입·치트** | `nation.test.mjs` (6), `cheat.test.mjs` (6) | 한국·일본 시·도 경계, 사건 핀 정합성, 개요 스포일러 차단, 치트 단계 상태 재현 |
| **3D 엔진·기록** | `site.test.mjs` (17), `prologue.test.mjs` (8), `records.test.mjs` (9) | 엔진 규칙, 이동·충돌, 대화 공개 조건, 기록 화면 판정 |
| **인물 말하기 동작** | `npc.test.mjs` (3) | 말하기 클립 없는 모델의 고개 움직임, 대화 뒤 기본 자세 복귀(회전 누적 없음), 대사 뒤 잦아듦, 클립 위에 더해지는 움직임 |
| **서버 세이브** | `saves.test.mjs` (8) | 메모리 저장소로 저장·불러오기, 코드 정규화와 해시 저장, 칸·메서드·본문 검사, 크기 상한, 분당 한도, 저장소 장애 시 503, 브라우저가 만든 코드의 형식. 실제 PostgreSQL·Valkey 연동은 [Docker 구성과 배포](docker.md)의 "서버 저장 확인" |
| **LLM·서버 보안** | `llm-tasks.test.mjs` (2), `access.test.mjs` (5, 접속 코드 잠금 메모리 경로. Valkey 경로는 [Docker 구성과 배포](docker.md)의 "서버 저장 확인"), `client-safety.test.mjs` (3), `modules.test.mjs` (2) | 작업 목록·스키마 일치, 코드 잠금·출처 검사, XSS 이스케이프, 모듈 임포트 무결성 |
| **LLM 대기열** | `llm-queue.test.mjs` (4) | 대기 중 금액 예산 소진 시 429 응답, 호출 횟수 중복 차감 방지, 모델 오류 후 슬롯 반환, 로컬 요청 제한 범위. 응답은 대역으로 바꾸며 실제 모델 API 호출은 차단 |
| **예전 방식 엔진** | `world`, `press`, `canon`, `campaign`, `content`, `countries`, `save`, `settlement`, `disclosure`, `growth` | 규칙 엔진·콘텐츠 정합성 (`event-impact`, `field-save` 포함. A-1·A-18은 원본 `develop`에서 해결되어 `todo`가 없음) |

## Valkey 대기열 검사

기본 `npm test`의 대기열 검사는 메모리 집계로 실행합니다. 격리된 Valkey 주소를 검사 전용 환경 변수 `LLM_QUEUE_CACHE_URL`로 지정하고 `node --test tests/llm-queue.test.mjs`를 실행하면 같은 4건을 Valkey에서도 확인합니다. 서버의 일일 집계 코드를 그대로 실행하므로 검사 DB의 집계가 증가합니다. 이 검사는 운영 DB가 아닌 별도 검사 환경에서 실행합니다.

Valkey 경로에서는 사용량 정산을 지연시켜 정산이 끝날 때까지 다음 모델 요청이 시작되지 않는 것도 확인합니다. 모델 응답은 두 경로 모두 대역이며 실제 API 키는 사용하지 않습니다.

## 브라우저 수동 확인 방법

화면 레이아웃, 포인터 잠금 조작감, 실제 LLM 응답 품질은 브라우저에서 직접 확인합니다.

### 진입 및 URL 옵션
- `http://localhost:5173/?dev=1`: 타이틀을 건너뛰고 현장 취재 모드 세계지도로 진입
- `http://localhost:5173/?resume`: 저장된 진행 상태로 복귀
- `http://localhost:5173/site.html?case=onequestion&fresh`: 「부정행위」 처음부터 시작
- `http://localhost:5173/site.html?case=onequestion&dev&stage=<단계>`: 지정 단계로 바로 이동
  - 단계 목록: `start`, `taeyun`, `school`, `floor3`, `blink`, `still`, `lab`, `night`, `report`, `written`, `dark`
  - 시연 시에는 `&dev=0`으로 한 번 열어 치트 패널을 비활성화합니다.

### 디버그 콘솔 API (`window.__site`)
- 상태·정보: `__site.st`, `__site.info()`, `__site.ir()`, `__site.npcs()`
- 이동·상호작용: `__site.tp(x, z)`, `__site.tick(초)`, `__site.look("<노드명>")`, `__site.use("<조사점>")`, `__site.travel()`, `__site.contacts()`
- 도구·기록·추리 노트: `__site.tool("phone" | "lens")`, `__site.probe("web" | "stats" | "blink" | "still")`, `__site.book(탭)`, `__site.board()`, `__site.overlay()`, `__site.cine("replay")`
- 주의: 백그라운드(비활성) 탭에서는 `requestAnimationFrame`과 CSS 애니메이션이 멈추므로 `__site.tick(초)`으로 프레임을 진행합니다.

## 시연 순서 자동 브라우저 확인 (2026-12-01)

[시연 순서](../roadmap/one-question-evaluations.md)를 Docker Compose 구성(키 없음, 규칙 모드)과 헤드리스 Chrome(SwiftShader 소프트웨어 렌더링, 1440×900)으로 따라갔습니다. 콘솔 오류는 없었습니다(SwiftShader의 `GPU stall` 성능 경고만 있음).

| 시연 단계 | 확인한 것 |
|---|---|
| 1. 진입 | 타이틀 → 새로 시작 → 세계지도 → 대한민국 → 사건 핀 → 개요 카드 → `현장으로 이동` → 편집국 3D (삼각형 약 22.5만, 드로우콜 199) |
| 2. 기믹 | `stage=night`에서 17번 자리에 앉아 견본 렌즈로 돔 카메라의 적외선 고리가 보임 (`ir()`의 `ring` 켜짐) |
| 3. 기록 | `stage=blink` 복도 영상, `stage=still` 정지 화면이 열리고 버튼·정답표·문제지가 표시됨 |
| 4. 제출 | `stage=written`에서 추리 노트 제출 → `밝혀냈다`(규칙 모드 4/4) → 재현 장면 → 첨삭 → `세계지도로 나가기` → 국가 지도 핀이 `취재 완료` |

- **세계지도 결과 화면**: 브라우저에서 `/api/llm`을 가짜 평가로 바꿔 끼운 **테스트 대역**으로 "AI 평가"(`by: "llm"`) 경로를 확인했습니다. 제출 → `일부만 밝혀냈다` → 세계지도의 사건 개요 카드에 결말·`2 / 4`·데스크 총평·기준별 점, 목표 칸 `취재 완료 · 일부만 밝혀냈다`, 버튼 `재현 장면과 첨삭 보기`(재현 뒤에는 `첨삭 다시 보기`, 누르면 현장에서 첨삭이 열림), `처음부터 다시 취재` 뒤 결과와 목표 체크가 비워짐. 규칙 모드 제출(`규칙 평가 (오프라인)`)도 같은 화면에 나옴. **실제 Claude 모델의 평가는 API 키가 없어 확인하지 못했습니다.**
- 확인하지 못한 것: 실제 GPU에서의 프레임, 포인터 잠금과 실제 마우스 시점 조작(C-13), 소리(C-9), 실제 LLM 대화와 평가. 이동·시점은 `__site` 손잡이로 조작했습니다.
- 헤드리스 SwiftShader에서는 3층(12시험실) 화면 한 장을 캡처하는 데 약 24초가 걸려, 성능 판단에는 쓸 수 없습니다.

## 현재 미확인 범위

- 발표 기기·타 브라우저·발표장 네트워크 환경에서의 실플레이 검증 ([알려진 문제](../roadmap/known-issues.md) C-3)
- WebAudio 합성 사운드 청감 점검 (C-9)
- 다중 기기 동시 공유 접속 및 실제 API 비용·지연 실측 (B-4~B-6)
