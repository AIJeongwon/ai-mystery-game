// 바깥 접속자의 한도 집계 — 하루 예산(금액), 사람별 하루 호출 수, 사람별 분당 호출 수
// CACHE_URL이 있으면 Valkey(Compose의 cache 컨테이너)에 세어 API 컨테이너를 다시 만들어도 이어진다.
// 없거나 캐시가 응답하지 않으면 메모리에 세고 하루 합계만 파일(usage.json)에 남긴다.
// 바깥에서 부르는 함수는 넷(takeSlot, recordUsage, clientState, usageSnapshot)이고 모두 비동기다.
import fs from "node:fs";
import fsp from "node:fs/promises";
import { LIMITS, PRICE, USAGE_FILE, CACHE_URL } from "./config.js";

const today = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD (서버 현지 날짜)
const DAY_TTL = 3 * 86400; // 날짜별 키는 사흘 뒤 저절로 지운다
const costOf = (u) => ((u.input_tokens || 0) * PRICE.input + (u.cache_read_input_tokens || 0) * PRICE.cacheRead + (u.cache_creation_input_tokens || 0) * PRICE.cacheWrite + (u.output_tokens || 0) * PRICE.output) / 1e6;

// ── 메모리 집계 (캐시가 없을 때) ──
let usage = { day: today(), usd: 0, calls: 0, clients: 0 };
try {
  const saved = JSON.parse(fs.readFileSync(USAGE_FILE, "utf8"));
  if (saved.day === today()) usage = { ...usage, ...saved };
} catch { /* 첫 실행 */ }
const perClient = new Map(); // ip → { calls, recent: [ms] }
let saveTimer = null;

function rollDay() {
  if (usage.day !== today()) {
    usage = { day: today(), usd: 0, calls: 0, clients: 0 };
    perClient.clear();
  }
}
function persistUsage() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => fsp.writeFile(USAGE_FILE, JSON.stringify(usage)).catch(() => {}), 1500);
}

const memory = {
  async takeSlot(ip) {
    rollDay();
    if (usage.usd >= LIMITS.dailyBudgetUsd) return "budget";
    let c = perClient.get(ip);
    if (!c) {
      c = { calls: 0, recent: [] };
      perClient.set(ip, c);
      usage.clients = perClient.size;
    }
    if (c.calls >= LIMITS.perClientDaily) return "quota";
    const now = Date.now();
    c.recent = c.recent.filter((t) => now - t < 60_000);
    if (c.recent.length >= LIMITS.perClientMinute) return "rate_limit";
    c.recent.push(now);
    c.calls++;
    return null;
  },
  async recordUsage(u) {
    rollDay();
    usage.calls++;
    usage.usd += costOf(u);
    persistUsage();
  },
  async clientState(ip) {
    rollDay();
    const c = perClient.get(ip);
    return { budget: usage.usd >= LIMITS.dailyBudgetUsd, quota: Boolean(c && c.calls >= LIMITS.perClientDaily) };
  },
  async usageSnapshot() {
    rollDay();
    return { ...usage, usd: +usage.usd.toFixed(4), store: "memory" };
  },
};

// ── Valkey 집계 ──
// 키: gj:usage:<날짜>(usd, calls) · gj:clients:<날짜>(접속자 집합) · gj:calls:<날짜>:<ip> · gj:rate:<ip>:<분>
const K = {
  usage: (day) => `gj:usage:${day}`,
  clients: (day) => `gj:clients:${day}`,
  calls: (day, ip) => `gj:calls:${day}:${ip}`,
  rate: (ip, minute) => `gj:rate:${ip}:${minute}`,
};
let cache = null;
if (CACHE_URL) {
  // 캐시 클라이언트는 CACHE_URL이 있을 때만 불러온다 (설정 없는 단독 실행의 시작을 늦추지 않는다).
  const { createClient } = await import("@redis/client");
  cache = createClient({ url: CACHE_URL, socket: { connectTimeout: 3000, reconnectStrategy: (n) => Math.min(200 * (n + 1), 3000) } });
  let warned = false;
  cache.on("error", (e) => {
    if (!warned) console.error("[cache] 연결 오류 — 메모리 집계로 대신합니다:", e.message);
    warned = true;
  });
  cache.on("ready", () => { warned = false; });
  cache.connect().catch(() => { /* 다시 연결은 reconnectStrategy가 맡는다 */ });
}

const valkey = {
  async takeSlot(ip) {
    const day = today();
    const minuteKey = K.rate(ip, Math.floor(Date.now() / 60_000));
    const [usd, calls, recentCalls] = await Promise.all([cache.hGet(K.usage(day), "usd"), cache.get(K.calls(day, ip)), cache.get(minuteKey)]);
    if (Number(usd || 0) >= LIMITS.dailyBudgetUsd) return "budget";
    if (Number(calls || 0) >= LIMITS.perClientDaily) return "quota";
    if (Number(recentCalls || 0) >= LIMITS.perClientMinute) return "rate_limit";
    await cache.multi()
      .incr(minuteKey).expire(minuteKey, 120)
      .incr(K.calls(day, ip)).expire(K.calls(day, ip), DAY_TTL)
      .sAdd(K.clients(day), ip).expire(K.clients(day), DAY_TTL)
      .exec();
    return null;
  },
  async recordUsage(u) {
    const key = K.usage(today());
    await cache.multi().hIncrByFloat(key, "usd", costOf(u)).hIncrBy(key, "calls", 1).expire(key, DAY_TTL).exec();
  },
  async clientState(ip) {
    const day = today();
    const [usd, calls] = await Promise.all([cache.hGet(K.usage(day), "usd"), cache.get(K.calls(day, ip))]);
    return { budget: Number(usd || 0) >= LIMITS.dailyBudgetUsd, quota: Number(calls || 0) >= LIMITS.perClientDaily };
  },
  async usageSnapshot() {
    const day = today();
    const [h, clients] = await Promise.all([cache.hGetAll(K.usage(day)), cache.sCard(K.clients(day))]);
    return { day, usd: +Number(h.usd || 0).toFixed(4), calls: Number(h.calls || 0), clients, store: "cache" };
  },
};

// 캐시가 준비돼 있으면 캐시로, 아니면(또는 도중에 실패하면) 메모리로 센다.
async function run(name, ...args) {
  if (cache?.isReady) {
    try {
      return await valkey[name](...args);
    } catch (e) {
      console.error(`[cache] ${name} 실패 — 메모리 집계로 대신합니다:`, e.message);
    }
  }
  return memory[name](...args);
}

// 호출 한 번의 자리를 잡는다. 막히면 그 까닭("budget" | "quota" | "rate_limit"), 통과하면 null.
export const takeSlot = (ip) => run("takeSlot", ip);
// 호출이 끝난 뒤 쓴 토큰을 금액으로 바꿔 더한다. u는 Claude 응답의 usage.
export const recordUsage = (u) => run("recordUsage", u);
// 그 접속자가 지금 한도에 걸려 있는지 (상태 확인용. 자리를 잡지는 않는다)
export const clientState = (ip) => run("clientState", ip);
// 오늘의 합계 (내 PC에서 보는 상태 확인용)
export const usageSnapshot = () => run("usageSnapshot");
// 연결돼 있는 캐시 클라이언트 (접속 코드 잠금도 여기에 둔다: server/access.js). 없거나 끊겼으면 null
export const cacheClient = () => (cache?.isReady ? cache : null);
// 상태 확인용. "off"(설정 없음) | "ok" | "down"
export const cacheStatus = () => (!cache ? "off" : cache.isReady ? "ok" : "down");
