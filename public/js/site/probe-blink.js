// 깜빡임 읽기 — 낡은 방범 카메라의 녹화를 돌려 보며, 앞문 유리창이 몇 번 번쩍였는지 센다.
// 센 횟수를 띠에 찍고, 띠를 정답표 아래에서 밀어 본다. 거의 다 맞는 자리가 하나 있고, 거기서 한 칸만 어긋난다.
// 이 화면의 '아하': 번쩍인 횟수가 정답 번호다. 몇 번 번쩍였는지는 화면이 번쩍임으로만 보여 준다. 판정은 records.js가 한다.
import { el } from "./hud.js";
import { makeFrame, put, pencilRing, dayOf, hhmm, CIRCLED } from "./probe.js";
import { blinkView, blinkStamp, blinkSlide, blinkOdd, blinkSubmit } from "./records.js";
import { sfx } from "./sfx.js";

const VW = 768, VH = 480; // 녹화 화면의 크기
const CW = 29; // 정답표와 띠의 한 칸 너비
const ON = 350, CYCLE = 700; // 번쩍임 한 번: 0.35초 켜지고 0.35초 꺼진다 (밀리초)
const LEAD = 1.5; // 빨리 돌리다가도 번쩍임의 이만큼 앞(영상 속 초)에서 제 빠르기로 돌아온다
const NEAR = 45; // 번쩍임이 끝나고 이만큼(영상 속 초)이 지나기 전까지 그 번쩍임을 찍을 수 있다
const SPEEDS = [1, 8, 32];
const ORD = ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "일곱째", "여덟째", "아홉째", "열째"];
const ord = (i) => ORD[i] || `${i + 1}번째`;
const FONT = '"Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
const DOOR = { x: 420, y: 76, w: 176, h: 324 }, GLASS = { x: 446, y: 100, w: 124, h: 140 };

// ── 녹화 화면: 그림 파일 없이 그린다 ──
const sheetOf = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
// 천장 구석에 대충 달아 둔 카메라라서 화면이 조금 기울어 있다
function tilt(c, fn) {
  c.save();
  c.translate(VW / 2, VH / 2);
  c.rotate(-0.026);
  c.transform(1.08, 0.03, 0, 1.08, 0, 0);
  c.translate(-VW / 2, -VH / 2);
  fn(c);
  c.restore();
}
// 복도의 벽, 12시험실의 앞문, 문 위쪽의 유리창
function scene(c) {
  const M = 90, D = DOOR, G = GLASS; // 기울어도 가장자리가 비지 않게 넉넉히 칠한다
  let g = c.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, "#7c7c7e");
  g.addColorStop(0.6, "#6a6a6c");
  g.addColorStop(1, "#5a5a5c");
  c.fillStyle = g;
  c.fillRect(-M, -M, VW + M * 2, VH + M * 2);
  // 형광등 빛이 벽에 번진 자리
  g = c.createRadialGradient(210, 20, 10, 210, 20, 430);
  g.addColorStop(0, "rgba(255,255,255,0.26)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(-M, 0, VW + M * 2, 400);
  // 천장
  c.fillStyle = "#262628";
  c.fillRect(-M, -M, VW + M * 2, M + 30);
  c.fillStyle = "#47474a";
  c.fillRect(-M, 30, VW + M * 2, 5);
  // 허리 아래의 짙은 칠
  c.fillStyle = "rgba(18,20,22,0.3)";
  c.fillRect(-M, 300, VW + M * 2, 92);
  c.fillStyle = "rgba(0,0,0,0.4)";
  c.fillRect(-M, 298, VW + M * 2, 3);
  // 바닥과 걸레받이, 바닥에 비친 형광등
  g = c.createLinearGradient(0, 400, 0, VH + M);
  g.addColorStop(0, "#414143");
  g.addColorStop(1, "#1e1e20");
  c.fillStyle = g;
  c.fillRect(-M, 400, VW + M * 2, M + 80);
  c.fillStyle = "#19191b";
  c.fillRect(-M, 390, VW + M * 2, 12);
  c.fillStyle = "rgba(255,255,255,0.08)";
  c.beginPath();
  c.ellipse(220, 448, 200, 13, 0, 0, Math.PI * 2);
  c.fill();
  // 소화전 함과 표시등
  c.fillStyle = "#3a3a3c";
  c.fillRect(96, 196, 104, 138);
  c.fillStyle = "#59595b";
  c.fillRect(104, 204, 88, 122);
  c.fillStyle = "#2c2c2e";
  c.fillRect(112, 240, 72, 78);
  c.fillStyle = "#8c8c8e";
  c.beginPath();
  c.arc(148, 178, 7, 0, Math.PI * 2);
  c.fill();
  // 벽에 붙은 안내문 (글씨는 읽히지 않는다)
  c.save();
  c.translate(318, 150);
  c.rotate(0.02);
  c.fillStyle = "#b7b7b4";
  c.fillRect(0, 0, 66, 88);
  c.fillStyle = "rgba(30,30,32,0.55)";
  c.fillRect(8, 10, 50, 7);
  for (let y = 26; y < 78; y += 9) c.fillRect(8, y, 30 + ((y * 7) % 20), 3);
  c.restore();
  // 문틀과 문
  c.fillStyle = "#2f2f31";
  c.fillRect(D.x - 10, D.y - 10, D.w + 20, D.h + 12);
  g = c.createLinearGradient(D.x, 0, D.x + D.w, 0);
  g.addColorStop(0, "#545456");
  g.addColorStop(1, "#464648");
  c.fillStyle = g;
  c.fillRect(D.x, D.y, D.w, D.h);
  c.strokeStyle = "rgba(0,0,0,0.35)";
  c.lineWidth = 2;
  c.strokeRect(D.x + 22, D.y + 196, D.w - 44, 104);
  c.fillStyle = "#a4a4a6";
  c.fillRect(D.x + 12, D.y + 172, 8, 30);
  // 문에 붙인 종이
  c.fillStyle = "#c4c4c0";
  c.fillRect(D.x + 50, D.y + 214, 78, 44);
  c.fillStyle = "#1e1e20";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `700 17px ${FONT}`;
  c.fillText("시험 중", D.x + 89, D.y + 237);
  // 유리창: 평소에는 어둡고, 복도의 형광등이 희미하게 비친다
  c.fillStyle = "#242426";
  c.fillRect(G.x - 5, G.y - 5, G.w + 10, G.h + 10);
  g = c.createLinearGradient(G.x, G.y, G.x + G.w, G.y + G.h);
  g.addColorStop(0, "#2c3134");
  g.addColorStop(1, "#15181a");
  c.fillStyle = g;
  c.fillRect(G.x, G.y, G.w, G.h);
  c.fillStyle = "rgba(255,255,255,0.07)";
  c.beginPath();
  c.moveTo(G.x + 18, G.y);
  c.lineTo(G.x + 54, G.y);
  c.lineTo(G.x + 8, G.y + G.h);
  c.lineTo(G.x, G.y + G.h);
  c.lineTo(G.x, G.y + 60);
  c.closePath();
  c.fill();
  c.fillStyle = "rgba(255,255,255,0.2)";
  c.fillRect(G.x + 40, G.y + 20, 66, 5);
  // 교실 팻말
  c.fillStyle = "#28282a";
  c.fillRect(D.x + D.w + 12, D.y - 4, 4, 34);
  c.fillStyle = "#cdcdc9";
  c.fillRect(D.x + D.w + 16, D.y - 2, 60, 30);
  c.fillStyle = "#1a1a1c";
  c.font = `700 22px ${FONT}`;
  c.fillText("12", D.x + D.w + 46, D.y + 14);
}
// 유리창이 번쩍인다: 유리가 하얗게 타고, 빛이 문과 바닥으로 번진다 (a: 0~1)
function flash(c, a) {
  const G = GLASS, cx = G.x + G.w / 2, cy = G.y + G.h / 2;
  c.fillStyle = `rgba(250,252,255,${(0.95 * a).toFixed(3)})`;
  c.fillRect(G.x, G.y, G.w, G.h);
  c.globalCompositeOperation = "lighter";
  const g = c.createRadialGradient(cx, cy, 30, cx, cy, 300);
  g.addColorStop(0, `rgba(255,255,255,${(0.55 * a).toFixed(3)})`);
  g.addColorStop(0.35, `rgba(255,255,255,${(0.16 * a).toFixed(3)})`);
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(cx - 300, cy - 300, 600, 600);
  c.fillStyle = `rgba(255,255,255,${(0.1 * a).toFixed(3)})`;
  c.beginPath();
  c.ellipse(cx - 20, 440, 150, 22, 0, 0, Math.PI * 2);
  c.fill();
  c.globalCompositeOperation = "source-over";
}
function makeBack() {
  const c = sheetOf(VW, VH), x = c.getContext("2d");
  x.fillStyle = "#000";
  x.fillRect(0, 0, VW, VH);
  x.filter = "blur(0.8px) contrast(1.08)"; // 낡은 렌즈 (이 속성을 모르는 브라우저에서는 그냥 또렷하게 그려진다)
  tilt(x, scene);
  return c;
}
// 주사선과 가장자리의 어둠
function makeOver() {
  const c = sheetOf(VW, VH), x = c.getContext("2d");
  x.fillStyle = "rgba(0,0,0,0.18)";
  for (let y = 0; y < VH; y += 3) x.fillRect(0, y, VW, 1);
  const g = x.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.72)");
  x.fillStyle = g;
  x.fillRect(0, 0, VW, VH);
  return c;
}
// 잡음 몇 장을 미리 만들어 두고 돌려 쓴다
function makeNoise() {
  return Array.from({ length: 4 }, () => {
    const c = sheetOf(VW / 2, VH / 2), x = c.getContext("2d"), img = x.createImageData(c.width, c.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = d[i + 1] = d[i + 2] = (Math.random() * 255) | 0;
      d[i + 3] = 20 + Math.random() * 44;
    }
    x.putImageData(img, 0, 0);
    return c;
  });
}

export function openBlink({ root, def, st, id, save = () => {}, spent = 0 }) {
  const B = def.records.blinks[id];
  const F = makeFrame({ root, kind: "blink", title: B.title, sub: B.source, prompt: B.prompt, def, st, save, spent });
  const total = B.bursts.length, dur = (B.to - B.from) * 60; // 영상의 길이(초)
  const starts = B.bursts.map((b) => (b.at - B.from) * 60), ends = B.bursts.map((b, i) => starts[i] + (b.n * CYCLE) / 1000);
  const qs = blinkView(def, st, id).questions, maxLeft = qs.length - total;
  const locked = () => blinkView(def, st, id).done;
  // 채점하지 않는 영상(B.memo): 맞는 칸을 세어 주지 않고, 정답표는 그것을 오려 둔 사람에게만 놓인다
  const M = Boolean(B.memo), keyOn = !M || blinkView(def, st, id).keyOwned;
  const canSlide = () => keyOn && !locked();
  // 영상 쪽의 상태 (저장하지 않는다)
  let pos = 0, playing = false, speed = M ? 32 : 1, raf = 0, last = 0, frameNo = 0, alive = true, scrubbing = false, told = false;
  let cruise = M ? 32 : 1, resumeAt = null; // 고른 빠르기와, 번쩍임이 지나간 뒤 그 빠르기로 돌아갈 때 (36분을 제 빠르기로 다 보지 않아도 되게)
  // 종이 쪽의 상태
  let tool = false, popped = null, drag = null, swallow = false, leftCells = 0, lastNote = "";
  const known = new Set(); // 이번에 본 번쩍임. 띠의 그 칸에 시각이 적힌다.

  // ── 왼쪽: 녹화기 ──
  const canvas = el("canvas", { width: String(VW), height: String(VH), role: "img", "aria-label": "복도 방범 카메라의 녹화 화면. 앞문 유리창이 이따금 깜빡입니다." });
  const ctx = canvas.getContext?.("2d") || null;
  const back = ctx && makeBack(), over = ctx && makeOver(), noise = ctx ? makeNoise() : [];
  const timeEl = el("time"), modeEl = el("span.k-mode");
  const screenEl = el("div.k-screen", { title: "클릭하여 재생 / 일시정지", onclick: () => toggle() },
    canvas, el("div.k-osd", el("i.k-rec"), el("span", B.cam || "복도 1"), timeEl), modeEl, el("i.k-big", "▶"));
  const fillEl = el("i.k-fill"), knobEl = el("i.k-knob"), marksEl = el("div.k-marks");
  const scrub = el("div.k-scrub", { role: "slider", "aria-label": "영상 재생 위치", "aria-valuemin": "0", "aria-valuemax": String(dur) },
    el("div.k-track", fillEl), marksEl, knobEl,
    el("div.k-scale", [0, 1, 2, 3, 4].map((k) => el("span", { style: { left: `${k * 25}%` } }, hhmm(B.from + Math.round(((B.to - B.from) * k) / 4))))));
  const playLabel = el("span");
  const playBtn = el("button.k-btn.k-play", { type: "button", onclick: () => toggle() }, playLabel, el("kbd", "Space"));
  const speedBtns = SPEEDS.map((s) => el("button.k-btn.k-speed", { type: "button", title: s === 1 ? "1배속으로 재생" : `${s}배속으로 재생`, onclick: () => setSpeed(s) }, `×${s}`));
  const deck = el("div.k-deck", scrub, el("div.k-btns",
    playBtn,
    el("button.k-btn", { type: "button", title: "10초 전으로 이동", onclick: () => jump(-10) }, "10초 되감기"),
    el("button.k-btn", { type: "button", onclick: () => jump(-30) }, "◀◀ 30초 뒤로"),
    el("button.k-btn", { type: "button", onclick: () => jump(30) }, "30초 앞으로 ▶▶"),
    el("div.k-speeds", el("em", "배속"), speedBtns)));
  const lastEl = el("p.k-last"), nowEl = el("p.k-now");
  const stampBtns = [1, 2, 3, 4, 5].map((n) => el("button.k-stamp", { type: "button", "aria-label": `${n}회 깜빡임 기록`, onclick: () => stampNow(n) }, el("b", String(n)), "회"));
  const countEl = el("div.k-count",
    el("div.k-count-say", el("h5", M ? "관찰 내용 기록" : "깜빡임 횟수 세기"), el("p", M ? "화면에서 본 횟수를 바로 숫자로 기록할 수 있습니다. 놓쳤다면 되감아 다시 확인하세요." : "깜빡임이 지나간 직후 유리창이 몇 회 깜빡였는지 기록하세요. 놓쳤다면 되감아 다시 확인하세요."), lastEl),
    el("div.k-stamps", stampBtns, el("small", "키보드 ", el("kbd", "1"), " ~ ", el("kbd", "5"), " 키로도 입력 가능"), nowEl));

  // ── 오른쪽: 정답표와 띠 ──
  const keyEl = el("div.k-keys"), strip = el("div.k-strip");
  const rail = el("div.k-rail", keyEl, el("div.k-zone", strip));
  rail.style.setProperty("--cw", `${CW}px`);
  rail.style.width = `${qs.length * CW}px`;
  const capEl = el("div.k-cap"), ctlEl = el("div.k-ctl"), noteEl = el("div.k-note");
  const subject = (B.subject || "수학").split(" (")[0];
  const sheet = el("div.k-sheet", el("div.k-sheet-head", el("b", keyOn ? `${subject} 정답 (선택형 ${qs[0]}~${qs.at(-1)}번)` : "관찰 기록 띠"), el("span", keyOn ? (M ? "스크랩한 정답표" : B.subject || "") : "")), rail, capEl, ctlEl);
  F.body.append(el("div.k-wrap", el("div.k-left", el("div.k-dvr", screenEl, deck), countEl), el("div.k-right", sheet, noteEl)));

  // ── 영상 ──
  // 지금 유리창의 밝기 (0~1). 켜진 동안은 1, 꺼진 바로 뒤에는 잔상이 조금 남는다.
  function glow(p) {
    for (let i = 0; i < total; i++) {
      const d = Math.round((p - starts[i]) * 1000);
      if (d < 0 || d >= B.bursts[i].n * CYCLE) continue;
      const ph = d % CYCLE;
      return ph < ON ? 1 : Math.max(0, 0.4 * (1 - (ph - ON) / 90));
    }
    return 0;
  }
  const state = () => ({ minute: B.from + pos / 60, playing, speed, flashing: glow(pos) === 1 });
  function paint() {
    if (!ctx) return;
    frameNo++;
    ctx.globalAlpha = 1;
    ctx.drawImage(back, 0, 0);
    const a = glow(pos);
    if (a > 0) tilt(ctx, (c) => flash(c, a));
    ctx.drawImage(noise[frameNo % noise.length], -((frameNo * 37) % 16), -((frameNo * 53) % 16), VW + 16, VH + 16);
    // 화면을 타고 내려가는 흐린 띠
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    ctx.fillRect(0, ((frameNo * 3) % (VH + 120)) - 60, VW, 34);
    ctx.drawImage(over, 0, 0);
  }
  const text = (node, s) => {
    if (node.textContent !== s) node.textContent = s;
  };
  // 화면 위의 글자, 재생 띠, 단추들을 지금 상태에 맞춘다
  function sync() {
    const whole = Math.floor(pos + 1e-6), m = B.from + Math.floor(whole / 60);
    text(timeEl, `${dayOf(m)} ${hhmm(m)}:${String(whole % 60).padStart(2, "0")}`);
    text(modeEl, pos >= dur ? "■ 녹화 끝" : !playing ? "∥ 정지" : speed > 1 ? `▶▶ ×${speed}` : "▶ 재생");
    text(playLabel, playing ? "∥ 정지" : "▶ 재생");
    screenEl.classList.toggle("paused", !playing);
    speedBtns.forEach((b, i) => {
      b.classList.toggle("on", SPEEDS[i] === speed);
      b.setAttribute("aria-pressed", String(SPEEDS[i] === speed));
    });
    const pct = `${((pos / dur) * 100).toFixed(2)}%`;
    fillEl.style.width = pct;
    knobEl.style.left = pct;
    scrub.setAttribute("aria-valuenow", String(whole));
    scrub.setAttribute("aria-valuetext", timeEl.textContent);
    // 숫자는 방금 지나간 번쩍임 하나에 적힌다. 어느 것에 적히는지 늘 보여 준다.
    const near = locked() ? -1 : nearBurst();
    text(nowEl, near >= 0 ? `지금 입력하면 ${hhmm(B.bursts[near].at)} 기록으로 저장됩니다.` : "깜빡임을 본 직후 입력하세요. 아래 띠의 칸을 클릭해 수정할 수도 있습니다.");
    nowEl.classList.toggle("on", near >= 0);
  }
  // 영상 속 시간으로 sec초 나아간다. 빨리 돌리던 중에 번쩍임이 다가오면 그 앞에서 제 빠르기로 돌아온다.
  function advance(sec) {
    let to = pos + sec;
    if (speed > 1) {
      const i = starts.findIndex((s) => s >= pos && s - LEAD < to);
      if (i >= 0) {
        to = Math.max(pos, starts[i] - LEAD);
        speed = 1;
        if (M) resumeAt = starts[i] + (B.bursts[i].n * CYCLE) / 1000 + 2.5;
        if (!told && !locked()) F.slip(M ? "화면에서 깜빡임이 감지되어 1배속으로 전환됩니다." : "유리창에 불빛이 비칩니다. 1배속으로 확인하세요.");
        told = true;
      }
    } else if (resumeAt != null && cruise > 1 && to >= resumeAt) {
      to = resumeAt; // 번쩍임이 지나갔다. 고른 빠르기로 돌아간다.
      resumeAt = null;
      speed = cruise;
    }
    let fresh = false;
    if (speed === 1) {
      starts.forEach((s, i) => {
        if (pos > s || s >= to || known.has(i)) return;
        known.add(i);
        fresh = true;
      });
    }
    pos = Math.min(dur, to);
    if (pos >= dur) playing = false;
    if (fresh) draw();
  }
  function loop(now) {
    raf = 0;
    if (!alive || !playing) return;
    if (!F.layer.isConnected) return void (playing = false); // 덮지 않고 치워진 경우
    advance(Math.min(0.1, Math.max(0, (now - last) / 1000)) * speed);
    last = now;
    paint();
    sync();
    if (playing) raf = requestAnimationFrame(loop);
  }
  function run() {
    if (!alive || !playing || raf) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function setSpeed(s) {
    if (!SPEEDS.includes(s)) return false;
    speed = cruise = s;
    resumeAt = null;
    sync();
    return true;
  }
  function play(s) {
    if (s != null && !setSpeed(s)) return state();
    if (pos >= dur) pos = 0;
    playing = true;
    paint();
    sync();
    run();
    return state();
  }
  function pause() {
    playing = false;
    paint();
    sync();
    return state();
  }
  const toggle = () => (playing ? pause() : play());
  function seekTo(sec) {
    pos = Math.max(0, Math.min(dur, Number(sec) || 0));
    if (resumeAt != null) { // 느리게 돌던 대목을 벗어났다. 고른 빠르기로 돌아간다 (그대로 두면 다음 걸음에 그 대목 끝으로 끌려간다)
      resumeAt = null;
      speed = cruise;
    }
    paint();
    sync();
    return state();
  }
  const seek = (minute) => seekTo((minute - B.from) * 60);
  const jump = (sec) => seekTo(pos + sec);
  function tick(sec = 1) {
    advance(Math.max(0, Number(sec) || 0));
    paint();
    sync();
    return state();
  }
  // 재생 띠를 누르거나 끌어서 옮긴다
  const scrubTo = (e) => {
    const r = scrub.getBoundingClientRect();
    seekTo(((e.clientX - r.left) / (r.width || 1)) * dur);
  };
  scrub.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    try {
      scrub.setPointerCapture(e.pointerId);
    } catch { /* 잡지 못해도 누른 자리로는 간다 */ }
    scrubbing = true;
    scrubTo(e);
  });
  scrub.addEventListener("pointermove", (e) => scrubbing && scrubTo(e));
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) scrub.addEventListener(t, () => (scrubbing = false));

  // ── 띠 ──
  // 지금 막 지나간(또는 지나가고 있는) 번쩍임. 없으면 -1.
  function nearBurst() {
    for (let i = total - 1; i >= 0; i--) if (starts[i] <= pos && pos <= ends[i] + NEAR) return i;
    return -1;
  }
  function stamp(i, n) {
    if (locked() || !blinkStamp(def, st, id, i, n)) return false;
    if (n) {
      known.add(i);
      popped = i;
    }
    sfx.type?.();
    save();
    draw();
    return true;
  }
  // 방금 본 번쩍임을 n번으로 찍는다
  function stampNow(n) {
    if (locked()) return false;
    const i = nearBurst();
    if (i < 0) {
      F.slip(M ? "현재 구간에는 기록할 깜빡임이 없습니다." : "현재 구간에는 셀 깜빡임이 없습니다. 깜빡임을 본 직후 입력하세요.");
      return false;
    }
    const had = blinkView(def, st, id).cells[i]?.n != null;
    lastNote = had ? `${hhmm(B.bursts[i].at)} 기록을 ${n}회로 수정했습니다.` : `${hhmm(B.bursts[i].at)} 깜빡임을 ${n}회로 기록했습니다.`;
    return stamp(i, n);
  }
  function slide(q) {
    if (!canSlide() || !blinkSlide(def, st, id, q)) return false;
    sfx.paper?.();
    save();
    draw();
    return true;
  }
  // 띠를 한 칸 민다 (아직 대지 않았으면 끝에 댄다)
  function nudge(dir) {
    const v = blinkView(def, st, id);
    if (v.done || !keyOn) return false;
    const k = v.offset == null ? (dir < 0 ? v.slots.length - 1 : 0) : v.slots.indexOf(v.offset) + Math.sign(dir);
    return k >= 0 && k < v.slots.length ? slide(v.slots[k]) : false;
  }
  function odd(i) {
    if (M || locked() || !blinkOdd(def, st, id, i)) return false;
    tool = false;
    sfx.pencil?.(0.22);
    save();
    draw();
    return true;
  }
  function setTool(on) {
    if (M || locked()) return false;
    tool = Boolean(on);
    draw();
    return tool;
  }
  function submit() {
    const res = blinkSubmit(def, st, id);
    if (res.memo) { // 찍은 것을 내 메모로 옮겨 적는다. 맞는지는 아무도 말하지 않는다.
      lastNote = "";
      F.noted(res.text);
      draw();
      return res;
    }
    if (!res.ok) {
      F.miss(res);
      strip.animate?.([{ translate: "0 0" }, { translate: "-5px 0" }, { translate: "4px 0" }, { translate: "-3px 0" }, { translate: "2px 0" }, { translate: "0 0" }], { duration: 350 });
      draw();
      return res;
    }
    tool = false;
    lastNote = "";
    F.gain(res, `번쩍임은 ${B.every}분마다 왔다. ${B.first}번부터 ${B.first + total - 1}번까지, 정답 번호만큼.`);
    draw();
    return res;
  }
  // 띠의 칸을 누른다: 색연필을 들었으면 그 칸을 짚고, 아니면 찍은 숫자를 고친다 (1 → … → 5 → 지움)
  function cellClick(i, e) {
    if (swallow) return;
    const v = blinkView(def, st, id);
    if (v.done) return;
    if (!M && (tool || e?.shiftKey)) {
      if (v.offset == null) return void F.slip("띠를 먼저 정답표 아래에 대어 본다.");
      return void odd(i);
    }
    const n = v.cells[i].n;
    if (n == null && !known.has(i)) return void F.slip(M ? "영상에서 아직 확인하지 못한 구간입니다." : "아직 확인하지 못한 깜빡임입니다. 영상에서 찾아 기록하세요.");
    stamp(i, n == null ? 1 : n >= 5 ? 0 : n + 1);
  }
  // 띠를 잡아 옆으로 끈다. 놓으면 가까운 칸에 붙는다. (화면이 통째로 커지거나 줄어도 맞도록 비율로 잰다)
  const cellAt = (e) => {
    const r = rail.getBoundingClientRect();
    return ((e.clientX - r.left) / (r.width || 1)) * qs.length;
  };
  function endDrag() {
    const d = drag;
    drag = null;
    if (!d?.moved) return;
    strip.classList.remove("drag");
    swallow = true;
    setTimeout(() => (swallow = false), 0);
    if (!slide(qs[Math.round(d.left)])) draw();
  }
  strip.addEventListener("pointerdown", (e) => {
    if (e.button || !canSlide()) return;
    drag = { x: e.clientX, grab: cellAt(e) - leftCells, left: leftCells, moved: false };
  });
  F.layer.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (e.pointerType === "mouse" && !e.buttons) return endDrag();
    if (!drag.moved && Math.abs(e.clientX - drag.x) < 6) return;
    drag.moved = true;
    drag.left = Math.max(0, Math.min(maxLeft, cellAt(e) - drag.grab));
    strip.classList.add("drag");
    strip.style.left = `${(drag.left * CW).toFixed(1)}px`;
  });
  F.layer.addEventListener("pointerup", endDrag);
  F.layer.addEventListener("pointercancel", endDrag);

  // ── 종이 쪽을 규칙이 보여 주는 대로 다시 그린다 ──
  function draw() {
    const v = blinkView(def, st, id);
    // 읽어 낸 뒤에는 읽어 낸 그대로 놓아 둔다
    const cells = v.done ? B.bursts.map((b, i) => ({ i, at: b.at, n: b.n, q: B.first + i, key: B.key[B.first + i], match: b.n === B.key[B.first + i], odd: i === B.find.odd })) : v.cells;
    const offset = v.done ? B.first : v.offset, placed = offset != null;
    const matches = v.done ? cells.filter((c) => c.match).length : v.matches, stamped = v.done ? total : v.stamped;
    const marked = cells.find((c) => c.odd);
    if (v.done) tool = false;
    leftCells = placed ? Math.max(0, qs.indexOf(offset)) : Math.floor(maxLeft / 2);

    put(keyEl, keyOn ? qs.map((q) => el(`div.k-key${placed && q >= offset && q < offset + total ? ".on" : ""}`, el("small", String(q)), el("b", CIRCLED[B.key[q]]))) : null);
    // 끌고 있는 동안에 다시 그려져도(영상이 돌다가 번쩍임을 지나면) 띠는 손에 들린 채로 둔다
    strip.className = `k-strip${placed ? "" : " loose"}${tool ? " pick" : ""}${v.done ? " done" : ""}${drag?.moved ? " drag" : ""}`;
    strip.style.left = `${((drag?.moved ? drag.left : leftCells) * CW).toFixed(1)}px`;
    put(strip, cells.map((c) => {
      const has = c.n != null, shown = has || v.done || known.has(c.i);
      const say = `${ord(c.i)} 칸. ${shown ? hhmm(c.at) : "미확인"}. ${has ? `${c.n}회` : "비어 있음"}.${c.odd ? " 어긋난 칸으로 표시됨." : ""}`;
      const tip = v.done ? null : tool ? "이 칸을 어긋난 칸으로 표시" : has ? "클릭하면 숫자를 변경합니다 (5 다음은 삭제)" : shown ? "클릭하여 기록" : M ? "아직 확인하지 못한 구간" : "아직 확인하지 못한 깜빡임";
      return el(`button.k-cell${has ? ".has" : shown ? ".seen" : ".blank"}${c.odd ? ".odd" : ""}${popped === c.i ? ".pop" : ""}`,
        { type: "button", "data-i": String(c.i), "aria-label": say, title: tip, onclick: (e) => cellClick(c.i, e) },
        el("time", shown ? hhmm(c.at) : ""), el("b", has ? String(c.n) : ""), el("i", placed && c.match ? "✓" : ""),
        c.odd ? pencilRing(CW, 34, `odd${c.i}`) : null);
    }));
    popped = null;

    put(capEl, el("h5", M ? "관찰 기록 띠" : "깜빡임 기록 띠"),
      M ? (keyOn ? el(`p.k-match${placed ? "" : ".none"}`, placed ? `${offset}번부터 ${offset + total - 1}번 위치에 맞춰 두었습니다` : "띠를 좌우로 밀어 정답표와 비교할 수 있습니다") : null)
        : placed ? el("p.k-match", "현재 위치에서 ", el("b", String(matches)), "칸 일치", el("small", `${offset}번부터 ${offset + total - 1}번까지`))
        : el("p.k-match.none", "띠를 정답표 아래에 맞춰 보세요"));
    const at = placed ? v.slots.indexOf(offset) : -1;
    put(ctlEl,
      !keyOn ? null : el("div.k-slide",
        el("button.k-arrow", { type: "button", "aria-label": "띠를 왼쪽으로 한 칸 이동", disabled: v.done || at === 0 || null, onclick: () => nudge(-1) }, "◀"),
        el("span", "띠 이동", el("kbd", "←"), el("kbd", "→")),
        el("button.k-arrow", { type: "button", "aria-label": "띠를 오른쪽으로 한 칸 이동", disabled: v.done || at === v.slots.length - 1 || null, onclick: () => nudge(1) }, "▶")),
      M || v.done ? null : el(`button.k-tool${tool ? ".on" : ""}`, { type: "button", "aria-pressed": String(tool), title: "클릭 후 띠의 칸을 선택하세요 (Shift+클릭 가능)", onclick: () => setTool(!tool) }, el("i"), tool ? "어긋난 칸 선택" : "어긋난 칸 표시"),
      M ? el("button.l-submit.k-submit", { type: "button", disabled: !stamped && !v.noted ? true : null, onclick: () => submit() }, stamped || !v.noted ? "기록한 내용 수첩에 저장" : "저장된 메모 삭제")
        : v.done ? el("span.k-done", "카드로 저장됨") : el("button.l-submit.k-submit", { type: "button", onclick: () => submit() }, "기록 저장"));

    put(marksEl, cells.map((c) => (c.n != null || known.has(c.i) ? el(`i.k-mark${c.n != null ? "" : ".seen"}`, { style: { left: `${((starts[c.i] / dur) * 100).toFixed(2)}%` } }) : null)));
    for (const b of stampBtns) b.disabled = v.done;
    text(lastEl, v.done ? "분석이 끝났습니다. 영상은 다시 재생할 수 있습니다." : lastNote || (stamped ? `지금까지 ${stamped}칸을 기록했습니다.` : "아직 기록한 내용이 없습니다."));

    if (M) {
      put(noteEl,
        el("div", el("h5", "자료 안내"), el("p.l-ask", B.prompt)),
        el("div", el("h5", "기록 현황"), el("ul.k-so",
          el("li", el("span", "기록한 칸"), el("b", `${stamped}/${total}`)),
          keyOn ? el("li", el("span", "정렬 위치"), el("b", placed ? `${offset}번부터` : "미정렬")) : null)),
        v.noted ? el("div", el("h5", "수첩에 저장된 메모"), el("p.l-ask", v.noted)) : null);
      F.clock();
      return;
    }
    put(noteEl,
      el("div", el("h5", "찾을 것"), el("p.l-ask", B.prompt)),
      el("div", el("h5", "지금까지"), el("ul.k-so",
        el("li", el("span", "찍은 번쩍임"), el("b", `${stamped}/${total}`)),
        el("li", el("span", "띠의 자리"), el("b", placed ? `${offset}번부터` : "아직")),
        el("li", el("span", "짚은 칸"), el("b", marked ? `${hhmm(marked.at)}의 칸` : "없다")))),
      v.done ? el("p.k-read", `번쩍임은 ${B.every}분마다 왔다. ${B.first}번부터 ${B.first + total - 1}번까지, 정답 번호만큼. ${ord(B.find.odd)} 칸만 다르다.`) : null,
      el("p.l-dim.l-rule", "틀려도 시간은 들지 않는다. 까닭만 듣는다."));
    F.clock();
  }

  // ── 자판: Space 돌리기/멈추기, ← → 띠 밀기, 1~5 찍기 (Esc · Tab · B는 틀이 맡는다) ──
  F.onKey = (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      // 단추에 초점이 남아 있으면 Space가 그 단추까지 누른다
      if (document.activeElement instanceof HTMLElement && F.layer.contains(document.activeElement)) document.activeElement.blur();
      toggle();
    } else if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      e.preventDefault();
      nudge(e.code === "ArrowLeft" ? -1 : 1);
    } else {
      const m = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
      if (m) stampNow(Number(m[1]));
    }
  };
  F.onEsc = () => {
    if (!tool) return false;
    setTool(false);
    return true;
  };
  // 덮으면 영상도 멈춘다
  F.promise.then(() => {
    alive = false;
    playing = false;
    drag = null;
    cancelAnimationFrame(raf);
  });

  draw();
  paint();
  sync();
  return Object.assign(F.promise, {
    api: {
      seek, play, pause, toggle, tick, jump, speed: setSpeed, state,
      stamp, stampNow, slide, nudge, odd, tool: setTool, submit,
      close: F.close, view: () => blinkView(def, st, id), el: F.layer,
    },
  });
}
