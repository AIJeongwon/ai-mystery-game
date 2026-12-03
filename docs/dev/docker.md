# Docker 구성과 배포

## 현재 개발용 구성

루트의 [docker-compose.yaml](../../docker-compose.yaml)은 Caddy 2(`web`), Node.js 24(`api`), PostgreSQL 16(`db`), Valkey 8(`cache`) Alpine 이미지를 사용합니다. `.env`에 개발용 `POSTGRES_PASSWORD`를 설정한 뒤 다음 명령으로 실행합니다. 키를 비워 두면 게임은 규칙 모드로 동작합니다.

```sh
docker compose config --quiet
docker compose up --build --wait
docker compose ps
curl -fsS http://127.0.0.1:5173/api/health
```

게임 주소는 `http://127.0.0.1:5173`입니다. Caddy가 게임·지도·글꼴을 제공하고 API 요청을 중계합니다. API는 Compose에서 접속 코드와 공유 한도를 적용합니다. Docker 없이 `npm start`로 실행하면 기존 루프백·터널 판정을 사용합니다.

Compose에서 LLM을 사용하려면 `.env`에 `ANTHROPIC_API_KEY`와 `ACCESS_CODE`를 함께 설정하고, 게임 타이틀의 접속 코드 입력란에 같은 코드를 입력합니다. `ACCESS_CODE`가 비어 있으면 API 키가 있어도 `share_off`로 AI 기능이 비활성화됩니다. 코드 없이도 규칙 모드로 플레이할 수 있습니다.

| 서비스 간 통신 | 하는 일 |
|---|---|
| `web` → `api` | `/api/*` 요청 중계 (`front` 네트워크) |
| `api` → `db` | 서버 세이브 `saves` 표 읽기·쓰기 (`back` 네트워크, `PG*` 환경 변수) |
| `api` → `cache` | 하루 예산·사람별 호출 수 집계, 접속 코드 잠금 (`back` 네트워크, `CACHE_URL`) |

- **서버 세이브**: 게임 메뉴의 "서버에 저장"이 이어하기 코드(20자)를 만들고 세이브(3D 현장 진행 포함)를 `db`에 맡깁니다. 다른 브라우저에서는 타이틀의 "코드로 이어하기"로 불러옵니다. API는 [서버와 공유](server.md)의 `/api/saves`에 있습니다. 브라우저의 `localStorage` 저장은 그대로 유지합니다.
- **한도 집계**: `cache`에 둡니다. `cache`가 응답하지 않으면 `api`는 메모리 집계로 대신하고, `/api/health`의 `services.cache`가 `down`이 됩니다.
- **캐시**: `web`은 Node 서버(`server/static.js`)와 같은 규칙으로 게임 파일에 `Cache-Control: no-cache`(ETag로 재검증, 바뀌지 않았으면 304)를, 버전이 고정된 `/vendor/*`에 하루 캐시를 붙입니다. 업데이트 뒤 브라우저가 예전 모듈과 새 모듈을 섞어 쓰지 않게 하려는 것입니다. API 응답은 `api`의 `no-store`를 그대로 둡니다.
- `/api/health`의 `services`가 `db`·`cache` 연결 상태(`ok` / `down` / `off`)를, `saves`가 서버 저장 사용 가능 여부를 알립니다. `web`을 거쳐 부르면 `remote: true` 응답에도 이 두 값이 실립니다.
- 종료할 때 `docker compose down`을 사용하면 볼륨이 유지됩니다. `-v`를 붙이면 세이브가 지워집니다. [Compose 서비스 시작 순서](https://docs.docker.com/compose/how-tos/startup-order/)

### 서버 저장 확인 (2026-12-01)

별도 `COMPOSE_PROJECT_NAME`을 사용한 격리 환경에서 다음을 확인한 기록입니다. Docker Compose v2.15.1, macOS.

| 확인 | 결과 |
|---|---|
| 네 서비스 기동 | `web`·`api`·`db`·`cache` 모두 healthy |
| `web`을 거친 `/api/health` | `saves: true`, `services: { db: "ok", cache: "ok" }` |
| `PUT /api/saves/1` → `GET` | 새 게임 세이브 54,871바이트를 올리고 같은 바이트로 돌려받음. 없는 코드는 404 |
| `db`의 `saves` 표 | 코드 원문 없이 32바이트 해시와 세이브만 있음 |
| Valkey 집계 | `api` 안에서 자리 잡기 3회와 사용량 기록 뒤 `gj:*` 키 4종 생성, 집계 `store: "cache"` |
| 볼륨을 둔 채 `db`·`cache`·`api` 재생성 | 컨테이너 ID가 바뀐 뒤에도 같은 세이브와 같은 집계를 읽음 |
| 접속 코드 잠금 | `ACCESS_CODE`를 둔 `api`에서 8번 틀려 잠근 뒤 `api`를 다시 만들어도 `locked`. 다른 IP는 통과 |
| `db`를 멈췄을 때 | `/api/health`가 `db: "down"`, `saves: false`. 세이브 요청은 503(`store_down`). 다시 켜면 같은 세이브를 읽음 |

## 현재 구성과 후속 배포 계획

네 서비스, 서버 세이브, Valkey 한도 집계는 개발용 Compose에 구현했습니다. 자동 HTTPS, 별도 운영용 Compose 파일, 접속 모드 설정과 호출 로그 DB 저장은 후속 배포 계획입니다.

표시: **[구현]** 현재 코드에 반영 / **[제안]** 후속 배포 계획 / **[미정]** 미확정 항목

## 컨테이너 구성

```
브라우저 ──▶ web ──────────▶ api ──HTTPS──▶ Claude API
            정적 파일        │
            /api/* 프록시    ├──▶ db     [pgdata]
            (배포: HTTPS)    └──▶ cache  [cachedata]

└──── front 네트워크 ────┘ └──── back 네트워크 ────┘
```

| 서비스 | 이미지 | 역할 |
|---|---|---|
| `web` | Caddy [구현] (Apache-2.0) | 정적 파일 서빙, `/api/*` 리버스 프록시. 자동 HTTPS는 배포 계획 |
| `api` | Node.js (MIT) | LLM 중계(모델·effort 고정), 접속 코드·한도, 서버 세이브, `/api/health` |
| `db` | PostgreSQL (PostgreSQL License) | 서버 세이브. LLM 호출 로그 DB 저장은 미구현 |
| `cache` | Valkey [구현] (BSD-3-Clause) | 분당·일일 호출 수, 일일 예산, 접속 코드 잠금 집계 |

- 호스트에는 `web` 포트(`127.0.0.1:5173` 또는 배포 `80/443`)만 노출합니다. `api`는 `front`/`back` 양쪽 네트워크에, `db`·`cache`는 `back` 네트워크에만 둡니다.
- LLM 응답이 최대 90초 걸릴 수 있으므로 `web` 프록시 타임아웃을 90초 이상으로 설정합니다.

## 볼륨

| 볼륨 | 마운트 대상 | 저장 데이터 |
|---|---|---|
| `pgdata` | `db` 데이터 디렉터리 | 서버 세이브 |
| `cachedata` | `cache` `/data` | 당일 호출 수·예산·잠금 상태 |
| `usage` | `api` `/app/usage` | 캐시 장애 시 메모리로 집계한 하루 합계 파일 |
| `webdata` [제안] | `web` `/data` (배포 전용) | HTTPS 인증서. 현재 Compose에는 없음 |

## 현재 접속 제어와 후속 제안

- **Compose 접속 제어** **[구현]**: `CONTAINER_API=1`인 API는 외부 요청으로 판별해 LLM 접속 코드와 호출 한도를 적용합니다.
- **접속 모드 (`ACCESS_MODE`)** **[제안]**: 기존 프록시 헤더 판별 대신 `public`(배포 기본값, 모든 요청에 코드·한도 적용)과 `local`(로컬 개발 전용, 제한 없음)로 단순화하는 계획입니다. 현재 서버는 이 변수를 사용하지 않습니다.
- **서버 세이브 (`/api/saves`)** **[구현]**: 계정 없이 무작위 이어하기 코드(해시만 DB 저장)로 세이브를 맡깁니다. `saves`(코드 해시·칸·세이브 글) 표를 씁니다. `llm_usage`(호출 로그) 표는 만들지 않았습니다.
- **한도 집계 (`server/limits.js`)** **[구현]**: 비동기 함수 넷(`takeSlot`, `recordUsage`, `clientState`, `usageSnapshot`)이 `cache`에 셉니다. `cache`가 응답하지 않으면 메모리로 셉니다.
- **Docker 없는 실행 유지** **[구현]**: `DATABASE_URL`·`PGHOST`와 `CACHE_URL`이 없으면 기존처럼 단일 Node.js 서버(`npm start`)로 동작하고, 서버 저장은 꺼집니다.

## 환경 변수

| 변수 | 대상 | 용도 |
|---|---|---|
| `ANTHROPIC_API_KEY` | `api` | Claude API 키 (런타임 주입, 이미지 미포함) |
| `ACCESS_CODE` | `api` | 외부 LLM 접속 코드 |
| `ACCESS_MODE` [제안] | `api` | `public` / `local`. 현재 서버에서 사용하지 않음 |
| `DAILY_BUDGET_USD`, `PER_CLIENT_DAILY_CALLS`, `PER_CLIENT_PER_MINUTE` | `api` | 호출 예산·한도 |
| `POSTGRES_PASSWORD` | `db`, `api` | DB 비밀번호. Compose가 `api`에는 `PGPASSWORD`로 넘김 |
| `PGHOST`·`PGUSER`·`PGDATABASE` 또는 `DATABASE_URL` | `api` | 서버 세이브 DB 연결 (Compose가 채움) |
| `CACHE_URL` | `api` | 한도 집계 Valkey 주소 (Compose: `redis://cache:6379`) |
| `SAVE_PER_MINUTE` | `api` | IP별 분당 저장·불러오기 요청 수 (기본 30) |
| `SITE_ADDRESS` [제안] | `web` | 배포 도메인. 현재 Caddy 설정은 `:8080` 고정 |

## 파일 배치와 구현 단계

```
docker-compose.yaml
deploy/web/Dockerfile, deploy/web/Caddyfile
deploy/api/Dockerfile
.dockerignore
```

운영용 Compose 파일과 DB 백업 구성은 후속 제안입니다. 앞의 세 단계는 [PR #18](https://github.com/AIJeongwon/ai-mystery-game/pull/18)의 `feature/server-saves`에서 함께 구현했습니다.

| 단계 | 상태 | 작업 내용 |
|---|---|---|
| 1 | 구현 | `web`·`api`·`db`·`cache` Compose 구성 (`ACCESS_MODE`, `llm_usage` 기록은 하지 않음) |
| 2 | 구현 | `/api/saves` 및 이어하기 코드 연동 |
| 3 | 구현 | `server/limits.js`의 집계와 `server/access.js`의 접속 코드 잠금을 `cache`로 이전 |
| 4 | 후속 제안 | 클라우드 배포, 보호 점검 통과 후 임시 터널 스크립트(`tools/share.mjs` 등) 제거 |

## 사용 이미지와 라이선스

| 이미지 | 라이선스 | 서비스 |
|---|---|---|
| Caddy 2 | [Apache-2.0](https://github.com/caddyserver/caddy/blob/master/LICENSE) | `web` |
| Node.js 24 | [MIT 및 번들 구성 요소별 조건](https://github.com/nodejs/node/blob/main/LICENSE) | `api`, `web` 빌드 |
| PostgreSQL 16 | [PostgreSQL License](https://www.postgresql.org/about/licence/) | `db` |
| Valkey 8 | [BSD-3-Clause](https://github.com/valkey-io/valkey/blob/8.0/COPYING) | `cache` |

개발용 이미지 태그는 위 주 버전을 따릅니다. 게임이 쓰는 패키지의 라이선스는 [기술 구조](architecture.md)에 있습니다.

## 미정 항목 [미정]

- 운영 환경의 도메인·HTTPS 설정, 캐시 장애 시 운영 정책
- 서버 세이브는 현재 3칸·칸당 4MB 상한이며, 로컬/서버 세이브 충돌 정책의 추가 조정 여부
- 배포 도메인, 백업 주기, 자동 배포(GitHub Actions) 전환 시점
