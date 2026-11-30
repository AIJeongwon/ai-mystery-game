// 개발자용 치트 (site/cheat.js): 「부정행위」의 단계가 실제로 놀아서 닿는 상태와 맞물리는지
import test from "node:test";
import assert from "node:assert/strict";
import { ONEQ, ONEQ_SITES as S } from "../public/js/data/sites/one-question.js";
import { spotStatus, placesOpen, lockOpen, memoLines, irLit, hourOf } from "../public/js/site/state.js";
import { probeStatus, probeOf, stillView } from "../public/js/site/records.js";
import { canSubmit, ruleVerdict, endingOf, reportView } from "../public/js/site/verdict.js";
import { stagesOf, tokenKind, buildStage, stageNow, nextStage, applyStage, giveCard, sourceIndex, knownFlags, linkOwned, solveDeduction } from "../public/js/site/cheat.js";

const def = S[ONEQ.first];
const stages = stagesOf(def);
const spot = (site, id) => S[site].spots.find((s) => s.id === id);

test("치트 단계: 토큰이 모두 무엇인지 알 수 있고, 장소는 사건의 장소다", () => {
  assert.ok(stages.length >= 10);
  assert.equal(new Set(stages.map((s) => s.id)).size, stages.length);
  for (const s of stages) {
    assert.ok(ONEQ.sites.includes(s.at), `${s.id}: ${s.at}`);
    for (const t of s.do) assert.ok(tokenKind(def, t), `${s.id}: ${t}`);
  }
});

test("치트 단계: 단계마다 만든 상태는 그 단계로 읽히고, 다음 단계는 그다음이다", () => {
  for (const [i, s] of stages.entries()) {
    const st = buildStage(def, s.id);
    assert.equal(stageNow(def, st)?.id, s.id, s.id);
    assert.equal(nextStage(def, st)?.id ?? null, stages[i + 1]?.id ?? null);
    assert.equal(st.at, s.at);
    assert.ok(st.minute >= s.minute);
  }
});

test("치트 단계: 건너뛴 상태에서 그 단계의 일이 열려 있다", () => {
  const at = (id) => buildStage(def, id);
  assert.deepEqual(placesOpen(def, at("start")).map((p) => p.id), ["newsroom", "taeyun", "saesol", "lab"]);
  const taeyun = at("taeyun");
  assert.ok(placesOpen(def, taeyun).some((p) => p.id === "taeyun"));
  assert.ok("A1" in taeyun.evidence && "K1" in taeyun.evidence);
  assert.equal(probeStatus(def, taeyun, probeOf(def, "stats")), "done", "출력본은 집어 든 것으로 적힌다");
  assert.ok(placesOpen(def, at("school")).some((p) => p.id === "saesol"));
  const floor3 = at("floor3");
  assert.ok(floor3.flags.pyeon_helps);
  assert.equal(spotStatus(spot("oq_admin", "ad_stairs"), floor3), "open");
  assert.equal(probeStatus(def, at("blink"), probeOf(def, "blink")), "open");
  const still = at("still");
  assert.ok("D1" in still.evidence && "P1" in still.evidence);
  assert.equal(probeStatus(def, still, probeOf(def, "still")), "open");
  assert.equal(stillView(def, still, "q14").sheet, true);
  assert.ok(placesOpen(def, at("lab")).some((p) => p.id === "lab"));
  const night = at("night");
  assert.ok(night.items.includes("lens") && night.flags.night_on);
  assert.deepEqual(irLit(S.oq_floor3, night).sort(), ["glass", "ring"]);
  // 추리 노트 직전: 본보기 답에 붙일 카드와 메모가 다 있다. 펜은 (나) 줄에 놓여 있다.
  const report = at("report");
  for (const c of def.report.sample.cards) assert.ok(c in report.evidence, c);
  for (const card of Object.keys(def.report.sample.memo)) assert.ok(memoLines(report, card).length, card);
  assert.ok(report.flags.cover_na);
  assert.equal(stillView(def, report, "q14").cover, "na");
  assert.equal(reportView(def, report).written, false);
  // 내기 직전: 본보기 답이 적혀 있고, 낼 수 있고, 규칙 평가로는 밝혀낸 결말이다
  const written = at("written");
  assert.deepEqual(canSubmit(def, written), { ok: true, bare: false });
  assert.equal(reportView(def, written).text, def.report.sample.text);
  assert.equal(endingOf(def, ruleVerdict(def, written)), "solved");
  assert.ok(!written.verdict && !written.flags.verdict_in, "내는 것은 플레이어가 한다");
  // 저녁의 12시험실
  const dark = at("dark");
  assert.ok(hourOf(dark.minute) >= 18 && !dark.flags.lights_off);
  assert.equal(spotStatus(spot("oq_floor3", "f3_light_off"), dark), "open");
});

test("치트: 카드를 주면 그 카드가 나오는 곳의 효과도 따라온다", () => {
  const st = buildStage(def, "start");
  const src = sourceIndex(def);
  assert.equal(src.W2.kind, "clip");
  assert.equal(src.M3.kind, "fact");
  assert.equal(src.F2.kind, "pick");
  assert.equal(src.D1.kind, "probe");
  assert.equal(src.E2.kind, "spot");
  giveCard(def, st, "M3");
  assert.ok(st.flags.pyeon_helps && st.npc.pyeon.said.includes("p2") && st.npc.pyeon.turns > 0);
  giveCard(def, st, "D1"); // 영상은 펴기만 하면 카드가 된다
  assert.ok("D1" in st.evidence);
  st.flags.footage_ok = true;
  assert.equal(probeStatus(def, st, probeOf(def, "blink")), "done");
  giveCard(def, st, "F2");
  assert.ok(memoLines(st, "F2").length >= 1);
});

test("치트: 없는 추리와 쪽지는 건드리지 않고, 진행 표시 목록이 나온다", () => {
  const st = buildStage(def, "report");
  assert.equal(solveDeduction(def, st, "true"), false);
  assert.equal(linkOwned(def, st), 0);
  const flags = knownFlags(def);
  for (const f of ["know_taeyun", "pyeon_helps", "night_on", "seated", "lights_off", "replay_done", "verdict_in"]) assert.ok(flags.includes(f), f);
  for (const tr of def.triggers) assert.ok(lockOpen(tr.when, st) === Boolean(st.flags[`trig_${tr.id}`]) || tr.site, tr.id);
});

test("치트: 다음 단계는 지금 진행을 지우지 않고 남은 것만 더한다", () => {
  const st = buildStage(def, "taeyun");
  st.flags.custom = true;
  applyStage(def, st, stages.find((s) => s.id === "school"));
  assert.ok(st.flags.custom);
  assert.equal(stageNow(def, st).id, "school");
  assert.equal(st.npc.yeom.said.filter((x) => x === "y1").length, 1);
  // 이미 낸 뒤에는 본보기 답을 다시 적지 않는다
  const sent = buildStage(def, "written");
  sent.verdict = { answers: [], accused: [], ending: "blank" };
  applyStage(def, sent, stages.find((s) => s.id === "dark"));
  assert.equal(stageNow(def, sent).id, "dark");
});
