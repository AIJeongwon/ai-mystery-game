// 현장 취재 모드 — 세계지도 → 국가 지도 → 사건 개요 → 현장(3D)으로 가는 길을 잇는다.
// 세계지도에서는 나라를 고르기만 한다. 조사와 대화는 현장에서 한다. (docs/dev/site.md의 '본 게임에서 들어가기')
// 이 파일은 잇기만 한다: 세계지도의 표시는 ui/map.js, 국가 지도는 ui/nation.js, 사건 핀은 data/cases.js, 현장의 저장은 site/state.js.
import { G, saveGame, fieldMode } from "../core/store.js";
import { on } from "../core/bus.js";
import { escapeHtml } from "../core/util.js";
import { h, $, toast, confirmDialog } from "./dom.js";
import { setField, focusCountry, selectCountry, mapState } from "./map.js";
import { setFieldStep } from "./hud.js";
import { openNation, closeNation, nationOpen } from "./nation.js";
import { NATION_MAPS, hasNationMap, HOME_BASE, OPEN_PINS, casesIn, caseCounts } from "../data/cases.js";
import { COUNTRIES } from "../data/countries.js";
import { fmtClock } from "../site/state.js";
import { sfx } from "../audio.js";

let bound = false;
let opening = false;
let hideCaption = null;

// 현장의 저장을 읽어 어디까지 했는지 알아낸다. 본 게임에서 떠난 적이 없으면 새 사건이다.
// 추리를 냈으면 그 평가(결말, 기준별 점수, 데스크의 총평)도 함께 읽는다. 평가는 현장의 site/verdict.js가 이미 매겨 저장해 둔 것이다.
async function readStatus(c, st) {
  if (!st?.at) return { started: false };
  const { SITES } = await import("../data/sites/index.js"); // 현장의 자료는 필요할 때만 읽는다
  const def = SITES[st.at];
  let result = null;
  if (st.verdict && def?.report) {
    const { reviewView } = await import("../site/verdict.js");
    const v = reviewView(def, st);
    if (v) result = { ending: v.ending, title: v.title, by: v.by, summary: v.summary || "", accused: v.accused, tally: v.tally, to: def.report.to || "", points: v.points.map((p) => ({ name: p.name, claim: p.claim, support: p.support, claimText: p.claimText, supportText: p.supportText })) };
  }
  return { started: true, done: Boolean(st.flags?.[`${c.id}_done`]), clock: fmtClock(st.minute), place: def?.place || "", result };
}
// 목표 칸이 읽는 요약: 결말 이름과 증거로 밝힌 수 (campaign/prologue/index.js)
function noteResult(result) {
  const brief = result ? { ending: result.ending, title: result.title, proven: result.tally.proven, total: result.tally.total, by: result.by } : null;
  const old = G.campaign.flags.caseResult || null;
  if (JSON.stringify(old) === JSON.stringify(brief)) return;
  if (brief) G.campaign.flags.caseResult = brief;
  else {
    // 처음부터 다시 취재해 평가가 지워졌다: 목표 칸의 "평가를 받는다"도 다시 비운다 (목표 항목은 한 번 채우면 스스로 비지 않는다)
    delete G.campaign.flags.caseResult;
    const item = G.campaign.objectives?.[0]?.items?.find((it) => it.id === "result");
    if (item) item.done = false;
  }
  saveGame();
}
async function savedCase(c) {
  const { loadCaseProgress } = await import("../site/progress.js");
  return loadCaseProgress(c.id)?.state || null;
}
const statusOf = async (c) => readStatus(c, G.campaign.flags.departed ? await savedCase(c) : null);
const siteUrl = (c, restart) => `/site.html?case=${encodeURIComponent(c.id)}${restart ? "&fresh" : ""}`;

function tipOf(feat) {
  const n = caseCounts()[feat.key] || 0;
  const line = hasNationMap(feat.key) ? (n ? `사건 ${n}건 · 클릭하여 지도 열기` : "접수된 사건 없음 · 클릭하여 지도 열기") : "아직 이 나라의 지도가 없습니다";
  return `<b>${escapeHtml(feat.c.ko)}</b><span>${line}</span>`;
}
function syncWorld() {
  setField({ open: Object.keys(NATION_MAPS), badges: Object.entries(caseCounts()).map(([country, n]) => ({ country, text: `사건 ${n}` })), tip: tipOf });
}

export async function enterNation(id, focus) {
  if (!G || !fieldMode() || opening || nationOpen()) return;
  if (!hasNationMap(id)) {
    sfx("tick");
    return toast(`${COUNTRIES[id]?.ko || "이 나라"}의 지도는 아직 준비되지 않았습니다. 현재는 대한민국과 일본 지도만 열 수 있습니다.`, "info", 3600);
  }
  opening = true;
  try {
    const g = G;
    const cases = await Promise.all(casesIn(id).map(async (c) => ({ ...c, status: await statusOf(c) })));
    if (G !== g) return;
    const first = casesIn(HOME_BASE.country)[0];
    const home = first && cases.find((c) => c.id === first.id);
    if (home) noteResult(home.status.result);
    selectCountry(id);
    focusCountry(id, mapState.kMin * 5.5);
    const ok = await openNation(id, {
      cases, focus,
      me: HOME_BASE.country === id ? HOME_BASE : null,
      onCase: (c) => {
        setFieldStep(c ? "case" : "nation");
        if (!c || G.campaign.flags.caseSeen) return;
        G.campaign.flags.caseSeen = true;
        saveGame();
      },
      // 다시 시작할 때와, 떠난 적이 없는데 이 컴퓨터에 취재 기록이 남아 있을 때는 먼저 묻는다. 돌려주는 값: false(그만둔다) | { restart }
      beforeDepart: async (c, { restart }) => {
        if (restart) return (await confirmDialog("지금까지의 취재 기록을 지우고 처음부터 다시 시작할까요?", { title: "처음부터 다시 시작", danger: true, yes: "처음부터 다시 시작" })) ? { restart: true } : false;
        if (c.status.started) return { restart: false };
        const old = await savedCase(c);
        if (!old?.at) return { restart: true };
        const wipe = await confirmDialog(`이 기기에 취재하던 기록이 남아 있습니다 (${fmtClock(old.minute)}). 지우고 처음부터 다시 시작할까요?`, { title: "남아 있는 취재 기록", danger: true, yes: "지우고 새로 시작", no: "이어하기" });
        return wipe ? { restart: true } : { restart: false, status: await readStatus(c, old) };
      },
      // 평가를 받은 사건: 현장의 첨삭 화면을 바로 연다
      onReview: (c) => {
        setFieldStep("site");
        location.href = `${siteUrl(c, false)}&review`;
      },
      onDepart: (c, { restart }) => {
        setFieldStep("site");
        G.campaign.flags.departed = true;
        saveGame();
        location.href = siteUrl(c, restart);
      },
      onClose: () => {
        setFieldStep("world");
        selectCountry(null);
        focusCountry(id);
      },
    });
    if (ok) setFieldStep("nation");
    if (ok && cases.length && !G.campaign.flags.nationOpened) {
      G.campaign.flags.nationOpened = true;
      saveGame();
    }
  } catch (e) {
    console.error("[nation]", e);
    toast("국가 지도를 열지 못했습니다.", "bad");
  } finally {
    opening = false;
  }
}

// 세계지도 위쪽으로 흐르는 속보 띠: 사건마다 적어 둔 그날의 소식
function wire(on) {
  $(".field-wire")?.remove();
  const items = on ? OPEN_PINS.flatMap((c) => c.wire || []) : [];
  if (!items.length) return;
  const run = () => h("div.fw-run", ...items.map((it) => h("span.fw-item", h("b", it.src), it.text)));
  const track = h("div.fw-track", run(), run()); // 같은 줄을 두 번 이어 붙여 끊김 없이 돈다
  track.style.animationDuration = `${Math.max(40, items.reduce((n, it) => n + it.src.length + it.text.length, 0) * 0.62)}s`;
  $("#screen-game").append(h("div.field-wire", h("em", "속보"), h("div.fw-view", track)));
}

// 처음 들어설 때 지도 위에 잠깐 뜨는 글
function caption(small, big, sub, ms = 5200) {
  $(".field-caption")?.remove();
  const el = h("div.field-caption", h("small", small), h("b", big), sub ? h("span", sub) : null);
  $("#screen-game").append(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("in")));
  const t = setTimeout(() => hideCaption?.(), ms);
  hideCaption = () => {
    hideCaption = null;
    clearTimeout(t);
    el.classList.remove("in");
    setTimeout(() => el.remove(), 1200);
  };
}

// 게임을 시작할 때 main.js가 부른다. 현장 취재 모드가 아니면 세계지도를 예전대로 돌려놓는다.
export function startFieldwork(isNew) {
  const field = fieldMode();
  $("#screen-game").classList.toggle("field", field);
  if (nationOpen()) closeNation();
  if (!bound) {
    bound = true;
    on("map:country", (id) => {
      hideCaption?.(); // 나라를 누르면 처음의 글은 걷는다
      enterNation(id);
    });
  }
  hideCaption?.();
  wire(field);
  if (!field) return setField(null);
  syncWorld();
  setFieldStep("world");
  const first = casesIn(HOME_BASE.country)[0];
  if (isNew && first) caption(`${first.eyebrow} ${first.title}`, first.when, "세계지도에서 대한민국을 클릭하세요");
  // 이미 현장에 다녀온 저장이면 그 사건의 개요까지 바로 편다: 한 번만 누르면 현장으로 돌아간다
  else if (G.campaign.flags.departed && first) {
    setTimeout(() => enterNation(first.country, first.id), 700);
    // 국가 지도를 열지 않아도 목표 칸이 평가 결과를 알도록 먼저 읽어 둔다
    const g = G;
    statusOf(first).then((s) => G === g && noteResult(s.result)).catch((e) => console.error("[fieldwork]", e));
  }
}
