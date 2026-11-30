# GitHub Actions 검사

PR을 열거나 다시 열 때, 또는 PR 브랜치에 커밋을 추가할 때 검사합니다. ①~③은 모든 PR에서 실행하고, ④~⑤는 변경 경로로 실행 여부를 정합니다. PR의 **Checks** 탭에서 각 검사와 실패한 단계를 확인할 수 있습니다.

| 워크플로 | 실행 조건 | 검사 내용 |
|---|---|---|
| [① 코드 품질 검사](../.github/workflows/code-quality.yml) | 모든 PR | ESLint로 정의되지 않은 변수, 중복 키, 상수 재할당 등 코드 오류를 찾습니다. |
| [② 게임 기능 검사](../.github/workflows/game-tests.yml) | 모든 PR | 전체 Node 테스트로 핵심 규칙, 캠페인 진행, 저장·복구를 검사합니다. 이어서 30일 시뮬레이션의 상태 지문을 저장소의 기준선과 비교합니다. |
| [③ 콘텐츠·에셋 무결성 검사](../.github/workflows/content-integrity.yml) | 모든 PR | 사건의 필수 데이터, 증거·추리·장소 간 참조, 지도 좌표, 초상·컷신·현장 에셋 파일을 확인합니다. |
| [④ 컨테이너 빌드·기동 검사](../.github/workflows/container-build.yml) | 관련 경로가 바뀐 PR | Compose 설정을 검사하고 이미지를 빌드합니다. 서비스가 기동하면 웹을 통해 요청한 `/api/health`의 JSON 응답에서 `ok`가 참인지 확인합니다. |
| [⑤ 컨테이너 연동·저장 검사](../.github/workflows/container-storage.yml) | 관련 경로가 바뀐 PR | 웹을 통해 새 게임 상태를 서버에 저장하고 조회합니다. 볼륨을 유지한 채 DB 컨테이너를 재생성하고 ID 변경을 확인합니다. API도 새로 기동한 뒤 같은 이어하기 코드로 조회해 원본 JSON과 비교합니다. |

④~⑤의 관련 경로는 `public/`, `server/`, `deploy/`, 루트의 npm 패키지 명세·잠금 파일, Compose 파일, `.env.example`, Dockerfile, `.dockerignore`, 해당 워크플로 파일입니다. ⑤는 [저장 검사 스크립트](../tools/ci/container-storage.sh)가 바뀌어도 실행합니다. 문서만 바꾸면 ①~③이 실행됩니다. [GitHub Actions 경로 필터 문법](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onpushpull_requestpull_request_targetpathspaths-ignore)

## 로컬에서 재현하기

①~③은 CI와 같은 Node.js 24 환경에서 아래 명령으로 재현합니다. 게임은 규칙 모드로 실행하므로 모델 API 키가 필요하지 않습니다. ③은 전체 테스트 중 콘텐츠 관련 파일을 별도로 실행하여 PR에서 실패 원인을 바로 확인할 수 있게 합니다.

```sh
npm ci
npm run lint
npm test
npm run regress
node --test tests/content.test.mjs tests/campaign.test.mjs tests/site.test.mjs tests/prologue.test.mjs tests/nation.test.mjs tests/site-assets.test.mjs
```

## 컨테이너 검사의 전제

④~⑤는 저장소 루트의 [docker-compose.yaml](../docker-compose.yaml)을 사용합니다. 현재 서버는 브라우저에 게임을 저장하며 서버 저장 API는 후속 구현 항목입니다. 이 상태에서는 ⑤의 첫 저장 요청이 HTTP 404로 실패합니다. [Docker 구성과 배포](dev/docker.md)

④~⑤는 개발용 Compose가 웹을 `127.0.0.1:5173`에 열고, ⑤는 서비스 이름이 `db`, `api`라고 가정합니다. ⑤에서 사용하는 `PUT /api/saves/1`, `GET /api/saves/1`, `X-Resume-Code` 헤더와 게임 상태 JSON 직접 반환은 설계안을 바탕으로 한 검사 가정입니다. 서버 저장을 구현하는 PR에서 실제 요청·응답 형식과 맞춰야 합니다.

로컬에서 재현할 때는 별도 작업 사본과 비어 있는 검사 전용 Compose 프로젝트를 사용합니다. 위 포트를 비워 두고 다음을 실행합니다. 마지막 명령은 해당 프로젝트의 DB와 API 컨테이너를 재생성합니다. [Compose 기동 옵션](https://docs.docker.com/reference/cli/docker/compose/up/)

```sh
export COMPOSE_PROJECT_NAME="mystery-ci-$(date +%s)-$$"
export POSTGRES_PASSWORD="$(openssl rand -hex 24)"
export RUNNER_TEMP="$(mktemp -d)"
docker compose config --quiet
docker compose up --build --wait
curl -fsS http://127.0.0.1:5173/api/health | jq -e '.ok == true'
bash tools/ci/container-storage.sh
```

## 로컬 검증 기록

2026-11-30에 `actionlint 1.7.7`로 워크플로 5개의 구문을 확인했습니다. GitHub 호스팅 러너 실행 기록은 아직 없습니다.

| 검사 환경 | 결과 |
|---|---|
| Linux x86-64, Node.js 24, 새 `npm ci` 설치 | ESLint 통과. 전체 테스트 99건 통과·기존 TODO 2건. 30일 회귀 지문 일치. 콘텐츠 검사 43건 통과·기존 TODO 1건 |
| macOS ARM64, Node.js 24 | 테스트 개수와 결과는 같고 회귀 지문은 불일치 |
| 로컬 Docker Desktop, 개발용 Compose | 4개 서비스 모두 healthy. 게임 화면, D3·Three.js 파일 및 웹을 거친 API 상태 조회 HTTP 200 |
| 서버 저장 검사 | `PUT /api/saves/1`이 HTTP 404를 반환해 중단 |
| 별도 PostgreSQL 볼륨 검사 | 검사 전용 DB에 기록한 행을 DB 컨테이너 재생성 후 다시 조회 |
