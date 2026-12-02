// 서버 세이브 — 이어하기 코드로 세이브를 서버에 맡기고 다른 기기에서 찾는다 (Docker 구성에서만 켜짐)
// 코드는 브라우저가 무작위로 만들고, 서버는 그 해시만 안다. 세이브 내용은 exportSave()가 만든 글 그대로다(3D 현장의 진행 포함).
const CODE_KEY = "gijeongsasil.resume";
const SLOT = 1;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 0/O, 1/I를 뺀 32자 → 20자면 100비트

export function normalizeResumeCode(raw) {
  const code = String(raw || "").replace(/[\s-]/g, "").toUpperCase();
  return /^[A-Z0-9]{16,64}$/.test(code) ? code : null;
}
// 읽기 쉽게 네 글자씩 끊는다.
export const formatResumeCode = (code) => code.match(/.{1,4}/g).join("-");

export function newResumeCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return formatResumeCode(Array.from(bytes, (b) => ALPHABET[b % 32]).join(""));
}
export function getResumeCode() {
  try {
    return localStorage.getItem(CODE_KEY) || "";
  } catch {
    return "";
  }
}
export function setResumeCode(code) {
  try {
    localStorage.setItem(CODE_KEY, code);
  } catch { /* 저장하지 못해도 이번 화면에서 보여 준 코드는 쓸 수 있다 */ }
}

const ERROR_TEXT = {
  saves_off: "이 서버는 서버 저장을 지원하지 않습니다. Docker 구성으로 실행한 서버에서만 쓸 수 있습니다.",
  store_down: "서버의 저장소에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
  no_save: "이 코드로 저장된 세이브가 없습니다.",
  bad_code: "이어하기 코드의 형식이 맞지 않습니다.",
  bad_save: "세이브 형식이 맞지 않습니다.",
  too_large: "세이브가 너무 커서 서버에 올리지 못했습니다.",
  rate_limit: "요청이 많습니다. 1분 뒤에 다시 시도해 주세요.",
  network: "서버에 연결하지 못했습니다.",
};
const fail = (reason) => Object.assign(new Error(ERROR_TEXT[reason] || "서버 저장에 실패했습니다."), { reason });

async function call(method, code, body) {
  const valid = normalizeResumeCode(code);
  if (!valid) throw fail("bad_code");
  let r;
  try {
    r = await fetch(`/api/saves/${SLOT}`, {
      method, cache: "no-store", body,
      headers: { "X-Resume-Code": valid, ...(body ? { "Content-Type": "application/json" } : {}) },
    });
  } catch {
    throw fail("network");
  }
  if (r.ok) return r;
  const j = await r.json().catch(() => ({}));
  throw fail(j.error || (r.status === 413 ? "too_large" : "network"));
}

// 세이브 글을 서버에 올린다. 성공하면 { updatedAt }
export async function uploadSave(text, code) {
  return (await call("PUT", code, text)).json();
}
// 서버에서 세이브 글을 받는다. importSave()에 그대로 넘긴다.
export async function downloadSave(code) {
  return (await call("GET", code)).text();
}
