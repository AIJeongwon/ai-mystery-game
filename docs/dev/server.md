# 서버와 공유

서버(`server/`)는 세 가지 역할을 맡습니다. 게임 상태는 서버에 저장하지 않으며, 진행 데이터는 브라우저 `localStorage`에 저장됩니다.

1. `public/`과 허용된 `/vendor/*` 정적 파일 제공 (패키지 목록은 [기술 구조](architecture.md) 참고)
2. `/api/llm` 요청을 Claude API로 중계 (모델·effort 고정, API 키 서버 보관)
3. 외부(공유 주소) 접속 요청에 접속 코드 및 호출 한도 적용

| 파일 | 역할 |
|---|---|
| `index.js`, `http.js` | HTTP 서버 진입점, 라우팅, JSON 응답·본문 파싱 |
| `config.js`, `tasks.js` | 경로, `.env`, 모델·한도 설정, 토큰 단가(`PRICE`), 허용 작업 목록·출력 상한(`TASK_CAPS`) |
| `static.js` | `public/` 및 `/vendor/*` 정적 파일 서빙 |
| `access.js`, `limits.js` | 로컬·외부 접속 판별, 접속 코드 검증·잠금, 일일 예산·IP별 호출 수 집계 |
| `llm.js`, `health.js` | `POST /api/llm`, `GET /api/health` |

## 실행과 환경 변수

`npm start`(또는 `start-game.bat`)로 `http://localhost:5173`에 뜹니다. `npm run dev`는 서버 파일이 바뀌면 다시 시작합니다. Docker 없이 실행한 서버는 항상 `127.0.0.1`에만 묶이므로 같은 공유기의 다른 기기에서도 직접 접속할 수 없습니다. 값은 `.env`에 두고 저장소에 올리지 않습니다(이름만 적은 `.env.example`을 복사해 씀). `.env`가 없어도 서버는 뜨고 게임은 규칙 모드로 돕니다.

| 변수 | 설명 |
|---|---|
| `ANTHROPIC_API_KEY` | Claude API 키(`ANTHROPIC_AUTH_TOKEN` 허용). 서버 전용이며 클라이언트로 전달되지 않음 |
| `ACCESS_CODE` | 외부 접속자용 공유 접속 코드. 비워 두면 외부 접속자에게 AI 기능을 열지 않음(`share_off`) |
| `DAILY_BUDGET_USD` | 외부 접속자 전체 일일 예산 (USD) |
| `PER_CLIENT_DAILY_CALLS`, `PER_CLIENT_PER_MINUTE` | IP별 일일·분당 호출 상한 |
| `PORT`, `USAGE_FILE` | 서버 포트(기본 `5173`), 일일 사용량 기록 파일 경로 |

## API 명세

- **`GET /api/health`**: 로컬 요청에는 LLM 활성 여부, 모델, 호출 통계, 한도·사용량을 반환합니다. 외부 요청에는 활성 여부, 모델명, `needCode`, `reason`(`need_code`, `bad_code`, `locked`, `share_off`, `budget`, `quota`, `rate_limit`, `null`)만 반환합니다.
- **`POST /api/llm`**: 512KB 이하 JSON 본문만 허용합니다. `Content-Type: application/json`이 아니면 `415`, 로컬 요청에서 `Origin`이 `Host`와 다르면 `403`으로 거절해 교차 출처 호출을 차단합니다. 동시 호출은 최대 8건이며 초과 요청은 대기열에 들어갑니다. SDK 재시도는 최대 2회, 타임아웃은 90초입니다.

| 요청 필드 | 설명 |
|---|---|
| `task`, `schema` | 작업 ID와 JSON 스키마. 외부 접속자는 `server/tasks.js`의 6개 작업만 허용하며 스키마 필수 |
| `system`, `messages` | 시스템 프롬프트(최대 40,000자), 대화 배열(최근 40건, 건당 최대 24,000자) |
| `maxTokens` | 출력 상한. 등록된 작업은 작업별 상한 적용, 로컬 미등록 작업은 최대 16,000으로 제한 |
| `thinking`, `cache` | `true` 시 추론(`adaptive`) 활성화 / 시스템 프롬프트 캐시 적용 |

| 응답 상황 | HTTP 상태 | 본문 |
|---|---|---|
| 성공 | 200 | `{ ok: true, data, ms, stop }` (스키마 생략 시 `text`) |
| 모델 응답 오류 | 200 | `{ ok: false, error }` (`truncated`, `bad_json`, `refusal`, `empty`) |
| 요청 형식·크기·타입 오류 | 400 / 413 / 415 | `bad_request` / `invalid json` / `payload too large` / `content_type` |
| 출처 차단 (로컬) | 403 | `origin` |
| 코드·키 인증 실패 | 401 | `need_code`, `bad_code`, `locked`, `share_off`, `auth` |
| 한도 초과 | 429 | `budget`, `quota`, `rate_limit` |
| Claude API 오류 / 키 없음 / 내부 오류 | 502 / 503 / 500 | `network`, `api_error` / `no_api_key` / `internal` |

## 접속 코드와 한도

프록시 전달 헤더(`cf-connecting-ip`, `x-forwarded-for`, `x-real-ip`, `cf-ray`)가 하나라도 있으면 **외부 접속**, 없으면 **로컬 접속**으로 판별합니다.

- 접속 코드는 SHA-256 해시를 상수 시간 비교로 검증합니다. 실제 LLM 요청에서 8회 연속 실패하면 15분간 잠깁니다. 상태 조회(`/api/health`)는 실패 횟수를 늘리지 않지만, 15분 내 서로 다른 코드 8개 초과 대입 시 `rate_limit`을 반환합니다.
- 일일 예산은 `server/usage.json`에 기록되며, IP별 호출 수와 잠금은 메모리에 보관되어 서버 재시작 시 초기화됩니다.
- 코드 없이 접속한 사용자도 오프라인(규칙 모드)으로 플레이할 수 있습니다.

## 임시 터널 공유

`node tools/share.mjs`(또는 `share-game.bat`)는 포트 `5180`으로 서버를 띄우고 `cloudflared` 임시 터널을 연결합니다. `cloudflared` 바이너리는 저장소에 포함되지 않으며, 시스템 설치 또는 `tools/bin/` 배치가 필요합니다.

| 점검 도구 | 용도 |
|---|---|
| `node tools/share-check.mjs` | 테스트 서버(5191)에 외부 헤더를 붙여 인증·한도·파일 보호 19항목 점검 (실제 API 약 10회 호출) |
| `node tools/guest-preview.mjs` | 터널 없이 외부 접속자 화면을 `http://localhost:5192`에서 미리 보기 |
| `node tools/probe.mjs` | 실행 중인 서버의 LLM 응답 형식 확인 |

개발용 Compose 실행 방법과 배포 설계는 [Docker 구성](docker.md)에 있습니다.
