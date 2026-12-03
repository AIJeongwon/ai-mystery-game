// 설정과 집계 상태를 검사별 자식 프로세스에 격리한다. 모델 응답만 대역으로 바꾼다.
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { randomUUID } from "node:crypto";
import { setImmediate as nextTurn } from "node:timers/promises";

globalThis.fetch = async () => { throw Error("검사 중 실제 모델 API 호출은 허용하지 않습니다."); };
const mode = process.argv[2];
assert.ok(["budget", "quota", "error", "local"].includes(mode));
let initialUsd = 0;
if (process.env.CACHE_URL) {
  const { createClient } = await import("@redis/client");
  const probe = createClient({ url: process.env.CACHE_URL, socket: { connectTimeout: 3000, reconnectStrategy: false } });
  probe.on("error", () => {}); // 연결 실패는 connect와 명령의 거절로 전달한다.
  try {
    await probe.connect();
    initialUsd = Number(await probe.hGet(`gj:usage:${new Date().toLocaleDateString("sv-SE")}`, "usd")) || 0;
  } finally {
    if (probe.isOpen) await probe.quit();
  }
}
process.env.DAILY_BUDGET_USD = String(initialUsd + (mode === "budget" || mode === "local" ? 0.02 : 100));
const { client, handleLLM, stats } = await import("../../server/llm.js");
const { cacheStatus, cacheClient, usageSnapshot } = await import("../../server/limits.js");
const { MAX_CONCURRENT, PRICE } = await import("../../server/config.js");
if (process.env.CACHE_URL) {
  for (let i = 0; i < 150 && cacheStatus() !== "ok"; i++) await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(cacheStatus(), "ok");
}

let releaseProvider, poolReady, bodyReady, releaseAccounting, accountingReady;
const providerGate = new Promise(resolve => { releaseProvider = resolve; });
const fullPool = new Promise(resolve => { poolReady = resolve; });
const bodiesRead = new Promise(resolve => { bodyReady = resolve; });
const accountingGate = new Promise(resolve => { releaseAccounting = resolve; });
const accountingStarted = new Promise(resolve => { accountingReady = resolve; });
let providerCalls = 0, active = 0, peak = 0, read = 0, settlements = 0;
const cache = cacheClient();
let originalMulti;
if (cache && mode === "budget") {
  originalMulti = cache.multi;
  cache.multi = function (...args) {
    const transaction = originalMulti.apply(this, args);
    const exec = transaction.exec.bind(transaction);
    transaction.exec = async (...execArgs) => {
      settlements++;
      if (settlements === MAX_CONCURRENT) accountingReady();
      await accountingGate;
      return exec(...execArgs);
    };
    return transaction;
  };
}
client.messages.create = async () => {
  const index = ++providerCalls;
  active++;
  peak = Math.max(peak, active);
  if (active === MAX_CONCURRENT) poolReady();
  try {
    await providerGate;
    if (mode === "error" && index <= MAX_CONCURRENT) throw Error("검사용 모델 오류");
    return { usage: { input_tokens: 100_000, output_tokens: 0 }, content: [{ type: "text", text: '{"answer":"검사"}' }], stop_reason: "end_turn" };
  } finally {
    active--;
  }
};
const ip = `q-${mode[0]}-${randomUUID()}`;
const body = JSON.stringify({ task: "npc", messages: [{ role: "user", content: "검사" }], schema: { type: "object", properties: { answer: { type: "string" } }, required: ["answer"], additionalProperties: false } });
function request() {
  const req = Readable.from([Buffer.from(body)]);
  req.headers = { "content-type": "application/json", ...(mode === "local" ? {} : { "x-forwarded-for": ip, "x-access-code": "queue-test-code" }) };
  req.socket = { remoteAddress: "127.0.0.1" };
  req.once("end", () => { if (++read === 32) bodyReady(); });
  const res = { writeHead(status) { this.status = status; }, end(text) { this.body = JSON.parse(text); } };
  return { req, res };
}
async function within(promise) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(Error("대기열 검사가 제한 시간을 넘었습니다.")), 8000); })]);
  } finally {
    clearTimeout(timer);
  }
}

const before = await usageSnapshot();
const responses = [];
const jobs = Array.from({ length: 32 }, () => {
  const { req, res } = request();
  responses.push(res);
  return handleLLM(req, res);
});
try {
  await within(Promise.all([bodiesRead, fullPool]));
  await nextTurn();
  assert.equal(providerCalls, MAX_CONCURRENT);
  releaseProvider();
  if (cache && mode === "budget") {
    await within(accountingStarted);
    await new Promise(resolve => setTimeout(resolve, 30));
    assert.equal(providerCalls, MAX_CONCURRENT, "정산이 끝나기 전에 다음 모델 요청을 시작하면 안 됩니다.");
    assert.ok(responses.every(res => res.status == null));
  }
  releaseAccounting();
  await within(Promise.all(jobs));
  const succeeded = responses.filter(res => res.status === 200 && res.body.ok).length;
  const failed = responses.filter(res => res.status === 500 && res.body.error === "internal").length;
  const budgetBlocked = responses.filter(res => res.status === 429 && res.body.error === "budget").length;
  const expectedCalls = mode === "budget" ? MAX_CONCURRENT : 32;
  const expectedSuccess = mode === "error" ? 24 : expectedCalls;
  assert.equal(providerCalls, expectedCalls);
  assert.equal(succeeded, expectedSuccess);
  assert.equal(failed, mode === "error" ? 8 : 0);
  assert.equal(budgetBlocked, mode === "budget" ? 24 : 0);
  assert.ok(peak <= MAX_CONCURRENT);
  const after = await usageSnapshot();
  const expectedCost = mode === "local" ? 0 : expectedSuccess * 100_000 * PRICE.input / 1e6;
  assert.equal(after.usd, Number((before.usd + expectedCost).toFixed(4)));
  assert.equal(after.calls - before.calls, mode === "local" ? 0 : expectedSuccess);
  let nextError = null;
  if (mode === "budget" || mode === "quota") {
    const next = request();
    await handleLLM(next.req, next.res);
    assert.equal(next.res.status, 429);
    nextError = next.res.body.error;
    assert.equal(nextError, mode === "budget" ? "budget" : "quota");
  }
  console.log(JSON.stringify({ mode, store: after.store, providerCalls, succeeded, failed, budgetBlocked, peak, errors: stats.errors, usageAdded: Number((after.usd - before.usd).toFixed(4)), nextError, realModelApiCalls: 0 }));
} finally {
  releaseProvider();
  releaseAccounting();
  await Promise.allSettled(jobs);
  if (cache) {
    if (originalMulti) cache.multi = originalMulti;
    if (cache.isOpen) await cache.quit();
  }
}
