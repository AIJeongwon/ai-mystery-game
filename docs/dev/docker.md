# Docker 구성과 배포

> **설계안(미구현)**입니다. 현재 게임은 단일 Node.js 서버로 동작하며([서버와 공유](server.md)), 이 문서는 Docker Compose 기반 다중 컨테이너 구성과 서버 배포 계획을 정리합니다. Kubernetes는 사용하지 않습니다.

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
| 1 | `feature/docker-compose` | `web`·`api`·`db` Compose 구성, `ACCESS_MODE`, `llm_usage` 기록 |
| 2 | `feature/server-save` | `/api/saves` 및 이어하기 코드 연동 |
| 3 | `feature/limit-cache` | `cache` 추가 및 `server/limits.js` 이전 |
| 4 | `feature/deploy` | 클라우드 배포, 보호 점검 통과 후 임시 터널 스크립트(`tools/share.mjs` 등) 제거 |

## 미정 항목 [미정]

- `web` 서버 선택(Caddy vs nginx), `cache` 별도 운용 여부
- 세이브 슬롯 수·크기 상한, 로컬/서버 세이브 충돌 처리 방식
- 배포 도메인, 백업 주기, 자동 배포(GitHub Actions) 전환 시점
