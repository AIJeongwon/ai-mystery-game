// 「부정행위」 — 다섯 공간이 한 사건의 상태를 함께 쓴다. 화면 없이 규칙만 확인한다.
// 자리 이름이 블록아웃과 맞는지, 카드가 빠짐없이 이어지는지, 퍼즐 다섯의 판정이 맞는지, LLM 없이 편집국에서 재현 장면까지 갈 수 있는지.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ONEQ, ONEQ_SITES as S, MATH_KEY, signalAt } from "../public/js/data/sites/one-question.js";
import { SITES, CASES } from "../public/js/data/sites/index.js";
import { newSiteState, lockOpen, spotStatus, useSpot, apply, currentQuestion, ruleNpcReply, dueByShown, placesOpen, travelTo, fmtClock } from "../public/js/site/state.js";
import { tryLink, setSlot, checkDeduction, dedOpen, peoplePage, factsPage, questionsPage } from "../public/js/site/reason.js";
import { probeOpen, probeStatus, probeOf, webSearch, webVisit, webClip, webTerms, ledgerFilter, ledgerView, ledgerMark, ledgerSubmit,
  blinkView, blinkStamp, blinkSlide, blinkOdd, blinkSubmit, blinkSlots, stillView, stillSpot, stillCover } from "../public/js/site/records.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CASE = ONEQ.def;
const sites = Object.values(S);
const here = (st) => S[st.at];
const begin = () => newSiteState(S.oq_newsroom);

function settle(st) {
  for (const tr of CASE.triggers || []) {
    if (st.flags[`trig_${tr.id}`] || !lockOpen(tr.when, st) || (tr.site && tr.site !== st.at)) continue;
    st.flags[`trig_${tr.id}`] = true;
    apply(st, tr.effect);
    if (tr.cine) apply(st, CASE.cines[tr.cine].effect);
  }
}
function look(st, id, pick) {
  const s = here(st).spots.find((x) => x.id === id);
  assert.ok(s, `${id}는 ${st.at}에 없다`);
  assert.equal(["open", "done"].includes(spotStatus(s, st)), true, `${id}를 아직 살펴볼 수 없다 (${spotStatus(s, st)})`);
  useSpot(st, s);
  if (s.perch) st.flags[s.perch.flag] = true;
  if (s.pick && pick) {
    const o = s.pick.options.find((x) => x.id === pick);
    apply(st, { show: o.show, hide: o.hide, ...(o.gives || {}) });
  }
  if (s.goto) st.at = s.goto.site;
  settle(st);
}
function say(st, npcId, { text = "", shown = [] } = {}) {
  const npc = here(st).npcs.find((n) => n.id === npcId) || CASE.contacts.map((c) => CASE.cast.find((n) => n.id === c.npc)).find((n) => n.id === npcId && lockOpen(n.when, st));
  assert.ok(npc, `${npcId}에게 지금 말을 걸 수 없다 (${st.at})`);
  const me = (st.npc[npc.id] ||= { trust: npc.trust, said: [], turns: 0, log: [] });
  const out = ruleNpcReply(npc, { trust: me.trust, shown, text, evidence: st.evidence, flags: st.flags, said: me.said, turn: me.turns });
  for (const id of out.revealed) {
    me.said.push(id);
    const f = npc.facts.find((x) => x.id === id);
    if (f.effect) apply(st, f.effect);
    if (f.gives) apply(st, { evidence: [f.gives] });
  }
  me.turns += 1;
  st.minute += 4;
  settle(st);
  return out.revealed;
}
function go(st, placeId) {
  assert.ok(travelTo(CASE, st, placeId), `${placeId}로 갈 수 없다`);
  delete st.arrived;
  settle(st);
}
const link = (st, a, b, rel) => {
  const res = tryLink(CASE, st, a, b, rel);
  settle(st);
  return res;
};
function deduce(st, id, slots) {
  assert.ok(dedOpen(CASE, st).some((d) => d.id === id), `추리 ${id}가 아직 열리지 않았다`);
  for (const [slot, card] of Object.entries(slots)) assert.ok(setSlot(CASE, st, id, slot, card), `${id}.${slot} ← ${card}`);
  const res = checkDeduction(CASE, st, id);
  settle(st);
  return res;
}

test("부정행위 데이터: 등록돼 있고, 자리 이름이 블록아웃 배치와 맞는다", () => {
  assert.equal(CASES.onequestion, ONEQ);
  for (const id of ONEQ.sites) assert.equal(SITES[id], S[id]);
  const layout = fs.readFileSync(path.join(ROOT, "tools", "3d", "onequestion_layout.py"), "utf8");
  const groups = Object.fromEntries([...layout.matchAll(/^([A-Z0-9]+)_MARKERS = \[([\s\S]*?)^\]/gm)].map((m) => [m[1].toLowerCase(), new Set([...m[2].matchAll(/\("((?:spot|spawn|npc|view|fx)_[a-z0-9_]+)"/g)].map((x) => x[1]))]));
  assert.deepEqual(Object.keys(groups).sort(), ["admin", "floor3", "lab", "newsroom", "taeyun"]);
  for (const site of sites) {
    const markers = groups[site.key];
    const used = [site.start.spawn, site.arrive, site.ir?.node, ...site.spots.flatMap((s) => [s.node, s.perch?.view, s.perch?.look, s.pick?.lookAt]), ...site.npcs.map((n) => n.node)].filter(Boolean);
    assert.deepEqual(used.filter((n) => !markers.has(n)), [], `${site.id}의 자리 이름`);
    assert.equal(site.blockout, `/assets/3d/sites/oq_${site.key}_blockout.glb`);
    assert.ok(fs.existsSync(path.join(ROOT, "public", site.blockout)), `${site.blockout}이 없다`);
    for (const s of site.spots) if (s.goto) assert.ok(S[s.goto.site], `${s.id}의 goto`);
  }
  // 재현 장면이 쓰는 자리와 묶음
  const f3 = groups.floor3;
  const build = fs.readFileSync(path.join(ROOT, "tools", "3d", "build_onequestion_blockout.py"), "utf8");
  for (const cine of Object.values(CASE.cines)) {
    for (const step of cine.steps) for (const n of [step.at, step.look].filter(Boolean)) assert.ok(f3.has(n), `재현 장면의 자리 ${n}`);
    for (const n of [...cine.show, ...cine.hide]) assert.ok(build.includes(`"${n}"`) || build.includes(`"${n.replace(/_(front|back|aisle)$/, "_")}"`), `재현 장면의 묶음 ${n}`);
  }
  for (const n of Object.keys(S.oq_floor3.nodes)) assert.ok(/sup_|replay_|door_front_/.test(n));
});

test("부정행위 데이터: 카드, 잇기, 추리, 물음, 인물이 서로 맞물린다", () => {
  const ev = CASE.evidence, has = (id) => assert.ok(ev[id], `카드 ${id}가 없다`);
  for (const id of CASE.start.evidence) has(id);
  for (const s of CASE.allSpots) for (const id of s.gives?.evidence || []) has(id);
  for (const s of CASE.allSpots) for (const o of s.pick?.options || []) for (const id of o.gives?.evidence || []) has(id);
  for (const n of CASE.cast) for (const f of n.facts) {
    if (f.gives) has(f.gives);
    for (const r of f.rule || []) for (const id of [...(r.shown || []), ...(r.evidence || [])]) has(id);
  }
  for (const [id, l] of Object.entries(CASE.links)) {
    has(id);
    assert.equal(ev[id].kind, "추론");
    for (const f of [l, ...(l.alt || [])]) f.from.forEach(has);
  }
  for (const m of CASE.misses) m.pair.forEach(has);
  for (const d of CASE.deductions) for (const sl of Object.values(d.slots)) for (const id of [...Object.keys(sl.accept), ...Object.keys(sl.near || {})]) has(id);
  for (const q of CASE.questions) q.cards.forEach(has);
  for (const p of CASE.people) if (p.npc) assert.ok(CASE.cast.some((n) => n.id === p.npc), p.npc);
  for (const c of CASE.contacts) assert.ok(CASE.cast.find((n) => n.id === c.npc)?.phone, c.npc);
  // 얻을 길이 없는 카드는 없다
  const givable = new Set([...CASE.start.evidence, ...Object.keys(CASE.links), ...CASE.allSpots.flatMap((s) => [...(s.gives?.evidence || []), ...(s.pick?.options || []).flatMap((o) => o.gives?.evidence || [])]),
    ...CASE.cast.flatMap((n) => n.facts.map((f) => f.gives).filter(Boolean)), "W1", "W2", "W3", "A1", "D1", "G1"]);
  assert.deepEqual(Object.keys(ev).filter((id) => !givable.has(id)), []);
  // 시각: 게임은 월요일 아침에 시작한다
  assert.equal(fmtClock(CASE.start.minute), "월요일 오전 8시 30분");
  assert.equal(CASE.deadlines.length, 0);
});

test("퍼즐 D의 자료: 깜빡임은 한 자리에서만 정답표와 맞고, 14번 자리만 어긋난다", () => {
  const B = CASE.records.blinks.corridor;
  assert.equal(B.bursts.length, 8);
  assert.equal(B.bursts[0].at, signalAt(10));
  assert.equal(((signalAt(14) % 1440) + 1440) % 1440, 11 * 60 + 32);
  B.bursts.forEach((b, i) => i && assert.equal(b.at - B.bursts[i - 1].at, 4));
  const score = (q) => B.bursts.filter((b, i) => b.n === MATH_KEY[q + i]).length;
  assert.equal(score(10), 7);
  assert.equal(B.bursts[B.find.odd].n, 4);
  assert.equal(MATH_KEY[10 + B.find.odd], 2);
  for (const q of blinkSlots(CASE, "corridor")) if (q !== 10) assert.ok(score(q) <= 4, `${q}번부터 대면 ${score(q)}칸이 맞는다`);
});

test("퍼즐 A: 걸러야 무리가 보인다", () => {
  const st = begin();
  assert.equal(probeStatus(CASE, st, probeOf(CASE, "stats")), "open");
  probeOpen(CASE, st, "stats");
  ledgerFilter(CASE, st, "stats", { col: "miss", op: "is", value: "14번" });
  ledgerFilter(CASE, st, "stats", { col: "pick", op: "is", value: "④" });
  const v = ledgerView(CASE, st, "stats");
  assert.equal(v.shown, 11);
  const by = {};
  for (const { row } of v.rows) by[row.area] = (by[row.area] || 0) + 1;
  assert.equal(by["서울 북부"], 4);
  assert.ok(Object.entries(by).every(([k, n]) => k === "서울 북부" || n === 1));
  ledgerMark(CASE, st, "stats", "r03");
  ledgerMark(CASE, st, "stats", "r05");
  assert.equal(ledgerSubmit(CASE, st, "stats").kind, "stray");
  ledgerMark(CASE, st, "stats", "r05");
  assert.equal(ledgerSubmit(CASE, st, "stats").kind, "partial");
  for (const id of ["r08", "r13", "r19"]) ledgerMark(CASE, st, "stats", id);
  assert.deepEqual(ledgerSubmit(CASE, st, "stats").fresh.evidence, ["A1"]);
});

test("퍼즐 D: 잘못 세면 맞는 자리가 없고, 바로 세어 밀면 한 칸만 어긋난다", () => {
  const st = begin();
  st.flags.footage_ok = true;
  const B = CASE.records.blinks.corridor;
  assert.equal(blinkSubmit(CASE, st, "corridor").kind, "partial");
  B.bursts.forEach((b, i) => blinkStamp(CASE, st, "corridor", i, i < 3 ? (b.n % 5) + 1 : b.n)); // 앞의 셋을 잘못 셌다
  assert.equal(blinkSubmit(CASE, st, "corridor").kind, "slide");
  blinkSlide(CASE, st, "corridor", 10);
  assert.equal(blinkSubmit(CASE, st, "corridor").kind, "count");
  B.bursts.forEach((b, i) => blinkStamp(CASE, st, "corridor", i, b.n));
  blinkSlide(CASE, st, "corridor", 6);
  assert.equal(blinkSubmit(CASE, st, "corridor").kind, "slide");
  blinkSlide(CASE, st, "corridor", 10);
  assert.equal(blinkView(CASE, st, "corridor").matches, 7);
  assert.equal(blinkSubmit(CASE, st, "corridor").kind, "odd");
  blinkOdd(CASE, st, "corridor", 2);
  assert.equal(blinkSubmit(CASE, st, "corridor").kind, "odd");
  blinkOdd(CASE, st, "corridor", 4);
  assert.deepEqual(blinkSubmit(CASE, st, "corridor").fresh.evidence, ["D1"]);
  assert.equal(blinkView(CASE, st, "corridor").done, true);
});

test("퍼즐 G: 펜을 찾고, 문제지가 있어야 줄을 맞춘다", () => {
  const st = begin();
  assert.equal(stillCover(CASE, st, "q14", "na").kind, "order");
  assert.equal(stillSpot(CASE, st, "q14", "eraser").ok, false);
  assert.equal(stillSpot(CASE, st, "q14", null).ok, false);
  assert.equal(stillSpot(CASE, st, "q14", "pen").ok, true);
  assert.equal(stillCover(CASE, st, "q14", "na").kind, "lack");
  apply(st, { evidence: ["P1"] });
  assert.equal(stillView(CASE, st, "q14").sheet, true);
  assert.equal(stillCover(CASE, st, "q14", "ga").kind, "miss");
  assert.deepEqual(stillCover(CASE, st, "q14", "na").fresh.evidence, ["G1"]);
  const S14 = CASE.records.stills.q14;
  assert.equal(S14.sheet.lines[S14.zones.find((z) => z.id === "pen").line].id, S14.cover.line);
});

test("대화: 내민 증거가 규칙에 맞으면, 모델이 놓쳐도 그 말은 규칙이 한다", () => {
  const pyeon = CASE.cast.find((n) => n.id === "pyeon");
  const ctx = (o) => ({ trust: 40, shown: [], text: "", evidence: {}, flags: {}, said: [], turn: 0, ...o });
  assert.equal(dueByShown(pyeon, ctx({ flags: { pyeon_helps: true }, shown: ["E1"] }))?.id, "p7", "렌즈 너머의 리모컨을 내밀면 야간 모드를 켜 준다");
  assert.equal(dueByShown(pyeon, ctx({ shown: ["E1"] })), null, "아직 돕기로 하지 않았으면 켜 주지 않는다");
  assert.equal(dueByShown(pyeon, ctx({ flags: { pyeon_helps: true }, shown: ["E1"], said: ["p7"] }))?.id ?? null, null, "이미 한 말은 다시 꺼내지 않는다");
  assert.equal(dueByShown(pyeon, ctx({ flags: { pyeon_helps: true }, text: "야간 모드 켜 주세요" })), null, "내민 것이 없으면 모델의 말에 맡긴다");
});

test("부정행위: LLM 없이 편집국에서 재현 장면까지 간다", () => {
  const st = begin();
  assert.equal(currentQuestion(CASE, st).id, "q_true");
  assert.deepEqual(placesOpen(CASE, st).map((p) => p.id), ["newsroom"]);
  assert.deepEqual(say(st, "yeom"), ["y1"]);
  assert.deepEqual(say(st, "yeom"), ["y2"]);

  // 노트북: 댓글 둘, 쪽지의 답장
  probeOpen(CASE, st, "web");
  assert.ok(webTerms(CASE, st).some((t) => t.text === "하나틀림"));
  assert.equal(webSearch(CASE, st, "하나틀림").results[0].id, "oreum_confess");
  assert.equal(webSearch(CASE, st, "루미온").results.length, 1); // 이름을 알면 찾을 수 있다. 다만 아직 그 이름을 모른다
  assert.ok(!webTerms(CASE, st).some((t) => t.text === "루미온"));
  webVisit(CASE, st, "oreum_confess");
  assert.equal(webClip(CASE, st, "oreum_confess", null, "c1").ok, false);
  assert.equal(webClip(CASE, st, "oreum_confess", null, "c2").partial, true);
  assert.deepEqual(webClip(CASE, st, "oreum_confess", null, "c3").fresh.evidence, ["W1"]);
  webVisit(CASE, st, "oreum_dm");
  assert.deepEqual(webClip(CASE, st, "oreum_dm", null, "p2").fresh.evidence, ["W2"]);
  settle(st);
  // 퍼즐 A
  probeOpen(CASE, st, "stats");
  for (const id of ["r03", "r08", "r13", "r19"]) ledgerMark(CASE, st, "stats", id);
  assert.ok(ledgerSubmit(CASE, st, "stats").ok);

  // 태윤의 방
  go(st, "taeyun");
  assert.deepEqual(say(st, "taeyun"), ["t1"]);
  assert.deepEqual(say(st, "taeyun"), ["t2"]);
  assert.deepEqual(say(st, "taeyun", { text: "어떻게 받았나요" }), ["t3"]);
  for (const id of ["ty_sheet", "ty_lens", "ty_checkup", "ty_watch"]) look(st, id);
  assert.ok(link(st, "T3", "T4", "contra").ok);
  assert.equal(deduce(st, "true", { own: "T1", group: "W1" }).ok, false);
  assert.equal(deduce(st, "true", { own: "T2", group: "A1" }).ok, true);
  assert.ok(st.flags.ded_true);

  // 새솔고 행정실: 메모를 내밀기 전에는 입을 열지 않는다
  go(st, "saesol");
  assert.equal(st.at, "oq_admin");
  assert.equal(spotStatus(S.oq_admin.spots.find((s) => s.id === "ad_stairs"), st), "locked");
  assert.deepEqual(say(st, "pyeon"), ["p1"]);
  assert.deepEqual(say(st, "pyeon", { text: "왜 흑백인가요" }), []);
  look(st, "ad_monitors");
  look(st, "ad_memo");
  look(st, "ad_notice");
  assert.deepEqual(say(st, "pyeon", { shown: ["M2"] }), ["p2"]);
  assert.deepEqual(say(st, "pyeon", { text: "화면이 왜 흑백이었나요" }), ["p3"]);
  assert.deepEqual(say(st, "pyeon", { text: "누가 설정을 바꿨나요" }), ["p4"]);
  assert.equal(spotStatus(S.oq_admin.spots.find((s) => s.id === "ad_nvr"), st), "locked");
  assert.ok(link(st, "N2", "M6", "contra").ok);

  // 3층: 감독관, 좌석표, 천장, 그 자리에 앉아 보기 (퍼즐 F)
  look(st, "ad_stairs");
  assert.equal(st.at, "oq_floor3");
  assert.deepEqual(say(st, "mo"), ["m1"]);
  assert.deepEqual(say(st, "mo", { text: "시험 중에 어땠나요" }), ["m2"]);
  assert.deepEqual(say(st, "mo", { text: "불빛을 봤나요" }), ["m3"]);
  for (const id of ["f3_oldcam", "f3_dome", "f3_chart"]) look(st, id);
  assert.equal(spotStatus(S.oq_floor3.spots.find((s) => s.id === "f3_up"), st), "hidden");
  look(st, "f3_seat");
  look(st, "f3_up");
  look(st, "f3_sup", "front");
  assert.ok(!("F2" in st.evidence));
  look(st, "f3_sup", "aisle");
  assert.ok("F2" in st.evidence);
  assert.deepEqual(say(st, "mo", { shown: ["C3"] }), ["m5"]);
  assert.ok(link(st, "C2", "C3", "same").ok);
  assert.ok(link(st, "M4", "S3", "same").ok);

  // 퍼즐 D: 복도 카메라
  look(st, "f3_stairs");
  assert.equal(st.at, "oq_admin");
  assert.deepEqual(say(st, "pyeon", { shown: ["C1"] }), ["p5"]);
  assert.ok(probeOpen(CASE, st, "blink").ok);
  CASE.records.blinks.corridor.bursts.forEach((b, i) => blinkStamp(CASE, st, "corridor", i, b.n));
  blinkSlide(CASE, st, "corridor", 10);
  blinkOdd(CASE, st, "corridor", 4);
  assert.ok(blinkSubmit(CASE, st, "corridor").ok);
  assert.ok(link(st, "D1", "T5", "same").ok);

  // 퍼즐 G: 정지 화면, 표나래의 문제지, 탁서진
  assert.equal(probeStatus(CASE, st, probeOf(CASE, "still")), "locked");
  assert.deepEqual(say(st, "pyeon", { shown: ["D1"] }), ["p6"]);
  assert.deepEqual(say(st, "narae"), ["n1"]);
  assert.ok(probeOpen(CASE, st, "still").ok);
  assert.ok(stillSpot(CASE, st, "q14", "pen").ok);
  assert.ok(stillCover(CASE, st, "q14", "na").ok);
  assert.deepEqual(say(st, "tak"), ["k1"]);
  assert.deepEqual(say(st, "tak", { shown: ["G1"] }), ["k3"]);

  // 퍼즐 E: 렌즈 통의 라벨 → 루미온 랩 → 리모컨 → 12시험실
  assert.ok(webTerms(CASE, st).some((t) => t.text === "루미온"));
  webVisit(CASE, st, webSearch(CASE, st, "루미온").results[0].id);
  assert.deepEqual(webClip(CASE, st, "lumion_home", null, "p1").fresh.evidence, ["W3"]);
  settle(st);
  go(st, "lab");
  assert.deepEqual(say(st, "labhead"), ["l1"]);
  assert.equal(st.items.includes("lens"), false);
  assert.deepEqual(say(st, "labhead", { text: "직접 대 볼 수 있을까요" }), ["l3"]);
  assert.ok(st.items.includes("lens"));
  look(st, "lb_remote");
  look(st, "lb_report");
  go(st, "saesol");
  assert.equal(spotStatus(S.oq_floor3.spots.find((s) => s.id === "f3_ring"), st), "hidden");
  assert.deepEqual(say(st, "pyeon", { shown: ["E1"] }), ["p7"]);
  look(st, "ad_stairs");
  look(st, "f3_ring");
  assert.ok("E2" in st.evidence);

  // 방법의 사슬
  assert.equal(currentQuestion(CASE, st).id, "q_chain");
  const wrong = deduce(st, "method", { hack: "M5", read: "C2", blink: "D1", lens: "E2", clock: "T5", line: "G1" });
  assert.equal(wrong.ok, false);
  assert.deepEqual(Object.entries(wrong.slots).filter(([, r]) => !r.ok).map(([k]) => k).sort(), ["clock", "line", "read"]);
  const right = deduce(st, "method", { hack: "M5", read: "I3", blink: "D1", lens: "E2", clock: "I4", line: "G2" });
  assert.equal(right.ok, true);
  assert.match(right.sentence, /유지보수 업체 계정.*표나래의 문제지.*깜빡이는.*렌즈를 낀.*시계.*\(나\) 줄/);
  assert.ok(st.flags.ded_method);
  // 이미 12시험실에 있다: 재현 장면이 바로 이어진다
  assert.ok(st.flags.replay_done);
  assert.equal(currentQuestion(CASE, st).id, "q_end");

  // 수첩이 탈 없이 그려진다
  assert.ok(peoplePage(CASE, st).length >= 7);
  assert.ok(factsPage(CASE, st).length >= 2);
  assert.ok(questionsPage(CASE, st).deds.every((d) => d.solved));
});
