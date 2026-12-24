// Mürettebat karakterleri: MakeHuman (CC0) gövdeleri + Mixamo hareketleri (oyuna pişirilmiş).
// Varlıklar Catch & Capital'dan alındı (tools/extract_crew.mjs). Hareket kaydı biçimi:
// her kare, her kemik için "dinlenme pozuna göre dünya dönüşü" (int16 dörtlü, w x y z) ve kalça kayması (mm).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/addons/GLTFLoader.js';
import { clone as cloneSkinned } from '../vendor/addons/SkeletonUtils.js';

const BASE = 'models/crew/';
// İş tulumlarının rengi (rol rengi); Yaşar sivil kıyafetli
const TINT = { riza: '#2f4f7a', hamdi: '#c8642b', levan: '#d9a520', deniz: '#4f7f3a', yasar: null };
// Saç ve kaş rengi (portrelere göre). Doku gri tonlu iplik deseni; renk onunla çarpılır.
const HAIR = { riza: '#8b847c', hamdi: '#3b2f27', yasar: '#9a948d', levan: '#1f1a17', deniz: '#33251b' };
function hairMat(m, hex, k) { const x = m.clone(); x.color = new THREE.Color(hex).multiplyScalar(k); return x; }
export const CREW_HEIGHT = 1.2; // sahne birimi (gemi ölçeğine göre okunur boy)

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

// İş tulumunu rol rengine boyayan malzeme (gri dokunun açık kısımlarını korur)
function workMat(m, hex) {
  const x = m.clone(); x.color = new THREE.Color(1, 1, 1); x.roughness = 0.6; x.metalness = 0;
  const tint = new THREE.Color(hex);
  x.onBeforeCompile = sh => {
    sh.uniforms.uTint = { value: tint };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(0.299,0.587,0.114)); float sat = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); float keep = smoothstep(0.42, 0.6, l) * (1.0 - smoothstep(0.06, 0.16, sat)); diffuseColor.rgb = mix(uTint * (0.55 + l * 1.6), diffuseColor.rgb, keep); }');
  };
  x.customProgramCacheKey = () => 'work' + hex;
  return x;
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
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const out = mats.map(m => (m.name === 'work' && TINT[id]) ? workMat(m, TINT[id]) : m.name === 'hair' ? hairMat(m, HAIR[id], 1.45) : m.name === 'brow' ? hairMat(m, HAIR[id], 1.15) : m);
      o.material = Array.isArray(o.material) ? out : out[0];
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
  const AR = { rest, pelRest, hs: k, hq: holder.quaternion.clone() };

  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qK = new THREE.Quaternion(), qKi = new THREE.Quaternion(),
    qr = new THREE.Quaternion(), tq = new THREE.Quaternion(), pq = new THREE.Quaternion(), dp = new THREE.Vector3(), tv = new THREE.Vector3(), mInv = new THREE.Matrix4();
  const B = anim.bones, NB = B.length, pel = bones.pelvis;

  const OVER = new Set(['clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'neck_01', 'Head']);   // üst katman: otururken sağ kolla sigara içmek gibi
  function applyClip(cl, t, only = null) {
    root.updateMatrixWorld(true);
    const n = cl.n, f = ((t * cl.fps) % n + n) % n, i0 = Math.floor(f), i1 = cl.loop ? (i0 + 1) % n : Math.min(n - 1, i0 + 1), a = f - i0;
    wquat(root, qr); qK.copy(qr).multiply(AR.hq); qKi.copy(qK).invert();
    const p0 = i0 * 3, p1 = i1 * 3;
    dp.set(cl.p[p0] + (cl.p[p1] - cl.p[p0]) * a, cl.p[p0 + 1] + (cl.p[p1 + 1] - cl.p[p0 + 1]) * a, cl.p[p0 + 2] + (cl.p[p1 + 2] - cl.p[p0 + 2]) * a).multiplyScalar(AR.hs / 1000);
    if (cl.inplace) { dp.x = 0; dp.z = 0; }
    if (!only) { dp.applyQuaternion(AR.hq);
    tv.copy(dp).add(AR.pelRest).applyMatrix4(root.matrixWorld);
    pel.parent.updateWorldMatrix(true, false); mInv.copy(pel.parent.matrixWorld).invert(); pel.position.copy(tv.applyMatrix4(mInv)); }
    for (let k2 = 0; k2 < NB; k2++) {
      const b = bones[B[k2]], rq = AR.rest[B[k2]]; if (!b || !rq || (only && !only.has(B[k2]))) continue;
      const o0 = (i0 * NB + k2) * 4, o1 = (i1 * NB + k2) * 4;
      qa.set(cl.q[o0 + 1], cl.q[o0 + 2], cl.q[o0 + 3], cl.q[o0]).normalize();
      qb.set(cl.q[o1 + 1], cl.q[o1 + 2], cl.q[o1 + 3], cl.q[o1]).normalize();
      qa.slerp(qb, a);
      tq.copy(qK).multiply(qa).multiply(qKi).multiply(qr).multiply(rq);
      b.parent.updateWorldMatrix(true, false); b.parent.matrixWorld.decompose(_p, pq, _s);
      b.quaternion.copy(pq.invert().multiply(tq)); b.updateMatrixWorld(true);
    }
  }

  let clip = 'stand', over = null, t0 = Math.random() * 10, speed = 1;
  return {
    root, bones,
    setClip(name, spd = 1, ov = null) { over = ov; if (anim.clips[name] && name !== clip) { clip = name; } speed = spd; },
    update(t) { const cl = anim.clips[clip]; if (cl) applyClip(cl, (t + t0) * speed); if (over && anim.clips[over]) applyClip(anim.clips[over], t + t0, OVER); }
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
