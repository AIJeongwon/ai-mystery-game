// 마지막 추리의 규칙 — 화면을 모른다. (docs/intent/one-question-no-answer-deduction.md)
// 플레이어는 의문마다 자기 말로 답을 쓰고, 수첩의 카드를 근거로 붙여, 한 번만 낸다.
// 평가는 두 가지를 따로 본다: 주장이 맞는가(claim 0~2), 붙인 근거가 그 주장을 받치는가(support 0~2).
//   찍어서 맞힌 것(claim 2, support 0)과 증거로 밝힌 것(claim 2, support 2)이 갈린다.
// 평가자는 LLM이다(llm/tasks/site-verdict.js). LLM이 없거나 답이 형식에 맞지 않으면 여기의 규칙 평가(ruleVerdict)가 대신한다.
// 결말은 언제나 여기의 규칙(endingOf)이 평가 점수로 정한다. 숨은 진상(def.report.truth)은 낸 뒤에만 화면에 나온다.
// def.report: { asks:[{ id, text, sub }], truth:{ id: 글 }, rubric:{ id:{ claim, deny, support } }, innocents, blame, clear, endings, where }
import { viewCard, memoLines } from "./state.js";

export const MAX_CARDS = 4; //  의문 하나에 붙일 수 있는 근거
export const MAX_TEXT = 300; // 답 하나의 길이
const MIN_TEXT = 6; //          이보다 짧으면 주장으로 치지 않는다

export function reportOf(st) {
  const r = (st.report ||= { answers: {}, sent: false });
  r.answers ||= {};
  return r;
}
export function answerOf(st, askId) {
  return (reportOf(st).answers[askId] ||= { text: "", cards: [] });
}
export const reportSent = (st) => Boolean(st.verdict);

// 답을 고친다. 낸 뒤에는 고칠 수 없다.
export function setAnswer(def, st, askId, text) {
  if (reportSent(st) || !def.report.asks.some((a) => a.id === askId)) return false;
  answerOf(st, askId).text = String(text ?? "").slice(0, MAX_TEXT);
  return true;
}
// 근거를 붙이거나 뗀다. 가진 카드만 붙일 수 있다.
export function toggleCard(def, st, askId, cardId) {
  if (reportSent(st) || !def.report.asks.some((a) => a.id === askId) || !(cardId in st.evidence)) return { ok: false };
  const a = answerOf(st, askId);
  if (a.cards.includes(cardId)) {
    a.cards = a.cards.filter((x) => x !== cardId);
    return { ok: true, on: false };
  }
  if (a.cards.length >= MAX_CARDS) return { ok: false, full: true };
  a.cards.push(cardId);
  return { ok: true, on: true };
}

// 추리 노트에 보일 것: 의문마다 내 답과 붙인 카드
export function reportView(def, st) {
  const sent = reportSent(st);
  const asks = def.report.asks.map((q) => {
    const a = answerOf(st, q.id);
    return { id: q.id, ask: q.text, sub: q.sub, text: a.text, cards: a.cards.filter((id) => id in st.evidence).map((id) => viewCard(def, st, id)), written: a.text.trim().length >= MIN_TEXT };
  });
  return { asks, sent, written: asks.filter((a) => a.written).length, total: asks.length, here: !def.report.where || st.at === def.report.where };
}
// 낼 수 있는가: 받는 사람이 있는 곳에서, 한 줄이라도 쓴 다음에, 한 번만
export function canSubmit(def, st) {
  const v = reportView(def, st);
  if (v.sent) return { ok: false, why: "sent" };
  if (!v.here) return { ok: false, why: "where" };
  if (!v.written) return { ok: false, why: "empty" };
  return { ok: true, blank: v.total - v.written };
}

// ── 규칙 평가 (LLM이 없을 때) ──
const has = (text, words) => words.some((w) => text.includes(w));
const sentencesOf = (text) => String(text).split(/[.!?\n]+/).map((s) => s.trim()).filter(Boolean);
const cardOk = (st, spec) => {
  const need = spec.endsWith("+"), id = need ? spec.slice(0, -1) : spec;
  return { id, ok: (c) => c === id && (!need || memoLines(st, id).length > 0) };
};
function ruleAnswer(def, st, ask) {
  const R = def.report.rubric[ask.id], a = answerOf(st, ask.id), text = a.text.trim();
  const cards = a.cards.filter((id) => id in st.evidence);
  let claim = 0;
  if (text.length >= MIN_TEXT && !has(text, R.deny || [])) {
    const hit = R.claim.filter((g) => has(text, g)).length;
    claim = hit === R.claim.length ? 2 : hit > 0 ? 1 : 0;
  }
  const covered = R.support.filter((g) => g.some((spec) => cards.some(cardOk(st, spec).ok))).length;
  let support = covered === R.support.length ? 2 : covered > 0 ? 1 : 0;
  if (!claim) support = 0; // 틀린 주장은 받칠 수 없다
  const note = !text ? "쓰지 않았다." : !claim ? "진상과 다르다." : claim === 1 ? "핵심 하나가 빠졌다." : support === 2 ? "맞다. 근거도 주장을 받친다." : support === 1 ? "맞다. 다만 근거가 주장의 일부만 받친다." : "맞다. 그런데 받칠 근거가 붙어 있지 않다.";
  return { id: ask.id, claim, support, note };
}
// 가담하지 않은 사람을 범인이나 공범으로 적었는가 (문장 단위로 본다)
export function ruleAccused(def, st) {
  const R = def.report, out = [];
  const text = def.report.asks.map((q) => answerOf(st, q.id).text).join("\n");
  for (const s of sentencesOf(text)) {
    for (const p of R.innocents || []) {
      if (!out.includes(p.id) && has(s, p.keys) && has(s, R.blame || []) && !has(s, R.clear || [])) out.push(p.id);
    }
  }
  return out;
}
export function ruleVerdict(def, st) {
  const answers = def.report.asks.map((q) => ruleAnswer(def, st, q));
  return { answers, accused: ruleAccused(def, st), summary: "" };
}

// ── 평가를 받아들인다 ──
// LLM의 답을 검증한다. 형식이 어긋나면 null(규칙 평가로 넘어간다).
// 쓰지 않은 답과 근거 없는 주장은 모델이 뭐라 하든 규칙이 깎는다: 빈 답은 0점, 붙인 카드가 없으면 support 0.
export function acceptVerdict(def, st, data) {
  if (!data || !Array.isArray(data.answers) || !Array.isArray(data.accused)) return null;
  const known = new Set((def.report.innocents || []).map((p) => p.id));
  const answers = [];
  for (const q of def.report.asks) {
    const g = data.answers.find((x) => x && x.id === q.id);
    if (!g || ![0, 1, 2].includes(g.claim) || ![0, 1, 2].includes(g.support)) return null;
    const a = answerOf(st, q.id), blank = a.text.trim().length < MIN_TEXT, bare = !a.cards.some((id) => id in st.evidence);
    const claim = blank ? 0 : g.claim;
    answers.push({ id: q.id, claim, support: !claim || bare ? 0 : g.support, note: String(g.note || "").slice(0, 400) });
  }
  return { answers, accused: [...new Set(data.accused.map(String).filter((id) => known.has(id)))], summary: String(data.summary || "").slice(0, 600) };
}

// 평가 → 결말. 주장과 근거가 함께 맞아야 '밝혀낸 것'이다.
export function tally(verdict) {
  const A = verdict.answers;
  return {
    proven: A.filter((a) => a.claim === 2 && a.support === 2).length, // 증거로 밝힌 것
    fair: A.filter((a) => a.claim >= 1 && a.support >= 1).length, //     얼마쯤 받쳐진 것
    right: A.filter((a) => a.claim === 2).length, //                     맞힌 것 (찍은 것 포함)
    total: A.length,
  };
}
export function endingOf(def, verdict) {
  const t = tally(verdict);
  if (verdict.accused.length) return "wrong"; //                           엉뚱한 사람을 지목했다
  if (t.proven >= t.total - 1) return "solved"; //                         밝혀냈다
  if (t.proven >= 2 || t.fair >= Math.ceil(t.total * 0.6)) return "partial"; // 일부만
  if (t.right >= Math.ceil(t.total / 2)) return "guess"; //                맞혔지만 근거가 없다
  return "blank";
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

// 낸 뒤의 첨삭: 의문마다 내 답, 붙인 근거, 평가, 진상
const CLAIM = ["틀렸다", "일부만 맞았다", "맞았다"], SUPPORT = ["근거 없음", "근거가 모자라다", "근거가 받친다"];
export function reviewView(def, st) {
  if (!st.verdict) return null;
  const E = def.report.endings[st.verdict.ending];
  return {
    ending: st.verdict.ending, title: E.title, line: E.line, sub: E.sub, summary: st.verdict.summary, by: st.verdict.by, tally: tally(st.verdict),
    revealed: Boolean(st.flags.replay_done), // 진상은 그날의 장면을 본 뒤에 글로도 보인다
    accused: st.verdict.accused.map((id) => def.report.innocents.find((p) => p.id === id)?.name || id),
    asks: def.report.asks.map((q) => {
      const g = st.verdict.answers.find((a) => a.id === q.id), a = answerOf(st, q.id);
      return { id: q.id, ask: q.text, sub: q.sub, text: a.text, cards: a.cards.filter((id) => id in st.evidence).map((id) => viewCard(def, st, id)), claim: g.claim, support: g.support, claimText: CLAIM[g.claim], supportText: SUPPORT[g.support], note: g.note, truth: def.report.truth[q.id] };
    }),
  };
}
