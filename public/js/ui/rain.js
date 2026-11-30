// 타이틀의 비 — 창밖 그림 위로 빗줄기가 내리고, 가끔 먼 번개가 도시를 밝힌다.
// 타이틀이 가려지면 스스로 멈춘다. 움직임을 줄이도록 설정한 사람에게는 그리지 않는다.
const rand = (a, b) => a + Math.random() * (b - a);

export function startRain(host, after) {
  host.querySelector(".title-rain")?.remove();
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas");
  c.className = "title-rain";
  (after || host.firstElementChild)?.after(c);
  const g = c.getContext("2d");
  const drops = Array.from({ length: 170 }, () => ({ x: rand(0, 1.15), y: Math.random(), z: Math.random() }));
  let w = 0, h = 0, last = performance.now(), flash = 0, second = 0, next = rand(5, 9);
  function frame(now) {
    if (!c.isConnected || host.classList.contains("hidden")) return void c.remove();
    requestAnimationFrame(frame);
    const r = Math.min(window.devicePixelRatio || 1, 2), cw = Math.round(host.clientWidth * r), ch = Math.round(host.clientHeight * r);
    if (cw !== w || ch !== h) {
      w = c.width = cw;
      h = c.height = ch;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    g.clearRect(0, 0, w, h);
    // 번개: 한 번 밝고, 조금 뒤에 약하게 한 번 더
    next -= dt;
    if (next <= 0) {
      flash = 1;
      second = rand(0.12, 0.24);
      next = rand(11, 22);
    }
    if (second > 0 && (second -= dt) <= 0) flash = Math.max(flash, 0.6);
    if (flash > 0.01) {
      g.fillStyle = `rgba(176, 196, 240, ${flash * 0.13})`;
      g.fillRect(0, 0, w, h);
      flash *= Math.exp(-dt * 7);
    }
    g.lineCap = "round";
    for (const d of drops) {
      const speed = 0.85 + d.z * 1.35;
      d.y += speed * dt;
      d.x -= speed * dt * 0.1;
      if (d.y > 1.08) Object.assign(d, { y: -0.08, x: rand(0, 1.15), z: Math.random() });
      const len = (0.03 + d.z * 0.06) * h;
      g.strokeStyle = `rgba(196, 210, 236, ${0.05 + d.z * 0.14 + flash * 0.1})`;
      g.lineWidth = (0.6 + d.z * 0.9) * r;
      g.beginPath();
      g.moveTo(d.x * w, d.y * h);
      g.lineTo(d.x * w + len * 0.1, d.y * h - len);
      g.stroke();
    }
  }
  requestAnimationFrame(frame);
}
