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

function shell(w, d, h, { floor = 0x4a4f52, wall = 0xd9dcd6, ceil = false, floorTex = 'concrete', wallTex = 'paint', dirt = 0.6, back = true } = {}) {
  const scene = new THREE.Scene();
  scene.background = backdrop();
  const g = new THREE.Group(); scene.add(g);
  const fl = box(w, 0.1, d, grime(texMat(floorTex, floor, w / 1.4, d / 1.4), 'floor', w, d, dirt), 0, -0.05, 0); g.add(fl);
  const wB = grime(texMat(wallTex, wall, w / 1.6, h / 1.6), 'wall', w, d, dirt), wS = grime(texMat(wallTex, wall, d / 1.6, h / 1.6), 'wall', w, d, dirt);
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
  gC.add(box(w, 0.08, d, M(ceil ? 0xbfc3bd : 0x8f948f), 0, h, 0));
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
    for (let x = -w / 2 + 0.6; x < w / 2 - 0.1; x += 0.6) gC.add(box(0.025, 0.012, d - 0.1, cg, x, h - 0.046, 0));
    for (let z = -d / 2 + 0.6; z < d / 2 - 0.1; z += 0.6) gC.add(box(w - 0.1, 0.012, 0.025, cg, 0, h - 0.046, z));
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
  const W = 5.2, D = 2.6, H = 1.75, R = shell(W, D, H, { floor: 0x3e3b38, wall: 0xdcdfdb, floorTex: 'concrete', wallTex: 'paint', dirt: 0.25, back: false, ceil: true });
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
  // ===== Köprüüstü (gerçekçi koster köprüsü): açık gri boyalı çelik perde, büyük dikdörtgen camlar ve güneşlik perdeleri,
  // camların altında boydan boya seyir konsolu (iki radar, elektronik harita, otopilot, makine kolları, telgraf, telsizler),
  // ortada yüksek kaptan koltuğu ve dümen, tavanda gösterge konsolu, arkada perdeli harita masası, sağ arkada telsiz köşesi.
  const paint = PT(0xd9dcd8, 2, 1, { roughness: 0.55 }), consoleM = PT(0xc7cbcc, 1, 1, { roughness: 0.5, metalness: 0.2 }), panelM = PT(0x2d3338, 1, 1, { roughness: 0.6 }),
    blackM = M(0x15181b), wood = WD(0x7a4a2a, 1, 1, { roughness: 0.5 }), steel = PT(0xb4babd, 1, 1, { roughness: 0.4, metalness: 0.35 });
  // ön perde: 5 büyük cam
  const holes = []; for (let i = 0; i < 5; i++) holes.push([-W / 2 + 0.56 + i * ((W - 1.12) / 4), 1.24, 0.86, 0.66, 0.05]);
  const fw = windowWall(W, H, holes, paint); fw.position.set(0, 0, -D / 2 - 0.02); g.add(fw);
  const vplane = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.9), viewMat('front', view)); vplane.position.set(0, 1.2, -D / 2 - 0.06); g.add(vplane);
  for (const [cx, cy] of holes) {
    const fr = new THREE.Mesh(new THREE.ShapeGeometry(rrect(0.92, 0.72, 0.07)), M(0x30363b, { roughness: 0.5, metalness: 0.4 })); fr.position.set(cx, cy, -D / 2 + 0.051); g.add(fr);
    const inner = new THREE.Mesh(new THREE.ShapeGeometry(rrect(0.84, 0.64, 0.04)), viewMat('front', view)); inner.position.set(cx, cy, -D / 2 + 0.053); g.add(inner);
    const uvs = inner.geometry.attributes.uv, pos = inner.geometry.attributes.position; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, (pos.getX(i) + cx + W / 2) / W, (pos.getY(i) + cy - 0.75) / 0.9);
    // yarı çekili güneşlik perdesi (koyu, yarı saydam) ve perde kutusu
    const blind = box(0.84, 0.16, 0.01, new THREE.MeshBasicMaterial({ color: 0x1d2a33, transparent: true, opacity: 0.55 }), cx, cy + 0.24, -D / 2 + 0.06); g.add(blind);
    g.add(box(0.9, 0.05, 0.05, M(0x30363b), cx, cy + 0.35, -D / 2 + 0.07));
    g.add(box(0.012, 0.3, 0.012, blackM, cx + 0.1, cy - 0.15, -D / 2 + 0.06));      // silecek kolu
  }
  // tavan: gösterge konsolu (dümen açısı, devir, rüzgâr, cayro, saat)
  const gauge = (kind) => { const c2 = document.createElement('canvas'); c2.width = c2.height = 96; const y = c2.getContext('2d');
    y.fillStyle = '#0d1114'; y.fillRect(0, 0, 96, 96); y.fillStyle = '#f1efe6'; y.beginPath(); y.arc(48, 48, 42, 0, 7); y.fill(); y.strokeStyle = '#222'; y.lineWidth = 2;
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; y.beginPath(); y.moveTo(48 + Math.cos(a) * (i % 2 ? 36 : 32), 48 + Math.sin(a) * (i % 2 ? 36 : 32)); y.lineTo(48 + Math.cos(a) * 41, 48 + Math.sin(a) * 41); y.stroke(); }
    if (kind === 'rud') { y.fillStyle = '#c0281e'; y.fillRect(8, 44, 40, 8); y.fillStyle = '#2e8b3e'; y.fillRect(48, 44, 40, 8); }
    y.strokeStyle = '#c0281e'; y.lineWidth = 3; y.beginPath(); y.moveTo(48, 48); y.lineTo(48 + 26 * Math.cos(kind === 'clock' ? -1.2 : -0.6), 48 + 26 * Math.sin(kind === 'clock' ? -1.2 : -0.6)); y.stroke();
    y.fillStyle = '#222'; y.font = '700 11px sans-serif'; y.textAlign = 'center'; y.fillText({ rud: 'RUDDER', rpm: 'RPM', wind: 'WIND', gyro: 'GYRO', clock: '' }[kind], 48, 72);
    const tx = new THREE.CanvasTexture(c2); tx.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: tx }); };
  g.add(box(2.9, 0.18, 0.24, panelM, 0, H - 0.1, -D / 2 + 0.24));   // camların hemen üstünde, manzarayı kapatmaz
  ['rud', 'rpm', 'wind', 'gyro', 'clock'].forEach((k, i) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), gauge(k)); f.position.set(-1.1 + i * 0.55, H - 0.1, -D / 2 + 0.363); g.add(f); });
  const lamps = [fluor(g, -1.3, H - 0.06, 0.2, 0.7), fluor(g, 1.3, H - 0.06, 0.2, 0.7)];
  // seyir konsolu: kabin + eğik üst panel boydan boya
  const CZ = -D / 2 + 0.38, CH = 0.84;
  g.add(box(W - 0.3, CH, 0.5, consoleM, 0, CH / 2, CZ));
  const top = box(W - 0.3, 0.05, 0.46, panelM, 0, CH + 0.08, CZ + 0.02); top.rotation.x = 0.32; g.add(top);
  g.add(box(W - 0.3, 0.2, 0.04, panelM, 0, CH + 0.2, CZ - 0.2));
  for (let x = -2.2; x <= 2.2; x += 0.55) g.add(box(0.012, CH - 0.1, 0.01, M(0x9a9fa2), x, CH / 2, CZ + 0.255));   // kapak çizgileri
  // ekranlar: iki radar (sağ ve sol), elektronik harita (orta-sol), otopilot (orta)
  const scr = [], screen = (w, h, x, map, emissive) => { const m = new THREE.MeshStandardMaterial({ color: 0x0a1410, emissive, emissiveIntensity: 0, map: map || null, emissiveMap: map || null });
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); sc.position.set(x, CH + 0.12, CZ + 0.02); sc.rotation.set(-(Math.PI / 2 - 0.32), 0, 0); g.add(sc);   // eğik panelin üstünde
    const bz = box(w + 0.05, 0.02, h + 0.05, blackM, x, CH + 0.105, CZ + 0.02); bz.rotation.x = 0.32; g.add(bz); scr.push(sc); return sc; };
  // ECDIS haritası
  const ec = document.createElement('canvas'); ec.width = 256; ec.height = 160; const ex = ec.getContext('2d');
  ex.fillStyle = '#123a5e'; ex.fillRect(0, 0, 256, 160); ex.fillStyle = '#d8c690'; ex.beginPath(); ex.moveTo(0, 0); ex.lineTo(120, 0); ex.bezierCurveTo(100, 30, 60, 50, 40, 90); ex.lineTo(0, 120); ex.fill();
  ex.fillStyle = '#5d8fb5'; ex.beginPath(); ex.moveTo(0, 120); ex.lineTo(40, 90); ex.bezierCurveTo(70, 60, 110, 40, 130, 0); ex.lineTo(120, 0); ex.bezierCurveTo(100, 30, 60, 50, 40, 90); ex.fill();
  ex.strokeStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 256; i += 32) { ex.beginPath(); ex.moveTo(i, 0); ex.lineTo(i, 160); ex.stroke(); } for (let i = 0; i < 160; i += 32) { ex.beginPath(); ex.moveTo(0, i); ex.lineTo(256, i); ex.stroke(); }
  ex.fillStyle = '#ff9f1c'; ex.beginPath(); ex.moveTo(170, 92); ex.lineTo(178, 108); ex.lineTo(162, 108); ex.fill(); ex.strokeStyle = '#ff9f1c'; ex.setLineDash([4, 4]); ex.beginPath(); ex.arc(170, 102, 18, 0, 7); ex.stroke();
  ex.fillStyle = '#0d1b26'; ex.fillRect(196, 0, 60, 160); ex.fillStyle = '#9fd3f2'; ex.font = '10px monospace'; ['HDG 274°', 'SOG 0.0', 'ANCHOR', 'DEPTH 24m', 'WIND 12kn'].forEach((t, i) => ex.fillText(t, 200, 20 + i * 24));
  const ecT = new THREE.CanvasTexture(ec); ecT.colorSpace = THREE.SRGBColorSpace;
  screen(0.62, 0.4, -0.95, ecT, 0xffffff);
  const radar = screen(0.48, 0.42, 1.0, null, 0x2bd17e);
  const radar2 = screen(0.48, 0.42, -1.75, null, 0x2bd17e);
  const auto = screen(0.3, 0.16, 0.05, null, 0x3a8fd8);
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.012), new THREE.MeshBasicMaterial({ color: 0x9bffcf, transparent: true, opacity: 0 }));
  sweep.geometry.translate(0.095, 0, 0); sweep.position.set(0, 0, 0.004); radar.add(sweep);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.2, 32), new THREE.MeshBasicMaterial({ color: 0x2bd17e, transparent: true, opacity: 0 })); ring.position.z = 0.003; radar.add(ring);
  const blip = new THREE.Mesh(new THREE.CircleGeometry(0.012, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0 })); blip.position.set(0.09, 0.11, 0.005); radar.add(blip);
  const sweep2 = sweep.clone(); sweep2.material = sweep.material; radar2.add(sweep2);
  // düğme sıraları, makine kolları, telgraf, dümen (küçük tekerlek), telsiz ahizeleri, pusula
  const btnM = [new THREE.MeshBasicMaterial({ color: 0x2bd17e }), new THREE.MeshBasicMaterial({ color: 0xffb02e }), new THREE.MeshBasicMaterial({ color: 0xe23b30 }), M(0x3a4046)];
  for (let i = 0; i < 18; i++) { const bx = box(0.035, 0.015, 0.03, btnM[i % 4], -0.55 + (i % 9) * 0.06, CH + 0.06 + Math.floor(i / 9) * 0.035, CZ + 0.17 - Math.floor(i / 9) * 0.05); g.add(bx); }
  for (const dx of [-0.05, 0.05]) { const lv = box(0.025, 0.2, 0.025, M(0xb8bec2, { metalness: 0.8, roughness: 0.25 }), 0.45 + dx, CH + 0.2, CZ + 0.08); lv.rotation.x = -0.4; g.add(lv); g.add(cyl(0.025, 0.04, M(0xe23b30), 0.45 + dx, CH + 0.3, CZ + 0.03)); }
  const tel = cyl(0.12, 0.08, M(0xb08a4a, { metalness: 0.85, roughness: 0.3 }), 1.65, CH + 0.18, CZ + 0.08, 20); tel.rotation.x = Math.PI / 2 - 0.3; g.add(tel);
  const telF = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), gauge('rpm')); telF.position.set(1.65, CH + 0.19, CZ + 0.125); telF.rotation.x = -0.3; g.add(telF);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 24), M(0x2b2b2b)); wheel.position.set(0.05, CH + 0.28, CZ + 0.2); wheel.rotation.x = -0.32; g.add(wheel);
  for (let k = 0; k < 3; k++) { const sp = box(0.3, 0.015, 0.015, M(0x2b2b2b), 0.05, CH + 0.28, CZ + 0.2); sp.rotation.set(-0.32, 0, k * Math.PI / 3); g.add(sp); }
  for (const x of [-2.25, 2.25]) { g.add(box(0.07, 0.17, 0.05, blackM, x, CH + 0.16, CZ + 0.14)); g.add(box(0.1, 0.12, 0.06, M(0x24292d), x + 0.1, CH + 0.13, CZ + 0.1)); }
  { const bin = cyl(0.11, 0.08, M(0xb08a4a, { metalness: 0.85, roughness: 0.3 }), -0.35, CH + 0.2, CZ + 0.05, 20); g.add(bin); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x8fb0c2, { roughness: 0.1, metalness: 0.2 })); dome.position.set(-0.35, CH + 0.24, CZ + 0.05); g.add(dome); }
  // sol duvarda telsiz köşesi (VHF/MF-HF), ışığı yanan
  const radio = box(0.26, 0.26, 0.42, MT(0x3a4148), -W / 2 + 0.18, 1.08, -0.25); g.add(radio);
  g.add(box(0.26, 0.04, 0.5, wood, -W / 2 + 0.18, 0.93, -0.25), box(0.06, 0.16, 0.05, blackM, -W / 2 + 0.33, 1.12, -0.02));
  const radioLed = box(0.02, 0.04, 0.04, new THREE.MeshBasicMaterial({ color: 0x331111 }), -W / 2 + 0.315, 1.16, -0.38); g.add(radioLed);
  // kaptan koltuğu (yüksek, siyah deri, ayaklı)
  { const ch = new THREE.Group(); ch.position.set(-0.6, 0, -0.25); g.add(ch);
    ch.add(cyl(0.2, 0.04, steel, 0, 0.02, 0, 20), cyl(0.04, 0.62, steel, 0, 0.33, 0, 10), box(0.46, 0.1, 0.44, M(0x1c1e20, { roughness: 0.5 }), 0, 0.68, 0), box(0.46, 0.55, 0.1, M(0x1c1e20, { roughness: 0.5 }), 0, 1.0, 0.2));
    for (const sx of [-1, 1]) ch.add(box(0.06, 0.05, 0.36, M(0x1c1e20), sx * 0.25, 0.86, 0.02), cyl(0.012, 0.18, steel, sx * 0.25, 0.77, 0.1, 6)); }
  // zemin: koyu linolyum üstünde kaymaz paspas, konsol önü ahşap ızgara
  g.add(box(W - 0.6, 0.012, 0.6, texMat('cloth', 0x2e3236, 3, 1, { roughness: 0.95 }), 0, 0.006, CZ + 0.6));
  for (let i = 0; i < 9; i++) g.add(box(0.06, 0.035, 0.55, WD(0x9a6a3a), -0.7 + i * 0.12, 0.02, CZ + 0.6));
  // sol arka: perdeli harita masası (kâğıt harita, paralel cetvel, pergel, lamba, seyir defteri)
  { const mx = -W / 2 + 0.62, mz = 0.55;
    g.add(box(1.0, 0.06, 0.72, wood, mx, 0.86, mz), box(0.96, 0.8, 0.66, PT(0xb9bdbe), mx, 0.42, mz));
    for (let i = 0; i < 3; i++) g.add(box(0.9, 0.18, 0.01, M(0x8f9497), mx, 0.18 + i * 0.22, mz - 0.335), box(0.12, 0.02, 0.02, steel, mx, 0.24 + i * 0.22, mz - 0.345));
    const cc = document.createElement('canvas'); cc.width = 256; cc.height = 180; const cx2 = cc.getContext('2d');
    cx2.fillStyle = '#efe8d2'; cx2.fillRect(0, 0, 256, 180); cx2.fillStyle = '#e6d6a0'; cx2.beginPath(); cx2.moveTo(0, 0); cx2.lineTo(140, 0); cx2.bezierCurveTo(110, 50, 70, 70, 30, 120); cx2.lineTo(0, 140); cx2.fill();
    cx2.strokeStyle = '#7aa7c7'; for (let k = 0; k < 4; k++) { cx2.beginPath(); cx2.moveTo(0, 150 - k * 10); cx2.bezierCurveTo(60, 100 - k * 12, 110, 70 - k * 12, 160 - k * 8, 0); cx2.stroke(); }
    cx2.fillStyle = '#4a6a85'; cx2.font = '9px serif'; for (let k = 0; k < 16; k++) cx2.fillText(String(10 + (k * 7) % 40), 120 + (k % 4) * 30, 60 + Math.floor(k / 4) * 28);
    cx2.strokeStyle = '#c0281e'; cx2.lineWidth = 1.5; cx2.beginPath(); cx2.moveTo(230, 170); cx2.lineTo(175, 95); cx2.stroke(); cx2.beginPath(); cx2.arc(175, 95, 6, 0, 7); cx2.stroke();
    const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
    const chart = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.62), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.9 })); chart.rotation.x = -Math.PI / 2; chart.position.set(mx, 0.892, mz); g.add(chart);
    const ruler = box(0.5, 0.008, 0.07, new THREE.MeshStandardMaterial({ color: 0xd6e4ea, transparent: true, opacity: 0.6 }), mx + 0.05, 0.9, mz + 0.05); ruler.rotation.y = 0.5; g.add(ruler);
    g.add(box(0.26, 0.03, 0.19, M(0x1f3a5a), mx - 0.28, 0.905, mz + 0.2));
    pipe(g, V(mx + 0.38, 0.89, mz - 0.25), V(mx + 0.38, 1.25, mz - 0.25), 0.012, steel); pipe(g, V(mx + 0.38, 1.25, mz - 0.25), V(mx + 0.15, 1.2, mz - 0.1), 0.012, steel);
    g.add(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.08, 14, 1, true), M(0x2e5d3a)).translateX(mx + 0.15).translateY(1.16).translateZ(mz - 0.1));
    const cur = box(0.02, 1.25, 0.9, texMat('cloth', 0x1f2a33, 1, 2, { roughness: 0.95 }), mx + 0.55, H - 0.65, mz); g.add(cur);   // ayırma perdesi
    for (let k = 0; k < 6; k++) g.add(box(0.03, 1.2, 0.02, M(0x161d24), mx + 0.56, H - 0.66, mz - 0.4 + k * 0.16));
  }
  return {
    scene, cam: rig(V(0, 0.8, 0), 6.4, 0.62, 0.28, 5.2),
    walk: [V(-0.5, 0, 0.6), V(0.9, 0, 0.5), V(1.6, 0, 0.1), V(-1.5, 0, 0.5), V(0.05, 0, 0.05)], fitH: H, fitD: D,
    spots: { radio: V(-W / 2 + 0.3, 1.4, -0.2), wheel: V(0, 1.3, -0.4) },
    work: { radio: V(-W / 2 + 0.75, 0, -0.2), watch: V(0.05, 0, 0.15) }, workFace: { radio: -Math.PI / 2, watch: Math.PI },
    idle: { deniz: V(0.05, 0, -0.05), riza: V(0.9, 0, 0.5), hamdi: V(1.2, 0, 0.3), levan: V(-1.2, 0, 0.4), yasar: V(-0.8, 0, 0.6) },
    face: { deniz: Math.PI },
    update(t, s, k) {
      R.lights(k, t);
      if (s) {
        const wx = s.weather || 'clear', mood = s.phase === 'night' ? 'night' : s.phase === 'evening' ? 'dusk' : 'day', key = wx + mood;
        if (key !== viewKey || (wx === 'rain' && t - lastDraw > 0.12)) { viewKey = key; lastDraw = t; drawView(wx, mood, t); }
      }
      for (const lm of lamps) lm.emissiveIntensity = k * 1.4;
      for (const sc of scr) sc.material.emissiveIntensity = k * (0.5 + 0.1 * Math.sin(t * 3 + sc.position.x));
      radar.material.emissiveIntensity = radar2.material.emissiveIntensity = k * 0.22; ring.material.opacity = k * 0.7; sweep.rotation.z = -t * 1.6; sweep2.rotation.z = -t * 1.1; sweep.material.opacity = k * 0.9;
      blip.material.opacity = k * (0.5 + 0.5 * Math.max(0, Math.cos(-t * 1.6 - Math.atan2(0.16, 0.12))));
      radioLed.material.color.setHex(k > 0.5 ? (Math.sin(t * 4) > 0 ? 0x5cff8a : 0x1a6b34) : 0x331111);
    }
  };
}

// ---------- Kaptan kamarası ----------
function captain() {
  // Fotoğraftaki gibi: beyaz duvar, koyu kırmızı zemin, altı çekmeceli gömme ahşap yatak, perdeli lomboz,
  // kitap rafı, yeşil deri kanepe, ahşap kapı, klima, masa ve kasa
  const W = 3.6, D = 2.6, H = 1.65, R = shell(W, D, H, { floor: 0x4a1812, wall: 0xeceae3, floorTex: 'paint', wallTex: 'paint', dirt: 0.15 });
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
    g.add(box(0.78, 1.45, 0.48, oak2, 0.55, 0.725, D / 2 - 0.28), box(0.01, 1.3, 0.01, M(0x6a4a2a), 0.55, 0.75, D / 2 - 0.52));
    for (const x of [0.5, 0.6]) g.add(box(0.02, 0.12, 0.03, M(0xc9b36b, { metalness: 0.9 }), x, 0.8, D / 2 - 0.53));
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

  return {
    scene, cam: rig(V(0, 0.75, 0), 5.0, 0.62, 0.28, 3.6),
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
  const W = 5.0, D = 2.8, H = 1.65, R = shell(W, D, H, { floor: 0x8c8678, wall: 0xeeeae0 });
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

  return {
    scene, cam: rig(V(0, 0.75, 0), 6.2, 0.62, 0.28, 5.0),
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
  const W = 5.4, D = 3.2, H = 2.2, R = shell(W, D, H, { floor: 0x4a1c16, wall: 0xe8ebe9, floorTex: 'paint', dirt: 0.8 });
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

  return {
    scene, cam: rig(V(0, 0.9, 0), 7.0, 0.62, 0.28, 5.4),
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
function hold(cargo) {
  // Uzun, boş ambar (gemi balastta): paslı yan duvarlar ve postalar, enine kaynak dikişli paslı taban saçı,
  // yer yer su birikintisi ve çamur, üstte turuncu mezarna kenarı, köşede dikey merdiven, yukarıdan gün ışığı.
  const W = 15.0, D = 4.2, H = 3.2, R = shell(W, D, H, { floor: 0x4e3624, wall: 0x5e2a1e, ceil: false, floorTex: 'metal', wallTex: 'paint', dirt: 1.0 });
  const { scene, g } = R;
  const rustW = grime(PT(0x52261a, 1, 2, { roughness: 0.85 }), 'wall', W, D, 1.0), seam = PT(0x3e2418, 1, 1, { roughness: 0.9 });
  for (let x = -W / 2 + 0.7; x < W / 2 - 0.3; x += 0.75) g.add(box(0.06, H, 0.09, rustW, x, H / 2, -D / 2 + 0.09));
  for (let i = 0; i < 5; i++) { g.add(box(0.09, H, 0.06, rustW, -W / 2 + 0.09, H / 2, -D / 2 + 0.5 + i * 0.8)); g.add(box(0.09, H, 0.06, rustW, W / 2 - 0.09, H / 2, -D / 2 + 0.5 + i * 0.8)); }
  for (let x = -W / 2 + 1.2; x < W / 2; x += 1.8) g.add(box(0.05, 0.022, D - 0.2, seam, x, 0.011, 0));
  g.add(box(W - 0.2, 0.022, 0.05, seam, 0, 0.011, -0.6), box(W - 0.2, 0.022, 0.05, seam, 0, 0.011, 0.9));
  // su birikintileri (parlak, koyu) ve çamur lekeleri
  const pud = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.55 });
  for (const [x, z, r] of [[-4.5, 0.6, 0.7], [1.2, -0.8, 0.5], [5.4, 1.1, 0.9], [-1.8, 1.4, 0.4]]) { const p = new THREE.Mesh(new THREE.CircleGeometry(r, 20), pud); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.015, z); p.scale.y = 0.6; g.add(p); }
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

  return {
    scene, cam: Object.assign(rig(V(-1.5, 0.6, 0), 9.0, 0.42, 0.28, 4.4), { yaw: Math.PI / 2 }),   // ambarın ucundan boylamasına bakış
    walk: [V(-4.5, 0, 1.2), V(0, 0, 0.8), V(4, 0, -0.5), V(-2, 0, -1), V(5.5, 0, 1.2)], fitH: H, fitD: 3.0,
    spots: { floor: V(2.4, 1.6, 0.2) },
    idle: { hamdi: V(-4.5, 0, 1.2) },
    work: { clean: V(2.0, 0, 0.1) },
    face: { hamdi: Math.PI * 0.8 },
    workFace: { clean: -0.6 },
    update(t, s, k) { R.lights(Math.max(k, 0.35), t); }
  };
}


// ---------- Koridor: kıç köşkün içi, iki kat ----------
// Alt kat (ana güverte seviyesi): salon, makine dairesi, güverte çıkışı, yukarı merdiven.
// Üst kat (1. kat): kaptan kamarası, mürettebat kamaraları, köprüüstü merdiveni, aşağı merdiven.
// Kapıların üstünde işaretler; dokununca o bölüme gidilir. Kamera bir katın içinde kalır (kat değiştirilebilir).
function corridor() {
  const W = 7.2, D = 1.7, H = 1.65, FY = 2.0;
  const R = shell(W, D, H, { floor: 0x6d6a62, wall: 0xe9e6dc, ceil: true, floorTex: 'concrete', dirt: 0.3 });
  const { scene, g } = R;
  const wallM = PT(0xe9e6dc, 3, 1), floorM = grime(texMat('concrete', 0x6d6a62, 4, 1), 'floor', W, D, 0.3);
  const wood = WD(0x9a6a3a), steelD = PT(0x7f8a91, 1, 1, { metalness: 0.5 }), frameM = PT(0x5c6468, 1, 1, { metalness: 0.4 });
  // üst kat: döşeme, duvarlar, tavan (kendi kutusu)
  const up = new THREE.Group(); g.add(up);
  up.add(box(W, 0.12, D, floorM, 0, FY - 0.06, 0), box(W, H, 0.08, wallM, 0, FY + H / 2, -D / 2), box(W, H, 0.08, wallM, 0, FY + H / 2, D / 2),
    box(0.08, H, D, wallM, -W / 2, FY + H / 2, 0), box(0.08, H, D, wallM, W / 2, FY + H / 2, 0), box(W, 0.08, D, M(0xa9ada8), 0, FY + H, 0));
  for (let x = -W / 2 + 0.6; x < W / 2; x += 0.6) up.add(box(0.025, 0.012, D - 0.1, M(0x9a9f9a), x, FY + H - 0.046, 0));
  up.add(box(W, 0.09, 0.03, M(0x2a2f33), 0, FY + 0.045, -D / 2 + 0.055), box(W, 0.09, 0.03, M(0x2a2f33), 0, FY + 0.045, D / 2 - 0.055));
  for (const y0 of [0, FY]) {                                // floresan lambalar, tırabzan
    for (const x of [-2.2, 0.4, 2.6]) { const l = box(0.6, 0.04, 0.14, new THREE.MeshBasicMaterial({ color: 0xf6f3e8 }), x, y0 + H - 0.03, 0); g.add(l); }
    g.add(box(W - 0.4, 0.03, 0.04, PT(0x8a8f92, 1, 1, { metalness: 0.6 }), 0, y0 + 0.85, D / 2 - 0.07));
  }
  const doors = {}, spots = {};
  const plate = (text, w = 0.62) => { const l = label(text, w, 0.13, '#1f3a5a', '#ffffff'); return l; };
  // kapı: kasa + kanat + kol + üstte isim levhası. side: -1 arka duvar (z-), +1 ön duvar (z+)
  function door(key, to, x, y0, side, text, mat = wood, w = 0.7) {
    const z = side * (D / 2 - 0.045), ry = side > 0 ? Math.PI : 0;
    const grp = new THREE.Group(); grp.position.set(x, y0, z); grp.rotation.y = ry; g.add(grp);
    grp.add(box(w + 0.12, 1.42, 0.05, frameM, 0, 0.71, 0), box(w, 1.34, 0.05, mat, 0, 0.67, 0.02));
    grp.add(box(0.12, 0.03, 0.05, M(0xc9b36b, { metalness: 0.9 }), w / 2 - 0.12, 0.7, 0.06));
    const pl = plate(text); pl.position.set(0, 1.52, 0.03); grp.add(pl);
    doors[key] = { to, floor: y0 > 0 ? 1 : 0 };
    spots['door_' + key] = new THREE.Vector3(x, y0 + 1.15, z - side * 0.2);
  }
  // alt kat
  door('mess', 'mess', -2.3, 0, -1, 'SALON · MESS');
  door('engine', 'engine', 0.2, 0, -1, 'MAKİNE · ENGINE', steelD, 0.68);
  door('deck', 'deck', -1.2, 0, 1, 'GÜVERTE · DECK', steelD, 0.72);
  door('galley', 'mess', 1.6, 0, 1, 'KUZİNE · GALLEY');
  // üst kat
  door('captain', 'captain', -2.3, FY, -1, 'KAPTAN · MASTER');
  door('c1', 'cabins', -0.6, FY, -1, 'RIZA · HAMDİ');
  door('c2', 'cabins', 0.9, FY, -1, 'YAŞAR · LEVAN');
  door('c3', 'cabins', -1.2, FY, 1, '2. ZABİT · DENİZ');
  door('wc', 'cabins', 0.6, FY, 1, 'DUŞ · WC', PT(0xdfe3e6));
  // merdivenler (sağ uçta): alt kattan yukarı, üst kattan köprüüstüne
  const stM = PT(0x8a8f92, 1, 1, { metalness: 0.5 }), rail = PT(0xc9b36b, 1, 1, { metalness: 0.8 });
  const steps = (x0, y0, n, dx) => { for (let i = 0; i < n; i++) g.add(box(0.26, 0.05, 0.8, stM, x0 + i * dx, y0 + 0.16 + i * 0.165, -0.2)); pipe(g, V(x0, y0 + 0.9, 0.22), V(x0 + (n - 1) * dx, y0 + 0.9 + (n - 1) * 0.165, 0.22), 0.02, rail); };
  steps(2.25, 0, 9, 0.17);
  steps(2.25, FY, 9, 0.17);
  spots.door_up = new THREE.Vector3(3.2, 1.25, -0.2); doors.up = { to: 'up', floor: 0 };
  spots.door_down = new THREE.Vector3(-3.0, FY + 0.9, 0.3); doors.down = { to: 'down', floor: 1 };
  spots.door_bridge = new THREE.Vector3(3.2, FY + 1.25, -0.2); doors.bridge = { to: 'bridge', floor: 1 };
  g.add(box(0.5, 0.05, 0.9, stM, -3.25, FY - 0.02, 0.2));       // üst katta aşağı inen merdiven ağzı (sol uçta)
  // duvarda: can yeleği dolabı, yangın tüpü, ilan panosu, saat
  g.add(box(0.5, 0.6, 0.18, PT(0xe0631d), 3.1, 0.95, D / 2 - 0.12)); const lj = label('CAN YELEĞİ · LIFEJACKETS', 0.46, 0.1, '#e0631d', '#ffffff'); lj.position.set(3.1, 0.95, D / 2 - 0.215); lj.rotation.y = Math.PI; g.add(lj);
  g.add(cyl(0.075, 0.42, M(0xc62b22, { roughness: 0.35 }), -3.3, 0.5, -D / 2 + 0.14, 14));
  g.add(box(0.7, 0.45, 0.02, M(0xc9b48a), -0.5, FY + 1.0, D / 2 - 0.05));
  for (let i = 0; i < 5; i++) { const n = box(0.14, 0.1, 0.005, M([0xf4f1e8, 0xfff3a0, 0xd9ecff][i % 3]), -0.72 + i * 0.12, FY + 1.02 + (i % 2) * 0.12, D / 2 - 0.062); n.rotation.z = (i - 2) * 0.08; g.add(n); }
  return {
    scene, cam: Object.assign(rig(V(0, 0.75, 0), 4.0, 0.3, 0.28, 7), { yaw: -Math.PI / 2 }),
    walk: [V(-3.0, 0, 0.1), V(-1.0, 0, 0.25), V(0.8, 0, -0.1), V(1.8, 0, 0.2)], fitH: H, fitD: D,
    spots, doors, floors: [0, FY],
    idle: {}, face: {},
    update(t, s, k) { R.lights(k, t); }
  };
}

export function buildInteriors(cargo) {
  const out = { corridor: corridor(), bridge: bridge(), captain: captain(), cabins: cabins(), mess: mess(), engine: engine(), hold: hold(cargo) };
  for (const v of Object.values(out)) enableShadows(v.scene);
  return out;
}
