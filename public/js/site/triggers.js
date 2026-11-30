// 사건 이벤트의 실행 순서와 완료 저장. 화면 연출은 엔진이 제공한다.
import { apply, lockOpen } from "./state.js";

export function triggerReady(def, st, tr) {
  // 완료 조건이 있는 장면은 예전 저장의 실행 표시보다 실제 완료 여부를 따른다.
  const done = tr.doneWhen ? lockOpen(tr.doneWhen, st) : st.flags[`trig_${tr.id}`];
  return !done && lockOpen(tr.when, st) && (!tr.site || tr.site === def.id);
}

export function createTriggerRunner(def, st, { present, refresh, playCine, depart, open }) {
  let running = null;
  async function run() {
    let leave = null, overlay = null;
    for (const tr of def.triggers || []) {
      const key = `trig_${tr.id}`;
      if (!triggerReady(def, st, tr)) continue;
      if (!tr.cine) st.flags[key] = true;
      await present(tr);
      apply(st, tr.effect);
      refresh();
      if (tr.cine) {
        await playCine(tr.cine);
        // 장면 도중 재접속하면 처음부터 다시 볼 수 있도록, 끝난 뒤에만 완료를 저장한다.
        st.flags[key] = true;
        refresh();
      }
      if (tr.goto && tr.goto.unless !== def.id) leave = tr.goto;
      if (tr.open) overlay = tr.open;
    }
    if (leave) return void (await depart(leave.site, leave));
    if (overlay) open(overlay);
  }
  // 같은 장면이 진행 중일 때 들어온 요청은 진행 중인 실행을 함께 기다린다.
  return () => (running ||= run().finally(() => { running = null; }));
}
