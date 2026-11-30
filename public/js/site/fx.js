// 현장의 공기 — 은행나무에서 잎이 지고, 방 안에는 먼지가 뜬다.
// 보이기만 한다: 조사의 내용과 규칙, 저장에는 닿지 않는다. 나무의 자리는 glb 안의 이름(tree0, tree1, …)에서 읽는다.
import * as THREE from "three";

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

// 은행잎 한 장: 부채꼴, 가운데가 갈라지고 잎자루가 달렸다. 흰색으로 그리고 색은 잎마다 입힌다.
function leafTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.translate(32, 52);
  g.fillStyle = "#fff";
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-36, -16, -31, -45, -4, -49);
  g.lineTo(0, -33);
  g.lineTo(4, -49);
  g.bezierCurveTo(31, -45, 36, -16, 0, 0);
  g.fill();
  g.fillRect(-1.3, -2, 2.6, 13);
  g.globalCompositeOperation = "source-atop";
  g.strokeStyle = "rgba(0, 0, 0, 0.16)";
  g.lineWidth = 1;
  for (let a = -0.9; a <= 0.91; a += 0.3) {
    g.beginPath();
    g.moveTo(0, -2);
    g.lineTo(Math.sin(a) * 46, -Math.cos(a) * 46);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeLeaves(scene, trees, perTree) {
  const n = trees.length * perTree;
  const tex = leafTexture();
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(0.11, 0.11);
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.name = "fx_leaves";
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = false;
  const leaves = [];
  const base = new THREE.Color();
  function hang(l, first) {
    const t = l.tree, a = rand(0, TAU), r = Math.sqrt(Math.random()) * t.r;
    Object.assign(l, {
      state: "hang", x: t.x + Math.cos(a) * r, z: t.z + Math.sin(a) * r, y: rand(t.top * 0.5, t.top * 0.92), wait: first ? rand(0, 16) : rand(2, 11),
      vy: rand(0.42, 0.8), sway: rand(0.18, 0.5), freq: rand(1.1, 2.3), ph: rand(0, TAU), rx: rand(0, TAU), ry: rand(0, TAU), rz: rand(0, TAU), wx: rand(-2.6, 2.6), wz: rand(-2.2, 2.2), size: rand(0.8, 1.25), k: 0,
    });
    // 처음에는 몇 장이 이미 바닥에 누워 있다
    if (first && Math.random() < 0.4) Object.assign(l, { state: "rest", y: t.ground, x: t.x + Math.cos(a) * r * 1.7, z: t.z + Math.sin(a) * r * 1.7, wait: rand(5, 22), rx: -Math.PI / 2, rz: 0, k: 1 });
  }
  for (const tree of trees) {
    for (let i = 0; i < perTree; i++) {
      const l = { tree, i: leaves.length };
      hang(l, true);
      base.setHSL(rand(0.1, 0.135), rand(0.85, 1), rand(0.34, 0.45));
      l.color = base.clone();
      leaves.push(l);
    }
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  let clock = 0, lit = -1;
  function update(dt, light) {
    clock += dt;
    const gust = 0.22 + 0.2 * Math.sin(clock * 0.37) + 0.1 * Math.sin(clock * 1.3 + 1); // 바람은 한쪽으로 불다 잦아든다
    for (const l of leaves) {
      if (l.state === "hang") {
        l.wait -= dt;
        if (l.wait <= 0) l.state = "fall";
      } else if (l.state === "fall") {
        l.k = Math.min(1, l.k + dt * 3);
        l.y -= l.vy * dt;
        l.x += (gust + Math.sin(clock * l.freq + l.ph) * l.sway) * dt;
        l.z += Math.cos(clock * l.freq * 0.8 + l.ph) * l.sway * 0.7 * dt;
        l.rx += l.wx * dt;
        l.rz += l.wz * dt;
        if (l.y <= l.tree.ground) Object.assign(l, { state: "rest", y: l.tree.ground, wait: rand(7, 16), rx: -Math.PI / 2, rz: 0 });
      } else {
        l.wait -= dt;
        if (l.wait < 1) l.k = Math.max(0, l.wait); // 누워 있던 잎은 조용히 사라지고, 나무에서 새 잎이 떨어진다
        if (l.wait <= 0) hang(l, false);
      }
      e.set(l.rx, l.ry, l.rz);
      q.setFromEuler(e);
      p.set(l.x, l.y, l.z);
      s.setScalar(l.state === "hang" ? 0 : l.size * l.k);
      m.compose(p, q, s);
      mesh.setMatrixAt(l.i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    const want = Math.round((0.16 + 0.84 * light) * 40) / 40; // 해가 지면 잎도 어두워진다
    if (want !== lit) {
      lit = want;
      for (const l of leaves) mesh.setColorAt(l.i, c.copy(l.color).multiplyScalar(lit));
      mesh.instanceColor.needsUpdate = true;
    }
  }
  update(0, 1);
  scene.add(mesh);
  return { update, dispose: () => { scene.remove(mesh); geo.dispose(); mat.dispose(); tex.dispose(); mesh.dispose(); } };
}

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d"), grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,0.5)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

// 방 안의 먼지: 상자 [minX, minZ, maxX, maxZ] 안을 아주 느리게 떠다닌다
function makeDust(scene, { box, floor = 0.25, top = 2.3, count = 150 }) {
  const [x0, z0, x1, z1] = box;
  const pos = new Float32Array(count * 3), vel = [];
  for (let i = 0; i < count; i++) {
    pos.set([rand(x0, x1), rand(floor, top), rand(z0, z1)], i * 3);
    vel.push({ x: rand(-0.012, 0.012), y: rand(-0.01, 0.004), z: rand(-0.012, 0.012), ph: rand(0, TAU), f: rand(0.3, 0.9) });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const tex = dotTexture();
  const mat = new THREE.PointsMaterial({ size: 0.014, map: tex, color: 0xfff0d2, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const points = new THREE.Points(geo, mat);
  points.name = "fx_dust";
  points.frustumCulled = false;
  scene.add(points);
  let clock = 0;
  const wrap = (v, a, b) => (v < a ? b - (a - v) % (b - a) : v > b ? a + (v - b) % (b - a) : v);
  function update(dt, light) {
    clock += dt;
    for (let i = 0; i < count; i++) {
      const v = vel[i], j = i * 3, w = Math.sin(clock * v.f + v.ph) * 0.01;
      pos[j] = wrap(pos[j] + (v.x + w) * dt, x0, x1);
      pos[j + 1] = wrap(pos[j + 1] + (v.y + w * 0.4) * dt, floor, top);
      pos[j + 2] = wrap(pos[j + 2] + (v.z - w) * dt, z0, z1);
    }
    geo.attributes.position.needsUpdate = true;
    mat.opacity = 0.12 + 0.3 * light; // 볕이 들 때 잘 보인다
  }
  return { update, dispose: () => { scene.remove(points); geo.dispose(); mat.dispose(); tex.dispose(); } };
}

// def.fx: { leaves: 나무 한 그루의 잎 수(0이면 끈다), dust: { box, floor, top, count } }
export function makeFx(scene, nodes, def) {
  const parts = [];
  const want = def.fx || {};
  const trees = Object.entries(nodes).filter(([name, o]) => /^tree\d*$/.test(name) && o).map(([, o]) => {
    const b = new THREE.Box3().setFromObject(o);
    return { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, top: b.max.y, ground: Math.max(0, b.min.y) + 0.025, r: Math.max(0.8, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.42) };
  }).filter((t) => t.top > 2);
  if (trees.length && want.leaves !== 0) parts.push(makeLeaves(scene, trees, want.leaves || 28));
  if (want.dust) parts.push(makeDust(scene, want.dust));
  return {
    count: parts.length,
    update(dt, light = 1) {
      for (const p of parts) p.update(dt, light);
    },
    dispose() {
      for (const p of parts) p.dispose();
    },
  };
}
