// 실제 Valkey 연결이 필요한 검사: CACHE_URL을 지정하고 node --test tests/integration/cache-limits.test.mjs로 실행한다.
// 임의 접두사의 검사 전용 키만 만들고 지우며, 실제 사용량과 접속 코드 기록은 건드리지 않는다.
import test, { before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@redis/client";
import { reserveCacheSlot, noteCacheCheck } from "../../server/cache-limits.js";

const clients = [];
const createdKeys = new Set();
const limits = { dailyBudgetUsd: 2, perClientDaily: 1500, perClientMinute: 45 };

before(async () => {
  assert.ok(process.env.CACHE_URL, "실제 Valkey 검사를 위해 CACHE_URL이 필요합니다.");
  for (let i = 0; i < 2; i++) {
    const client = createClient({ url: process.env.CACHE_URL, socket: { connectTimeout: 3000, reconnectStrategy: false } });
    client.on("error", () => {}); // 연결 실패는 connect 또는 검사 명령의 거절로 전달한다.
    clients.push(client);
    await client.connect();
  }
});
afterEach(async () => {
  if (createdKeys.size && clients[0]?.isReady) await clients[0].del([...createdKeys]);
  createdKeys.clear();
});
after(async () => {
  await Promise.all(clients.filter(client => client.isOpen).map(client => client.quit()));
});

function slotOptions() {
  const prefix = `test:cache-limits:${randomUUID()}`;
  const keys = { usageKey: `${prefix}:usage`, callsKey: `${prefix}:calls`, minuteKey: `${prefix}:minute`, clientsKey: `${prefix}:clients` };
  for (const key of Object.values(keys)) createdKeys.add(key);
  return { ...keys, ip: "198.51.100.1", limits, dayTtl: 3600 };
}
function checkOptions() {
  const key = `test:cache-checks:${randomUUID()}`;
  createdKeys.add(key);
  return { key, now: Date.now(), windowMs: 15 * 60_000, maxChecks: 8 };
}

test("두 연결에서 60개를 동시에 예약해도 분당 45개까지만 허용한다", async () => {
  const options = slotOptions();
  const results = await Promise.all(Array.from({ length: 60 }, (_, i) => reserveCacheSlot(clients[i % 2], options)));
  assert.equal(results.filter(result => result === null).length, 45);
  assert.equal(results.filter(result => result === "rate_limit").length, 15);
  assert.equal(await clients[0].get(options.minuteKey), "45");
  assert.equal(await clients[0].get(options.callsKey), "45");
  assert.deepEqual(await clients[0].sMembers(options.clientsKey), [options.ip]);
  assert.ok(await clients[0].ttl(options.minuteKey) > 0);
  assert.ok(await clients[0].ttl(options.callsKey) > 0);
  assert.ok(await clients[0].ttl(options.clientsKey) > 0);
});

test("하루 1499회에서 10개가 동시에 들어와도 한 개만 예약한다", async () => {
  const options = slotOptions();
  await clients[0].set(options.callsKey, "1499", { EX: 3600 });
  const results = await Promise.all(Array.from({ length: 10 }, (_, i) => reserveCacheSlot(clients[i % 2], options)));
  assert.equal(results.filter(result => result === null).length, 1);
  assert.equal(results.filter(result => result === "quota").length, 9);
  assert.equal(await clients[0].get(options.callsKey), "1500");
  assert.equal(await clients[0].get(options.minuteKey), "1");
});

test("예산에 도달하면 카운터와 접속자 집합을 만들지 않는다", async () => {
  const options = slotOptions();
  await clients[0].hSet(options.usageKey, { usd: "2" });
  assert.equal(await reserveCacheSlot(clients[1], options), "budget");
  assert.equal(await clients[0].exists([options.callsKey, options.minuteKey, options.clientsKey]), 0);
});

test("분당 기록이 만료되어도 하루 호출 수는 이어진다", async () => {
  const options = slotOptions();
  await clients[0].set(options.callsKey, "45", { EX: 3600 });
  await clients[0].set(options.minuteKey, "45", { EX: 120 });
  assert.equal(await reserveCacheSlot(clients[1], options), "rate_limit");
  await clients[0].pExpire(options.minuteKey, 0);
  assert.equal(await reserveCacheSlot(clients[1], options), null);
  assert.equal(await clients[0].get(options.minuteKey), "1");
  assert.equal(await clients[0].get(options.callsKey), "46");
});

test("새 코드 24개를 동시에 조회해도 8개만 기록하고 같은 코드는 다시 허용한다", async () => {
  const options = checkOptions();
  const hashes = Array.from({ length: 24 }, (_, i) => `hash-${i}`);
  const results = await Promise.all(hashes.map((hash, i) => noteCacheCheck(clients[i % 2], { ...options, hash })));
  assert.equal(results.filter(Boolean).length, 8);
  assert.equal(await clients[0].zCard(options.key), 8);
  const acceptedHash = hashes[results.findIndex(Boolean)];
  assert.equal(await noteCacheCheck(clients[1], { ...options, hash: acceptedHash }), true);
  assert.equal(await noteCacheCheck(clients[1], { ...options, hash: "new-hash" }), false);
  assert.equal(await clients[0].zCard(options.key), 8);
  assert.ok(await clients[0].pTTL(options.key) > 0);
});

test("조회 창이 지난 기록을 지운 뒤 새 코드를 허용한다", async () => {
  const options = checkOptions();
  await clients[0].zAdd(options.key, Array.from({ length: 8 }, (_, i) => ({ score: options.now - options.windowMs, value: `old-${i}` })));
  assert.equal(await noteCacheCheck(clients[1], { ...options, hash: "new-hash" }), true);
  assert.equal(await clients[0].zCard(options.key), 1);
});
