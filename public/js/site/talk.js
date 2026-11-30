// 대화 덮개 — 화면 아래 삼분의 일. 인물은 3D 공간에 그대로 서 있고, 그 위로 말이 얹힌다.
// 묻는 말은 자유롭게 쓴다. 증거를 두 장까지 내밀 수 있다. 받아 적을 말에는 밑줄을 긋는다(문장을 누른다).
// 무엇을 말할 수 있는지는 state.js의 규칙이 정한다. LLM이 없으면 같은 규칙으로 정해 둔 대사를 말한다.
import { el, typeInto } from "./hud.js";
import { sayable, acceptNpcReply, ruleNpcReply, dueByShown, dueByAsk, heardIn, sayAsMarked, sentences, memoLines } from "./state.js";
import { ask, llm } from "../llm/api.js";
import { siteNpcRequest, siteNpcTurn } from "../llm/tasks/site-npc.js";

export const TALK_MINUTES = 4;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const giveable = (npc, entry) => entry.revealed.map((id) => npc.facts.find((f) => f.id === id)?.gives).filter(Boolean);

// 답변의 기록·효과·자동 증언을 모두 반영하고 저장한 뒤 화면에 대사를 출력한다.
export function recordReply({ def, st, npc, entry, out, onGain }) {
  const me = st.npc[npc.id], effects = [];
  entry.a = out.speech;
  entry.revealed = out.revealed;
  me.turns++;
  for (const id of out.revealed) {
    if (me.said.includes(id)) continue;
    me.said.push(id);
    const effect = npc.facts.find((f) => f.id === id)?.effect;
    if (effect) effects.push(effect);
  }
  me.trust = clamp(me.trust + out.trust_delta * 4, 0, 100);
  me.log.push(entry);
  const memo = Object.fromEntries(entry.shown.map((id) => [id, memoLines(st, id)]).filter(([, m]) => m.length));
  me.chat.push({ role: "user", content: siteNpcTurn(def, { trust: me.trust, text: entry.q, shown: entry.shown, memo }) }, { role: "assistant", content: JSON.stringify({ speech: out.speech, revealed: out.revealed, trust_delta: out.trust_delta, end: false }) });
  me.chat = me.chat.slice(-12);
  if (def.report) {
    const gives = giveable(npc, entry).filter((id) => !(id in st.evidence));
    if (gives.length) effects.push({ evidence: gives });
  }
  for (const effect of effects) onGain(effect);
  onGain({});
}

// 내민 것을 받아 보는 한 줄. 카드가 무슨 내용인지, 누구에게 내미는지와 상관없이 차례대로 돌려 쓴다.
// 갈리는 것은 카드의 종류뿐이다: 물건과 문서는 건네거나 찍어 보내고, 받아 적은 말과 오려 둔 글은 읽어 준다.
const BEATS = {
  face: ["받아 들고 한참 들여다본다.", "받아서 말없이 본다.", "건네받아 천천히 살펴본다."],
  faceRead: ["읽어 주는 것을 끝까지 듣는다.", "읽어 주는 말을 말없이 듣는다.", "수첩에 적힌 말을 가만히 듣는다."],
  phone: ["사진을 보냈다. 전화 너머가 잠깐 조용하다.", "사진을 보냈다. 잠깐 말이 끊긴다.", "사진을 보냈다. 저쪽에서 화면을 들여다보는 기척이 난다."],
  phoneRead: ["적어 둔 것을 읽어 주었다. 전화 너머가 잠깐 조용하다.", "적어 둔 것을 읽어 주었다. 잠깐 말이 끊긴다.", "적어 둔 것을 읽어 주었다. 저쪽에서 받아 적는 기척이 난다."],
};
let beats = 0;
// 카드 칸을 종류로 거를 때 쓰는 이름
const KIND_LABEL = { 진술: "들은 말", 글: "글", 문서: "문서", 물건: "물건", 기록: "기록" };
// 이/가
const iGa = (word) => {
  const last = [...String(word)].reverse().find((c) => c >= "가" && c <= "힣");
  return last && (last.charCodeAt(0) - 0xac00) % 28 === 0 ? "가" : "이";
};

export function openTalk({ root, def, st, npc, hud, onGain, onSpeak }) {
  const W = npc.phone ? { show: "전송", things: "보낼 단서", leave: "통화 종료 (Esc)", none: "보낼 수 있는 단서가 없습니다", ask: "이 단서를 보내며 질문하기 (내용 없이 Enter만 눌러도 됩니다)" }
    : { show: "제시", things: "제시할 단서", leave: "대화 종료 (Esc)", none: "제시할 수 있는 단서가 없습니다", ask: "이 단서를 제시하며 질문하기 (내용 없이 Enter만 눌러도 됩니다)" };
  const titleOf = (id) => def.evidence[id]?.title || id;
  const me = (st.npc[npc.id] ||= { trust: npc.trust ?? 50, said: [], turns: 0, log: [], chat: [] });
  me.log ||= [];
  me.chat ||= [];
  let picked = []; // 내밀 증거 (두 장까지)
  let filt = null; // 카드 칸에서 고른 종류 (없으면 모두)
  let busy = false, done = null;

  const log = el("div.s-talk-log");
  const tray = el("div.s-talk-tray");
  const kindsEl = el("div.s-talk-kinds"); // 카드가 많아지면 종류로 거른다
  const showing = el("p.s-talk-showing"); // 지금 내밀고 있는 것
  const input = el("textarea.s-talk-input", { rows: "1", maxlength: "160", spellcheck: "false", autocomplete: "off", placeholder: "질문을 입력하세요 (Enter로 전송)" });
  const mode = el("span.s-talk-mode");
  const sendBtn = el("button.s-talk-send", { onclick: () => send() }, "질문");
  const layer = el(`div.s-talk${npc.phone ? ".phone" : ""}`,
    el("div.s-talk-card",
      el("div.s-talk-head", el("b", npc.name), el("span", npc.role), npc.phone ? el("em.s-talk-call", "전화 통화 중") : null, mode, el("button.s-talk-leave", { onclick: () => close() }, W.leave)),
      log,
      showing,
      el("div.s-talk-ask", input, sendBtn),
      el("div.s-talk-foot", el("span.s-talk-label", W.things), el("div.s-talk-pick", kindsEl, tray)),
    ));
  root.append(layer);

  // 내민 카드에 내가 적어 둔 메모 (통계에서 짚은 줄, 영상에서 센 것, 펜을 놓아 본 줄)
  const memoOf = (shown) => Object.fromEntries((shown || []).map((id) => [id, memoLines(st, id)]).filter(([, m]) => m.length));
  const cardsFor = (entry) => giveable(npc, entry);

  function drawTray() {
    const all = Object.keys(st.evidence).sort((a, b) => st.evidence[a] - st.evidence[b]);
    const kindOf = (id) => def.evidence[id]?.kind || "";
    const kinds = [...new Set(all.map(kindOf).filter(Boolean))];
    const many = Boolean(def.report) && all.length > 10 && kinds.length > 1;
    if (!many || !kinds.includes(filt)) filt = null;
    kindsEl.hidden = !many;
    kindsEl.replaceChildren(...(many ? [null, ...kinds].map((k) => el(`button.s-talk-kind${filt === k ? ".on" : ""}`, { type: "button", onclick: () => { filt = k; drawTray(); } },
      k ? KIND_LABEL[k] || k : "모두", el("i", String(k ? all.filter((id) => kindOf(id) === k).length : all.length)))) : []));
    const ids = filt ? all.filter((id) => kindOf(id) === filt || picked.includes(id)) : all;
    tray.replaceChildren(...ids.map((id) => el(`button.s-talk-chip${picked.includes(id) ? ".on" : ""}`, {
      title: def.evidence[id]?.text || "",
      onclick: () => {
        picked = picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id].slice(-2);
        drawTray();
      },
    }, def.report ? null : el("i", id), titleOf(id))));
    if (!ids.length) tray.append(el("span.dim", W.none));
    showing.replaceChildren(...(picked.length ? [el("em", W.show), ...picked.map((id) => el("b", titleOf(id))), el("small", "다시 클릭하면 해제 · 최대 2장")] : []));
    showing.hidden = !picked.length;
    log.scrollTop = log.scrollHeight; // 내밀 것을 고르면 말 칸이 줄어든다. 마지막 줄이 가리지 않게 끝으로 내린다
    input.placeholder = picked.length ? W.ask : "질문을 입력하세요 (Enter로 전송)";
    sendBtn.textContent = picked.length ? W.show : "질문";
  }
  function drawMode() {
    mode.textContent = llm.online ? "" : "오프라인(규칙 모드) · 질문과 제시한 단서에 따라 응답합니다";
  }

  // 한 번의 답을 문장 단위로 그린다. 문장을 누르면 밑줄이 그어지고 수첩에 적힌다.
  function drawEntry(entry, typed) {
    const box = el("div.s-talk-entry");
    if (entry.q) box.append(el("p.s-talk-q", entry.shown?.length ? el("i", (def.report ? entry.shown.map(titleOf) : entry.shown).join(" · ")) : null, entry.q));
    if (entry.beat) box.append(el("p.s-talk-beat", entry.beat));
    const a = el("p.s-talk-a");
    const parts = sentences(entry.a);
    parts.forEach((text, i) => {
      const s = el(`span.s-sent${entry.under?.includes(i) ? ".under" : ""}`, { onclick: () => underline(entry, i, s) }, typed ? "" : text);
      s.dataset.text = text;
      a.append(s, " ");
    });
    box.append(a);
    log.append(box);
    log.scrollTop = log.scrollHeight;
    return a;
  }
  async function typeOut(a) {
    for (const s of a.querySelectorAll(".s-sent")) {
      await typeInto(s, s.dataset.text, 46);
      log.scrollTop = log.scrollHeight;
    }
  }
  function underline(entry, i, span) {
    if (span.classList.contains("under")) return;
    span.classList.add("under");
    (entry.under ||= []).push(i);
    const text = span.dataset.text;
    st.statements.push({ id: `${npc.id}.${me.log.indexOf(entry)}.${i}`, who: npc.name, text, minute: st.minute });
    const gives = cardsFor(entry).filter((id) => !(id in st.evidence));
    if (gives.length) {
      onGain({ evidence: gives });
      drawTray();
    } else hud.toast("밑줄을 그어 수첩에 기록했습니다.", "note", 2200);
  }

  async function reply(text, shown) {
    const ctx = { trust: me.trust, shown, text, evidence: st.evidence, flags: st.flags, said: me.said, turn: me.turns };
    const facts = sayable(npc, ctx);
    let out = null;
    if (llm.online) {
      const r = await ask(siteNpcRequest(def, npc, facts, st, { trust: me.trust, text, shown, memo: memoOf(shown) }));
      if (r.ok) out = acceptNpcReply(npc, ctx, r.data);
      if (out) out = sayAsMarked(npc, me.said, out);
      // 내민 증거가 규칙에 맞는데, 또는 관문으로 적어 둔 물음(must)에 맞게 물었는데 모델이 새 말을 꺼내지 않았으면, 그 말은 규칙대로 한다
      const quiet = out && !out.revealed.some((id) => !me.said.includes(id));
      const due = quiet ? dueByShown(npc, ctx) || dueByAsk(npc, ctx) : null;
      if (due) out = { speech: due.say || due.text, revealed: [due.id], trust_delta: out.trust_delta, end: false };
      // 말은 했는데 표시가 빠진 사실은 한 것으로 친다 (맞게 물은 사람이 카드를 놓치지 않게)
      if (out) for (const f of heardIn(npc, ctx, out.speech)) if (!out.revealed.includes(f.id)) out.revealed.push(f.id);
      drawMode();
    }
    const byRule = !out;
    out ||= ruleNpcReply(npc, ctx);
    return { ...out, byRule };
  }

  async function send() {
    const text = input.value.trim().slice(0, 160);
    if (busy || (!text && !picked.length)) return;
    busy = true;
    sendBtn.disabled = true;
    const shown = [...picked];
    const names = shown.map(titleOf);
    const q = text || `(${names.join(", ")} ${W.show})`;
    input.value = "";
    picked = [];
    drawTray();
    // 내민 것을 받아 보는 한 박자. 무엇을 내밀든 똑같이 적힌다(반응의 차이로 답을 알려 주지 않는다).
    const kindsShown = shown.map((id) => def.evidence[id]?.kind);
    const read = npc.phone ? kindsShown.every((k) => k === "진술" || k === "글") : kindsShown.every((k) => k === "진술"); // 전화로는 글도 읽어 준다. 마주 앉으면 오려 둔 글은 보여 준다
    const lines = BEATS[(npc.phone ? "phone" : "face") + (read ? "Read" : "")];
    const beat = !shown.length || !def.report ? "" : npc.phone ? lines[beats++ % lines.length] : `${npc.name}${iGa(npc.name)} ${lines[beats++ % lines.length]}`;
    const entry = { q, shown, beat, a: "…", revealed: [], under: [] };
    const pending = drawEntry(entry, false);
    pending.classList.add("wait");
    onGain({ minutes: TALK_MINUTES });
    const out = await reply(text || q, shown);
    recordReply({ def, st, npc, entry, out, onGain });
    pending.parentElement.remove();
    onSpeak?.();
    const a = drawEntry(entry, true);
    await typeOut(a);
    if (def.report) drawTray();
    else if (cardsFor(entry).some((id) => !(id in st.evidence)) && !st.flags.hint_underline) {
      st.flags.hint_underline = true;
      hud.toast("기록할 말이 있다면 해당 문장을 클릭해 밑줄을 그으세요.", "note", 5200);
    }
    onGain({});
    busy = false;
    sendBtn.disabled = false;
    input.focus();
  }

  const onKey = (e) => {
    if (e.code === "Escape") close();
    else if (e.code === "Enter" && !e.shiftKey && e.target === input && !e.isComposing) {
      e.preventDefault();
      send();
    }
  };
  window.addEventListener("keydown", onKey);
  function close() {
    if (busy || !done) return;
    window.removeEventListener("keydown", onKey);
    layer.remove();
    const d = done;
    done = null;
    d();
  }

  // 시작: 처음이면 여는 말, 아니면 지난 말을 다시 보여 준다
  drawTray();
  drawMode();
  for (const entry of me.log.slice(-4)) drawEntry(entry, false);
  const first = !me.greeted;
  me.greeted = true;
  const hello = { q: "", a: (first ? npc.opening : npc.again || npc.opening.slice(0, 1)).join(" "), revealed: [], under: [], greeting: true };
  onSpeak?.();
  typeOut(drawEntry(hello, true));
  setTimeout(() => input.focus(), 50);
  return new Promise((r) => (done = r));
}
