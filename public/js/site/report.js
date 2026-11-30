// 추리 노트 — 증거판을 대신하는 화면. 왼쪽에는 모은 카드가 가지런히 놓이고, 오른쪽에는 목표 하나와 내 말로 쓰는 칸 하나가 있다.
// 게임은 여기서 아무것도 채점하지 않는다. 무엇을 밝혀야 하는지도 적혀 있지 않다. 카드는 무엇을 붙이든 받아 준다.
// 평가는 염 부장에게 낸 뒤에 한 번만 받는다.
// 낸 뒤: 결말(염 부장의 말) → 12시험실에서 그날의 장면(진상) → 돌아와 첨삭(내 글, 밝혔어야 할 것마다 평가와 진상).
// 규칙은 site/verdict.js, 평가 요청은 llm/tasks/site-verdict.js. 이 파일은 종이 위에 옮길 뿐이다.
import { el } from "./hud.js";
import { fmtClock, viewCard } from "./state.js";
import { reportView, setText, toggleCard, canSubmit, submitVerdict, acceptVerdict, reviewView, coverage, supportFloors, MAX_CARDS, MAX_TEXT } from "./verdict.js";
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
  let done = null, busy = false, confirm = false, openCard = null, find = "", memoOnly = false;

  const left = el("div.r-cards"), right = el("div.r-sheet"), bar = el("div.r-bar");
  const layer = el("div.r-layer", el("div.r-desk", left, right), bar);
  root.append(layer);

  const owned = () => Object.keys(st.evidence).filter((id) => def.evidence[id]).sort((a, b) => st.evidence[a] - st.evidence[b] || a.localeCompare(b));

  // ── 왼쪽: 모은 카드 ──
  function drawCards() {
    const V = reportView(def, st), on = new Set(V.cards.map((c) => c.id));
    const all = owned(), q = find.trim();
    const hit = (c) => !q || [c.title, c.text, c.who, c.source, ...c.memo].some((t) => t && String(t).includes(q));
    const ids = all.filter((id) => {
      const c = viewCard(def, st, id);
      return (!memoOnly || c.memo.length) && hit(c);
    });
    const memoCount = all.filter((id) => viewCard(def, st, id).memo.length).length;
    const out = [el("div.r-cards-head", el("h3", "수집한 단서"), el("span", ids.length === all.length ? `${all.length}장` : `${all.length}장 중 ${ids.length}장`)), tools];
    memoBtn.hidden = !memoCount;
    memoBtn.textContent = `메모 있음 ${memoCount}`;
    memoBtn.classList.toggle("on", memoOnly);
    if (!ids.length) out.push(el("p.r-nohit", "일치하는 단서가 없습니다."));
    for (const g of GROUPS) {
      const list = ids.filter((id) => g.kinds.includes(def.evidence[id].kind));
      if (!list.length) continue;
      out.push(el("h4", g.title, el("small", String(list.length))));
      out.push(el("ul.r-list", list.map((id) => {
        const c = viewCard(def, st, id), open = openCard === id;
        return el(`li.r-card${on.has(id) ? ".on" : ""}${open ? ".open" : ""}`, { "data-id": id },
          el("button.r-card-main", { onclick: () => ((openCard = open ? null : id), drawCards()) },
            photos[id] ? el("img", { src: photos[id], alt: "", draggable: "false" }) : el("i.r-kind", c.kind),
            el("b", c.title),
            c.memo.length ? el("span.r-memo-mark", { title: "직접 기록한 메모가 있습니다" }, "메모") : null,
            on.has(id) ? el("span.r-used", "근거") : null),
          open ? el("div.r-card-body",
            c.who ? el("em", c.who) : null,
            el("p", c.text),
            c.memo.length ? el("div.r-memo", el("em", "내 메모"), c.memo.map((m) => el("p", m))) : null,
            c.source ? el("small", c.source) : null) : null,
          el("button.r-pin", { title: on.has(id) ? "근거 해제" : "근거로 첨부", onclick: () => attach(id) }, on.has(id) ? "해제" : "첨부"));
      })));
    }
    left.replaceChildren(...out);
  }
  // 모은 것에서 찾기: 낱말로 거르고, 내 메모가 적힌 것만 볼 수 있다 (무엇이 맞는 근거인지는 알려 주지 않는다)
  const findBox = el("input.r-find", { type: "search", placeholder: "단서 검색", spellcheck: "false", autocomplete: "off" });
  findBox.addEventListener("input", () => ((find = findBox.value), drawCards(), findBox.focus()));
  const memoBtn = el("button.r-memo-only", { type: "button", onclick: () => ((memoOnly = !memoOnly), drawCards()) }, "");
  const tools = el("div.r-tools", findBox, memoBtn);
  function attach(id) {
    const res = toggleCard(def, st, id);
    if (res.full) return flash(`근거는 최대 ${MAX_CARDS}장까지 첨부할 수 있습니다.`);
    if (!res.ok) return;
    sfx.pin?.();
    save();
    drawCards();
    drawProof();
    drawBar();
  }

  // ── 오른쪽: 목표와 내 글 ──
  const proof = el("div.r-proof");
  function drawProof() {
    const V = reportView(def, st);
    proof.replaceChildren(el("em", `근거 ${V.cards.length} / ${MAX_CARDS}`),
      ...(V.cards.length ? V.cards.map((c) => el("button.r-chip", { title: "해제", onclick: () => attach(c.id) }, c.title, el("i", "×"))) : [el("span.r-none", "첨부된 근거가 없습니다")]));
  }
  function drawSheet() {
    const V = reportView(def, st);
    const ta = el("textarea.r-text.r-one", { rows: "13", maxlength: String(MAX_TEXT), spellcheck: "false", autocomplete: "off", placeholder: "알아낸 내용을 직접 작성하세요" });
    ta.value = V.text;
    ta.addEventListener("input", () => {
      setText(def, st, ta.value);
      save();
      drawBar();
    });
    right.replaceChildren(
      el("div.r-head", el("h2", R.title), el("span", `${fmtClock(st.minute)} · ${def.caseTitle}`)),
      el("p.r-intro", R.intro),
      el("section.r-ask.on.r-goal",
        el("em.r-eyebrow", `${def.wording?.now || "목표"} · ${V.goal}`),
        el("h3", V.prompt),
        R.sub ? el("p.r-sub", R.sub) : null,
        ta,
        proof));
    drawProof();
  }

  // ── 아래: 낸다 ──
  function drawBar() {
    const V = reportView(def, st), can = canSubmit(def, st);
    const hint = !V.here ? `${R.to}은 편집국에 있습니다. 편집국에서만 제출할 수 있습니다.` : !V.written ? "아직 작성한 내용이 없습니다." : !V.cards.length ? "첨부된 근거가 없습니다. 근거 없이도 제출할 수 있습니다." : "준비가 끝나면 제출하세요.";
    if (busy) return bar.replaceChildren(el("span.r-wait", `${R.to}이 읽고 있습니다…`));
    if (confirm) {
      const C = coverage(def, st);
      return bar.replaceChildren(
        el("span.r-cover", { title: "지금까지의 조사 현황" }, `방문 ${C.places}/${C.placesAll}곳 · 대화 ${C.talked}명 · 수집 단서 ${C.cards}장 (메모 ${C.memos}장) · 첨부 근거 ${C.attached}장`),
        el("span.r-warn", "한 번만 제출할 수 있으며, 제출 후에는 수정할 수 없습니다."),
        el("button.r-btn", { onclick: () => ((confirm = false), drawBar()) }, "계속 조사하기"),
        el("button.r-btn.go", { onclick: () => submit() }, "제출하기"));
    }
    bar.replaceChildren(el("span.r-count", `${V.text.length} / ${MAX_TEXT}자`), el("span.r-hint", hint),
      el("button.r-btn", { onclick: () => close() }, "닫기 (Esc)"),
      el(`button.r-btn.go${can.ok ? "" : ".off"}`, { disabled: can.ok ? null : "true", onclick: () => ((confirm = true), drawBar()) }, `${R.to}에게 제출`));
  }
  function flash(text) {
    const t = el("div.r-flash", text);
    layer.append(t);
    setTimeout(() => t.remove(), 2600);
  }

  // 낸다: LLM이 숨은 진상과 견주어 평가한다. 규칙 평가는 LLM이 아예 없을 때만 쓴다.
  // 평가자가 있는데 답이 잘리거나 어긋났으면 낸 것으로 치지 않는다: 글을 어떻게 쓰느냐로 느슨한 채점기를 고를 수 있으면 안 된다.
  async function submit() {
    if (busy || !canSubmit(def, st).ok) return;
    busy = true;
    confirm = false;
    layer.classList.add("sending");
    drawBar();
    // 읽는 동안: 무엇이 맞는지는 비치지 않는다. 읽는 사람의 모습만 차례로 지나간다.
    const WAIT = [`${R.to}이 받아 든다.`, "첫 줄부터 읽는다.", "붙인 근거를 한 장씩 넘겨 본다.", "연필을 든다.", "다시 처음으로 돌아가 읽는다.", "아무 말이 없다."];
    const waitLine = el("p", WAIT[0]), waiting = el("div.r-reading", el("b", R.to), waitLine);
    layer.append(waiting);
    sfx.paper();
    let waitNo = 0;
    const waitTimer = setInterval(() => {
      waitNo = Math.min(WAIT.length - 1, waitNo + 1);
      waitLine.textContent = WAIT[waitNo];
      waitLine.classList.remove("in");
      void waitLine.offsetWidth;
      waitLine.classList.add("in");
      (waitNo === 3 ? sfx.pencil : sfx.page)();
    }, 3400);
    const waitEnd = () => (clearInterval(waitTimer), waiting.remove());
    let graded = null;
    if (llm.online) {
      const req = siteVerdictRequest(def, { ...reportView(def, st), floors: supportFloors(def, st) });
      let r = await ask({ ...req, retries: 0 });
      if (r.ok) graded = acceptVerdict(def, st, r.data);
      if (!graded && llm.online) { // 한 번 더: 생각을 끄고 묻는다 (답이 잘리지 않는다)
        r = await ask({ ...req, thinking: false });
        if (r.ok) graded = acceptVerdict(def, st, r.data);
      }
      if (!graded && llm.online) {
        busy = false;
        waitEnd();
        layer.classList.remove("sending");
        draw();
        flash("평가 응답을 받지 못했습니다. 제출은 취소되었으니 잠시 후 다시 시도해 주세요.");
        return;
      }
    } else await new Promise((r) => setTimeout(r, 900));
    submitVerdict(def, st, graded, "llm");
    save();
    busy = false;
    waitEnd();
    layer.classList.remove("sending");
    draw();
    sfx.deep(4);
  }

  // 지목: 누구를, 내 글의 어느 문장에서 그렇게 읽었는지. 방법을 밝히고도 이 한 줄로 기사가 막혔으면 그렇게 적는다.
  const accusedLines = (V) => !V.accused.length ? [] : [
    el("p.r-accused", `가담하지 않은 사람을 공범으로 지목했습니다: ${V.accused.join(", ")}`),
    ...V.accusedIn.map((s) => el("p.r-accused-in", `「${s}」`)),
    V.tally.proven >= V.tally.total - 1 ? el("p.r-accused-in.r-accused-but", "방법은 밝혀냈으나, 이 한 줄 때문에 기사가 실리지 못했습니다.") : null,
  ];

  // ── 낸 뒤: 결말, 그리고 진상을 본 뒤의 첨삭 ──
  function drawEnding() {
    const V = reviewView(def, st);
    left.replaceChildren();
    right.replaceChildren(el("div.r-ending",
      el("em", def.caseTitle),
      el("h2", V.title),
      el("i.r-rule"),
      el("div.r-quote", el("b", R.to), V.line.map((l) => el("p", l))),
      el("p.r-endsub", V.sub),
      ...accusedLines(V),
      el("p.r-endtally", `추리 적중 ${V.tally.right} / ${V.tally.total} · 근거까지 입증 ${V.tally.proven}`),
      el("p.r-endnote", "자세한 평가와 첨삭은 그날의 사건 재구성을 본 뒤에 확인할 수 있습니다.")));
    layer.classList.add("ended");
    bar.replaceChildren(el("span.r-hint", V.by === "llm" ? "" : "오프라인(규칙 모드)으로 평가되었습니다."), el("button.r-btn.go", { onclick: () => close("reveal") }, "그날 있었던 일 보기"));
  }
  function drawReview() {
    const V = reviewView(def, st);
    layer.classList.add("ended", "review");
    left.replaceChildren(el("div.r-result",
      el("em", def.caseTitle),
      el("h2", V.title),
      el("p.r-tally", el("b", `${V.tally.proven}`), ` / ${V.tally.total}`, el("small", "추리와 근거 모두 충족")),
      el("p.r-tally2", `추리 적중 ${V.tally.right} · 근거 부족 ${V.tally.right - V.tally.proven}`),
      ...accusedLines(V),
      V.summary ? el("div.r-quote", el("b", R.to), el("p", V.summary)) : el("div.r-quote", el("b", R.to), V.line.map((l) => el("p", l))),
      el("p.r-legend", el("span", "글 ", STARS[2], " 밝힘"), el("span", "근거 ", STARS[2], " 충분"), el("span", STARS[1], " 일부"), el("span", STARS[0], " 없음")),
      V.by === "llm" ? null : el("p.r-endnote", "오프라인(규칙 모드)으로 평가되었습니다.")));
    right.replaceChildren(
      el("div.r-head", el("h2", "첨삭"), el("span", "내 추리와 그날 있었던 일")),
      el("section.r-ask.done.r-goal",
        el("em.r-eyebrow", `${def.wording?.now || "목표"} · ${V.goal}`),
        el("p.r-mine", V.text.trim() || "(작성하지 않음)"),
        el("div.r-proof", el("em", "근거"), V.cards.length ? V.cards.map((c) => el("span.r-chip.fixed", c.title)) : el("span.r-none", "첨부된 근거 없음"))),
      el("p.r-intro.r-reveal", "밝혀야 할 핵심은 총 4가지였습니다."),
      ...V.points.map((a, i) => el(`section.r-ask.done.c${a.claim}.s${a.support}`,
        el("h3", el("i", String(i + 1)), a.name),
        el("div.r-marks", el("span.r-mark", el("em", "글"), el("b", STARS[a.claim]), a.claimText), el("span.r-mark", el("em", "근거"), el("b", STARS[a.support]), a.supportText)),
        a.note ? el("p.r-note", a.note) : null,
        el("div.r-truth", el("em", "그날 있었던 일"), el("p", a.truth)))),
      V.rest ? el("section.r-ask.done.r-rest", el("div.r-truth", el("em", "묻지 않은 것"), el("p", V.rest))) : null);
    // 다 끝났다. 현장에 남아도 되고, 본 게임의 지도로 나가도 된다 (약도의 "세계지도로 나가기"와 같은 길).
    bar.replaceChildren(el("span.r-hint", "취재를 마쳤습니다. 현장을 계속 둘러볼 수 있습니다."),
      el("a.r-btn.r-out", { href: "/?resume", title: "세계지도로 나갑니다. 지금까지의 진행은 저장되어 있습니다." }, "세계지도로 나가기"),
      el("button.r-btn.go", { onclick: () => close() }, "닫기 (Esc)"));
  }

  function draw() {
    if (st.verdict) return st.flags.replay_done ? drawReview() : drawEnding();
    drawCards();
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
    write: (text) => (setText(def, st, text), save(), draw()),
    attach: (cardId) => attach(cardId),
    confirm: () => ((confirm = true), drawBar()),
    busy: () => busy,
  };
  return Object.assign(new Promise((r) => (done = r)), { api });
}
