// 추리 노트 — 증거판을 대신하는 화면. 왼쪽에는 모은 카드가 가지런히 놓이고, 오른쪽에는 의문마다 내 말로 답을 쓴다.
// 게임은 여기서 아무것도 채점하지 않는다. 카드를 어디에 붙이든 받아 준다. 평가는 염 부장에게 낸 뒤에 한 번만 받는다.
// 낸 뒤: 결말(염 부장의 말) → 12시험실에서 그날의 장면(진상) → 돌아와 첨삭(의문마다 내 답, 평가, 진상).
// 규칙은 site/verdict.js, 평가 요청은 llm/tasks/site-verdict.js. 이 파일은 종이 위에 옮길 뿐이다.
import { el } from "./hud.js";
import { fmtClock, viewCard } from "./state.js";
import { reportView, setAnswer, toggleCard, canSubmit, submitVerdict, acceptVerdict, reviewView, MAX_CARDS, MAX_TEXT } from "./verdict.js";
import { ask, llm } from "../llm/api.js";
import { siteVerdictRequest } from "../llm/tasks/site-verdict.js";
import { sfx } from "./sfx.js";

// 카드를 종류대로 묶는다 (난잡하지 않게: 줄 맞춘 목록, 얻은 순서)
const GROUPS = [
  { id: "seen", title: "본 것", kinds: ["물건"] },
  { id: "said", title: "들은 말", kinds: ["진술"] },
  { id: "rec", title: "기록과 문서", kinds: ["기록", "문서"] },
  { id: "text", title: "글", kinds: ["글"] },
];
const STARS = ["○○", "●○", "●●"];

export function openReport({ root, def, st, photos = {}, save = () => {} }) {
  const R = def.report;
  let done = null, active = R.asks[0].id, busy = false, confirm = false, openCard = null;

  const left = el("div.r-cards"), right = el("div.r-sheet"), bar = el("div.r-bar");
  const layer = el("div.r-layer", el("div.r-desk", left, right), bar);
  root.append(layer);

  const owned = () => Object.keys(st.evidence).filter((id) => def.evidence[id]).sort((a, b) => st.evidence[a] - st.evidence[b] || a.localeCompare(b));

  // ── 왼쪽: 모은 카드 ──
  function drawCards(readonly) {
    const V = reportView(def, st), on = new Set(V.asks.find((a) => a.id === active)?.cards.map((c) => c.id) || []);
    const used = new Map(); // 카드 → 붙인 의문의 번호들
    V.asks.forEach((a, i) => a.cards.forEach((c) => used.set(c.id, [...(used.get(c.id) || []), i + 1])));
    const ids = owned();
    const out = [el("div.r-cards-head", el("h3", "모은 것"), el("span", `${ids.length}장`))];
    for (const g of GROUPS) {
      const list = ids.filter((id) => g.kinds.includes(def.evidence[id].kind));
      if (!list.length) continue;
      out.push(el("h4", g.title, el("small", String(list.length))));
      out.push(el("ul.r-list", list.map((id) => {
        const c = viewCard(def, st, id), open = openCard === id;
        return el(`li.r-card${on.has(id) ? ".on" : ""}${open ? ".open" : ""}`, { "data-id": id },
          el("button.r-card-main", { onclick: () => ((openCard = open ? null : id), draw()) },
            photos[id] ? el("img", { src: photos[id], alt: "", draggable: "false" }) : el("i.r-kind", c.kind),
            el("b", c.title),
            used.has(id) ? el("span.r-used", used.get(id).map((n) => `${n}`).join("·")) : null),
          open ? el("div.r-card-body",
            c.who ? el("em", c.who) : null,
            el("p", c.text),
            c.memo.length ? el("div.r-memo", el("em", "내 메모"), c.memo.map((m) => el("p", m))) : null,
            c.source ? el("small", c.source) : null) : null,
          readonly ? null : el("button.r-pin", { title: on.has(id) ? "뗀다" : "지금 쓰는 의문에 붙인다", onclick: () => attach(id) }, on.has(id) ? "뗀다" : "붙인다"));
      })));
    }
    left.replaceChildren(...out);
  }
  function attach(id) {
    const res = toggleCard(def, st, active, id);
    if (res.full) return flash(`의문 하나에는 ${MAX_CARDS}장까지 붙일 수 있다.`);
    if (!res.ok) return;
    sfx.pin?.();
    save();
    draw();
  }

  // ── 오른쪽: 의문과 내 답 ──
  function drawSheet() {
    const V = reportView(def, st);
    right.replaceChildren(
      el("div.r-head", el("h2", R.title), el("span", `${fmtClock(st.minute)} · ${def.caseTitle}`)),
      el("p.r-intro", R.intro),
      ...V.asks.map((a, i) => el(`section.r-ask${a.id === active ? ".on" : ""}`, { "data-id": a.id, onpointerdown: () => a.id !== active && ((active = a.id), drawCards(false), mark()) },
        el("h3", el("i", String(i + 1)), a.ask),
        a.sub ? el("p.r-sub", a.sub) : null,
        (() => {
          const ta = el("textarea.r-text", { rows: "3", maxlength: String(MAX_TEXT), spellcheck: "false", autocomplete: "off", placeholder: "내 말로 적는다" });
          ta.value = a.text;
          ta.addEventListener("input", () => {
            setAnswer(def, st, a.id, ta.value);
            save();
            drawBar();
          });
          ta.addEventListener("focus", () => {
            if (active === a.id) return;
            active = a.id;
            drawCards(false);
            mark();
          });
          return ta;
        })(),
        el("div.r-proof", el("em", "근거"),
          a.cards.length ? a.cards.map((c) => el("button.r-chip", { title: "뗀다", onclick: () => ((active = a.id), attach(c.id)) }, c.title, el("i", "×"))) : el("span.r-none", "붙인 것이 없다")))));
  }
  const mark = () => right.querySelectorAll(".r-ask").forEach((s) => s.classList.toggle("on", s.dataset.id === active));

  // ── 아래: 낸다 ──
  function drawBar() {
    const V = reportView(def, st), can = canSubmit(def, st);
    const hint = !V.here ? `${R.to}은 편집국에 있다. 여기서는 낼 수 없다.` : !V.written ? "아직 적은 것이 없다." : V.total - V.written ? `적지 않은 의문이 ${V.total - V.written}개 있다. 비워 둔 채로도 낼 수 있다.` : "여섯 가지를 다 적었다.";
    if (busy) return bar.replaceChildren(el("span.r-wait", `${R.to}이 읽고 있다…`));
    if (confirm) {
      return bar.replaceChildren(el("span.r-warn", "한 번만 낼 수 있다. 내고 나면 고칠 수 없다."),
        el("button.r-btn", { onclick: () => ((confirm = false), drawBar()) }, "더 본다"),
        el("button.r-btn.go", { onclick: () => submit() }, "낸다"));
    }
    bar.replaceChildren(el("span.r-count", `${V.written} / ${V.total}`), el("span.r-hint", hint),
      el("button.r-btn", { onclick: () => close() }, "덮는다 (Esc)"),
      el(`button.r-btn.go${can.ok ? "" : ".off"}`, { disabled: can.ok ? null : "true", onclick: () => ((confirm = true), drawBar()) }, `${R.to}에게 낸다`));
  }
  function flash(text) {
    const t = el("div.r-flash", text);
    layer.append(t);
    setTimeout(() => t.remove(), 2600);
  }

  // 낸다: LLM이 숨은 진상과 견주어 평가한다. 연결이 없거나 답이 형식에 맞지 않으면 규칙 평가.
  async function submit() {
    if (busy || !canSubmit(def, st).ok) return;
    busy = true;
    confirm = false;
    layer.classList.add("sending");
    drawBar();
    let graded = null;
    if (llm.online) {
      const r = await ask(siteVerdictRequest(def, reportView(def, st)));
      if (r.ok) graded = acceptVerdict(def, st, r.data);
    } else await new Promise((r) => setTimeout(r, 900));
    submitVerdict(def, st, graded, "llm");
    save();
    busy = false;
    layer.classList.remove("sending");
    draw();
  }

  // ── 낸 뒤: 결말, 그리고 진상을 본 뒤의 첨삭 ──
  function drawEnding() {
    const V = reviewView(def, st);
    left.replaceChildren();
    right.replaceChildren(el("div.r-ending",
      el("em", def.caseTitle),
      el("h2", V.title),
      el("div.r-quote", el("b", R.to), V.line.map((l) => el("p", l))),
      el("p.r-endsub", V.sub),
      V.accused.length ? el("p.r-accused", `가담하지 않은 사람을 지목했다: ${V.accused.join(", ")}`) : null,
      el("p.r-endnote", "무엇이 맞았고 무엇이 모자랐는지는, 그날 있었던 일을 본 뒤에 적힌다.")));
    layer.classList.add("ended");
    bar.replaceChildren(el("span.r-hint", V.by === "llm" ? "" : "AI에 연결되지 않아 규칙으로 평가했다."), el("button.r-btn.go", { onclick: () => close("reveal") }, "그날 있었던 일을 본다"));
  }
  function drawReview() {
    const V = reviewView(def, st);
    layer.classList.add("ended", "review");
    left.replaceChildren(el("div.r-result",
      el("em", def.caseTitle),
      el("h2", V.title),
      el("p.r-tally", el("b", `${V.tally.proven}`), ` / ${V.tally.total}`, el("small", "증거로 밝혀낸 것")),
      el("p.r-tally2", `맞힌 것 ${V.tally.right} · 근거가 얼마쯤 받친 것 ${V.tally.fair}`),
      V.accused.length ? el("p.r-accused", `가담하지 않은 사람을 지목했다: ${V.accused.join(", ")}`) : null,
      V.summary ? el("div.r-quote", el("b", R.to), el("p", V.summary)) : el("div.r-quote", el("b", R.to), V.line.map((l) => el("p", l))),
      el("p.r-legend", el("span", "주장 ", STARS[2], " 맞았다"), el("span", "근거 ", STARS[2], " 받친다"), el("span", STARS[1], " 일부"), el("span", STARS[0], " 아니다")),
      V.by === "llm" ? null : el("p.r-endnote", "AI에 연결되지 않아 규칙으로 평가했다.")));
    right.replaceChildren(
      el("div.r-head", el("h2", "첨삭"), el("span", "내 추리와 그날 있었던 일")),
      ...V.asks.map((a, i) => el(`section.r-ask.done.c${a.claim}.s${a.support}`,
        el("h3", el("i", String(i + 1)), a.ask),
        el("div.r-marks", el("span.r-mark", el("em", "주장"), el("b", STARS[a.claim]), a.claimText), el("span.r-mark", el("em", "근거"), el("b", STARS[a.support]), a.supportText)),
        el("p.r-mine", a.text.trim() || "(쓰지 않았다)"),
        el("div.r-proof", el("em", "근거"), a.cards.length ? a.cards.map((c) => el("span.r-chip.fixed", c.title)) : el("span.r-none", "붙인 것이 없다")),
        a.note ? el("p.r-note", a.note) : null,
        el("div.r-truth", el("em", "그날 있었던 일"), el("p", a.truth)))));
    bar.replaceChildren(el("span.r-hint", "취재를 마쳤다. 현장은 그대로 돌아볼 수 있다."), el("button.r-btn.go", { onclick: () => close() }, "덮는다 (Esc)"));
  }

  function draw() {
    if (st.verdict) return st.flags.replay_done ? drawReview() : drawEnding();
    drawCards(false);
    drawSheet();
    drawBar();
  }

  const onKey = (e) => {
    const typing = e.target instanceof HTMLTextAreaElement;
    if (e.code === "Tab") e.preventDefault();
    e.stopPropagation();
    if (e.repeat || busy) return;
    if (e.code === "Escape") {
      if (confirm) return void ((confirm = false), drawBar());
      if (typing) return void e.target.blur();
      close(st.verdict && !st.flags.replay_done ? "reveal" : null);
    } else if (!typing && e.code === "KeyB") close(st.verdict && !st.flags.replay_done ? "reveal" : null);
    else if (!typing && e.code === "Tab" && !st.verdict) close("book");
  };
  function close(next) {
    if (!done || busy) return;
    window.removeEventListener("keydown", onKey, true);
    layer.classList.add("out");
    sfx.page();
    save();
    const d = done;
    done = null;
    setTimeout(() => {
      layer.remove();
      d(next || null);
    }, 220);
  }
  window.addEventListener("keydown", onKey, true);
  draw();
  sfx.page();
  const api = {
    el: layer, close, submit,
    write: (askId, text) => (setAnswer(def, st, askId, text), save(), draw()),
    attach: (askId, cardId) => ((active = askId), attach(cardId)),
    confirm: () => ((confirm = true), drawBar()),
    busy: () => busy,
  };
  return Object.assign(new Promise((r) => (done = r)), { api });
}
