// 마지막 추리의 규칙 — 화면을 모른다. (docs/intent/one-question-single-goal.md)
// 목표는 하나다. 플레이어는 칸 하나에 자기 말로 쓰고, 수첩의 카드를 근거로 붙여, 한 번만 낸다.
// 무엇을 밝혀야 하는지(def.report.points)는 낼 때까지 화면에 나오지 않는다. 낸 글을 그 숨은 기준마다 두 가지로 본다:
//   글이 그것을 맞게 밝혔는가(claim 0~2), 붙인 근거가 그것을 받치는가(support 0~2).
//   찍어서 맞힌 것(claim 2, support 0)과 증거로 밝힌 것(claim 2, support 2)이 갈린다.
// 평가자는 LLM이다(llm/tasks/site-verdict.js). LLM이 없거나 답이 형식에 맞지 않으면 여기의 규칙 평가(ruleVerdict)가 대신한다.
// 결말은 언제나 여기의 규칙(endingOf)이 평가 점수로 정한다. 숨은 진상(def.report.truth)은 낸 뒤에만 화면에 나온다.
// def.report: { goal, prompt, points:[{ id, name }], truth:{ id: 글 }, rest, rubric:{ id:{ claim, support } }, innocents, blame, clear, endings, where }
import { viewCard, memoLines } from "./state.js";

export const MAX_CARDS = 10; //   글에 붙일 수 있는 근거
export const MAX_TEXT = 1200; //  글의 길이
const MIN_TEXT = 12; //           이보다 짧으면 쓴 것으로 치지 않는다

export function reportOf(st) {
  const r = (st.report ||= { text: "", cards: [], sent: false });
  if (r.answers) { // 의문마다 따로 적던 옛 저장: 적은 것을 한 글로 잇는다
    const old = Object.values(r.answers);
    if (!r.text) r.text = old.map((a) => String(a.text || "").trim()).filter(Boolean).join("\n").slice(0, MAX_TEXT);
    if (!r.cards?.length) r.cards = [...new Set(old.flatMap((a) => a.cards || []))].slice(0, MAX_CARDS);
    delete r.answers;
  }
  r.text ||= "";
  r.cards ||= [];
  return r;
}
export const reportSent = (st) => Boolean(st.verdict);
const ownedCards = (st) => reportOf(st).cards.filter((id) => id in st.evidence);

// 글을 고친다. 낸 뒤에는 고칠 수 없다.
export function setText(def, st, text) {
  if (reportSent(st)) return false;
  reportOf(st).text = String(text ?? "").slice(0, MAX_TEXT);
  return true;
}
// 근거를 붙이거나 뗀다. 가진 카드만 붙일 수 있다. 무엇을 붙이든 받아 준다.
export function toggleCard(def, st, cardId) {
  if (reportSent(st) || !(cardId in st.evidence)) return { ok: false };
  const r = reportOf(st);
  if (r.cards.includes(cardId)) {
    r.cards = r.cards.filter((x) => x !== cardId);
    return { ok: true, on: false };
  }
  if (r.cards.length >= MAX_CARDS) return { ok: false, full: true };
  r.cards.push(cardId);
  return { ok: true, on: true };
}

// 추리 노트에 보일 것: 목표, 내 글, 붙인 카드. 숨은 기준은 여기에 없다.
export function reportView(def, st) {
  const r = reportOf(st);
  return {
    goal: def.report.goal, prompt: def.report.prompt, text: r.text, cards: ownedCards(st).map((id) => viewCard(def, st, id)),
    written: r.text.trim().length >= MIN_TEXT, sent: reportSent(st), here: !def.report.where || st.at === def.report.where,
  };
}
// 낼 수 있는가: 받는 사람이 있는 곳에서, 쓴 다음에, 한 번만
export function canSubmit(def, st) {
  const v = reportView(def, st);
  if (v.sent) return { ok: false, why: "sent" };
  if (!v.here) return { ok: false, why: "where" };
  if (!v.written) return { ok: false, why: "empty" };
  return { ok: true, bare: !v.cards.length };
}

// ── 규칙 평가 (LLM이 없을 때) ──
const has = (text, words) => words.some((w) => text.includes(w));
const sentencesOf = (text) => String(text).split(/[.!?\n]+/).map((s) => s.trim()).filter(Boolean);
// 내 메모가 맞게 적혔는가 (def.report.memoOk). 규칙이 없으면 적혀 있기만 하면 된다.
function memoRight(rule, lines) {
  if (!lines.length) return false;
  if (!rule) return true;
  const text = lines.join(" / ");
  if (rule.has && !rule.has.every((w) => text.includes(w))) return false;
  if (rule.count) {
    const right = [...text.matchAll(/(\d{1,2}:\d{2}) (\d+)번/g)].filter(([, t, n]) => rule.count[t] === Number(n)).length;
    if (right < (rule.min ?? Object.keys(rule.count).length)) return false;
  }
  return true;
}
const cardOk = (def, st, spec) => {
  const need = spec.endsWith("+"), id = need ? spec.slice(0, -1) : spec;
  return (c) => c === id && (!need || memoRight(def.report.memoOk?.[id], memoLines(st, id)));
};
// 붙인 카드가 그 기준의 카드 묶음을 얼마나 채웠는가: 모두 2, 일부 1, 없음 0
function ruleSupport(def, st, id) {
  const R = def.report.rubric?.[id], cards = ownedCards(st);
  if (!R) return 0;
  const covered = R.support.filter((g) => g.some((spec) => cards.some(cardOk(def, st, spec)))).length;
  return covered === R.support.length ? 2 : covered > 0 ? 1 : 0;
}
function rulePoint(def, st, point) {
  const R = def.report.rubric[point.id], text = reportOf(st).text.trim();
  let claim = 0;
  if (text.length >= MIN_TEXT) {
    const hit = R.claim.filter((g) => has(text, g)).length;
    const n = R.claim.length;
    claim = hit === n ? 2 : n >= 3 && hit >= n - 1 ? 1 : 0; // 묶음이 둘뿐인 기준은 낱말 하나로 '일부'를 주지 않는다
  }
  const support = claim ? ruleSupport(def, st, point.id) : 0; // 밝히지 못한 것은 받칠 수 없다
  const note = !claim ? "글에 없다." : claim === 1 ? "핵심 하나가 빠졌다." : support === 2 ? "밝혔다. 근거도 받친다." : support === 1 ? "밝혔다. 다만 근거가 일부만 받친다." : "밝혔다. 그런데 받칠 근거가 붙어 있지 않다.";
  return { id: point.id, claim, support, note };
}
// 가담하지 않은 사람을 범인이나 공범으로 적었는가 (문장 단위로 본다)
// 이름 뒤에 탓하는 말이 와야 한다. "표나래의 문제지", "하지온 연구실의 시제품"처럼 그 사람의 것을 말한 대목은 지목이 아니다.
const owns = (rest) => /^[^,]{0,6}의(\s|$)/.test(rest);
function namedAsCulprit(s, keys, blame) {
  for (const k of keys) {
    for (let i = s.indexOf(k); i >= 0; i = s.indexOf(k, i + 1)) {
      const rest = s.slice(i + k.length);
      if (!owns(rest) && has(rest, blame)) return true;
    }
  }
  return false;
}
export function ruleAccused(def, st) {
  const R = def.report, out = [];
  for (const s of sentencesOf(reportOf(st).text)) {
    for (const p of R.innocents || []) {
      if (!out.includes(p.id) && namedAsCulprit(s, p.keys, R.blame || []) && !has(s, R.clear || [])) out.push(p.id);
    }
  }
  return out;
}
export function ruleVerdict(def, st) {
  return { points: def.report.points.map((p) => rulePoint(def, st, p)), accused: ruleAccused(def, st), summary: "" };
}

// ── 평가를 받아들인다 ──
// LLM의 답을 검증한다. 형식이 어긋나면 null(규칙 평가로 넘어간다).
// 쓰지 않은 글과 근거 없는 주장은 모델이 뭐라 하든 규칙이 깎는다: 빈 글은 0점, 붙인 카드가 없으면 support 0.
// 근거 점수의 바닥은 규칙이 정한다: 그 기준의 카드 묶음이 붙어 있으면 모델이 낮게 매겨도 그만큼은 준다 (모델은 묶음에 없는 카드를 더 쳐 줄 수 있다).
export function acceptVerdict(def, st, data) {
  if (!data || !Array.isArray(data.points) || !Array.isArray(data.accused)) return null;
  const known = new Set((def.report.innocents || []).map((p) => p.id));
  const blank = reportOf(st).text.trim().length < MIN_TEXT, bare = !ownedCards(st).length;
  const points = [];
  for (const p of def.report.points) {
    const g = data.points.find((x) => x && x.id === p.id);
    if (!g || ![0, 1, 2].includes(g.claim) || ![0, 1, 2].includes(g.support)) return null;
    const claim = blank ? 0 : g.claim;
    points.push({ id: p.id, claim, support: !claim || bare ? 0 : Math.max(g.support, ruleSupport(def, st, p.id)), note: String(g.note || "").slice(0, 400) });
  }
  return { points, accused: [...new Set(data.accused.map(String).filter((id) => known.has(id)))], summary: String(data.summary || "").slice(0, 600) };
}

// 평가 → 결말. 주장과 근거가 함께 맞아야 '밝혀낸 것'이다.
export function tally(verdict) {
  const A = verdict.points || [];
  return {
    proven: A.filter((a) => a.claim === 2 && a.support === 2).length, // 증거로 밝힌 것
    fair: A.filter((a) => a.claim >= 1 && a.support >= 1).length, //     얼마쯤 받쳐진 것
    right: A.filter((a) => a.claim === 2).length, //                     맞힌 것 (찍은 것 포함)
    total: A.length,
  };
}
export function endingOf(def, verdict) {
  const t = tally(verdict);
  if (verdict.accused.length) return "wrong"; //                          엉뚱한 사람을 지목했다
  if (t.proven >= t.total - 1) return "solved"; //                        밝혀냈다 (넷 가운데 셋)
  // 일부만: 둘을 밝혔거나, 셋을 얼추 받쳤거나, 하나를 밝히고 하나를 더 얼추 받쳤다. 하나만 밝히고 만 글은 기사가 되지 못한다.
  if (t.proven >= 2 || t.fair >= t.total - 1 || (t.proven >= 1 && t.fair >= Math.ceil(t.total / 2))) return "partial";
  if (t.right >= Math.ceil(t.total / 2)) return "guess"; //               맞혔지만 근거가 없다
  return "blank";
}

// 내기 전에 보여 줄 '취재한 만큼'. 답과 상관없이 내가 한 일만 센다. 남은 것이 몇인지는 알려 주지 않는다 (약도의 곳은 처음부터 다 보이므로 센다).
export function coverage(def, st) {
  const places = def.places || [];
  return {
    places: places.filter((p) => st.visits?.[p.site]).length, placesAll: places.length,
    talked: Object.values(st.npc || {}).filter((n) => n.turns > 0).length,
    cards: Object.keys(st.evidence).filter((id) => def.evidence[id]).length,
    memos: Object.keys(st.evidence).filter((id) => memoLines(st, id).length).length,
    attached: ownedCards(st).length,
  };
}

// 낸다. 한 번뿐이다. graded가 없으면 규칙 평가를 쓴다.
export function submitVerdict(def, st, graded = null, by = "rule") {
  if (reportSent(st)) return null;
  const v = graded || ruleVerdict(def, st);
  const ending = endingOf(def, v);
  st.verdict = { ...v, ending, by: graded ? by : "rule", minute: st.minute };
  reportOf(st).sent = true;
  st.flags.verdict_in = true;
  st.flags[`end_${ending}`] = true;
  return st.verdict;
}

// 낸 뒤의 첨삭: 내 글과 붙인 근거, 그리고 밝혔어야 할 것마다 평가와 진상
const CLAIM = ["글에 없다", "일부만 밝혔다", "밝혔다"], SUPPORT = ["근거 없음", "근거가 모자라다", "근거가 받친다"];
export function reviewView(def, st) {
  if (!st.verdict) return null;
  const E = def.report.endings[st.verdict.ending];
  return {
    ending: st.verdict.ending, title: E.title, line: E.line, sub: E.sub, summary: st.verdict.summary, by: st.verdict.by, tally: tally(st.verdict),
    revealed: Boolean(st.flags.replay_done), // 진상은 그날의 장면을 본 뒤에 글로도 보인다
    accused: st.verdict.accused.map((id) => def.report.innocents.find((p) => p.id === id)?.name || id),
    goal: def.report.goal, text: reportOf(st).text, cards: ownedCards(st).map((id) => viewCard(def, st, id)), rest: def.report.rest || "",
    points: def.report.points.map((p) => {
      const g = (st.verdict.points || []).find((a) => a.id === p.id) || { claim: 0, support: 0, note: "" };
      return { id: p.id, name: p.name, claim: g.claim, support: g.support, claimText: CLAIM[g.claim], supportText: SUPPORT[g.support], note: g.note, truth: def.report.truth[p.id] };
    }),
  };
}
