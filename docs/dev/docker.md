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

격리한 Compose 프로젝트(`COMPOSE_PROJECT_NAME`을 따로 주고 끝나면 `down -v`)로 다음을 확인했습니다. Docker Compose v2.15.1, macOS.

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

## 후속 설계

아래 표와 배포 절차는 목표 구성을 설명합니다. 서버 세이브와 한도 집계 이전은 위와 같이 구현했습니다.

표시: **[제안]** 팀 합의 필요 / **[미정]** 미확정 항목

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
| `web` | Caddy [제안] (Apache-2.0) | 정적 파일 서빙, `/api/*` 리버스 프록시, 배포 환경 자동 HTTPS |
| `api` | Node.js (MIT) | LLM 중계(모델·effort 고정), 접속 코드·한도, 서버 세이브, `/api/health` |
| `db` | PostgreSQL (PostgreSQL License) | 서버 세이브, LLM 사용 기록 영속화 |
| `cache` | Valkey [제안] (BSD-3-Clause) | 분당·일일 호출 수, 일일 예산, 접속 코드 잠금 집계 |

- 호스트에는 `web` 포트(`127.0.0.1:5173` 또는 배포 `80/443`)만 노출합니다. `api`는 `front`/`back` 양쪽 네트워크에, `db`·`cache`는 `back` 네트워크에만 둡니다.
- LLM 응답이 최대 90초 걸릴 수 있으므로 `web` 프록시 타임아웃을 90초 이상으로 설정합니다.

## 볼륨

| 볼륨 | 마운트 대상 | 저장 데이터 |
|---|---|---|
| `pgdata` | `db` 데이터 디렉터리 | 서버 세이브, LLM 사용 기록 |
| `cachedata` | `cache` `/data` | 당일 호출 수·예산·잠금 상태 |
| `webdata` | `web` `/data` (배포 전용) | HTTPS 인증서 |

## 접속 제어 및 서버 세이브 [제안]

- **접속 모드 (`ACCESS_MODE`)**: 기존 프록시 헤더 판별 대신 `public`(배포 기본값, 모든 요청에 코드·한도 적용)과 `local`(로컬 개발 전용, 제한 없음)로 단순화합니다. 설정이 누락되면 기본적으로 차단 모드(`public`)로 동작합니다.
- **서버 세이브 (`/api/saves`)** **[구현]**: 계정 없이 무작위 이어하기 코드(해시만 DB 저장)로 세이브를 맡깁니다. `saves`(코드 해시·칸·세이브 글) 표를 씁니다. `llm_usage`(호출 로그) 표는 만들지 않았습니다.
- **한도 집계 (`server/limits.js`)** **[구현]**: 비동기 함수 넷(`takeSlot`, `recordUsage`, `clientState`, `usageSnapshot`)이 `cache`에 셉니다. `cache`가 응답하지 않으면 메모리로 셉니다.
- **Docker 없는 실행 유지** **[구현]**: `DATABASE_URL`·`PGHOST`와 `CACHE_URL`이 없으면 기존처럼 단일 Node.js 서버(`npm start`)로 동작하고, 서버 저장은 꺼집니다.

## 환경 변수

| 변수 | 대상 | 용도 |
|---|---|---|
| `ANTHROPIC_API_KEY` | `api` | Claude API 키 (런타임 주입, 이미지 미포함) |
| `ACCESS_CODE`, `ACCESS_MODE` | `api` | 공유 접속 코드, `public` / `local` |
| `DAILY_BUDGET_USD`, `PER_CLIENT_DAILY_CALLS`, `PER_CLIENT_PER_MINUTE` | `api` | 호출 예산·한도 |
| `POSTGRES_PASSWORD` | `db`, `api` | DB 비밀번호. Compose가 `api`에는 `PGPASSWORD`로 넘김 |
| `PGHOST`·`PGUSER`·`PGDATABASE` 또는 `DATABASE_URL` | `api` | 서버 세이브 DB 연결 (Compose가 채움) |
| `CACHE_URL` | `api` | 한도 집계 Valkey 주소 (Compose: `redis://cache:6379`) |
| `SAVE_PER_MINUTE` | `api` | IP별 분당 저장·불러오기 요청 수 (기본 30) |
| `SITE_ADDRESS` | `web` | 개발 `:8080` / 배포 도메인 |

## 예정 파일 배치 및 단계

```
compose.yaml / compose.override.yaml / compose.prod.yaml
deploy/web/Dockerfile, deploy/web/Caddyfile
deploy/api/Dockerfile, deploy/db/
.dockerignore
```

| 단계 | 브랜치 [제안] | 작업 내용 |
|---|---|---|
| 1 | `feature/docker-compose` | `web`·`api`·`db`·`cache` Compose 구성 **[구현]** (`ACCESS_MODE`, `llm_usage` 기록은 하지 않음) |
| 2 | `feature/server-save` | `/api/saves` 및 이어하기 코드 연동 **[구현]** |
| 3 | `feature/limit-cache` | `server/limits.js`의 집계와 `server/access.js`의 접속 코드 잠금을 `cache`로 이전 **[구현]** |
| 4 | `feature/deploy` | 클라우드 배포, 보호 점검 통과 후 임시 터널 스크립트(`tools/share.mjs` 등) 제거 |

## 사용 이미지와 라이선스

| 이미지 | 라이선스 | 서비스 |
|---|---|---|
| Caddy 2 | [Apache-2.0](https://github.com/caddyserver/caddy/blob/master/LICENSE) | `web` |
| Node.js 24 | [MIT 및 번들 구성 요소별 조건](https://github.com/nodejs/node/blob/main/LICENSE) | `api`, `web` 빌드 |
| PostgreSQL 16 | [PostgreSQL License](https://www.postgresql.org/about/licence/) | `db` |
| Valkey 8 | [BSD-3-Clause](https://github.com/valkey-io/valkey/blob/8.0/COPYING) | `cache` |

개발용 이미지 태그는 위 주 버전을 따릅니다. 게임이 쓰는 패키지의 라이선스는 [기술 구조](architecture.md)에 있습니다.

## 미정 항목 [미정]

- `web` 서버 선택(Caddy vs nginx), `cache` 별도 운용 여부
- 세이브 슬롯 수·크기 상한, 로컬/서버 세이브 충돌 처리 방식
- 배포 도메인, 백업 주기, 자동 배포(GitHub Actions) 전환 시점
