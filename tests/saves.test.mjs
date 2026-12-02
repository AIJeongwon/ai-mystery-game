// 서버 세이브(/api/saves/:slot)의 규칙을 DB 대신 메모리 저장소로 확인한다.
// 실제 PostgreSQL과의 연결은 Docker 구성에서 따로 확인한다(docs/dev/docker.md의 "서버 저장 확인").
import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { handleSaves, useSaveStore, normalizeResumeCode } from "../server/saves.js";
import { normalizeResumeCode as clientNormalize, newResumeCode, formatResumeCode } from "../public/js/core/cloud-save.js";
import { newGame } from "../public/js/core/store.js";

function memoryStore() {
  const rows = new Map();
  const key = (hash, slot) => `${hash.toString("hex")}:${slot}`;
  return {
    rows,
    async get(hash, slot) { return rows.get(key(hash, slot)) || null; },
    async put(hash, slot, data) {
      const row = { data, updatedAt: new Date().toISOString() };
      rows.set(key(hash, slot), row);
      return { updatedAt: row.updatedAt };
    },
  };
}

let ipSeq = 0;
// 시험마다 다른 접속자(IP)로 보내 분당 한도가 서로 섞이지 않게 한다.
async function call(method, slot, { code, body, ip = `198.51.100.${++ipSeq}`, headers = {} } = {}) {
  const req = Readable.from(body == null ? [] : [Buffer.from(body)]);
  req.method = method;
  req.headers = { "x-forwarded-for": ip, ...(code ? { "x-resume-code": code } : {}), ...headers };
  req.socket = { remoteAddress: "127.0.0.1" };
  const res = {
    status: 0, headers: {}, body: "", headersSent: false,
    writeHead(status, h) { this.status = status; this.headers = h; this.headersSent = true; },
    end(data) { this.body = data == null ? "" : String(data); },
  };
  await handleSaves(req, res, String(slot));
  return { status: res.status, headers: res.headers, text: res.body, json: () => JSON.parse(res.body) };
}

const CODE = "ABCD-EFGH-JKLM-NPQR-STUV";
const saveText = () => JSON.stringify(newGame({ reporter: "검사", outlet: "검사일보", seed: 41 }));

test("저장소가 없으면 서버 저장이 꺼져 있다고 알린다", async () => {
  useSaveStore(null);
  const r = await call("GET", 1, { code: CODE });
  assert.equal(r.status, 503);
  assert.equal(r.json().error, "saves_off");
});

test("올린 세이브를 같은 코드로 글자 그대로 돌려받는다", async () => {
  const store = memoryStore();
  useSaveStore(store);
  const text = saveText();
  const put = await call("PUT", 1, { code: CODE, body: text });
  assert.equal(put.status, 200);
  assert.equal(put.json().ok, true);
  // 하이픈·대소문자를 달리 적어도 같은 코드다.
  const get = await call("GET", 1, { code: CODE.replaceAll("-", "").toLowerCase() });
  assert.equal(get.status, 200);
  assert.equal(get.text, text);
  assert.equal(get.headers["Cache-Control"], "no-store");
  // 저장소에는 코드 원문이 남지 않는다.
  assert.equal([...store.rows.keys()].some((k) => k.includes("ABCD")), false);
});

test("다시 올리면 덮어쓰고, 칸과 코드가 다르면 서로 보이지 않는다", async () => {
  useSaveStore(memoryStore());
  const a = saveText();
  const b = JSON.stringify({ ...JSON.parse(a), meta: { ...JSON.parse(a).meta, outlet: "다른일보" } });
  await call("PUT", 1, { code: CODE, body: a });
  await call("PUT", 1, { code: CODE, body: b });
  assert.equal((await call("GET", 1, { code: CODE })).text, b);
  assert.equal((await call("GET", 2, { code: CODE })).status, 404);
  const other = await call("GET", 1, { code: "ZZZZ-ZZZZ-ZZZZ-ZZZZ-ZZZZ" });
  assert.equal(other.status, 404);
  assert.equal(other.json().error, "no_save");
});

test("코드·칸·메서드·본문이 맞지 않으면 저장하지 않는다", async () => {
  const store = memoryStore();
  useSaveStore(store);
  assert.equal((await call("GET", 1)).json().error, "bad_code");
  assert.equal((await call("GET", 1, { code: "short" })).json().error, "bad_code");
  assert.equal((await call("GET", 1, { code: "ABCD-EFGH-JKLM-NPQR-ST!V" })).json().error, "bad_code");
  assert.equal((await call("GET", 0, { code: CODE })).status, 404);
  assert.equal((await call("GET", 4, { code: CODE })).status, 404);
  assert.equal((await call("DELETE", 1, { code: CODE })).status, 405);
  for (const body of ["not json", "[]", "null", JSON.stringify({ v: 1 }), JSON.stringify({ meta: {} })]) {
    const r = await call("PUT", 1, { code: CODE, body });
    assert.equal(r.status, 400, body);
    assert.equal(r.json().error, "bad_save", body);
  }
  assert.equal(store.rows.size, 0);
});

test("선언된 크기가 상한을 넘으면 본문을 읽지 않고 거부한다", async () => {
  useSaveStore(memoryStore());
  const r = await call("PUT", 1, { code: CODE, body: saveText(), headers: { "content-length": String(5 * 1024 * 1024) } });
  assert.equal(r.status, 413);
});

test("한 사람의 분당 요청 수를 제한한다", async () => {
  useSaveStore(memoryStore());
  const ip = "203.0.113.77";
  const statuses = [];
  for (let i = 0; i < 31; i++) statuses.push((await call("GET", 1, { code: CODE, ip })).status);
  assert.deepEqual(statuses.slice(0, 30), Array(30).fill(404));
  assert.equal(statuses[30], 429);
  // 다른 사람은 막히지 않는다.
  assert.equal((await call("GET", 1, { code: CODE })).status, 404);
});

test("저장소가 실패하면 503으로 알리고 서버는 멈추지 않는다", async () => {
  useSaveStore({ get: async () => { throw new Error("db down"); }, put: async () => { throw new Error("db down"); } });
  const errors = [];
  const original = console.error;
  console.error = (...a) => errors.push(a.join(" "));
  try {
    assert.equal((await call("GET", 1, { code: CODE })).json().error, "store_down");
    assert.equal((await call("PUT", 1, { code: CODE, body: saveText() })).json().error, "store_down");
  } finally {
    console.error = original;
  }
  assert.equal(errors.length, 2);
});

test("브라우저가 만든 이어하기 코드를 서버가 받아들인다", () => {
  for (let i = 0; i < 50; i++) {
    const code = newResumeCode();
    assert.match(code, /^[A-Z2-9]{4}(-[A-Z2-9]{4}){4}$/);
    assert.equal(normalizeResumeCode(code), clientNormalize(code));
    assert.equal(formatResumeCode(clientNormalize(code)), code);
  }
  assert.notEqual(newResumeCode(), newResumeCode());
});
