// 현장의 상태와 규칙 — 화면을 모른다. 시계, 잠금, 얻은 것, 저장.
// 판정은 모두 여기서 한다. 3D와 LLM은 이 결과를 보여 줄 뿐이다.
import { SITE_PREFIX } from "../core/field-save.js";

const KEY = SITE_PREFIX;
const DAYS = ["금요일", "토요일", "일요일", "월요일", "화요일"]; // 0분 = 금요일(D+1) 0시

// 여러 장소가 한 사건의 상태를 함께 쓸 때는 def.save가 저장 이름이다 (프롤로그의 네 장소).
export const saveKeyOf = (def) => def.save || def.id;

export function newSiteState(def) {
  return {
    site: saveKeyOf(def),
    runId: crypto.randomUUID(), // 새로 시작한 취재와 예전 취재의 기록을 섞지 않는다.
    at: def.id, //     지금 있는 장소
    visits: {}, //     장소 id → 들어선 횟수
    minute: def.start.minute,
    evidence: Object.fromEntries((def.start.evidence || []).map((id) => [id, def.start.minute])), // id → 얻은 시각(분)
    statements: [], // 밑줄 친 구절 { id, who, text, minute }
    seen: {}, //       살펴본 조사점 id → 횟수
    flags: {}, //      진행 표시
    nodes: {}, //      glb 노드 이름 → 보임 여부 (기본값은 def.nodes)
    items: [...(def.start.items || [])],
    holding: null, //  들고 옮기는 것 (사다리)
    npc: {}, //        id → { trust, said: [], turns, log: [] }
    choices: {}, //    갈림 id → 고른 값
    seenAt: {}, //     조사점 id → 처음 살펴본 시각(분)
    hints: {}, //      물음 id → 열린 실마리 수
    // 증거판 (site/reason.js): 카드 자리, 이은 선, 틀린 횟수, 시간 띠, 빈칸 추리
    board: { pos: { ...(def.start.board || {}) }, links: { ...(def.start.links || {}) }, more: [], wrong: {}, strip: [], ded: {}, seen: [] },
    book: { seen: {} }, // 수첩에서 이미 읽은 것 (새로 적힌 줄을 가려낸다)
    memo: {}, //       카드 id → { 열쇠: 내가 적어 둔 줄 } (기록에서 짚고 센 것. 게임은 맞는지 말하지 않는다)
    report: { answers: {}, sent: false }, // 마지막 추리: 의문 id → { text, cards:[..] } (site/verdict.js)
    verdict: null, //  낸 추리의 평가 (한 번만 받는다)
  };
}

export function fmtClock(minute) {
  const day = Math.floor(minute / 1440);
  const m = ((minute % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const ampm = h < 12 ? "오전" : "오후";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const mm = m % 60;
  return `${DAYS[day] ?? `${day + 1}일째`} ${ampm} ${h12}시${mm ? ` ${mm}분` : ""}`;
}
export const hourOf = (minute) => Math.floor((((minute % 1440) + 1440) % 1440) / 60);

// 시각 → 해와 하늘빛의 세기 (0~1). 해는 지기 전 반 시간 동안 사그라들고, 하늘빛은 진 뒤 반 시간쯤 더 남는다.
// 현장의 빛은 이 값을 따른다: 시간을 쓰면 해가 진다.
const clamp01 = (v, lo = 0) => Math.max(lo, Math.min(1, v));
export function daylight(hour, sunrise = 7.2, sunset = 17.4) {
  return {
    sun: clamp01(Math.min(hour - sunrise, sunset - hour) / 0.45),
    sky: clamp01(Math.min(hour - (sunrise - 0.6), sunset + 0.6 - hour) / 1.0, 0.03),
  };
}

// 답을 문장으로 나눈다 (대화에서 한 문장씩 밑줄을 긋는다)
export const sentences = (text) => String(text).match(/[^.!?…]+[.!?…]+["']?|[^.!?…]+$/g)?.map((s) => s.trim()).filter(Boolean) || [];

// ── 잠금 ──
// null | { evidence:[..] } | { flags:[..] } | { notFlags:[..] } | { items:[..] } | { holding:"x" } | { talked:"npc" }
// | { hour:[from,to] } | { before:분 } | { after:분 } | { any:[잠금..] }   (한 객체 안의 조건은 모두 맞아야 한다)
export function lockOpen(lock, st) {
  if (!lock) return true;
  if (lock.any) return lock.any.some((l) => lockOpen(l, st));
  if (lock.evidence && !lock.evidence.every((id) => id in st.evidence)) return false;
  if (lock.flags && !lock.flags.every((f) => st.flags[f])) return false;
  if (lock.notFlags && lock.notFlags.some((f) => st.flags[f])) return false;
  if (lock.items && !lock.items.every((id) => st.items.includes(id))) return false;
  if ("holding" in lock && st.holding !== lock.holding) return false;
  if (lock.talked && !(st.npc[lock.talked]?.turns > 0)) return false;
  if (lock.shown && !lock.shown.every((n) => st.nodes?.[n])) return false; // 지금 세워 둔 것(노드)
  if (lock.hour) {
    const h = hourOf(st.minute);
    if (h < lock.hour[0] || h >= lock.hour[1]) return false;
  }
  if (lock.before != null && st.minute >= lock.before) return false;
  if (lock.after != null && st.minute < lock.after) return false;
  return true;
}

// 조사점이 지금 어떤 상태인가: "hidden"(표시하지 않음) | "locked"(보이지만 조건이 모자람) | "open" | "done"
export function spotStatus(spot, st) {
  if (spot.showIf && !lockOpen(spot.showIf, st)) return "hidden";
  if (spot.hideIf && lockOpen(spot.hideIf, st)) return "hidden";
  if (spot.once && st.seen[spot.id]) return spot.keep ? "done" : "hidden";
  if (!lockOpen(spot.lock, st)) return spot.lockText ? "locked" : "hidden";
  return st.seen[spot.id] ? "done" : "open";
}

// ── 숨은 빛과 숨은 조사점 ──
// def.ir: [{ id, node, when }] — 맨눈에는 보이지 않는 빛. when이 맞는 동안 켜져 있다.
// blocked: 그 조건이 맞는 동안은 무엇인가에 가려 보이지 않는다.
export const irOn = (src, st) => lockOpen(src.when, st) && !(src.blocked && lockOpen(src.blocked, st));
export const irLit = (def, st) => (Array.isArray(def.ir) ? def.ir : []).filter((s) => irOn(s, st)).map((s) => s.id);
// 숨은 조사점(secret)은 표시도 이름도 없다. 맞는 도구를 들고, 그 빛이 켜져 있을 때만 일어난다. (겨누는 것은 엔진이 본다)
export function scanReady(def, st, spot, tool) {
  if (spot.kind !== "scan" || !(spot.tool === tool || spot.tools?.includes(tool))) return false;
  if (!st.items.includes(tool) || spotStatus(spot, st) !== "open") return false;
  return !spot.source || irLit(def, st).includes(spot.source);
}

// ── 얻기 ──
// effect: { evidence:[..], flags:[..], unflag:[..], items:[..], drop:[..], show:[..], hide:[..], holding:"x"|null, minutes:n, memo:{ 카드: { 열쇠: 줄 } } }
// 돌려주는 값: 새로 얻은 것 { evidence:[..], items:[..] }
export function apply(st, effect = {}) {
  const fresh = { evidence: [], items: [] };
  for (const id of effect.evidence || []) {
    if (!(id in st.evidence)) {
      st.evidence[id] = st.minute;
      fresh.evidence.push(id);
    }
  }
  for (const f of effect.flags || []) st.flags[f] = true;
  for (const f of effect.unflag || []) delete st.flags[f];
  for (const id of effect.items || []) {
    if (!st.items.includes(id)) {
      st.items.push(id);
      fresh.items.push(id);
    }
  }
  for (const id of effect.drop || []) st.items = st.items.filter((x) => x !== id);
  for (const n of effect.show || []) st.nodes[n] = true;
  for (const n of effect.hide || []) st.nodes[n] = false;
  if ("holding" in effect) st.holding = effect.holding;
  for (const [card, lines] of Object.entries(effect.memo || {})) for (const [key, text] of Object.entries(lines)) setMemo(st, card, key, text);
  if (effect.minutes) st.minute += effect.minutes;
  if (effect.until != null) st.minute = Math.max(st.minute, effect.until); // 그 시각까지 기다린다
  return fresh;
}

// ── 내 메모 ──
// 기록에서 내가 짚고 센 것을 카드에 적어 둔다. 맞는지 틀리는지는 따지지 않는다. text가 비면 그 줄을 지운다.
export function setMemo(st, card, key, text) {
  const m = ((st.memo ||= {})[card] ||= {});
  if (text) m[key] = String(text);
  else delete m[key];
  if (!Object.keys(m).length) delete st.memo[card];
}
export const memoLines = (st, card) => Object.values(st.memo?.[card] || {});
// 카드를 내 메모와 함께 본다 (수첩, 추리 노트, 대화에서 내밀 때, 마지막 평가)
export function viewCard(def, st, id) {
  const ev = def.evidence?.[id];
  if (!ev) return null;
  return { id, ...ev, memo: memoLines(st, id) };
}

export function useSpot(st, spot) {
  st.seen[spot.id] = (st.seen[spot.id] || 0) + 1;
  const first = st.seen[spot.id] === 1;
  if (first) (st.seenAt ||= {})[spot.id] = st.minute;
  // 시간은 처음 살필 때만 든다. 다시 보는 것은 수첩을 넘기는 것과 같다.
  return apply(st, { ...spot.gives, minutes: first ? spot.minutes || 0 : 0 });
}

export const nodeVisible = (def, st, name) => (name in st.nodes ? st.nodes[name] : def.nodes?.[name] ?? true);

// 물음은 when이 맞으면 열리고, until이 맞으면 닫힌다 (곁가지 물음: 풀고 나면 앞의 물음으로 돌아간다)
export const questionOpen = (q, st) => lockOpen(q.when, st) && !(q.until && lockOpen(q.until, st));
// 지금의 물음: 조건이 맞는 것 가운데 마지막(가장 나아간) 것
export function currentQuestion(def, st) {
  let cur = null;
  for (const q of def.questions || []) if (questionOpen(q, st)) cur = q;
  return cur;
}
// 물음에 쓸 카드가 몇 장 모였나 → [가진 수, 전체 수]
export function questionProgress(q, st) {
  const need = q?.cards || [];
  return [need.filter((id) => id in st.evidence).length, need.length];
}

// 시한: 지났으면 그 효과를 한 번만 적용한다
export function runDeadlines(def, st) {
  const fired = [];
  for (const d of def.deadlines || []) {
    if (st.minute >= d.at && !st.flags[`deadline_${d.id}`]) {
      if (!d.unless || !lockOpen(d.unless, st)) {
        apply(st, d.effect);
        fired.push(d);
      }
      st.flags[`deadline_${d.id}`] = true;
    }
  }
  return fired;
}
export function nextDeadline(def, st) {
  return (def.deadlines || []).filter((d) => !st.flags[`deadline_${d.id}`] && (!d.unless || !lockOpen(d.unless, st))).sort((a, b) => a.at - b.at)[0] || null;
}

// ── 대화의 공개 규칙 ──
// fact.rule: [ { trust:n } | { shown:[증거..] } | { ask:[[낱말..]..] } | { evidence:[..] } | { flags:[..] } | { notFlags:[..] } | { always:true } ] 가운데 하나라도 맞으면 말할 수 있다.
function ruleMatches(rule, ctx) {
  if (rule.flags && !rule.flags.every((f) => ctx.flags?.[f])) return false;
  if (rule.notFlags && rule.notFlags.some((f) => ctx.flags?.[f])) return false; // 이미 지나간 말은 하지 않는다
  if (rule.trust != null && ctx.trust < rule.trust) return false;
  if (rule.shown && !rule.shown.every((id) => ctx.shown.includes(id))) return false;
  if (rule.ask && !rule.ask.every((group) => group.some((w) => ctx.text.includes(w)))) return false;
  if (rule.evidence && !rule.evidence.every((id) => id in ctx.evidence)) return false;
  return Boolean(rule.always || rule.trust != null || rule.shown || rule.ask || rule.evidence || rule.flags);
}
export function canSay(fact, ctx) {
  if (ctx.said.includes(fact.id)) return true;
  return (fact.rule || [{ always: true }]).some((r) => ruleMatches(r, ctx));
}
export function sayable(npc, ctx) {
  return npc.facts.filter((f) => canSay(f, ctx));
}
// 내민 증거가 규칙에 꼭 맞는데 아직 하지 않은 말. 모델이 그 말을 놓쳤을 때 규칙이 대신 말하게 한다 (단서의 판정은 규칙).
export function dueByShown(npc, ctx) {
  if (!ctx.shown?.length) return null;
  return npc.facts.find((f) => !ctx.said.includes(f.id) && (f.rule || []).some((r) => r.shown && ruleMatches(r, ctx))) || null;
}
// 물은 말이 `must`로 적어 둔 규칙에 맞는데 아직 하지 않은 말. 맞게 물었는데 모델이 그 말을 꺼내지 않으면(또는 말하고도 표시하지 않으면) 규칙이 대신 말한다.
// must는 진행이 걸린 관문에만 적는다. 낱말만 맞는다고 모델의 답을 바꾸면 묻지 않은 말이 튀어나온다.
export function dueByAsk(npc, ctx) {
  if (!ctx.text) return null;
  return npc.facts.find((f) => !ctx.said.includes(f.id) && (f.rule || []).some((r) => r.must && r.ask && ruleMatches(r, ctx))) || null;
}
// 모델이 어떤 사실을 말하고도 표시하지 않은 것. 사실에 적어 둔 낱말 묶음(mark)이 말 속에 다 있고, 지금 할 수 있는 말이면 한 것으로 친다.
// 말은 바꾸지 않는다. 카드만 제대로 적힌다.
export function heardIn(npc, ctx, speech) {
  const s = String(speech || "");
  return npc.facts.filter((f) => f.mark && !ctx.said.includes(f.id) && canSay(f, ctx) && f.mark.every((g) => g.some((w) => s.includes(w))));
}
// 모델이 새로 말했다고 표시했는데 말 속에 그 내용이 없는 사실이 있으면(낱말 묶음 mark로 본다), 새로 밝힌 것들을 적어 둔 말로 한다.
// 카드는 적어 둔 말을 그대로 옮겨 적으므로, 하지 않은 말(아직 나오지 않은 이름 따위)이 카드로 먼저 적히지 않게 한다.
export function sayAsMarked(npc, said, out) {
  const fresh = out.revealed.filter((id) => !said.includes(id)).map((id) => npc.facts.find((f) => f.id === id)).filter(Boolean);
  const missing = fresh.some((f) => f.mark && !f.mark.every((g) => g.some((w) => out.speech.includes(w))));
  return missing ? { ...out, speech: fresh.map((f) => f.say || f.text).join(" ") } : out;
}
// 모델의 답을 검증한다. 말할 수 없는 사실을 밝혔으면 통째로 버린다.
export function acceptNpcReply(npc, ctx, data) {
  if (!data || typeof data.speech !== "string" || !Array.isArray(data.revealed)) return null;
  const revealed = [...new Set(data.revealed.map((id) => String(id).replace(/[[\]\s]/g, "")))];
  const allowed = new Set(sayable(npc, ctx).map((f) => f.id));
  if (revealed.some((id) => !allowed.has(id))) return null;
  return { speech: data.speech, revealed, trust_delta: Math.max(-2, Math.min(2, data.trust_delta | 0)), end: Boolean(data.end) };
}
// LLM 없이: 아직 하지 않은 말 가운데 지금 할 수 있는 것을 하나 한다.
export function ruleNpcReply(npc, ctx) {
  const polite = /부탁|감사|죄송|고맙|힘드|걱정|덕분/.test(ctx.text);
  const cands = sayable(npc, ctx).filter((f) => !ctx.said.includes(f.id));
  // 질문·제시한 증거와 맞는 것을 먼저
  const scored = cands.map((f) => ({ f, s: (f.rule || []).some((r) => (r.ask || r.shown) && ruleMatches(r, ctx)) ? 1 : 0 })).sort((a, b) => b.s - a.s);
  if (!scored.length) return { speech: npc.deflect[ctx.turn % npc.deflect.length], revealed: [], trust_delta: polite ? 1 : 0, end: false };
  const f = scored[0].f;
  return { speech: f.say || f.text, revealed: [f.id], trust_delta: polite ? 1 : 0, end: false };
}

// ── 저장 ──
export function saveSite(st) {
  try {
    localStorage.setItem(KEY + st.site, JSON.stringify(st));
  } catch { /* 저장소가 막혀 있으면 넘어간다 */ }
}
export function loadSite(def) {
  try {
    const raw = localStorage.getItem(KEY + saveKeyOf(def));
    if (!raw) return null;
    const st = JSON.parse(raw);
    if (!st || st.site !== saveKeyOf(def)) return null;
    const base = newSiteState(def), out = { ...base, ...st };
    out.runId = runIdOf(st);
    // 예전 저장에는 이어받은 카드와 증거판이 없다. 빠진 것만 채운다.
    for (const [id, at] of Object.entries(base.evidence)) out.evidence[id] ??= at;
    out.board = { ...base.board, ...(st.board || {}) };
    out.board.links = { ...base.board.links, ...(st.board?.links || {}) };
    out.board.pos = { ...base.board.pos, ...(st.board?.pos || {}) };
    out.report = { ...base.report, ...(st.report || {}) };
    return out;
  } catch {
    return null;
  }
}
export function clearSite(def) {
  try {
    localStorage.removeItem(KEY + saveKeyOf(def));
  } catch { /* 무시 */ }
}

// ── 장소 사이의 이동 ──
// def.places: [{ id, site, name, sub, at:[x,y], when }]   def.routes: { "a|b": 분 }
export const placeOf = (def, siteId) => (def.places || []).find((p) => p.site === siteId) || null;
export function travelMinutes(def, a, b) {
  if (a === b) return 0;
  return def.routes?.[`${a}|${b}`] ?? def.routes?.[`${b}|${a}`] ?? 30;
}
// 갈 수 있는 곳: 알게 된 곳만 지도에 생긴다
export function placesOpen(def, st) {
  const here = placeOf(def, st.at);
  return (def.places || []).filter((p) => lockOpen(p.when, st)).map((p) => ({ ...p, here: p === here, minutes: here ? travelMinutes(def, here.id, p.id) : 0 }));
}
// 떠난다: 시간이 가고, 다음 장소에 닿았다는 것을 적어 둔다
export function travelTo(def, st, placeId) {
  const here = placeOf(def, st.at), to = placesOpen(def, st).find((p) => p.id === placeId);
  if (!to || to.here) return null;
  st.minute += to.minutes;
  st.arrived = { from: here?.name || "", minutes: to.minutes };
  st.at = to.site;
  st.flags.traveled = true;
  return to;
}

// ── 다음 사건으로 넘겨주기 ──
// 앞 사건에서 얻은 카드, 이은 선, 밑줄, 인물과의 사이를 다음 현장의 처음 상태에 얹는다.
// 다음 현장이 모르는 카드는 넘기지 않는다. 시각은 뒤로 가지 않는다.
export function carryInto(def, from) {
  const st = newSiteState(def);
  st.runId = runIdOf(from);
  st.evidence = Object.fromEntries(Object.entries(from.evidence).filter(([id]) => def.evidence[id]));
  st.statements = [...(from.statements || [])];
  st.npc = JSON.parse(JSON.stringify(from.npc || {}));
  st.flags = Object.fromEntries(Object.entries(from.flags || {}).filter(([k]) => !k.startsWith("trig_") && !k.startsWith("deadline_")));
  const b = from.board || {};
  st.board = { ...st.board, pos: { ...b.pos }, links: { ...b.links }, more: [...(b.more || [])], strip: [...(b.strip || [])], ded: { ...b.ded }, seen: [...(b.seen || [])], wrong: {} };
  st.book = JSON.parse(JSON.stringify(from.book || { seen: {} }));
  st.minute = Math.max(from.minute, def.start.minute);
  st.carried = from.site;
  return st;
}
export function loadSaved(key) {
  try {
    return JSON.parse(localStorage.getItem(KEY + key) || "null");
  } catch {
    return null;
  }
}

// 기존 저장에도 같은 사건에서 이어 온 기록임을 비교할 수 있는 값을 부여한다.
export const runIdOf = (st) => st.runId || `legacy:${st.carried || st.site}`;
