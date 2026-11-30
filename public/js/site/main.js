// 현장 페이지의 시작점: /site.html?site=mokwon_room12  (걸어 다니는 3D 현장)   /site.html?site=mokwon_desk  (책상: 기록을 읽는 화면)
//   /site.html?case=prologue  여러 장소를 오가는 사건. 저장이 있으면 마지막에 있던 장소에서 잇는다.
//   &carry=prologue  앞 사건의 저장을 이 현장의 처음 상태에 얹는다 (프롤로그 → 제1장)
//   &blockout  블록아웃 glb로 연다      &stats  프레임·삼각형·내려받은 크기를 띄운다      &fresh  저장을 지우고 처음부터
//   &dev  개발자 치트를 켠다 (이 브라우저에 기억된다. ` 키로 판을 연다)   &stage=<id>  치트 단계에서 바로 연다 (dev가 켜져 있을 때)
import { SITES, CASES } from "../data/sites/index.js";
import { checkHealth } from "../llm/api.js";
import { saveSite, saveKeyOf } from "./state.js";
import { prepareSite } from "./progress.js";
import { cheatOn, setCheat, siteUrl } from "./cheat-panel.js";
import { buildStage } from "./cheat.js";

const q = new URLSearchParams(location.search);
if (q.get("dev") === "0") setCheat(false); // 시연할 때: &dev=0으로 개발자 표시를 끈다
else if (q.has("dev") || q.has("cheat")) setCheat(true);
// 치트 단계로 바로 연다: 그 단계의 상태를 저장하고 그 장소로 간다
if (q.has("stage") && cheatOn()) {
  const base = CASES[q.get("case")]?.def || SITES[q.get("site")];
  const built = base && buildStage(base, q.get("stage"));
  if (built) {
    saveSite(built);
    location.replace(siteUrl(built.at));
    await new Promise(() => {}); // 새 주소가 열릴 때까지 아무것도 하지 않는다
  }
}
const root = document.getElementById("site");
const loading = root.querySelector(".s-loading");

checkHealth(); // AI 연기를 쓸 수 있는지. 못 쓰면 규칙 모드로 간다.
try {
  // 어느 현장을 열지, 처음부터 다시 하는지, 앞 사건의 기록을 이어받는지는 progress.js가 정한다.
  const { def, fresh } = prepareSite(q);
  // 새로 고침이 인계나 초기화를 되풀이하지 않도록 처리한 표시를 주소에서 지운다.
  history.replaceState(null, "", `${location.pathname}?${q}`);
  document.title = `${def.title} — ${def.caseTitle || "기정사실"}`;
  // 책상은 3D를 쓰지 않는다. 쓰는 쪽만 내려받는다.
  if (def.kind === "desk") window.__site = await (await import("./desk.js")).createDesk(root, def, { fresh });
  else window.__site = await (await import("./engine.js")).createSite(root, def, { stats: q.has("stats"), blockout: q.has("blockout"), fresh });
  loading?.remove();
  if (cheatOn() && window.__site?.refresh) {
    const sites = Object.values(SITES).filter((s) => s.kind !== "desk" && saveKeyOf(s) === saveKeyOf(def)).map((s) => ({ id: s.id, title: s.title }));
    window.__cheat = (await import("./cheat-panel.js")).installCheat({ api: window.__site, sites });
  }
} catch (e) {
  console.error(e);
  if (loading) loading.textContent = `현장을 열지 못했습니다: ${e?.message || e}`;
}
