// 서버 세이브 저장소 — PostgreSQL (Compose의 db 컨테이너)
// 이어하기 코드는 원문을 두지 않고 SHA-256 해시만 저장한다. 세이브는 받은 글자 그대로 text 열에 둔다.
// DB 설정이 없으면 saveStore가 null이고, /api/saves는 503으로 "서버 저장 꺼짐"을 알린다.
// pg는 DB 설정이 있을 때만 불러온다 (설정 없는 단독 실행의 시작을 늦추지 않는다).
import { DATABASE_URL, DB_ENABLED } from "./config.js";

const SCHEMA = `CREATE TABLE IF NOT EXISTS saves (
  code_hash  bytea       NOT NULL,
  slot       smallint    NOT NULL,
  data       text        NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (code_hash, slot)
)`;

let pool = null;
let schemaReady = null;

async function getPool() {
  if (!pool) {
    pool = import("pg").then(({ default: pg }) => {
      // 연결 문자열이 없으면 pg가 PGHOST·PGUSER·PGPASSWORD·PGDATABASE 환경 변수를 읽는다.
      const p = new pg.Pool({ connectionString: DATABASE_URL || undefined, max: 5, connectionTimeoutMillis: 3000, idleTimeoutMillis: 30_000 });
      p.on("error", (e) => console.error("[db]", e.message)); // 쉬고 있던 연결이 끊겨도 서버는 계속 돈다
      return p;
    }).catch((e) => {
      pool = null; // 불러오지 못했으면 다음 요청에서 다시 시도한다
      throw e;
    });
  }
  return pool;
}

// 첫 요청 때 표를 만든다. 실패하면 다음 요청에서 다시 시도한다(db가 늦게 뜬 경우).
function ensureSchema() {
  if (!schemaReady) schemaReady = getPool().then((p) => p.query(SCHEMA)).catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

export const saveStore = DB_ENABLED ? {
  async get(hash, slot) {
    await ensureSchema();
    const r = await (await getPool()).query("SELECT data, updated_at FROM saves WHERE code_hash = $1 AND slot = $2", [hash, slot]);
    return r.rows[0] ? { data: r.rows[0].data, updatedAt: r.rows[0].updated_at.toISOString() } : null;
  },
  async put(hash, slot, data) {
    await ensureSchema();
    const r = await (await getPool()).query(
      `INSERT INTO saves (code_hash, slot, data) VALUES ($1, $2, $3)
       ON CONFLICT (code_hash, slot) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
       RETURNING updated_at`,
      [hash, slot, data],
    );
    return { updatedAt: r.rows[0].updated_at.toISOString() };
  },
} : null;

// 상태 확인용. "off"(설정 없음) | "ok" | "down"
export async function dbStatus() {
  if (!DB_ENABLED) return "off";
  try {
    await (await getPool()).query("SELECT 1");
    return "ok";
  } catch {
    return "down";
  }
}
