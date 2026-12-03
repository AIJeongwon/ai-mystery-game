// 화면 연출만 대체하고 실제 이벤트·대화 저장 경로에서 재접속을 검사한다. LLM은 호출하지 않는다.
import test from "node:test";
import assert from "node:assert/strict";
import { ONEQ_SITES } from "../public/js/data/sites/one-question.js";
import { newSiteState, apply, saveSite, loadSite, ruleNpcReply } from "../public/js/site/state.js";
import { loadCaseProgress } from "../public/js/site/progress.js";
import { createTriggerRunner, triggerReady } from "../public/js/site/triggers.js";
import { recordReply } from "../public/js/site/talk.js";
import { setText, submitVerdict, reviewView } from "../public/js/site/verdict.js";

function storage(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage"), values = new Map();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    get length() { return values.size; },
    key: (i) => [...values.keys()][i] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  } });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  });
}

const floor = ONEQ_SITES.oq_floor3;
function runner(st, hooks = {}) {
  return createTriggerRunner(floor, st, {
    present: async () => {},
    refresh: () => saveSite(st),
    playCine: async (id) => { apply(st, floor.cines[id].effect); saveSite(st); },
    depart: async () => assert.fail("재현 장소에서는 다시 이동하지 않는다"),
    open: () => {},
    ...hooks,
  });
}
function submitted() {
  const st = newSiteState(floor);
  setText(floor, st, "카메라의 적외선 보조등으로 답을 전달했습니다.");
  submitVerdict(floor, st);
  return st;
}

for (const oldFlag of [false, true]) {
  test(`재현 중 재접속하면 완료 후 첨삭까지 이어진다 (${oldFlag ? "예전 실행 표시가 있는 저장" : "새 저장"})`, async (t) => {
    storage(t);
    const st = submitted();
    if (oldFlag) st.flags.trig_replay = true;
    await assert.rejects(runner(st, { playCine: async () => { throw new Error("장면 도중 접속 종료"); } })(), /접속 종료/);
    const resumed = loadCaseProgress("onequestion");
    assert.equal(resumed.def.id, floor.id);
    assert.ok(!resumed.state.flags.replay_done);
    if (!oldFlag) assert.ok(!resumed.state.flags.trig_replay);
    assert.equal(reviewView(floor, resumed.state).revealed, false);
    assert.equal(triggerReady(floor, resumed.state, floor.triggers.find((tr) => tr.id === "replay")), true, "재진입 연출도 재현이 이어질 것을 인식한다");
    const opened = [], scenes = [];
    const next = runner(resumed.state, {
      playCine: async (id) => { scenes.push(id); apply(resumed.state, floor.cines[id].effect); saveSite(resumed.state); },
      open: (id) => opened.push(id),
    });
    await next();
    const completed = loadCaseProgress("onequestion").state;
    assert.equal(completed.flags.replay_done, true);
    assert.equal(completed.flags.onequestion_done, true);
    assert.equal(completed.flags.trig_replay, true);
    assert.equal(reviewView(floor, completed).revealed, true);
    assert.deepEqual(opened, ["report"]);
    await next();
    assert.deepEqual(scenes, ["replay"], "완료된 재현은 자동으로 반복하지 않는다");
    assert.deepEqual(opened, ["report"]);
  });
}

test("재현 도중 중복 요청은 같은 실행을 기다리며 완료 표시를 미리 저장하지 않는다", async (t) => {
  storage(t);
  const st = submitted(), entered = Promise.withResolvers(), finish = Promise.withResolvers();
  let plays = 0;
  const next = runner(st, { playCine: async (id) => {
    plays++;
    entered.resolve();
    await finish.promise;
    apply(st, floor.cines[id].effect);
    saveSite(st);
  } });
  const first = next();
  await entered.promise;
  const again = next();
  assert.equal(first, again);
  assert.ok(!loadSite(floor).flags.trig_replay);
  finish.resolve();
  await first;
  assert.equal(plays, 1);
  assert.equal(loadSite(floor).flags.onequestion_done, true);
});

for (const auto of [true, false]) {
  test(`대사 출력 전 재접속해도 답변 기록과 효과를 보존한다 (${auto ? "증언 자동 기록" : "기존 밑줄 기록"})`, (t) => {
    storage(t);
    const def = { ...ONEQ_SITES.oq_admin, report: auto ? ONEQ_SITES.oq_admin.report : null };
    const st = newSiteState(def), npc = def.npcs.find((n) => n.id === "pyeon");
    apply(st, { evidence: ["M2"] });
    const me = (st.npc[npc.id] = { trust: npc.trust, said: [], turns: 0, log: [], chat: [] });
    const shown = ["M2"], q = "화면이 흑백으로 바뀐 것을 보고하지 않으셨나요?";
    const out = ruleNpcReply(npc, { trust: me.trust, said: me.said, turn: me.turns, evidence: st.evidence, flags: st.flags, text: q, shown });
    assert.deepEqual(out.revealed, ["p2"]);
    const entry = { q, shown, a: "…", revealed: [], under: [] };
    recordReply({ def, st, npc, entry, out, onGain: (effect) => { apply(st, effect); saveSite(st); } });
    // 아직 화면에는 대사를 출력하지 않은 시점에 저장을 다시 읽는다.
    const resumed = loadSite(def), heard = resumed.npc[npc.id];
    assert.deepEqual(heard.said, ["p2"]);
    assert.equal(resumed.flags.pyeon_helps, true);
    assert.equal("M3" in resumed.evidence, auto);
    assert.equal(heard.log[0].a, out.speech);
    assert.deepEqual(heard.log[0].revealed, ["p2"]);
    assert.equal(heard.chat.length, 2);
    assert.equal(heard.turns, 1);
  });
}
