// 가려진 한 줄 — 흐린 정지 화면에서 문제지 위에 놓인 것을 찾고, 받아 둔 문제지의 같은 줄에 펜을 놓아 본다.
//   왼쪽: 돔 카메라가 내려다본 책상. 그림 파일 없이 그린다. 마우스를 올리면 그 자리가 커져 보인다.
//   오른쪽: 수험생이 찍어 보낸 문제지. 사인펜을 끌어다 한 줄 위에 놓는다.
// 이 화면의 '아하': 카메라에는 그 줄이 보이지 않았다. 무엇이 답인지는 records.js가 판정한다.
import { el } from "./hud.js";
import { makeFrame, put, hash, pencilRing, dayOf, hhmm } from "./probe.js";
import { stillView, stillSpot, stillCover } from "./records.js";
import { sfx } from "./sfx.js";

const SW = 800, SH = 560; // 정지 화면의 크기(화소). 자료의 자리는 모두 0~1로 적혀 있다.
const ZS = 2, MAG = 2.4, LENS = 190, LP = 380; // 키워 보기: 두 배로 그려 둔 덜 흐린 그림에서 둥글게 오려 2.4배로 보인다
const PEN_W = 420; // 오른쪽 사인펜의 길이 (CSS의 .g-pen과 같다)
const BASE = { blur: 3.2, wash: 0.2, noise: 26, lines: 0.11 }; // 화면에 보이는 그림
const SHARP = { blur: 1, wash: 0.12, noise: 15, lines: 0.06 }; // 키워 볼 때 쓰는 그림
const ORD = ["첫", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
const CLOSING = "카메라에는 그 줄이 보이지 않았다. 이 줄을 빼면 답이 어떻게 되는지는 수학 강사에게 묻는다.";

const rad = (d) => (d * Math.PI) / 180;
const pct = (v) => `${(v * 100).toFixed(3)}%`;
const gray = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
// 받침이 있으면 "이", 없으면 "가"
const iGa = (w) => {
  const c = w.charCodeAt(w.length - 1) - 0xac00;
  return c >= 0 && c <= 11171 && c % 28 === 0 ? "가" : "이";
};
// 같은 이름에는 늘 같은 수열 (잡음과 나뭇결이 열 때마다 같아야 한다)
function rng(seed) {
  let a = Math.floor(hash(seed) * 4294967296) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── 자리 ──
// 0~1로 적힌 네모를 화소로: 가운데, 너비, 높이, 기울기(시계 방향)
const boxOf = (z) => ({ cx: (z.x + z.w / 2) * SW, cy: (z.y + z.h / 2) * SH, w: z.w * SW, h: z.h * SH, a: rad(z.rot || 0) });
// 그림 위의 한 점을 네모의 제 좌표로 (네모의 가운데가 원점)
function toLocal(b, x, y) {
  const dx = x - b.cx, dy = y - b.cy, c = Math.cos(b.a), s = Math.sin(b.a);
  return [dx * c + dy * s, -dx * s + dy * c];
}
// 짚은 자리에 놓인 것. 겹쳐 있으면 작은 것이 위에 있다. 문제지 자체는 짚을 것이 아니다.
function zoneAt(S, fx, fy) {
  if (fx == null || fy == null || !(fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1)) return null;
  let best = null;
  for (const z of S.zones) {
    const b = boxOf(z), [lx, ly] = toLocal(b, fx * SW, fy * SH);
    if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2 && (!best || z.w * z.h < best.w * best.h)) best = z;
  }
  if (best) return best.id;
  // 놓인 것이 없는 자리라도 문제지 위이면 문제지를 짚은 것이다
  if (S.paper && S.paperNote) {
    const b = boxOf(S.paper), [lx, ly] = toLocal(b, fx * SW, fy * SH);
    if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2) return "paper";
  }
  return null;
}
// 문제지의 줄마다의 높이 (문제지의 제 좌표, 가운데가 0). 줄 위에 놓인 것(line이 적힌 것)의 가운데에 그 줄을 맞춘다.
function lineYs(S) {
  const P = boxOf(S.paper), n = S.sheet.lines.length, pitch = (P.h * 0.64) / Math.max(1, n - 1);
  const plain = -P.h / 2 + P.h * 0.2, ref = S.zones.find((z) => Number.isInteger(z.line));
  let y0 = plain;
  if (ref) {
    const b = boxOf(ref);
    y0 = toLocal(P, b.cx, b.cy)[1] - ref.line * pitch;
    if (y0 < -P.h / 2 + 10 || y0 + (n - 1) * pitch > P.h / 2 - 10) y0 = plain; // 자료가 어긋나 있으면 고르게 편다
  }
  return S.sheet.lines.map((_, i) => y0 + i * pitch);
}

// ── 그림 ──
const makeCanvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
function rr(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
}
const shadow = (c, w, h, d = 5) => {
  c.fillStyle = gray(0, 0.26);
  c.fillRect(-w / 2 + d, -h / 2 + d * 1.4, w, h);
};
// 놓인 것마다의 모습. 좌표는 제 네모의 가운데가 원점이다.
const PAINT = {
  // 컴퓨터용 사인펜: 가늘고 어두운 막대. 뚜껑 쪽이 조금 밝다.
  pen(c, w, h) {
    const t = Math.max(7, h * 0.5), x = -w / 2, e = x + w * 0.95;
    c.fillStyle = gray(0, 0.22);
    rr(c, x + 2, -t / 2 + 3, w, t, t / 2);
    c.fill();
    c.fillStyle = gray(66);
    rr(c, x, -t / 2, w * 0.95, t, t / 2);
    c.fill();
    c.beginPath(); // 촉 쪽으로 가늘어진다
    c.moveTo(e - 2, -t / 2);
    c.lineTo(x + w, -t * 0.15);
    c.lineTo(x + w, t * 0.15);
    c.lineTo(e - 2, t / 2);
    c.fill();
    c.fillStyle = gray(205, 0.36); // 몸통의 글씨 띠
    c.fillRect(x + w * 0.36, -t / 2 + 2.2, w * 0.22, Math.max(1, t - 4.4));
    c.fillStyle = gray(90);
    rr(c, x, -t / 2 - 0.6, w * 0.25, t + 1.2, t / 2);
    c.fill();
    c.fillStyle = gray(130); // 뚜껑의 클립
    c.fillRect(x + w * 0.035, -t / 2 + 1.6, w * 0.17, 1.8);
  },
  eraser(c, w, h) {
    shadow(c, w, h, 3);
    c.fillStyle = gray(216);
    rr(c, -w / 2, -h / 2, w, h, 3);
    c.fill();
    c.fillStyle = gray(126);
    c.fillRect(-w / 2 + w * 0.28, -h / 2, w * 0.52, h);
  },
  // 답안지: 옅은 종이에 칸의 줄이 희미하게 보인다
  omr(c, w, h, r) {
    shadow(c, w, h);
    c.fillStyle = gray(198);
    c.fillRect(-w / 2, -h / 2, w, h);
    c.fillStyle = gray(90, 0.42);
    c.fillRect(-w / 2, -h / 2, w, h * 0.07);
    const cols = 11, rows = 16, gx = (w * 0.84) / cols, gy = (h * 0.8) / rows;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const on = r() < 0.17;
        if (i % 6 === 5) continue;
        c.fillStyle = on ? gray(46, 0.7) : gray(120, 0.26);
        c.beginPath();
        c.ellipse(-w * 0.42 + (i + 0.5) * gx, -h * 0.36 + (j + 0.5) * gy, gx * 0.22, gy * 0.32, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
  },
  // 손: 어둡고 둥근 덩어리. 소매가 오른쪽 아래로 빠진다.
  hand(c, w, h) {
    c.save();
    c.rotate(0.62);
    c.fillStyle = gray(78);
    rr(c, w * 0.08, -h * 0.2, w * 0.46, h * 0.44, 8);
    c.fill();
    c.restore();
    c.fillStyle = gray(52);
    c.beginPath();
    c.ellipse(-w * 0.02, h * 0.04, w * 0.32, h * 0.32, -0.5, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.ellipse(-w * 0.36 + i * w * 0.13, -h * 0.2 - i * h * 0.05, w * 0.07, h * 0.17, -0.35, 0, Math.PI * 2);
      c.fill();
    }
  },
  ticket(c, w, h) {
    shadow(c, w, h, 3);
    c.fillStyle = gray(184);
    rr(c, -w / 2, -h / 2, w, h, 2);
    c.fill();
    c.fillStyle = gray(96, 0.8);
    c.fillRect(-w / 2 + w * 0.07, -h / 2 + h * 0.16, w * 0.2, h * 0.68);
    c.fillStyle = gray(70, 0.5);
    for (let i = 0; i < 3; i++) c.fillRect(-w / 2 + w * 0.34, -h / 2 + h * (0.2 + i * 0.25), w * (0.52 - i * 0.1), h * 0.1);
  },
};
const blob = (c, w, h) => {
  c.fillStyle = gray(84, 0.85);
  rr(c, -w / 2, -h / 2, w, h, Math.min(w, h) / 3);
  c.fill();
};
// 흐려지기 전의 장면 (800 x 560의 좌표로 그린다. 크게 그릴 때는 부르는 쪽에서 배율을 건다)
function paintScene(c, S, seed) {
  const r = rng(`${seed}:scene`), P = boxOf(S.paper), lines = S.sheet.lines, n = lines.length, ys = lineYs(S);
  const turn = (b, fn) => {
    c.save();
    c.translate(b.cx, b.cy);
    c.rotate(b.a);
    fn(b.w, b.h);
    c.restore();
  };
  // 교실 바닥, 책상 상판, 나뭇결, 연필 홈
  c.fillStyle = gray(30);
  c.fillRect(0, 0, SW, SH);
  const dx = SW * 0.03, dy = SH * 0.045, dw = SW * 0.94, dh = SH * 0.91, wood = c.createLinearGradient(0, dy, 0, dy + dh);
  wood.addColorStop(0, gray(126));
  wood.addColorStop(1, gray(104));
  c.fillStyle = wood;
  rr(c, dx, dy, dw, dh, 16);
  c.fill();
  c.save();
  rr(c, dx, dy, dw, dh, 16);
  c.clip();
  for (let i = 0; i < 90; i++) {
    const y = dy + r() * dh, x = dx + r() * dw - 80, w = 80 + r() * 380;
    c.fillStyle = gray(r() < 0.55 ? 0 : 255, 0.025 + r() * 0.045);
    c.fillRect(x, y, w, 1 + r() * 2.2);
  }
  c.restore();
  c.fillStyle = gray(0, 0.14);
  rr(c, SW * 0.27, dy + 12, SW * 0.46, 8, 4);
  c.fill();

  // 문제지: 옅은 종이, 문제 번호의 얼룩, 줄마다 회색 띠 하나
  turn(P, (w, h) => {
    shadow(c, w, h, 6);
    c.fillStyle = gray(205);
    c.fillRect(-w / 2, -h / 2, w, h);
    const x0 = -w / 2 + w * 0.1, usable = w * 0.8, th = 7, pitch = n > 1 ? ys[1] - ys[0] : h * 0.16;
    const longest = Math.max(1, ...lines.map((l) => l.text.length));
    if (n > 2) { // 조건을 두른 상자
      c.strokeStyle = gray(40, 0.34);
      c.lineWidth = 1.2;
      c.strokeRect(x0 + w * 0.01, ys[1] - pitch * 0.46, usable - w * 0.02, ys[n - 2] - ys[1] + pitch * 0.92);
    }
    lines.forEach((ln, i) => {
      const y = ys[i], inBox = n > 2 && i > 0 && i < n - 1;
      const groups = ln.text.trim().split(/\s{2,}/);
      if (i === n - 1 && groups.length > 1) { // 선택지: 고르게 벌어진 다섯 덩이
        groups.forEach((_, k) => {
          const gx = x0 + (usable / groups.length) * k;
          c.fillStyle = gray(38, 0.6);
          c.beginPath();
          c.arc(gx + 5, y, 4.4, 0, Math.PI * 2);
          c.fill();
          c.fillRect(gx + 13, y - th / 2, 9 + r() * 6, th);
        });
        return;
      }
      let x = x0 + (inBox ? w * 0.055 : i === 0 ? w * 0.1 : 0);
      const end = x + Math.max(0.2, ln.text.length / longest) * (usable - (inBox ? w * 0.11 : i === 0 ? w * 0.1 : 0));
      while (x < end - 4) { // 낱말만 한 토막들이 이어져 한 줄로 보인다
        const cw = Math.min(end - x, 7 + r() * 15);
        c.fillStyle = gray(38, 0.52 + r() * 0.18);
        c.fillRect(x, y - th / 2, cw, th);
        x += cw + 3.5 + r() * 3.5;
      }
    });
    c.fillStyle = gray(24, 0.82);
    rr(c, x0 - w * 0.025, ys[0] - 10, w * 0.095, 18, 4);
    c.fill();
  });

  // 놓인 것들: 큰 것부터 (작은 것이 위에 온다)
  for (const z of [...S.zones].sort((a, b) => b.w * b.h - a.w * a.h)) turn(boxOf(z), (w, h) => (PAINT[z.id] || blob)(c, w, h, rng(`${seed}:${z.id}`)));
}
// 흐리게 옮겨 그린다. filter가 없는 브라우저에서는 줄였다가 늘려서 흐린다.
function blurInto(c, src, px) {
  if (px < 0.05) return void c.drawImage(src, 0, 0);
  if (typeof c.filter === "string") {
    c.filter = `blur(${px.toFixed(2)}px)`;
    c.drawImage(src, 0, 0);
    c.filter = "none";
    return;
  }
  const k = Math.max(1, px * 1.6), small = makeCanvas(Math.max(1, Math.round(src.width / k)), Math.max(1, Math.round(src.height / k)));
  small.getContext("2d").drawImage(src, 0, 0, small.width, small.height);
  c.imageSmoothingEnabled = true;
  c.drawImage(small, 0, 0, src.width, src.height);
}
// 야간 모드의 녹화 화면으로: 흐림, 눌린 명암, 가운데만 밝히는 적외선 등, 잡음, 주사선
function develop(src, z, o, seed) {
  const w = src.width, h = src.height, cv = makeCanvas(w, h), c = cv.getContext?.("2d");
  if (!c) return cv;
  c.fillStyle = gray(30);
  c.fillRect(0, 0, w, h);
  blurInto(c, src, o.blur * z);
  c.fillStyle = gray(118, o.wash);
  c.fillRect(0, 0, w, h);
  const lamp = c.createRadialGradient(w * 0.47, h * 0.45, h * 0.12, w * 0.5, h * 0.5, h * 0.98);
  lamp.addColorStop(0, gray(255, 0.08));
  lamp.addColorStop(0.4, gray(128, 0));
  lamp.addColorStop(1, gray(0, 0.62));
  c.fillStyle = lamp;
  c.fillRect(0, 0, w, h);
  const img = c.getImageData(0, 0, w, h), d = img.data, r = rng(`${seed}:noise:${z}`);
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = d[i] + (r() - 0.5) * o.noise;
  c.putImageData(img, 0, 0);
  c.fillStyle = gray(0, o.lines);
  for (let y = 0; y < h; y += 3 * z) c.fillRect(0, y, w, z);
  return cv;
}
function shoot(S, seed, z, o) {
  const raw = makeCanvas(SW * z, SH * z), c = raw.getContext?.("2d");
  if (!c) return raw;
  c.scale(z, z);
  paintScene(c, S, seed);
  return develop(raw, z, o, seed);
}

// ── 인쇄된 문제 ──
// 홀로 선 로마자 한 글자는 수식의 글자다: 기울인다
const mathText = (text) => text.split(/(?<![A-Za-z])([a-z])(?![A-Za-z])/).map((s, i) => (i % 2 ? el("i", s) : s));
function printed(kind, text) {
  if (kind === "stem") {
    const m = /^(\d+)\.\s*(.*?)\s*(\[[^\]]*\])?$/.exec(text);
    if (m) return [el("b", `${m[1]}.`), el("span", mathText(m[2])), m[3] ? el("small", m[3]) : null];
  }
  if (kind === "opts") {
    const parts = text.trim().split(/\s{2,}/);
    if (parts.length > 1) return parts.map((p) => el("span", el("i", p.slice(0, 1)), p.slice(1).trim()));
  }
  return el("span", mathText(text));
}

export function openStill({ root, def, st, id, save = () => {}, spent = 0 }) {
  const S = def.records.stills[id];
  const F = makeFrame({ root, kind: "still", title: S.title, sub: S.source, prompt: S.prompt, def, st, save, spent });
  const view = () => stillView(def, st, id);
  const M = Boolean(S.memo); // 채점하지 않는 화면: 짚은 것이 무엇인지만 말하고, 펜은 어느 줄에든 놓아 볼 수 있다
  let placed = null, bad = null, drag = null, ring = null, sharp = null, capFor = null, seen = null;

  // ── 왼쪽: 정지 화면 ──
  const stillCv = shoot(S, id, 1, BASE);
  stillCv.className = "g-still";
  const lensCv = makeCanvas(LP, LP), lensCtx = lensCv.getContext?.("2d");
  const lens = el("div.g-lens", lensCv, el("em", `×${MAG}`));
  const cam = /(\d+)\s*시험실/.exec(S.title)?.[1], sec = /\d{1,2}:\d{2}:(\d{2})/.exec(S.source || "")?.[1] || "00";
  const screen = el("div.g-screen", stillCv,
    el("span.g-osd.tl", `CAM ${cam || "--"}  ${dayOf(S.at)} ${hhmm(S.at)}:${sec}  NIGHT`), el("span.g-osd.tr", "■ 정지"), lens);
  const cap = el("div.g-cap");
  const left = el("div.g-left", el("h5.g-h", "정지 화면"),
    el("div.g-mon", screen, el("div.g-mon-foot", el("span", el("i.g-lamp"), "녹화 정지 화면"), el("span", "확대 보기 — 마우스를 올려 확대 · 클릭하여 선택"))), cap);

  // ── 오른쪽: 받아 둔 문제지 ──
  const card = def.evidence?.[S.sheet.card];
  const pen = el("div.g-pen", el("i.g-pen-cap"), el("span", "컴퓨터용 사인펜"), el("i.g-pen-tip"));
  const tray = el("div.g-tray", { onclick: () => placed != null && !view().done && place(null) }, el("small", M ? "컴퓨터용 사인펜 — 드래그하거나 원하는 줄을 클릭해 올려놓을 수 있습니다." : "컴퓨터용 사인펜 — 드래그하거나 줄을 클릭해 올려놓으세요."));
  const paper = el("div.g-paper");
  const head = el("div.g-head", el("i", "사진"), el("span", card?.text || "받아 둔 문제지의 사진"));
  const sheet = el("div.g-sheet");
  const noteEl = el("div.g-note");
  const actEl = el("div.g-act");
  const rightHead = el("h5.g-h", card?.title || "받아 둔 문제지");
  F.body.append(el("div.g-wrap", left, el("div.g-right", rightHead, sheet, el("div.g-foot", noteEl, actEl))));

  function draw() {
    const v = view(), found = v.found || v.done, live = found && v.sheet && !v.done, n = v.lines.length;
    if (M) placed = v.sheet ? v.cover : null;
    else if (v.done) placed = S.cover.line;
    else if (!v.sheet) placed = null;
    if (!found) bad = null;

    if (M) return drawMemo(v);
    // 왼쪽: 찾은 것에 붉은 색연필 (한 번만 두른다)
    const z = S.zones.find((x) => x.id === S.spot.need);
    if (found && z && !ring) {
      ring = el("div.g-ring", { style: { left: pct(z.x), top: pct(z.y), width: pct(z.w), height: pct(z.h), rotate: `${z.rot || 0}deg` } },
        pencilRing(Math.round(z.w * SW) + 30, Math.round(z.h * SH) + 22, `still:${id}`));
      screen.insertBefore(ring, lens);
    }
    if (capFor !== found) { // 화면 아래의 한 줄: 찾기 전에는 쓰는 법, 찾은 뒤에는 찾은 것 (바뀔 때만 다시 적는다)
      capFor = found;
      put(cap, found && z
        ? el("p.g-cap-found", `문제지 위에 ${z.label}${iGa(z.label)} 놓여 있다. `, Number.isInteger(z.line) ? el("b", `위에서부터 ${ORD[z.line] || z.line + 1} 번째 줄.`) : null)
        : el("p.g-cap-idle", "화면에 마우스를 올리면 그 자리가 커져 보인다. 문제지 위에 놓인 것을 찾아 누른다."));
    }

    // 오른쪽: 문제지가 없으면 빈 자리, 있으면 인쇄된 문제와 사인펜
    const none = !v.sheet && !v.done;
    sheet.className = `g-sheet${found ? "" : " off"}${live ? " live" : ""}${v.done ? " done" : ""}${none ? " none" : ""}`;
    if (none) {
      pen.remove();
      put(sheet, el("p.g-none", "맞춰 볼 문제지가 없다. 9번 자리의 수험생에게서 문제지를 받아야 한다."));
    } else {
      const rows = v.lines.map((ln, i) => {
        const kind = i === 0 ? "stem" : i === n - 1 ? "opts" : "cond", hit = v.done && ln.id === placed;
        return el(`div.g-line.${kind}${placed === ln.id ? ".on" : ""}${bad === ln.id ? ".bad" : ""}${hit ? ".hit" : ""}`, { "data-line": ln.id, onclick: () => !v.done && place(ln.id) },
          printed(kind, ln.text), hit ? pencilRing(482, 46, `cover:${id}`) : null);
      });
      put(paper, rows[0], n > 2 ? el("div.g-box", rows.slice(1, -1)) : null, n > 1 ? rows[n - 1] : null);
      put(sheet, head, tray, paper);
      (rows.find((x) => x.dataset.line === placed) || tray).append(pen);
    }

    const ask = v.done ? "사인펜이 가린 줄을 찾았다." : !found ? S.prompt : v.sheet ? "받아 둔 문제지의 같은 줄에 펜을 놓는다." : "맞춰 볼 문제지를 받아 온다.";
    put(noteEl, el("h5", "찾을 것"), el("p.l-ask", ask), el("p.l-dim.l-rule", "틀려도 시간은 들지 않는다. 까닭만 듣는다."));
    const on = v.lines.find((l) => l.id === placed);
    put(actEl, v.done
      ? [el("span.l-done", "카드로 저장됨"), el("p.g-state", el("b", on?.text || ""), " 사인펜이 이 줄을 덮고 있었습니다.")]
      : [el("button.l-submit.g-submit", { disabled: !(live && on) || null, onclick: () => cover() }, "이 줄이 가려졌습니다"),
        el("p.g-state", !found ? "먼저 정지 화면에서 문제지 위에 놓인 물건을 찾으세요." : !v.sheet ? "대조할 문제지가 없습니다."
          : on ? [el("b", on.text), " 펜을 이 줄 위에 올려놓았습니다. 다른 줄로 옮길 수 있습니다."] : "사인펜을 드래그해 줄 위에 올려놓으세요.")]);
    F.setPrompt(ask);
    F.clock();
  }

  // 채점하지 않는 화면: 방금 짚은 것에 색연필을 두르고 무엇인지 적는다. 받아 둔 문제지가 있으면 곁에 놓인다.
  function drawMemo(v) {
    const n = v.lines.length, z = seen && S.zones.find((x) => x.id === seen.zone);
    ring?.remove();
    ring = z ? el("div.g-ring", { style: { left: pct(z.x), top: pct(z.y), width: pct(z.w), height: pct(z.h), rotate: `${z.rot || 0}deg` } },
      pencilRing(Math.round(z.w * SW) + 30, Math.round(z.h * SH) + 22, `still:${id}:${z.id}`)) : null;
    if (ring) screen.insertBefore(ring, lens);
    put(cap, seen ? el("p.g-cap-found", seen.text) : el("p.g-cap-idle", "화면에 마우스를 올리면 해당 부분이 확대됩니다. 클릭하면 상세 내용을 확인할 수 있습니다."));
    rightHead.hidden = sheet.hidden = !v.sheet;
    sheet.className = `g-sheet${v.sheet ? " live" : " none"}`;
    if (!v.sheet) {
      pen.remove();
      put(sheet);
    } else {
      const rows = v.lines.map((ln, i) => {
        const kind = i === 0 ? "stem" : i === n - 1 ? "opts" : "cond";
        return el(`div.g-line.${kind}${placed === ln.id ? ".on" : ""}`, { "data-line": ln.id, onclick: () => place(ln.id) }, printed(kind, ln.text));
      });
      put(paper, rows[0], n > 2 ? el("div.g-box", rows.slice(1, -1)) : null, n > 1 ? rows[n - 1] : null);
      put(sheet, head, tray, paper);
      (rows.find((x) => x.dataset.line === placed) || tray).append(pen);
    }
    const on = v.lines.find((l) => l.id === placed);
    put(noteEl, el("h5", "자료 안내"), el("p.l-ask", S.prompt));
    put(actEl, !v.sheet ? null : el("p.g-state", on ? [el("b", on.text), " 펜을 이 줄 위에 올려놓았습니다. 수첩에 기록되었으며, 다른 줄로 옮기거나 치울 수 있습니다."] : "사인펜을 드래그하거나 줄을 클릭해 올려놓을 수 있습니다."));
    F.setPrompt(S.prompt);
    F.clock();
  }

  // ── 정지 화면을 본다, 짚는다 ──
  // 그 자리를 키워 본다 (null이면 거둔다). 마우스가 움직일 때만 다시 그린다.
  function look(fx = null, fy = null) {
    if (fx == null || fy == null || !(fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1)) return void lens.classList.remove("on");
    sharp ||= shoot(S, id, ZS, SHARP);
    const s = (LENS / MAG) * ZS;
    if (lensCtx) {
      lensCtx.fillStyle = gray(12);
      lensCtx.fillRect(0, 0, LP, LP);
      lensCtx.drawImage(sharp, fx * SW * ZS - s / 2, fy * SH * ZS - s / 2, s, s, 0, 0, LP, LP);
    }
    lens.style.left = pct(fx);
    lens.style.top = pct(fy);
    lens.classList.add("on");
  }
  function spot(zoneId = null) {
    if (view().done) return { ok: false, kind: "dup", text: "이미 카드로 만든 것이다." };
    const res = stillSpot(def, st, id, zoneId);
    if (res.memo) {
      seen = { zone: res.zone, text: res.text };
      sfx.pencil?.(0.3);
      draw();
      return res;
    }
    if (!res.ok) {
      if (res.kind === "miss") F.miss(res);
      else F.slip(res.text, "plain");
      return res;
    }
    sfx.pencil?.(0.5);
    save();
    draw();
    return res;
  }
  function spotAt(fx, fy) {
    const res = spot(zoneAt(S, fx, fy));
    if (!res.ok && res.kind === "miss") { // 짚은 자리에 작은 가위표가 잠깐 남는다
      const x = el("i.g-x", { style: { left: pct(fx), top: pct(fy) } });
      screen.insertBefore(x, lens);
      setTimeout(() => x.remove(), 900);
    }
    return res;
  }
  const at = (e) => {
    const r = screen.getBoundingClientRect();
    return r.width && r.height ? [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] : [null, null];
  };
  const onLook = (e) => look(...at(e));
  const onLeave = () => look(null);
  const onShot = (e) => {
    const [fx, fy] = at(e);
    if (fx != null && !view().done) spotAt(fx, fy);
  };
  screen.addEventListener("pointermove", onLook);
  screen.addEventListener("pointerdown", onLook);
  screen.addEventListener("pointerleave", onLeave);
  screen.addEventListener("click", onShot);

  // ── 사인펜을 놓는다, 가려진 줄이라고 말한다 ──
  // 펜을 한 줄 위에 놓는다 (null이면 제자리로 거둔다). 판정은 하지 않는다.
  function place(lineId = null) {
    const v = view();
    if (v.done) return { ok: false, kind: "dup", text: "이미 카드로 만든 것이다." };
    if (M) { // 어느 줄에든 놓아 볼 수 있다. 놓은 줄은 내 메모로 남는다.
      if (lineId != null && !v.lines.some((l) => l.id === lineId)) return { ok: false, kind: "none", text: "문제지에 해당 줄이 없습니다." };
      if (lineId == null && placed == null) return { ok: true, line: null };
      const res = stillCover(def, st, id, lineId);
      if (!res.ok) return res;
      placed = res.line;
      if (lineId == null) sfx.paper?.(), save();
      else sfx.type?.(), F.noted("사인펜을 올려놓은 줄을 수첩에 기록했습니다.");
      draw();
      return { ok: true, memo: true, line: res.line };
    }
    if (lineId == null) {
      if (placed != null) sfx.paper?.();
      placed = bad = null;
      draw();
      return { ok: true, line: null };
    }
    if (!v.lines.some((l) => l.id === lineId)) return { ok: false, kind: "none", text: "문제지에 그런 줄은 없다." };
    if (!v.found || !v.sheet) { // 아직 놓을 차례가 아니다. 까닭은 규칙이 말한다.
      const res = stillCover(def, st, id, lineId);
      placed = bad = null;
      F.miss(res);
      draw();
      return res;
    }
    placed = lineId;
    bad = null;
    sfx.type?.();
    draw();
    return { ok: true, line: lineId };
  }
  function cover(lineId = null) {
    if (M) return place(lineId ?? placed);
    if (lineId != null) {
      const p = place(lineId);
      if (!p.ok) return p;
    }
    if (placed == null) {
      const res = { ok: false, kind: "empty", text: "펜을 아직 어느 줄에도 놓지 않았다." };
      F.slip(res.text, "plain");
      return res;
    }
    const res = stillCover(def, st, id, placed);
    if (!res.ok) {
      if (res.kind === "dup") F.slip(res.text, "plain");
      else {
        if (res.kind === "miss") bad = placed;
        F.miss(res);
      }
      draw();
      return res;
    }
    bad = null;
    sfx.pencil?.(0.5);
    F.gain(res, CLOSING);
    draw();
    return res;
  }
  // 끌기: 펜은 놓여 있던 자리에서 손을 따라 움직이고, 펜의 가운데가 걸친 줄이 물든다
  const lineEls = () => [...paper.querySelectorAll(".g-line")];
  function onPenMove(e) {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / drag.k, dy = (e.clientY - drag.y) / drag.k;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      pen.classList.add("drag");
      sfx.paper?.();
    }
    pen.style.setProperty("--dx", `${dx.toFixed(1)}px`);
    pen.style.setProperty("--dy", `${dy.toFixed(1)}px`);
    const r = pen.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    drag.over = null;
    for (const n of lineEls()) {
      const b = n.getBoundingClientRect(), on = cy >= b.top && cy <= b.bottom && cx >= b.left - r.width / 2 && cx <= b.right + r.width / 2 && drag.over == null;
      if (on) drag.over = n.dataset.line;
      n.classList.toggle("over", on);
    }
  }
  function endDrag(drop) {
    if (!drag) return;
    const d = drag;
    drag = null;
    window.removeEventListener("pointermove", onPenMove);
    window.removeEventListener("pointerup", onPenUp);
    window.removeEventListener("pointercancel", onPenCancel);
    pen.classList.remove("drag");
    pen.style.removeProperty("--dx");
    pen.style.removeProperty("--dy");
    for (const n of lineEls()) n.classList.remove("over");
    if (drop && d.moved) place(d.over);
  }
  function onPenUp() {
    endDrag(true);
  }
  function onPenCancel() {
    endDrag(false);
  }
  function onPenDown(e) {
    if (e.button !== 0 || drag || view().done) return;
    e.preventDefault();
    const r = pen.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, k: r.width / PEN_W || 1, moved: false, over: null };
    window.addEventListener("pointermove", onPenMove);
    window.addEventListener("pointerup", onPenUp);
    window.addEventListener("pointercancel", onPenCancel);
  }
  const onPenClick = (e) => e.stopPropagation(); // 펜을 누른 것이 줄을 누른 것으로 번지지 않게
  pen.addEventListener("pointerdown", onPenDown);
  pen.addEventListener("click", onPenClick);

  F.onEsc = () => {
    if (!drag) return false;
    endDrag(false);
    return true;
  };
  // 키워 볼 그림은 열고 조금 뒤에 미리 그려 둔다 (처음 마우스를 올릴 때 멈칫하지 않게)
  const warm = setTimeout(() => (sharp ||= shoot(S, id, ZS, SHARP)), 600);
  // 덮으면 걸어 둔 것을 모두 거둔다
  F.promise.then(() => {
    clearTimeout(warm);
    endDrag(false);
    screen.removeEventListener("pointermove", onLook);
    screen.removeEventListener("pointerdown", onLook);
    screen.removeEventListener("pointerleave", onLeave);
    screen.removeEventListener("click", onShot);
    pen.removeEventListener("pointerdown", onPenDown);
    pen.removeEventListener("click", onPenClick);
    for (const cv of [stillCv, lensCv, sharp]) if (cv) cv.width = cv.height = 0;
  });

  draw();
  return Object.assign(F.promise, {
    api: {
      spot, spotAt, look, place, cover, close: F.close, view, el: F.layer,
      state: () => {
        const v = view();
        return { found: v.found || v.done, placed, done: v.done };
      },
      zones: () => S.zones.map((z) => ({ id: z.id, label: z.label, x: z.x, y: z.y, w: z.w, h: z.h, rot: z.rot || 0, line: z.line ?? null })),
    },
  });
}
