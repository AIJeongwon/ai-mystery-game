// 서버 세이브 — GET/PUT /api/saves/:slot
// 계정 없이 이어하기 코드(X-Resume-Code 헤더)로 세이브를 맡기고 찾는다. 코드는 브라우저가 무작위로 만든다.
// 서버는 코드의 해시만 알고, 세이브가 JSON 객체인지와 크기만 확인한다. 게임 규칙에 맞는지는 불러올 때 브라우저가 확인한다.
import crypto from "node:crypto";
import { SAVE_LIMITS } from "./config.js";
import { send, readText } from "./http.js";
import { whoIs } from "./access.js";
import { saveStore } from "./db.js";

let store = saveStore;
// 시험에서 DB 대신 메모리 저장소를 끼운다.
export function useSaveStore(s) {
  store = s;
  recent.clear();
}

// 코드의 하이픈·공백·대소문자는 무시한다. 영문 대문자와 숫자 16~64자만 받는다.
export function normalizeResumeCode(raw) {
  const code = String(raw || "").replace(/[\s-]/g, "").toUpperCase();
  return /^[A-Z0-9]{16,64}$/.test(code) ? code : null;
}
const hashCode = (code) => crypto.createHash("sha256").update(code).digest();

// 사람(IP)별 분당 요청 수. 코드 대입을 늦추고 저장소를 지킨다.
const recent = new Map(); // ip → [ms]
function rateLimited(ip) {
  const now = Date.now();
  const list = (recent.get(ip) || []).filter((t) => now - t < 60_000);
  if (list.length >= SAVE_LIMITS.perMinute) {
    recent.set(ip, list);
    return true;
  }
  list.push(now);
  recent.set(ip, list);
  if (recent.size > 5000) for (const [k, v] of recent) if (!v.some((t) => now - t < 60_000)) recent.delete(k);
  return false;
}

// 세이브 파일의 겉모양: 버전 번호와 기자·매체 정보가 있는 JSON 객체
function looksLikeSave(text) {
  let v;
  try {
    v = JSON.parse(text);
  } catch {
    return false;
  }
  return Boolean(v) && typeof v === "object" && !Array.isArray(v) && Number.isInteger(v.v) && Boolean(v.meta) && typeof v.meta === "object";
}

export async function handleSaves(req, res, slotText) {
  const slot = Number(slotText);
  if (!Number.isInteger(slot) || slot < 1 || slot > SAVE_LIMITS.slots) return send(res, 404, { error: "not found" });
  if (req.method !== "GET" && req.method !== "PUT") return send(res, 405, { error: "method not allowed" });
  if (!store) return send(res, 503, { error: "saves_off" });
  if (rateLimited(whoIs(req).ip)) return send(res, 429, { error: "rate_limit" });
  const code = normalizeResumeCode(req.headers["x-resume-code"]);
  if (!code) return send(res, 400, { error: "bad_code" });
  const hash = hashCode(code);

  try {
    if (req.method === "GET") {
      const row = await store.get(hash, slot);
      if (!row) return send(res, 404, { error: "no_save" });
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": Buffer.byteLength(row.data),
        "Cache-Control": "no-store",
        "Last-Modified": new Date(row.updatedAt).toUTCString(),
      });
      return res.end(row.data);
    }
    // 본문을 받기 전에 선언된 크기로 먼저 거른다. 선언이 없거나 거짓이면 읽는 도중에 끊는다.
    if (Number(req.headers["content-length"]) > SAVE_LIMITS.maxBytes) return send(res, 413, { error: "too_large" });
    const text = await readText(req, SAVE_LIMITS.maxBytes);
    if (!looksLikeSave(text)) return send(res, 400, { error: "bad_save" });
    const r = await store.put(hash, slot, text);
    return send(res, 200, { ok: true, slot, updatedAt: r.updatedAt });
  } catch (e) {
    if (e?.status === 413) return res.headersSent ? undefined : send(res, 413, { error: "too_large" });
    console.error("[saves]", e?.message);
    return send(res, 503, { error: "store_down" });
  }
}
