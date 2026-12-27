// Gemi içi bölümler: ön duvarı açık "maket kesiti" odalar. Ölçek: mürettebat boyu 1,2 birim (≈1,75 m).
// Her bölüm: { scene, cam:{target, dist, yaw, pitch, yawR, pitchR}, spots, idle, work, update(t, s, lightK, dt) }
import * as THREE from 'three';
import { messProposal, wallClock, swivelChair } from './props_mess.js';
import { cabinProposal, captainProposal, bridgeProposal, engineProposal, holdProposal } from './props_rooms.js';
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
const DOOR_HALF = 0.5;   // kapı kasasının yarı genişliği + pay
function shipDetails(g, w, d, h, wallCol, { door = true, doorZ = null, winX = null, gB = g, gL = g, gR = g } = {}) {
  const hasDoor = door && d > 2.1, dz = doorZ ?? -d / 2 + 0.75, inDoor = z => hasDoor && Math.abs(z - dz) < DOOR_HALF;   // kapının ve tabelanın önünden kaburga geçmez
  const dark = new THREE.Color(wallCol).multiplyScalar(0.78).getHex();
  const frameM = texMat('paint', dark, 1, 2, { metalness: 0.3 }), steel = M(0x7d868c, { metalness: 0.6, roughness: 0.45 });
  for (let x = -w / 2 + 0.9; x < w / 2 - 0.3; x += 1.1) if (winX == null || Math.abs(x - winX) > 0.45) gB.add(box(0.07, h, 0.05, frameM, x, h / 2, -d / 2 + 0.065));
  for (let z = -d / 2 + 0.9; z < d / 2 - 0.3; z += 1.1) { if (!inDoor(z)) gL.add(box(0.05, h, 0.07, frameM, -w / 2 + 0.065, h / 2, z)); gR.add(box(0.05, h, 0.07, frameM, w / 2 - 0.065, h / 2, z)); }
  const base = M(0x2a2f33, { roughness: 0.6 });
  gB.add(box(w, 0.09, 0.022, base, 0, 0.045, -d / 2 + 0.05)); gL.add(box(0.022, 0.09, d, base, -w / 2 + 0.05, 0.045, 0)); gR.add(box(0.022, 0.09, d, base, w / 2 - 0.05, 0.045, 0));   // kapı kasasıyla aynı düzlemde olmasın (titreme)
  // kablo tavası + kablolar
  g.add(box(w - 0.3, 0.03, 0.16, steel, 0, h - 0.16, -d / 2 + 0.14));
  const cab = M(0x1a1a1a, { roughness: 0.7 });
  for (let i = 0; i < 3; i++) { const c = cyl(0.016, w - 0.32, cab, 0, h - 0.13, -d / 2 + 0.09 + i * 0.045, 6); c.rotation.z = Math.PI / 2; g.add(c); }
  for (let x = -w / 2 + 0.5; x < w / 2; x += 0.8) g.add(box(0.03, 0.12, 0.03, steel, x, h - 0.1, -d / 2 + 0.07));
  // havalandırma ızgarası
  const vent = box(0.42, 0.24, 0.03, steel, w / 2 - 0.55, h - 0.45, -d / 2 + 0.06); g.add(vent);
  for (let i = 0; i < 5; i++) g.add(box(0.38, 0.018, 0.035, M(0x3b4247), w / 2 - 0.55, h - 0.54 + i * 0.045, -d / 2 + 0.075));
  // su geçirmez kapı (sol duvarda): yuvarlak köşeli kasa, kollar
  if (hasDoor) {
    for (const s of [-1, 1]) if (Math.abs(dz + s * (DOOR_HALF - 0.02)) < d / 2 - 0.1) gL.add(box(0.05, h, 0.06, frameM, -w / 2 + 0.065, h / 2, dz + s * (DOOR_HALF - 0.02)));   // kapının iki yanında dikme
    const dh = Math.min(1.3, h - 0.25);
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
// Camlar gerçek açıklık gibi çalışır: scene.js önce güverte sahnesini oyuncunun gözünden (gemideki yerinden) çizer, sonra odayı
// üstüne çizer. windowGlass'ın ilk ağı yalnız derinliğe yazar; o bölgede duvar çizilmez ve arkadaki canlı gemi görünür.
// İkinci ağ camın kendisi: hafif parıltı ve yağmurda süzülen damlalar.
function windowGlass(geo, over = null) {
  const grp = new THREE.Group(); grp.userData.noWear = true;
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const hole = new THREE.Mesh(geo, new THREE.ShaderMaterial({ colorWrite: false, vertexShader: vs, fragmentShader: 'varying vec2 vUv; void main(){ gl_FragColor = vec4(0.0); }' }));
  hole.renderOrder = -10; hole.name = 'window'; hole.userData.noWear = true;
  const pane = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uOver: { value: over } }, vertexShader: vs,
    fragmentShader: `uniform sampler2D uOver; varying vec2 vUv;
      void main(){ float s = smoothstep(0.35, 0.5, fract(vUv.x * 0.9 + vUv.y * 0.6)) * smoothstep(0.75, 0.55, fract(vUv.x * 0.9 + vUv.y * 0.6));
        vec4 c = vec4(vec3(0.85, 0.92, 0.95), 0.03 + s * 0.05);
        ${over ? 'vec4 o = texture2D(uOver, vUv); c = vec4(mix(c.rgb, o.rgb, o.a), max(c.a, o.a));' : ''}
        gl_FragColor = c; }` }));
  pane.position.z = 0.003; pane.userData.noWear = true; grp.add(hole, pane); return grp;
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
  grp.add(windowGlass(new THREE.CircleGeometry(r, 28)));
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

function shell(w, d, h, { floor = 0x4a4f52, wall = 0xd9dcd6, ceil = false, floorTex = 'concrete', wallTex = 'paint', dirt = 0.6, back = true, old = false, floorB = null, seed = 1, ceilColor = null, doorZ = null, winX = null, planX = null } = {}) {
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
    gF.add(box(w, 0.09, 0.022, M(0x2a2f33, { roughness: 0.6 }), 0, 0.045, d / 2 - 0.05));
    // yangın planı: iki kaburganın arasında; önünde eşya/boru varsa oda kendi yerini verir (planX)
    let px = planX ?? w / 2 - 0.55; if (planX == null) for (let k = 0; k < 40; k++) { const c = w / 2 - 0.4 - k * 0.05; let ok = true; for (let x = -w / 2 + 0.9; x < w / 2 - 0.3; x += 1.1) if (Math.abs(x - c) < 0.39) ok = false; if (ok) { px = c; break; } }
    const plan = planSign(); plan.position.set(px, h * 0.66, d / 2 - 0.05); plan.rotation.y = Math.PI; gF.add(plan);
    gF.add(box(0.66, 0.44, 0.02, M(0x8a8f92, { metalness: 0.5 }), px, h * 0.66, d / 2 - 0.035));
    gF.add(box(0.08, 0.12, 0.02, M(0xf2f2ee), w / 2 - 0.12, 0.72, d / 2 - 0.05));   // ışık anahtarı
    const cg = M(ceil ? 0xa9ada8 : 0x7f847f);
    if (!old) { for (let x = -w / 2 + 0.6; x < w / 2 - 0.1; x += 0.6) gC.add(box(0.025, 0.012, d - 0.1, cg, x, h - 0.046, 0));
    for (let z = -d / 2 + 0.6; z < d / 2 - 0.1; z += 0.6) gC.add(box(w - 0.1, 0.012, 0.025, cg, 0, h - 0.046, z)); }
    const dif = box(0.36, 0.02, 0.36, M(0xe6e8e6, { metalness: 0.3 }), -w / 4, h - 0.05, d / 4); gC.add(dif);
    for (let i = 0; i < 4; i++) gC.add(box(0.3, 0.012, 0.018, M(0x6a7074), -w / 4, h - 0.062, d / 4 - 0.12 + i * 0.08));
  }
  shipDetails(back ? g : new THREE.Group(), w, d, h, wall, { doorZ, winX, gB: back ? gB : new THREE.Group(), gL, gR });
  // kesit kenarı (koyu çerçeve)
  const frame = M(0x1d2b3a);
  g.add(box(w + 0.2, 0.12, 0.12, frame, 0, -0.07, d / 2), box(0.12, h + 0.2, 0.12, frame, -w / 2 - 0.04, h / 2, d / 2), box(0.12, h + 0.2, 0.12, frame, w / 2 + 0.04, h / 2, d / 2));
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
// Makine telgrafı kadranı: üstte STOP, solda tornistan (kırmızı), sağda ileri (yeşil); her hız kendi diliminde
function telegraphMat() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), C = 256;
  x.fillStyle = '#f1ebdb'; x.beginPath(); x.arc(C, C, 254, 0, 7); x.fill();
  const seg = [['STOP'], ['DEAD', 'SLOW'], ['SLOW'], ['HALF'], ['FULL'], null, ['FULL'], ['HALF'], ['SLOW'], ['DEAD', 'SLOW']], st = Math.PI * 2 / 10;
  const part = (i0, i1, col) => { x.fillStyle = col; x.beginPath(); x.arc(C, C, 246, -Math.PI / 2 + (i0 - 0.5) * st, -Math.PI / 2 + (i1 + 0.5) * st); x.arc(C, C, 112, -Math.PI / 2 + (i1 + 0.5) * st, -Math.PI / 2 + (i0 - 0.5) * st, true); x.fill(); };
  part(1, 4, '#d5e3d2'); part(6, 9, '#efd2cb'); part(0, 0, '#f7f3e8'); part(5, 5, '#c9a45a');
  x.strokeStyle = '#2b2620'; x.lineWidth = 4;
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i + 0.5) * st; x.beginPath(); x.moveTo(C + Math.cos(a) * 112, C + Math.sin(a) * 112); x.lineTo(C + Math.cos(a) * 246, C + Math.sin(a) * 246); x.stroke(); }
  x.lineWidth = 5; for (const r of [112, 246]) { x.beginPath(); x.arc(C, C, r, 0, 7); x.stroke(); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  seg.forEach((ls, i) => { if (!ls) return; const a = i * st, low = i > 2 && i < 8; x.save(); x.translate(C + Math.sin(a) * 180, C - Math.cos(a) * 180); x.rotate(low ? a + Math.PI : a);
    x.fillStyle = i === 0 ? '#1c1c1c' : i < 5 ? '#1f5a33' : '#8f241b'; x.font = `800 ${ls.length > 1 ? 31 : 38}px Arial, sans-serif`; ls.forEach((t, k) => x.fillText(t, 0, (k - (ls.length - 1) / 2) * 36)); x.restore(); });
  x.font = '800 21px Arial, sans-serif'; x.fillStyle = '#8f241b'; x.fillText('ASTERN', C - 48, C - 58); x.fillStyle = '#1f5a33'; x.fillText('AHEAD', C + 48, C - 58);
  x.fillStyle = '#5a4a2a'; x.font = '700 20px Arial, sans-serif'; x.fillText('AZALEASAN', C, C + 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 });
}
// Eski gemi VHF telsizi (kendi tasarımımız, Azaleasan): haki yeşil sac kasa, yuvarlak siyah kanal kadranı, hoparlör yarıkları, düğmeler, nikel tutamaklar, ahize
function vhfRadio() {
  const g = new THREE.Group(), W = 0.6, H = 0.34, D = 0.26;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 580; const x = c.getContext('2d'), S = 1024 / W;
  x.fillStyle = '#66793f'; x.fillRect(0, 0, 1024, 580);
  for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '30,40,15' : '190,205,140'},${Math.random() * 0.07})`; x.fillRect(Math.random() * 1024, Math.random() * 580, 2 + Math.random() * 9, 1 + Math.random() * 3); }
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(70,50,30,${0.25 + Math.random() * 0.4})`; const e = Math.random() < 0.5; x.beginPath(); x.ellipse(e ? Math.random() * 1024 : (Math.random() < 0.5 ? 8 : 1016), e ? (Math.random() < 0.5 ? 8 : 572) : Math.random() * 580, 3 + Math.random() * 9, 2 + Math.random() * 5, Math.random() * 3, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(25,32,14,.55)'; x.lineWidth = 6; x.strokeRect(14, 14, 996, 552);
  for (const [sx, sy] of [[36, 36], [988, 36], [36, 544], [988, 544]]) { x.fillStyle = '#b9bcb4'; x.beginPath(); x.arc(sx, sy, 10, 0, 7); x.fill(); x.strokeStyle = '#4a4c46'; x.lineWidth = 3; x.beginPath(); x.moveTo(sx - 7, sy - 4); x.lineTo(sx + 7, sy + 4); x.stroke(); }
  // kanal kadranı (sağda)
  const cx = 730, cy = 262, R = 208; x.fillStyle = '#d5d8d6'; x.beginPath(); x.arc(cx, cy, R + 16, 0, 7); x.fill(); x.fillStyle = '#0d0f0f'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
  x.fillStyle = '#ece8da'; x.beginPath(); x.arc(cx, cy, R - 6, 0, 7); x.arc(cx, cy, R - 46, 0, 7, true); x.fill();
  const ch = [...Array(28).keys()].map(i => i + 1).concat([...Array(29).keys()].map(i => i + 60)); x.textAlign = 'center'; x.textBaseline = 'middle';
  ch.forEach((n, i) => { const a = i / ch.length * Math.PI * 2; x.save(); x.translate(cx + Math.sin(a) * (R - 26), cy - Math.cos(a) * (R - 26)); x.rotate(a); x.fillStyle = n === 16 ? '#c0281e' : '#1b1b1b'; x.font = `700 ${n === 16 ? 23 : 17}px Arial`; x.fillText(n, 0, 0); x.restore(); });
  x.fillStyle = '#c0281e'; x.beginPath(); x.moveTo(cx - 11, cy - R - 12); x.lineTo(cx + 11, cy - R - 12); x.lineTo(cx, cy - R + 12); x.fill();
  x.fillStyle = '#ece8da'; x.font = '700 28px Arial'; x.fillText('KANAL · CH', cx, cy - 62); x.font = '700 21px Arial'; x.fillStyle = '#ff8d7a'; x.fillText('16  DISTRESS', cx, cy + 82); x.fillText('SAFETY · CALLING', cx, cy + 108);
  // hoparlör ve yazılar (solda)
  for (let i = 0; i < 7; i++) { x.fillStyle = '#14180d'; x.beginPath(); x.roundRect(92, 118 + i * 27, 300, 12, 6); x.fill(); }
  x.fillStyle = '#eef0dc'; x.textAlign = 'left'; x.font = '800 32px Arial'; x.fillText('AZALEASAN', 92, 60); x.font = '600 19px Arial'; x.fillText('MARINE VHF RADIOTELEPHONE', 92, 92);
  x.textAlign = 'center'; x.font = '700 18px Arial'; [['VOLUME', 110], ['SQUELCH', 226], ['DIMMER', 342], ['ON · OFF', 458]].forEach(([t, px]) => x.fillText(t, px, 372));
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const olive = PT(0x5f7139, 1, 1, { metalness: 0.3, roughness: 0.55 }), nik = M(0xcfd3d2, { metalness: 0.9, roughness: 0.25 }), blk = M(0x1c1e1d, { roughness: 0.5 });
  g.add(box(W, H, D, olive, 0, H / 2, 0));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.006, H - 0.006), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.55 })); face.position.set(0, H / 2, D / 2 + 0.004); g.add(face);
  const at = (px, py) => [px / S - W / 2, H - py / 580 * H];
  for (const px of [110, 226, 342, 458]) { const [kx, ky] = at(px, 446), k = cyl(0.026, 0.03, blk, kx, ky, D / 2 + 0.02, 18); k.rotation.x = Math.PI / 2; g.add(k); const cap = cyl(0.018, 0.034, nik, kx, ky, D / 2 + 0.022, 18); cap.rotation.x = Math.PI / 2; g.add(cap); g.add(box(0.004, 0.018, 0.004, M(0xf2f2ea), kx, ky + 0.008, D / 2 + 0.04)); }
  { const [kx, ky] = at(cx, cy), k = cyl(0.03, 0.026, blk, kx, ky, D / 2 + 0.016, 20); k.rotation.x = Math.PI / 2; g.add(k); }
  for (const s of [-1, 1]) { const hx = s * (W / 2 + 0.028); pipe(g, V(hx, 0.07, D / 2 + 0.01), V(hx, H - 0.07, D / 2 + 0.01), 0.009, nik, 8); for (const yy of [0.07, H - 0.07]) pipe(g, V(hx, yy, D / 2 + 0.01), V(s * (W / 2 - 0.01), yy, D / 2 - 0.02), 0.009, nik, 8); }
  // üstünde yatan ahize ve spiral kablosu
  const hs = new THREE.Group(); hs.name = 'ahize'; hs.userData.noWear = true; g.add(hs); hs.add(box(0.2, 0.035, 0.05, blk, -0.12, H + 0.035, 0.02), box(0.05, 0.045, 0.06, blk, -0.2, H + 0.022, 0.02), box(0.05, 0.045, 0.06, blk, -0.04, H + 0.022, 0.02));
  { const P = []; for (let i = 0; i <= 90; i++) { const u = i / 90; P.push(V(-0.23 - Math.sin(u * Math.PI) * 0.1 + Math.cos(i * 1.4) * 0.009, H + 0.02 - u * 0.27, 0.05 + u * 0.1 + Math.sin(i * 1.4) * 0.009)); } hs.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 180, 0.004, 5), blk)); }
  return g;
}
// Ağzına kadar izmarit dolu küllük
function fullAshtray() {
  const g = new THREE.Group(), gl = M(0x8f6a3a, { metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide }), r = rnd(77);
  g.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0.004], [0.06, 0.004], [0.078, 0.034], [0.084, 0.034], [0.066, 0], [0, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 28), gl));
  g.add(cyl(0.064, 0.012, M(0x8d8a84, { roughness: 1 }), 0, 0.014, 0, 20));
  const paper = M(0xeee9dc, { roughness: 0.9 }), filt = M(0xc98d4a, { roughness: 0.9 }), burnt = M(0x2a2624, { roughness: 1 });
  for (let i = 0; i < 24; i++) { const b = new THREE.Group(), a = r() * 6.283, q = Math.sqrt(r()) * 0.05, L = 0.018 + r() * 0.014; b.position.set(Math.cos(a) * q, 0.022 + (i / 24) * 0.026, Math.sin(a) * q); b.rotation.set((r() - 0.5) * 0.7, r() * 6.283, Math.PI / 2 + (r() - 0.5) * 0.8);
    b.add(cyl(0.0052, 0.02, filt, 0, 0.01, 0, 8), cyl(0.005, L, paper, 0, 0.02 + L / 2, 0, 8), cyl(0.0053, 0.005, burnt, 0, 0.0225 + L, 0, 8)); g.add(b); }
  for (const a of [0.6, 2.7]) { const b = new THREE.Group(); b.position.set(Math.cos(a) * 0.066, 0.041, Math.sin(a) * 0.066); b.rotation.set(0, -a, Math.PI / 2 + 0.25); b.add(cyl(0.0052, 0.02, filt, 0, -0.03, 0, 8), cyl(0.005, 0.036, paper, 0, -0.002, 0, 8), cyl(0.0053, 0.007, burnt, 0, 0.019, 0, 8)); g.add(b); }
  return g;
}
// ---------- 1970'lerin köprüüstü cihazları (kendi tasarımımız, Azaleasan; gerçek dönem cihazlarının düzeninde) ----------
// Çekiç boyalı sac yüz: zemin, çizik/pas, vidalar; S = birim başına piksel
function facePlate(w, h, px, base, draw) {
  const c = document.createElement('canvas'), S = px / w; c.width = px; c.height = Math.round(h * S); const x = c.getContext('2d'), W = c.width, H = c.height, r = rnd(17 + px + Math.round(h * 100));
  x.fillStyle = base; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '20,26,28' : '225,232,228'},${r() * 0.07})`; x.beginPath(); x.arc(r() * W, r() * H, 1 + r() * 4, 0, 7); x.fill(); }
  for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(92,58,32,${0.2 + r() * 0.35})`; const e = r() < 0.5; x.beginPath(); x.ellipse(e ? r() * W : (r() < 0.5 ? 5 : W - 5), e ? (r() < 0.5 ? 5 : H - 5) : r() * H, 3 + r() * 8, 2 + r() * 5, 0, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(20,26,28,.5)'; x.lineWidth = 5; x.strokeRect(12, 12, W - 24, H - 24);
  for (const [sx, sy] of [[30, 30], [W - 30, 30], [30, H - 30], [W - 30, H - 30]]) { x.fillStyle = '#b4b8b4'; x.beginPath(); x.arc(sx, sy, 8, 0, 7); x.fill(); x.strokeStyle = '#444846'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(sx - 5, sy + 4); x.lineTo(sx + 5, sy - 4); x.stroke(); }
  x.textBaseline = 'middle'; x.textAlign = 'center'; draw(x, S, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }));
  return { m, at: (px2, py2) => [px2 / S - w / 2, h / 2 - py2 / S] };
}
const BAKE = () => M(0x17191a, { roughness: 0.45 }), NIK = () => M(0xc9cdcb, { metalness: 0.9, roughness: 0.28 });
// tırtıklı bakalit düğme (yüzün önünde, +z)
function knob(g, x, y, r, a = 0) { const b = BAKE(), k = cyl(r, 0.022, b, x, y, 0.012, 20); k.rotation.x = Math.PI / 2; g.add(k); const c = cyl(r * 0.72, 0.026, NIK(), x, y, 0.0145, 20); c.rotation.x = Math.PI / 2; g.add(c); const p = box(r * 0.2, r * 0.8, 0.003, M(0xf0ead8), 0, r * 0.45, 0), h = new THREE.Group(); h.position.set(x, y, 0.029); h.rotation.z = a; h.add(p); g.add(h); }
// Radar: masa üstü kasa, eğik yüz, kerteriz halkalı yuvarlak PPI ekranı, lastik siperlik çemberi, menzil ve kazanç düğmeleri
function radarSet() {
  const g = new THREE.Group(), W = 0.6, sh = new THREE.Shape(); [[0.24, 0], [0.24, 0.1], [-0.02, 0.46], [-0.2, 0.46], [-0.2, 0]].forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b)); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(W / 2, 0, 0); const body = PT(0x7d8c86, 1, 1, { metalness: 0.35, roughness: 0.5 }); g.add(new THREE.Mesh(geo, body));
  const face = new THREE.Group(), fh = Math.hypot(0.26, 0.36); face.position.set(0, 0.28, 0.11); face.rotation.x = -Math.atan2(0.26, 0.36); g.add(face);
  const P = facePlate(W - 0.012, fh - 0.012, 1024, '#7f8e88', (x, S, w, h) => {
    const cx = w / 2, cy = h * 0.44, R = 0.168 * S; x.fillStyle = '#d9d6c8'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); x.strokeStyle = '#1b1d1c'; x.lineWidth = 6; x.stroke();
    for (let d = 0; d < 360; d += 5) { const a = d * Math.PI / 180, L = d % 30 ? (d % 10 ? 9 : 15) : 22; x.lineWidth = d % 30 ? 2 : 4; x.beginPath(); x.moveTo(cx + Math.sin(a) * (R - 4), cy - Math.cos(a) * (R - 4)); x.lineTo(cx + Math.sin(a) * (R - 4 - L), cy - Math.cos(a) * (R - 4 - L)); x.stroke();
      if (d % 30 === 0) { x.save(); x.translate(cx + Math.sin(a) * (R - 38), cy - Math.cos(a) * (R - 38)); x.rotate(a); x.fillStyle = '#1b1d1c'; x.font = '700 20px Arial'; x.fillText(String(d).padStart(3, '0'), 0, 0); x.restore(); } }
    x.fillStyle = '#f0efe4'; x.textAlign = 'left'; x.font = '800 30px Arial'; x.fillText('AZALEASAN', 52, 50); x.font = '600 17px Arial'; x.fillText('MARINE RADAR', 52, 78); x.textAlign = 'right'; x.font = '600 17px Arial'; x.fillText('TYPE 24 · 3 cm', w - 52, 50); x.textAlign = 'center'; x.font = '700 18px Arial';
    [['RANGE', 0.09], ['GAIN', 0.25], ['ANTI-CLUTTER', 0.42], ['TUNE', 0.59], ['BRILL', 0.75], ['ON · OFF', 0.91]].forEach(([t, u]) => x.fillText(t, w * u, h * 0.975 - 14));
  }); P.m.position.z = 0.003; face.add(P.m);
  const k = 1024 / (W - 0.012), fhp = (fh - 0.012) * k; for (const [u, r, a] of [[0.09, 0.024, 0.7], [0.25, 0.019, -0.5], [0.42, 0.019, 0.2], [0.59, 0.019, -1.1], [0.75, 0.019, 1.2], [0.91, 0.022, -0.8]]) { const [x, y] = P.at(1024 * u, fhp * 0.89), h = new THREE.Group(); h.position.z = 0.004; face.add(h); knob(h, x, y, r, a); }
  const [sx, sy] = P.at(512, fhp * 0.44);
  const radar = new THREE.Mesh(new THREE.CircleGeometry(0.128, 48), new THREE.MeshStandardMaterial({ color: 0x07130d, emissive: 0x2bd17e, emissiveIntensity: 0 })); radar.position.set(sx, sy, 0.006); face.add(radar);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.147, 0.133, 0.035, 48, 1, true), M(0x141515, { roughness: 0.95, side: THREE.DoubleSide })); rim.rotation.x = Math.PI / 2; rim.position.set(sx, sy, 0.02); face.add(rim);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) g.add(box(0.004, 0.012, 0.17, M(0x242a28), s * (W / 2 + 0.001), 0.16 + i * 0.03, -0.08));   // yan hava yarıkları
  return { g, radar };
}
// Kâğıtlı iskandil (yankı derinlik ölçer): camlı kapağın ardında dip izini yazan kâğıt, derinlik ölçeği, düğmeler
function echoSounder() {
  const g = new THREE.Group(), W = 0.32, H = 0.42, D = 0.2; g.add(box(W, H, D, PT(0x8a9088, 1, 1, { metalness: 0.35, roughness: 0.5 }), 0, H / 2, 0));
  const P = facePlate(W - 0.008, H - 0.008, 640, '#8d948b', (x, S, w, h) => {
    x.fillStyle = '#f0efe4'; x.font = '800 32px Arial'; x.fillText('AZALEASAN', w / 2, 52); x.font = '600 19px Arial'; x.fillText('ECHO SOUNDER · İSKANDİL', w / 2, 84);
    const X = 70, Y = 112, PW = w - 140, PH = 430, r = rnd(9); x.fillStyle = '#1c1f1e'; x.beginPath(); x.roundRect(X - 20, Y - 14, PW + 40, PH + 28, 16); x.fill(); x.fillStyle = '#d8cdb2'; x.fillRect(X, Y, PW, PH);
    for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(90,70,45,${r() * 0.12})`; x.fillRect(X + r() * PW, Y + r() * PH, 1 + r() * 5, 1); }
    x.strokeStyle = 'rgba(80,66,48,.45)'; x.lineWidth = 1.5; for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(X, Y + PH * i / 10); x.lineTo(X + PW, Y + PH * i / 10); x.stroke(); }
    x.fillStyle = 'rgba(36,28,20,.85)'; x.fillRect(X, Y + 6, PW, 9);                                                        // yüzey çizgisi
    for (let u = 0; u < PW; u++) { const q = u / PW, d = PH * (0.52 + 0.1 * Math.sin(q * 5.2) + 0.05 * Math.sin(q * 13 + 1) + 0.035 * Math.sin(q * 31)), n = 26 + 16 * r(); const gr = x.createLinearGradient(0, Y + d, 0, Y + d + n * 3); gr.addColorStop(0, 'rgba(30,22,16,.92)'); gr.addColorStop(0.35, 'rgba(50,38,26,.55)'); gr.addColorStop(1, 'rgba(60,46,30,0)'); x.fillStyle = gr; x.fillRect(X + u, Y + d, 1, n * 3); if (r() < 0.02) { x.fillStyle = 'rgba(40,30,20,.6)'; x.fillRect(X + u, Y + d - 20 - r() * 70, 5, 3); } }
    x.fillStyle = '#f0efe4'; x.font = '700 17px Arial'; for (let i = 0; i <= 5; i++) x.fillText(String(i * 20), w - 34, Y + PH * i / 5); x.fillText('m', w - 34, Y - 22);
    x.font = '700 18px Arial'; [['RANGE', 0.2], ['GAIN', 0.5], ['ON · OFF', 0.8]].forEach(([t, u]) => x.fillText(t, w * u, h - 32));
  }); P.m.position.set(0, H / 2, D / 2 + 0.002); g.add(P.m);
  const kn = new THREE.Group(); kn.position.set(0, H / 2, D / 2 + 0.002); g.add(kn); const S = 640 / (W - 0.008); for (const [u, a] of [[0.2, 0.6], [0.5, -0.7], [0.8, 1]]) { const [x, y] = P.at(640 * u, (H - 0.008) * S - 88); knob(kn, x, y, 0.021, a); }
  for (const s of [-1, 1]) for (const y of [0.1, 0.34]) g.add(cyl(0.008, 0.05, NIK(), s * (W / 2 - 0.004), y, D / 2 + 0.004, 10));        // kapak menteşesi ve mandalı
  const pen = box(0.004, 0.27, 0.003, new THREE.MeshStandardMaterial({ color: 0x3a1a08, emissive: 0xff9a3a, emissiveIntensity: 0 }), 0.095, 0.222, D / 2 + 0.005); g.add(pen);   // yazan iğne: çalışırken ışır
  return { g, pen };
}
// Telsiz yön bulucu (o yıllarda uydu yoktu; mevki, radyo farlarının yönünden bulunurdu): üstte döner anten, kerteriz halkası, frekans ölçeği, hoparlör
function directionFinder() {
  const g = new THREE.Group(), W = 0.42, H = 0.28, D = 0.24, body = PT(0x59666b, 1, 1, { metalness: 0.3, roughness: 0.5 }); g.add(box(W, H, D, body, 0, H / 2, 0));
  const P = facePlate(W - 0.008, H - 0.008, 900, '#5d6a6f', (x, S, w, h) => {
    x.fillStyle = '#efeee4'; x.textAlign = 'left'; x.font = '800 34px Arial'; x.fillText('AZALEASAN', 58, 52); x.font = '600 19px Arial'; x.fillText('RADIO DIRECTION FINDER', 58, 84); x.textAlign = 'center';
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { x.fillStyle = '#12171a'; x.beginPath(); x.arc(80 + c * 27, 132 + r * 27, 8.5, 0, 7); x.fill(); }                    // hoparlör
    x.fillStyle = '#14181a'; x.beginPath(); x.roundRect(370, 118, 468, 150, 14); x.fill(); x.fillStyle = '#eadfae'; x.fillRect(384, 132, 440, 122); x.strokeStyle = '#2a251a'; x.fillStyle = '#2a251a'; x.lineWidth = 2;
    for (let i = 0; i <= 40; i++) { const u = 404 + i * 10; x.beginPath(); x.moveTo(u, 176); x.lineTo(u, i % 5 ? 190 : 202); x.stroke(); if (i % 10 === 0) { x.font = '700 22px Arial'; x.fillText(String(200 + i * 5), u, 155); } } x.font = '600 17px Arial'; x.fillText('kHz · BEACON', 604, 230); x.strokeStyle = '#c0281e'; x.lineWidth = 5; x.beginPath(); x.moveTo(566, 138); x.lineTo(566, 248); x.stroke();
    x.fillStyle = '#efeee4'; x.font = '700 18px Arial'; [['TUNE', 0.47], ['VOLUME', 0.61], ['SENSE', 0.75], ['ON · OFF', 0.89]].forEach(([t, u]) => x.fillText(t, w * u, h - 62));
    x.fillStyle = '#d0d3cf'; x.beginPath(); x.arc(196, h - 112, 0, 0, 7); x.fill();
  }); P.m.position.set(0, H / 2, D / 2 + 0.002); g.add(P.m);
  const S = 900 / (W - 0.008), kn = new THREE.Group(); kn.position.set(0, H / 2, D / 2 + 0.002); g.add(kn); for (const [u, r, a] of [[0.47, 0.028, 0.4], [0.61, 0.02, -0.9], [0.75, 0.02, 0.9], [0.89, 0.02, -0.3]]) { const [x, y] = P.at(900 * u, (H - 0.008) * S - 150); knob(kn, x, y, r, a); }
  // üstte: 0–360 kerteriz halkası ve döner ferrit anten
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e6e3d6'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.strokeStyle = '#22211d'; for (let d = 0; d < 360; d += 10) { const a = d * Math.PI / 180, L = d % 30 ? 12 : 20; x.lineWidth = d % 30 ? 2 : 4; x.beginPath(); x.moveTo(128 + Math.sin(a) * 122, 128 - Math.cos(a) * 122); x.lineTo(128 + Math.sin(a) * (122 - L), 128 - Math.cos(a) * (122 - L)); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; g.add(cyl(0.1, 0.012, BAKE(), 0, H + 0.006, 0, 32)); const disc = new THREE.Mesh(new THREE.CircleGeometry(0.095, 32), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); disc.rotation.x = -Math.PI / 2; disc.position.y = H + 0.0135; g.add(disc);
  const rot = new THREE.Group(); rot.position.y = H + 0.012; rot.rotation.y = 0.55; g.add(rot); rot.add(cyl(0.022, 0.035, BAKE(), 0, 0.018, 0, 18), box(0.3, 0.036, 0.042, body, 0, 0.05, 0), box(0.012, 0.038, 0.044, BAKE(), -0.147, 0.05, 0), box(0.012, 0.038, 0.044, BAKE(), 0.147, 0.05, 0));
  const lamp = box(0.018, 0.018, 0.006, new THREE.MeshStandardMaterial({ color: 0x2a0c06, emissive: 0xff7a2a, emissiveIntensity: 0 }), 0.185, H - 0.03, D / 2 + 0.005); g.add(lamp);
  return { g, lamp };
}
// İnce belli çay bardağı, tabağı ve kaşığı
function teaGlass() {
  const g = new THREE.Group(), glass = M(0xdfe9ea, { transparent: true, opacity: 0.38, roughness: 0.05, side: THREE.DoubleSide }), v = a => a.map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(v([[0, 0.003], [0.026, 0.003], [0.04, 0.009], [0.041, 0.007], [0.027, 0], [0, 0]]), 24), M(0xf1efe8, { roughness: 0.3 })));
  const cup = new THREE.Group(); cup.name = 'cup'; g.add(cup); g.userData.cup = cup;   // elde kalkan bardak; tabak ve kaşık masada kalır
  cup.add(new THREE.Mesh(new THREE.LatheGeometry(v([[0, 0.006], [0.0155, 0.007], [0.0185, 0.018], [0.0135, 0.034], [0.0175, 0.05], [0, 0.05]]), 20), M(0x9a2f0c, { roughness: 0.15 })));
  const o = new THREE.Mesh(new THREE.LatheGeometry(v([[0.017, 0.005], [0.02, 0.018], [0.0148, 0.034], [0.02, 0.06]]), 20), glass); cup.add(o);
  const sp = box(0.05, 0.002, 0.005, M(0xc9cdcb, { metalness: 0.9, roughness: 0.25 }), 0.012, 0.0105, 0.029); sp.rotation.y = 0.35; g.add(sp);
  // Kahve: aynı tabakta, aynı tutuş ölçüsünde kulplu beyaz fincan (boğazı bardakla aynı, el değişmeden oturur); hangisi içiliyorsa o görünür
  const por = M(0xf4f1ea, { roughness: 0.28, side: THREE.DoubleSide }), cof = new THREE.Group(), glassTea = cup.children.slice(); cof.name = 'kahve';
  cof.add(new THREE.Mesh(new THREE.LatheGeometry(v([[0, 0.006], [0.012, 0.006], [0.0158, 0.016], [0.0172, 0.034], [0.0186, 0.05], [0.02, 0.06], [0.0186, 0.06], [0.0172, 0.05], [0.0158, 0.034]]), 26), por));
  cof.add(new THREE.Mesh(new THREE.LatheGeometry(v([[0.0176, 0.0525], [0.0145, 0.0528], [0, 0.0528]]), 24), M(0x2a150a, { roughness: 0.25 })));
  cof.add(new THREE.Mesh(new THREE.TorusGeometry(0.0163, 0.0012, 6, 26), M(0x8a5a33, { roughness: 0.6 }))); { const f = cof.children[2]; f.rotation.x = Math.PI / 2; f.position.y = 0.0526; }   // köpük halkası
  cof.add(new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0022, 8, 18, Math.PI * 1.15), por)); { const h = cof.children[3]; h.rotation.z = -Math.PI * 0.575; h.position.set(0.0165, 0.03, 0); }
  cof.visible = false; cup.add(cof);
  g.userData.drink = c => { cof.visible = c; for (const m of glassTea) m.visible = !c; }; return g;
}
function bridge() {
  const BDZ = 0.2;   // kapı: konsolun ve telsiz rafının arkasında, önü açık
  const W = 6.2, D = 3.2, H = 1.95, R = shell(W, D, H, { floor: 0x5a3a28, wall: 0x9a7556, old: true, seed: 91, ceilColor: 0xb89878, back: false, ceil: true, doorZ: BDZ, planX: 0.55 });   // diğer odalar gibi eski doku, kahverengi tonda
  const { scene, g } = R; scene.userData.view = { p: V(0, 1.38, -D / 2), ry: 0, at: V(0, 5.3, 9.6) };
  // ön camlardaki yağmur damlaları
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
  const holes = []; for (let i = 0; i < 6; i++) holes.push([-W / 2 + 0.6 + i * ((W - 1.2) / 5), 1.29, 0.78, 0.84, 0.14]);
  const fw = windowWall(W, H, holes, oldWallMat('#9a7556', 1 / 2.4, 1 / 1.6, 93)); fw.position.set(0, 0, -D / 2 - 0.02); g.add(fw);
  for (const [cx, cy] of holes) {
    const fr = new THREE.Mesh(new THREE.ShapeGeometry(rrect(0.86, 0.92, 0.18)), mahD); fr.position.set(cx, cy, -D / 2 + 0.056); g.add(fr);
    const ig = new THREE.ShapeGeometry(rrect(0.76, 0.82, 0.13)), inner = windowGlass(ig, view); inner.position.set(cx, cy, -D / 2 + 0.059); g.add(inner);
    const uvs = ig.attributes.uv, pos = ig.attributes.position; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, (pos.getX(i) + cx + W / 2) / W, (pos.getY(i) + cy - 0.85) / 1.0);
    for (const dx of [-0.43, 0.43]) g.add(box(0.03, 0.03, 0.04, brass, cx + dx, cy, -D / 2 + 0.07));     // pirinç mandal
  }
  // pencere altı pervaz ve maun konsol (boydan boya), üstünde pirinç kenar
  const CZ = -D / 2 + 0.36, CH = 0.77;   // konsol 1,14 m: üstünden güverte görünür
  g.add(box(W - 0.2, CH, 0.46, mah, 0, CH / 2, CZ), box(W - 0.16, 0.06, 0.52, mahD, 0, CH + 0.03, CZ + 0.02), box(W - 0.2, 0.02, 0.02, brass, 0, CH + 0.06, CZ + 0.28));
  for (let x = -W / 2 + 0.5; x < W / 2 - 0.3; x += 0.7) { g.add(box(0.55, 0.54, 0.02, mahD, x + 0.3, 0.39, CZ + 0.235)); g.add(box(0.04, 0.04, 0.03, brass, x + 0.5, 0.48, CZ + 0.25)); }
  // tavan: ahşap kirişler, pirinç lambalar (gemi lambası), saat ve barometre
  for (let z = -D / 2 + 0.3; z < D / 2; z += 0.6) g.add(box(W, 0.1, 0.12, mahD, 0, H - 0.05, z));
  const lamps = [];
  for (const [x, z] of [[-1.8, -0.4], [0, 0.4], [1.8, -0.4]]) { g.add(cyl(0.012, 0.18, brass, x, H - 0.17, z, 6)); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), brass).translateX(x).translateY(H - 0.24).translateZ(z));
    const m = new THREE.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xffd9a0, emissiveIntensity: 0 }); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), m).translateX(x).translateY(H - 0.3).translateZ(z)); lamps.push(m); }
  const dialTex = (kind) => { const c2 = document.createElement('canvas'); c2.width = c2.height = 128; const y = c2.getContext('2d');
    y.fillStyle = '#f3efe4'; y.beginPath(); y.arc(64, 64, 60, 0, 7); y.fill(); y.strokeStyle = '#333'; y.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const a2 = i / 12 * Math.PI * 2; y.beginPath(); y.moveTo(64 + Math.cos(a2) * 48, 64 + Math.sin(a2) * 48); y.lineTo(64 + Math.cos(a2) * 56, 64 + Math.sin(a2) * 56); y.stroke(); }
    y.lineWidth = 4; y.beginPath(); y.moveTo(64, 64); y.lineTo(64, 24); if (kind === 'clock') { y.moveTo(64, 64); y.lineTo(94, 70); } y.stroke();
    const tx = new THREE.CanvasTexture(c2); tx.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.4 }); };
  for (const [x, k] of [[-W / 2 + 0.25, 'clock'], [-W / 2 + 0.25, 'baro']]) {
    if (k === 'clock') { const wc = wallClock(); wc.position.set(-W / 2 + 0.05, 1.55, -0.93); wc.rotation.y = Math.PI / 2; g.add(wc); continue; }
    const zz = k === 'clock' ? -0.93 : -0.46, face = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), dialTex(k)); face.position.set(x - 0.2, 1.55, zz); face.rotation.y = Math.PI / 2; g.add(face);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 24), brass); ring.position.copy(face.position); ring.rotation.y = Math.PI / 2; g.add(ring);
  }
  // orta: klasik ahşap dümen (maun jant, 8 kollu, pirinç göbek) ve dümen kaidesi
  { const sw = new THREE.Group(); sw.position.set(0, 0, -0.35); g.add(sw);
    sw.add(box(0.36, 0.74, 0.34, mah, 0, 0.37, 0), box(0.4, 0.045, 0.38, mahD, 0, 0.76, 0), box(0.16, 0.16, 0.2, brass, 0, 0.75, 0.16));
    const wheel = new THREE.Group(); wheel.position.set(0, 0.79, 0.29); wheel.scale.setScalar(0.72); sw.add(wheel);   // göbek 1,15 m: jant göz hizasının altında
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 32), mah));
    for (let i = 0; i < 8; i++) { const a2 = i / 8 * Math.PI * 2, sp = box(0.025, 0.46, 0.025, mahD); sp.position.set(Math.cos(a2) * 0.23, Math.sin(a2) * 0.23, 0); sp.rotation.z = a2 - Math.PI / 2; wheel.add(sp);
      const hd = cyl(0.022, 0.12, mah, Math.cos(a2) * 0.4, Math.sin(a2) * 0.4, 0, 8); hd.rotation.z = a2 - Math.PI / 2; wheel.add(hd); }
    const hub = cyl(0.06, 0.06, brass, 0, 0, 0, 16); hub.rotation.x = Math.PI / 2; wheel.add(hub); }
  // pirinç pusula (binnacle) ve makine telgrafı
  { const b2 = new THREE.Group(); b2.position.set(-0.9, 0, -0.25); b2.scale.setScalar(0.8); g.add(b2);
    b2.add(cyl(0.16, 1.0, mah, 0, 0.5, 0, 16), cyl(0.2, 0.06, brass, 0, 1.02, 0, 20), new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x8fb0c2, { roughness: 0.05, metalness: 0.3 })).translateY(1.05));
    for (const sx of [-1, 1]) b2.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), M(0x2c4a7a, { metalness: 0.5, roughness: 0.3 })).translateX(sx * 0.27).translateY(0.98)); }
  // tek makine, tek pervane: köprüde bir makine telgrafı olur (çift telgraf çift pervaneli gemidedir)
  for (const tx of [0.95]) { const tg = new THREE.Group(); tg.position.set(tx, 0, -0.3); tg.scale.setScalar(0.82); g.add(tg);
    tg.add(cyl(0.075, 0.82, brass, 0, 0.41, 0, 20), cyl(0.13, 0.05, brass, 0, 0.025, 0, 24), cyl(0.215, 0.12, brass, 0, 1.05, 0, 40).rotateX(Math.PI / 2));
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), telegraphMat()); f.position.set(0, 1.05, 0.066); tg.add(f);
    // kol: göbekten yukarı STOP'un üstünden kasanın dışına uzanır, ucunda tutamak; yazıların üstünü kapatmaz
    const hub = cyl(0.028, 0.05, brass, 0, 1.05, 0.085, 20); hub.rotation.x = Math.PI / 2; tg.add(hub);
    tg.add(box(0.012, 0.13, 0.012, brass, 0, 1.115, 0.098), box(0.03, 0.05, 0.03, brass, 0, 1.285, 0.05), box(0.018, 0.012, 0.06, brass, 0, 1.262, 0.075), cyl(0.02, 0.1, M(0x8a1f1a, { roughness: 0.35 }), 0, 1.35, 0.05, 16)); }
  // konsol üstü: CRT radar (gri kasa, yeşil ekran, gölgelik), iskandil, GPS, VHF, sesli haberleşme boruları
  const scr = [];
  const { g: radarBox, radar } = radarSet(); radarBox.position.set(2.1, CH + 0.06, CZ + 0.02); g.add(radarBox);
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(0.122, 0.008), new THREE.MeshBasicMaterial({ color: 0x9bffcf, transparent: true, opacity: 0 })); sweep.geometry.translate(0.061, 0, 0); sweep.position.set(0, 0, 0.004); radar.add(sweep);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.082, 0.085, 40), new THREE.MeshBasicMaterial({ color: 0x2bd17e, transparent: true, opacity: 0 })); ring.position.z = 0.003; radar.add(ring);
  const blip = new THREE.Mesh(new THREE.CircleGeometry(0.007, 10), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0 })); blip.position.set(0.055, 0.07, 0.005); radar.add(blip);
  const df = directionFinder(); df.g.position.set(1.42, CH + 0.06, CZ + 0.02); g.add(df.g); scr.push(df.lamp);
  const es = echoSounder(); es.g.position.set(-2.05, CH + 0.06, CZ + 0.02); es.g.rotation.y = 0.12; g.add(es.g); scr.push(es.pen);
  for (const vx of [-0.45, 0.45]) {                                                                       // sesli haberleşme boruları
    pipe(g, V(vx, 0.1, CZ + 0.26), V(vx, 0.93, CZ + 0.26), 0.026, brass);
    const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.035, 0.1, 14, 1, true), brass); mouth.position.set(vx, 0.97, CZ + 0.26); g.add(mouth); }
  // sol duvar: VHF telsiz (rafta), eski telefon
  const radio = vhfRadio(); radio.position.set(-W / 2 + 0.19, 0.99, -0.64); radio.rotation.y = Math.PI / 2; g.add(radio);
  g.add(box(0.34, 0.04, 0.74, mahD, -W / 2 + 0.2, 0.97, -0.64)); for (const dz of [-0.3, 0.3]) g.add(box(0.24, 0.16, 0.03, mahD, -W / 2 + 0.16, 0.87, -0.64 + dz));
  const radioLed = box(0.012, 0.016, 0.016, new THREE.MeshBasicMaterial({ color: 0x331111 }), -W / 2 + 0.325, 1.06, -0.62); g.add(radioLed);
  g.add(box(0.06, 0.24, 0.14, M(0x1a1a1a), -W / 2 + 0.06, 1.3, 0.9), box(0.08, 0.06, 0.18, M(0x1a1a1a), -W / 2 + 0.1, 1.4, 0.9));
  // onaylanan öneriden: yüksek döner kaptan koltuğu, çekmeceli harita masası (lamba, pergel, cetvel), tavandan gösterge paneli
  { const P = bridgeProposal().group, S = 1 / 1.46;
    const take = (n, x, z, ry) => { const o = P.getObjectByName(n); if (!o) return; o.parent.remove(o); o.position.set(x, o.position.y * S, z); o.scale.setScalar(S); o.rotation.y = ry; g.add(o); return o; };
    take('chair', -1.0, 0.72, Math.PI - 0.35); const ct = take('chart', -W / 2 + 0.75, D / 2 - 0.55, 0); if (ct) { const as = fullAshtray(); as.position.set(-W / 2 + 0.98, 0.7, D / 2 - 0.44); g.add(as); } const ov = take('overhead', 0, D / 2, 0); if (ov) { ov.position.set(0, H - 0.32, -D / 2 + 0.6); for (const sx of [-0.45, 0.45]) g.add(cyl(0.011, 0.24, brass, sx, H - 0.12, -D / 2 + 0.6, 8)); } }
  // zemin: koyu döşeme tahtası, dümen önünde ahşap ızgara
  { const gw = WD(0x8a5c32), gd = WD(0x6e4726);                                                            // dümencinin bastığı ızgara: altta üç taşıyıcı, üstte çıtalar
    for (const z of [0.12, 0.38, 0.64]) g.add(box(0.96, 0.022, 0.05, gd, 0, 0.011, z));
    for (let i = 0; i < 9; i++) g.add(box(0.075, 0.018, 0.62, gw, -0.44 + i * 0.11, 0.031, 0.38)); }
  // arka sağ: flama dolabı ve dürbün kutusu
  { const fx = W / 2 - 0.7, fz = D / 2 - 0.2;                                                               // flama dolabı
    g.add(box(1.0, 0.9, 0.3, mah, fx, 1.0, fz));
    const fc = [0xc0281e, 0xf2c21b, 0x1f4a8a, 0xffffff, 0x2e8b3e, 0x111111];
    for (let r2 = 0; r2 < 3; r2++) for (let c = 0; c < 5; c++) { g.add(box(0.17, 0.25, 0.01, mahD, fx - 0.4 + c * 0.2, 0.7 + r2 * 0.29, fz - 0.15)); g.add(box(0.12, 0.08, 0.02, M(fc[(r2 * 5 + c) % 6], { roughness: 0.9 }), fx - 0.4 + c * 0.2, 0.67 + r2 * 0.29, fz - 0.16)); }
    g.add(box(0.36, 0.2, 0.16, mahD, fx - 0.7, 1.25, D / 2 - 0.1), box(0.4, 0.025, 0.2, mah, fx - 0.7, 1.14, D / 2 - 0.12)); }
  const exitAt = V(-W / 2 + 0.15, 1.25, BDZ);   // koridora çıkış kapısı
  return {
    exit: { floor: 2, at: exitAt }, scene, cam: Object.assign(rig(V(0, 0.8, 0), 6.4, 0.62, 0.28, 6.2), { yaw: 0.22 }), eye0: V(0.8, 1.12, 1.25),   // dümenin yanında: camlar, dümen ve cihazlar birlikte görünür
    walk: [V(-2.2, 0, 0.2), V(0.9, 0, 0.6), V(2.0, 0, 0.1), V(-1.7, 0, 0.0), V(0.4, 0, 1.0)], fitH: H, fitD: D,
    spots: { radio: V(-W / 2 + 0.5, 1.7, -0.62), wheel: V(1.5, 1.7, -0.72), chart: V(-2.35, 1.6, 0.6) },
    work: { chart: V(-2.35, 0, 0.53), radio: V(-W / 2 + 0.58, 0, -0.62), watch: V(1.5, 0, -0.72), lamp: V(1.5, 0, -0.62), log: V(-2.35, 0, 0.53), meds: V(-2.35, 0, 0.53) }, workFace: { lamp: Math.PI, log: 0, meds: 0, chart: 0, radio: -Math.PI / 2, watch: Math.PI }, workEye: { lamp: V(2.35, 0, 0.6), log: V(-1.2, 0, 0.15), meds: V(-1.2, 0, 0.15), watch: V(2.35, 0, 0.6), chart: V(-1.2, 0, 0.15) },
    idle: { deniz: V(0, 0.04, 0.42), riza: V(1.0, 0, 0.6), hamdi: V(1.8, 0, 0.5), levan: V(-1.7, 0, 0.1), yasar: V(0.4, 0, 1.0), nehir: V(-1.6, 0, 0.0), tarik: V(1.4, 0, 1.0) },
    face: { deniz: Math.PI },
    update(t, s, k) {
      R.lights(k, t); const hs = this.hs || (this.hs = scene.getObjectByName('ahize')); if (hs && s) hs.visible = !s.jobs.some(j => j.id === 'radio');   // nöbette ahize Deniz'in elinde
      if (s) {
        const wx = s.weather || 'clear', mood = s.phase === 'night' ? 'night' : s.phase === 'evening' ? 'dusk' : 'day', key = wx + mood;
        if (key !== viewKey || (wx === 'rain' && t - lastDraw > 0.12)) { viewKey = key; lastDraw = t; drawView(wx, mood, t); }
      }
      for (const lm of lamps) lm.emissiveIntensity = k * 1.4;
      for (const sc of scr) sc.material.emissiveIntensity = k * 0.9;
      radar.material.emissiveIntensity = k * 0.22; ring.material.opacity = k * 0.7; sweep.rotation.z = -t * 1.6; sweep.material.opacity = k * 0.9;
      blip.material.opacity = k * (0.5 + 0.5 * Math.max(0, Math.cos(-t * 1.6 - Math.atan2(0.16, 0.12))));
      radioLed.material.color.setHex(k > 0.5 ? (Math.sin(t * 4) > 0 ? 0x5cff8a : 0x1a6b34) : 0x331111);
    }
  };
}

// ---------- Kaptan kamarası ----------
function captain() {
  // Onaylanan öneri: maun masa (yeşil deri üst, yeşil şapkalı lamba, seyir defteri, telefon), deri döner koltuk,
  // Chesterfield kanepe ve kenar raylı sehpa, pirinç çubuklu kitaplık, barometre ve saat, gemi tablosu, kasa, halı, kenar tahtalı yatak.
  const W = 3.6, D = 2.6, H = 1.65, R = shell(W, D, H, { floor: 0x5a2a20, wall: 0xdcd6c6, old: true, seed: 61, doorZ: -0.76, winX: -0.75 });
  const { scene, g } = R;
  const S = 1 / 1.46, P = captainProposal(W / S, D / S, H / S).group; P.scale.setScalar(S); g.add(P);
  P.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  porthole(g, -0.75, 1.13, -D / 2 + 0.06, 0.2, 0, 0x1f4a3a); scene.userData.view = { p: V(-0.75, 1.13, -D / 2), ry: 0, at: V(1.4, 5.0, 9.6) };
  const Dm = D / S, lampL = new THREE.PointLight(0xffc66b, 0, 3, 2); lampL.position.set(0.4 * S, 1.12 * S, (-Dm / 2 + 0.3) * S); scene.add(lampL);
  const exitAt = V(-W / 2 + 0.15, 1.2, -0.76);   // koridora çıkış kapısı
  return {
    exit: { floor: 2, at: exitAt }, scene, cam: rig(V(0, 0.75, 0), 5.0, 0.62, 0.28, 3.6),
    fitH: H, fitD: D,
    spots: { desk: V(0.62, 0.9, -D / 2 + 0.31), safe: V(W / 2 - 0.24, 0.6, -D / 2 + 0.24) },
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
  const W = 5.0, D = 2.8, H = 1.65, R = shell(W, D, H, { floor: 0x6d6a5e, wall: 0xdcd7c8, old: true, seed: 71, doorZ: -0.45 });
  const { scene, g } = R;
  // Kuzine ve salon (onaylanan öneri, metre cinsinden çizilip sahne ölçeğine indirilir): solda ocak, davlumbaz, evyeli tezgâh,
  // tabak rafı, buzdolabı; ortada servis pencereli bölme; sağda sabit masa ve döner sandalyeler, televizyon, ilan panosu, saat.
  const S = 1 / 1.46, P = messProposal(); P.scale.setScalar(S); g.add(P);
  P.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const tvScr = P.getObjectByName('tvScreen'), potM = P.getObjectByName('pot');
  const tv = { material: tvScr ? tvScr.material : { emissiveIntensity: 0 } };
  const steam = [];
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })); p.userData.k = i / 4; g.add(p); steam.push(p); }
  const potAt = potM ? potM.getWorldPosition(new THREE.Vector3()) : V(-1.87, 0.72, -1.27); g.updateMatrixWorld(true); if (potM) g.worldToLocal(potAt);
  // kiler rafı (arka duvarda): yiyecek seviyesine göre dolu/boş
  const shelf = new THREE.Group(); shelf.position.set(-1.05, 0, D / 2 - 0.16); shelf.rotation.y = Math.PI; g.add(shelf);
  const shW = WD(0x6a4a2c);
  for (const y of [0.4, 0.75, 1.1]) { shelf.add(box(1.0, 0.03, 0.26, shW, 0, y, 0)); shelf.add(box(1.0, 0.012, 0.012, M(0xb9bdc0, { metalness: 0.9 }), 0, y + 0.08, 0.12)); }
  shelf.add(box(0.03, 1.15, 0.26, shW, -0.5, 0.58, 0), box(0.03, 1.15, 0.26, shW, 0.5, 0.58, 0));
  const cans = [];
  const canM = [M(0xc8643b), M(0xd9a520), M(0x6a9c4e), M(0xe9eef3)];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) { const c = cyl(0.04, 0.1, canM[(i + row) % 4], -0.42 + i * 0.12, 0.465 + row * 0.35, 0, 10); shelf.add(c); cans.push(c); }
  // su deposu göstergesi (arka duvarda, cam seviye borulu)
  const tank = box(0.3, 0.9, 0.3, M(0x9fb7c8, { metalness: 0.4, roughness: 0.5 }), -0.25, 0.45, D / 2 - 0.2); g.add(tank);
  const lvl = box(0.05, 1, 0.02, new THREE.MeshBasicMaterial({ color: 0x4fb3ff }), -0.25, 0, D / 2 - 0.36); g.add(lvl);
  const exitAt = V(-W / 2 + 0.15, 1.2, -0.45);   // koridora çıkış kapısı
  const SEATS = { riza: V(0.86, 0, -0.23), hamdi: V(1.3, 0, -0.23), levan: V(1.75, 0, -0.23), deniz: V(0.86, 0, 0.71), yasar: V(1.3, 0, 0.74), nehir: V(1.75, 0, 0.72), tarik: V(2.19, 0, 0.24) }, tea = {};
  { const c = swivelChair(); c.scale.setScalar(S); c.position.set(2.215, 0, 0.24); c.rotation.y = -Math.PI / 2; g.add(c); }   // masanın başı: Tarık
  for (const [id, p] of Object.entries(SEATS)) { const q = teaGlass(); const S = p.z > 0 ? -1 : 1, L = id === 'yasar' || id === 'hamdi'; if (id === 'tarik') q.position.set(p.x - 0.315, 0.514, p.z - 0.095); else q.position.set(p.x + (L ? 1 : -1) * S * 0.095, 0.514, p.z + S * (id === 'yasar' ? 0.335 : 0.315)); q.rotation.y = p.x * 3; q.visible = false; q.userData.noWear = true; g.add(q); tea[id] = q; }   // oturanın önünde çayı
  const tray = fullAshtray(); tray.position.set(1.57, 0.512, 0.27); g.add(tray);
  return {
    tea, setTea(f, coffee) { for (const id in tea) { const on = !!f(id); if (on && !tea[id].visible) tea[id].userData.drink(!!coffee?.(id)); tea[id].visible = on; } },   // içecek masaya otururken seçilir, elindeyken değişmez
    exit: { floor: 1, at: exitAt }, scene, cam: Object.assign(rig(V(0, 0.75, 0), 6.2, 0.62, 0.28, 5.0), { yaw: -0.5 }), eye0: V(0.35, 1.12, 1.22),   // bölmenin ucunda: hem kuzine hem salon görünür
    walk: [V(-1.2, 0, 0.3), V(-0.5, 0, 0.85), V(0.42, 0, 0.9), V(0.42, 0, -0.75), V(-1.5, 0, -0.35)], fitH: H, fitD: D,
    // Bölmenin ve masanın içinden geçmesinler: kuzineden salona bölmenin ucundaki geçitten (z≈0.85) geçilir,
    // sandalyelere masanın arkasındaki şeritlerden (kuzeyde z≈-0.75, güneyde z≈1.05) yaklaşılır
    route(a, b) {
      const inM = q => q.x > 0.25, lane = q => q.z < 0.24 ? -0.75 : 1.05, pts = [], gate = V(0.1, 0, 0.88);
      if (inM(a)) { pts.push(V(a.x, 0, lane(a))); if (!inM(b) || lane(a) !== lane(b)) pts.push(V(0.42, 0, lane(a))); if (!inM(b)) pts.push(V(0.42, 0, 0.9), gate); }
      if (inM(b)) { if (!inM(a)) pts.push(gate, V(0.42, 0, 0.9)); if (!inM(a) || lane(a) !== lane(b)) pts.push(V(0.42, 0, lane(b))); pts.push(V(b.x, 0, lane(b))); }
      return pts;
    },
    spots: { stove: V(-1.9, 1.6, -0.72), table: V(1.3, 1.0, 0.24), counter: V(-1.08, 1.6, -0.75), sink: V(-0.64, 1.6, -0.75) },
    work: { cook: V(-1.9, 0, -0.7), bread: V(-1.08, 0, -0.75), pantry: V(-1.08, 0, -0.75), tea: V(-1.08, 0, -0.75), peel: V(-1.08, 0, -0.75), knives: V(-1.08, 0, -0.75), dishes: V(-0.64, 0, -0.74) }, workFace: { cook: Math.PI, bread: Math.PI, pantry: Math.PI, tea: Math.PI, peel: Math.PI, knives: Math.PI, dishes: Math.PI }, workEye: { bread: V(-0.35, 0, 0.35), pantry: V(-0.35, 0, 0.35), tea: V(-0.35, 0, 0.35), peel: V(-0.35, 0, 0.35), knives: V(-0.35, 0, 0.35), cook: V(-1.0, 0, 0.45), dishes: V(-1.35, 0, 0.5) },
    idle: { yasar: V(-1.4, 0, -0.25) },
    seats: SEATS, seatFace: { tarik: -Math.PI / 2 },
    face: { yasar: Math.PI },
    update(t, s, k) {
      R.lights(k, t);
      const food = s ? s.res.f : 50, shown = Math.round(cans.length * Math.min(1, food / 80));
      cans.forEach((c, i) => { c.visible = i < shown; });
      const w = s ? s.res.w / 100 : 0.5; lvl.scale.y = Math.max(0.02, w); lvl.position.y = 0.02 + w * 0.5;
      tv.material.emissiveIntensity = k * (0.3 + 0.15 * Math.sin(t * 7));
      for (const p of steam) { p.userData.k = (p.userData.k + 0.006) % 1; const q = p.userData.k; p.position.set(potAt.x + Math.sin(q * 6 + t) * 0.04, potAt.y + 0.07 + q * 0.6, potAt.z); p.material.opacity = k * 0.35 * (1 - q); p.scale.setScalar(0.6 + q * 1.5); }
    }
  };
}

// ---------- Makine dairesi ----------
// Fotoğraftaki gibi: her yer beyaz boyalı, tavana yakın boru demetleri, ortada silindir kapakları sıralı ana makine,
// etrafında beyaz korkuluklu ızgara yürüme yolu, mavi pompa motorları, gri basınç tankı, floresan lambalar.
function engine() {
  const W = 5.4, D = 3.2, H = 2.2, R = shell(W, D, H, { floor: 0x4a2a20, wall: 0xd8d8d0, old: true, seed: 81, planX: 1.88 });
  const { scene, g } = R;
  // tavan: makine dairesinde asma tavan olmaz; boyalı sac ve enine kirişler
  { const cp = PT(0xd9dbd2, 5, 3, { roughness: 0.7 }), bm = PT(0xbfc3ba, 1, 1, { roughness: 0.6 }), rs = PT(0x8a5a3a, 1, 1, { roughness: 0.9 }); R.gC.clear(); R.gC.add(box(W, 0.08, D, cp, 0, H, 0));
    for (const x of [-2.45, -1.0, 0.05, 1.25, 2.5]) R.gC.add(box(0.03, 0.1, D, bm, x, H - 0.09, 0), box(0.12, 0.016, D, bm, x, H - 0.145, 0));
    for (const z of [-0.55, 0.75]) R.gC.add(box(W, 0.06, 0.03, bm, 0, H - 0.07, z)); for (const [x, z] of [[-1.7, 0.3], [0.7, 0.9], [1.9, -0.9]]) R.gC.add(box(0.5, 0.006, 0.22, rs, x, H - 0.043, z)); }
  const white = PT(0xeef0ee, 2, 1, { roughness: 0.4 }), grey = PT(0x8e9498, 1, 1, { roughness: 0.45, metalness: 0.4 }),
    greyD = PT(0x6c7276, 1, 1, { metalness: 0.45 }), blue = PT(0x1f4f9a, 1, 1, { roughness: 0.35, metalness: 0.4 }),
    insul = texMat('cloth', 0xc9cdd0, 4, 1, { roughness: 0.9 }), red = PT(0xb02a22), steelPlate = MT(0x9aa2a6, 2, 1, { roughness: 0.5 });
  // ana makine (onaylanan öneri): 6 silindirli sıralı dizel, külbütör kapakları, izoleli egzoz manifoldu, turbo; arkada kumanda konsolu
  { const P = engineProposal().group, S = 1 / 1.46;
    const me = P.getObjectByName('mainEngine'); me.parent.remove(me); me.scale.setScalar(S * 0.92); me.position.set(-1.0, 0, -0.5); g.add(me);
    const cc = P.getObjectByName('console'); cc.parent.remove(cc); cc.scale.setScalar(S); cc.position.set(0.0, 0, D / 2 - 0.3); cc.rotation.y = Math.PI; g.add(cc);
    for (const o of [me, cc]) o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); }
  // yürüme yolu (ızgara saç) + beyaz korkuluk
  g.add(box(W - 0.4, 0.04, 0.55, steelPlate, 0, 0.02, 0.55));
  const yelR = PT(0xe2b23a, 1, 1, { roughness: 0.5 });
  railing(g, [[-2.5, 0.25], [0.3, 0.25]], 0.04, 0.55, yelR);
  railing(g, [[0.3, 0.25], [0.3, -0.95]], 0.04, 0.55, yelR);
  // jeneratör (çalışınca titrer, volan döner): mavi motor + gri alternatör
  const gen = new THREE.Group(); gen.position.set(1.1, 0, -0.6); g.add(gen);
  gen.add(box(1.3, 0.14, 0.62, greyD, 0, 0.07, 0));
  const mot = cyl(0.24, 0.7, blue, -0.25, 0.4, 0, 20); mot.rotation.z = Math.PI / 2; gen.add(mot);
  for (let i = 0; i < 6; i++) { const fin = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.015, 6, 20), blue); fin.rotation.y = Math.PI / 2; fin.position.set(-0.52 + i * 0.1, 0.4, 0); gen.add(fin); }
  gen.add(box(0.42, 0.44, 0.5, grey, 0.35, 0.36, 0));
  const fly = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 22), MT(0xaab2b8, 1, 1, { metalness: 0.85 })); fly.rotation.z = Math.PI / 2; fly.position.set(0.62, 0.38, 0); gen.add(fly);
  fly.add(box(0.08, 0.46, 0.06, PT(0xc8643b), 0, 0, 0));
  const genLed = box(0.07, 0.07, 0.02, new THREE.MeshBasicMaterial({ color: 0x441111 }), 0.35, 0.5, 0.26); gen.add(genLed);
  // pompa motorları (mavi) ve vanalar
  for (const [x, z] of [[2.15, 0.75]]) {
    const pm = new THREE.Group(); pm.position.set(x, 0, z); g.add(pm);
    pm.add(box(0.5, 0.1, 0.32, greyD, 0, 0.05, 0)); const pmot = cyl(0.12, 0.36, blue, 0, 0.42, 0, 16); pm.add(pmot); pm.add(box(0.22, 0.16, 0.22, grey, 0, 0.18, 0));
    const vw = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16), red); vw.position.set(0.18, 0.5, 0.12); pm.add(vw);
  }
  // tatlı su yapıcı: buharlaştırıcı gövde, kaide, gözetleme camı, gösterge, çıkış borusu ve levhası (vana, iş sırasında Rıza'nın elinde: work.js)
  { const e = new THREE.Group(); e.position.set(1.5, 0, 1.33); g.add(e); e.name = 'evaporator'; const bd = PT(0xcfd6d3, 1, 2, { roughness: 0.4, metalness: 0.35 });
    e.add(box(0.4, 0.1, 0.38, greyD, 0, 0.05, 0), cyl(0.17, 0.86, bd, 0, 0.53, 0, 28)); const dm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), bd); dm.scale.y = 0.6; dm.position.y = 0.96; e.add(dm);
    for (const y of [0.16, 0.9]) e.add(cyl(0.185, 0.022, greyD, 0, y, 0, 28)); e.add(cyl(0.03, 0.09, greyD, 0, 0.74, -0.19, 16).rotateX(Math.PI / 2), box(0.022, 0.26, 0.014, M(0x4fb3ff, { emissive: 0x12344a }), 0.09, 0.5, -0.15));
    const lc = document.createElement('canvas'); lc.width = 512; lc.height = 128; const lx = lc.getContext('2d'); lx.fillStyle = '#1f5f8f'; lx.fillRect(0, 0, 512, 128); lx.strokeStyle = '#fff'; lx.lineWidth = 6; lx.strokeRect(8, 8, 496, 112); lx.fillStyle = '#fff'; lx.textAlign = 'center'; lx.font = '700 50px Arial'; lx.fillText('TATLI SU YAPICI', 256, 60); lx.font = '600 34px Arial'; lx.fillText('FRESH WATER GENERATOR', 256, 102);
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshStandardMaterial({ map: lt })); lb.position.set(1.5, 1.2, D / 2 - 0.122); lb.rotation.y = Math.PI; g.add(lb, box(0.42, 0.12, 0.02, greyD, 1.5, 1.2, D / 2 - 0.108));   // kaburganın üstüne vidalı: yüzü kaburgayla aynı düzlemde olursa titrer
    pipeRun(g, [V(1.5, 1.05, 1.33), V(1.5, 1.12, 1.33), V(1.5, 1.12, 1.5), V(1.24, 1.12, 1.5), V(1.24, 2.05, 1.5)], 0.028, PT(0x2f6fb3)); }
  // basınç tankı (gri-yeşil, kubbeli) = günlük yakıt tankı, seviye göstergesiyle
  const vess = new THREE.Group(); vess.position.set(2.32, 0, -1.05); g.add(vess);
  const vm = PT(0x7d8a82, 1, 2, { roughness: 0.4, metalness: 0.4 });
  vess.add(cyl(0.32, 1.5, vm, 0, 0.95, 0, 24)); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), vm); dome.position.y = 1.7; vess.add(dome);
  for (const y of [0.5, 1.4]) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.025, 6, 24), white); band.rotation.x = Math.PI / 2; band.position.y = y; vess.add(band); }
  vess.add(box(0.5, 0.2, 0.5, greyD, 0, 0.1, 0));
  const fuel = box(0.05, 1, 0.02, new THREE.MeshBasicMaterial({ color: 0xe0a943 }), 2.32, 0, -0.69); g.add(fuel);
  g.add(box(0.09, 1.25, 0.03, M(0x1d2328), 2.32, 0.72, -0.71));
  // boru demetleri: arka duvar boyunca beyaz kalın borular (dirsekli), kırmızı yangın hattı, gri izoleli dikey borular
  pipeRun(g, [new THREE.Vector3(-W / 2 + 0.3, 1.9, -D / 2 + 0.2), new THREE.Vector3(1.0, 1.9, -D / 2 + 0.2), new THREE.Vector3(1.0, 1.1, -D / 2 + 0.2), new THREE.Vector3(1.0, 1.1, -0.6), new THREE.Vector3(1.0, 0.6, -0.6)], 0.07, white);
  pipeRun(g, [new THREE.Vector3(-W / 2 + 0.3, 1.72, -D / 2 + 0.16), new THREE.Vector3(W / 2 - 0.3, 1.72, -D / 2 + 0.16)], 0.045, white);
  pipeRun(g, [new THREE.Vector3(-W / 2 + 0.3, 2.02, -D / 2 + 0.3), new THREE.Vector3(W / 2 - 0.3, 2.02, -D / 2 + 0.3)], 0.05, red);
  pipeRun(g, [V(-W / 2 + 0.2, 2.1, -D / 2 + 0.16), V(-W / 2 + 0.2, 0.3, -D / 2 + 0.16), V(-1.7, 0.3, -D / 2 + 0.16), V(-1.7, 0.3, -0.75)], 0.08, insul);
  pipeRun(g, [V(-W / 2 + 0.25, 2.1, 1.2), V(-W / 2 + 0.25, 0.02, 1.2)], 0.06, white);
  pipeRun(g, [new THREE.Vector3(W / 2 - 0.25, 2.1, 0.75), new THREE.Vector3(W / 2 - 0.25, 0.42, 0.75), new THREE.Vector3(2.15, 0.42, 0.75)], 0.06, white);
  for (const x of [-1.6, -0.2, 1.4]) pipe(g, new THREE.Vector3(x, 1.72, -D / 2 + 0.16), new THREE.Vector3(x, 2.2, -D / 2 + 0.16), 0.03, greyD);
  for (const [x, y] of [[-0.6, 1.9], [0.4, 1.72]]) { const vw = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.014, 6, 16), red); vw.position.set(x, y, -D / 2 + 0.32); g.add(vw); const st = cyl(0.014, 0.16, greyD, x, y, -D / 2 + 0.25, 10); st.rotation.x = Math.PI / 2; g.add(st, box(0.17, 0.014, 0.012, red, x, y, -D / 2 + 0.32), box(0.014, 0.17, 0.012, red, x, y, -D / 2 + 0.32)); }   // mil ve kollar: volan havada durmasın
  // elektrik panoları (açık gri) ve uyarı levhaları
  for (let i = 0; i < 3; i++) { g.add(box(0.06, 0.55, 0.42, PT(0xd8dcda), -W / 2 + 0.09, 1.1, 0.85 - i * 0.46)); g.add(box(0.01, 0.06, 0.06, new THREE.MeshBasicMaterial({ color: i === 1 ? 0x2bd17e : 0xd93a2a }), -W / 2 + 0.125, 1.25, 0.75 - i * 0.46)); }
  const lamps = [fluor(g, -1.6, H - 0.1, -D / 2 + 0.45, 0.8), fluor(g, 0.6, H - 0.1, -D / 2 + 0.45, 0.8), fluor(g, 1.9, H - 0.1, 0.4, 0.8, Math.PI / 2)];
  // tezgâh ve el feneri
  const torch = new THREE.SpotLight(0xfff2cc, 0, 6, 0.5, 0.6, 1.5); torch.position.set(1.6, 1.5, 0.6); torch.target.position.set(1.4, 0.3, -0.6); scene.add(torch, torch.target);
  // --- Gerçekçilik ekleri: tezgâh + mengene, alet panosu, yağ varilleri, gösterge panosu, vana volanları ---
  {
    const bench = PT(0x5c6a72, 1, 1, { metalness: 0.4 }), steelB = M(0x7d868c, { metalness: 0.6, roughness: 0.45 }), redV = M(0xb02a22, { metalness: 0.3 });
    g.add(box(1.4, 0.06, 0.55, WD(0x7a5a3a), -1.6, 0.655, D / 2 - 0.33));
    for (const x of [-2.25, -0.95]) g.add(box(0.05, 0.63, 0.5, bench, x, 0.315, D / 2 - 0.33));
    g.add(box(1.3, 0.04, 0.45, bench, -1.6, 0.25, D / 2 - 0.33));
    g.add(box(0.18, 0.12, 0.14, bench, -1.1, 0.745, D / 2 - 0.4), box(0.05, 0.04, 0.2, steelB, -1.1, 0.785, D / 2 - 0.52));
    g.add(box(1.3, 0.7, 0.02, M(0xc9b48a), -1.6, 1.35, D / 2 - 0.04));
    const tl = M(0x2a2f33);
    for (let i = 0; i < 7; i++) { const t = box(0.04, 0.22 + (i % 3) * 0.06, 0.02, tl, -2.1 + i * 0.16, 1.35, D / 2 - 0.06); t.rotation.z = (i % 2 ? 0.15 : -0.1); g.add(t); }
    for (const [x, c] of [[1.93, 0x2f6fb3], [2.4, 0xb02a22]]) { const dr = cyl(0.21, 0.6, PT(c), x, 0.3, D / 2 - 0.3, 18); g.add(dr); for (const y of [0.12, 0.48]) g.add(cyl(0.215, 0.02, M(0x222), x, y, D / 2 - 0.3, 18)); }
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
    exit: { floor: 0, at: exitAt }, scene, cam: rig(V(0, 0.9, 0), 7.0, 0.62, 0.28, 5.4), eye0: V(1.35, 1.32, 1.0),
    walk: [V(0.6, 0, 0.55), V(-1.5, 0, 0.6), V(-0.4, 0, 0.6), V(1.4, 0, 0.3), V(2.1, 0, 0.1)], fitH: H, fitD: D,
    spots: { gen: V(1.0, 1.65, 0.0), tank: V(2.32, 2.0, -1.05), evap: V(1.5, 1.6, 0.9), bench: V(-1.6, 1.6, 0.9) },
    idle: { riza: V(0.6, 0, 0.55) },
    work: { gen: V(1.0, 0, 0.06), maint: V(-1.6, 0, 0.76), water: V(1.5, 0, 0.85), fuel: V(-1.6, 0, 0.76), bilge: V(2.2, 0, 0.12) },
    face: { riza: Math.PI },
    workFace: { gen: Math.PI, maint: 0, water: 0, fuel: 0, bilge: Math.PI }, workEye: { fuel: V(-0.35, 0, 0.55), bilge: V(1.3, 0, 0.2), maint: V(-0.35, 0, 0.55), gen: V(1.75, 0, 0.62), water: V(0.45, 0, 0.55) },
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
  const HDZ = -0.75, W = no === 1 ? 15.0 : 11.6, D = 4.2, H = 3.2, R = shell(W, D, H, { floor: 0x4e3624, wall: 0x5e2a1e, ceil: false, floorTex: 'metal', wallTex: 'paint', dirt: 1.0, doorZ: HDZ, planX: no === 1 ? 6.05 : 4.45 });
  const { scene, g } = R;
  const rustW = grime(PT(0x52261a, 1, 2, { roughness: 0.85 }), 'wall', W, D, 1.0), seam = PT(0x3e2418, 1, 1, { roughness: 0.9 });
  for (let x = -W / 2 + 0.7; x < W / 2 - 0.3; x += 0.75) g.add(box(0.06, H, 0.09, rustW, x, H / 2, -D / 2 + 0.09));
  for (let i = 0; i < 5; i++) { if (Math.abs(-D / 2 + 0.5 + i * 0.8 - HDZ) > DOOR_HALF) g.add(box(0.09, H, 0.06, rustW, -W / 2 + 0.09, H / 2, -D / 2 + 0.5 + i * 0.8)); g.add(box(0.09, H, 0.06, rustW, W / 2 - 0.09, H / 2, -D / 2 + 0.5 + i * 0.8)); }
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
  const bucket = cyl(0.13, 0.26, PT(0x2f6fb3), 2.4, 0.13, 0.3, 14); g.add(bucket); bucket.userData.noWear = true;
  const broom = new THREE.Group(); broom.position.set(2.1, 0, 0.55); broom.rotation.z = 0.35; broom.userData.noWear = true; g.add(broom);
  broom.add(cyl(0.015, 1.2, texMat('ash', 0xb08a5a), 0, 0.6, 0, 6), box(0.32, 0.06, 0.08, M(0x5a4a3a), 0, 0.03, 0));
  const sky = new THREE.DirectionalLight(0xdfe9f2, 1.6); sky.position.set(0.5, 8, 1); scene.add(sky);
  // (kapaklar kapalı: içeri ışık huzmesi girmez; eski yarı saydam huzmeler kenarlı perde gibi görünüyordu)
  // --- Gerçekçilik ekleri: kapak altı (tavan) kirişleri ve kuşaklar, panel aralıklarından sızan gün ışığı, uç perdede ikinci merdiven ---
  {
    const beam = PT(0x6e2f22, 1, 1, { roughness: 0.8 }), gC = R.gC;
    gC.add(box(W, 0.01, D, PT(0x5a2a1f, 6, 2, { roughness: 0.85 }), 0, H - 0.058, 0));
    for (let x = -W / 2 + 0.75; x < W / 2; x += 1.5) gC.add(box(0.14, 0.24, D, beam, x, H - 0.17, 0));
    for (const z of [-D / 4, D / 4]) gC.add(box(W, 0.22, 0.14, beam, 0, H - 0.16, z));
    const leak = new THREE.MeshBasicMaterial({ color: 0xfff6dd, transparent: true, opacity: 0.85 });
    for (const x of [-3.75, 0, 3.75]) gC.add(box(0.035, 0.008, D - 0.4, leak, x, H - 0.068, 0));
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
  // ambar dağınıklığı (onaylanan öneri): kalas yığınları, eski paletler, branda, halat kangalı, bağlama zinciri, sintine ızgaraları
  { const S = 1 / 1.46, P = holdProposal(W / S, D / S, H / S, true).group; P.scale.setScalar(S); if (no === 2) { P.rotation.y = Math.PI; } g.add(P);
    const gr = M(0x3a3e41, { metalness: 0.6, roughness: 0.6 });
    for (const x of [-W / 2 + 0.4, W / 2 - 0.4]) { g.add(box(0.5, 0.012, 0.5, M(0x1a1a1a), x, 0.006, D / 2 - 0.4)); for (let i = 0; i < 6; i++) g.add(box(0.48, 0.02, 0.025, gr, x, 0.016, D / 2 - 0.6 + i * 0.08)); } }
  if (no === 2) { bucket.visible = false; broom.visible = false; }
  const exitAt = V(-W / 2 + 0.2, 1.5, HDZ);   // koridora çıkış kapısı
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
    work: { clean: V(2.0, 0, 0.1), wedge: V(-2.0, 0, -1.3), pallet: V(0.2, 0, 0.35), search: V(-1.2, 0, 0.2) },
    face: { hamdi: Math.PI * 0.8 },
    workFace: { clean: -0.6, wedge: Math.PI, pallet: 0.5, search: 0.9 }, workEye: { wedge: V(-0.95, 0, -1.35), pallet: V(1.3, 0, 0.75), search: V(-0.1, 0, 0.75) },
    update(t, s, k) { R.lights(Math.max(k, 0.35), t); const b = !!s?.jobs.some(j => j.id === 'clean'); broom.visible = bucket.visible = !b; }   // iş sırasında süpürge ve kova Hamdi'de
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
    gw.add(box(w, 0.09, 0.022, base, 0, y0 + 0.045, -d / 2 + 0.05), box(w, 0.09, 0.022, base, 0, y0 + 0.045, d / 2 - 0.05), box(0.022, 0.09, d, base, -w / 2 + 0.05, y0 + 0.045, 0), box(0.022, 0.09, d, base, w / 2 - 0.05, y0 + 0.045, 0));
  };
  scene.userData.walls = []; scene.userData.box = { w, d, h, y0: 0 };
  return { scene, g, lights, room };
}

// ---------- Koridor: kıç köşkün içi, üç kat ----------
// Alt kat (ana güverte): makine dairesi, ambar, güverte çıkışı. Orta kat: yedi mürettebat kamarası, salon (sofra), güverte çıkışı.
// Üst kat: köprüüstü, kaptan kamarası, köprü kanadına (güverteye) çıkış. Sağ uçta yukarı, sol uçta aşağı merdiven.
// Eski ve neredeyse terk edilmiş: lekeli tavan, pas akıntılı duvarlar, aşınmış muşamba, sarkan kablolar, titreyen bir floresan.
export const CABIN_IDS = ['riza', 'hamdi', 'yasar', 'levan', 'deniz', 'nehir', 'tarik'];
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
  const NAMES = { riza: ['RIZA', 'Başmakinist'], hamdi: ['HAMDİ', 'Lostromo'], yasar: ['YAŞAR', 'Aşçı'], levan: ['LEVAN', 'Gemici'], deniz: ['DENİZ', '2. Zabit'], nehir: ['NEHİR', '1. Zabit'], tarik: ['TARIK', 'Gemici'] };
  [['riza', -2.7, -1], ['hamdi', -1.3, -1], ['yasar', 0.1, -1], ['levan', 1.5, -1], ['deniz', -2.7, 1], ['nehir', 1.72, 1], ['tarik', 2.72, 1]].forEach(([id, x, side]) => doorAt('cab_' + id, 'cabin_' + id, x, FY, side, NAMES[id][0], NAMES[id][1]));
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
    for (let i = 0; i < 3; i++) g.add(box(0.2, 0.04, 0.8, stM, -W / 2 + 0.25 + i * 0.2, y0 - 0.035 - i * 0.165, -0.2));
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
    levan: ['#c9c6b7', '#4f5547', '#41463a', 0x3a5a3a], deniz: ['#dcdcd4', '#56595c', '#46494c', 0x2a3a5a], nehir: ['#dfe0dc', '#50565c', '#42474c', 0x4a3f6b], tarik: ['#d4d0c0', '#55524a', '#454239', 0x7a2f26] }[id];
  const R = oldShell(W, D, H, { wall: look[0], floorA: look[1], floorB: look[2], seed: 40 + CABIN_IDS.indexOf(id) * 7 });
  const { scene, g } = R; R.room(0);
  const oak = WD(0x8a5a32), oakD = WD(0x5e3a20), lamps = [fluor(g, 0.4, H - 0.05, 0.1, 0.6)];
  const messy = { hamdi: 1, yasar: 0.8, levan: 1, riza: 0.15, deniz: 0.35, nehir: 0.1, tarik: 0.9 }[id], r = rnd(91 + CABIN_IDS.indexOf(id) * 13);
  // Onaylanan öneri: sol duvar boyunca yalpa tahtalı ranza (çekmeceli, okuma lambalı, perdeli), çelik dolap, enine masa ve sandalye,
  // aynalı lavabo, askıda tulum ve çizmeler, pirinç lomboz. Battaniye ve perde rengi kişiye göre.
  { const i = CABIN_IDS.indexOf(id); scene.userData.view = { p: V(W / 2, 1.03, -0.24), ry: Math.PI / 2, at: V((i - 2) * 1.0, 3.6, 9.2) }; }   // kamara lombozu pruvaya bakar
  const S = 1 / 1.46, Wm = W / S, hex = c => '#' + new THREE.Color(c).getHexString();
  const P = cabinProposal(Wm, D / S, H / S, { blanket: hex(look[3]), stripe: hex(new THREE.Color(look[3]).multiplyScalar(0.6)), curtainC: hex(new THREE.Color(look[3]).multiplyScalar(0.8)) }).group;
  P.scale.setScalar(S); g.add(P); P.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  { const pg = P.getObjectByName('portGlass'); pg.parent.add(windowGlass(pg.geometry)); pg.parent.remove(pg); }
  const bx = (-Wm / 2 + 0.48) * S, bz = -0.1 * S;   // ranza ortası (sol duvar boyunca, baş -z)
  for (let i = 0; i < Math.round(messy * 3); i++) { const wr = box(0.12, 0.04, 0.25 + r() * 0.2, texMat('cloth', look[3], 1, 1, { roughness: 1 }), bx + (r() - 0.5) * 0.4, 0.45, bz + (r() - 0.2) * 0.7); wr.rotation.y = r() * 3; g.add(wr); }
  // ortak küçük eşyalar
  const bottle = (x, y, z, col, h = 0.28, lying = false) => { if ((col >> 16) > 0xc0) col = 0x9fb8ae;   // beyaz cam, oyun ışığında plastik gibi duruyordu: soluk yeşilimsi cam
    const b = cyl(0.04, h, new THREE.MeshStandardMaterial({ color: col, roughness: 0.15, transparent: true, opacity: 0.8 }), x, y + (lying ? 0.04 : h / 2), z, 12); if (lying) { b.rotation.z = Math.PI / 2; b.rotation.y = r() * 3; } g.add(b); g.add(cyl(0.016, 0.06, M(0x222222), x + (lying ? 0 : 0), lying ? y + 0.04 : y + h + 0.03, z, 8)); };
  const ashtray = (x, y, z) => { g.add(cyl(0.07, 0.02, M(0x8a8f94, { metalness: 0.6 }), x, y + 0.01, z, 14)); for (let i = 0; i < 7; i++) { const b = cyl(0.006, 0.04, M(0xe8e2d0), x + (r() - 0.5) * 0.08, y + 0.03, z + (r() - 0.5) * 0.08, 6); b.rotation.z = Math.PI / 2; b.rotation.y = r() * 3; g.add(b); } };
  const book = (x, y, z, col, ry = 0, flat = false) => { const b = box(flat ? 0.2 : 0.04, flat ? 0.035 : 0.24, flat ? 0.15 : 0.17, M(col, { roughness: 0.85 }), x, y + (flat ? 0.018 : 0.12), z); b.rotation.y = ry; g.add(b); };
  const cloth = (x, z, col, s2 = 1) => { const c = box(0.42 * s2, 0.06, 0.3 * s2, texMat('cloth', col, 1, 1, { roughness: 1 }), x, 0.03, z); c.rotation.y = r() * 3; c.rotation.z = (r() - 0.5) * 0.15; g.add(c); };
  const poster = (x, y, kind) => { const c = document.createElement('canvas'); c.width = 128; c.height = 180; const p = c.getContext('2d');
    if (kind === 'sea') { const gr = p.createLinearGradient(0, 0, 0, 180); gr.addColorStop(0, '#8ab6d6'); gr.addColorStop(0.55, '#2d6b93'); gr.addColorStop(1, '#173a55'); p.fillStyle = gr; p.fillRect(0, 0, 128, 180); p.fillStyle = '#f4f1ea'; p.beginPath(); p.moveTo(30, 110); p.lineTo(100, 110); p.lineTo(90, 124); p.lineTo(38, 124); p.fill(); p.fillRect(62, 60, 3, 50); p.beginPath(); p.moveTo(66, 62); p.lineTo(92, 104); p.lineTo(66, 104); p.fill(); }
    else if (kind === 'team') { p.fillStyle = '#7a1f1f'; p.fillRect(0, 0, 128, 180); p.fillStyle = '#f2e6c8'; p.font = '700 26px sans-serif'; p.textAlign = 'center'; p.fillText('1967', 64, 40); for (let i = 0; i < 9; i++) { p.beginPath(); p.arc(20 + (i % 5) * 22, 90 + Math.floor(i / 5) * 40, 9, 0, 7); p.fill(); } }
    else { p.fillStyle = '#e8e0cc'; p.fillRect(0, 0, 128, 180); p.strokeStyle = '#5a7a9a'; for (let i = 0; i < 12; i++) { p.beginPath(); p.moveTo(0, 20 + i * 14); p.bezierCurveTo(40, 10 + i * 14, 80, 30 + i * 14, 128, 15 + i * 14); p.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.5), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.position.set(x, y, -D / 2 + 0.05); m.rotation.z = (r() - 0.5) * 0.08; g.add(m); };
  const photo = (x, y, z) => { g.add(box(0.14, 0.18, 0.02, M(0x3a2a1a), x, y, z)); g.add(box(0.11, 0.14, 0.005, M(0xc9b89a), x, y, z + 0.012)); };
  const DX = (Wm / 2 - 0.75) * S, DY = 0.76 * S, DZ = 0.45 * S;           // masa üstü merkezi (öneri masası)
  if (id === 'riza') {
    for (let i = 0; i < 5; i++) book(DX - 0.33 + i * 0.045, DY, DZ - 0.14, [0x2f4a6b, 0x6b2f2f, 0x3a5a3a, 0x555555, 0x7a6a3a][i]);
    g.add(box(0.4, 0.18, 0.2, M(0xb02a22, { metalness: 0.4 }), -0.45, 0.09, 0.95), box(0.3, 0.03, 0.04, M(0x333333), -0.45, 0.2, 0.95));   // alet çantası
    photo(DX + 0.1, DY + 0.09, DZ - 0.15); g.add(cyl(0.03, 0.08, new THREE.MeshStandardMaterial({ color: 0xa8341a, transparent: true, opacity: 0.85 }), DX + 0.25, DY + 0.04, DZ + 0.1, 10));
    g.add(box(0.26, 0.15, 0.1, M(0x2a2a2a), DX + 0.05, DY + 0.075, DZ + 0.15));                                                           // radyo
    const cov = box(0.4, 0.75, 0.05, texMat('cloth', 0x2f4a7a, 1, 2), 0.05, 0.95, D / 2 - 0.08); g.add(cov);  // asılı tulum
    poster(0.9, 1.1, 'chart');
  } else if (id === 'hamdi') {
    ashtray(DX, DY, DZ); ashtray(bx + 0.12, 0.41, bz - 0.3);
    bottle(DX + 0.25, DY, DZ - 0.1, 0xdfe8e2, 0.32); g.add(cyl(0.03, 0.12, new THREE.MeshStandardMaterial({ color: 0xeef3f0, transparent: true, opacity: 0.5 }), DX + 0.1, DY + 0.06, DZ + 0.15, 10));
    bottle(0.6, 0, 0.9, 0xdfe8e2, 0.32, true); bottle(-0.2, 0, 0.75, 0x3a5a2a, 0.26, true);
    for (let i = 0; i < 12; i++) { const c = box(0.06, 0.003, 0.09, M(i % 3 ? 0xf6f2e8 : 0xc0281e), DX - 0.15 + r() * 0.3, DY + 0.005 + i * 0.001, DZ + (r() - 0.5) * 0.3); c.rotation.y = r() * 3; g.add(c); }
    for (let i = 0; i < 3; i++) g.add(box(0.06, 0.025, 0.09, M([0xd9c26a, 0xc0281e, 0xffffff][i]), DX - 0.3 + i * 0.08, DY + 0.015, DZ - 0.2));
    cloth(0.3, 0.6, 0x4a4a3a); cloth(-0.5, 0.4, 0x2a3a5a, 0.8); g.add(box(0.28, 0.06, 0.12, M(0x2a2018), 1.0, 0.03, 1.0), box(0.28, 0.06, 0.12, M(0x2a2018), 0.85, 0.03, 0.85));
    const np = box(0.3, 0.01, 0.4, M(0xd9d4c4, { roughness: 1 }), bx + 0.05, 0.43, bz + 0.25); np.rotation.y = 0.5; g.add(np);
    poster(0.9, 1.1, 'team');
  } else if (id === 'yasar') {
    for (let i = 0; i < 6; i++) g.add(cyl(0.04, 0.11, new THREE.MeshStandardMaterial({ color: [0xa8341a, 0xd9a520, 0x6a8a3a, 0x8a5a2a, 0xc04020, 0xe0c060][i], roughness: 0.5 }), DX - 0.3 + i * 0.1, DY + 0.06, DZ - 0.17, 10));
    book(DX, DY, DZ + 0.05, 0x9a6a2a, 0.3, true); ashtray(DX + 0.25, DY, DZ + 0.12);
    const ap = box(0.4, 0.6, 0.03, M(0xf4f1ea, { roughness: 1 }), 0.05, 0.95, D / 2 - 0.08); g.add(ap);
    g.add(cyl(0.09, 0.12, M(0xf4f1ea), DX - 0.3, DY + 0.06, DZ - 0.1, 14));                                                                      // aşçı şapkası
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
    const gt = new THREE.Group(); gt.position.set(-0.45, 0, D / 2 - 0.25); gt.rotation.set(0, Math.PI - 0.4, -0.18); g.add(gt);
    { const body = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), M(0x8a5a2a)); body.position.y = 0.25; body.scale.set(1, 1.2, 0.45); gt.add(body); }   // gitar
    gt.add(box(0.05, 0.55, 0.03, M(0x3a2414), 0, 0.68, 0));
    for (let i = 0; i < 3; i++) { const rl = cyl(0.035, 0.6, M(0xe9e2cf), DX - i * 0.1, DY + 0.04, DZ + 0.1 + i * 0.07, 10); rl.rotation.z = Math.PI / 2; g.add(rl); }
    photo(0.46, 1.1, -D / 2 + 0.06); poster(0.8, 1.1, 'chart');
  } else if (id === 'nehir') {   // düzenli; kızı Ada'nın fotoğrafı ve resimleri, jurnal, dürbün
    for (let i = 0; i < 7; i++) book(DX - 0.33 + i * 0.045, DY, DZ - 0.17, [0x3a3358, 0x2a4a6a, 0x6b2f4a, 0x444b52][i % 4]);
    photo(DX + 0.12, DY + 0.09, DZ - 0.15); book(DX + 0.02, DY, DZ + 0.1, 0x1f2a44, 0.15, true); g.add(cyl(0.004, 0.13, M(0xd9b23a), DX + 0.14, DY + 0.045, DZ + 0.1, 6).rotateZ(Math.PI / 2 - 0.05));
    for (const s of [-1, 1]) { const t = cyl(0.022, 0.09, M(0x1b1d20), DX + 0.27 + s * 0.026, DY + 0.045, DZ + 0.02, 12); g.add(t); } g.add(cyl(0.03, 0.085, M(0xf2efe6), DX - 0.24, DY + 0.043, DZ + 0.12, 14));
    const art = (x, y, k) => { const c = document.createElement('canvas'); c.width = 160; c.height = 120; const q = c.getContext('2d'); q.fillStyle = '#fbfaf3'; q.fillRect(0, 0, 160, 120); q.lineWidth = 4; q.lineCap = 'round'; q.strokeStyle = '#2f7fc4'; for (let i = 0; i < 4; i++) { q.beginPath(); for (let a = 6; a < 156; a += 5) q.lineTo(a, 84 + i * 9 + Math.sin(a * 0.2 + i + k) * 3); q.stroke(); }
      q.strokeStyle = '#d2452f'; q.beginPath(); q.moveTo(54, 74); q.lineTo(64, 84); q.lineTo(104, 84); q.lineTo(114, 74); q.closePath(); q.stroke(); q.strokeRect(74, 58, 18, 15); q.strokeStyle = '#f0a51f'; q.beginPath(); q.arc(24, 22, 11, 0, 7); q.stroke(); q.fillStyle = '#5a3f90'; q.font = '700 17px sans-serif'; q.fillText(k ? 'ANNE' : 'ADA', 104, 26);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); m.position.set(x, y, -D / 2 + 0.05); m.rotation.z = k ? 0.05 : -0.04; g.add(m); };
    art(0.5, 1.12, 0); art(0.82, 1.2, 1); const jk = box(0.38, 0.62, 0.05, texMat('cloth', 0x1f2a44, 1, 2), 0.05, 0.98, D / 2 - 0.08); g.add(jk);
  } else if (id === 'tarik') {   // dağınık; yarım toplanmış çanta, nişanlısının fotoğrafı, duvarda gün çizgileri
    const bag = box(0.5, 0.24, 0.26, texMat('cloth', 0x2f4a6b, 1, 1, { roughness: 1 }), 0.2, 0.12, 0.8); bag.rotation.y = 0.3; g.add(bag); const strap = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 18, Math.PI), M(0x1f2f44)); strap.position.set(0.2, 0.24, 0.8); strap.rotation.y = 0.3; g.add(strap);
    photo(DX + 0.1, DY + 0.09, DZ - 0.13); photo(0.5, 1.12, -D / 2 + 0.06); cloth(-0.4, 0.5, 0xc43c2c, 0.9); cloth(0.75, 0.35, 0x34506a); cloth(-0.75, 0.9, 0xe4dfd2, 0.7);
    for (let i = 0; i < 6; i++) { const c = box(0.06, 0.003, 0.09, M(i % 2 ? 0xf6f2e8 : 0x2f5a8a), DX - 0.2 + r() * 0.25, DY + 0.005 + i * 0.001, DZ + (r() - 0.5) * 0.2); c.rotation.y = r() * 3; g.add(c); } g.add(cyl(0.03, 0.08, M(0xc43c2c), DX + 0.28, DY + 0.04, DZ + 0.08, 12));
    { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const q = c.getContext('2d'); q.strokeStyle = 'rgba(40,34,26,.75)'; q.lineWidth = 2.5; for (let k = 0; k < 18; k++) { const x = 12 + (k % 6) * 40, y = 12 + Math.floor(k / 6) * 38; for (let j = 0; j < 4; j++) { q.beginPath(); q.moveTo(x + j * 6, y + r() * 3); q.lineTo(x + j * 6 + r() * 2 - 1, y + 24 + r() * 3); q.stroke(); } q.beginPath(); q.moveTo(x - 4, y + 20); q.lineTo(x + 24, y + 5); q.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, depthWrite: false })); m.position.set(0.95, 1.18, -D / 2 + 0.047); g.add(m); }
  }
  // kapı (ön duvar) ve koridora çıkış
  { const dg = new THREE.Group(); dg.position.set(-0.85, 0, D / 2 - 0.045); dg.rotation.y = Math.PI; g.add(dg);
    dg.add(box(0.84, 1.44, 0.05, PT(0x5c6468, 1, 1, { metalness: 0.4 }), 0, 0.72, 0), box(0.72, 1.36, 0.05, oakD, 0, 0.68, 0.02), box(0.12, 0.035, 0.05, M(0xb89a58, { metalness: 0.85 }), 0.24, 0.7, 0.06)); }
  return {
    exit: { floor: 1, at: V(-0.85, 1.2, D / 2 - 0.15) },
    scene, cam: Object.assign(rig(V(0, 0.75, 0), 5.0, 0.4, 0.28, W), { yaw: 0.95 }), eye0: V(0.9, 1.05, 0.95),   // masanın yanından ranzaya çapraz bakış
    walk: [V(-0.6, 0, 0.6), V(0.4, 0, 0.6)], fitH: H, fitD: D,
    spots: {}, idle: { [id]: V(0.2, 0, 0.6) }, face: { [id]: Math.PI },
    bed: V(bx, 0.42, bz), bedFace: 0,
    update(t, s, k) { R.lights(k, t); for (const m of lamps) m.emissiveIntensity = k * 1.3; }
  };
}
export function buildInteriors(cargo) {
  const out = { corridor: corridor(), bridge: bridge(), captain: captain(), mess: mess(), engine: engine(), hold: hold(cargo, 1), hold2: hold(cargo, 2) };
  for (const id of CABIN_IDS) out['cabin_' + id] = crewCabin(id);
  for (const v of Object.values(out)) enableShadows(v.scene);
  return out;
}
