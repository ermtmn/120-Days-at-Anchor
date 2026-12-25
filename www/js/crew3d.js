// Mürettebat karakterleri: portrelerine benzetilmiş MakeHuman (CC0) gövdeleri + Mixamo hareketleri (oyuna pişirilmiş).
// Varlıklar Catch & Capital'dan alındı (tools/extract_crew.mjs). Hareket kaydı biçimi:
// her kare, her kemik için "dinlenme pozuna göre dünya dönüşü" (int16 dörtlü, w x y z) ve kalça kayması (mm).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/addons/GLTFLoader.js';
import { clone as cloneSkinned } from '../vendor/addons/SkeletonUtils.js';
import { makePoser } from './pose.js';

const BASE = 'models/crew/';
// Yüz, saç, sakal ve kıyafetler portrelere göre modele işlenmiştir (tools/crew/build.py)
export const SIT_Y = 0.421;   // otururken kalça yüksekliği
const CREW_HEIGHT = 1.2; // sahne birimi (gemi ölçeğine göre okunur boy)

let assetsP = null;
function loadAssets(ids) {
  if (assetsP) return assetsP;
  const loader = new GLTFLoader();
  const one = id => loader.loadAsync(BASE + id + '.glb').then(g => [id, g.scene]);
  const anim = fetch(BASE + 'anims.json').then(r => r.json()).then(A => {
    const dec = b64 => { const b = atob(b64), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
    const clips = {};
    // 'tea' (oturup çay içme) kaydında kalça yatayda 1,6 m kayıyor: yerinde oynat (yoksa karakter bankın yanında havada oturur)
    for (const [k, c] of Object.entries(A.clips)) clips[k] = { n: c.n, fps: c.fps, loop: c.loop, inplace: c.inplace || k === 'tea', q: dec(c.q), p: dec(c.p) };
    return { bones: A.bones, clips };
  });
  assetsP = Promise.all([Promise.all(ids.map(one)), anim]).then(([list, anim]) => ({ scenes: Object.fromEntries(list), anim }));
  return assetsP;
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const wquat = (o, q) => { o.updateWorldMatrix(true, false); o.matrixWorld.decompose(_p, q, _s); return q; };

function buildPerson(id, src, anim) {
  const root = new THREE.Group(); root.name = 'crew-' + id;
  const holder = new THREE.Group(); root.add(holder);
  const base = cloneSkinned(src); holder.add(base);
  const bones = {};
  base.traverse(o => {
    if (o.isBone) bones[o.name] = o;
    if (o.isMesh) {
      o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true;
    }
  });
  root.updateMatrixWorld(true);
  // Yön: ayak bileğinden parmağa +z olsun
  const fl = bones.foot_l, bl = bones.ball_l;
  if (fl && bl) {
    const a = new THREE.Vector3().setFromMatrixPosition(fl.matrixWorld), b = new THREE.Vector3().setFromMatrixPosition(bl.matrixWorld);
    if (b.z - a.z < 0) { holder.rotation.y = Math.PI; root.updateMatrixWorld(true); }
  }
  // Boy
  const bb = new THREE.Box3().setFromObject(base), h = Math.max(0.5, bb.max.y - bb.min.y), k = CREW_HEIGHT / h;
  holder.scale.setScalar(k); holder.position.y = -bb.min.y * k; root.updateMatrixWorld(true);
  // Dinlenme pozu (kök uzayında)
  const rest = {};
  for (const n of anim.bones) if (bones[n]) rest[n] = wquat(bones[n], new THREE.Quaternion());
  const pelRest = new THREE.Vector3().setFromMatrixPosition(bones.pelvis.matrixWorld);
  const poser = makePoser(root, bones, rest);
  const AR = { rest, pelRest, hs: k, hq: holder.quaternion.clone() };

  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qK = new THREE.Quaternion(), qKi = new THREE.Quaternion(),
    qr = new THREE.Quaternion(), tq = new THREE.Quaternion(), pq = new THREE.Quaternion(), dp = new THREE.Vector3(), tv = new THREE.Vector3(), mInv = new THREE.Matrix4();
  const B = anim.bones, NB = B.length, pel = bones.pelvis;

  const OVER = new Set(['clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'neck_01', 'Head']);   // üst katman: otururken sağ kolla sigara içmek gibi
  const UPR = { spine_01: 0.35, spine_02: 0.7, spine_03: 1, neck_01: 0.6, Head: 0.35, clavicle_l: 1, clavicle_r: 1 }, AX = new THREE.Vector3(1, 0, 0);   // dik oturuş: bel ve sırt kayıttaki kambur yerine hafif öne eğik
  function applyClip(cl, t, only = null, lean = null) {
    root.updateMatrixWorld(true);
    const n = cl.n, f = ((t * cl.fps) % n + n) % n, i0 = Math.floor(f), i1 = cl.loop ? (i0 + 1) % n : Math.min(n - 1, i0 + 1), a = f - i0;
    wquat(root, qr); qK.copy(qr).multiply(AR.hq); qKi.copy(qK).invert();
    const p0 = i0 * 3, p1 = i1 * 3;
    dp.set(cl.p[p0] + (cl.p[p1] - cl.p[p0]) * a, cl.p[p0 + 1] + (cl.p[p1 + 1] - cl.p[p0 + 1]) * a, cl.p[p0 + 2] + (cl.p[p1 + 2] - cl.p[p0 + 2]) * a).multiplyScalar(AR.hs / 1000);
    if (cl.inplace) { dp.x = 0; dp.z = 0; }
    if (!only) { dp.applyQuaternion(AR.hq); if (cl.sit) dp.y += Math.max(0, SIT_Y - AR.pelRest.y - cl.p[1] * AR.hs / 1000);   // kısa boylu da minderin üstüne oturur, içine gömülmez
    tv.copy(dp).add(AR.pelRest).applyMatrix4(root.matrixWorld);
    pel.parent.updateWorldMatrix(true, false); mInv.copy(pel.parent.matrixWorld).invert(); pel.position.copy(tv.applyMatrix4(mInv)); }
    for (let k2 = 0; k2 < NB; k2++) {
      const b = bones[B[k2]], rq = AR.rest[B[k2]]; if (!b || !rq || (only && !only.has(B[k2]))) continue;
      const o0 = (i0 * NB + k2) * 4, o1 = (i1 * NB + k2) * 4;
      qa.set(cl.q[o0 + 1], cl.q[o0 + 2], cl.q[o0 + 3], cl.q[o0]).normalize();
      qb.set(cl.q[o1 + 1], cl.q[o1 + 2], cl.q[o1 + 3], cl.q[o1]).normalize();
      qa.slerp(qb, a); if (lean != null && UPR[B[k2]]) qa.setFromAxisAngle(AX, lean * UPR[B[k2]]).premultiply(AR.hq.clone().invert()).multiply(AR.hq);
      tq.copy(qK).multiply(qa).multiply(qKi).multiply(qr).multiply(rq);
      b.parent.updateWorldMatrix(true, false); b.parent.matrixWorld.decompose(_p, pq, _s);
      b.quaternion.copy(pq.invert().multiply(tq)); b.updateMatrixWorld(true);
    }
  }

  for (const k3 of Object.keys(anim.clips)) if (k3.startsWith('sit')) anim.clips[k3].sit = true;
  let clip = 'stand', over = null, t0 = Math.random() * 10, speed = 1;
  return {
    root, bones, poser,
    setClip(name, spd = 1, ov = null) { over = ov; if (anim.clips[name] && name !== clip) { clip = name; } speed = spd; },
    // act: masada oturuş (table.js) — bacaklar kayıttan, gövde dik, kollar hesapla; gaze: bakılan nokta (dünya)
    update(t, dt = 0.016, gaze = null, act = null) {
      const cl = anim.clips[clip]; if (cl) applyClip(cl, (t + t0) * speed, null, act ? act.lean : null); if (!act && over && anim.clips[over]) applyClip(anim.clips[over], t + t0, OVER);
      if (act !== this.act0) { if (!act) { poser.relax('l'); poser.relax('r'); } this.act0 = act; }
      if (act?.look) { root.updateMatrixWorld(true); gaze = root.localToWorld(act.look.clone()); }
      poser.gaze(gaze, dt, act ? act.gazeK : 0.85); if (act) act.arms(poser);
    }
  };
}

// ids: ['riza', ...] → Promise<{ riza: person, ... }>
export function createCrew(ids) {
  return loadAssets(ids).then(({ scenes, anim }) => {
    const out = {};
    for (const id of ids) if (scenes[id]) out[id] = buildPerson(id, scenes[id], anim);
    return out;
  });
}
