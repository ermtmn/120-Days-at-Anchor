// Salon + kuzine ekipman önerisi (metre cinsinden tasarlanır, oyunda 1/1.46 ölçekle kullanılır).
// 1970'ler koster kuzinesi: deniz rayları (fiddle) olan elektrikli ocak, paslanmaz davlumbaz, evyeli çelik tezgâh,
// eski tip buzdolabı, raylı tabak rafı, çaydanlık ve ince belli bardaklar; salonda yere sabit masa, döner sandalyeler,
// muşamba örtü, servis penceresi, tüplü televizyon, ilan panosu, saat.
import * as THREE from 'three';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
const STEEL = () => M(0xc4c9cc, { metalness: 0.85, roughness: 0.32 });
function canvasMat(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return M(0xffffff, { map: t, ...o }); }
const B = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const C = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 18) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
function rbox(w, h, d, r, m) { // yuvarlatılmış kutu (buzdolabı, televizyon)
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r * 0.4, bevelEnabled: true, bevelSize: r * 0.4, bevelThickness: r * 0.4, bevelSegments: 4, curveSegments: 8 }); g.translate(0, 0, -(d - 2 * r * 0.4) / 2);
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
function rail(g, pts, r, m) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], len = a.distanceTo(b); const c = C(r, r, len, m, 0, 0, 0, 8); c.position.copy(a).lerp(b, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(c); } }
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- Kuzine parçaları ----
export function range() {      // elektrikli gemi ocağı: 4 döküm plaka, deniz rayı ve tencere kelepçeleri, fırın
  const g = new THREE.Group(), st = STEEL(), blk = M(0x1d1f21, { roughness: 0.5 }), W = 0.9, D = 0.7, H = 0.88;
  g.add(B(W, H - 0.13, D, st, 0, 0.08 + (H - 0.13) / 2, 0), B(W + 0.02, 0.04, D + 0.02, M(0x9fa5a8, { metalness: 0.9, roughness: 0.25 }), 0, H - 0.03, 0));
  g.add(B(W - 0.04, 0.08, D - 0.08, blk, 0, 0.04, -0.02));                             // ayak boşluğu (gövdeden içeride: aynı düzlemde titremesin)
  for (const [x, z] of [[-0.22, -0.16], [0.22, -0.16], [-0.22, 0.16], [0.22, 0.16]]) { g.add(C(0.11, 0.11, 0.02, blk, x, H, z, 24)); g.add(C(0.085, 0.085, 0.022, M(0x2c2c2c, { roughness: 0.35 }), x, H + 0.002, z, 24)); }
  rail(g, [V(-W / 2, H + 0.12, -D / 2), V(W / 2, H + 0.12, -D / 2), V(W / 2, H + 0.12, D / 2), V(-W / 2, H + 0.12, D / 2), V(-W / 2, H + 0.12, -D / 2)], 0.012, st);   // deniz rayı
  for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2], [0, D / 2], [0, -D / 2]]) g.add(C(0.01, 0.01, 0.12, st, x, H + 0.06, z, 6));
  for (const x of [0.02, 0.42]) { const cl = B(0.02, 0.02, D - 0.1, st, x, H + 0.12, 0); g.add(cl); }   // ayarlı kelepçe çubukları
  g.add(B(0.62, 0.42, 0.02, M(0x8e9498, { metalness: 0.8, roughness: 0.35 }), 0, 0.38, D / 2 + 0.005));   // fırın kapağı
  g.add(B(0.36, 0.16, 0.01, M(0x101315, { roughness: 0.1, metalness: 0.3 }), 0, 0.42, D / 2 + 0.016));
  { const h = C(0.012, 0.012, 0.5, st, 0, 0.62, D / 2 + 0.05, 8); h.rotation.z = Math.PI / 2; g.add(h); }
  for (let i = 0; i < 5; i++) { const k = C(0.025, 0.025, 0.03, blk, -0.3 + i * 0.15, 0.76, D / 2 + 0.015, 14); k.rotation.x = Math.PI / 2; g.add(k); }
  g.add(B(0.05, 0.02, 0.01, M(0xd8542a, { emissive: 0x7a1c08 }), 0.36, 0.76, D / 2 + 0.006));     // ısı lambası
  return g;
}
export function cayPot() {      // Türk çaydanlığı: alt su, üst demlik; yanında tepside ince belli bardaklar
  const g = new THREE.Group(), al = M(0xd9dcde, { metalness: 0.9, roughness: 0.22 }), blk = M(0x151515);
  const low = new THREE.Mesh(new THREE.LatheGeometry([V(0, 0, 0), V(0.11, 0, 0), V(0.125, 0.06, 0), V(0.12, 0.13, 0), V(0.09, 0.16, 0), V(0.07, 0.17, 0)].map(v => new THREE.Vector2(v.x, v.y)), 24), al); g.add(low);
  const up = new THREE.Mesh(new THREE.LatheGeometry([V(0.05, 0, 0), V(0.075, 0.02, 0), V(0.085, 0.08, 0), V(0.07, 0.12, 0), V(0.035, 0.135, 0), V(0, 0.14, 0)].map(v => new THREE.Vector2(v.x, v.y)), 24), al); up.position.y = 0.17; g.add(up);
  g.add(C(0.012, 0.012, 0.02, blk, 0, 0.33, 0, 8));
  for (const [y, s] of [[0.08, 1], [0.24, 0.7]]) { const sp = C(0.012 * s, 0.02 * s, 0.1 * s, al, 0.12 * s + 0.02, y, 0, 8); sp.rotation.z = -0.9; g.add(sp); const hd = new THREE.Mesh(new THREE.TorusGeometry(0.06 * s, 0.008, 6, 16, Math.PI), blk); hd.position.set(-0.06, y + 0.08 * s, 0); hd.rotation.z = 0.3; g.add(hd); }
  return g;
}
export function teaTray() {
  const g = new THREE.Group(), glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.9, roughness: 0.05, thickness: 0.02, transparent: true, opacity: 0.5 }), tea = M(0x8a2a0c, { roughness: 0.2 });
  g.add(C(0.2, 0.2, 0.012, M(0xb9933a, { metalness: 0.8, roughness: 0.35 }), 0, 0.006, 0, 32));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, x = Math.cos(a) * 0.12, z = Math.sin(a) * 0.12;
    const prof = [[0.016, 0], [0.022, 0.02], [0.016, 0.045], [0.024, 0.085], [0.026, 0.09]].map(([r, y]) => new THREE.Vector2(r, y));
    const gl = new THREE.Mesh(new THREE.LatheGeometry(prof, 16), glass); gl.position.set(x, 0.012, z); g.add(gl);
    const t = new THREE.Mesh(new THREE.LatheGeometry(prof.slice(0, 4).map(v => new THREE.Vector2(v.x * 0.9, v.y)), 16), tea); t.position.set(x, 0.013, z); g.add(t);
    const sau = C(0.035, 0.03, 0.006, M(0xf2f0ea), x, 0.012, z, 16); g.add(sau); }
  return g;
}
export function hood() {        // paslanmaz davlumbaz, yağ filtresi ızgarası, tavana boru
  const g = new THREE.Group(), st = STEEL();
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.6, 0.35, 4, 1, true), st); sh.rotation.y = Math.PI / 4; sh.scale.set(1.25, 1, 0.95); sh.position.y = 0.175; g.add(sh);
  g.add(B(1.05, 0.04, 0.8, st, 0, 0.0, 0)); for (let i = 0; i < 9; i++) g.add(B(0.012, 0.01, 0.72, M(0x5b6064), -0.4 + i * 0.1, -0.025, 0));
  g.add(B(0.28, 0.6, 0.26, st, 0, 0.65, -0.05));
  return g;
}
export function sinkCounter(L = 1.6) {   // çelik tezgâh: derin evye, süzgeç oluklu yan, alt dolaplar, fayans
  const g = new THREE.Group(), st = STEEL(), H = 0.9, D = 0.65;
  const doors = M(0x8f9599, { metalness: 0.75, roughness: 0.38 });
  g.add(B(L, H - 0.04, D, doors, 0, (H - 0.04) / 2, 0));
  for (let i = 0; i < Math.round(L / 0.5); i++) { const x = -L / 2 + 0.25 + i * 0.5; g.add(B(0.46, 0.7, 0.01, M(0xa7adb1, { metalness: 0.8, roughness: 0.35 }), x, 0.42, D / 2 + 0.006)); g.add(B(0.12, 0.016, 0.03, M(0x2a2d30), x, 0.72, D / 2 + 0.02)); }
  // tezgâh üstü (evye boşluklu): üç parça + evye kutusu
  const sx = L / 2 - 0.4;
  g.add(B(L - 0.75, 0.04, D, st, -0.375, H - 0.02, 0), B(0.1, 0.04, D, st, L / 2 - 0.05, H - 0.02, 0), B(0.6, 0.04, 0.08, st, sx, H - 0.02, -D / 2 + 0.04), B(0.6, 0.04, 0.08, st, sx, H - 0.02, D / 2 - 0.04));
  const bowl = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 0.48), new THREE.MeshStandardMaterial({ color: 0xb8bec2, metalness: 0.9, roughness: 0.3, side: THREE.BackSide })); bowl.position.set(sx, H - 0.12, 0); g.add(bowl);
  for (let i = 0; i < 7; i++) g.add(B(0.006, 0.005, 0.4, M(0x8b9195, { metalness: 0.9 }), -L / 2 + 0.2 + i * 0.06, H + 0.001, 0));   // süzgeç olukları
  // musluk (ördek boynu) ve kollar
  const tap = new THREE.Group(); tap.position.set(sx, H, -D / 2 + 0.07); g.add(tap);
  tap.add(C(0.02, 0.025, 0.25, st, 0, 0.125, 0, 12)); const nk = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.015, 8, 16, Math.PI), st); nk.position.set(0, 0.25, 0.1); nk.rotation.y = Math.PI / 2; tap.add(nk);
  for (const s of [-1, 1]) { const l = B(0.12, 0.015, 0.02, st, s * 0.09, 0.08, 0); tap.add(l); }
  // fayans arkalık
  const tile = canvasMat(256, 128, (x, w, h) => { x.fillStyle = '#e8e6df'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b9b4a5'; x.lineWidth = 3; for (let i = 0; i <= w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j <= h; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(120,90,50,${Math.random() * 0.12})`; x.fillRect(Math.random() * w, Math.random() * h, 6, 6); } }, { roughness: 0.25 });
  tile.map.wrapS = tile.map.wrapT = THREE.RepeatWrapping; tile.map.repeat.set(L / 1.0, 0.5);
  g.add(B(L, 0.5, 0.01, tile, 0, H + 0.25, -D / 2 - 0.005));
  return g;
}
export function fridge() {      // 70'lerin yuvarlak köşeli buzdolabı, krom kol, marka plakası yerine çizgi
  const g = new THREE.Group(), wh = M(0xece9df, { roughness: 0.35 }), chrome = M(0xdfe3e5, { metalness: 1, roughness: 0.15 });
  const body = rbox(0.62, 1.55, 0.62, 0.07, wh); body.position.y = 0.8; g.add(body);
  g.add(B(0.58, 0.008, 0.02, M(0x9f9a8e), 0, 1.22, 0.315));
  const h = new THREE.Group(); h.position.set(0.22, 1.05, 0.33); g.add(h); h.add(B(0.04, 0.3, 0.03, chrome, 0, 0, 0.02), B(0.04, 0.03, 0.05, chrome, 0, 0.14, 0), B(0.04, 0.03, 0.05, chrome, 0, -0.14, 0));
  g.add(B(0.62, 0.06, 0.55, M(0x2b2b2b), 0, 0.03, 0));
  g.add(B(0.4, 0.004, 0.004, chrome, 0, 1.5, 0.318));
  return g;
}
export function plateRack() {   // raylı tabak rafı ve fincan askısı (deniz tutsun diye çubuklu)
  const g = new THREE.Group(), wood = M(0x7a5232, { roughness: 0.7 }), plate = M(0xf4f2ec, { roughness: 0.3 }), rim = M(0x2d5b8a, { roughness: 0.4 });
  g.add(B(1.1, 0.03, 0.26, wood, 0, 0, 0), B(1.1, 0.03, 0.26, wood, 0, 0.36, 0), B(0.03, 0.4, 0.26, wood, -0.55, 0.18, 0), B(0.03, 0.4, 0.26, wood, 0.55, 0.18, 0));
  for (let i = 0; i < 12; i++) { const p = C(0.11, 0.11, 0.01, plate, -0.46 + i * 0.075, 0.13, 0.0, 24); p.rotation.z = Math.PI / 2 - 0.18; g.add(p); const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.006, 4, 24), rim); r2.position.copy(p.position); r2.rotation.y = Math.PI / 2; r2.rotation.x = 0.18; g.add(r2); }   // tabaklar dik, yan yana
  for (const y of [0.1, 0.27]) g.add(B(1.08, 0.012, 0.012, M(0xb9bdc0, { metalness: 0.9 }), 0, y, 0.12));   // tutma çubukları
  for (let i = 0; i < 6; i++) { const x = -0.45 + i * 0.18; g.add(C(0.005, 0.005, 0.06, M(0x777777, { metalness: 0.8 }), x, -0.04, 0.06, 6));
    const mug = C(0.04, 0.036, 0.09, M([0xf4f2ec, 0x2d5b8a, 0xb5402e][i % 3], { roughness: 0.35 }), x, -0.12, 0.08, 16); g.add(mug); }
  return g;
}

// ---- Salon parçaları ----
export function messTable(L = 1.9) {  // yere sabit masa: kenar rayı, kareli muşamba, orta ayak ve taban plakası
  const g = new THREE.Group(), H = 0.74, W = 0.85;
  const oil = canvasMat(256, 256, (x, w, h) => { x.fillStyle = '#efe8d8'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(176,48,42,.85)'; for (let i = 0; i < 8; i++) { x.fillRect(i * 32, 0, 16, h); } x.fillStyle = 'rgba(176,48,42,.55)'; for (let j = 0; j < 8; j++) x.fillRect(0, j * 32, w, 16);
    for (let i = 0; i < 25; i++) { x.fillStyle = `rgba(90,60,30,${Math.random() * 0.15})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 14, 0, 7); x.fill(); } }, { roughness: 0.35 });
  oil.map.wrapS = oil.map.wrapT = THREE.RepeatWrapping; oil.map.repeat.set(L / 0.6, W / 0.6);
  g.add(B(L, 0.04, W, M(0x6b4a2c, { roughness: 0.55 }), 0, H - 0.02, 0), B(L - 0.02, 0.006, W - 0.02, oil, 0, H + 0.003, 0));
  for (const z of [-W / 2, W / 2]) g.add(B(L, 0.035, 0.025, M(0x5a3c22), 0, H + 0.015, z));   // kenar rayı
  for (const x of [-L / 2, L / 2]) g.add(B(0.025, 0.035, W, M(0x5a3c22), x, H + 0.015, 0));
  for (const x of [-L / 3, L / 3]) { g.add(C(0.04, 0.05, H - 0.04, M(0x3a3f44, { metalness: 0.6 }), x, (H - 0.04) / 2, 0, 12)); g.add(C(0.18, 0.2, 0.02, M(0x3a3f44, { metalness: 0.6 }), x, 0.01, 0, 16)); }
  return g;
}
export function swivelChair() { // yere cıvatalı döner sandalye: vinil oturak ve sırt, kolçak
  const g = new THREE.Group(), vin = M(0x7a2f22, { roughness: 0.45 }), met = M(0x51575c, { metalness: 0.7, roughness: 0.4 });
  g.add(C(0.15, 0.17, 0.02, met, 0, 0.01, 0, 16), C(0.03, 0.035, 0.42, met, 0, 0.22, 0, 12));
  const seat = rbox(0.44, 0.08, 0.42, 0.03, vin); seat.position.y = 0.46; g.add(seat);
  const back = rbox(0.42, 0.34, 0.06, 0.03, vin); back.position.set(0, 0.72, -0.2); back.rotation.x = -0.1; g.add(back);
  for (const s of [-1, 1]) { g.add(B(0.03, 0.2, 0.03, met, s * 0.22, 0.6, -0.18), B(0.04, 0.03, 0.34, vin, s * 0.22, 0.65, -0.02)); }
  return g;
}
export function serveHatch() {  // kuzine ile salon arası servis penceresi (sürgülü kapaklı, raf)
  const g = new THREE.Group(), fr = M(0x6b4a2c, { roughness: 0.55 }), st = STEEL();
  g.add(B(0.9, 0.05, 0.4, st, 0, 0, 0.05), B(0.9, 0.06, 0.06, fr, 0, 0.55, 0), B(0.06, 0.6, 0.06, fr, -0.45, 0.28, 0), B(0.06, 0.6, 0.06, fr, 0.45, 0.28, 0));
  g.add(B(0.42, 0.5, 0.02, M(0xbfa77e, { roughness: 0.5 }), 0.22, 0.28, -0.03));
  return g;
}
export function crtTV() {       // duvar askısında tüplü televizyon ve video
  const g = new THREE.Group(), body = M(0x3a3632, { roughness: 0.5 });
  const b = rbox(0.56, 0.44, 0.45, 0.04, body); g.add(b);
  const scr = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 16, Math.PI * 0.42, Math.PI * 0.16, Math.PI * 0.43, Math.PI * 0.14), M(0x1c2a30, { roughness: 0.1, metalness: 0.4, emissive: 0x6fa7cc, emissiveIntensity: 0 })); scr.position.z = -0.37; scr.name = 'tvScreen'; g.add(scr);
  for (let i = 0; i < 2; i++) { const k = C(0.015, 0.015, 0.02, M(0x999999), 0.22, -0.05 - i * 0.06, 0.23, 10); k.rotation.x = Math.PI / 2; g.add(k); }
  g.add(B(0.4, 0.03, 0.4, M(0x2a2a2a, { metalness: 0.5 }), 0, -0.25, 0), B(0.05, 0.05, 0.4, M(0x2a2a2a, { metalness: 0.5 }), 0, -0.25, -0.25));
  g.add(B(0.4, 0.08, 0.3, M(0x1e1e1e), 0, -0.32, 0.02));
  return g;
}
export function noticeBoard() { // ilan panosu: vardiya listesi, liman kuralları, fotoğraflar
  const g = new THREE.Group();
  const cork = canvasMat(256, 160, (x, w, h) => { x.fillStyle = '#b48a5a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(80,50,20,${Math.random() * 0.25})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const papers = [[14, 12, 70, 90, '#f4f1e6'], [92, 20, 60, 70, '#fff9c4'], [160, 10, 80, 56, '#f4f1e6'], [170, 78, 60, 70, '#dfe9f1'], [40, 110, 90, 40, '#f4f1e6']];
    for (const [px, py, pw, ph, c] of papers) { x.fillStyle = c; x.fillRect(px, py, pw, ph); x.fillStyle = 'rgba(40,40,40,.55)'; for (let l = 10; l < ph - 6; l += 7) x.fillRect(px + 6, py + l, pw - 12 - (l % 3) * 6, 2); x.fillStyle = '#c0281e'; x.beginPath(); x.arc(px + pw / 2, py + 4, 3, 0, 7); x.fill(); } });
  g.add(B(0.9, 0.56, 0.02, cork), B(0.94, 0.03, 0.03, M(0x6b4a2c), 0, 0.295, 0), B(0.94, 0.03, 0.03, M(0x6b4a2c), 0, -0.295, 0));
  return g;
}
export function wallClock() {
  const g = new THREE.Group();
  const face = canvasMat(128, 128, (x, w) => { x.fillStyle = '#f3efe4'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#222'; x.font = 'bold 14px serif'; x.textAlign = 'center'; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2; x.fillText(i, 64 + Math.cos(a) * 46, 68 + Math.sin(a) * 46); } });
  const f = new THREE.Mesh(new THREE.CircleGeometry(0.15, 32), face); f.position.z = 0.012; g.add(f);
  // akrep ve yelkovan ayrı parçadır: scene.js oyunun saatine göre döndürür
  const hand = (nm, w, l, z) => { const h = new THREE.Group(); h.name = nm; h.position.z = z; const m = B(w, l, 0.003, M(0x16181a, { roughness: 0.5 }), 0, l / 2 - 0.012, 0); h.add(m); g.add(h); }; hand('hourHand', 0.013, 0.085, 0.016); hand('minuteHand', 0.008, 0.125, 0.02);
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 8, 32), M(0xb08a4a, { metalness: 0.85, roughness: 0.3 })); r.position.z = 0.012; g.add(r);
  return g;
}
export function breadBox() {
  const g = new THREE.Group(); g.add(B(0.4, 0.18, 0.26, M(0x9aa3a8, { metalness: 0.7, roughness: 0.4 }), 0, 0.09, 0));
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), M(0xc98d4a, { roughness: 0.8 })); l.rotation.z = Math.PI / 2; l.position.set(0.05 - i * 0.03, 0.22 + i * 0.02, -0.05 + i * 0.05); g.add(l); }
  return g;
}

/** Bütün salon önerisi (metre): genişlik 7.3, derinlik 4.1, yükseklik 2.4. Sol yarı kuzine, sağ yarı yemek salonu. */
export function messProposal() {
  const g = new THREE.Group(), W = 7.3, D = 4.1;
  const r = range(); r.position.set(-2.95, 0, -D / 2 + 0.36); g.add(r);
  const h = hood(); h.position.set(-2.95, 1.75, -D / 2 + 0.42); g.add(h);
  const cp = cayPot(); cp.position.set(-3.17, 0.89, -D / 2 + 0.52); g.add(cp);
  const pot = C(0.13, 0.13, 0.18, M(0xb9bfc2, { metalness: 0.85, roughness: 0.3 }), -2.73, 0.98, -D / 2 + 0.52); pot.name = 'pot'; g.add(pot);
  const sc = sinkCounter(1.9); sc.position.set(-1.5, 0, -D / 2 + 0.33); g.add(sc);
  const tt = teaTray(); tt.position.set(-2.1, 0.9, -D / 2 + 0.38); g.add(tt);
  const bb = breadBox(); bb.position.set(-W / 2 + 0.38, 1.575, 0.3); bb.rotation.y = Math.PI / 2; g.add(bb);   // evyenin üstünde duruyordu: buzdolabının üstüne
  const pr = plateRack(); pr.position.set(-1.6, 1.45, -D / 2 + 0.14); g.add(pr);
  const fr = fridge(); fr.position.set(-W / 2 + 0.36, 0, 0.32); fr.rotation.y = Math.PI / 2; g.add(fr);
  // kuzine ile salon arasında yarım bölme, ortasında servis penceresi
  { const wm = M(0xd9d3c2, { roughness: 0.8 }), x = 0.15, z0 = -D / 2, z1 = 0.4, zc = -0.55, hw = 0.45;
    g.add(B(0.1, 2.4, (zc - hw) - z0, wm, x, 1.2, (z0 + zc - hw) / 2), B(0.1, 2.4, z1 - (zc + hw), wm, x, 1.2, (zc + hw + z1) / 2));
    g.add(B(0.1, 0.95, 2 * hw, wm, x, 0.475, zc), B(0.1, 0.85, 2 * hw, wm, x, 1.975, zc));
    const hatch = serveHatch(); hatch.position.set(x, 0.95, zc); hatch.rotation.y = Math.PI / 2; g.add(hatch); }
  // salon
  const t1 = messTable(2.0); t1.position.set(1.9, 0, 0.35); g.add(t1);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const ch = swivelChair(); ch.position.set(1.25 + i * 0.65, 0, 0.35 + s * 0.68); ch.rotation.y = s > 0 ? Math.PI : 0; ch.rotation.y += ((i * 7 + s * 3) % 5 - 2) * 0.08; g.add(ch); }
  const tv = crtTV(); tv.position.set(W / 2 - 0.45, 1.6, -D / 2 + 0.4); tv.rotation.y = -0.5; g.add(tv);
  const nb = noticeBoard(); nb.position.set(1.6, 1.45, -D / 2 + 0.085); g.add(nb);
  const cl = wallClock(); cl.position.set(0.6, 1.85, -D / 2 + 0.075); g.add(cl);
  return g;
}
