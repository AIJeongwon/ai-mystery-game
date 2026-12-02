// 인물의 말하기 동작(C-6): 말하기 클립이 없는 모델도 대화 중에 고개가 움직이고, 대화가 끝나면 원래 자세로 돌아온다.
// 3D 화면 없이 three.js의 뼈와 클립만으로 확인한다. 실제 모습은 브라우저에서 따로 본다.
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { loadNpc } from "../public/js/site/npc.js";

// glb 대신: 몸(메시) 하나와 Mixamo 이름의 뼈 셋. idleHead면 서 있기 클립이 머리를 움직인다.
function fakeLoader({ idleHead = false } = {}) {
  const scene = new THREE.Group();
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.7, 0.3)));
  const chest = new THREE.Bone(), neck = new THREE.Bone(), head = new THREE.Bone();
  chest.name = "mixamorig:Spine2";
  neck.name = "mixamorig:Neck";
  head.name = "mixamorig:Head";
  chest.add(neck);
  neck.add(head);
  scene.add(chest);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0, 0));
  const track = (name) => new THREE.QuaternionKeyframeTrack(`${name}.quaternion`, [0, 1], [...q.toArray(), ...new THREE.Quaternion().toArray()]);
  const idle = new THREE.AnimationClip("idle", 1, idleHead ? [track("mixamorigHead")] : [track("mixamorigHips")]);
  return { loadAsync: async () => ({ scene, animations: [idle] }) };
}
const headOf = (npc) => npc.root.getObjectByName("mixamorig:Head");
const eye = new THREE.Vector3(0, 1.6, 2);
const run = (npc, sec) => { for (let i = 0; i < sec * 60; i++) npc.update(1 / 60, eye); };

test("말하기 클립이 없어도 대화 중에는 고개가 움직이고, 끝나면 기본 자세로 돌아온다", async () => {
  const npc = await loadNpc(fakeLoader(), { id: "t", model: "x.glb" }, new THREE.Vector3(), 0);
  const head = headOf(npc);
  const rest = head.quaternion.clone();
  run(npc, 1);
  assert.ok(head.quaternion.angleTo(rest) < 1e-6, "대화 전에는 움직이지 않는다");
  npc.setTalking(true);
  npc.speak();
  const angles = [];
  for (let i = 0; i < 90; i++) {
    npc.update(1 / 60, eye);
    angles.push(head.quaternion.angleTo(rest));
  }
  assert.ok(Math.max(...angles) > 0.02, `말하는 동안 고개가 움직인다 (최대 ${Math.max(...angles).toFixed(3)}rad)`);
  assert.ok(Math.max(...angles) < 0.35, "움직임은 작다");
  assert.ok(new Set(angles.map((a) => a.toFixed(3))).size > 10, "한 자세에 멈춰 있지 않다");
  npc.setTalking(false);
  run(npc, 4);
  assert.ok(head.quaternion.angleTo(rest) < 1e-3, "대화가 끝나면 회전이 쌓이지 않고 기본 자세로 돌아온다");
  assert.equal(npc.motion().talkW < 0.001, true);
});

test("한 줄을 말할 때 더 크게 움직이고, 몇 초 뒤 잦아든다", async () => {
  const npc = await loadNpc(fakeLoader(), { id: "t", model: "x.glb" }, new THREE.Vector3(), 0);
  npc.setTalking(true);
  run(npc, 2);
  assert.equal(npc.motion().voice, 0, "듣고만 있을 때는 말하는 기운이 없다");
  npc.speak();
  assert.equal(npc.motion().voice, 1);
  run(npc, 3);
  assert.equal(npc.motion().voice, 0, "말한 기운은 몇 초 안에 잦아든다");
});

test("서 있기 클립이 머리를 움직이는 모델에도 말하기 동작을 얹는다", async () => {
  const npc = await loadNpc(fakeLoader({ idleHead: true }), { id: "t", model: "x.glb" }, new THREE.Vector3(), 0);
  const head = headOf(npc);
  run(npc, 0.5);
  const still = head.quaternion.clone();
  npc.setTalking(true);
  npc.speak();
  run(npc, 0.5);
  assert.ok(head.quaternion.angleTo(still) > 0.005, "클립의 자세 위에 말하는 움직임이 더해진다");
  npc.setTalking(false);
  run(npc, 4);
  assert.ok(Number.isFinite(head.quaternion.x), "회전 값이 망가지지 않는다");
});
