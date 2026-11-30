// 개발자용 치트 판 — ` 키(숫자 1 왼쪽)로 연다. 켜는 법: 주소에 &dev 를 한 번 붙이면 이 브라우저에 기억된다 (판의 "치트 끄기"로 끈다).
// 규칙은 site/cheat.js에 있다. 여기서는 단추를 그리고, 바뀐 상태를 현장에 알린다.
// 같은 장소 안에서 끝나는 일은 그 자리에서 바뀌고, 장소가 바뀌는 일은 저장한 뒤 그 장소를 새로 연다.
import { saveSite, fmtClock, currentQuestion, questionProgress } from "./state.js";
import { stagesOf, stageNow, nextStage, buildStage, applyStage, giveCard, sourceIndex, allNpcs, sayAll, knownFlags, linkOwned, solveDeduction, openAllHints } from "./cheat.js";
import { dedOpen } from "./reason.js";

const FLAG_KEY = "gijeongsasil.dev";
export const cheatOn = () => {
  try {
    return localStorage.getItem(FLAG_KEY) === "1";
  } catch {
    return false;
  }
};
export function setCheat(on) {
  try {
    if (on) localStorage.setItem(FLAG_KEY, "1");
    else localStorage.removeItem(FLAG_KEY);
  } catch { /* 저장소가 막혀 있으면 이번 창에서만 켠다 */ }
}

// 장소를 새로 연다 (주소의 다른 표시는 그대로 둔다)
export function siteUrl(siteId) {
  const q = new URLSearchParams(location.search);
  for (const k of ["case", "fresh", "carry", "stage"]) q.delete(k);
  q.set("site", siteId);
  return `${location.pathname}?${q}`;
}

const CSS = `
.cheat-btn{position:fixed;left:8px;bottom:8px;z-index:9998;font:600 11px/1 ui-monospace,Consolas,monospace;padding:5px 7px;border-radius:4px;border:1px solid #e3b341;background:rgba(20,16,8,.72);color:#e3b341;cursor:pointer;opacity:.55}
.cheat-btn:hover{opacity:1}
.cheat{position:fixed;top:8px;right:8px;bottom:8px;width:360px;z-index:9999;overflow:auto;padding:10px 12px;border-radius:8px;background:rgba(14,15,18,.94);color:#e8e6e1;font:12px/1.45 "Pretendard","Malgun Gothic",system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5);border:1px solid #3a3a40}
.cheat.off{display:none}
.cheat h3{margin:0 0 6px;font-size:13px;color:#e3b341;display:flex;justify-content:space-between;align-items:center}
.cheat h4{margin:12px 0 4px;font-size:11px;letter-spacing:.04em;color:#9aa0aa;border-top:1px solid #2c2d33;padding-top:8px}
.cheat .info{font-size:11.5px;color:#c9c6bf}
.cheat .info b{color:#fff;font-weight:600}
.cheat .row{display:flex;flex-wrap:wrap;gap:4px}
.cheat button{font:inherit;font-size:11.5px;padding:3px 7px;border-radius:4px;border:1px solid #474954;background:#24262c;color:#e8e6e1;cursor:pointer}
.cheat button:hover{background:#33363e;border-color:#6a6d78}
.cheat button.on{border-color:#e3b341;color:#e3b341}
.cheat button.here{background:#3a3218;border-color:#e3b341}
.cheat button.warn{border-color:#a5483f;color:#f0a49c}
.cheat .stage{display:grid;grid-template-columns:1fr auto;gap:4px;align-items:center;margin:2px 0}
.cheat .stage span{font-size:11.5px}
.cheat .stage.done span{color:#7d8290}
.cheat .stage.now span{color:#e3b341;font-weight:600}
.cheat select{width:100%;font:inherit;font-size:11.5px;background:#24262c;color:#e8e6e1;border:1px solid #474954;border-radius:4px;padding:3px}
.cheat details summary{cursor:pointer;color:#9aa0aa;font-size:11.5px;margin:4px 0}
.cheat .flags{display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;font-size:11px}
.cheat .flags label{display:flex;gap:4px;align-items:center;cursor:pointer;word-break:break-all}
.cheat .muted{color:#7d8290;font-size:11px}
`;

function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else if (v === true) e.setAttribute(k, "");
    else if (v != null && v !== false) e.setAttribute(k, v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) e.append(k.nodeType ? k : String(k));
  return e;
}

// api: 현장(engine.js)의 손잡이. sites: 같은 사건의 장소들 [{ id, title }]
export function installCheat({ api, sites = [] }) {
  const { def } = api;
  const st = () => api.st;
  const saveKey = def.save || def.id;
  const slotKey = `gijeongsasil.cheat.slot.${saveKey}`;
  const style = h("style", {}, CSS);
  const btn = h("button", { class: "cheat-btn", title: "개발자 치트 (` 키)", onclick: () => toggle() }, "DEV `");
  const panel = h("div", { class: "cheat off" });
  document.head.append(style);
  document.body.append(btn, panel);
  let open = false;

  const toast = (text) => api.hud?.toast?.(text, "note", 2600);
  // 그 자리에서 바꾼다: 상태를 고치고 현장이 다시 읽게 한다
  function here(fn) {
    if (api.busy()) return toast("다른 화면(대화, 증거판 등)을 닫고 다시 누른다.");
    const msg = fn(st());
    api.refresh();
    api.triggers?.();
    if (msg) toast(msg);
    render();
  }
  // 저장하고 그 장소를 새로 연다
  function reopen(state, siteId = state.at) {
    state.at = siteId;
    saveSite(state);
    location.href = siteUrl(siteId);
  }

  function render() {
    const s = st(), q = currentQuestion(def, s), [have, need] = questionProgress(q, s);
    const stages = stagesOf(def), now = stageNow(def, s), next = nextStage(def, s);
    const src = sourceIndex(def);
    const cards = Object.entries(def.evidence || {});
    const owned = cards.filter(([id]) => id in s.evidence).length;
    const flags = knownFlags(def);
    const npcs = allNpcs(def);

    const cardSel = h("select", {}, cards.filter(([id]) => !(id in s.evidence)).map(([id, c]) => h("option", { value: id }, `${id} · ${c.title} (${src[id]?.kind || "직접"})`)));
    const flagBox = h("div", { class: "flags" }, flags.map((f) => h("label", {}, h("input", { type: "checkbox", checked: Boolean(s.flags[f]), onchange: (e) => here((x) => {
      if (e.target.checked) x.flags[f] = true;
      else delete x.flags[f];
    }) }), f)));

    panel.replaceChildren(...[
      h("h3", {}, "개발자 치트", h("button", { onclick: () => toggle(false) }, "닫기 `")),
      h("div", { class: "info" },
        h("div", {}, h("b", {}, def.caseTitle || def.title), " · ", def.title),
        h("div", {}, fmtClock(s.minute), " · 카드 ", h("b", {}, `${owned}/${cards.length}`)),
        h("div", {}, "지금 할 일: ", h("b", {}, q ? q.text : "없음"), q && need ? ` (${have}/${need})` : ""),
        h("div", {}, "단계: ", h("b", {}, now ? now.label : "—"))),

      stages.length ? [
        h("h4", {}, "단계로 건너뛰기"),
        h("div", { class: "row" },
          h("button", { class: "on", disabled: !next, onclick: () => {
            if (api.busy()) return toast("다른 화면을 닫고 다시 누른다.");
            applyStage(def, st(), next);
            if (next.at && next.at !== def.id) return reopen(st(), next.at);
            here(() => `다음 단계: ${next.label}`);
          } }, next ? `▶ 다음 단계까지 진행 (${next.label})` : "마지막 단계다")),
        h("div", { class: "muted" }, "아래 단추는 처음 상태에서 그 단계까지 놀아 온 상태를 새로 만든다 (지금 진행은 지워진다)."),
        stages.map((sg, i) => h("div", { class: `stage${now && stages.indexOf(now) > i ? " done" : ""}${now === sg ? " now" : ""}` },
          h("span", {}, `${i + 1}. ${sg.label}`),
          h("button", { onclick: () => {
            const built = buildStage(def, sg.id);
            reopen(built, sg.at || def.id);
          } }, "여기서 시작"))),
      ] : null,

      sites.length > 1 ? [
        h("h4", {}, "장소로 순간 이동 (잠금 무시)"),
        h("div", { class: "row" }, sites.map((x) => h("button", { class: x.id === def.id ? "here" : "", onclick: () => reopen(st(), x.id) }, x.title))),
      ] : null,

      h("h4", {}, "진행"),
      h("div", { class: "row" },
        h("button", { onclick: () => here((x) => (openAllHints(def, x) ? "실마리를 모두 열었다. 수첩(Tab)에서 본다." : "열 실마리가 없다.")) }, "실마리 모두 열기"),
        h("button", { onclick: () => here((x) => `추론 쪽지 ${linkOwned(def, x)}장을 이었다.`) }, "추론 쪽지 모두 잇기"),
        h("button", { onclick: () => here((x) => {
          const open = dedOpen(def, x).filter((d) => !x.board?.ded?.[d.id]?.solved);
          for (const d of open) solveDeduction(def, x, d.id);
          return open.length ? `추리 ${open.map((d) => d.no).join(" ")}을 맞혔다.` : "열린 추리가 없다.";
        }) }, "열린 추리 정답 채우기"),
        def.cines ? Object.keys(def.cines).map((id) => h("button", { onclick: () => {
          if (api.busy()) return toast("다른 화면을 닫고 다시 누른다.");
          toggle(false);
          api.cine(id);
        } }, `장면 재생: ${id}`)) : null),
      h("div", { class: "row", style: "margin-top:4px" },
        [10, 60, 180].map((m) => h("button", { onclick: () => here((x) => ((x.minute += m), `${m}분 지났다.`)) }, `+${m}분`)),
        Object.entries(def.items || {}).map(([id, it]) => h("button", { class: s.items.includes(id) ? "on" : "", onclick: () => here((x) => {
          if (x.items.includes(id)) x.items = x.items.filter((y) => y !== id);
          else x.items.push(id);
          return `${it.title}: ${x.items.includes(id) ? "받았다" : "돌려줬다"}`;
        }) }, `${it.title}${it.key ? ` (${it.key})` : ""}`))),

      h("h4", {}, `카드 (${owned}/${cards.length})`),
      cardSel,
      h("div", { class: "row", style: "margin-top:4px" },
        h("button", { onclick: () => cardSel.value && here((x) => (giveCard(def, x, cardSel.value), `카드 ${cardSel.value}을(를) 받았다 (나오는 곳의 효과까지).`)) }, "이 카드 받기"),
        h("button", { onclick: () => here((x) => {
          const q2 = currentQuestion(def, x);
          const miss = (q2?.cards || []).filter((id) => !(id in x.evidence));
          for (const id of miss) giveCard(def, x, id);
          return miss.length ? `지금 할 일의 카드 ${miss.length}장을 받았다.` : "지금 할 일에 모자란 카드가 없다.";
        }) }, "지금 할 일의 카드 받기"),
        h("button", { class: "warn", onclick: () => here((x) => {
          let n = 0;
          for (const [id] of cards) n += giveCard(def, x, id) ? 1 : 0;
          return `카드 ${n}장을 받았다.`;
        }) }, "모든 카드 받기")),

      h("h4", {}, "인물"),
      h("div", { class: "row" }, npcs.map((n) => {
        const said = s.npc[n.id]?.said.length || 0;
        return h("button", { class: said >= n.facts.length ? "on" : "", title: "할 말을 모두 한 것으로 한다", onclick: () => here((x) => `${n.name}: 말 ${sayAll(def, x, n)}개를 들었다.`) }, `${n.name} ${said}/${n.facts.length}`);
      })),

      h("details", {}, h("summary", {}, `진행 표시 (${flags.filter((f) => s.flags[f]).length}/${flags.length})`), flagBox),

      h("h4", {}, "저장"),
      h("div", { class: "row" },
        h("button", { onclick: () => {
          localStorage.setItem(slotKey, JSON.stringify(st()));
          toast("체크포인트에 저장했다.");
          render();
        } }, "체크포인트 저장"),
        h("button", { disabled: !localStorage.getItem(slotKey), onclick: () => {
          const saved = JSON.parse(localStorage.getItem(slotKey) || "null");
          if (saved) reopen(saved, saved.at);
        } }, "체크포인트 불러오기"),
        h("button", { class: "warn", onclick: () => api.reset() }, "처음부터"),
        h("button", { class: "warn", onclick: () => {
          setCheat(false);
          toggle(false);
          btn.remove();
          toast("치트를 껐다. 주소에 &dev 를 붙이면 다시 켜진다.");
        } }, "치트 끄기")),
      h("div", { class: "muted", style: "margin-top:8px" }, "` 열기/닫기 · 판이 열려 있는 동안 게임 키는 막힌다 · 주소에 &stage=<단계 id>를 붙이면 그 단계에서 바로 연다 (",
        stages.map((x) => x.id).join(", "), ")"),
    ].flat(Infinity).filter(Boolean));
  }

  function toggle(want = !open) {
    open = want;
    panel.classList.toggle("off", !open);
    if (open) {
      document.exitPointerLock?.();
      render();
    }
  }
  // 판이 열려 있으면 게임 키를 막는다. 현장의 키 처리보다 먼저 받는다.
  const onKey = (e) => {
    if (e.code === "Backquote") {
      if (e.type === "keydown" && !e.repeat) toggle();
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (!open) return;
    if (e.code === "Escape" && e.type === "keydown") toggle(false);
    e.stopImmediatePropagation();
  };
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("keyup", onKey, true);
  return { toggle, render, el: panel };
}
