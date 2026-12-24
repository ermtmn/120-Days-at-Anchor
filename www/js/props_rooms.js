// Oda ekipmanı önerileri (metre cinsinden; oyunda 1/1.46 ölçekle kullanılır).
// Her öneri: { group, room: {W, D, H, wall, floor, ceil}, views: [[px,py,pz, tx,ty,tz, fov], ...] }
import * as THREE from 'three';
import { wallClock } from './props_mess.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
const STEEL = () => M(0xc4c9cc, { metalness: 0.85, roughness: 0.32 });
const BRASS = () => M(0xb08a4a, { metalness: 0.85, roughness: 0.3 });
const WOOD = (c = 0x6b4a2c) => M(c, { roughness: 0.55 });
function cmat(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return M(0xffffff, { map: t, ...o }); }
const B = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
const C = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 18) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); return o; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rod(g, a, b, r, m, seg = 8) { const len = a.distanceTo(b), c = C(r, r, len, m, 0, 0, 0, seg); c.position.copy(a).lerp(b, 0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); g.add(c); return c; }
function path(g, pts, r, m) { for (let i = 0; i < pts.length - 1; i++) rod(g, pts[i], pts[i + 1], r, m); for (let i = 1; i < pts.length - 1; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), m); s.position.copy(pts[i]); g.add(s); } }
function rbox(w, h, d, r, m) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r * 0.4), bevelEnabled: true, bevelSize: r * 0.4, bevelThickness: r * 0.4, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -(d - 2 * r * 0.4) / 2);
  return new THREE.Mesh(g, m);
}
function handwheel(r, m) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 6, 20), m); g.add(t); for (let i = 0; i < 3; i++) { const s = B(r * 2, r * 0.12, r * 0.12, m); s.rotation.z = i * Math.PI / 3; g.add(s); } return g; }
function gauge(r, m = BRASS()) {
  const g = new THREE.Group();
  const face = cmat(64, 64, (x) => { x.fillStyle = '#f2efe6'; x.beginPath(); x.arc(32, 32, 31, 0, 7); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = Math.PI * 0.75 + i / 8 * Math.PI * 1.5; x.beginPath(); x.moveTo(32 + Math.cos(a) * 22, 32 + Math.sin(a) * 22); x.lineTo(32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28); x.stroke(); }
    x.strokeStyle = '#c0281e'; x.lineWidth = 3; x.beginPath(); x.moveTo(32, 32); x.lineTo(46, 20); x.stroke(); x.fillStyle = 'rgba(200,30,20,.5)'; x.beginPath(); x.arc(32, 32, 26, -0.4, 0.2); x.lineTo(32, 32); x.fill(); });
  const f = new THREE.Mesh(new THREE.CircleGeometry(r, 24), face); f.position.z = 0.018; g.add(f);   // kadran, çerçevenin önünde
  const rim = C(r * 1.12, r * 1.12, 0.03, m, 0, 0, 0, 24); rim.rotation.x = Math.PI / 2; g.add(rim); return g;
}
const labelTex = (txt, bg = '#e9e4d6', fg = '#2a2a2a', w = 256, h = 64) => cmat(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `700 ${h * 0.55}px Arial`; x.textAlign = 'center'; x.fillText(txt, w / 2, h * 0.7); });

// ---------------- Mürettebat kamarası ----------------
export function cabinProposal(W = 2.8, D = 2.5, H = 2.3, { blanket: blanketC = '#5a4a3a', stripe = '#7a3a2a', curtainC = '#2f4a5a' } = {}) {
  const g = new THREE.Group();
  const wood = WOOD(0x7a5634), woodD = WOOD(0x4e3420), steelB = M(0x8c9599, { metalness: 0.6, roughness: 0.45 });
  // ranza: yüksek kenar tahtası (yalpa tahtası), altında iki çekmece, okuma lambası, perde rayı
  const bunk = new THREE.Group(); bunk.position.set(-W / 2 + 0.48, 0, -0.1); g.add(bunk);
  bunk.add(B(0.92, 0.42, 2.0, wood, 0, 0.21, 0), B(0.04, 0.22, 2.0, woodD, 0.46, 0.58, 0), B(0.92, 0.04, 2.0, woodD, 0, 0.44, 0));
  for (const z of [-0.5, 0.5]) { bunk.add(B(0.02, 0.28, 0.82, woodD, 0.465, 0.2, z)); bunk.add(B(0.18, 0.03, 0.03, BRASS(), 0.49, 0.22, z)); }
  bunk.add(B(0.84, 0.14, 1.94, M(0xefede6, { roughness: 0.9 }), 0, 0.53, 0));
  const blanket = cmat(128, 128, (x, w, h) => { x.fillStyle = blanketC; x.fillRect(0, 0, w, h); x.strokeStyle = stripe; x.lineWidth = 6; for (let i = 0; i < w; i += 24) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } }, { roughness: 0.95 });
  const bl = B(0.86, 0.06, 1.3, blanket, 0, 0.62, 0.3); bl.rotation.z = 0.02; bunk.add(bl);
  bunk.add(B(0.5, 0.1, 0.32, M(0xf4f2ec, { roughness: 0.95 }), 0, 0.64, -0.78));
  bunk.add(B(0.04, 1.6, 2.0, woodD, -0.46, 1.1, 0));                                   // yatak başı perdesi
  { const lamp = new THREE.Group(); lamp.position.set(-0.4, 1.35, -0.7); bunk.add(lamp); lamp.add(C(0.05, 0.09, 0.1, BRASS(), 0.08, 0, 0, 14), B(0.1, 0.02, 0.04, BRASS(), 0.03, 0, 0)); }
  rod(bunk, V(0.5, 1.9, -1.0), V(0.5, 1.9, 1.0), 0.012, STEEL());
  const curtain = cmat(64, 128, (x, w, h) => { x.fillStyle = curtainC; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 8) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(i, 0, 3, h); } }, { roughness: 0.95, side: THREE.DoubleSide });
  const cu = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.3), curtain); cu.position.set(0.5, 1.25, -0.7); cu.rotation.y = Math.PI / 2; bunk.add(cu);
  // çelik dolap (havalandırma ızgaralı), kapı askısında ceket
  const lock = new THREE.Group(); lock.position.set(W / 2 - 0.32, 0, -D / 2 + 0.3); g.add(lock);
  lock.add(B(0.6, 1.9, 0.55, steelB, 0, 0.95, 0), B(0.01, 1.8, 0.01, M(0x3a3f44), 0, 0.95, 0.28));
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) lock.add(B(0.18, 0.012, 0.01, M(0x3a3f44), s * 0.15, 1.6 + i * 0.03, 0.278)); lock.add(B(0.02, 0.1, 0.03, STEEL(), s * 0.04, 1.0, 0.29)); }
  // masa (kenar rayı, sağ duvara dayalı, enine), sandalye
  const desk = new THREE.Group(); desk.name = 'desk'; desk.position.set(W / 2 - 0.75, 0, 0.45); g.add(desk);
  desk.add(B(1.3, 0.04, 0.65, wood, 0, 0.74, 0), B(0.04, 0.72, 0.6, woodD, -0.62, 0.36, 0), B(0.45, 0.5, 0.6, woodD, 0.4, 0.4, 0));
  for (let i = 0; i < 2; i++) { desk.add(B(0.4, 0.2, 0.01, wood, 0.4, 0.28 + i * 0.24, 0.305)); desk.add(B(0.1, 0.02, 0.02, BRASS(), 0.4, 0.3 + i * 0.24, 0.315)); }
  desk.add(B(1.3, 0.04, 0.02, woodD, 0, 0.78, -0.325), B(0.02, 0.04, 0.65, woodD, -0.65, 0.78, 0), B(0.02, 0.04, 0.65, woodD, 0.65, 0.78, 0));
  const chair = new THREE.Group(); chair.position.set(W / 2 - 0.95, 0, 1.05); chair.rotation.y = Math.PI + 0.25; g.add(chair);
  chair.add(B(0.42, 0.04, 0.42, woodD, 0, 0.45, 0), B(0.42, 0.42, 0.04, woodD, 0, 0.68, -0.2)); for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) chair.add(B(0.035, 0.45, 0.035, woodD, x, 0.22, z));
  // lavabo ve aynalı dolap
  const sink = new THREE.Group(); sink.position.set(0.15, 0, -D / 2 + 0.2); g.add(sink);
  sink.add(rbox(0.46, 0.14, 0.34, 0.04, M(0xf0eee8, { roughness: 0.25 }))); sink.children[0].position.y = 0.82;
  sink.add(C(0.02, 0.02, 0.6, STEEL(), 0, 0.45, -0.08, 8)); rod(sink, V(0, 0.92, -0.12), V(0, 0.98, -0.02), 0.012, STEEL());
  sink.add(B(0.46, 0.5, 0.14, M(0xe6e2d8), 0, 1.35, -0.06), B(0.38, 0.4, 0.005, M(0xbfd0d6, { metalness: 0.9, roughness: 0.05 }), 0, 1.35, 0.015));
  sink.add(C(0.03, 0.03, 0.12, M(0x2d6a9a), -0.12, 0.95, 0, 10), C(0.025, 0.025, 0.09, M(0xe9e2b8), 0.15, 0.93, 0.02, 10));
  // kapı arkasında askı ve iş tulumu, yerde çizme
  const hook = new THREE.Group(); hook.position.set(0.35, 0, D / 2 - 0.05); g.add(hook);
  hook.add(B(0.3, 0.04, 0.04, wood, 0, 1.7, 0)); const coat = rbox(0.42, 0.8, 0.12, 0.05, M(0x2f5a7a, { roughness: 0.9 })); coat.position.set(0, 1.25, -0.06); hook.add(coat);
  for (const s of [-1, 1]) { const bt = rbox(0.12, 0.32, 0.28, 0.04, M(0x1a1a1a, { roughness: 0.7 })); bt.position.set(0.25 + s * 0.08, 0.16, -0.25); hook.add(bt); }
  // lomboz
  const port = new THREE.Group(); port.position.set(W / 2 - 0.075, 1.5, -0.35); port.rotation.y = -Math.PI / 2; port.scale.setScalar(1.35); g.add(port);
  { const gl = new THREE.Mesh(new THREE.CircleGeometry(0.19, 32), new THREE.MeshBasicMaterial({ color: 0xbfd8e6 })); gl.name = 'portGlass'; port.add(gl); }
  port.add(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.035, 8, 24), BRASS()));
  for (let i = 0; i < 4; i++) { const d = B(0.03, 0.05, 0.04, BRASS(), Math.cos(i * Math.PI / 2) * 0.25, Math.sin(i * Math.PI / 2) * 0.25, 0.02); port.add(d); }
  return { group: g, room: { W, D, H, wall: '#d9d3c2', floor: ['#5a3a2a', '#4a2f22'] },
    views: [[0.9, 1.6, 1.15, -0.6, 0.7, -0.4, 62], [-0.6, 1.45, 0.9, 1.0, 0.85, -0.3, 60]] };
}

// ---------------- Kaptan kamarası ----------------
export function captainProposal(W = 4.2, D = 3.4, H = 2.3) {
  const g = new THREE.Group();
  const wood = WOOD(0x7a4a28), woodD = WOOD(0x4a2a16), leather = M(0x5a2a1a, { roughness: 0.45 }), green = M(0x1f4a3a, { roughness: 0.45 });
  // maun masa: çekmeceli, yeşil deri üst, yeşil şapkalı lamba, seyir defteri, telefon
  const desk = new THREE.Group(); desk.position.set(0.9, 0, -D / 2 + 0.45); g.add(desk);
  desk.add(B(1.5, 0.05, 0.75, wood, 0, 0.76, 0), B(1.4, 0.008, 0.6, green, 0, 0.787, 0));
  for (const s of [-1, 1]) { desk.add(B(0.45, 0.72, 0.7, woodD, s * 0.5, 0.36, 0)); for (let i = 0; i < 3; i++) { desk.add(B(0.4, 0.2, 0.01, wood, s * 0.5, 0.15 + i * 0.22, 0.355)); desk.add(B(0.1, 0.02, 0.02, BRASS(), s * 0.5, 0.17 + i * 0.22, 0.365)); } }
  { const l = new THREE.Group(); l.position.set(-0.5, 0.79, -0.15); desk.add(l); l.add(C(0.07, 0.08, 0.02, BRASS(), 0, 0.01, 0, 16), C(0.012, 0.012, 0.3, BRASS(), 0, 0.16, 0, 8));
    const sh = C(0.04, 0.13, 0.09, M(0x1f5a3a, { roughness: 0.3, emissive: 0x1a2a10, emissiveIntensity: 0.2 }), 0, 0.33, 0.02, 18); sh.rotation.x = 0.2; l.add(sh); }
  const logb = B(0.34, 0.05, 0.24, M(0x5a1f1a), 0.1, 0.815, 0.05); logb.rotation.y = 0.15; desk.add(logb);
  const pen = C(0.006, 0.006, 0.14, M(0x111111), 0.3, 0.8, 0.12, 6); pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.5; desk.add(pen);
  { const tel = new THREE.Group(); tel.position.set(0.55, 0.79, -0.15); desk.add(tel); tel.add(rbox(0.18, 0.08, 0.2, 0.03, M(0x151515, { roughness: 0.35 }))); tel.children[0].position.y = 0.04; const hs = rbox(0.22, 0.04, 0.05, 0.02, M(0x151515, { roughness: 0.35 })); hs.position.y = 0.1; tel.add(hs); }
  const chair = new THREE.Group(); chair.position.set(0.9, 0, -D / 2 + 1.15); chair.rotation.y = Math.PI; g.add(chair);
  chair.add(C(0.25, 0.28, 0.03, M(0x2a2a2a, { metalness: 0.5 }), 0, 0.02, 0, 16), C(0.03, 0.03, 0.38, M(0x2a2a2a, { metalness: 0.5 }), 0, 0.22, 0, 8));
  const seat = rbox(0.55, 0.1, 0.52, 0.04, leather); seat.position.y = 0.47; chair.add(seat); const bk = rbox(0.55, 0.6, 0.1, 0.05, leather); bk.position.set(0, 0.85, -0.24); chair.add(bk);
  for (const s of [-1, 1]) { const ar = rbox(0.08, 0.06, 0.45, 0.02, woodD); ar.position.set(s * 0.3, 0.68, -0.02); chair.add(ar); }
  // kanepe (Chesterfield) ve önünde kenar raylı sehpa
  const sofa = new THREE.Group(); sofa.position.set(-W / 2 + 0.42, 0, 0.6); sofa.rotation.y = Math.PI / 2; g.add(sofa);
  const sb = rbox(1.8, 0.42, 0.75, 0.06, leather); sb.position.y = 0.21; sofa.add(sb); const sback = rbox(1.8, 0.45, 0.18, 0.06, leather); sback.position.set(0, 0.62, -0.3); sofa.add(sback);
  for (const s of [-1, 1]) { const arm = rbox(0.18, 0.55, 0.75, 0.07, leather); arm.position.set(s * 0.9, 0.36, 0); sofa.add(arm); }
  for (let i = 0; i < 3; i++) { const cu = rbox(0.55, 0.12, 0.55, 0.05, leather); cu.position.set(-0.57 + i * 0.57, 0.48, 0.03); sofa.add(cu); }
  for (let i = 0; i < 12; i++) { const bt = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), M(0x2a1208)); bt.position.set(-0.8 + (i % 6) * 0.32, 0.58 + Math.floor(i / 6) * 0.18, -0.205); sofa.add(bt); }
  const ct = new THREE.Group(); ct.position.set(-W / 2 + 1.35, 0, 0.6); g.add(ct);
  ct.add(B(0.6, 0.04, 1.0, wood, 0, 0.5, 0), C(0.04, 0.05, 0.48, woodD, 0, 0.24, 0, 10), C(0.2, 0.22, 0.02, woodD, 0, 0.01, 0, 16));
  for (const s of [-1, 1]) ct.add(B(0.6, 0.03, 0.02, woodD, 0, 0.535, s * 0.5), B(0.02, 0.03, 1.0, woodD, s * 0.3, 0.535, 0));
  const ash = C(0.07, 0.06, 0.025, M(0xb9bfc2, { metalness: 0.8 }), 0.1, 0.535, -0.2, 16); ct.add(ash);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xe6d9b8, transmission: 0.6, roughness: 0.05, transparent: true, opacity: 0.6 });
  ct.add(C(0.035, 0.03, 0.08, glassM, -0.1, 0.56, 0.15, 12), C(0.04, 0.045, 0.22, M(0x3a5a2a, { roughness: 0.15 }), -0.15, 0.63, 0.28, 12));
  // kitaplık (kenar çubuklu), barometre ve saat, çerçeveli gemi resmi
  const shelf = new THREE.Group(); shelf.position.set(W / 2 - 0.2, 0, -0.2); shelf.rotation.y = -Math.PI / 2; g.add(shelf);
  shelf.add(B(1.2, 1.8, 0.03, woodD, 0, 0.9, -0.14), B(0.03, 1.8, 0.3, woodD, -0.6, 0.9, 0), B(0.03, 1.8, 0.3, woodD, 0.6, 0.9, 0), B(1.23, 0.04, 0.3, woodD, 0, 1.8, 0));
  const bookC = [0x7a2a1a, 0x1f3a5a, 0x2a4a2a, 0x6a5a2a, 0x3a2a4a, 0x8a6a3a];
  for (let r2 = 0; r2 < 4; r2++) { shelf.add(B(1.12, 0.03, 0.28, wood, 0, 0.35 + r2 * 0.4, 0.0)); rod(shelf, V(-0.56, 0.48 + r2 * 0.4, 0.14), V(0.56, 0.48 + r2 * 0.4, 0.14), 0.008, BRASS());
    for (let i = 0; i < 16; i++) { const h = 0.22 + ((i * 7 + r2 * 3) % 5) * 0.02; const bk2 = B(0.05, h, 0.2, M(bookC[(i + r2) % 6], { roughness: 0.8 }), -0.5 + i * 0.065, 0.37 + r2 * 0.4 + h / 2, 0.0); if (i === 15) bk2.rotation.z = 0.25; shelf.add(bk2); } }
  const instr = new THREE.Group(); instr.position.set(-0.1, 1.55, -D / 2 + 0.08); g.add(instr);
  instr.add(B(0.85, 0.42, 0.03, woodD, 0, 0, -0.01)); const ga = wallClock(); ga.scale.setScalar(0.94); ga.position.set(-0.2, 0, 0.012); instr.add(ga); const gb = gauge(0.14); gb.position.set(0.2, 0, 0.02); instr.add(gb);
  const pic = cmat(256, 160, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9cb8c8'); gr.addColorStop(0.55, '#c8d6dc'); gr.addColorStop(0.56, '#2a4a62'); gr.addColorStop(1, '#1a3346'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1e3a66'; x.beginPath(); x.moveTo(40, 92); x.lineTo(210, 92); x.lineTo(200, 108); x.lineTo(52, 108); x.fill(); x.fillStyle = '#b0302a'; x.fillRect(52, 104, 148, 4); x.fillStyle = '#eee'; x.fillRect(170, 70, 30, 22); x.fillStyle = '#222'; x.fillRect(180, 60, 8, 12); });
  const pf = B(0.62, 0.42, 0.03, M(0x4a2a16), 0.9, 1.55, -D / 2 + 0.03); g.add(pf); const pc = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.34), pic); pc.position.set(0.9, 1.55, -D / 2 + 0.05); g.add(pc);
  pf.position.set(-0.5, 1.6, D / 2 - 0.07); pc.position.set(-0.5, 1.6, D / 2 - 0.09); pc.rotation.y = Math.PI;   // lombozun önünü kapatmasın: yatağın üstünde
  // kasa ve halı
  const safe = new THREE.Group(); safe.position.set(W / 2 - 0.35, 0, -D / 2 + 0.35); g.add(safe);
  safe.add(B(0.5, 0.6, 0.5, M(0x2f3a36, { metalness: 0.6, roughness: 0.4 }), 0, 0.3, 0)); const dial = C(0.06, 0.06, 0.02, BRASS(), 0, 0.38, 0.26, 20); dial.rotation.x = Math.PI / 2; safe.add(dial); safe.add(B(0.14, 0.02, 0.03, BRASS(), 0, 0.25, 0.26));
  const rug = cmat(256, 160, (x, w, h) => { x.fillStyle = '#7a1f1a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9c79a'; x.lineWidth = 8; x.strokeRect(12, 12, w - 24, h - 24); x.lineWidth = 2; x.strokeRect(26, 26, w - 52, h - 52);
    x.fillStyle = '#1f3a5a'; x.beginPath(); x.ellipse(w / 2, h / 2, 50, 30, 0, 0, 7); x.fill(); x.strokeStyle = '#d9c79a'; x.beginPath(); x.ellipse(w / 2, h / 2, 50, 30, 0, 0, 7); x.stroke(); }, { roughness: 1 });
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3), rug); rg.rotation.x = -Math.PI / 2; rg.position.set(-0.6, 0.006, 0.45); g.add(rg);
  // yatak (arka duvarda, kenar tahtalı) - kısmen
  const bed = new THREE.Group(); bed.position.set(0.7, 0, D / 2 - 0.55); g.add(bed);
  bed.add(B(1.9, 0.45, 1.0, wood, 0, 0.225, 0), B(1.94, 0.05, 1.04, woodD, 0, 0.47, 0), B(1.84, 0.14, 0.94, M(0xefede6, { roughness: 0.9 }), 0, 0.56, 0), B(1.5, 0.05, 0.96, M(0x2a3f6a, { roughness: 0.95 }), 0.15, 0.645, 0));
  bed.add(B(0.05, 0.6, 1.04, woodD, -0.97, 0.6, 0), B(0.38, 0.1, 0.6, M(0xf6f4ef, { roughness: 0.95 }), -0.72, 0.68, 0));
  return { group: g, room: { W, D, H, wall: '#dcd4c0', floor: ['#4a2a1a', '#3a2214'] },
    views: [[-1.5, 1.6, 1.45, 0.8, 0.75, -1.0, 62], [1.6, 1.5, 0.8, -1.4, 0.7, 0.1, 60]] };
}

// ---------------- Köprüüstü ----------------
export function bridgeProposal() {
  const g = new THREE.Group(), W = 6.4, D = 3.6, H = 2.5;
  const mah = WOOD(0x6a3a1e), mahD = WOOD(0x3e2212), grey = M(0x6f767a, { metalness: 0.4, roughness: 0.5 }), blk = M(0x15181b);
  // ön konsol (maun), üstünde: radar (CRT, gölgelikli), iskandil, VHF, otomatik pilot, ana makine kumanda kolları
  const con = new THREE.Group(); con.position.set(0, 0, -D / 2 + 0.4); g.add(con);
  con.add(B(W - 0.4, 1.0, 0.55, mah, 0, 0.5, 0), B(W - 0.36, 0.05, 0.62, mahD, 0, 1.02, 0.02), B(W - 0.4, 0.4, 0.3, mah, 0, 1.25, -0.15));
  for (let x = -2.6; x < 2.8; x += 0.65) con.add(B(0.55, 0.75, 0.01, mahD, x + 0.3, 0.45, 0.28));
  // radar
  { const r = new THREE.Group(); r.position.set(1.6, 1.05, -0.05); con.add(r); r.add(B(0.7, 0.55, 0.55, grey, 0, 0.27, 0));
    const hood = B(0.55, 0.06, 0.4, blk, 0, 0.6, 0.12); hood.rotation.x = 0.45; r.add(hood);
    const scr = cmat(128, 128, (x) => { x.fillStyle = '#04120a'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#2bd17e'; x.lineWidth = 1; for (let k = 1; k <= 4; k++) { x.beginPath(); x.arc(64, 64, k * 14, 0, 7); x.stroke(); } x.strokeStyle = 'rgba(155,255,207,.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(64, 64); x.lineTo(110, 30); x.stroke();
      x.fillStyle = '#9bffcf'; for (let i = 0; i < 12; i++) x.fillRect(20 + Math.random() * 90, 20 + Math.random() * 90, 2, 2); x.fillStyle = '#ffd27a'; x.fillRect(90, 50, 3, 3); }, { emissive: 0x2bd17e, emissiveIntensity: 0.25 });
    const sc = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), scr); sc.position.set(0, 0.3, 0.28); r.add(sc);
    for (let i = 0; i < 4; i++) { const k = C(0.025, 0.025, 0.03, blk, -0.25 + i * 0.16, 0.07, 0.28, 10); k.rotation.x = Math.PI / 2; r.add(k); } }
  // iskandil (kâğıt şeritli), VHF, GPS
  { const e = new THREE.Group(); e.position.set(-1.7, 1.05, -0.05); con.add(e); e.add(B(0.42, 0.32, 0.3, grey, 0, 0.16, 0));
    const paper = cmat(64, 64, (x) => { x.fillStyle = '#f2efe4'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#333'; x.beginPath(); for (let i = 0; i < 64; i++) x.lineTo(i, 40 + Math.sin(i * 0.3) * 6 + Math.random() * 3); x.stroke(); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), paper); p.position.set(0, 0.17, 0.155); e.add(p); }
  { const v = new THREE.Group(); v.position.set(-2.5, 1.05, -0.05); con.add(v); v.add(B(0.4, 0.14, 0.25, M(0x2a2e33), 0, 0.07, 0)); v.add(B(0.14, 0.04, 0.01, M(0x0f1a10, { emissive: 0xffa040, emissiveIntensity: 0.4 }), -0.08, 0.09, 0.126));
    const mic = rbox(0.06, 0.1, 0.04, 0.015, blk); mic.position.set(0.18, 0.2, 0.1); v.add(mic); }
  // ana makine kumanda kolları ve telgraf
  for (const tx of [0.6, 0.95]) { const tg = new THREE.Group(); tg.position.set(tx, 0, -D / 2 + 0.85); g.add(tg);
    tg.add(C(0.09, 0.11, 1.0, BRASS(), 0, 0.5, 0, 16)); const head = C(0.2, 0.2, 0.14, BRASS(), 0, 1.12, 0, 24); head.rotation.x = Math.PI / 2; tg.add(head);
    const face = cmat(128, 128, (x) => { x.fillStyle = '#f3efe4'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.font = '700 10px serif'; x.fillStyle = '#7a1f1a'; x.textAlign = 'center'; ['FULL', 'HALF', 'SLOW', 'STOP', 'SLOW', 'HALF', 'FULL'].forEach((w, i) => { const a = Math.PI + i / 6 * Math.PI; x.fillText(w, 64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40 + 4); }); });
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), face); f.position.set(0, 1.12, 0.075); tg.add(f); const hnd = B(0.03, 0.35, 0.03, M(0x8a1f1a), 0.05, 1.28, 0.1); hnd.rotation.z = 0.4; tg.add(hnd); }
  // dümen: maun 8 kollu teker, pirinç göbek, kaide; arkasında pusula (binnacle)
  { const st = new THREE.Group(); st.position.set(0, 0, -D / 2 + 1.0); g.add(st);
    st.add(B(0.45, 1.05, 0.4, mah, 0, 0.52, 0), B(0.5, 0.05, 0.45, mahD, 0, 1.06, 0));
    const wh = new THREE.Group(); wh.position.set(0, 1.18, 0.3); st.add(wh); wh.add(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.032, 8, 32), mah));
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, sp = B(0.025, 0.5, 0.025, mahD); sp.position.set(Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0); sp.rotation.z = a - Math.PI / 2; wh.add(sp); const hd = C(0.022, 0.026, 0.13, mah, Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0, 8); hd.rotation.z = a - Math.PI / 2; wh.add(hd); }
    const hub = C(0.07, 0.07, 0.07, BRASS(), 0, 0, 0, 16); hub.rotation.x = Math.PI / 2; wh.add(hub); }
  { const b2 = new THREE.Group(); b2.position.set(-0.9, 0, -D / 2 + 1.0); g.add(b2);
    b2.add(C(0.17, 0.2, 1.05, mah, 0, 0.52, 0, 16), C(0.22, 0.22, 0.06, BRASS(), 0, 1.07, 0, 24));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xcfe2ea, transmission: 0.7, roughness: 0.05, transparent: true, opacity: 0.6 })); dome.position.y = 1.1; b2.add(dome);
    const card = cmat(64, 64, (x) => { x.fillStyle = '#efe8d2'; x.beginPath(); x.arc(32, 32, 31, 0, 7); x.fill(); x.fillStyle = '#7a1f1a'; x.beginPath(); x.moveTo(32, 4); x.lineTo(37, 32); x.lineTo(27, 32); x.fill(); x.strokeStyle = '#333'; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; x.beginPath(); x.moveTo(32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26); x.lineTo(32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30); x.stroke(); } });
    const cd = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), card); cd.rotation.x = -Math.PI / 2; cd.position.y = 1.11; b2.add(cd);
    for (const s of [-1, 1]) { const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), M(0x2c4a7a, { metalness: 0.5, roughness: 0.3 })); ball.position.set(s * 0.3, 1.02, 0); b2.add(ball); } }
  // kaptan koltuğu (yüksek, döner), harita masası (çekmeceli, harita ve paralel cetvel), sesli borular, dürbün kutusu
  { const ch = new THREE.Group(); ch.name = 'chair'; ch.position.set(1.3, 0, -D / 2 + 1.25); ch.rotation.y = Math.PI + 0.3; g.add(ch);
    ch.add(C(0.24, 0.3, 0.04, M(0x2a2a2a, { metalness: 0.6 }), 0, 0.02, 0, 16), C(0.04, 0.04, 0.8, M(0x2a2a2a, { metalness: 0.6 }), 0, 0.42, 0, 10));
    const s = rbox(0.55, 0.12, 0.5, 0.04, M(0x2a1a12, { roughness: 0.45 })); s.position.y = 0.86; ch.add(s); const bk = rbox(0.55, 0.55, 0.1, 0.05, M(0x2a1a12, { roughness: 0.45 })); bk.position.set(0, 1.2, -0.22); ch.add(bk);
    for (const sx of [-1, 1]) { const ar = rbox(0.07, 0.06, 0.42, 0.02, mahD); ar.position.set(sx * 0.3, 1.04, 0); ch.add(ar); }
    ch.add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.015, 6, 20), M(0x2a2a2a, { metalness: 0.6 })).translateY(0.4).rotateX(Math.PI / 2)); }
  { const ct = new THREE.Group(); ct.name = 'chart'; ct.position.set(-W / 2 + 0.85, 0, D / 2 - 0.6); g.add(ct);
    ct.add(B(1.4, 0.06, 0.9, mah, 0, 0.98, 0), B(1.36, 0.92, 0.84, mahD, 0, 0.47, 0));
    for (let i = 0; i < 4; i++) { ct.add(B(1.2, 0.18, 0.01, mah, 0, 0.18 + i * 0.21, -0.425)); ct.add(B(0.18, 0.02, 0.03, BRASS(), 0, 0.22 + i * 0.21, -0.44)); }
    const chart = cmat(256, 180, (x, w, h) => { x.fillStyle = '#efe8d2'; x.fillRect(0, 0, w, h); x.fillStyle = '#e6d6a0'; x.beginPath(); x.moveTo(0, 0); x.lineTo(150, 0); x.bezierCurveTo(110, 50, 70, 80, 20, 130); x.lineTo(0, 150); x.fill();
      x.strokeStyle = '#7aa7c7'; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(0, 160 - k * 10); x.bezierCurveTo(60, 110 - k * 12, 120, 80 - k * 12, 170 - k * 8, 0); x.stroke(); }
      x.fillStyle = '#4a6a85'; x.font = '9px serif'; for (let k = 0; k < 20; k++) x.fillText(String(10 + (k * 7) % 40), 120 + (k % 5) * 26, 60 + Math.floor(k / 5) * 26); x.strokeStyle = '#c0281e'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(235, 170); x.lineTo(170, 90); x.stroke(); });
    const cp = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.8), chart); cp.rotation.x = -Math.PI / 2; cp.position.y = 1.015; ct.add(cp);
    const rl = B(0.6, 0.008, 0.08, new THREE.MeshPhysicalMaterial({ color: 0xd6e4ea, transmission: 0.6, transparent: true, opacity: 0.6 }), 0.1, 1.02, 0.05); rl.rotation.y = 0.5; ct.add(rl);
    const div = new THREE.Group(); div.position.set(-0.3, 1.02, 0.15); ct.add(div); rod(div, V(0, 0, 0), V(0.08, 0.005, 0.1), 0.004, BRASS()); rod(div, V(0, 0, 0), V(-0.06, 0.005, 0.12), 0.004, BRASS());
    const lamp = new THREE.Group(); lamp.position.set(0.55, 1.0, -0.35); ct.add(lamp); rod(lamp, V(0, 0, 0), V(0, 0.45, 0), 0.012, BRASS()); rod(lamp, V(0, 0.45, 0), V(-0.25, 0.42, 0.2), 0.01, BRASS()); const sh = C(0.03, 0.08, 0.08, M(0x2e5d3a), -0.25, 0.38, 0.2, 14); lamp.add(sh); }
  for (const vx of [-0.45, 0.45]) { path(g, [V(vx, 0.1, -D / 2 + 0.72), V(vx, 1.25, -D / 2 + 0.72)], 0.035, BRASS()); const mo = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.12, 16, 1, true), BRASS()); mo.position.set(vx, 1.32, -D / 2 + 0.72); g.add(mo); }
  { const bin = B(0.4, 0.22, 0.18, mahD, W / 2 - 0.5, 1.1, D / 2 - 0.15); g.add(bin); const lid = B(0.4, 0.02, 0.18, mah, W / 2 - 0.5, 1.22, D / 2 - 0.15); g.add(lid);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.06), labelTex('BINOCULARS', '#e9e1c8', '#3a2a1a')); lab.position.set(W / 2 - 0.5, 1.1, D / 2 - 0.24); lab.rotation.y = Math.PI; g.add(lab); }
  // tavandan: pirinç gemi lambaları ve gösterge (rüzgâr, devir, dümen açısı)
  { const ov = new THREE.Group(); ov.name = 'overhead'; ov.position.set(0, H - 0.35, -D / 2 + 0.75); g.add(ov); ov.add(B(1.8, 0.3, 0.12, mahD, 0, 0, 0));
    for (let i = 0; i < 4; i++) { const gg = gauge(0.11); gg.position.set(-0.6 + i * 0.4, 0, 0.065); ov.add(gg); } }
  return { group: g, room: { W, D, H, wall: '#9a7556', floor: ['#5a3a28', '#4a2f20'], windows: true },
    views: [[1.8, 1.7, 1.4, -0.3, 1.0, -1.4, 62], [2.6, 1.7, -0.2, -1.6, 0.9, 1.0, 62]] };
}

// ---------------- Makine dairesi ----------------
export function engineProposal() {
  const g = new THREE.Group(), W = 7.8, D = 4.6, H = 3.2;
  const eng = M(0x3e6a5a, { metalness: 0.4, roughness: 0.55 }), dark = M(0x2a2e31, { metalness: 0.5, roughness: 0.5 }), red = M(0xb0302a, { roughness: 0.5 }),
    yel = M(0xe2b23a, { roughness: 0.5 }), pipeM = M(0x8a8f92, { metalness: 0.7, roughness: 0.4 }), lag = M(0xd9d2c0, { roughness: 0.95 }), alu = M(0xb9bfc2, { metalness: 0.8, roughness: 0.35 });
  // ana makine: 6 silindir sıralı, külbütör kapakları, egzoz manifoldu (izoleli), turbo, karter
  const me = new THREE.Group(); me.name = 'mainEngine'; me.position.set(-0.6, 0, -0.1); g.add(me);
  me.add(B(3.4, 0.7, 1.2, dark, 0, 0.35, 0), B(3.2, 0.9, 1.0, eng, 0, 1.15, 0), B(3.1, 0.25, 0.85, eng, 0, 1.72, 0));
  for (let i = 0; i < 6; i++) { const rc = rbox(0.42, 0.18, 0.7, 0.05, M(0x4c7a68, { metalness: 0.4, roughness: 0.45 })); rc.position.set(-1.3 + i * 0.52, 1.93, 0); me.add(rc);
    for (const s of [-1, 1]) me.add(C(0.02, 0.02, 0.06, alu, -1.3 + i * 0.52 + s * 0.15, 2.04, 0.2, 8));
    path(me, [V(-1.3 + i * 0.52, 1.7, 0.45), V(-1.3 + i * 0.52, 1.7, 0.75), V(-1.3 + i * 0.52, 1.95, 0.85)], 0.06, lag); }
  rod(me, V(-1.6, 1.95, 0.9), V(1.5, 1.95, 0.9), 0.14, lag);
  for (let i = 0; i < 8; i++) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.008, 4, 16), alu); band.position.set(-1.4 + i * 0.4, 1.95, 0.9); band.rotation.y = Math.PI / 2; me.add(band); }
  { const tc = new THREE.Group(); tc.position.set(1.75, 1.95, 0.6); me.add(tc); const h1 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.12, 10, 20), M(0x7a7f82, { metalness: 0.7, roughness: 0.4 })); h1.rotation.y = Math.PI / 2; tc.add(h1); tc.add(C(0.2, 0.2, 0.3, M(0x7a7f82, { metalness: 0.7 }), 0.18, 0, 0, 16).rotateZ(Math.PI / 2));
    path(tc, [V(0, 0.2, 0), V(0, 1.1, 0)], 0.17, lag); }
  for (let i = 0; i < 6; i++) { const door = C(0.12, 0.12, 0.03, M(0x2f5a4a, { metalness: 0.4 }), -1.3 + i * 0.52, 0.45, 0.61, 16); door.rotation.x = Math.PI / 2; me.add(door); }
  // manevra kolu ve göstergeli kontrol konsolu
  const cc = new THREE.Group(); cc.name = 'console'; cc.position.set(2.6, 0, -D / 2 + 0.45); g.add(cc);
  cc.add(B(1.6, 1.1, 0.6, M(0x7f8a8e, { metalness: 0.4, roughness: 0.5 }), 0, 0.55, 0)); const pan = B(1.6, 0.7, 0.1, M(0x5f6a6e, { metalness: 0.4 }), 0, 1.45, -0.22); pan.rotation.x = -0.25; cc.add(pan);
  for (let i = 0; i < 6; i++) { const gg = gauge(0.08); gg.position.set(-0.6 + (i % 3) * 0.6 + (i > 2 ? 0.3 : 0), 1.55 - Math.floor(i / 3) * 0.25, -0.16 + Math.floor(i / 3) * 0.06); gg.rotation.x = -0.25; cc.add(gg); }
  for (let i = 0; i < 6; i++) { const l = C(0.025, 0.025, 0.02, M([0x2bd17e, 0xd6a630, 0xc0281e][i % 3], { emissive: [0x2bd17e, 0xd6a630, 0xc0281e][i % 3], emissiveIntensity: 0.6 }), -0.5 + i * 0.2, 1.1, 0.31, 12); l.rotation.x = Math.PI / 2; cc.add(l); }
  { const lv = new THREE.Group(); lv.position.set(0.55, 1.1, 0.2); cc.add(lv); lv.add(B(0.2, 0.05, 0.25, dark)); const h = B(0.03, 0.35, 0.03, red); h.position.set(0, 0.17, 0); h.rotation.x = 0.4; lv.add(h); }
  // jeneratörler (2)
  for (const [x, z] of [[2.6, 1.2], [2.6, -0.35]]) { const gs = new THREE.Group(); gs.position.set(x, 0, z); g.add(gs);
    gs.add(B(1.7, 0.15, 0.7, dark, 0, 0.08, 0), B(0.9, 0.75, 0.6, M(0x2a5a8a, { metalness: 0.4, roughness: 0.5 }), -0.35, 0.52, 0)); const alt = C(0.3, 0.3, 0.6, M(0xa8a39a, { metalness: 0.4 }), 0.45, 0.48, 0, 20); alt.rotation.z = Math.PI / 2; gs.add(alt);
    gs.add(B(0.3, 0.2, 0.25, red, -0.35, 1.0, 0)); for (let i = 0; i < 4; i++) gs.add(C(0.04, 0.04, 0.12, alu, -0.65 + i * 0.2, 0.95, 0.2, 8)); }
  // pompalar, borular ve kırmızı volanlı vanalar (yakıt sarı, deniz suyu yeşil, yağ kahve bantlı)
  const pipeCols = [0xd6a630, 0x3e8a4e, 0x7a4a2a, 0x2a5a8a];
  for (let k = 0; k < 4; k++) { const y = 0.6 + k * 0.32, z = -D / 2 + 0.15 + k * 0.05;
    path(g, [V(-W / 2 + 0.2, y, z), V(1.4, y, z), V(1.4, y + 0.6 + k * 0.2, z), V(1.4, H - 0.2, z)], 0.04, pipeM);
    for (let i = 0; i < 4; i++) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.012, 4, 14), M(pipeCols[k])); band.position.set(-W / 2 + 0.6 + i * 1.3, y, z); band.rotation.y = Math.PI / 2; g.add(band); }
    const hw = handwheel(0.09, red); hw.position.set(-W / 2 + 1.2 + k * 0.7, y + 0.14, z + 0.05); g.add(hw); g.add(C(0.05, 0.05, 0.14, M(0x5a5f62, { metalness: 0.6 }), -W / 2 + 1.2 + k * 0.7, y + 0.05, z, 10)); }
  for (const x of [-W / 2 + 0.9, -W / 2 + 1.8]) { const pm = new THREE.Group(); pm.position.set(x, 0, -D / 2 + 0.75); g.add(pm); pm.add(B(0.5, 0.1, 0.35, dark, 0, 0.05, 0)); const body = C(0.14, 0.14, 0.32, M(0x3e6a8a, { metalness: 0.4 }), -0.08, 0.28, 0, 16); body.rotation.z = Math.PI / 2; pm.add(body); const mot = C(0.13, 0.13, 0.25, M(0x2f5a3a, { metalness: 0.4 }), 0.15, 0.28, 0, 16); mot.rotation.z = Math.PI / 2; pm.add(mot); }
  // ızgara iskele (sarı korkuluklu), basınçlı hava tüpleri, tezgâh ve mengene, varil
  const grate = cmat(128, 128, (x) => { x.fillStyle = '#3a3e41'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#5c6265'; for (let i = 0; i < 128; i += 8) { x.fillRect(i, 0, 3, 128); } for (let j = 0; j < 128; j += 16) x.fillRect(0, j, 128, 2); }, { metalness: 0.6, roughness: 0.5 });
  grate.map.repeat.set(6, 1);
  const cat = B(W - 0.4, 0.05, 0.9, grate, 0, 0.05, D / 2 - 0.55); g.add(cat);
  for (let x = -W / 2 + 0.3; x <= W / 2 - 0.2; x += 1.2) g.add(C(0.025, 0.025, 1.0, yel, x, 0.55, D / 2 - 1.0, 8));
  rod(g, V(-W / 2 + 0.3, 1.05, D / 2 - 1.0), V(W / 2 - 0.2, 1.05, D / 2 - 1.0), 0.025, yel); rod(g, V(-W / 2 + 0.3, 0.6, D / 2 - 1.0), V(W / 2 - 0.2, 0.6, D / 2 - 1.0), 0.02, yel);
  const airB = new THREE.Group(); airB.name = 'airBottles'; g.add(airB);
  for (let i = 0; i < 2; i++) { const bt = C(0.17, 0.17, 1.4, red, -W / 2 + 0.35 + i * 0.4, 0.75, 1.0, 18); airB.add(bt); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), red); cap.position.set(-W / 2 + 0.35 + i * 0.4, 1.45, 1.0); airB.add(cap); airB.add(handwheel(0.06, M(0x2a2a2a)).translateX(-W / 2 + 0.35 + i * 0.4).translateY(1.68).translateZ(1.0).rotateX(Math.PI / 2)); }
  { const wb = new THREE.Group(); wb.position.set(-W / 2 + 0.45, 0, -0.5); wb.rotation.y = Math.PI / 2; g.add(wb);
    wb.add(B(1.6, 0.06, 0.7, M(0x6b4a2c, { roughness: 0.7 }), 0, 0.88, 0), B(1.6, 0.85, 0.05, dark, 0, 0.43, -0.32), B(0.05, 0.85, 0.7, dark, -0.78, 0.43, 0), B(0.05, 0.85, 0.7, dark, 0.78, 0.43, 0));
    const vise = new THREE.Group(); vise.position.set(0.55, 0.91, 0.2); wb.add(vise); vise.add(B(0.18, 0.12, 0.12, M(0x2a5a8a, { metalness: 0.5 })), B(0.03, 0.03, 0.25, alu).translateY(0.02).translateZ(0.12));
    const board = B(1.4, 0.7, 0.02, M(0x8a7a5a), 0, 1.5, -0.34); wb.add(board);
    for (let i = 0; i < 7; i++) { const t = B(0.03, 0.22 + (i % 3) * 0.05, 0.02, i % 2 ? red : M(0x9aa2a6, { metalness: 0.8 }), -0.55 + i * 0.18, 1.5, -0.32); t.rotation.z = (i % 2 ? 0.1 : -0.1); wb.add(t); }
    const rag = B(0.25, 0.02, 0.2, M(0x7a6a4a, { roughness: 1 }), -0.3, 0.92, 0.1); rag.rotation.y = 0.4; wb.add(rag); }
  for (let i = 0; i < 3; i++) { const dr = C(0.29, 0.29, 0.88, M([0x2a5a8a, 0x8a2a1a, 0x2a2a2a][i], { metalness: 0.4, roughness: 0.6 }), W / 2 - 0.4 - i * 0.62, 0.44, D / 2 - 0.35 - (i === 1 ? 0.1 : 0), 18); g.add(dr); for (const y of [0.2, 0.68]) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.012, 4, 20), dr.material); hoop.rotation.x = Math.PI / 2; hoop.position.set(dr.position.x, y, dr.position.z); g.add(hoop); } }
  // floresanlar ve "ENGINE ROOM" tabelası
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.22), labelTex('DİKKAT · GÜRÜLTÜ', '#e2b23a', '#1a1a1a', 512, 112)); sign.position.set(-1.5, 2.4, -D / 2 + 0.01); g.add(sign);
  return { group: g, room: { W, D, H, wall: '#cfd1c8', floor: ['#4c4f4a', '#3e413c'] },
    views: [[2.4, 2.3, 2.0, -0.8, 1.2, -0.4, 62], [-3.4, 2.2, 2.0, 2.2, 0.8, -1.0, 64]] };
}

// ---------------- Ambar (boş, balastta) ----------------
export function holdProposal(W = 14, D = 6, H = 4.6, small = false) {
  const g = new THREE.Group();
  const rust = M(0x6a3a24, { roughness: 0.85, metalness: 0.2 }), rustD = M(0x4a2818, { roughness: 0.9 }), wood = M(0x8a6a44, { roughness: 0.85 }), woodOld = M(0x5e4a34, { roughness: 0.9 });
  // tank üstü: kalas (dunnage) yığınları, eski paletler, branda, halat kangalı
  for (let k = 0; k < 2; k++) { const st = new THREE.Group(); st.position.set(small ? -6 + k * 9 : -4.5 + k * 7.5, 0, small ? -1.9 + k * 0.2 : 1.6 - k * 3.2); st.rotation.y = k * 0.3; g.add(st);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const pl = B(2.6 - (r % 2) * 0.3, 0.06, 0.16, r % 2 ? woodOld : wood, (i % 2) * 0.05, 0.03 + r * 0.06, -0.5 + i * 0.2); pl.rotation.y = (i * 13 % 7 - 3) * 0.01; st.add(pl); } }
  for (let k = 0; k < 3; k++) { const pa = new THREE.Group(); pa.position.set(2.6 + k * 0.15, k * 0.15, 2.0); pa.rotation.y = k * 0.2; g.add(pa);
    for (let i = 0; i < 5; i++) pa.add(B(1.2, 0.02, 0.1, woodOld, 0, 0.13, -0.44 + i * 0.22)); for (const z of [-0.45, 0, 0.45]) pa.add(B(1.2, 0.1, 0.1, woodOld, 0, 0.06, z)); }
  { const tarp = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8, 10, 8), M(0x2f4a6a, { roughness: 0.9, side: THREE.DoubleSide })); const p = tarp.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 3) * 0.06 + Math.cos(p.getY(i) * 4) * 0.05 + 0.08); tarp.geometry.computeVertexNormals(); tarp.rotation.x = -Math.PI / 2; tarp.position.set(-1.2, 0.02, -1.8); g.add(tarp); }
  { const coil = new THREE.Group(); coil.position.set(5.4, 0, -1.6); g.add(coil); for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.42 - i * 0.03, 0.05, 6, 20), M(0x9a7a4a, { roughness: 0.95 })); t.rotation.x = Math.PI / 2; t.position.y = 0.05 + i * 0.09; coil.add(t); } }
  // bağlama zincirleri ve gergi
  { const ch = new THREE.Group(); ch.position.set(1.2, 0.03, 0.8); g.add(ch); for (let i = 0; i < 16; i++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 5, 10), M(0x5a4a3a, { metalness: 0.6, roughness: 0.6 })); l.scale.set(1, 1.6, 1); l.position.set(i * 0.1, 0.015, Math.sin(i * 0.5) * 0.2); l.rotation.set(Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0); ch.add(l); } }
  if (small) { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return { group: g }; }   // oyunda: yalnız ambar dağınıklığı
  // sintine kuyusu ızgarası, havalandırma kanalı, yan postalar, borda boyunca merdiven, gemi süpürgesi ve kürek
  const grate = M(0x3a3e41, { metalness: 0.6, roughness: 0.6 });
  for (const x of [-W / 2 + 0.5, W / 2 - 0.5]) { g.add(B(0.7, 0.02, 0.7, M(0x1a1a1a), x, 0.005, D / 2 - 0.5)); for (let i = 0; i < 7; i++) g.add(B(0.68, 0.03, 0.03, grate, x, 0.02, D / 2 - 0.8 + i * 0.1)); }
  g.add(B(0.6, H, 0.6, M(0xc0502e, { roughness: 0.6 }), W / 2 - 0.4, H / 2, -D / 2 + 0.4));
  for (let x = -W / 2 + 0.8; x < W / 2; x += 0.9) { g.add(B(0.1, H, 0.18, rustD, x, H / 2, -D / 2 + 0.09)); g.add(B(0.1, H, 0.18, rustD, x, H / 2, D / 2 - 0.09)); }
  { const lad = new THREE.Group(); lad.position.set(-W / 2 + 0.6, 0, -D / 2 + 0.3); g.add(lad); const lm = M(0x8a8e90, { metalness: 0.6 }); lad.add(B(0.05, H, 0.05, lm, -0.22, H / 2, 0), B(0.05, H, 0.05, lm, 0.22, H / 2, 0)); for (let i = 0; i < 15; i++) lad.add(C(0.015, 0.015, 0.44, lm, 0, 0.3 + i * 0.3, 0, 6).rotateZ(Math.PI / 2));
    for (let i = 0; i < 5; i++) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.015, 4, 16, Math.PI), lm); hoop.position.set(0, 2.3 + i * 0.5, 0.05); hoop.rotation.x = Math.PI / 2; lad.add(hoop); } }
  { const br = new THREE.Group(); br.position.set(3.4, 0, -0.6); br.rotation.z = 0.3; g.add(br); br.add(C(0.02, 0.02, 1.4, M(0x9a7a4a), 0, 0.7, 0, 6), B(0.45, 0.08, 0.1, M(0x3a2a1a), 0, 0.04, 0)); }
  { const sh = new THREE.Group(); sh.position.set(3.0, 0, -0.9); sh.rotation.set(0, 0.5, 0.25); g.add(sh); sh.add(C(0.02, 0.02, 1.2, M(0x9a7a4a), 0, 0.75, 0, 6)); const bl = B(0.28, 0.02, 0.34, M(0x5a5f62, { metalness: 0.6 }), 0, 0.12, 0.05); bl.rotation.x = 0.3; sh.add(bl); }
  // tavanda kapak altı kirişleri ve eski projektörler
  for (let x = -W / 2 + 1; x < W / 2; x += 2) g.add(B(0.2, 0.35, D, M(0x6e2f22, { roughness: 0.8 }), x, H - 0.17, 0));
  for (const x of [-4, 0, 4]) { const pr = new THREE.Group(); pr.position.set(x, H - 0.45, -D / 2 + 0.5); g.add(pr); pr.add(B(0.3, 0.25, 0.25, M(0x2a2e31, { metalness: 0.5 })), new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), M(0xfff2d0, { emissive: 0xffe8b0, emissiveIntensity: 1.2 })).translateZ(0.13)); pr.rotation.x = 0.5; }
  // su birikintisi ve pas lekeleri
  const pud = new THREE.MeshStandardMaterial({ color: 0x2a1e14, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.6 });
  for (const [x, z, r] of [[-2.5, 0.5, 0.9], [1.5, -1.3, 0.6], [4.8, 1.4, 0.7]]) { const p = new THREE.Mesh(new THREE.CircleGeometry(r, 24), pud); p.rotation.x = -Math.PI / 2; p.scale.y = 0.6; p.position.set(x, 0.012, z); g.add(p); }
  return { group: g, room: { W, D, H, wall: '#6a3a26', floor: ['#4e3624', '#4a3322'], rust: true, plates: true },
    views: [[-6.2, 2.0, 2.4, 3.0, 0.6, -1.0, 62], [4.6, 1.5, 2.2, 1.0, 0.3, -0.4, 58]] };
}
