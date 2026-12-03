// 실제 모델 호출 없이 요청 대기열·한도·오류 응답을 검사한다.
// LLM_QUEUE_CACHE_URL을 명시한 경우에만 격리된 Valkey로 같은 검사를 실행한다.
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const worker = path.join(root, "tests/fixtures/llm-queue-worker.mjs");

async function scenario(mode) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "gijeong-llm-queue-"));
  const inherited = Object.fromEntries(["SystemRoot", "WINDIR", "PATH", "TEMP", "TMP", "USERPROFILE", "LOCALAPPDATA", "APPDATA", "HOME"].filter(key => process.env[key]).map(key => [key, process.env[key]]));
  try {
    const { stdout } = await run(process.execPath, [worker, mode], {
      cwd: root, windowsHide: true, timeout: 20000,
      env: {
        ...inherited,
        ANTHROPIC_API_KEY: "test-not-a-real-key", ANTHROPIC_AUTH_TOKEN: "", ANTHROPIC_BASE_URL: "https://example.invalid",
        ACCESS_CODE: "queue-test-code", CONTAINER_API: "",
        CACHE_URL: process.env.LLM_QUEUE_CACHE_URL || "", PGHOST: "", DATABASE_URL: "",
        PER_CLIENT_DAILY_CALLS: "32", PER_CLIENT_PER_MINUTE: "45", USAGE_FILE: path.join(temp, "usage.json"),
      },
    });
    return JSON.parse(stdout.trim());
  } finally {
    const target = path.resolve(temp);
    if (path.dirname(target) !== path.resolve(os.tmpdir()) || !path.basename(target).startsWith("gijeong-llm-queue-")) throw Error("검사 임시 경로가 아닙니다.");
    await fs.rm(target, { recursive: true, force: true });
  }
}

test("금액 예산을 소진하면 대기 요청을 모델로 보내지 않고 429로 응답한다", async () => {
  const result = await scenario("budget");
  assert.equal(result.providerCalls, 8);
  assert.equal(result.succeeded, 8);
  assert.equal(result.budgetBlocked, 24);
  assert.equal(result.errors, 0);
  assert.ok(result.peak <= 8);
});

test("대기열 예산 재검사가 하루 호출 횟수를 두 번 차감하지 않는다", async () => {
  const result = await scenario("quota");
  assert.equal(result.succeeded, 32);
  assert.equal(result.nextError, "quota");
  assert.equal(result.errors, 0);
});

test("모델 호출 실패 후 슬롯을 반환해 다음 대기 요청을 처리한다", async () => {
  const result = await scenario("error");
  assert.equal(result.providerCalls, 32);
  assert.equal(result.failed, 8);
  assert.equal(result.succeeded, 24);
  assert.equal(result.errors, 8);
  assert.ok(result.peak <= 8);
});

test("로컬 요청에는 외부 접속용 금액 예산과 호출 횟수를 적용하지 않는다", async () => {
  const result = await scenario("local");
  assert.equal(result.succeeded, 32);
  assert.equal(result.usageAdded, 0);
  assert.equal(result.errors, 0);
});
