#!/usr/bin/env bash
set -euo pipefail

# 임시 CI 러너의 개발용 web을 통해 실제 게임 상태를 저장한다.
url=http://127.0.0.1:5173/api/saves/1
resume_header="X-Resume-Code: $(openssl rand -hex 16)"
expected="$RUNNER_TEMP/save.json"
node --input-type=module -e '
  import { newGame } from "./public/js/core/store.js";
  console.log(JSON.stringify(newGame({ reporter: "검사", outlet: "검사일보", seed: 41 })));
' > "$expected"

curl --fail --silent --show-error --output /dev/null -X PUT \
  -H "$resume_header" -H 'Content-Type: application/json' --data-binary "@$expected" "$url"

check_save() {
  curl --fail --silent --show-error --retry 8 --retry-connrefused -H "$resume_header" "$url" \
    | jq -es --slurpfile expected "$expected" '. == $expected'
}
check_save

before=$(docker compose ps -q db)
test -n "$before"
docker compose up --wait --no-deps --force-recreate db
after=$(docker compose ps -q db)
test -n "$after"
test "$before" != "$after"
# API 메모리에서 이전 응답을 재사용할 가능성도 제거한다.
docker compose up --wait --no-deps --force-recreate api
check_save
