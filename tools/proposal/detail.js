// İnce yüzey dokusu (öneri): her malzemeye türüne göre (ahşap, metal, boya, kumaş, deri, seramik) dünya
// koordinatlarında üç düzlemli (triplanar) detay dokusu eklenir: renk dalgalanması + pürüzlülük farkı + kabartı.
// UV gerektirmez; kutu, silindir, her geometride aynı ölçekte çalışır.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../../www/vendor/addons/RoundedBoxGeometry.js';

function rnd(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
function noiseCanvas(S, draw) { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, S, S); draw(x, S); return c; }
function blotches(x, S, r, n, a, rs = [0.02, 0.12]) { for (let i = 0; i < n; i++) { const cx = r() * S, cy = r() * S, rr = S * (rs[0] + r() * (rs[1] - rs[0])), v = r() < 0.5 ? 0 : 255;
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, `rgba(${v},${v},${v},${a * r()})`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g;
  for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { x.save(); x.translate(ox, oy); x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill(); x.restore(); } } }
const KIND = {
  wood: { scale: 1.1, str: 0.3, bump: 0.015, rough: 0.3, tex: () => noiseCanvas(512, (x, S) => {
    const r = rnd(7); for (let i = 0; i < 220; i++) { const y0 = r() * S, w = 0.6 + r() * 3.2, v = r() < 0.5 ? 40 : 200, a = 0.05 + r() * 0.22, amp = 2 + r() * 6, f = 0.004 + r() * 0.01;
      x.strokeStyle = `rgba(${v},${v - 10},${v - 25},${a})`; x.lineWidth = w; x.beginPath(); for (let px = 0; px <= S; px += 8) { const yy = y0 + Math.sin(px * f * 6.283 + i) * amp; px ? x.lineTo(px, yy) : x.moveTo(px, yy); } x.stroke(); }
    for (let k = 0; k < 3; k++) { const cx = r() * S, cy = r() * S; for (let j = 0; j < 7; j++) { x.strokeStyle = `rgba(50,35,20,${0.25 - j * 0.03})`; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, cy, 6 + j * 5, 3 + j * 2, 0, 0, 7); x.stroke(); } }
    blotches(x, S, r, 30, 0.12, [0.05, 0.2]); }) },
  metal: { scale: 1.4, str: 0.12, bump: 0.0, rough: 0.5, tex: () => noiseCanvas(512, (x, S) => {
    const r = rnd(11); for (let i = 0; i < 1600; i++) { const y = r() * S, v = r() < 0.5 ? 70 : 190; x.fillStyle = `rgba(${v},${v},${v},${0.04 + r() * 0.08})`; x.fillRect(r() * S - 60, y, 60 + r() * 260, 0.6 + r()); }
    for (let i = 0; i < 70; i++) { const x0 = r() * S, y0 = r() * S, a = r() * 6.28, l = 10 + r() * 60; x.strokeStyle = `rgba(230,230,230,${0.15 + r() * 0.3})`; x.lineWidth = 0.7; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); x.stroke(); }
    blotches(x, S, r, 40, 0.15, [0.02, 0.1]); }) },
  paint: { scale: 0.7, str: 0.12, bump: 0.012, rough: 0.3, tex: () => noiseCanvas(512, (x, S) => {
    const r = rnd(23); blotches(x, S, r, 120, 0.12, [0.02, 0.1]);
    for (let i = 0; i < 9000; i++) { const v = r() < 0.5 ? 100 : 160; x.fillStyle = `rgba(${v},${v},${v},0.12)`; x.fillRect(r() * S, r() * S, 1.5, 1.5); }   // portakal kabuğu
    for (let i = 0; i < 40; i++) { const cx = r() * S, cy = r() * S, rr = 1 + r() * 5; x.fillStyle = 'rgba(40,30,25,.55)'; x.beginPath(); x.ellipse(cx, cy, rr * (1 + r()), rr, r() * 3, 0, 7); x.fill(); }   // boya atıkları
    for (let i = 0; i < 25; i++) { const x0 = r() * S, y0 = r() * S, l = 10 + r() * 40; x.strokeStyle = 'rgba(210,210,210,.25)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + l, y0 + (r() - 0.5) * 10); x.stroke(); } }) },
  fabric: { scale: 6, str: 0.25, bump: 0.05, rough: 0.1, tex: () => noiseCanvas(256, (x, S) => {
    for (let i = 0; i < S; i += 4) { x.fillStyle = 'rgba(40,40,40,.28)'; x.fillRect(i, 0, 2, S); x.fillStyle = 'rgba(220,220,220,.18)'; x.fillRect(0, i + 1, S, 2); }
    const r = rnd(5); blotches(x, S, r, 20, 0.15, [0.05, 0.2]); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.15})`; x.fillRect(r() * S, r() * S, 1, 3 + r() * 5); } }) },
  leather: { scale: 3.5, str: 0.14, bump: 0.025, rough: 0.4, tex: () => noiseCanvas(256, (x, S) => {
    const r = rnd(31); for (let i = 0; i < 2600; i++) { const v = r() < 0.6 ? 60 : 200; x.fillStyle = `rgba(${v},${v},${v},${0.1 + r() * 0.2})`; x.beginPath(); x.arc(r() * S, r() * S, 0.6 + r() * 1.6, 0, 7); x.fill(); }
    for (let i = 0; i < 30; i++) { x.strokeStyle = 'rgba(30,20,15,.3)'; x.lineWidth = 1; x.beginPath(); let px = r() * S, py = r() * S; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (r() - 0.5) * 30; py += (r() - 0.5) * 30; x.lineTo(px, py); } x.stroke(); }
    blotches(x, S, r, 25, 0.2, [0.05, 0.2]); }) },
  ceramic: { scale: 2, str: 0.05, bump: 0.0, rough: 0.2, tex: () => noiseCanvas(256, (x, S) => { const r = rnd(41); blotches(x, S, r, 40, 0.15, [0.03, 0.15]); for (let i = 0; i < 12; i++) { x.strokeStyle = 'rgba(70,60,50,.35)'; x.lineWidth = 0.6; x.beginPath(); let px = r() * S, py = r() * S; x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (r() - 0.5) * 24; py += (r() - 0.5) * 24; x.lineTo(px, py); } x.stroke(); } }) }
};
const TEX = {};
function texOf(k) { if (TEX[k]) return TEX[k]; const t = new THREE.CanvasTexture(KIND[k].tex()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return (TEX[k] = t); }

/** Malzemenin türünü renginden ve yüzey değerlerinden tahmin et (userData.kind verilmişse o kullanılır). */
export function kindOf(m) {
  if (m.userData?.kind) return m.userData.kind;
  if (m.transmission > 0 || m.transparent || (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0.3)) return null;
  if (m.map) return null;   // kendi çizilmiş dokusu olanlar (duvar, etiket, harita, battaniye) olduğu gibi kalır
  const hsl = {}; m.color.getHSL(hsl);
  if (m.metalness >= 0.55) return 'metal';
  if (m.roughness >= 0.85) return 'fabric';
  if (hsl.h > 0.02 && hsl.h < 0.13 && hsl.s > 0.25 && hsl.l < 0.5) return m.roughness < 0.5 ? 'leather' : 'wood';
  if (m.roughness <= 0.3) return 'ceramic';
  return 'paint';
}

/** Ağaçtaki bütün MeshStandard malzemelerine ince doku ekler. */
export function applyDetail(root) {
  const done = new Set();
  root.traverse(o => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || done.has(m) || !m.isMeshStandardMaterial) continue; done.add(m);
      const k = kindOf(m); if (!k) continue; const K = KIND[k], tex = texOf(k);
      m.onBeforeCompile = sh => {
        sh.uniforms.uDet = { value: tex }; sh.uniforms.uDS = { value: K.scale }; sh.uniforms.uDStr = { value: K.str }; sh.uniforms.uDBump = { value: K.bump }; sh.uniforms.uDRough = { value: K.rough };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDW; varying vec3 vDN;')
          .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvDW = (modelMatrix * vec4(transformed, 1.0)).xyz; vDN = normalize(mat3(modelMatrix) * objectNormal);');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vDW; varying vec3 vDN; uniform sampler2D uDet; uniform float uDS, uDStr, uDBump, uDRough;
float detH; vec3 triDet() { vec3 n = abs(normalize(vDN)); n = pow(n, vec3(4.0)); n /= (n.x + n.y + n.z);
  vec3 a = texture2D(uDet, vDW.zy * uDS).rgb, b = texture2D(uDet, vDW.xz * uDS).rgb, c = texture2D(uDet, vDW.xy * uDS).rgb; return a * n.x + b * n.y + c * n.z; }`)
          .replace('#include <map_fragment>', `#include <map_fragment>
vec3 dt = triDet(); detH = dot(dt, vec3(0.333)); diffuseColor.rgb *= mix(vec3(1.0), dt * 2.0, uDStr);`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor * (1.0 + (detH - 0.5) * 2.0 * uDRough), 0.04, 1.0);`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(detH), hy = dFdy(detH);
  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2);
  normal = normalize(abs(det) * normal - grad * uDBump * 0.6); }`);
      };
      m.customProgramCacheKey = () => 'det-' + k; m.needsUpdate = true;
    }
  });
}

/** Kutuların kenarlarını hafifçe yuvarlat (ışığı yakalasın, "kutu boyaması" görünmesin). */
export function bevelBoxes(root) {
  const cache = new Map();
  root.traverse(o => {
    if (!o.isMesh || o.geometry?.type !== 'BoxGeometry') return;
    const p = o.geometry.parameters, mn = Math.min(p.width, p.height, p.depth); if (mn < 0.012) return;
    const r = Math.min(0.03, mn * 0.18), key = [p.width, p.height, p.depth].map(v => v.toFixed(4)).join('x');
    let g = cache.get(key); if (!g) { g = new RoundedBoxGeometry(p.width, p.height, p.depth, 2, r); cache.set(key, g); }
    o.geometry = g;
  });
}
