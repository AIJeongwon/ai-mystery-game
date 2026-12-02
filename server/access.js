// 접속자 구분과 접속 코드
// 터널을 거친 요청에는 전달 헤더가 붙는다. 접속자가 이 헤더를 지울 수는 없다(터널이 항상 붙인다).
// 헤더가 있으면 '바깥' 접속이고, 바깥 접속은 접속 코드가 맞아야 LLM을 쓸 수 있다.
// 틀린 횟수·잠금·상태 조회로 넣어 본 코드는 Valkey(CACHE_URL)에 두어 api 컨테이너를 다시 만들어도 이어진다.
// 캐시가 없거나 응답하지 않으면 메모리에 둔다(서버를 다시 켜면 지워진다).
import crypto from "node:crypto";
import { ACCESS_CODE } from "./config.js";
import { cacheClient } from "./limits.js";

export function whoIs(req) {
  const h = req.headers;
  const fwd = h["cf-connecting-ip"] || h["x-forwarded-for"] || h["x-real-ip"] || (h["cf-ray"] ? "tunnel" : "");
  if (!fwd && process.env.CONTAINER_API === "1") return { remote: true, ip: req.socket.remoteAddress };
  if (!fwd) return { remote: false, ip: "local" };
  return { remote: true, ip: String(fwd).split(",")[0].trim().slice(0, 64) || "tunnel" };
}

const sha = (s) => crypto.createHash("sha256").update(String(s)).digest();
const CODE_HASH = ACCESS_CODE ? sha(ACCESS_CODE) : null;
export const codeSet = Boolean(CODE_HASH);

const MAX_FAILS = 8; //            실제 시도에서 이만큼 틀리면
const LOCK_MS = 15 * 60_000; //    이 시간 동안 잠근다
const CHECK_WINDOW = 15 * 60_000; // 상태 조회로 서로 다른 코드를 넣어 볼 수 있는 시간 창
const MAX_CHECKS = 8; //           그 창 안에서 넣어 볼 수 있는 서로 다른 코드 수
const FAIL_TTL = 86400; //         틀린 횟수는 하루 동안 기억한다 (초)

// ── 저장소: 메모리 ──
const fails = new Map(); // 접속자별 { n: 실제 실패 횟수, until: 잠금이 풀리는 시각, checks: [{ hash, at }] }
const memory = {
  async lockedUntil(ip) {
    return fails.get(ip)?.until || 0;
  },
  // 상태 조회로 넣어 본 코드를 적는다. 창 안에서 새 코드가 너무 많으면 false
  async noteCheck(ip, hash) {
    const f = fails.get(ip);
    const checks = (f?.checks || []).filter((entry) => entry.at > Date.now() - CHECK_WINDOW);
    let ok = true;
    if (!checks.some((entry) => entry.hash === hash)) {
      if (checks.length >= MAX_CHECKS) ok = false;
      else checks.push({ hash, at: Date.now() });
    }
    fails.set(ip, { n: f?.n || 0, until: f?.until || 0, checks });
    return ok;
  },
  async clearFails(ip) {
    fails.delete(ip);
  },
  async addFail(ip) {
    const f = fails.get(ip);
    const n = (f?.n || 0) + 1;
    fails.set(ip, { checks: f?.checks || [], ...(n >= MAX_FAILS ? { n: 0, until: Date.now() + LOCK_MS } : { n, until: 0 }) });
  },
};

// ── 저장소: Valkey ──
// 키: gj:lock:<ip> (n, until) · gj:checks:<ip> (넣어 본 코드 해시 → 시각, 정렬 집합)
const K = { lock: (ip) => `gj:lock:${ip}`, checks: (ip) => `gj:checks:${ip}` };
const valkey = {
  async lockedUntil(ip, c) {
    return Number(await c.hGet(K.lock(ip), "until")) || 0;
  },
  async noteCheck(ip, hash, c) {
    const key = K.checks(ip), now = Date.now();
    await c.zRemRangeByScore(key, "-inf", now - CHECK_WINDOW);
    if (await c.zScore(key, hash) !== null) return true;
    if (await c.zCard(key) >= MAX_CHECKS) return false;
    await c.multi().zAdd(key, { score: now, value: hash }).pExpire(key, CHECK_WINDOW).exec();
    return true;
  },
  async clearFails(ip, c) {
    await c.del(K.lock(ip));
  },
  async addFail(ip, c) {
    const key = K.lock(ip);
    const n = await c.hIncrBy(key, "n", 1);
    if (n >= MAX_FAILS) await c.hSet(key, { n: 0, until: Date.now() + LOCK_MS });
    await c.expire(key, FAIL_TTL);
  },
};

// 캐시가 준비돼 있으면 캐시로, 아니면(또는 도중에 실패하면) 메모리로 센다.
async function run(name, ...args) {
  const c = cacheClient();
  if (c) {
    try {
      return await valkey[name](...args, c);
    } catch (e) {
      console.error(`[cache] 접속 코드 ${name} 실패 — 메모리로 대신합니다:`, e.message);
    }
  }
  return memory[name](...args);
}

// 접속 코드 확인. countAttempt: 실제 LLM 요청이면 true(틀리면 횟수를 센다), 상태 조회면 false.
export async function checkCode(req, ip, { countAttempt = true } = {}) {
  if (!CODE_HASH) return { ok: false, reason: "share_off" }; // 접속 코드를 정하지 않았으면 원격 LLM은 꺼 둔다
  if (await run("lockedUntil", ip) > Date.now()) return { ok: false, reason: "locked" };
  const given = String(req.headers["x-access-code"] || "").trim();
  if (!given) return { ok: false, reason: "need_code" };
  const digest = sha(given);
  // 같은 저장 코드의 상태 조회는 반복 허용하되 새 코드 대입은 15분에 여덟 개로 제한한다.
  if (!countAttempt && !(await run("noteCheck", ip, digest.toString("hex")))) return { ok: false, reason: "rate_limit" };
  if (crypto.timingSafeEqual(digest, CODE_HASH)) {
    if (countAttempt) await run("clearFails", ip);
    return { ok: true };
  }
  if (countAttempt) await run("addFail", ip); // 여덟 번 틀리면 15분 잠금
  return { ok: false, reason: "bad_code" };
}
