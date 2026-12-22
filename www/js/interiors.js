// Gemi içi bölümler: ön duvarı açık "maket kesiti" odalar. Ölçek: mürettebat boyu 1,2 birim (≈1,75 m).
// Her bölüm: { scene, cam:{target, dist, yaw, pitch, yawR, pitchR}, spots, idle, work, update(t, s, lightK, dt) }
import * as THREE from 'three';
import { texMat, enableShadows } from './tex.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, metalness: 0.1, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const cyl = (r, h, m, x = 0, y = 0, z = 0, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); c.position.set(x, y, z); return c; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let _env = null, _comp = 1;
function roomEnv() { return _env; }
// noEnv: cihazda yansıma ortamı çalışmıyorsa ortam yerine ışıklar güçlendirilir
export function initRoomEnv(renderer, RoomEnvironment, noEnv = false) {
  if (noEnv) { _comp = 3.6; return; }
  if (_env) return;
  const pm = new THREE.PMREMGenerator(renderer);
  _env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
}

function label(text, w = 1.2, h = 0.26, bg = '#e9eef3', fg = '#1c2630') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 56;
  const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 256, 56); x.fillStyle = fg;
  x.font = '700 34px -apple-system, Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 30);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}

// Yangın ve kaçış planı levhası: başlık, gemi kesiti, kaçış okları ve semboller
let _planTex = null;
function planSign() {
  if (!_planTex) {
    const c = document.createElement('canvas'); c.width = 320; c.height = 208; const x = c.getContext('2d');
    x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, 320, 208); x.fillStyle = '#b3261e'; x.fillRect(0, 0, 320, 34);
    x.fillStyle = '#fff'; x.font = '700 18px -apple-system, Inter, sans-serif'; x.textAlign = 'center'; x.fillText('YANGIN PLANI · FIRE PLAN', 160, 23);
    x.strokeStyle = '#33393d'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(20, 120); x.lineTo(270, 120); x.lineTo(300, 92); x.lineTo(300, 150); x.lineTo(40, 150); x.closePath(); x.stroke();
    x.strokeRect(36, 72, 70, 48); x.strokeRect(50, 52, 46, 20);
    for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(110 + i * 45, 120); x.lineTo(110 + i * 45, 150); x.stroke(); }
    x.fillStyle = '#1f8a4c'; for (const [ax, ay] of [[70, 135], [150, 135], [230, 135]]) { x.beginPath(); x.moveTo(ax, ay - 6); x.lineTo(ax + 14, ay); x.lineTo(ax, ay + 6); x.fill(); x.fillRect(ax - 16, ay - 2, 16, 4); }
    x.fillStyle = '#b3261e'; for (const [ex, ey] of [[60, 96], [130, 138], [210, 138], [280, 120]]) { x.beginPath(); x.arc(ex, ey, 5, 0, 7); x.fill(); }
    x.fillStyle = '#33393d'; x.font = '600 12px -apple-system, Inter, sans-serif'; x.fillText('Siz buradasınız · You are here', 160, 185);
    x.fillStyle = '#1f6fd1'; x.beginPath(); x.arc(84, 98, 6, 0, 7); x.fill();
    _planTex = new THREE.CanvasTexture(c); _planTex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.4), new THREE.MeshBasicMaterial({ map: _planTex }));
}

// Oda dışını dolduran zemin: koyu çelik perde levhaları (siyah boşluk yerine)
let _bg = null;
function backdrop() {
  if (_bg) return _bg;
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#1d2833'); g.addColorStop(0.55, '#121a23'); g.addColorStop(1, '#090e14');
  x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  x.strokeStyle = 'rgba(255,255,255,0.035)'; x.lineWidth = 2;
  for (let y = 40; y < 512; y += 96) { x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); }
  for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(i * 52 + 10, 0); x.lineTo(i * 52 + 10, 512); x.stroke(); }
  x.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 40; y < 512; y += 96) for (let xx = 6; xx < 256; xx += 14) x.fillRect(xx, y - 6, 2, 2);
  _bg = new THREE.CanvasTexture(c); _bg.colorSpace = THREE.SRGBColorSpace;
  return _bg;
}

// Gemi odası ayrıntıları: postalar (dikey takviyeler), süpürgelik, kablo tavası, havalandırma ızgarası,
// su geçirmez kapı, yangın tüpü, çıkış levhası. Her odada aynı gemi dili, odanın ölçüsüne göre.
function shipDetails(g, w, d, h, wallCol, { door = true, gB = g, gL = g, gR = g } = {}) {
  const dark = new THREE.Color(wallCol).multiplyScalar(0.78).getHex();
  const frameM = texMat('paint', dark, 1, 2, { metalness: 0.3 }), steel = M(0x7d868c, { metalness: 0.6, roughness: 0.45 });
  for (let x = -w / 2 + 0.9; x < w / 2 - 0.3; x += 1.1) gB.add(box(0.07, h, 0.05, frameM, x, h / 2, -d / 2 + 0.065));
  for (let z = -d / 2 + 0.9; z < d / 2 - 0.3; z += 1.1) { gL.add(box(0.05, h, 0.07, frameM, -w / 2 + 0.065, h / 2, z)); gR.add(box(0.05, h, 0.07, frameM, w / 2 - 0.065, h / 2, z)); }
  const base = M(0x2a2f33, { roughness: 0.6 });
  gB.add(box(w, 0.09, 0.03, base, 0, 0.045, -d / 2 + 0.055)); gL.add(box(0.03, 0.09, d, base, -w / 2 + 0.055, 0.045, 0)); gR.add(box(0.03, 0.09, d, base, w / 2 - 0.055, 0.045, 0));
  // kablo tavası + kablolar
  g.add(box(w - 0.3, 0.03, 0.16, steel, 0, h - 0.16, -d / 2 + 0.14));
  const cab = M(0x1a1a1a, { roughness: 0.7 });
  for (let i = 0; i < 3; i++) { const c = cyl(0.016, w - 0.32, cab, 0, h - 0.13, -d / 2 + 0.09 + i * 0.045, 6); c.rotation.z = Math.PI / 2; g.add(c); }
  for (let x = -w / 2 + 0.5; x < w / 2; x += 0.8) g.add(box(0.03, 0.12, 0.03, steel, x, h - 0.1, -d / 2 + 0.07));
  // havalandırma ızgarası
  const vent = box(0.42, 0.24, 0.03, steel, w / 2 - 0.55, h - 0.45, -d / 2 + 0.06); g.add(vent);
  for (let i = 0; i < 5; i++) g.add(box(0.38, 0.018, 0.035, M(0x3b4247), w / 2 - 0.55, h - 0.54 + i * 0.045, -d / 2 + 0.075));
  // su geçirmez kapı (sol duvarda): yuvarlak köşeli kasa, kollar
  if (door && d > 2.1) {
    const dz = -d / 2 + 0.75, dh = Math.min(1.3, h - 0.25);
    const dm = texMat('paint', 0x8c9aa3, 1, 2, { metalness: 0.4 });
    gL.add(box(0.06, dh + 0.12, 0.84, steel, -w / 2 + 0.07, dh / 2 + 0.05, dz));
    gL.add(box(0.05, dh, 0.7, dm, -w / 2 + 0.1, dh / 2 + 0.08, dz));
    for (const yy of [0.3, dh - 0.2]) { const lv = box(0.05, 0.03, 0.16, steel, -w / 2 + 0.14, yy, dz + 0.27); lv.rotation.x = 0.5; gL.add(lv); }
    const hd = cyl(0.03, 0.06, steel, -w / 2 + 0.15, dh * 0.55, dz + 0.24, 8); hd.rotation.z = Math.PI / 2; gL.add(hd);
    const sign = label('ÇIKIŞ · EXIT', 0.42, 0.1, '#1f8a4c', '#ffffff'); sign.position.set(-w / 2 + 0.085, dh + 0.22, dz); sign.rotation.y = Math.PI / 2; gL.add(sign);
  }
  // yangın tüpü (sağ duvar)
  const ext = M(0xc62b22, { roughness: 0.35, metalness: 0.2 });
  const tube = cyl(0.075, 0.42, ext, w / 2 - 0.16, 0.5, d / 2 - 0.5, 14); gR.add(tube);
  gR.add(cyl(0.03, 0.06, M(0x222222), w / 2 - 0.16, 0.74, d / 2 - 0.5, 8), box(0.04, 0.18, 0.12, steel, w / 2 - 0.08, 0.55, d / 2 - 0.5));
}

// ---------- Dış görünüm (pencereler) ----------
// scene.js güverte sahnesini pencere yönünden küçük bir hedefe çizer; burada o doku güverte pozlamasıyla gösterilir.
export const VIEWS = { front: { value: null }, side: { value: null }, exp: { value: 0.42 } };
function viewMat(which, over = null) {
  return new THREE.ShaderMaterial({
    uniforms: { uTex: VIEWS[which], uExp: VIEWS.exp, uOver: { value: over } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uTex; uniform sampler2D uOver; uniform float uExp; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      void main(){ vec3 c = aces(texture2D(uTex, vUv).rgb * uExp * 1.6);
        ${over ? 'vec4 o = texture2D(uOver, vUv); c = mix(c, o.rgb, o.a);' : ''}
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`
  });
}

// ---------- Gerçekçi yapı taşları ----------
const PT = (c, rx = 1, ry = 1, o = {}) => texMat('paint', c, rx, ry, { metalness: 0.25, ...o });
const MT = (c, rx = 1, ry = 1, o = {}) => texMat('metal', c, rx, ry, { metalness: 0.6, ...o });
const WD = (c, rx = 1, ry = 1, o = {}) => texMat('wood', c, rx, ry, o);
// boru: a→b arasında, istenirse dirsekli
function pipe(g, a, b, r, m, seg = 10) {
  const d = new THREE.Vector3().subVectors(b, a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), m);
  c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); g.add(c);
  return c;
}
function pipeRun(g, pts, r, m) {
  for (let i = 0; i < pts.length - 1; i++) pipe(g, pts[i], pts[i + 1], r, m);
  for (let i = 1; i < pts.length - 1; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 10, 8), m); s.position.copy(pts[i]); g.add(s); }
}
// korkuluk: noktalar boyunca dikmeler + iki yatay boru
function railing(g, pts, y, h, m, r = 0.022) {
  const P = pts.map(([x, z]) => new THREE.Vector3(x, y, z));
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], n = Math.max(1, Math.round(a.distanceTo(b) / 0.6));
    for (let k = 0; k <= n; k++) { const q = a.clone().lerp(b, k / n); pipe(g, q, q.clone().setY(y + h), r * 0.8, m, 6); }
    pipe(g, a.clone().setY(y + h), b.clone().setY(y + h), r, m, 8); pipe(g, a.clone().setY(y + h * 0.5), b.clone().setY(y + h * 0.5), r * 0.8, m, 6);
  }
}
// yuvarlak köşeli dikdörtgen şekli
function rrect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
// içinde pencere boşlukları olan duvar paneli (ön perde): pencere arkasına manzara düzlemi konur
function windowWall(w, h, holes, mat, depth = 0.07) {
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0);
  for (const [cx, cy, hw, hh, r] of holes) { const p = rrect(hw, hh, r); const pts = p.getPoints(8).map(v => new THREE.Vector2(v.x + cx, v.y + cy)); sh.holes.push(new THREE.Path(pts.reverse())); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 8 });
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.2, uv.getY(i) / 1.2);
  return new THREE.Mesh(geo, mat);
}
// lomboz: pirinç çerçeve + cam (dışarısı) + perde
function porthole(g, x, y, z, r, ry = 0, curtain = null) {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; g.add(grp);
  const brass = M(0xb08a4a, { metalness: 0.85, roughness: 0.35 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.16, 10, 28), brass); grp.add(rim);
  const gl = new THREE.Mesh(new THREE.CircleGeometry(r, 28), viewMat('side')); gl.position.z = -0.01; grp.add(gl);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, b = box(0.03, 0.03, 0.04, brass, Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25, 0); grp.add(b); }
  if (curtain) for (const sx of [-1, 1]) { const c = box(r * 0.75, r * 2.8, 0.03, texMat('cloth', curtain, 1, 2), sx * r * 1.35, -r * 0.2, 0.05); grp.add(c); }
  return grp;
}
function fluor(g, x, y, z, len, ry = 0) {             // floresan armatür (ışık yanınca parlar)
  const m = new THREE.MeshStandardMaterial({ color: 0xf4f6f7, emissive: 0xf2f6ff, emissiveIntensity: 0 });
  const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; g.add(f);
  f.add(box(len + 0.08, 0.05, 0.14, M(0xdfe3e6), 0, 0.03, 0)); const tube = box(len, 0.04, 0.08, m, 0, -0.01, 0); f.add(tube);
  return m;
}

// Ortak oda kabuğu + ışık düzeni (jeneratör kapalıyken yalnız kırmızımsı acil durum ışığı)
// Yıpranma: duvar diplerinde kir ve sürtme izi, tavandan inen pas akıntıları, köşelerde küf;
// zeminde ayak izi lekeleri, kenarlarda birikmiş kir (makine dairesinde yağ lekeleri)
function grime(m, kind, w, d, amt) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvG = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vG;
      float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(gh(i),gh(i+vec2(1,0)),f.x), mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x), f.y); }
      float gf(vec2 p){ return gn(p)*0.5 + gn(p*2.1)*0.3 + gn(p*4.3)*0.2; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float gK = 0.0, rK = 0.0, oil = 0.0;
      {
        vec2 hv = vec2(${(w / 2).toFixed(2)}, ${(d / 2).toFixed(2)});
        ${kind === 'floor' ? `
        vec2 e = hv - abs(vG.xz);
        float edge = 1.0 - smoothstep(0.0, 0.45, min(e.x, e.y));
        gK = edge * 0.55 + smoothstep(0.55, 0.85, gf(vG.xz * 2.2)) * 0.4 + smoothstep(0.6, 0.8, gf(vG.xz * 7.0 + 3.0)) * 0.2;
        rK = smoothstep(0.7, 0.9, gf(vG.xz * 1.3 + 9.0)) * 0.5;
        oil = smoothstep(0.62, 0.72, gf(vG.xz * 0.9 + 21.0));` : `
        vec2 wc = vec2(vG.x + vG.z, vG.y);
        float bottom = 1.0 - smoothstep(0.0, 0.35, vG.y);
        float col = floor(wc.x * 3.0), pick = step(0.72, gh(vec2(col, 2.0)));
        float w2 = 1.0 - abs(fract(wc.x * 3.0) - 0.5) * 2.0;
        float drip = pick * smoothstep(0.8, 0.99, w2) * smoothstep(0.3, 0.8, gf(vec2(col * 0.3, vG.y * 0.9 + gh(vec2(col, 5.0)) * 4.0)));
        float corner = 1.0 - smoothstep(0.0, 0.5, min(hv.x - abs(vG.x), hv.y - abs(vG.z)) + 0.05);
        gK = bottom * (0.5 + 0.5 * gf(wc * vec2(3.0, 8.0))) * 0.7 + corner * smoothstep(0.45, 0.75, gf(wc * 3.0)) * 0.6 + smoothstep(0.62, 0.85, gf(wc * 1.6)) * 0.25;
        rK = drip * 0.9;`}
        gK *= ${amt.toFixed(2)}; rK *= ${amt.toFixed(2)}; oil *= ${(kind === 'floor' && amt > 0.8 ? 1 : 0).toFixed(1)};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.09, 0.04) * (0.7 + 0.6 * gn(vG.xy * 9.0)), clamp(rK, 0.0, 1.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.16, 0.14), clamp(gK, 0.0, 0.75));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.03, 0.035), oil * 0.85);
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + rK * 0.3 + gK * 0.15, 0.0, 1.0);
      roughnessFactor = mix(roughnessFactor, 0.12, oil);`);
  };
  m.customProgramCacheKey = () => 'grime' + kind + w + d + amt;
  return m;
}

function shell(w, d, h, { floor = 0x4a4f52, wall = 0xd9dcd6, ceil = false, floorTex = 'concrete', wallTex = 'paint', dirt = 0.6, back = true, old = false, floorB = null, seed = 1, ceilColor = null } = {}) {
  const scene = new THREE.Scene();
  scene.background = backdrop();
  const g = new THREE.Group(); scene.add(g);
  // old: koridordaki gibi eski, terk edilmeye yüz tutmuş dokular (pas akıntısı, dökülmüş boya, aşınmış muşamba, lekeli tavan)
  const hexCss = c => '#' + new THREE.Color(c).getHexString(), fB = floorB ?? new THREE.Color(floor).multiplyScalar(0.82).getHex();
  const fl = box(w, 0.1, d, old ? oldFloorMat(hexCss(floor), hexCss(fB), w / 2, d / 2, seed) : grime(texMat(floorTex, floor, w / 1.4, d / 1.4), 'floor', w, d, dirt), 0, -0.05, 0); g.add(fl);
  const wB = old ? oldWallMat(hexCss(wall), w / 2.4, 1, seed + 2) : grime(texMat(wallTex, wall, w / 1.6, h / 1.6), 'wall', w, d, dirt), wS = old ? oldWallMat(hexCss(wall), d / 2.4, 1, seed + 4) : grime(texMat(wallTex, wall, d / 1.6, h / 1.6), 'wall', w, d, dirt);
  wB.side = wS.side = THREE.DoubleSide;
  // Yan duvarlar ayrı gruplarda: kamera bir duvarın dışına geçince o duvar gizlenir (maket ev görünümü)
  const gB = new THREE.Group(), gL = new THREE.Group(), gR = new THREE.Group(); g.add(gB, gL, gR);
  if (back) gB.add(box(w, h, 0.08, wB, 0, h / 2, -d / 2));            // arka duvar
  gL.add(box(0.08, h, d, wS, -w / 2, h / 2, 0));            // sol duvar
  gR.add(box(0.08, h, d, wS, w / 2, h / 2, 0));             // sağ duvar
  // Ön duvar ve tavan: kamera oda içinde kalır, her yöne dönüşte oda ekranı doldurur (dışarıdaki boşluk görünmez)
  const gF = new THREE.Group(), gC = new THREE.Group(); g.add(gF, gC);
  const wF = wB.clone(); wF.side = THREE.DoubleSide;
  gF.add(box(w, h, 0.08, wF, 0, h / 2, d / 2));
  gC.add(box(w, 0.08, d, old ? (() => { const cm = oldCeilMat(w / 2, d / 2, seed + 1); if (ceilColor != null) cm.color.set(ceilColor); return cm; })() : M(ceil ? 0xbfc3bd : 0x8f948f), 0, h, 0));
  scene.userData.walls = [{ g: gL, axis: 'x', lim: -w / 2, sign: -1 }, { g: gR, axis: 'x', lim: w / 2, sign: 1 }, { g: gB, axis: 'z', lim: -d / 2, sign: -1 },
    { g: gF, axis: 'z', lim: d / 2, sign: 1 }, { g: gC, axis: 'y', lim: h, sign: 1 }];
  scene.userData.box = { w, d, h };
  // Ön duvar ve tavan ayrıntıları (kamera artık oda içinde; arkaya dönünce de gerçek bir duvar görünsün)
  {
    const dk = new THREE.Color(wall).multiplyScalar(0.78).getHex(), fm = texMat('paint', dk, 1, 2, { metalness: 0.3 });
    for (let x = -w / 2 + 0.9; x < w / 2 - 0.3; x += 1.1) gF.add(box(0.07, h, 0.05, fm, x, h / 2, d / 2 - 0.065));
    gF.add(box(w, 0.09, 0.03, M(0x2a2f33, { roughness: 0.6 }), 0, 0.045, d / 2 - 0.055));
    const plan = planSign(); plan.position.set(w / 2 - 0.55, h * 0.66, d / 2 - 0.05); plan.rotation.y = Math.PI; gF.add(plan);
    gF.add(box(0.66, 0.44, 0.02, M(0x8a8f92, { metalness: 0.5 }), w / 2 - 0.55, h * 0.66, d / 2 - 0.035));
    gF.add(box(0.08, 0.12, 0.02, M(0xf2f2ee), w / 2 - 0.12, 0.72, d / 2 - 0.05));   // ışık anahtarı
    const cg = M(ceil ? 0xa9ada8 : 0x7f847f);
    if (!old) { for (let x = -w / 2 + 0.6; x < w / 2 - 0.1; x += 0.6) gC.add(box(0.025, 0.012, d - 0.1, cg, x, h - 0.046, 0));
    for (let z = -d / 2 + 0.6; z < d / 2 - 0.1; z += 0.6) gC.add(box(w - 0.1, 0.012, 0.025, cg, 0, h - 0.046, z)); }
    const dif = box(0.36, 0.02, 0.36, M(0xe6e8e6, { metalness: 0.3 }), -w / 4, h - 0.05, d / 4); gC.add(dif);
    for (let i = 0; i < 4; i++) gC.add(box(0.3, 0.012, 0.018, M(0x6a7074), -w / 4, h - 0.062, d / 4 - 0.12 + i * 0.08));
  }
  shipDetails(back ? g : new THREE.Group(), w, d, h, wall, { gB: back ? gB : new THREE.Group(), gL, gR });
  // kesit kenarı (koyu çerçeve)
  const frame = M(0x1d2b3a);
  g.add(box(w + 0.2, 0.12, 0.12, frame, 0, -0.06, d / 2), box(0.12, h + 0.2, 0.12, frame, -w / 2 - 0.04, h / 2, d / 2), box(0.12, h + 0.2, 0.12, frame, w / 2 + 0.04, h / 2, d / 2));
  if (ceil) g.add(box(w + 0.2, 0.12, 0.12, frame, 0, h + 0.04, d / 2));
  const hemi = new THREE.HemisphereLight(0xdde7f0, 0x20262c, 0.25); scene.add(hemi);
  scene.environment = roomEnv();
  const lamp = new THREE.PointLight(0xfff0d6, 0, w * 2.2, 1.4); lamp.position.set(0, h - 0.15, 0.2); scene.add(lamp);
  lamp.castShadow = true; lamp.shadow.mapSize.set(512, 512); lamp.shadow.bias = -0.003; lamp.shadow.radius = 3;
  const lampMesh = box(0.5, 0.05, 0.18, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d6, emissiveIntensity: 0 }), 0, h - 0.04, 0); g.add(lampMesh);
  const emer = new THREE.PointLight(0xff5a3c, 0, w * 1.8, 1.6); emer.position.set(w / 2 - 0.3, h - 0.25, -d / 2 + 0.3); scene.add(emer);
  const fill = new THREE.DirectionalLight(0xb8c8d8, 0.25); fill.position.set(1, 3, 5); scene.add(fill);
  const lights = (k, t) => {
    lamp.intensity = 16 * k; lampMesh.material.emissiveIntensity = 1.5 * k;
    emer.intensity = (1 - k) * (3 + Math.sin(t * 2) * 0.5);
    hemi.intensity = (0.16 + 0.55 * k) * _comp; fill.intensity = (0.1 + 0.35 * k) * _comp;
  };
  return { scene, g, gF, gC, lights };
}
function rig(target, dist, pitch = 0.32, yawR = 0.28, fitW = 5) { return { target, dist, yaw: 0, pitch, yawR, pitchR: [0.1, 1.0], fitW }; }

// ---------- Köprüüstü ----------
function bridge() {
  const W = 6.2, D = 3.2, H = 1.95, R = shell(W, D, H, { floor: 0x5a3a28, wall: 0x9a7556, old: true, seed: 91, ceilColor: 0xb89878, back: false, ceil: true });   // diğer odalar gibi eski doku, kahverengi tonda
  const { scene, g } = R;
  // ön camlar: dışarıda deniz ve gökyüzü
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  // Dış manzara hava ve saate göre çizilir; yağmurda camdan süzülen damlalar
  const PAL = {
    day: { clear: ['#5b8db8', '#c9d8e2', '#2a5671', '#173447'], cloudy: ['#7d8890', '#b4bcc1', '#34505f', '#1d3140'], rain: ['#5e676e', '#8d969c', '#2b414e', '#17262f'] },
    dusk: { clear: ['#3d4f78', '#e0a27a', '#3a3f52', '#1c2230'], cloudy: ['#4b4a52', '#8a7a72', '#2e3540', '#171d26'], rain: ['#3c3d44', '#66605e', '#252d36', '#12181f'] },
    night: { clear: ['#05080f', '#141c2a', '#0a1622', '#050b12'], cloudy: ['#07090d', '#111418', '#0a1218', '#05090d'], rain: ['#06080b', '#0e1114', '#091016', '#04080b'] }
  };
  const drops = Array.from({ length: 70 }, () => ({ x: Math.random() * 512, y: Math.random() * 128, v: 6 + Math.random() * 20, r: 1 + Math.random() * 2.2 }));
  let viewKey = '', lastDraw = 0;
  // Manzara artık canlı (güverte sahnesinden); bu tuval yalnızca camdaki yağmur damlalarını çizer (saydam katman)
  function drawView(wx, mood, t) {
    x.clearRect(0, 0, 512, 128);
    if (wx === 'rain') {
      x.fillStyle = 'rgba(200,210,220,0.10)'; x.fillRect(0, 0, 512, 128);
      for (const d of drops) {
        const y = (d.y + t * d.v) % 140 - 6;
        x.strokeStyle = 'rgba(220,232,240,0.45)'; x.lineWidth = d.r * 0.6; x.beginPath(); x.moveTo(d.x, y - d.r * 4); x.lineTo(d.x, y); x.stroke();
        x.fillStyle = 'rgba(235,242,248,0.65)'; x.beginPath(); x.arc(d.x, y, d.r, 0, 7); x.fill();
      }
    }
    view.needsUpdate = true;
  }
  const view = new THREE.CanvasTexture(c); view.colorSpace = THREE.SRGBColorSpace;
  drawView('clear', 'day', 0);
  // ===== Köprüüstü (eski, ahşap koster köprüsü; geniş): maun kaplama perde ve yuvarlak köşeli camlar, maun konsol ve pirinç aletler,
  // ortada klasik ahşap dümen, pirinç pusula ve makine telgrafı, sesli haberleşme boruları, CRT radar, eski VHF ve iskandil,
  // tavanda ahşap kirişler ve pirinç lambalar, duvarda saat ve barometre, arkada flama dolabı, perdeli harita masası, eski telefon.
  const mah = WD(0x7a3f22, 2, 1, { roughness: 0.5 }), mahD = WD(0x4e2614, 1, 1, { roughness: 0.55 }), brass = M(0xb08a4a, { metalness: 0.85, roughness: 0.3 }),
    blackM = M(0x15181b), grey = PT(0x6f767a, 1, 1, { metalness: 0.4, roughness: 0.5 }), cream = M(0xe9e1c8, { roughness: 0.6 });
  // ön perde: 6 büyük yuvarlak köşeli cam
  const holes = []; for (let i = 0; i < 6; i++) holes.push([-W / 2 + 0.6 + i * ((W - 1.2) / 5), 1.38, 0.78, 0.7, 0.14]);
  const fw = windowWall(W, H, holes, oldWallMat('#9a7556', 1 / 2.4, 1 / 1.6, 93)); fw.position.set(0, 0, -D / 2 - 0.02); g.add(fw);
  const vplane = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.0), viewMat('front', view)); vplane.position.set(0, 1.35, -D / 2 - 0.06); g.add(vplane);
  for (const [cx, cy] of holes) {
    const fr = new THREE.Mesh(new THREE.ShapeGeometry(rrect(0.86, 0.78, 0.18)), mahD); fr.position.set(cx, cy, -D / 2 + 0.051); g.add(fr);
    const inner = new THREE.Mesh(new THREE.ShapeGeometry(rrect(0.76, 0.68, 0.13)), viewMat('front', view)); inner.position.set(cx, cy, -D / 2 + 0.053); g.add(inner);
    const uvs = inner.geometry.attributes.uv, pos = inner.geometry.attributes.position; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, (pos.getX(i) + cx + W / 2) / W, (pos.getY(i) + cy - 0.85) / 1.0);
    for (const dx of [-0.43, 0.43]) g.add(box(0.03, 0.03, 0.04, brass, cx + dx, cy, -D / 2 + 0.07));     // pirinç mandal
  }
  // pencere altı pervaz ve maun konsol (boydan boya), üstünde pirinç kenar
  const CZ = -D / 2 + 0.36, CH = 0.92;
  g.add(box(W - 0.2, CH, 0.46, mah, 0, CH / 2, CZ), box(W - 0.16, 0.06, 0.52, mahD, 0, CH + 0.03, CZ + 0.02), box(W - 0.2, 0.02, 0.02, brass, 0, CH + 0.06, CZ + 0.28));
  for (let x = -W / 2 + 0.5; x < W / 2 - 0.3; x += 0.7) { g.add(box(0.55, 0.62, 0.02, mahD, x + 0.3, 0.44, CZ + 0.235)); g.add(box(0.04, 0.04, 0.03, brass, x + 0.5, 0.48, CZ + 0.25)); }
  // tavan: ahşap kirişler, pirinç lambalar (gemi lambası), saat ve barometre
  for (let z = -D / 2 + 0.3; z < D / 2; z += 0.6) g.add(box(W, 0.1, 0.12, mahD, 0, H - 0.05, z));
  const lamps = [];
  for (const [x, z] of [[-1.8, -0.4], [0, 0.4], [1.8, -0.4]]) { g.add(cyl(0.012, 0.18, brass, x, H - 0.17, z, 6)); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), brass).translateX(x).translateY(H - 0.24).translateZ(z));
    const m = new THREE.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xffd9a0, emissiveIntensity: 0 }); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), m).translateX(x).translateY(H - 0.3).translateZ(z)); lamps.push(m); }
  const dialTex = (kind) => { const c2 = document.createElement('canvas'); c2.width = c2.height = 128; const y = c2.getContext('2d');
    y.fillStyle = '#f3efe4'; y.beginPath(); y.arc(64, 64, 60, 0, 7); y.fill(); y.strokeStyle = '#333'; y.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const a2 = i / 12 * Math.PI * 2; y.beginPath(); y.moveTo(64 + Math.cos(a2) * 48, 64 + Math.sin(a2) * 48); y.lineTo(64 + Math.cos(a2) * 56, 64 + Math.sin(a2) * 56); y.stroke(); }
    if (kind === 'tel') { y.font = '700 11px serif'; y.fillStyle = '#7a1f1a'; y.textAlign = 'center'; ['FULL', 'HALF', 'SLOW', 'STOP', 'SLOW', 'HALF', 'FULL'].forEach((w, i) => { const a2 = Math.PI + (i / 6) * Math.PI; y.fillText(w, 64 + Math.cos(a2) * 36, 64 + Math.sin(a2) * 36 + 4); }); }
    y.lineWidth = 4; y.beginPath(); y.moveTo(64, 64); y.lineTo(kind === 'tel' ? 64 : 64, kind === 'tel' ? 22 : 24); if (kind === 'clock') { y.moveTo(64, 64); y.lineTo(94, 70); } y.stroke();
    const tx = new THREE.CanvasTexture(c2); tx.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.4 }); };
  for (const [x, k] of [[-W / 2 + 0.25, 'clock'], [-W / 2 + 0.25, 'baro']]) {
    const zz = k === 'clock' ? -0.55 : -0.05, face = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), dialTex(k)); face.position.set(x - 0.2, 1.55, zz); face.rotation.y = Math.PI / 2; g.add(face);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 24), brass); ring.position.copy(face.position); ring.rotation.y = Math.PI / 2; g.add(ring);
  }
  // orta: klasik ahşap dümen (maun jant, 8 kollu, pirinç göbek) ve dümen kaidesi
  { const sw = new THREE.Group(); sw.position.set(0, 0, -0.35); g.add(sw);
    sw.add(box(0.42, 1.0, 0.38, mah, 0, 0.5, 0), box(0.46, 0.05, 0.42, mahD, 0, 1.02, 0), box(0.2, 0.2, 0.2, brass, 0, 1.02, 0.18));
    const wheel = new THREE.Group(); wheel.position.set(0, 1.12, 0.32); sw.add(wheel);
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 32), mah));
    for (let i = 0; i < 8; i++) { const a2 = i / 8 * Math.PI * 2, sp = box(0.025, 0.46, 0.025, mahD); sp.position.set(Math.cos(a2) * 0.23, Math.sin(a2) * 0.23, 0); sp.rotation.z = a2 - Math.PI / 2; wheel.add(sp);
      const hd = cyl(0.022, 0.12, mah, Math.cos(a2) * 0.4, Math.sin(a2) * 0.4, 0, 8); hd.rotation.z = a2 - Math.PI / 2; wheel.add(hd); }
    const hub = cyl(0.06, 0.06, brass, 0, 0, 0, 16); hub.rotation.x = Math.PI / 2; wheel.add(hub); }
  // pirinç pusula (binnacle) ve makine telgrafı
  { const b2 = new THREE.Group(); b2.position.set(-0.9, 0, -0.25); g.add(b2);
    b2.add(cyl(0.16, 1.0, mah, 0, 0.5, 0, 16), cyl(0.2, 0.06, brass, 0, 1.02, 0, 20), new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x8fb0c2, { roughness: 0.05, metalness: 0.3 })).translateY(1.05));
    for (const sx of [-1, 1]) b2.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), M(0x2c4a7a, { metalness: 0.5, roughness: 0.3 })).translateX(sx * 0.27).translateY(0.98)); }
  for (const tx of [0.9, 1.35]) { const tg = new THREE.Group(); tg.position.set(tx, 0, -0.3); g.add(tg);
    tg.add(cyl(0.1, 0.95, brass, 0, 0.48, 0, 14), cyl(0.2, 0.12, brass, 0, 1.05, 0, 24).rotateX(Math.PI / 2));
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), dialTex('tel')); f.position.set(0, 1.05, 0.065); tg.add(f);
    const h = box(0.03, 0.3, 0.03, M(0x8a1f1a), 0.04, 1.2, 0.09); h.rotation.z = 0.5; tg.add(h); }
  // konsol üstü: CRT radar (gri kasa, yeşil ekran, gölgelik), iskandil, GPS, VHF, sesli haberleşme boruları
  const scr = [];
  const radarBox = new THREE.Group(); radarBox.position.set(2.1, CH + 0.06, CZ + 0.02); g.add(radarBox);
  radarBox.add(box(0.62, 0.48, 0.42, grey, 0, 0.24, 0)); const hood = box(0.46, 0.06, 0.32, blackM, 0, 0.5, 0.12); hood.rotation.x = 0.4; radarBox.add(hood);
  const radar = new THREE.Mesh(new THREE.CircleGeometry(0.19, 32), new THREE.MeshStandardMaterial({ color: 0x06120c, emissive: 0x2bd17e, emissiveIntensity: 0 })); radar.position.set(0, 0.27, 0.215); radarBox.add(radar);
  for (let i = 0; i < 4; i++) radarBox.add(cyl(0.025, 0.03, blackM, -0.22 + i * 0.15, 0.06, 0.22, 10).rotateX(Math.PI / 2));
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.012), new THREE.MeshBasicMaterial({ color: 0x9bffcf, transparent: true, opacity: 0 })); sweep.geometry.translate(0.09, 0, 0); sweep.position.set(0, 0, 0.004); radar.add(sweep);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.175, 0.185, 32), new THREE.MeshBasicMaterial({ color: 0x2bd17e, transparent: true, opacity: 0 })); ring.position.z = 0.003; radar.add(ring);
  const blip = new THREE.Mesh(new THREE.CircleGeometry(0.012, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0 })); blip.position.set(0.08, 0.1, 0.005); radar.add(blip);
  { const s1 = box(0.3, 0.2, 0.04, new THREE.MeshStandardMaterial({ color: 0x0a1410, emissive: 0x7cff9a, emissiveIntensity: 0 }), 1.35, CH + 0.4, CZ - 0.12); g.add(s1); scr.push(s1);
    g.add(box(0.38, 0.28, 0.2, grey, 1.35, CH + 0.35, CZ - 0.24)); }                                     // GPS
  { const s2 = box(0.22, 0.16, 0.04, new THREE.MeshStandardMaterial({ color: 0x140a06, emissive: 0xff9a3a, emissiveIntensity: 0 }), -2.05, CH + 0.36, CZ - 0.12); g.add(s2); scr.push(s2);
    g.add(box(0.3, 0.26, 0.2, grey, -2.05, CH + 0.33, CZ - 0.24)); }                                    // iskandil
  for (const vx of [-0.45, 0.45]) {                                                                       // sesli haberleşme boruları
    pipe(g, V(vx, 0.1, CZ + 0.26), V(vx, 1.15, CZ + 0.26), 0.03, brass);
    const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.035, 0.1, 14, 1, true), brass); mouth.position.set(vx, 1.2, CZ + 0.26); g.add(mouth); }
  // sol duvar: VHF telsiz (rafta), eski telefon
  const radio = box(0.3, 0.26, 0.46, MT(0x3a4148), -W / 2 + 0.2, 1.12, -0.3); g.add(radio);
  g.add(box(0.32, 0.04, 0.56, mahD, -W / 2 + 0.2, 0.97, -0.3), box(0.06, 0.16, 0.05, blackM, -W / 2 + 0.37, 1.16, -0.05));
  const radioLed = box(0.02, 0.04, 0.04, new THREE.MeshBasicMaterial({ color: 0x331111 }), -W / 2 + 0.355, 1.2, -0.45); g.add(radioLed);
  g.add(box(0.06, 0.24, 0.14, M(0x1a1a1a), -W / 2 + 0.06, 1.3, 0.5), box(0.08, 0.06, 0.18, M(0x1a1a1a), -W / 2 + 0.1, 1.4, 0.5));
  // kaptan koltuğu (ahşap, deri minder)
  { const ch = new THREE.Group(); ch.position.set(-0.55, 0, 0.35); g.add(ch);
    ch.add(cyl(0.05, 0.6, mahD, 0, 0.3, 0, 10), box(0.5, 0.08, 0.48, mah, 0, 0.64, 0), box(0.46, 0.06, 0.44, M(0x3a2418, { roughness: 0.5 }), 0, 0.7, 0), box(0.5, 0.5, 0.06, mah, 0, 0.96, 0.22));
    for (const sx of [-1, 1]) ch.add(box(0.05, 0.05, 0.4, mahD, sx * 0.25, 0.84, 0.02)); ch.add(cyl(0.22, 0.04, mahD, 0, 0.02, 0, 16)); }
  // zemin: koyu döşeme tahtası, dümen önünde ahşap ızgara
  for (let i = 0; i < 10; i++) g.add(box(0.07, 0.035, 0.7, WD(0x9a6a3a), -0.6 + i * 0.13, 0.02, 0.05));
  // arka sol: perdeli harita masası; arka sağ: flama dolabı ve dürbün kutusu
  { const mx = -W / 2 + 0.75, mz = D / 2 - 0.55;
    g.add(box(1.2, 0.06, 0.8, mah, mx, 0.9, mz), box(1.15, 0.84, 0.74, mahD, mx, 0.44, mz));
    for (let i = 0; i < 3; i++) g.add(box(1.05, 0.2, 0.01, mah, mx, 0.2 + i * 0.25, mz - 0.375), box(0.14, 0.02, 0.03, brass, mx, 0.26 + i * 0.25, mz - 0.39));
    const cc = document.createElement('canvas'); cc.width = 256; cc.height = 180; const cx2 = cc.getContext('2d');
    cx2.fillStyle = '#efe8d2'; cx2.fillRect(0, 0, 256, 180); cx2.fillStyle = '#e6d6a0'; cx2.beginPath(); cx2.moveTo(0, 0); cx2.lineTo(140, 0); cx2.bezierCurveTo(110, 50, 70, 70, 30, 120); cx2.lineTo(0, 140); cx2.fill();
    cx2.strokeStyle = '#7aa7c7'; for (let k = 0; k < 4; k++) { cx2.beginPath(); cx2.moveTo(0, 150 - k * 10); cx2.bezierCurveTo(60, 100 - k * 12, 110, 70 - k * 12, 160 - k * 8, 0); cx2.stroke(); }
    cx2.fillStyle = '#4a6a85'; cx2.font = '9px serif'; for (let k = 0; k < 16; k++) cx2.fillText(String(10 + (k * 7) % 40), 120 + (k % 4) * 30, 60 + Math.floor(k / 4) * 28);
    cx2.strokeStyle = '#c0281e'; cx2.lineWidth = 1.5; cx2.beginPath(); cx2.moveTo(230, 170); cx2.lineTo(175, 95); cx2.stroke(); cx2.beginPath(); cx2.arc(175, 95, 6, 0, 7); cx2.stroke();
    const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
    const chart = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.7), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.9 })); chart.rotation.x = -Math.PI / 2; chart.position.set(mx, 0.932, mz); g.add(chart);
    const ruler = box(0.55, 0.008, 0.07, new THREE.MeshStandardMaterial({ color: 0xd6e4ea, transparent: true, opacity: 0.6 }), mx + 0.05, 0.94, mz + 0.05); ruler.rotation.y = 0.5; g.add(ruler);
    g.add(box(0.28, 0.035, 0.2, M(0x5a1f1a), mx - 0.35, 0.95, mz + 0.18));                                // seyir defteri
    pipe(g, V(mx + 0.45, 0.93, mz + 0.3), V(mx + 0.45, 1.3, mz + 0.3), 0.012, brass); g.add(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.09, 14, 1, true), M(0x2e5d3a)).translateX(mx + 0.3).translateY(1.25).translateZ(mz + 0.2));
    pipe(g, V(mx + 0.45, 1.3, mz + 0.3), V(mx + 0.3, 1.29, mz + 0.2), 0.012, brass);
  }
  { const fx = W / 2 - 0.7, fz = D / 2 - 0.2;                                                               // flama dolabı
    g.add(box(1.0, 0.9, 0.3, mah, fx, 1.0, fz));
    const fc = [0xc0281e, 0xf2c21b, 0x1f4a8a, 0xffffff, 0x2e8b3e, 0x111111];
    for (let r2 = 0; r2 < 3; r2++) for (let c = 0; c < 5; c++) { g.add(box(0.17, 0.25, 0.01, mahD, fx - 0.4 + c * 0.2, 0.7 + r2 * 0.29, fz - 0.15)); g.add(box(0.12, 0.08, 0.02, M(fc[(r2 * 5 + c) % 6], { roughness: 0.9 }), fx - 0.4 + c * 0.2, 0.67 + r2 * 0.29, fz - 0.16)); }
    g.add(box(0.36, 0.2, 0.16, mahD, fx - 1.0, 1.25, fz)); }
  const exitAt = V(-W / 2 + 0.15, 1.25, -D / 2 + 0.75);   // koridora çıkış kapısı
  return {
    exit: { floor: 2, at: exitAt }, scene, cam: rig(V(0, 0.8, 0), 6.4, 0.62, 0.28, 6.2),
    walk: [V(-0.5, 0, 1.0), V(0.9, 0, 0.6), V(2.0, 0, 0.4), V(-1.6, 0, 0.5), V(0.4, 0, 0.6)], fitH: H, fitD: D,
    spots: { radio: V(-W / 2 + 0.3, 1.45, -0.3), wheel: V(0, 1.5, -0.2) },
    work: { radio: V(-W / 2 + 0.75, 0, -0.3), watch: V(0.05, 0, 0.45) }, workFace: { radio: -Math.PI / 2, watch: Math.PI },
    idle: { deniz: V(0.05, 0, 0.5), riza: V(1.0, 0, 0.6), hamdi: V(1.8, 0, 0.5), levan: V(-1.5, 0, 0.6), yasar: V(-0.9, 0, 0.9) },
    face: { deniz: Math.PI },
    update(t, s, k) {
      R.lights(k, t);
      if (s) {
        const wx = s.weather || 'clear', mood = s.phase === 'night' ? 'night' : s.phase === 'evening' ? 'dusk' : 'day', key = wx + mood;
        if (key !== viewKey || (wx === 'rain' && t - lastDraw > 0.12)) { viewKey = key; lastDraw = t; drawView(wx, mood, t); }
      }
      for (const lm of lamps) lm.emissiveIntensity = k * 1.4;
      for (const sc of scr) sc.material.emissiveIntensity = k * (0.5 + 0.1 * Math.sin(t * 3 + sc.position.x));
      radar.material.emissiveIntensity = k * 0.22; ring.material.opacity = k * 0.7; sweep.rotation.z = -t * 1.6; sweep.material.opacity = k * 0.9;
      blip.material.opacity = k * (0.5 + 0.5 * Math.max(0, Math.cos(-t * 1.6 - Math.atan2(0.16, 0.12))));
      radioLed.material.color.setHex(k > 0.5 ? (Math.sin(t * 4) > 0 ? 0x5cff8a : 0x1a6b34) : 0x331111);
    }
  };
}

// ---------- Kaptan kamarası ----------
function captain() {
  // Fotoğraftaki gibi: beyaz duvar, koyu kırmızı zemin, altı çekmeceli gömme ahşap yatak, perdeli lomboz,
  // kitap rafı, yeşil deri kanepe, ahşap kapı, klima, masa ve kasa
  const W = 3.6, D = 2.6, H = 1.65, R = shell(W, D, H, { floor: 0x5a2a20, wall: 0xdcd6c6, old: true, seed: 61 });
  const { scene, g } = R;
  const oak = texMat('ash', 0xc9955a, 1, 1, { roughness: 0.5 }), oakD = texMat('ash', 0x9a6a3a, 1, 1);
  // gömme yatak: kasa + 3 çekmece + pervaz + yatak + mavi desenli örtü + yastık
  const bed = new THREE.Group(); bed.position.set(-0.55, 0, -0.75); g.add(bed);
  bed.add(box(1.7, 0.42, 0.95, oak, 0, 0.21, 0));
  for (let i = 0; i < 3; i++) { bed.add(box(0.48, 0.14, 0.02, oakD, -0.55 + i * 0.55, 0.22, 0.48)); bed.add(box(0.08, 0.025, 0.02, M(0x6a4a2a), -0.55 + i * 0.55, 0.24, 0.495)); }
  bed.add(box(1.74, 0.05, 0.99, oakD, 0, 0.44, 0));
  bed.add(box(1.62, 0.1, 0.88, M(0xf0ede6, { roughness: 0.9 }), 0, 0.51, 0));
  bed.add(box(1.3, 0.05, 0.9, texMat('cloth', 0x3b4f80, 3, 2, { roughness: 0.95 }), 0.12, 0.58, 0.01));
  bed.add(box(0.32, 0.09, 0.55, M(0xf6f4ef, { roughness: 0.95 }), -0.66, 0.6, -0.05));
  // perdeli lomboz ve kitap rafı
  porthole(g, -0.55, 1.18, -D / 2 + 0.06, 0.16, 0, 0x1f4a3a);
  const shelf = box(0.55, 0.04, 0.16, oak, 0.25, 1.15, -D / 2 + 0.1); g.add(shelf);
  const bookC = [0x7a2a22, 0x2a4a6a, 0xc9a55a, 0x3a5a3a, 0x8a6a4a, 0x5a2a4a];
  for (let i = 0; i < 9; i++) { const bk = box(0.04, 0.15 + (i % 3) * 0.02, 0.12, M(bookC[i % 6], { roughness: 0.8 }), 0.04 + i * 0.05, 1.25, -D / 2 + 0.1); bk.rotation.z = i === 8 ? 0.3 : 0; g.add(bk); }
  // klima, masa, seyir defteri, masa lambası, kasa
  g.add(box(0.55, 0.32, 0.22, PT(0x9a9c96), 0.25, 0.4, -D / 2 + 0.13));
  for (let i = 0; i < 5; i++) g.add(box(0.48, 0.015, 0.01, M(0x5a5c58), 0.25, 0.32 + i * 0.04, -D / 2 + 0.245));
  g.add(box(1.0, 0.05, 0.55, oak, 1.15, 0.72, -0.9), box(0.05, 0.7, 0.5, oakD, 0.68, 0.35, -0.9), box(0.4, 0.66, 0.5, oakD, 1.43, 0.35, -0.9));
  const log = box(0.34, 0.04, 0.25, M(0x5a1f1a), 1.0, 0.77, -0.9); log.rotation.y = 0.2; g.add(log);
  const lampL = new THREE.PointLight(0xffc66b, 0, 3, 2); lampL.position.set(1.4, 1.0, -0.95); scene.add(lampL);
  g.add(cyl(0.015, 0.28, M(0x8a6a3a, { metalness: 0.8 }), 1.4, 0.88, -0.95), new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.09, 16, 1, true), M(0x1f4a3a)).translateX(1.4).translateY(1.04).translateZ(-0.95));
  g.add(box(0.48, 0.52, 0.42, PT(0x3e4449, 1, 1, { metalness: 0.5 }), 1.45, 0.26, 0.55));
  g.add(cyl(0.05, 0.03, M(0xc9b36b, { metalness: 0.9 }), 1.45, 0.34, 0.77, 16).rotateX(Math.PI / 2));
  // yeşil deri kanepe (sol duvar boyunca, kapının önünde değil)
  const leather = M(0x1f3a33, { roughness: 0.45 });
  g.add(box(0.5, 0.36, 1.0, oakD, -W / 2 + 0.3, 0.18, 0.55), box(0.48, 0.12, 0.98, leather, -W / 2 + 0.3, 0.42, 0.55), box(0.12, 0.42, 0.98, leather, -W / 2 + 0.11, 0.66, 0.55));
  // ahşap kapı (sağ duvar) ve yuvarlak duvar saati
  g.add(box(0.05, 1.32, 0.68, oak, W / 2 - 0.07, 0.68, 0.05), box(0.06, 1.4, 0.78, oakD, W / 2 - 0.05, 0.7, 0.05));
  for (let i = 0; i < 2; i++) g.add(box(0.02, 0.5, 0.52, oakD, W / 2 - 0.1, 0.4 + i * 0.6, 0.05));
  g.add(cyl(0.02, 0.06, M(0xc9b36b, { metalness: 0.9 }), W / 2 - 0.12, 0.7, -0.18).rotateZ(Math.PI / 2));
  const photo = box(0.24, 0.18, 0.02, M(0x222222), 1.15, 1.2, -D / 2 + 0.06); g.add(photo);
  // basamak: "CAPTAIN"
  const step = box(0.36, 0.14, 0.22, WD(0xcfc4b0), -0.4, 0.07, 0.0); g.add(step);
  const cap = label('CAPTAIN', 0.3, 0.06, '#cfc4b0', '#9a2a22'); cap.rotation.x = -Math.PI / 2; cap.position.set(-0.4, 0.142, 0.0); g.add(cap);
  // --- Gerçekçilik ekleri: gardırop, halı, masa sandalyesi, duvarda gemi tablosu ---
  {
    const oak2 = texMat('ash', 0xc9955a, 1, 2, { roughness: 0.5 }), oakD2 = texMat('ash', 0x9a6a3a, 1, 1);
    g.add(box(0.78, 1.45, 0.48, oak2, W / 2 - 0.45, 0.725, D / 2 - 0.28), box(0.01, 1.3, 0.01, M(0x6a4a2a), W / 2 - 0.45, 0.75, D / 2 - 0.52));   // köşede (kameranın önünü kapatmasın)
    for (const x of [-0.05, 0.05]) g.add(box(0.02, 0.12, 0.03, M(0xc9b36b, { metalness: 0.9 }), W / 2 - 0.45 + x, 0.8, D / 2 - 0.53));
    const rug = box(1.3, 0.008, 0.85, texMat('cloth', 0x8a2a24, 3, 2, { roughness: 1 }), 0.2, 0.005, 0.25); g.add(rug);
    g.add(box(1.36, 0.009, 0.91, texMat('cloth', 0xd9c79a, 3, 2), 0.2, 0.003, 0.25));
    const chair = new THREE.Group(); chair.position.set(1.12, 0, -0.38); chair.rotation.y = Math.PI; g.add(chair);
    chair.add(box(0.42, 0.05, 0.42, M(0x1f3a33, { roughness: 0.5 }), 0, 0.45, 0), box(0.42, 0.45, 0.05, oakD2, 0, 0.7, -0.19));
    for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) chair.add(box(0.04, 0.45, 0.04, oakD2, x, 0.22, z));
    const pc = document.createElement('canvas'); pc.width = 128; pc.height = 80; const px = pc.getContext('2d');
    const gr = px.createLinearGradient(0, 0, 0, 80); gr.addColorStop(0, '#9fc3dc'); gr.addColorStop(0.6, '#2f5f7f'); gr.addColorStop(1, '#1d3c52'); px.fillStyle = gr; px.fillRect(0, 0, 128, 80);
    px.fillStyle = '#1f3a66'; px.fillRect(20, 46, 90, 10); px.fillStyle = '#8e2d22'; px.fillRect(20, 56, 90, 5); px.fillStyle = '#f1f1ee'; px.fillRect(84, 34, 20, 12); px.fillRect(40, 26, 3, 20); px.fillRect(62, 26, 3, 20);
    const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.32), new THREE.MeshBasicMaterial({ map: pt })); pic.position.set(-0.6, 1.1, D / 2 - 0.05); pic.rotation.y = Math.PI; g.add(pic);
    g.add(box(0.56, 0.38, 0.02, oakD2, -0.6, 1.1, D / 2 - 0.035));
  }

  const exitAt = V(-W / 2 + 0.15, 1.2, -D / 2 + 0.75);   // koridora çıkış kapısı
  return {
    exit: { floor: 2, at: exitAt }, scene, cam: rig(V(0, 0.75, 0), 5.0, 0.62, 0.28, 3.6),
    fitH: H, fitD: D,
    spots: { desk: V(1.1, 1.3, -0.9), safe: V(1.45, 0.9, 0.55) },
    idle: {}, face: {},
    update(t, s, k) { R.lights(k, t); lampL.intensity = 1.2 + 1.5 * k; }
  };
}

// ---------- Mürettebat kamaraları: iki katlı kesit (üstte 3, altta 2 kamara + duş) ----------
function cabins() {
  const scene = new THREE.Scene(); scene.background = backdrop();
  const g = new THREE.Group(); scene.add(g);
  const CW = 1.7, D = 2.2, H = 1.55, wall = grime(PT(0xeceae3, 1, 1, { metalness: 0.1 }), 'wall', 99, D, 0.4); wall.side = THREE.DoubleSide;
  const cabFloor = grime(PT(0x4a1812, 1.2, 1.6), 'floor', 99, D, 0.45), bedWood = texMat('ash', 0xc9955a, 1, 1, { roughness: 0.5 }), bedWoodD = texMat('ash', 0x9a6a3a, 1, 1);
  const hemi = new THREE.HemisphereLight(0xdde7f0, 0x20262c, 0.25); scene.add(hemi);
  scene.environment = roomEnv();
  const fill = new THREE.DirectionalLight(0xb8c8d8, 0.2); fill.position.set(1, 3, 5); scene.add(fill);
  const lamps = [], emers = [];
  const layout = [['riza', -1, 1], ['hamdi', 0, 1], ['yasar', 1, 1], ['levan', -1, 0], ['deniz', 0, 0], [null, 1, 0]];
  const beds = {};
  const decor = {
    riza: m => m.add(box(0.22, 0.16, 0.02, M(0x222222), 0.3, 1.0, -D / 2 + 0.06)),            // kızının fotoğrafı
    hamdi: m => m.add(box(0.3, 0.3, 0.3, M(0x5a6a3a), 0.45, 0.15, 0.2)),                       // alet çantası
    yasar: m => m.add(cyl(0.12, 0.2, M(0xb0b6ba), 0.45, 0.72, -0.8)),                            // demlik
    levan: m => { const f = box(0.5, 0.32, 0.01, M(0xffffff), 0.25, 1.0, -D / 2 + 0.06); m.add(f); m.add(box(0.5, 0.06, 0.012, M(0xd62e2e), 0.25, 1.0, -D / 2 + 0.065), box(0.06, 0.32, 0.012, M(0xd62e2e), 0.25, 1.0, -D / 2 + 0.065)); }, // bayrak
    deniz: m => m.add(box(0.36, 0.02, 0.26, M(0x30363c), 0.45, 0.76, -0.8))                     // dizüstü
  };
  const NAMES = { riza: 'RIZA', hamdi: 'HAMDİ', yasar: 'YAŞAR', levan: 'LEVAN', deniz: 'DENİZ' };
  for (const [who, cx, cy] of layout) {
    const m = new THREE.Group(); m.position.set(cx * CW, cy * (H + 0.12), 0); g.add(m);
    m.add(box(CW, 0.1, D, cabFloor, 0, -0.05, 0), box(CW, H, 0.08, wall, 0, H / 2, -D / 2), box(0.08, H, D, wall, -CW / 2, H / 2, 0));
    if (cx === 1) m.add(box(0.08, H, D, wall, CW / 2, H / 2, 0));
    const lamp = new THREE.PointLight(0xfff0d6, 0, 3.2, 1.6); lamp.position.set(0, H - 0.2, 0.2); m.add(lamp); lamps.push(lamp);
    const em = new THREE.PointLight(0xff5a3c, 0, 2.6, 1.8); em.position.set(0.5, H - 0.3, -0.6); m.add(em); emers.push(em);
    if (!who) { // duş ve lavabo
      m.add(box(0.7, 0.05, 0.7, M(0xe9eef3), -0.3, 0.03, -0.55), box(0.04, 1.2, 0.04, M(0xb0b6ba), -0.3, 0.6, -0.85), box(0.45, 0.12, 0.3, M(0xe9eef3), 0.45, 0.7, -0.85));
      continue;
    }
    // gömme ranza: ahşap kasa, 2 çekmece, beyaz çarşaf, desenli battaniye, yastık
    m.add(box(0.78, 0.32, 1.72, bedWood, -0.42, 0.16, -0.15), box(0.82, 0.04, 1.76, bedWoodD, -0.42, 0.34, -0.15));
    for (let i = 0; i < 2; i++) m.add(box(0.02, 0.12, 0.6, bedWoodD, -0.02, 0.17, -0.55 + i * 0.75));
    m.add(box(0.72, 0.08, 1.64, M(0xf0ede6, { roughness: 0.9 }), -0.42, 0.4, -0.15), box(0.74, 0.04, 1.2, texMat('cloth', [0x3b4f80, 0x5a4a3a, 0x3a5a4a, 0x6a3030, 0x404a5a][Object.keys(decor).indexOf(who)], 2, 3, { roughness: 0.95 }), -0.42, 0.45, 0.05));
    m.add(box(0.4, 0.08, 0.28, M(0xf6f4ef, { roughness: 0.95 }), -0.42, 0.48, -0.8));
    porthole(m, -0.42, 1.05, -D / 2 + 0.06, 0.12, 0, 0x1f4a3a);
    m.add(box(0.45, 1.15, 0.42, bedWoodD, 0.58, 0.58, 0.62), box(0.02, 1.0, 0.36, bedWood, 0.355, 0.58, 0.62)); // ahşap dolap
    m.add(box(0.5, 0.04, 0.4, bedWood, 0.48, 0.68, -0.6), box(0.04, 0.66, 0.36, bedWoodD, 0.7, 0.34, -0.6));
    decor[who](m);
    const nm = label(NAMES[who], 0.9, 0.18); nm.position.set(0, H - 0.18, -D / 2 + 0.06); m.add(nm);
    beds[who] = new THREE.Vector3(-0.42 + cx * CW, cy * (H + 0.12) + 0.4, -0.15);
  }
  const frame = M(0x1d2b3a);
  g.add(box(3 * CW + 0.2, 0.12, 0.12, frame, 0, -0.06, D / 2), box(3 * CW + 0.2, 0.12, 0.12, frame, 0, H + 0.06, D / 2), box(3 * CW + 0.2, 0.12, 0.12, frame, 0, 2 * H + 0.18, D / 2));
  const idle = {}, standAt = {};
  for (const [who, cx, cy] of layout) if (who) standAt[who] = V(0.15 + cx * CW, cy * (H + 0.12), 0.25);
  return {
    scene, cam: rig(V(0, H + 0.05, 0), 7.6, 0.14, 0.22, 5.1),
    spots: {}, idle: standAt, beds, face: {},
    update(t, s, k) {
      for (const l of lamps) l.intensity = 9 * k;
      for (const e of emers) e.intensity = (1 - k) * (2 + Math.sin(t * 2) * 0.3);
      hemi.intensity = 0.07 + 0.55 * k; fill.intensity = 0.05 + 0.3 * k;
    }
  };
}

// ---------- Salon ve kuzine ----------
function mess() {
  const W = 5.0, D = 2.8, H = 1.65, R = shell(W, D, H, { floor: 0x6d6a5e, wall: 0xdcd7c8, old: true, seed: 71 });
  const { scene, g } = R;
  // kuzine (sol): ocak, tezgâh, soğuk oda kapısı
  g.add(box(1.8, 0.62, 0.6, texMat('metal', 0xc9ced2, 2, 1, { metalness: 0.7, roughness: 0.6 }), -1.5, 0.31, -D / 2 + 0.35));
  const pot = cyl(0.17, 0.22, M(0x8e969c, { metalness: 0.6 }), -1.9, 0.73, -D / 2 + 0.35); g.add(pot);
  const steam = [];
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })); p.userData.k = i / 4; g.add(p); steam.push(p); }
  const cold = box(0.7, 1.3, 0.08, M(0xcfd8dc, { metalness: 0.4 }), -2.1, 0.65, 0.2); cold.rotation.y = Math.PI / 2; g.add(cold);
  g.add(box(0.05, 0.3, 0.05, M(0x444444), -2.04, 0.7, 0.45));
  // kiler rafı: yiyecek seviyesine göre dolu/boş
  const shelf = new THREE.Group(); shelf.position.set(-0.1, 0, -D / 2 + 0.18); g.add(shelf);
  for (const y of [0.55, 0.95, 1.35]) shelf.add(box(1.1, 0.04, 0.3, M(0x7a5634), 0, y, 0));
  const cans = [];
  const canM = [M(0xc8643b), M(0xd9a520), M(0x6a9c4e), M(0xe9eef3)];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) { const c = cyl(0.045, 0.12, canM[(i + row) % 4], -0.46 + i * 0.13, 0.63 + row * 0.4, 0, 10); shelf.add(c); cans.push(c); }
  // su deposu göstergesi
  const tank = box(0.35, 1.0, 0.35, M(0x9fb7c8), 0.9, 0.5, -D / 2 + 0.25); g.add(tank);
  const lvl = box(0.06, 1, 0.02, new THREE.MeshBasicMaterial({ color: 0x4fb3ff }), 0.9, 0, -D / 2 + 0.44); g.add(lvl);
  // salon (sağ): masa ve banklar
  g.add(box(1.6, 0.06, 0.8, texMat('ash', 0xa8784a, 2, 1), 1.5, 0.7, 0.2), box(0.08, 0.68, 0.08, M(0x2b3138), 1.5, 0.35, 0.2));
  g.add(box(1.6, 0.36, 0.32, M(0x3d5a7a), 1.5, 0.18, -0.45), box(1.6, 0.36, 0.32, M(0x3d5a7a), 1.5, 0.18, 0.85));
  const tv = box(0.6, 0.36, 0.04, new THREE.MeshStandardMaterial({ color: 0x0b0f14, emissive: 0x6fa7cc, emissiveIntensity: 0 }), 1.5, 1.2, -D / 2 + 0.06); g.add(tv);
  // --- Gerçekçilik ekleri: buzdolabı, mikrodalga ve su ısıtıcılı tezgâh, ocak davlumbazı, evye, üst dolaplar, duvar saati ---
  {
    const st = texMat('metal', 0xc9ced2, 1, 2, { metalness: 0.7, roughness: 0.5 }), wh = M(0xeef0ee, { roughness: 0.4 }), dk = M(0x2a2f33);
    g.add(box(0.6, 1.25, 0.55, wh, -2.15, 0.625, D / 2 - 0.3), box(0.02, 0.5, 0.03, dk, -1.88, 0.85, D / 2 - 0.58), box(0.58, 0.01, 0.01, dk, -2.15, 0.88, D / 2 - 0.575));
    g.add(box(0.9, 0.7, 0.42, WD(0x8a6a4a), -1.2, 0.35, D / 2 - 0.23), box(0.94, 0.04, 0.46, M(0x3a3d40), -1.2, 0.72, D / 2 - 0.23));
    g.add(box(0.45, 0.26, 0.32, wh, -1.35, 0.87, D / 2 - 0.22), box(0.28, 0.18, 0.01, M(0x111417), -1.4, 0.87, D / 2 - 0.385));
    g.add(cyl(0.07, 0.18, st, -0.9, 0.83, D / 2 - 0.25, 12));
    // davlumbaz + baca
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 0.24, 4, 1), st); hood.rotation.y = Math.PI / 4; hood.scale.set(1, 1, 0.7); hood.position.set(-1.9, 1.32, -D / 2 + 0.3); g.add(hood);
    g.add(box(0.2, H - 1.44, 0.2, st, -1.9, (H + 1.44) / 2, -D / 2 + 0.2));
    // evye ve batarya
    g.add(box(0.42, 0.03, 0.34, M(0x777d82, { metalness: 0.8, roughness: 0.25 }), -0.95, 0.625, -D / 2 + 0.35));
    pipeRun(g, [V(-0.95, 0.62, -D / 2 + 0.12), V(-0.95, 0.85, -D / 2 + 0.12), V(-0.95, 0.85, -D / 2 + 0.28)], 0.015, st);
    // üst dolaplar
    g.add(box(0.7, 0.42, 0.3, WD(0xa98458), -1.05, 1.25, -D / 2 + 0.16), box(0.01, 0.4, 0.01, M(0x5a4a3a), -1.05, 1.25, -D / 2 + 0.315));
    // duvar saati
    const ck = cyl(0.12, 0.03, wh, -0.3, 1.25, D / 2 - 0.05, 20); ck.rotation.x = Math.PI / 2; g.add(ck);
    g.add(box(0.012, 0.09, 0.01, dk, -0.3, 1.28, D / 2 - 0.07), box(0.07, 0.012, 0.01, dk, -0.27, 1.25, D / 2 - 0.07));
  }

  const exitAt = V(-W / 2 + 0.15, 1.2, -D / 2 + 0.75);   // koridora çıkış kapısı
  return {
    exit: { floor: 1, at: exitAt }, scene, cam: rig(V(0, 0.75, 0), 6.2, 0.62, 0.28, 5.0),
    walk: [V(0.3, 0, 0.3), V(-0.8, 0, 0.7), V(-1.6, 0, -0.35), V(0.3, 0, -0.55), V(0.35, 0, -0.95)], fitH: H, fitD: D,
    // Masa ve bankların içinden geçmesinler: masa tarafına banka arkasındaki koridordan girilir
    route(a, b) {
      const inT = q => q.x > 0.55, lane = q => q.z < 0.2 ? -0.82 : 1.2, pts = [];
      if (inT(a)) { pts.push(V(a.x, 0, lane(a))); if (!inT(b) || lane(a) !== lane(b)) pts.push(V(0.42, 0, lane(a))); }
      if (inT(b)) { if (!inT(a) || lane(a) !== lane(b)) pts.push(V(0.42, 0, lane(b))); pts.push(V(b.x, 0, lane(b))); }
      return pts;
    },
    spots: { stove: V(-1.6, 1.25, -0.9), table: V(1.5, 1.2, 0.2) },
    work: { cook: V(-1.75, 0, -0.18), bread: V(-1.05, 0, -0.18) }, workFace: { cook: Math.PI, bread: Math.PI },
    idle: { yasar: V(-1.5, 0, -0.2) },
    seats: { riza: V(1.0, 0, -0.45), hamdi: V(1.6, 0, -0.45), levan: V(2.1, 0, -0.45), deniz: V(1.2, 0, 0.85), yasar: V(1.9, 0, 0.85) },
    face: { yasar: Math.PI },
    update(t, s, k) {
      R.lights(k, t);
      const food = s ? s.res.f : 50, shown = Math.round(cans.length * Math.min(1, food / 80));
      cans.forEach((c, i) => { c.visible = i < shown; });
      const w = s ? s.res.w / 100 : 0.5; lvl.scale.y = Math.max(0.02, w); lvl.position.y = 0.02 + w * 0.5;
      tv.material.emissiveIntensity = k * (0.3 + 0.15 * Math.sin(t * 7));
      for (const p of steam) { p.userData.k = (p.userData.k + 0.006) % 1; const q = p.userData.k; p.position.set(-1.9 + Math.sin(q * 6 + t) * 0.04, 0.88 + q * 0.6, -D / 2 + 0.35); p.material.opacity = k * 0.35 * (1 - q); p.scale.setScalar(0.6 + q * 1.5); }
    }
  };
}

// ---------- Makine dairesi ----------
// Fotoğraftaki gibi: her yer beyaz boyalı, tavana yakın boru demetleri, ortada silindir kapakları sıralı ana makine,
// etrafında beyaz korkuluklu ızgara yürüme yolu, mavi pompa motorları, gri basınç tankı, floresan lambalar.
function engine() {
  const W = 5.4, D = 3.2, H = 2.2, R = shell(W, D, H, { floor: 0x4a2a20, wall: 0xd8d8d0, old: true, seed: 81 });
  const { scene, g } = R;
  const white = PT(0xeef0ee, 2, 1, { roughness: 0.4 }), grey = PT(0x8e9498, 1, 1, { roughness: 0.45, metalness: 0.4 }),
    greyD = PT(0x6c7276, 1, 1, { metalness: 0.45 }), blue = PT(0x1f4f9a, 1, 1, { roughness: 0.35, metalness: 0.4 }),
    insul = texMat('cloth', 0xc9cdd0, 4, 1, { roughness: 0.9 }), red = PT(0xb02a22), steelPlate = MT(0x9aa2a6, 2, 1, { roughness: 0.5 });
  // ana makine: kaide, blok, 6 silindir kapağı, egzoz manifoldu (durgun — gemi hacizli)
  const me = new THREE.Group(); me.position.set(-1.05, 0, -0.45); g.add(me);
  me.add(box(2.5, 0.25, 1.0, greyD, 0, 0.125, 0), box(2.3, 0.55, 0.8, grey, 0, 0.52, 0));
  for (let i = 0; i < 6; i++) {
    const x = -0.95 + i * 0.38, hd = new THREE.Group(); hd.position.set(x, 0.8, 0); me.add(hd);
    hd.add(box(0.32, 0.22, 0.6, grey, 0, 0.11, 0)); const cap = cyl(0.13, 0.08, greyD, 0, 0.26, 0, 16); hd.add(cap);
    hd.add(box(0.06, 0.06, 0.06, MT(0x3a3e42), 0, 0.32, 0)); hd.add(box(0.2, 0.04, 0.04, red, 0, 0.18, 0.31));
  }
  pipe(me, new THREE.Vector3(-1.2, 1.25, -0.25), new THREE.Vector3(1.2, 1.25, -0.25), 0.11, insul, 14);
  for (let i = 0; i < 6; i++) pipe(me, new THREE.Vector3(-0.95 + i * 0.38, 1.0, -0.2), new THREE.Vector3(-0.95 + i * 0.38, 1.2, -0.25), 0.05, insul);
  // yürüme yolu (ızgara saç) + beyaz korkuluk
  g.add(box(W - 0.4, 0.04, 0.55, steelPlate, 0, 0.02, 0.55));
  railing(g, [[-2.5, 0.25], [0.3, 0.25]], 0.04, 0.55, white);
  railing(g, [[0.3, 0.25], [0.3, -0.95]], 0.04, 0.55, white);
  // jeneratör (çalışınca titrer, volan döner): mavi motor + gri alternatör
  const gen = new THREE.Group(); gen.position.set(1.4, 0, -0.6); g.add(gen);
  gen.add(box(1.3, 0.14, 0.62, greyD, 0, 0.07, 0));
  const mot = cyl(0.24, 0.7, blue, -0.25, 0.4, 0, 20); mot.rotation.z = Math.PI / 2; gen.add(mot);
  for (let i = 0; i < 6; i++) { const fin = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.015, 6, 20), blue); fin.rotation.y = Math.PI / 2; fin.position.set(-0.52 + i * 0.1, 0.4, 0); gen.add(fin); }
  gen.add(box(0.42, 0.44, 0.5, grey, 0.35, 0.36, 0));
  const fly = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 22), MT(0xaab2b8, 1, 1, { metalness: 0.85 })); fly.rotation.z = Math.PI / 2; fly.position.set(0.62, 0.38, 0); gen.add(fly);
  fly.add(box(0.08, 0.46, 0.06, PT(0xc8643b), 0, 0, 0));
  const genLed = box(0.07, 0.07, 0.02, new THREE.MeshBasicMaterial({ color: 0x441111 }), 0.35, 0.5, 0.26); gen.add(genLed);
  // pompa motorları (mavi) ve vanalar
  for (const [x, z] of [[-2.2, 1.05], [2.15, 0.75]]) {
    const pm = new THREE.Group(); pm.position.set(x, 0, z); g.add(pm);
    pm.add(box(0.5, 0.1, 0.32, greyD, 0, 0.05, 0)); const pmot = cyl(0.12, 0.36, blue, 0, 0.42, 0, 16); pm.add(pmot); pm.add(box(0.22, 0.16, 0.22, grey, 0, 0.18, 0));
    const vw = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16), red); vw.position.set(0.18, 0.5, 0.12); pm.add(vw);
  }
  // basınç tankı (gri-yeşil, kubbeli) = günlük yakıt tankı, seviye göstergesiyle
  const vess = new THREE.Group(); vess.position.set(2.25, 0, -1.05); g.add(vess);
  const vm = PT(0x7d8a82, 1, 2, { roughness: 0.4, metalness: 0.4 });
  vess.add(cyl(0.32, 1.5, vm, 0, 0.95, 0, 24)); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), vm); dome.position.y = 1.7; vess.add(dome);
  for (const y of [0.5, 1.4]) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.025, 6, 24), white); band.rotation.x = Math.PI / 2; band.position.y = y; vess.add(band); }
  vess.add(box(0.5, 0.2, 0.5, greyD, 0, 0.1, 0));
  const fuel = box(0.05, 1, 0.02, new THREE.MeshBasicMaterial({ color: 0xe0a943 }), 1.9, 0, -0.78); g.add(fuel);
  g.add(box(0.09, 1.25, 0.03, M(0x1d2328), 1.9, 0.72, -0.79));
  // boru demetleri: arka duvar boyunca beyaz kalın borular (dirsekli), kırmızı yangın hattı, gri izoleli dikey borular
  pipeRun(g, [new THREE.Vector3(-W / 2 + 0.3, 1.9, -D / 2 + 0.2), new THREE.Vector3(1.0, 1.9, -D / 2 + 0.2), new THREE.Vector3(1.0, 1.1, -D / 2 + 0.2), new THREE.Vector3(1.0, 1.1, -0.9)], 0.07, white);
  pipeRun(g, [new THREE.Vector3(-W / 2 + 0.3, 1.72, -D / 2 + 0.16), new THREE.Vector3(W / 2 - 0.3, 1.72, -D / 2 + 0.16)], 0.045, white);
  pipeRun(g, [new THREE.Vector3(-W / 2 + 0.3, 2.02, -D / 2 + 0.3), new THREE.Vector3(W / 2 - 0.3, 2.02, -D / 2 + 0.3)], 0.05, red);
  pipeRun(g, [new THREE.Vector3(-W / 2 + 0.25, 2.1, -0.6), new THREE.Vector3(-W / 2 + 0.25, 0.3, -0.6), new THREE.Vector3(-1.9, 0.3, -0.6)], 0.08, insul);
  pipeRun(g, [new THREE.Vector3(-W / 2 + 0.25, 2.1, 0.2), new THREE.Vector3(-W / 2 + 0.25, 0.6, 0.2), new THREE.Vector3(-2.0, 0.6, 0.6), new THREE.Vector3(-2.0, 0.42, 1.05)], 0.06, white);
  pipeRun(g, [new THREE.Vector3(W / 2 - 0.25, 2.1, 0.75), new THREE.Vector3(W / 2 - 0.25, 0.42, 0.75), new THREE.Vector3(2.15, 0.42, 0.75)], 0.06, white);
  for (const x of [-1.6, -0.2, 1.4]) pipe(g, new THREE.Vector3(x, 1.72, -D / 2 + 0.16), new THREE.Vector3(x, 2.2, -D / 2 + 0.16), 0.03, greyD);
  for (const [x, y] of [[-0.6, 1.9], [0.4, 1.72]]) { const vw = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.014, 6, 16), red); vw.position.set(x, y, -D / 2 + 0.32); g.add(vw); }
  // elektrik panoları (açık gri) ve uyarı levhaları
  for (let i = 0; i < 3; i++) { g.add(box(0.06, 0.55, 0.42, PT(0xd8dcda), -W / 2 + 0.09, 1.1, 0.75 - i * 0.48)); g.add(box(0.01, 0.06, 0.06, new THREE.MeshBasicMaterial({ color: i === 1 ? 0x2bd17e : 0xd93a2a }), -W / 2 + 0.125, 1.25, 0.65 - i * 0.48)); }
  const lamps = [fluor(g, -1.6, H - 0.1, -D / 2 + 0.45, 0.8), fluor(g, 0.6, H - 0.1, -D / 2 + 0.45, 0.8), fluor(g, 1.9, H - 0.1, 0.4, 0.8, Math.PI / 2)];
  // tezgâh ve el feneri
  g.add(box(1.0, 0.06, 0.45, WD(0x6b5a48), -1.6, 0.78, 1.25), box(0.06, 0.75, 0.4, greyD, -2.05, 0.38, 1.25));
  const torch = new THREE.SpotLight(0xfff2cc, 0, 6, 0.5, 0.6, 1.5); torch.position.set(1.6, 1.5, 0.6); torch.target.position.set(1.4, 0.3, -0.6); scene.add(torch, torch.target);
  // --- Gerçekçilik ekleri: tezgâh + mengene, alet panosu, yağ varilleri, gösterge panosu, vana volanları ---
  {
    const bench = PT(0x5c6a72, 1, 1, { metalness: 0.4 }), steelB = M(0x7d868c, { metalness: 0.6, roughness: 0.45 }), redV = M(0xb02a22, { metalness: 0.3 });
    g.add(box(1.4, 0.06, 0.55, WD(0x7a5a3a), -1.6, 0.82, D / 2 - 0.33));
    for (const x of [-2.25, -0.95]) g.add(box(0.05, 0.8, 0.5, bench, x, 0.4, D / 2 - 0.33));
    g.add(box(1.3, 0.04, 0.45, bench, -1.6, 0.25, D / 2 - 0.33));
    g.add(box(0.18, 0.12, 0.14, bench, -1.1, 0.91, D / 2 - 0.4), box(0.05, 0.04, 0.2, steelB, -1.1, 0.95, D / 2 - 0.52));
    g.add(box(1.3, 0.7, 0.02, M(0xc9b48a), -1.6, 1.35, D / 2 - 0.04));
    const tl = M(0x2a2f33);
    for (let i = 0; i < 7; i++) { const t = box(0.04, 0.22 + (i % 3) * 0.06, 0.02, tl, -2.1 + i * 0.16, 1.35, D / 2 - 0.06); t.rotation.z = (i % 2 ? 0.15 : -0.1); g.add(t); }
    for (const [x, c] of [[1.85, 0x2f6fb3], [2.32, 0xb02a22]]) { const dr = cyl(0.21, 0.6, PT(c), x, 0.3, D / 2 - 0.3, 18); g.add(dr); for (const y of [0.12, 0.48]) g.add(cyl(0.215, 0.02, M(0x222), x, y, D / 2 - 0.3, 18)); }
    g.add(box(0.85, 0.52, 0.04, bench, 0.5, 1.45, D / 2 - 0.05));
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d');
    gx.fillStyle = '#f4f2ea'; gx.beginPath(); gx.arc(32, 32, 30, 0, 7); gx.fill(); gx.strokeStyle = '#222'; gx.lineWidth = 3; gx.stroke();
    gx.strokeStyle = '#2e7d32'; gx.lineWidth = 5; gx.beginPath(); gx.arc(32, 32, 22, 2.4, 4.2); gx.stroke(); gx.strokeStyle = '#c62828'; gx.beginPath(); gx.arc(32, 32, 22, 5.6, 7.0); gx.stroke();
    gx.strokeStyle = '#111'; gx.lineWidth = 3; gx.beginPath(); gx.moveTo(32, 32); gx.lineTo(20, 18); gx.stroke();
    const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.075, 20), new THREE.MeshBasicMaterial({ map: gt })); f.position.set(0.22 + (i % 3) * 0.28, 1.55 - Math.floor(i / 3) * 0.22, D / 2 - 0.075); f.rotation.set(0, Math.PI, i * 0.6); g.add(f); }
    for (const [x, y] of [[-0.3, 1.75], [1.2, 1.75], [2.3, 1.2]]) { const hw = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 16), redV); hw.position.set(x, y, D / 2 - 0.16); g.add(hw); g.add(cyl(0.05, 0.12, steelB, x, y, D / 2 - 0.1, 10).rotateX(Math.PI / 2)); }
    pipeRun(g, [V(-0.3, 1.75, D / 2 - 0.1), V(-0.3, H - 0.25, D / 2 - 0.1), V(2.3, H - 0.25, D / 2 - 0.1), V(2.3, 1.2, D / 2 - 0.1)], 0.045, PT(0x2f6b3a));
  }

  const exitAt = V(-W / 2 + 0.15, 1.3, -D / 2 + 0.75);   // koridora çıkış kapısı
  return {
    exit: { floor: 0, at: exitAt }, scene, cam: rig(V(0, 0.9, 0), 7.0, 0.62, 0.28, 5.4),
    walk: [V(0.6, 0, 0.55), V(-1.5, 0, 0.6), V(-0.4, 0, 0.6), V(1.6, 0, 0.3), V(0.7, 0, -0.4)], fitH: H, fitD: D,
    spots: { gen: V(1.4, 1.0, -0.2), tank: V(2.25, 2.0, -1.05), evap: V(-1.2, 1.2, -0.6) },
    idle: { riza: V(0.6, 0, 0.55) },
    work: { gen: V(1.3, 0, 0.15), maint: V(1.9, 0, -0.45), water: V(-1.2, 0, 0.2) },
    face: { riza: Math.PI },
    workFace: { gen: Math.PI, maint: Math.PI / 2, water: Math.PI },
    update(t, s, k, dt, busy) {
      R.lights(k, t);
      for (const lm of lamps) lm.emissiveIntensity = k * 1.4;
      const on = s && s.gen === 'on';
      fly.rotation.x += on ? dt * 18 : 0;
      gen.position.y = on ? Math.sin(t * 60) * 0.006 : 0;
      genLed.material.color.setHex(on ? 0x3cff7a : 0x441111);
      const f = s ? s.res.u / 100 : 0.5; fuel.scale.y = Math.max(0.02, f * 1.2); fuel.position.y = 0.12 + f * 0.6;
      torch.intensity = busy && !on ? 8 : 0;
    }
  };
}

// ---------- Ambar ----------
function hold(cargo, no = 1) {
  // Uzun, boş ambar (gemi balastta): paslı yan duvarlar ve postalar, enine kaynak dikişli paslı taban saçı,
  // yer yer su birikintisi ve çamur, üstte turuncu mezarna kenarı, köşede dikey merdiven, yukarıdan gün ışığı.
  const W = no === 1 ? 15.0 : 11.6, D = 4.2, H = 3.2, R = shell(W, D, H, { floor: 0x4e3624, wall: 0x5e2a1e, ceil: false, floorTex: 'metal', wallTex: 'paint', dirt: 1.0 });
  const { scene, g } = R;
  const rustW = grime(PT(0x52261a, 1, 2, { roughness: 0.85 }), 'wall', W, D, 1.0), seam = PT(0x3e2418, 1, 1, { roughness: 0.9 });
  for (let x = -W / 2 + 0.7; x < W / 2 - 0.3; x += 0.75) g.add(box(0.06, H, 0.09, rustW, x, H / 2, -D / 2 + 0.09));
  for (let i = 0; i < 5; i++) { g.add(box(0.09, H, 0.06, rustW, -W / 2 + 0.09, H / 2, -D / 2 + 0.5 + i * 0.8)); g.add(box(0.09, H, 0.06, rustW, W / 2 - 0.09, H / 2, -D / 2 + 0.5 + i * 0.8)); }
  for (let x = -W / 2 + 1.2; x < W / 2; x += 1.8) g.add(box(0.05, 0.022, D - 0.2, seam, x, 0.011, 0));
  g.add(box(W - 0.2, 0.022, 0.05, seam, 0, 0.011, -0.6), box(W - 0.2, 0.022, 0.05, seam, 0, 0.011, 0.9));
  // su birikintileri (parlak, koyu) ve çamur lekeleri
  const pud = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.55 });
  for (const [x, z, r] of (no === 1 ? [[-4.5, 0.6, 0.7], [1.2, -0.8, 0.5], [5.4, 1.1, 0.9], [-1.8, 1.4, 0.4]] : [[-3.2, -0.9, 0.6], [2.6, 0.9, 0.8], [0.2, 1.5, 0.35]])) { const p = new THREE.Mesh(new THREE.CircleGeometry(r, 20), pud); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.015, z); p.scale.y = 0.6; g.add(p); }
  // üst mezarna kenarı, merdiven
  const coam = PT(0xc0502e, 2, 1, { roughness: 0.6 });
  g.add(box(W, 0.16, 0.22, coam, 0, H, -D / 2 + 0.11), box(0.22, 0.16, D, coam, -W / 2 + 0.11, H, 0), box(0.22, 0.16, D, coam, W / 2 - 0.11, H, 0));
  const lad = PT(0x6a6e72, 1, 1, { metalness: 0.5 });
  g.add(box(0.04, H, 0.04, lad, -W / 2 + 0.22, H / 2, -D / 2 + 0.38), box(0.04, H, 0.04, lad, -W / 2 + 0.62, H / 2, -D / 2 + 0.38));
  for (let i = 0; i < 10; i++) g.add(box(0.4, 0.03, 0.03, lad, -W / 2 + 0.42, 0.25 + i * 0.3, -D / 2 + 0.38));
  // temizlik takımı: kova, süpürge, kazıyıcı (işin yerinde)
  const bucket = cyl(0.13, 0.26, PT(0x2f6fb3), 2.4, 0.13, 0.3, 14); g.add(bucket);
  const broom = new THREE.Group(); broom.position.set(2.1, 0, 0.55); broom.rotation.z = 0.35; g.add(broom);
  broom.add(cyl(0.015, 1.2, texMat('ash', 0xb08a5a), 0, 0.6, 0, 6), box(0.32, 0.06, 0.08, M(0x5a4a3a), 0, 0.03, 0));
  const sky = new THREE.DirectionalLight(0xdfe9f2, 1.6); sky.position.set(0.5, 8, 1); scene.add(sky);
  for (const x of [-4, 0.5, 5]) { const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.8, H, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xdfe9f2, transparent: true, opacity: 0.04, depthWrite: false, side: THREE.DoubleSide })); shaft.position.set(x, H / 2, -0.2); g.add(shaft); }
  // --- Gerçekçilik ekleri: kapak altı (tavan) kirişleri ve kuşaklar, panel aralıklarından sızan gün ışığı, uç perdede ikinci merdiven ---
  {
    const beam = PT(0x6e2f22, 1, 1, { roughness: 0.8 }), gC = R.gC;
    gC.add(box(W, 0.01, D, PT(0x5a2a1f, 6, 2, { roughness: 0.85 }), 0, H - 0.046, 0));
    for (let x = -W / 2 + 0.75; x < W / 2; x += 1.5) gC.add(box(0.14, 0.24, D, beam, x, H - 0.17, 0));
    for (const z of [-D / 4, D / 4]) gC.add(box(W, 0.22, 0.14, beam, 0, H - 0.16, z));
    const leak = new THREE.MeshBasicMaterial({ color: 0xfff6dd, transparent: true, opacity: 0.85 });
    for (const x of [-3.75, 0, 3.75]) gC.add(box(0.035, 0.008, D - 0.4, leak, x, H - 0.054, 0));
    const lad2 = PT(0x6a6e72, 1, 1, { metalness: 0.5 });
    g.add(box(0.04, H, 0.04, lad2, W / 2 - 0.22, H / 2, D / 2 - 0.5), box(0.04, H, 0.04, lad2, W / 2 - 0.22, H / 2, D / 2 - 0.9));
    for (let i = 0; i < 10; i++) g.add(box(0.03, 0.03, 0.4, lad2, W / 2 - 0.22, 0.25 + i * 0.3, D / 2 - 0.7));
  }

  // perdeye boyanmış ambar numarası
  { const c2 = document.createElement('canvas'); c2.width = 512; c2.height = 128; const y = c2.getContext('2d');
    y.fillStyle = 'rgba(235,228,210,.82)'; y.font = '800 84px Arial'; y.textAlign = 'center'; y.fillText(`No.${no} HOLD`, 256, 96);
    y.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { y.fillStyle = `rgba(0,0,0,${Math.random() * 0.8})`; y.fillRect(Math.random() * 512, Math.random() * 128, 2 + Math.random() * 9, 2 + Math.random() * 5); }
    const tx = new THREE.CanvasTexture(c2); tx.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.9 })); sg.position.set(0.4, 2.2, -D / 2 + 0.16); g.add(sg); }
  if (no === 2) { bucket.visible = false; broom.visible = false; }
  const exitAt = V(-W / 2 + 0.42, 1.6, -D / 2 + 0.38);   // koridora çıkış kapısı
  if (no === 2) return {
    exit: { floor: 0, at: exitAt }, scene, cam: Object.assign(rig(V(-1.2, 0.6, 0), 8.0, 0.42, 0.28, 4.4), { yaw: Math.PI / 2 }),
    walk: [V(-3, 0, 1.0), V(0, 0, 0.6), V(3, 0, -0.5)], fitH: H, fitD: 3.0, spots: {}, idle: {}, work: {}, face: {}, workFace: {},
    update(t, s, k) { R.lights(Math.max(k, 0.35), t); }
  };
  return {
    exit: { floor: 0, at: exitAt }, scene, cam: Object.assign(rig(V(-1.5, 0.6, 0), 9.0, 0.42, 0.28, 4.4), { yaw: Math.PI / 2 }),   // ambarın ucundan boylamasına bakış
    walk: [V(-4.5, 0, 1.2), V(0, 0, 0.8), V(4, 0, -0.5), V(-2, 0, -1), V(5.5, 0, 1.2)], fitH: H, fitD: 3.0,
    spots: { floor: V(2.4, 1.6, 0.2) },
    idle: { hamdi: V(-4.5, 0, 1.2) },
    work: { clean: V(2.0, 0, 0.1) },
    face: { hamdi: Math.PI * 0.8 },
    workFace: { clean: -0.6 },
    update(t, s, k) { R.lights(Math.max(k, 0.35), t); }
  };
}


// ---------- Eski, terk edilmeye yüz tutmuş gemi dokuları (tuvalde üretilir) ----------
const _tex = {};
function rnd(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
function canvasTex(key, w, h, draw, rx = 1, ry = 1) {
  if (!_tex[key]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; _tex[key] = t; }
  const t = _tex[key].clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return t;
}
// eski boyalı çelik perde: panel dikişleri, perçinler, dipte kir, yukarıdan pas akıntısı, kabarmış/dökülmüş boya
function oldWallMat(base = '#d6d1c2', rx = 2, ry = 1, seed = 7) {
  return new THREE.MeshStandardMaterial({ roughness: 0.85, map: canvasTex('wall' + base + seed, 512, 256, (x, w, h) => {
    const r = rnd(seed);
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '60,50,40' : '255,250,240'},${0.03 + r() * 0.05})`; x.fillRect(r() * w, r() * h, 2 + r() * 10, 2 + r() * 10); }
    for (let px = 0; px <= w; px += 128) { x.fillStyle = 'rgba(70,60,50,.35)'; x.fillRect(px, 0, 3, h); for (let py = 12; py < h; py += 32) { x.fillStyle = 'rgba(80,70,60,.5)'; x.beginPath(); x.arc(px + 9, py, 2.4, 0, 7); x.fill(); } }
    const gr = x.createLinearGradient(0, h * 0.6, 0, h); gr.addColorStop(0, 'rgba(90,70,45,0)'); gr.addColorStop(1, 'rgba(70,52,32,.55)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const sx = r() * w, len = h * (0.25 + r() * 0.6), g2 = x.createLinearGradient(0, 0, 0, len); g2.addColorStop(0, 'rgba(120,58,25,.55)'); g2.addColorStop(1, 'rgba(120,58,25,0)'); x.fillStyle = g2; x.fillRect(sx, 0, 2 + r() * 5, len); }
    for (let i = 0; i < 3; i++) { const cx = r() * w, cy = r() * h, rr = 4 + r() * 10; x.fillStyle = 'rgba(150,145,135,.75)'; x.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, q = rr * (0.6 + r() * 0.6); x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fill(); x.strokeStyle = 'rgba(110,70,40,.6)'; x.lineWidth = 1.5; x.stroke(); }
  }, rx, ry) });
}
// aşınmış muşamba zemin: damalı karolar, sürtme izleri, lekeler, pas halkaları, kenarlarda kir
function oldFloorMat(a = '#4b5148', b = '#3c4139', rx = 3, ry = 1, seed = 11) {
  return new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTex('floor' + a + seed, 512, 256, (x, w, h) => {
    const r = rnd(seed);
    for (let i = 0; i < w / 64; i++) for (let j = 0; j < h / 64; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * 64, j * 64, 64, 64); }
    x.strokeStyle = 'rgba(20,20,18,.4)'; for (let i = 0; i <= w; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j <= h; j += 64) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
    const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(230,225,210,0)'); gr.addColorStop(0.5, 'rgba(230,225,210,.12)'); gr.addColorStop(1, 'rgba(230,225,210,0)'); x.fillStyle = gr; x.fillRect(0, h * 0.3, w, h * 0.4);
    for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '40,28,16' : '90,60,30'},${0.15 + r() * 0.25})`; x.beginPath(); x.ellipse(r() * w, r() * h, 6 + r() * 30, 4 + r() * 18, r() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < 4; i++) { x.strokeStyle = 'rgba(120,60,25,.5)'; x.lineWidth = 3; x.beginPath(); x.arc(r() * w, r() * h, 8 + r() * 10, 0, 7); x.stroke(); }
    for (let i = 0; i < 30; i++) { x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; x.beginPath(); const sx = r() * w, sy = r() * h; x.moveTo(sx, sy); x.lineTo(sx + (r() - 0.5) * 60, sy + (r() - 0.5) * 12); x.stroke(); }
  }, rx, ry) });
}
// eski asma tavan: paneller, su lekeleri, bir iki eksik panel
function oldCeilMat(rx = 3, ry = 1, seed = 5) {
  return new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTex('ceil' + seed, 512, 256, (x, w, h) => {
    const r = rnd(seed);
    x.fillStyle = '#cfcbbd'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(80,70,50,${r() * 0.06})`; x.fillRect(r() * w, r() * h, 3, 3); }
    for (let i = 0; i < 6; i++) { const g2 = x.createRadialGradient(0, 0, 2, 0, 0, 40); g2.addColorStop(0, 'rgba(150,110,50,.5)'); g2.addColorStop(0.7, 'rgba(160,120,60,.25)'); g2.addColorStop(1, 'rgba(160,120,60,0)'); x.save(); x.translate(r() * w, r() * h); x.scale(1 + r(), 0.7 + r() * 0.6); x.fillStyle = g2; x.beginPath(); x.arc(0, 0, 40, 0, 7); x.fill(); x.restore(); }
    x.fillStyle = '#1b1a17'; x.fillRect(256, 0, 128, 128);
    x.strokeStyle = 'rgba(60,55,45,.7)'; x.lineWidth = 4; for (let i = 0; i <= w; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j <= h; j += 128) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
  }, rx, ry) });
}
// pirinç kapı levhası: oyma yazı + alt satır
function doorPlate(title, sub, w = 0.5) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 120; const x = c.getContext('2d');
  const g2 = x.createLinearGradient(0, 0, 320, 120); g2.addColorStop(0, '#c9a45a'); g2.addColorStop(0.5, '#e8cf8a'); g2.addColorStop(1, '#a8843f'); x.fillStyle = g2; x.fillRect(0, 0, 320, 120);
  x.strokeStyle = '#6b4f1c'; x.lineWidth = 6; x.strokeRect(6, 6, 308, 108);
  for (const [px, py] of [[18, 18], [302, 18], [18, 102], [302, 102]]) { x.fillStyle = '#7a5a22'; x.beginPath(); x.arc(px, py, 5, 0, 7); x.fill(); }
  x.fillStyle = '#2b1f0b'; x.textAlign = 'center'; x.font = '700 44px Georgia, "Times New Roman", serif'; x.fillText(title, 160, sub ? 62 : 76);
  if (sub) { x.font = '600 22px Georgia, serif'; x.fillStyle = '#3d2c10'; x.fillText(sub, 160, 96); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 120 / 320), new THREE.MeshBasicMaterial({ map: t }));
}
// kabuk: zemin, 4 duvar, tavan ve ışıklar (eski dokularla); y0: katın yüksekliği
function oldShell(w, d, h, { wall = '#d6d1c2', floorA, floorB, seed = 3 } = {}) {
  const scene = new THREE.Scene(); scene.background = backdrop();
  const g = new THREE.Group(); scene.add(g);
  const hemi = new THREE.HemisphereLight(0xdde7f0, 0x20262c, 0.25); scene.add(hemi); scene.environment = roomEnv();
  const fill = new THREE.DirectionalLight(0xb8c8d8, 0.25); fill.position.set(1, 3, 5); scene.add(fill);
  const lights = (k, t) => { hemi.intensity = (0.16 + 0.55 * k) * _comp; fill.intensity = (0.1 + 0.35 * k) * _comp; };
  const room = (y0, gw = g) => {
    gw.add(box(w, 0.1, d, oldFloorMat(floorA, floorB, w / 2, d / 2, seed + y0 * 3), 0, y0 - 0.05, 0));
    gw.add(box(w, 0.08, d, oldCeilMat(w / 2, d / 2, seed + 1 + y0), 0, y0 + h + 0.04, 0));
    const wm = oldWallMat(wall, w / 2.4, 1, seed + 2 + y0), sm = oldWallMat(wall, d / 2.4, 1, seed + 4 + y0);
    gw.add(box(w, h, 0.08, wm, 0, y0 + h / 2, -d / 2), box(w, h, 0.08, wm, 0, y0 + h / 2, d / 2), box(0.08, h, d, sm, -w / 2, y0 + h / 2, 0), box(0.08, h, d, sm, w / 2, y0 + h / 2, 0));
    const base = M(0x2a2622, { roughness: 0.7 });
    gw.add(box(w, 0.09, 0.03, base, 0, y0 + 0.045, -d / 2 + 0.055), box(w, 0.09, 0.03, base, 0, y0 + 0.045, d / 2 - 0.055), box(0.03, 0.09, d, base, -w / 2 + 0.055, y0 + 0.045, 0), box(0.03, 0.09, d, base, w / 2 - 0.055, y0 + 0.045, 0));
  };
  scene.userData.walls = []; scene.userData.box = { w, d, h, y0: 0 };
  return { scene, g, lights, room };
}

// ---------- Koridor: kıç köşkün içi, üç kat ----------
// Alt kat (ana güverte): makine dairesi, ambar, güverte çıkışı. Orta kat: beş mürettebat kamarası, salon (sofra), güverte çıkışı.
// Üst kat: köprüüstü, kaptan kamarası, köprü kanadına (güverteye) çıkış. Sağ uçta yukarı, sol uçta aşağı merdiven.
// Eski ve neredeyse terk edilmiş: lekeli tavan, pas akıntılı duvarlar, aşınmış muşamba, sarkan kablolar, titreyen bir floresan.
export const CABIN_IDS = ['riza', 'hamdi', 'yasar', 'levan', 'deniz'];
function corridor() {
  const W = 7.6, D = 1.75, H = 1.65, FY = 2.0, FL = [0, FY, 2 * FY];
  const R = oldShell(W, D, H, { wall: '#d8d3c4', floorA: '#4b5148', floorB: '#3c4139', seed: 21 });
  const { scene, g } = R;
  for (const y0 of FL) R.room(y0);
  const doors = {}, spots = {}, lamps = [], flick = [];
  const frameM = PT(0x5c6468, 1, 1, { metalness: 0.4, roughness: 0.6 }), steelD = PT(0x6f7a80, 1, 1, { metalness: 0.5, roughness: 0.6 }), woodD = WD(0x6b4428);
  const doorAt = (key, to, x, y0, side, title, sub, mat = woodD, w = 0.72) => {
    const z = side * (D / 2 - 0.045);
    const grp = new THREE.Group(); grp.position.set(x, y0, z); grp.rotation.y = side > 0 ? Math.PI : 0; g.add(grp);
    grp.add(box(w + 0.14, 1.44, 0.05, frameM, 0, 0.72, 0), box(w, 1.36, 0.05, mat, 0, 0.68, 0.02));
    grp.add(box(0.13, 0.035, 0.05, M(0xb89a58, { metalness: 0.85, roughness: 0.35 }), w / 2 - 0.13, 0.7, 0.06));
    grp.add(box(w * 0.7, 0.14, 0.01, M(0x2b2620, { roughness: 1 }), 0, 0.12, 0.046));        // tekme izi
    const pl = doorPlate(title, sub, 0.5); pl.position.set(0, 1.12, 0.05); grp.add(pl);
    doors[key] = { to, floor: FL.indexOf(y0) };
    spots['door_' + key] = new THREE.Vector3(x, y0 + 1.35, z - side * 0.25);
  };
  // alt kat
  doorAt('engine', 'engine', -2.2, 0, -1, 'MAKİNE', 'ENGINE ROOM', steelD);
  doorAt('hold', 'hold', -0.4, 0, -1, 'AMBAR', 'CARGO HOLD', steelD);
  doorAt('deck0', 'deck', 1.2, 0, 1, 'GÜVERTE', 'MAIN DECK', steelD, 0.8);
  // orta kat
  const NAMES = { riza: ['RIZA', 'Başmakinist'], hamdi: ['HAMDİ', 'Lostromo'], yasar: ['YAŞAR', 'Aşçı'], levan: ['LEVAN', 'Gemici'], deniz: ['DENİZ', '2. Zabit'] };
  [['riza', -2.7, -1], ['hamdi', -1.3, -1], ['yasar', 0.1, -1], ['levan', 1.5, -1], ['deniz', -2.7, 1]].forEach(([id, x, side]) => doorAt('cab_' + id, 'cabin_' + id, x, FY, side, NAMES[id][0], NAMES[id][1]));
  doorAt('mess', 'mess', -1.0, FY, 1, 'SALON', 'MESS', woodD, 0.9);
  doorAt('deck1', 'deck', 0.7, FY, 1, 'GÜVERTE', 'BOAT DECK', steelD, 0.8);
  // üst kat
  doorAt('bridge', 'bridge', -1.6, 2 * FY, -1, 'KÖPRÜÜSTÜ', 'BRIDGE', woodD, 0.8);
  doorAt('captain', 'captain', 0.2, 2 * FY, -1, 'KAPTAN', 'MASTER', woodD);
  doorAt('deck2', 'deck', -0.8, 2 * FY, 1, 'GÜVERTE', 'BRIDGE WING', steelD, 0.8);
  // merdivenler: sağ uçta yukarı (alt ve orta katta), sol uçta aşağı (orta ve üst katta)
  const stM = PT(0x7d8387, 1, 1, { metalness: 0.5, roughness: 0.6 }), rail = M(0xb08a4a, { metalness: 0.8, roughness: 0.35 });
  for (const [k, y0] of [[0, 0], [1, FY]]) {
    for (let i = 0; i < 10; i++) g.add(box(0.24, 0.05, 0.82, stM, 2.5 + i * 0.12, y0 + 0.17 + i * 0.165, -0.25));
    pipe(g, V(2.45, y0 + 0.95, 0.2), V(3.6, y0 + 0.95 + 1.5, 0.2), 0.022, rail);
    doors['up' + k] = { to: 'up', floor: k }; spots['door_up' + k] = new THREE.Vector3(3.0, y0 + 1.25, -0.2);
  }
  for (const [k, y0] of [[1, FY], [2, 2 * FY]]) {
    g.add(box(0.9, 0.012, 0.9, M(0x0c0d0e), -W / 2 + 0.55, y0 + 0.006, -0.2));          // aşağı inen merdiven ağzı
    for (let i = 0; i < 3; i++) g.add(box(0.2, 0.04, 0.8, stM, -W / 2 + 0.25 + i * 0.2, y0 - 0.02 - i * 0.165, -0.2));
    railing(g, [[-W / 2 + 0.1, 0.25], [-W / 2 + 1.0, 0.25], [-W / 2 + 1.0, -0.65]], y0, 0.85, rail, 0.018);
    doors['down' + k] = { to: 'down', floor: k }; spots['door_down' + k] = new THREE.Vector3(-W / 2 + 0.55, y0 + 1.0, -0.2);
  }
  // tavan: floresanlar (biri titrer), sarkan kablo, boru demeti; duvarda yangın tüpü, can yeleği dolabı, eski ilanlar
  for (const y0 of FL) {
    for (const x of [-2.4, 0.2, 2.4]) { const m = fluor(g, x, y0 + H - 0.05, 0, 0.7); lamps.push(m); if (x === 0.2 && y0 === FY) flick.push(m); }
    pipe(g, V(-W / 2 + 0.1, y0 + H - 0.12, -D / 2 + 0.12), V(W / 2 - 0.1, y0 + H - 0.12, -D / 2 + 0.12), 0.035, PT(0x8a8f92, 1, 1, { metalness: 0.5 }));
    pipe(g, V(-W / 2 + 0.1, y0 + H - 0.2, -D / 2 + 0.12), V(W / 2 - 0.1, y0 + H - 0.2, -D / 2 + 0.12), 0.022, PT(0xa8442c));
    const cab = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-1.2, y0 + H - 0.02, 0.3), V(-1.0, y0 + H - 0.4, 0.32), V(-0.7, y0 + H - 0.03, 0.3)]), 12, 0.012, 5), M(0x141414)); g.add(cab);
    g.add(cyl(0.075, 0.42, M(0xa8342a, { roughness: 0.5 }), -W / 2 + 0.25, y0 + 0.5, D / 2 - 0.14, 14));
  }
  g.add(box(0.5, 0.62, 0.18, PT(0xc25a24), 2.2, 0.95, D / 2 - 0.12));
  { const lj = label('CAN YELEĞİ · LIFEJACKETS', 0.46, 0.1, '#c25a24', '#f4efe4'); lj.position.set(2.2, 0.95, D / 2 - 0.215); lj.rotation.y = Math.PI; g.add(lj); }
  for (let i = 0; i < 4; i++) { const n = box(0.16, 0.12, 0.005, M([0xe9e1c8, 0xe8d98a, 0xd4dde4][i % 3], { roughness: 1 }), -0.1 + i * 0.18, FY + 1.05 + (i % 2) * 0.12, D / 2 - 0.05); n.rotation.z = (i - 1.5) * 0.12; g.add(n); }
  return {
    scene, cam: Object.assign(rig(V(0, 0.75, 0), 4.0, 0.3, 0.28, 7), { yaw: -Math.PI / 2 }),
    walk: [V(-3.0, 0, 0.1), V(-1.2, 0, 0.25), V(0.4, 0, -0.1), V(1.8, 0, 0.2)], fitH: H, fitD: D,
    spots, doors, floors: FL,
    idle: {}, face: {},
    update(t, s, k) {
      R.lights(k, t);
      for (const m of lamps) m.emissiveIntensity = k * 1.3;
      for (const m of flick) m.emissiveIntensity = k * (Math.sin(t * 23) + Math.sin(t * 7.3) > 1.2 ? 0.15 : 1.3);
    }
  };
}

// ---------- Mürettebat kamaraları: her biri ayrı, sahibinin tarzında ----------
// Rıza (başmakinist): derli toplu; el kitapları, alet çantası, aile fotoğrafı, çay. Hamdi (lostromo): tütün ve rakı, kül tablası dolu, iskambil, dağınık.
// Yaşar (aşçı): baharat kavanozları, önlük, sigara, yerde çamaşır. Levan (gemici): olta takımı, boş votka şişeleri, dağınık, posterler.
// Deniz (2. zabit): kitaplar, dizüstü, gitar, rulo haritalar; düzenli ama dolu.
function crewCabin(id) {
  const W = 3.0, D = 2.4, H = 1.65;
  const look = { riza: ['#d6d3c8', '#55594f', '#454a42', 0x2f4a6b], hamdi: ['#cfc7b0', '#5a4f3e', '#4a4134', 0x5a2f22], yasar: ['#d9d2bd', '#5a5548', '#4a463b', 0x6a4a2a],
    levan: ['#c9c6b7', '#4f5547', '#41463a', 0x3a5a3a], deniz: ['#dcdcd4', '#56595c', '#46494c', 0x2a3a5a] }[id];
  const R = oldShell(W, D, H, { wall: look[0], floorA: look[1], floorB: look[2], seed: 40 + CABIN_IDS.indexOf(id) * 7 });
  const { scene, g } = R; R.room(0);
  const oak = WD(0x8a5a32), oakD = WD(0x5e3a20), lamps = [fluor(g, 0.4, H - 0.05, 0.1, 0.6)];
  const messy = { hamdi: 1, yasar: 0.8, levan: 1, riza: 0.15, deniz: 0.35 }[id], r = rnd(91 + CABIN_IDS.indexOf(id) * 13);
  // ranza (arka duvar boyunca), çekmeceler, battaniye (dağınıklığa göre buruşuk), yastık
  const bx = -0.05, bz = -D / 2 + 0.47;
  g.add(box(1.85, 0.34, 0.82, oak, bx, 0.17, bz), box(1.9, 0.04, 0.86, oakD, bx, 0.36, bz));
  for (let i = 0; i < 2; i++) g.add(box(0.7, 0.12, 0.02, oakD, bx - 0.45 + i * 0.9, 0.18, bz + 0.42));
  g.add(box(1.76, 0.08, 0.76, M(0xece7dc, { roughness: 0.95 }), bx, 0.42, bz));
  const blM = texMat('cloth', look[3], 3, 2, { roughness: 1 });
  const bl = box(1.25, 0.04, 0.78, blM, bx + 0.22, 0.47, bz + 0.01); bl.rotation.y = messy * 0.18; g.add(bl);
  for (let i = 0; i < Math.round(messy * 4); i++) { const wr = box(0.3 + r() * 0.3, 0.05, 0.12, blM, bx + 0.2 + (r() - 0.5) * 0.9, 0.5, bz + (r() - 0.5) * 0.5); wr.rotation.y = r() * 3; g.add(wr); }   // buruşukluk
  const pil = box(0.5, 0.09, 0.32, M(0xf2efe8, { roughness: 0.95 }), bx - 0.65, 0.5, bz - 0.05); pil.rotation.y = messy * 0.4; g.add(pil);
  porthole(g, bx, 1.12, -D / 2 + 0.06, 0.13, 0, look[3]);
  // çelik dolap, masa + sandalye, lavabo + ayna, askılık
  g.add(box(0.5, 1.3, 0.48, PT(0x7f8a8e, 1, 1, { metalness: 0.4 }), W / 2 - 0.3, 0.65, -D / 2 + 0.3), box(0.01, 1.2, 0.01, M(0x333333), W / 2 - 0.3, 0.65, -D / 2 + 0.545));
  g.add(box(0.95, 0.05, 0.5, oak, W / 2 - 0.35, 0.72, 0.35), box(0.05, 0.7, 0.45, oakD, W / 2 - 0.8, 0.35, 0.35));
  const chair = new THREE.Group(); chair.position.set(W / 2 - 0.55, 0, 0.75); chair.rotation.y = Math.PI + (messy - 0.5) * 0.8; g.add(chair);
  chair.add(box(0.38, 0.04, 0.38, oakD, 0, 0.42, 0), box(0.38, 0.4, 0.04, oakD, 0, 0.64, -0.18)); for (const [x, z] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) chair.add(box(0.035, 0.42, 0.035, oakD, x, 0.21, z));
  // lavabo ve ayna ön duvarda (kapı yanı)
  g.add(box(0.42, 0.1, 0.3, M(0xe6e8e6, { roughness: 0.3 }), 0.25, 0.78, D / 2 - 0.2), box(0.04, 0.3, 0.04, M(0xb0b6ba, { metalness: 0.8 }), 0.25, 0.9, D / 2 - 0.08));
  g.add(box(0.3, 0.36, 0.02, M(0x9fb0b8, { roughness: 0.05, metalness: 0.6 }), 0.25, 1.15, D / 2 - 0.05));
  for (let i = 0; i < 3; i++) g.add(box(0.04, 0.04, 0.06, M(0x6b4a2a), -W / 2 + 0.07, 1.35, -0.1 + i * 0.18));
  // ortak küçük eşyalar
  const bottle = (x, y, z, col, h = 0.28, lying = false) => { const b = cyl(0.04, h, new THREE.MeshStandardMaterial({ color: col, roughness: 0.15, transparent: true, opacity: 0.8 }), x, y + (lying ? 0.04 : h / 2), z, 12); if (lying) { b.rotation.z = Math.PI / 2; b.rotation.y = r() * 3; } g.add(b); g.add(cyl(0.016, 0.06, M(0x222222), x + (lying ? 0 : 0), lying ? y + 0.04 : y + h + 0.03, z, 8)); };
  const ashtray = (x, y, z) => { g.add(cyl(0.07, 0.02, M(0x8a8f94, { metalness: 0.6 }), x, y + 0.01, z, 14)); for (let i = 0; i < 7; i++) { const b = cyl(0.006, 0.04, M(0xe8e2d0), x + (r() - 0.5) * 0.08, y + 0.03, z + (r() - 0.5) * 0.08, 6); b.rotation.z = Math.PI / 2; b.rotation.y = r() * 3; g.add(b); } };
  const book = (x, y, z, col, ry = 0, flat = false) => { const b = box(flat ? 0.2 : 0.04, flat ? 0.035 : 0.24, flat ? 0.15 : 0.17, M(col, { roughness: 0.85 }), x, y + (flat ? 0.018 : 0.12), z); b.rotation.y = ry; g.add(b); };
  const cloth = (x, z, col, s2 = 1) => { const c = box(0.42 * s2, 0.06, 0.3 * s2, texMat('cloth', col, 1, 1, { roughness: 1 }), x, 0.03, z); c.rotation.y = r() * 3; c.rotation.z = (r() - 0.5) * 0.15; g.add(c); };
  const poster = (x, y, kind) => { const c = document.createElement('canvas'); c.width = 128; c.height = 180; const p = c.getContext('2d');
    if (kind === 'sea') { const gr = p.createLinearGradient(0, 0, 0, 180); gr.addColorStop(0, '#8ab6d6'); gr.addColorStop(0.55, '#2d6b93'); gr.addColorStop(1, '#173a55'); p.fillStyle = gr; p.fillRect(0, 0, 128, 180); p.fillStyle = '#f4f1ea'; p.beginPath(); p.moveTo(30, 110); p.lineTo(100, 110); p.lineTo(90, 124); p.lineTo(38, 124); p.fill(); p.fillRect(62, 60, 3, 50); p.beginPath(); p.moveTo(66, 62); p.lineTo(92, 104); p.lineTo(66, 104); p.fill(); }
    else if (kind === 'team') { p.fillStyle = '#7a1f1f'; p.fillRect(0, 0, 128, 180); p.fillStyle = '#f2e6c8'; p.font = '700 26px sans-serif'; p.textAlign = 'center'; p.fillText('1967', 64, 40); for (let i = 0; i < 9; i++) { p.beginPath(); p.arc(20 + (i % 5) * 22, 90 + Math.floor(i / 5) * 40, 9, 0, 7); p.fill(); } }
    else { p.fillStyle = '#e8e0cc'; p.fillRect(0, 0, 128, 180); p.strokeStyle = '#5a7a9a'; for (let i = 0; i < 12; i++) { p.beginPath(); p.moveTo(0, 20 + i * 14); p.bezierCurveTo(40, 10 + i * 14, 80, 30 + i * 14, 128, 15 + i * 14); p.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.5), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.position.set(x, y, -D / 2 + 0.05); m.rotation.z = (r() - 0.5) * 0.08; g.add(m); };
  const photo = (x, y, z) => { g.add(box(0.14, 0.18, 0.02, M(0x3a2a1a), x, y, z)); g.add(box(0.11, 0.14, 0.005, M(0xc9b89a), x, y, z + 0.012)); };
  const DX = W / 2 - 0.35, DY = 0.745, DZ = 0.35;           // masa üstü merkezi
  if (id === 'riza') {
    for (let i = 0; i < 5; i++) book(DX - 0.25, DY, DZ - 0.15 + i * 0.045, [0x2f4a6b, 0x6b2f2f, 0x3a5a3a, 0x555555, 0x7a6a3a][i]);
    g.add(box(0.4, 0.18, 0.2, M(0xb02a22, { metalness: 0.4 }), -0.8, 0.09, 0.6), box(0.3, 0.03, 0.04, M(0x333333), -0.8, 0.2, 0.6));   // alet çantası
    photo(DX + 0.1, DY + 0.09, DZ - 0.15); g.add(cyl(0.03, 0.08, new THREE.MeshStandardMaterial({ color: 0xa8341a, transparent: true, opacity: 0.85 }), DX + 0.25, DY + 0.04, DZ + 0.1, 10));
    g.add(box(0.26, 0.15, 0.1, M(0x2a2a2a), DX + 0.05, DY + 0.075, DZ + 0.15));                                                           // radyo
    const cov = box(0.4, 0.75, 0.05, texMat('cloth', 0x2f4a7a, 1, 2), -W / 2 + 0.1, 1.0, -0.05); cov.rotation.y = Math.PI / 2; g.add(cov);  // asılı tulum
    poster(0.9, 1.1, 'chart');
  } else if (id === 'hamdi') {
    ashtray(DX, DY, DZ); ashtray(-0.3, 0.37, -0.45);
    bottle(DX + 0.25, DY, DZ - 0.1, 0xdfe8e2, 0.32); g.add(cyl(0.03, 0.12, new THREE.MeshStandardMaterial({ color: 0xeef3f0, transparent: true, opacity: 0.5 }), DX + 0.1, DY + 0.06, DZ + 0.15, 10));
    bottle(0.6, 0, 0.9, 0xdfe8e2, 0.32, true); bottle(-0.2, 0, 0.75, 0x3a5a2a, 0.26, true);
    for (let i = 0; i < 12; i++) { const c = box(0.06, 0.003, 0.09, M(i % 3 ? 0xf6f2e8 : 0xc0281e), DX - 0.15 + r() * 0.3, DY + 0.005 + i * 0.001, DZ + (r() - 0.5) * 0.3); c.rotation.y = r() * 3; g.add(c); }
    for (let i = 0; i < 3; i++) g.add(box(0.06, 0.025, 0.09, M([0xd9c26a, 0xc0281e, 0xffffff][i]), DX - 0.3 + i * 0.08, DY + 0.015, DZ - 0.2));
    cloth(0.3, 0.6, 0x4a4a3a); cloth(-0.5, 0.4, 0x2a3a5a, 0.8); g.add(box(0.28, 0.06, 0.12, M(0x2a2018), 1.0, 0.03, 1.0), box(0.28, 0.06, 0.12, M(0x2a2018), 0.85, 0.03, 0.85));
    const np = box(0.4, 0.01, 0.3, M(0xd9d4c4, { roughness: 1 }), 0.2, 0.37 + 0.02, -0.6); np.rotation.y = 0.5; g.add(np);
    poster(0.9, 1.1, 'team');
  } else if (id === 'yasar') {
    for (let i = 0; i < 6; i++) g.add(cyl(0.04, 0.11, new THREE.MeshStandardMaterial({ color: [0xa8341a, 0xd9a520, 0x6a8a3a, 0x8a5a2a, 0xc04020, 0xe0c060][i], roughness: 0.5 }), DX - 0.3 + i * 0.1, DY + 0.06, DZ - 0.17, 10));
    book(DX, DY, DZ + 0.05, 0x9a6a2a, 0.3, true); ashtray(DX + 0.25, DY, DZ + 0.12);
    const ap = box(0.4, 0.6, 0.03, M(0xf4f1ea, { roughness: 1 }), -W / 2 + 0.09, 1.0, 0.25); ap.rotation.y = Math.PI / 2; g.add(ap);
    g.add(cyl(0.12, 0.16, M(0xf4f1ea), -W / 2 + 0.2, 1.43, 0.08, 14));                                                                      // aşçı şapkası
    cloth(0.5, 0.7, 0x8a7a5a); cloth(0.9, 0.3, 0xe8e2d0, 0.7); bottle(-0.5, 0, 0.9, 0x5a3a1a, 0.26, true);
    g.add(box(0.35, 0.25, 0.25, M(0xb89a5a, { roughness: 1 }), 0.95, 0.125, 0.95));                                                        // soğan çuvalı
    poster(0.9, 1.1, 'sea');
  } else if (id === 'levan') {
    for (let i = 0; i < 2; i++) { const rod = cyl(0.012, 1.5, M(0x1c1c1c), W / 2 - 0.12 - i * 0.08, 0.76, 0.95, 6); rod.rotation.x = 0.35; g.add(rod); }
    g.add(box(0.3, 0.2, 0.2, M(0x3a6a3a), W / 2 - 0.3, 0.1, 0.95));                                                                       // olta kutusu
    for (let i = 0; i < 4; i++) bottle(-0.9 + i * 0.25, 0, 0.85 + (i % 2) * 0.15, 0xe8eef0, 0.3, i % 2 === 0);
    bottle(DX + 0.2, DY, DZ, 0xe8eef0, 0.3); ashtray(DX - 0.15, DY, DZ + 0.1);
    const net = box(0.6, 0.12, 0.45, texMat('cloth', 0x6a7a5a, 4, 4, { roughness: 1 }), 0.3, 0.06, 0.5); net.rotation.y = 0.4; g.add(net);
    cloth(-0.3, 0.3, 0x3a3a3a); cloth(0.8, -0.2, 0x5a2a2a); cloth(-0.9, 0.5, 0x2a4a6a, 0.9);
    poster(0.9, 1.1, 'sea'); poster(0.45, 1.15, 'team');
  } else if (id === 'deniz') {
    for (let i = 0; i < 9; i++) book(DX - 0.35 + i * 0.045, DY, DZ - 0.18, [0x2a3a5a, 0x7a2a2a, 0x3a5a3a, 0xc9a55a, 0x5a3a6a][i % 5]);
    g.add(box(0.36, 0.02, 0.25, M(0x30363c), DX + 0.1, DY + 0.01, DZ + 0.08)); const lid = box(0.36, 0.22, 0.01, M(0x30363c), DX + 0.1, DY + 0.12, DZ - 0.04); lid.rotation.x = -0.2; g.add(lid);
    g.add(box(0.3, 0.18, 0.005, new THREE.MeshBasicMaterial({ color: 0x2a5d8a }), DX + 0.1, DY + 0.12, DZ - 0.032));
    const gt = new THREE.Group(); gt.position.set(-W / 2 + 0.35, 0, -0.15); gt.rotation.set(0, 0.4, -0.18); g.add(gt);
    { const body = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), M(0x8a5a2a)); body.position.y = 0.25; body.scale.set(1, 1.2, 0.45); gt.add(body); }   // gitar
    gt.add(box(0.05, 0.55, 0.03, M(0x3a2414), 0, 0.68, 0));
    for (let i = 0; i < 3; i++) { const rl = cyl(0.035, 0.6, M(0xe9e2cf), 0.9 - i * 0.1, 0.75 + 0.04, DZ + 0.2 + i * 0.07, 10); rl.rotation.z = Math.PI / 2; g.add(rl); }
    photo(0.5, 1.1, -D / 2 + 0.06); poster(1.0, 1.1, 'chart');
  }
  // kapı (ön duvar) ve koridora çıkış
  { const dg = new THREE.Group(); dg.position.set(-0.85, 0, D / 2 - 0.045); dg.rotation.y = Math.PI; g.add(dg);
    dg.add(box(0.84, 1.44, 0.05, PT(0x5c6468, 1, 1, { metalness: 0.4 }), 0, 0.72, 0), box(0.72, 1.36, 0.05, oakD, 0, 0.68, 0.02), box(0.12, 0.035, 0.05, M(0xb89a58, { metalness: 0.85 }), 0.24, 0.7, 0.06)); }
  return {
    exit: { floor: 1, at: V(-0.85, 1.2, D / 2 - 0.15) },
    scene, cam: Object.assign(rig(V(0, 0.75, 0), 5.0, 0.4, 0.28, W), { yaw: -0.7 }),   // köşeden çapraz bakış
    walk: [V(-0.6, 0, 0.6), V(0.4, 0, 0.6)], fitH: H, fitD: D,
    spots: {}, idle: { [id]: V(0.2, 0, 0.6) }, face: { [id]: Math.PI },
    bed: V(bx, 0.42, bz), bedFace: Math.PI / 2,
    update(t, s, k) { R.lights(k, t); for (const m of lamps) m.emissiveIntensity = k * 1.3; }
  };
}
export function buildInteriors(cargo) {
  const out = { corridor: corridor(), bridge: bridge(), captain: captain(), mess: mess(), engine: engine(), hold: hold(cargo, 1), hold2: hold(cargo, 2) };
  for (const id of CABIN_IDS) out['cabin_' + id] = crewCabin(id);
  for (const v of Object.values(out)) enableShadows(v.scene);
  return out;
}
