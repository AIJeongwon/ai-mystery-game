// 개발자용 치트의 규칙 — 화면을 모른다. 상태(st)를 플레이어가 한 것처럼 바꾼다.
// 카드 하나를 줄 때도 그 카드가 원래 나오는 곳(조사점, 인물의 말, 오려 둔 대목, 퍼즐, 추론 쪽지)의 효과를 함께 적용한다.
// 그래서 치트로 건너뛴 상태도 실제로 놀아서 닿은 상태와 같은 꼴이 된다 (잠금, 장소, 물음이 그대로 맞물린다).
// 단계(def.cheat.stages)는 사건마다 손으로 적는다: { id, label, at, minute, do:[토큰..], keep:[트리거 id..] }
//   토큰: 카드 id("W2") · 인물의 말 id("y2") · 조사점 id("ty_sheet") · "ded:추리id" · "flag:이름" · "item:id" · "cine:id"
//         "memo:sample"(본보기 메모를 적는다) · "report:sample"(추리 노트에 본보기 답을 적는다) — def.report.sample
//   단계는 앞 단계의 토큰을 모두 이어받는다.
import { newSiteState, apply, useSpot, lockOpen, currentQuestion, setMemo, memoLines } from "./state.js";
import { recOf, stillCover } from "./records.js";
import { answerOf, setAnswer, toggleCard } from "./verdict.js";
import { boardOf, makeLink, dedState, dedSlots } from "./reason.js";

// 카드 id → 그 카드가 나오는 곳 (처음 찾은 것 하나)
export function sourceIndex(def) {
  const src = {};
  const put = (id, s) => id && !(id in src) && (src[id] = s);
  for (const spot of def.allSpots || def.spots || []) {
    for (const id of spot.gives?.evidence || []) put(id, { kind: "spot", spot });
    for (const o of spot.pick?.options || []) for (const id of o.gives?.evidence || []) put(id, { kind: "pick", gives: o.gives });
  }
  for (const npc of allNpcs(def)) for (const fact of npc.facts || []) if (fact.gives) put(fact.gives, { kind: "fact", npc, fact });
  const R = def.records || {};
  for (const page of Object.values(R.web?.pages || {})) {
    for (const b of page.blocks || []) {
      if (b.clip) put(b.clip.card, { kind: "clip", effect: b.clip.effect });
      for (const c of Object.values(b.clipRow || {})) put(c.card, { kind: "clip", effect: c.effect });
    }
  }
  for (const [group, recs] of Object.entries(R)) {
    if (group === "web") continue;
    for (const rec of Object.values(recs || {})) if (rec?.find?.gives) put(rec.find.gives, { kind: "find", effect: rec.find.effect });
  }
  for (const [id, link] of Object.entries(def.links || {})) put(id, { kind: "link", link });
  // 펴기만 하면 카드가 되는 기록 (출력본, 영상, 정지 화면)
  for (const probe of def.probes || []) for (const id of probe.gives?.evidence || []) put(id, { kind: "probe", probe });
  return src;
}

// 사건에 나오는 모든 인물 (다른 장소의 인물까지)
export function allNpcs(def) {
  const out = new Map();
  for (const n of [...(def.cast || []), ...(def.npcs || [])]) out.set(n.id, n);
  return [...out.values()];
}
export function factOf(def, factId) {
  for (const npc of allNpcs(def)) {
    const fact = (npc.facts || []).find((f) => f.id === factId);
    if (fact) return { npc, fact };
  }
  return null;
}
export const spotOf = (def, id) => (def.allSpots || def.spots || []).find((s) => s.id === id) || null;

const npcState = (st, npc) => (st.npc[npc.id] ||= { trust: npc.trust ?? 50, said: [], turns: 0, log: [], chat: [] });

// 인물이 그 말을 한 것으로 한다 (talk.js가 말 하나에 하는 일과 같다: 밝힌 말, 주는 카드, 말이 일으키는 일)
export function sayFact(def, st, npc, fact) {
  const me = npcState(st, npc);
  if (me.said.includes(fact.id)) return false;
  me.said.push(fact.id);
  me.turns++;
  if (fact.gives) apply(st, { evidence: [fact.gives] });
  if (fact.effect) apply(st, fact.effect);
  return true;
}
export function sayAll(def, st, npc) {
  let n = 0;
  for (const fact of npc.facts || []) n += sayFact(def, st, npc, fact) ? 1 : 0;
  return n;
}

// 카드 하나를 그 카드가 나오는 곳을 거쳐 얻는다. 추론 쪽지는 이을 두 카드부터 얻고 잇는다.
export function giveCard(def, st, id, src = sourceIndex(def)) {
  if (id in st.evidence || !def.evidence?.[id]) return false;
  const s = src[id];
  if (s?.kind === "spot") useSpot(st, s.spot);
  else if (s?.kind === "fact") sayFact(def, st, s.npc, s.fact);
  else if (s?.kind === "pick") apply(st, s.gives);
  else if (s?.kind === "clip" || s?.kind === "find") apply(st, { ...(s.effect || {}), evidence: [id] });
  else if (s?.kind === "probe") {
    recOf(st).opened[s.probe.id] ??= st.minute;
    apply(st, s.probe.gives);
  }
  else if (s?.kind === "link") {
    const [a, b] = s.link.from;
    giveCard(def, st, a, src);
    giveCard(def, st, b, src);
    makeLink(def, st, id, a, b, s.link.rel);
  }
  if (!(id in st.evidence)) apply(st, { evidence: [id] }); // 나오는 곳이 없거나, 나오는 곳이 이 카드를 주지 않았다
  return true;
}

// 빈칸 추리를 맞힌 것으로 한다. 칸마다 첫 번째 정답 카드를 얻어 끼운다.
export function solveDeduction(def, st, dedId, src = sourceIndex(def)) {
  const ded = (def.deductions || []).find((d) => d.id === dedId);
  if (!ded) return false;
  const me = dedState(st, dedId);
  if (me.solved) return false;
  for (const slot of dedSlots(ded, st)) {
    const card = Object.keys(ded.slots[slot].accept)[0];
    giveCard(def, st, card, src);
    me.slots[slot] = card;
  }
  me.solved = true;
  me.tries ||= 1;
  apply(st, ded.effect || {});
  return true;
}

// 가진 카드끼리 이을 수 있는 추론 쪽지를 모두 잇는다
export function linkOwned(def, st) {
  boardOf(st);
  let n = 0;
  for (const [id, link] of Object.entries(def.links || {})) {
    if (id in st.evidence) continue;
    const form = [{ from: link.from, rel: link.rel }, ...(link.alt || [])].find((f) => f.from.every((c) => c in st.evidence));
    if (!form || link.compare) continue;
    makeLink(def, st, id, form.from[0], form.from[1], form.rel);
    n++;
  }
  return n;
}

// 본보기 메모: 기록에서 짚고 센 것을 적어 둔 것으로 한다. 정지 화면의 펜도 그 줄에 놓는다.
export function writeSampleMemo(def, st) {
  const S = def.report?.sample;
  if (!S) return false;
  for (const [stillId, line] of Object.entries(S.cover || {})) stillCover(def, st, stillId, line);
  for (const [card, m] of Object.entries(S.memo || {})) for (const [key, text] of Object.entries(m)) setMemo(st, card, key, text);
  return true;
}
// 본보기 답: 추리 노트의 의문마다 답을 적고 근거를 붙인다 (내지는 않는다)
export function writeSampleReport(def, st) {
  const S = def.report?.sample;
  if (!S || st.verdict) return false;
  for (const [askId, a] of Object.entries(S.answers || {})) {
    setAnswer(def, st, askId, a.text);
    for (const card of a.cards || []) if (card in st.evidence && !answerOf(st, askId).cards.includes(card)) toggleCard(def, st, askId, card);
  }
  return true;
}

// ── 토큰 ──
export function tokenKind(def, token) {
  if (/^(ded|flag|item|cine|memo|report):/.test(token)) return token.split(":")[0];
  if (def.evidence?.[token]) return "card";
  if (factOf(def, token)) return "fact";
  if (spotOf(def, token)) return "spot";
  return null;
}
export function runToken(def, st, token, src = sourceIndex(def)) {
  const kind = tokenKind(def, token), arg = token.includes(":") ? token.slice(token.indexOf(":") + 1) : token;
  if (kind === "card") return giveCard(def, st, token, src);
  if (kind === "fact") {
    const f = factOf(def, token);
    return sayFact(def, st, f.npc, f.fact);
  }
  if (kind === "spot") {
    if (st.seen[token]) return false;
    useSpot(st, spotOf(def, token));
    return true;
  }
  if (kind === "ded") return solveDeduction(def, st, arg, src);
  if (kind === "flag") return st.flags[arg] ? false : ((st.flags[arg] = true), true);
  if (kind === "item") return st.items.includes(arg) ? false : (apply(st, { items: [arg] }), true);
  if (kind === "cine") return (apply(st, def.cines?.[arg]?.effect || {}), true);
  if (kind === "memo") return writeSampleMemo(def, st);
  if (kind === "report") return writeSampleReport(def, st);
  throw new Error(`알 수 없는 치트 토큰: ${token}`);
}
// 이 토큰은 이미 이루어졌나
export function tokenDone(def, st, token) {
  const kind = tokenKind(def, token), arg = token.includes(":") ? token.slice(token.indexOf(":") + 1) : token;
  if (kind === "card") return token in st.evidence;
  if (kind === "fact") return Boolean(st.npc[factOf(def, token).npc.id]?.said.includes(token));
  if (kind === "spot") return Boolean(st.seen[token]);
  if (kind === "ded") return Boolean(st.board?.ded?.[arg]?.solved);
  if (kind === "flag") return Boolean(st.flags[arg]);
  if (kind === "item") return st.items.includes(arg);
  if (kind === "cine") return (def.cines?.[arg]?.effect?.flags || []).every((f) => st.flags[f]);
  if (kind === "memo") return Object.entries(def.report?.sample?.memo || {}).every(([card, m]) => memoLines(st, card).length >= Object.keys(m).length);
  if (kind === "report") return Boolean(st.verdict) || Object.keys(def.report?.sample?.answers || {}).every((id) => answerOf(st, id).text.trim());
  return false;
}

// ── 단계 ──
export const stagesOf = (def) => def.cheat?.stages || [];
// 그 단계까지 해야 할 토큰 (앞 단계의 것을 이어받는다)
export function stageTokens(def, stageId) {
  const out = [];
  for (const s of stagesOf(def)) {
    out.push(...(s.do || []));
    if (s.id === stageId) return out;
  }
  return null;
}
// 지금 상태가 닿은 가장 먼 단계
export function stageNow(def, st) {
  let cur = null;
  for (const s of stagesOf(def)) {
    if ((s.do || []).every((t) => tokenDone(def, st, t))) cur = s;
    else break;
  }
  return cur;
}
export function nextStage(def, st) {
  const list = stagesOf(def), cur = stageNow(def, st);
  return list[cur ? list.indexOf(cur) + 1 : 0] || null;
}

// 지금 조건이 맞는 트리거를 이미 지나간 것으로 적는다 (건너뛴 곳의 자막이 한꺼번에 흐르지 않게). keep에 든 것은 남긴다.
export function settleTriggers(def, st, keep = []) {
  for (const tr of def.triggers || []) if (!keep.includes(tr.id) && lockOpen(tr.when, st)) st.flags[`trig_${tr.id}`] = true;
}

// 처음 상태에서 그 단계까지 놀아 온 상태를 만든다
export function buildStage(def, stageId) {
  const stage = stagesOf(def).find((s) => s.id === stageId);
  if (!stage) return null;
  const first = stagesOf(def)[0];
  const st = newSiteState({ ...def, id: first.at || def.id });
  applyStage(def, st, stage);
  return st;
}
// 지금 상태에 그 단계까지의 남은 토큰을 더한다 (이미 한 것은 건너뛴다)
export function applyStage(def, st, stage) {
  const src = sourceIndex(def);
  const list = stagesOf(def);
  for (const s of list.slice(0, list.indexOf(stage) + 1)) {
    for (const t of s.do || []) runToken(def, st, t, src);
    if (s.minute != null) st.minute = Math.max(st.minute, s.minute);
  }
  settleTriggers(def, st, stage.keep || []);
  // 지나온 곳은 와 본 곳으로 적는다 (들어설 때마다 현장 스케치가 흐르지 않게)
  st.visits ||= {};
  for (const s of list.slice(0, list.indexOf(stage) + 1)) if (s.at) st.visits[s.at] ||= 1;
  if (stage.at) st.at = stage.at;
  st.flags.cheated = true;
  return st;
}

// 상태에 나오는 모든 진행 표시 이름 (잠금과 효과를 뒤져 모은다)
export function knownFlags(def) {
  const out = new Set(), seen = new WeakSet();
  const walk = (v) => {
    if (!v || typeof v !== "object" || seen.has(v)) return;
    seen.add(v);
    for (const [k, x] of Object.entries(v)) {
      if ((k === "flags" || k === "notFlags" || k === "unflag") && Array.isArray(x)) x.forEach((f) => typeof f === "string" && out.add(f));
      else if (k === "flag" && typeof x === "string") out.add(x);
      else walk(x);
    }
  };
  walk({ spots: def.allSpots || def.spots, cast: allNpcs(def), triggers: def.triggers, questions: def.questions, deductions: def.deductions, places: def.places, cines: def.cines, records: def.records, links: def.links, probes: def.probes, contacts: def.contacts });
  return [...out].sort();
}

// 지금 할 일의 실마리를 모두 연다
export function openAllHints(def, st) {
  const q = currentQuestion(def, st);
  if (!q?.hints) return 0;
  st.hints ||= {};
  const before = st.hints[q.id] || 0;
  st.hints[q.id] = q.hints.length;
  return q.hints.length - before;
}
