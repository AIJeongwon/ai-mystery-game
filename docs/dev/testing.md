# 검증

코드나 데이터를 수정한 뒤에는 `npm run check`를 실행합니다. 자동 검사는 모두 LLM을 호출하지 않고 오프라인(규칙 모드)으로 실행됩니다.

## 검사 명령

| 명령 | 용도 | API 키 |
|---|---|---|
| `npm run check` | `lint` → `test` → `regress` 순차 실행 | 불필요 |
| `npm run lint` | ESLint 정적 분석 (`no-undef`, 중복 키, 미사용 변수) | 불필요 |
| `npm test` | 자동 테스트 181건 실행 (`tests/*.test.mjs`) | 불필요 |
| `npm run test:http` | 서버 HTTP 테스트 10건 실행 (`tests/http/*.test.mjs`) | 불필요 |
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
| **LLM·서버 보안** | `llm-tasks.test.mjs` (2), `access.test.mjs` (5), `client-safety.test.mjs` (3), `modules.test.mjs` (2) | 작업 목록·스키마 일치, 코드 잠금·출처 검사, XSS 이스케이프, 모듈 임포트 무결성 |
| **예전 방식 엔진** | `world`, `press`, `canon`, `campaign`, `content`, `countries`, `save`, `settlement`, `disclosure`, `growth` | 규칙 엔진·콘텐츠 정합성 (`event-impact`, `field-save` 포함. A-1·A-18은 원본 `develop`에서 해결되어 `todo`가 없음) |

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

## 현재 미확인 범위

- 발표 기기·타 브라우저·발표장 네트워크 환경에서의 실플레이 검증 ([알려진 문제](../roadmap/known-issues.md) C-3)
- WebAudio 합성 사운드 청감 점검 (C-9)
- 다중 기기 동시 공유 접속 및 실제 API 비용·지연 실측 (B-4~B-6)
