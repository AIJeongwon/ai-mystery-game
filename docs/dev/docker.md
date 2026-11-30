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

DB와 캐시는 내부 네트워크에서 각각 준비 상태를 확인합니다. 현재 사용 기록은 `usage` 볼륨에 보관하며, 게임 세이브는 브라우저에 저장합니다. DB 세이브 및 Valkey 한도 집계는 아래 설계의 후속 작업입니다. 종료할 때 `docker compose down`을 사용하면 볼륨이 유지됩니다. [Compose 서비스 시작 순서](https://docs.docker.com/compose/how-tos/startup-order/)

## 후속 설계

아래 표와 배포 절차는 목표 구성을 설명합니다.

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
- **서버 세이브 (`/api/saves`)**: 계정 없이 무작위 이어하기 코드(해시만 DB 저장)로 세이브를 동기화합니다. `saves`(코드 해시·슬롯·상태 JSON)와 `llm_usage`(호출 로그) 테이블을 사용합니다.
- **한도 집계 (`server/limits.js`)**: 기존 비동기 함수(`takeSlot`, `recordUsage`, `clientState`, `usageSnapshot`)의 백엔드를 메모리에서 `cache`로 이전합니다.
- **Docker 없는 실행 유지**: `DATABASE_URL`과 `CACHE_URL`이 없으면 기존처럼 단일 Node.js 서버(`npm start`)로 동작합니다.

## 환경 변수

| 변수 | 대상 | 용도 |
|---|---|---|
| `ANTHROPIC_API_KEY` | `api` | Claude API 키 (런타임 주입, 이미지 미포함) |
| `ACCESS_CODE`, `ACCESS_MODE` | `api` | 공유 접속 코드, `public` / `local` |
| `DAILY_BUDGET_USD`, `PER_CLIENT_DAILY_CALLS`, `PER_CLIENT_PER_MINUTE` | `api` | 호출 예산·한도 |
| `POSTGRES_PASSWORD`, `DATABASE_URL`, `CACHE_URL` | `db`, `api` | DB 비밀번호 및 연결 주소 |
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
| Caddy 2 | [Apache-2.0](https://github.com/caddyserver/caddy/blob/master/LICENSE) | `web` |
| Node.js 24 | [MIT 및 번들 구성 요소별 조건](https://github.com/nodejs/node/blob/main/LICENSE) | `api`, `web` 빌드 |
| PostgreSQL 16 | [PostgreSQL License](https://www.postgresql.org/about/licence/) | `db` |
| Valkey 8 | [BSD-3-Clause](https://github.com/valkey-io/valkey/blob/8.0/COPYING) | `cache` |

개발용 이미지 태그는 위 주 버전을 따릅니다. 게임이 쓰는 패키지의 라이선스는 [기술 구조](architecture.md)에 있습니다.

- `web` 서버 선택(Caddy vs nginx), `cache` 별도 운용 여부
- 세이브 슬롯 수·크기 상한, 로컬/서버 세이브 충돌 처리 방식
- 배포 도메인, 백업 주기, 자동 배포(GitHub Actions) 전환 시점
