// İşlerin gerçek hali: her işin aleti elde durur, kollar alete göre hesaplanır, bakış işin üstündedir.
// Ölçüler kişinin kendi uzayında: +z ileri, sağ el -x tarafında. Yeni iş eklenince buraya da eklenir (tools/gozcu/gorev.py denetler).
import * as THREE from 'three';
import { CUP_AT } from './pose.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const WOOD = () => M(0xb98d58, { roughness: 0.8 }), STEEL = () => M(0xaab2b8, { metalness: 0.7, roughness: 0.35 }), BLACK = () => M(0x1b1d20);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z), cyl = (r, h, m, x, y, z, r2 = r, n = 16) => mesh(new THREE.CylinderGeometry(r, r2, h, n), m, x, y, z);
// a ile b arasında çubuk; set() ile yeri değişir
function stick(r, m, r2 = r) { const o = mesh(new THREE.CylinderGeometry(r2, r, 1, 10), m); o.set = (a, b) => { const d = b.clone().sub(a); o.position.copy(a).lerp(b, 0.5); o.scale.set(1, d.length(), 1); o.quaternion.setFromUnitVectors(UP, d.normalize()); return o; }; return o; }
const S3 = x => x * x * (3 - 2 * x), lerp = (a, b, k) => a.clone().lerp(b, k);
// Çubuğu kavrayan el: k çubuğun boyunca yer
const hold = (P, s, a, b, k, f) => P.onRod(s, lerp(a, b, k), b.clone().sub(a).normalize(), f);
const FR = () => V(0.45, -0.25, 0.8), FL = () => V(-0.45, -0.25, 0.8);

const BUILD = {
  // Olta tamiri: sandıkta oturur, kamış dizinin üstünde; sol el sapı tutar, sağ el ip makarasını kamışın üstünde tutup ipi halkanın ayağına sarar
  net() {
    const g = new THREE.Group(), y = 0.585, z = 0.31, wood = WOOD(), dark = BLACK();
    g.add(box(0.36, 0.33, 0.3, wood, 0, 0.165, -0.05)); for (const h of [0.06, 0.165, 0.27]) g.add(box(0.37, 0.012, 0.31, M(0x7d5a34), 0, h, -0.05));
    const rod = new THREE.Group(); rod.name = 'olta'; rod.position.set(0, y, z); g.add(rod);
    const blank = stick(0.0085, dark, 0.004).set(V(0.42, 0, 0), V(-1.05, 0.05, 0)), cork = stick(0.012, M(0x9a6a3a, { roughness: 0.9 })).set(V(0.42, 0, 0), V(0.05, 0.012, 0)); rod.add(blank, cork);
    for (const x of [-0.13, -0.42, -0.72, -0.98]) { const k = mesh(new THREE.TorusGeometry(0.016, 0.0025, 6, 14), STEEL(), x, 0.0143 - x * 0.034 + 0.018, 0); k.rotation.y = Math.PI / 2; rod.add(k); }
    const reel = cyl(0.028, 0.045, STEEL(), 0.02, -0.022, 0.01); reel.rotation.x = Math.PI / 2; rod.add(reel);
    const spool = cyl(0.014, 0.05, M(0xc23a2a), 0, 0, 0); spool.name = 'iplik'; g.add(spool); const thread = stick(0.0012, M(0xf2e6d0)); g.add(thread);
    const wrap = cyl(0.0125, 0.03, M(0xc23a2a), -0.13, 0.0185, 0); wrap.rotation.z = Math.PI / 2; rod.add(wrap);
    const bx = new THREE.Group(); bx.position.set(0.42, 0, 0.12); bx.add(box(0.26, 0.11, 0.16, M(0x2f6b4a), 0, 0.055, 0), box(0.26, 0.012, 0.16, M(0x3d8059), 0, 0.17, -0.085), box(0.02, 0.012, 0.05, STEEL(), 0, 0.115, 0.07)); bx.children[1].rotation.x = -1.2; g.add(bx);
    let a = 0; const at = V();
    return { g, tool: ['olta', 'iplik'], lean: 0.2, look: V(-0.1, y, z), step(dt, t) { a = Math.sin(t * 2.4) * 0.62 - 0.22; at.set(-0.13, y + 0.02 + Math.cos(a) * 0.1, z + Math.sin(a) * 0.1); spool.position.copy(at).x += Math.sin(t * 0.7) * 0.012;   // el kamışın üstünde gidip gelir, ipi gererek sarar: kamışın içinden geçmez
      spool.rotation.z = Math.PI / 2; thread.set(spool.position.clone(), V(-0.13, y + 0.019, z)); },
      arms(P) { P.onRod('l', V(0.16, y + 0.008, z), V(-1, 0.03, 0).normalize(), V(0, -0.3, 0.9)); P.onRod('r', spool.position, V(1, 0, 0), V(0, -0.3, 0.9)); } };
  },
  // Pas sök, boya: uzun saplı rulo küpeşte sacında aşağı yukarı gider; öbür elde boya kovası
  paint() {
    const g = new THREE.Group(), pole = stick(0.0105, WOOD()), roll = cyl(0.026, 0.13, M(0x2a55a8, { roughness: 0.9 })), frame = stick(0.004, STEEL()), can = new THREE.Group(); pole.name = 'rulo'; can.name = 'boya kovası';
    roll.rotation.z = Math.PI / 2; g.add(pole, roll, frame, can); can.add(cyl(0.062, 0.11, M(0xd9dcdf, { metalness: 0.5 }), 0, -0.13, 0, 0.056), cyl(0.056, 0.004, M(0x2a55a8, { roughness: 0.3 }), 0, -0.078, 0), box(0.09, 0.05, 0.002, M(0x2a55a8), 0, -0.13, 0.0615));
    for (const s of [-1, 1]) can.add(stick(0.0022, STEEL()).set(V(0, 0, s * 0.03), V(0, -0.08, s * 0.06))); const bail = cyl(0.0105, 0.075, WOOD()); bail.rotation.x = Math.PI / 2; can.add(bail);
    const drip = box(0.3, 0.006, 0.18, M(0xb9b19c), 0.02, 0.006, 0.3); g.add(drip);
    let a = V(), b = V();
    return { g, tool: ['rulo', 'boya kovası'], lean: 0.16, look: V(-0.06, 0.5, 0.42), step(dt, t) { const h = Math.sin(t * 1.9), x = -0.07 + Math.sin(t * 0.33) * 0.05; roll.position.set(x, 0.47 + h * 0.09, 0.375); roll.rotation.x = h * 3; b.copy(roll.position).add(V(0, 0.03, -0.035)); a.set(-0.06, 0.79 + h * 0.055, 0.22); pole.set(a, b); frame.set(b, roll.position); can.position.set(0.185, 0.64, 0.1); can.rotation.x = Math.sin(t * 1.9) * 0.05; },
      arms(P) { hold(P, 'r', a, b, 0.2, FR()); P.onRod('l', can.position, V(0, 0, 1), V(-0.2, -1, 0)); } };
  },
  // Harita: pergelle mevki ölçer, öbür eliyle paralel cetveli tutar
  chart() {
    const g = new THREE.Group(), y = 0.702, z = 0.36, dv = new THREE.Group(), rl = new THREE.Group(), br = M(0xc9a24a, { metalness: 0.8, roughness: 0.3 }); dv.name = 'pergel'; rl.name = 'paralel cetvel'; g.add(dv, rl);
    const la = stick(0.0035, br, 0.0018), lb = stick(0.0035, br, 0.0018), hd = cyl(0.0105, 0.05, br, 0, 0.145, 0); dv.add(la, lb, hd); for (const s of [0, 1]) rl.add(box(0.3, 0.006, 0.026, M(0x1d2023, { roughness: 0.4 }), s * 0.012, 0.004, s * 0.04)); for (const s of [-0.09, 0.09]) rl.add(box(0.012, 0.004, 0.05, br, s, 0.009, 0.02)); const nb = cyl(0.0115, 0.034, br, 0.02, 0.024, 0.0); rl.add(nb); rl.position.set(0.13, y, z + 0.02); rl.rotation.y = 0.12;
    const dot = box(0.012, 0.001, 0.012, M(0xc0281e), -0.05, y + 0.001, z + 0.03); g.add(dot); const p = V();
    return { g, tool: ['pergel', 'paralel cetvel'], lean: 0.26, look: V(0, y, z + 0.06), step(dt, t) { const c = t * 0.6, k = Math.floor(c) + S3(Math.min(1, (c % 1) * 2.2)), x = -0.09 + ((k % 4) < 2 ? k % 4 : 4 - k % 4) * 0.035, up = Math.max(0, Math.sin(Math.min(1, (c % 1) * 2.2) * Math.PI)) * 0.018; dv.position.set(x, y + up, z); la.set(V(0, 0.125, 0), V(-0.018, 0.001, 0.006)); lb.set(V(0, 0.125, 0), V(0.018, 0.001, -0.006)); },
      arms(P) { p.copy(dv.position).y += 0.145; P.onRod('r', p, V(0, 1, 0), V(0.5, 0, 0.75)); P.onRod('l', V(0.02, 0.026, 0).applyEuler(rl.rotation).add(rl.position), V(0, 1, 0), V(-0.5, 0, 0.8)); } };
  },
  // Tank iskandili: şerit metrenin ucundaki ağırlığı borudan sarkıtır, geri sarar
  sound() {
    const g = new THREE.Group(), st = STEEL(), reel = new THREE.Group(), tape = stick(0.0035, M(0xe9d9a0)), bob = cyl(0.01, 0.06, M(0xb08a4a, { metalness: 0.8, roughness: 0.3 })), hd = cyl(0.0115, 0.085, BLACK(), 0.0, 0, 0); reel.name = 'iskandil makarası'; hd.rotation.z = Math.PI / 2; g.add(reel, tape, bob);
    const dr = new THREE.Group(); reel.add(dr); dr.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.022, 24).rotateZ(Math.PI / 2), st), mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.026, 20).rotateZ(Math.PI / 2), M(0xe9d9a0))); hd.position.x = 0.055; reel.add(hd); const cr = cyl(0.011, 0.07, WOOD()); cr.rotation.z = Math.PI / 2; dr.add(cr);
    g.add(cyl(0.045, 0.14, st, 0, 0.07, 0.36), cyl(0.056, 0.02, st, 0, 0.13, 0.36), cyl(0.034, 0.004, BLACK(), 0, 0.142, 0.36)); const cap = cyl(0.05, 0.022, M(0xb3261e), 0.12, 0.011, 0.36); g.add(cap); let a = 0; const c = V(), q = V();
    return { g, tool: ['iskandil makarası'], lean: 0.12, look: V(0, 0.5, 0.42), step(dt, t) { const k = Math.sin(t * 0.5) * 0.5 + 0.5, v = Math.cos(t * 0.5); a += dt * v * 5; reel.position.set(0, 0.74, 0.25); dr.rotation.x = a; cr.position.set(-0.048, 0.036, 0); const y = 0.19 + (1 - k) * 0.3; bob.position.set(0, k > 0.55 ? 0.06 : y, 0.36); bob.visible = k <= 0.55; tape.set(V(0, 0.735, 0.298), V(0, k > 0.55 ? 0.1 : y + 0.03, 0.36)); },
      arms(P) { q.set(-0.048, 0.036, 0).applyAxisAngle(V(1, 0, 0), a).add(reel.position); P.onRod('r', q, V(1, 0, 0), V(0, -0.3, 0.9)); P.onRod('l', c.copy(reel.position).add(V(0.062, 0, 0)), V(-1, 0, 0), V(0, 0.15, 0.95)); } };
  },
  // Güverteyi yıka: paspas ve deniz suyu kovası
  wash() {
    const g = new THREE.Group(), pole = stick(0.0105, WOOD()), mop = new THREE.Group(), wet = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), M(0x3a1512, { transparent: true, opacity: 0.42, roughness: 0.05, metalness: 0.3 })); pole.name = 'paspas'; wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.006, 0.52); wet.scale.set(1.2, 0.8, 1); g.add(pole, mop, wet);
    mop.add(cyl(0.03, 0.05, M(0x9aa2a8, { metalness: 0.5 }), 0, 0.075, 0)); for (let i = 0; i < 16; i++) { const q = i / 16 * Math.PI * 2, s = stick(0.009, M(i % 2 ? 0xe6e2d6 : 0xd2cdbf, { roughness: 1 }), 0.007).set(V(Math.cos(q) * 0.016, 0.06, Math.sin(q) * 0.016), V(Math.cos(q) * (0.075 + (i % 3) * 0.012), 0.012, Math.sin(q) * (0.075 + (i % 3) * 0.012))); mop.add(s); }
    const bk = new THREE.Group(); bk.position.set(-0.42, 0, 0.28); bk.add(cyl(0.09, 0.17, M(0xc9cfd2, { metalness: 0.7, roughness: 0.35 }), 0, 0.085, 0, 0.068), cyl(0.084, 0.004, M(0x4d7f92, { roughness: 0.05 }), 0, 0.15, 0)); const hn = mesh(new THREE.TorusGeometry(0.085, 0.004, 6, 20, Math.PI), STEEL(), 0, 0.165, 0); hn.rotation.set(-1.2, 0, 0); bk.add(hn); g.add(bk);
    let a = V(), b = V();
    return { g, tool: ['paspas'], lean: 0.2, look: V(0, 0.05, 0.62), step(dt, t) { const h = Math.sin(t * 2.1); b.set(h * 0.1, 0.09, 0.47 + Math.abs(h) * 0.03); a.set(-0.06 + h * 0.02, 0.91, 0.22); pole.set(b, a); mop.position.set(b.x, 0, b.z); mop.rotation.y = h * 0.9; }, arms(P) { hold(P, 'l', b, a, 0.95, V(-0.5, 0.1, 0.8)); hold(P, 'r', b, a, 0.75, V(0.5, 0.1, 0.8)); } };
  },
  // Bulaşık: bir elde tabak, öbüründe sünger
  dishes() {
    const g = new THREE.Group(), pl = new THREE.Group(), wh = M(0xf4f2ec, { roughness: 0.25 }), sp = new THREE.Group(), sb = box(0.05, 0.026, 0.07, M(0xe9c23a, { roughness: 1 }), 0, 0, 0); pl.name = 'tabak'; sp.name = 'sünger'; g.add(pl, sp); sp.add(sb, box(0.05, 0.008, 0.07, M(0x3f8a4a, { roughness: 1 }), 0, 0.017, 0));
    pl.add(mesh(new THREE.LatheGeometry([[0, 0.004], [0.05, 0.004], [0.082, 0.015], [0.084, 0.012], [0.052, -0.002], [0, -0.002]].map(e => new THREE.Vector2(...e)), 32), wh)); pl.children[0].material.side = THREE.DoubleSide; pl.position.set(0.05, 0.75, 0.29); pl.rotation.set(0.95, 0, -0.12);
    for (let i = 0; i < 4; i++) { const q = pl.children[0].clone(); q.position.set(0.3, 0.632 + i * 0.013, 0.33); g.add(q); } const foam = M(0xffffff, { roughness: 0.4, transparent: true, opacity: 0.85 }); for (let i = 0; i < 22; i++) { const q = i * 2.4; g.add(mesh(new THREE.SphereGeometry(0.012 + (i % 4) * 0.005, 8, 6), foam, Math.cos(q) * 0.11 * Math.sqrt(i / 22), 0.575, 0.41 + Math.sin(q) * 0.08 * Math.sqrt(i / 22))); }
    const p = V(), e = V();
    return { g, tool: ['tabak', 'sünger'], lean: 0.2, look: V(0.03, 0.74, 0.3), step(dt, t) { const q = t * 4.2; p.set(Math.cos(q) * 0.028, 0.026, Math.sin(q) * 0.028).applyEuler(pl.rotation).add(pl.position); sp.position.copy(p); sp.rotation.copy(pl.rotation); },
      arms(P) { const n = V(0, 1, 0).applyEuler(pl.rotation), u = V(-1, 0, 0).applyEuler(pl.rotation); const q = P.palmQ('r', V(0.55, 0.15, 0.5).addScaledVector(n, -V(0.55, 0.15, 0.5).dot(n)).normalize(), n.clone().negate()); P.arm('r', p.clone().addScaledVector(n, 0.028).sub(P.inHand('r', [0.085, 0, 0], q)), q, 0.12, V(-0.7, -0.6, -0.3));
        e.set(0.078, 0.01, 0).applyEuler(pl.rotation).add(pl.position); P.onRod('l', e, V(0, 0, -1).applyEuler(pl.rotation).normalize(), V(-0.7, 0.1, 0.5)); } };
  },
  // Ambarı temizle: iki elle süpürür
  clean() {
    const g = new THREE.Group(), pole = stick(0.0105, WOOD()), head = new THREE.Group(), dust = box(0.26, 0.012, 0.05, M(0x6b4a30, { roughness: 1 })); pole.name = 'süpürge'; g.add(pole, head, dust);
    head.add(box(0.26, 0.035, 0.05, M(0x7a4c26), 0, 0.075, 0), box(0.25, 0.06, 0.04, M(0x3a2c1e, { roughness: 1 }), 0, 0.03, 0)); const bk = new THREE.Group(); bk.position.set(0.42, 0, 0.1); bk.add(cyl(0.085, 0.16, M(0x3f7fb5), 0, 0.08, 0, 0.065), cyl(0.08, 0.004, M(0x7f98a0, { roughness: 0.1 }), 0, 0.14, 0)); g.add(bk);
    let a = V(), b = V();
    return { g, tool: ['süpürge'], lean: 0.2, look: V(0, 0.05, 0.6), step(dt, t) { const h = Math.sin(t * 1.7), l = Math.max(0, Math.cos(t * 1.7)) * 0.02; b.set(-0.02 + h * 0.05, 0.085 + l, 0.46 + h * 0.1); a.set(-0.03 - h * 0.015, 0.92, 0.2 + h * 0.03); pole.set(b, a); head.position.set(b.x, l, b.z); dust.position.set(0, 0.007, 0.62); },
      arms(P) { hold(P, 'l', b, a, 0.95, V(-0.5, 0.1, 0.8)); hold(P, 'r', b, a, 0.75, V(0.5, 0.1, 0.8)); } };
  },
  // Yağmur suyu: brandanın ipini iki elle çekip gerer
  rain() {
    const g = new THREE.Group(), rope = stick(0.0095, M(0xd8c79a, { roughness: 0.9 })), tail = stick(0.0095, M(0xd8c79a, { roughness: 0.9 })), coil = mesh(new THREE.TorusGeometry(0.09, 0.011, 6, 20), M(0xd8c79a), 0.1, 0.014, 0.16); rope.name = 'branda ipi'; coil.rotation.x = Math.PI / 2; g.add(rope, tail, coil);
    const far = V(0, 1.72, 1.06), b = V(); let k = 0;
    return { g, tool: ['branda ipi'], lean: 0.02, look: V(0, 1.5, 1), step(dt, t) { k = Math.sin(t * 1.6) * 0.5 + 0.5; b.set(-0.02, 0.76 - k * 0.05, 0.17 - k * 0.04); rope.set(b, far); tail.set(V(0.09, 0.02, 0.15), b); this.lean = 0.05 - k * 0.12; },
      arms(P) { hold(P, 'r', b, far, 0.02, V(0.5, -0.2, 0.7)); hold(P, 'l', b, far, 0.135, V(-0.5, -0.2, 0.7)); } };
  },
  // Jeneratörü çalıştır: kurma kolunu çevirir
  gen() {
    const g = new THREE.Group(), C = V(-0.02, 0.7, 0.3), crank = new THREE.Group(), arm = box(0.022, 0.085, 0.012, STEEL(), 0, 0.034, 0), kn = cyl(0.0115, 0.085, M(0xb3261e), 0, 0.068, -0.045); kn.rotation.x = Math.PI / 2; crank.name = 'kurma kolu'; crank.add(arm, kn, mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 14).rotateX(Math.PI / 2), STEEL(), 0, 0, 0.02)); crank.position.copy(C);
    g.add(box(0.2, 0.19, 0.1, M(0x37536e), -0.02, 0.7, 0.385), box(0.1, 0.62, 0.07, M(0x4a5258), -0.02, 0.31, 0.39), crank); const bar = cyl(0.0105, 0.13, BLACK(), 0.13, 0.81, 0.34); bar.name = 'gaz kolu'; g.add(bar, stick(0.006, STEEL()).set(V(0.13, 0.75, 0.34), V(0.06, 0.74, 0.37)));
    let a = 0;
    return { g, tool: ['kurma kolu', 'gaz kolu'], lean: 0.17, look: C, step(dt) { a -= dt * 3.6; crank.rotation.z = a; }, arms(P) { const p = V(-Math.sin(a) * 0.068, Math.cos(a) * 0.068, -0.045).add(C); P.onRod('r', p, V(0, 0, 1), V(0.6, -0.75, 0)); P.onRod('l', V(0.13, 0.81, 0.34), V(0, 1, 0), V(-0.4, 0, 0.9)); } };
  },
  // Makine bakımı: tezgâhta filtreyi tutar, fırçayla temizler
  maint() {
    const g = new THREE.Group(), y = 0.755, z = 0.3, fil = new THREE.Group(), br = stick(0.0105, WOOD()), hd = box(0.03, 0.02, 0.05, M(0x2b2b2b, { roughness: 1 })); fil.name = 'filtre'; br.name = 'fırça'; fil.position.set(0.05, y, z); fil.rotation.z = Math.PI / 2; g.add(fil, br, hd);
    fil.add(cyl(0.034, 0.13, M(0xe0c06a, { roughness: 0.9 }))); for (let i = 0; i < 14; i++) { const q = i / 14 * Math.PI * 2; fil.add(box(0.004, 0.12, 0.008, M(0xa88838), Math.cos(q) * 0.035, 0, Math.sin(q) * 0.035)); } for (const h of [-0.068, 0.068]) fil.add(cyl(0.039, 0.01, BLACK(), 0, h, 0)); fil.add(cyl(0.0115, 0.12, STEEL(), 0, -0.13, 0));
    const oil = new THREE.Group(); oil.position.set(-0.27, 0.686, 0.34); oil.add(cyl(0.04, 0.07, M(0xb3261e), 0, 0.035, 0, 0.045), cyl(0.012, 0.05, STEEL(), 0, 0.09, 0, 0.03), stick(0.004, STEEL()).set(V(0, 0.11, 0), V(0.07, 0.16, 0))); g.add(oil, box(0.13, 0.006, 0.1, M(0xb9b19c, { roughness: 1 }), 0.3, 0.689, 0.36));
    let a = V(), b = V();
    return { g, tool: ['filtre', 'fırça'], lean: 0.14, look: V(0.02, y, z), step(dt, t) { const h = Math.sin(t * 5); b.set(0.02 + h * 0.04, y + 0.05, z - 0.004); hd.position.copy(b); a.set(-0.14 + h * 0.03, y + 0.09, z - 0.07); br.set(a, b); fil.rotation.x = t * 0.35; }, arms(P) { hold(P, 'r', a, b, 0.2, V(0.1, -0.6, 0.8)); P.onRod('l', V(0.18, y, z), V(-1, 0, 0), V(0, -0.3, 0.9)); } };
  },
  // Tatlı su yapıcı: iki elle vanayı açar
  water() {
    const g = new THREE.Group(), C = V(0, 0.74, 0.225), w = new THREE.Group(); w.name = 'vana'; w.position.copy(C); const red = M(0xb3261e, { roughness: 0.4 }); w.add(mesh(new THREE.TorusGeometry(0.098, 0.0105, 10, 32), red)); for (let i = 0; i < 3; i++) { const s = box(0.19, 0.012, 0.01, red); s.rotation.z = i * Math.PI / 3; w.add(s); } g.add(w, mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 12).rotateX(Math.PI / 2), STEEL(), 0, 0.74, 0.27));
    let a = 0;
    return { g, tool: ['vana'], lean: 0.1, look: C, step(dt, t) { a = Math.sin(t * 1.4) * 0.6; w.rotation.z = a; }, arms(P) { for (const [s, q] of [['r', Math.PI], ['l', 0]]) { const c = Math.cos(a + q), n = Math.sin(a + q); P.onRod(s, V(c * 0.098, n * 0.098, 0).add(C), s === 'l' ? V(-n, c, 0) : V(n, -c, 0), V(0, 0, 1)); } } };
  },
  // Telsiz nöbeti: el mikrofonu ağzında, öbür el rafın kenarında; kulağı telsizde
  radio() {
    const g = new THREE.Group(), mic = new THREE.Group(), cord = [], N = 14, cm = BLACK(); mic.name = 'telsiz mikrofonu'; mic.add(box(0.036, 0.062, 0.022, cm), cyl(0.0125, 0.003, M(0x777d82, { metalness: 0.5 }), 0, 0.012, -0.012), box(0.006, 0.03, 0.012, M(0xb3261e), 0.02, 0.008, 0)); mic.children[1].rotation.x = Math.PI / 2; g.add(mic);
    for (let i = 0; i < N; i++) { const c = stick(0.0032, cm); cord.push(c); g.add(c); } let up = 0;
    return { g, tool: ['telsiz mikrofonu'], lean: 0.05, look: V(0.02, 1.1, 0.5), step(dt, t) { const q = Math.sin(t * 0.55) * 1.6; up += ((q > -0.4 ? 1 : 0) - up) * Math.min(1, dt * 2.5); },
      arms(P) { const m = P.mouth(), k = up * up * (3 - 2 * up), p = lerp(V(-0.1, 0.86, 0.13), m.add(V(-0.012, -0.018, 0.04)), k); mic.position.copy(p); mic.rotation.set(-0.15 + (1 - k) * 0.4, 0, 0); const ax = V(0, 1, 0).applyQuaternion(mic.quaternion); P.grip('r', p, ax, V(0.75, 0.05, 0.55), [CUP_AT[0], 0.004, CUP_AT[2]], V(-0.5, -0.8, -0.2), false);
        const a = p.clone().addScaledVector(ax, -0.03), b = V(0.06, 1.05, 0.3), pt = i => { const u = i / N, o = lerp(a, b, u); o.y -= Math.sin(Math.PI * u) * 0.16; return o; }; for (let i = 0; i < N; i++) cord[i].set(pt(i), pt(i + 1));
        P.onRod('l', V(0.15, 0.975, 0.2), V(-1, 0, 0), V(0, -0.2, 0.95)); } };
  },
  // Gece olayı: telefonu havaya kaldırıp çekim arar, ekranı yüzüne ışık verir (en_zeynep)
  phone() {
    const g = new THREE.Group(), p = new THREE.Group(); p.name = 'telefon'; p.add(box(0.05, 0.104, 0.007, BLACK()), box(0.045, 0.096, 0.001, new THREE.MeshBasicMaterial({ color: 0xbfe0ff }), 0, 0, -0.0042)); g.add(p); const lk = V(-0.13, 1.3, 0.3), at = V();
    return { g, tool: ['telefon'], lean: -0.02, look: lk, step(dt, t) { at.set(-0.14 + Math.sin(t * 0.6) * 0.05, 1.3 + Math.sin(t * 0.9) * 0.015, 0.27); lk.copy(at); p.position.copy(at); p.rotation.set(-0.35, 0, Math.sin(t * 0.6) * 0.12); },
      arms(P) { const ax = V(0, 1, 0).applyQuaternion(p.quaternion); P.onRod('r', at.clone().addScaledVector(ax, -0.03), ax, V(0.35, 0.3, 0.88)); } };
  },
  // Gece olayı: elinde konserveyle donup kalır (s2n_theft); şişeyi elinde tutar (n_bottle)
  can() {
    const g = new THREE.Group(), p = new THREE.Group(), at = V(-0.13, 0.86, 0.24); p.name = 'konserve'; p.add(cyl(0.026, 0.07, STEEL(), 0, 0, 0), cyl(0.0265, 0.052, M(0xb23a2c), 0, 0, 0)); p.position.copy(at); g.add(p);
    return { g, tool: ['konserve'], lean: 0.02, look: null, step() {}, arms(P) { P.onRod('r', at, UP, V(0.55, 0, 0.83)); } };
  },
  bottle() {
    const g = new THREE.Group(), p = new THREE.Group(), at = V(-0.14, 0.88, 0.25), gl = M(0x2f5a35, { roughness: 0.2, metalness: 0.1 }); p.name = 'şişe'; p.add(cyl(0.022, 0.11, gl, 0, 0, 0), cyl(0.009, 0.03, gl, 0, 0.07, 0, 0.022), cyl(0.0085, 0.04, gl, 0, 0.1, 0), cyl(0.0225, 0.045, M(0xd9cba6), 0, -0.01, 0)); g.add(p);
    return { g, tool: ['şişe'], lean: 0.02, look: null, step(dt, t) { at.set(-0.14, 0.88 + Math.sin(t * 1.6) * 0.012, 0.25); p.position.copy(at); }, arms(P) { P.onRod('r', at, UP, V(0.55, 0, 0.83)); } };
  },
  // Köprüüstü vardiyası: dürbünle ufku tarar
  watch() {
    const g = new THREE.Group(), bi = new THREE.Group(), k = BLACK(); bi.name = 'dürbün'; g.add(bi);
    for (const s of [-1, 1]) { const a = mesh(new THREE.CylinderGeometry(0.0205, 0.0165, 0.075, 16).rotateX(Math.PI / 2), k, s * 0.0245, 0, 0.055), e = mesh(new THREE.CylinderGeometry(0.0115, 0.012, 0.03, 14).rotateX(Math.PI / 2), k, s * 0.0215, 0, 0.004), l = mesh(new THREE.CircleGeometry(0.0175, 18), M(0x5a7f9a, { roughness: 0.05, metalness: 0.4 }), s * 0.0245, 0, 0.0931); bi.add(a, e, l); } bi.add(box(0.022, 0.012, 0.05, k, 0, 0.002, 0.045));
    let yaw = 0, lk = V(0, 1.12, 4), up = 1;
    return { g, tool: ['dürbün'], lean: 0.03, look: lk, step(dt, t) { yaw = Math.sin(t * 0.22) * 0.5; lk.set(Math.sin(yaw) * 4, 1.13, Math.cos(yaw) * 4); },
      arms(P) { const m = P.mouth(), q = P.headD(), e = V(0, 0.047, 0.012).applyQuaternion(q).add(m); bi.position.copy(e); bi.quaternion.copy(q); const f = V(0, 0, 1).applyQuaternion(q), u = V(0, 1, 0).applyQuaternion(q), r = V(1, 0, 0).applyQuaternion(q); for (const [s, x] of [['r', -1], ['l', 1]]) P.onRod(s, e.clone().addScaledVector(r, x * 0.0245).addScaledVector(f, 0.055), f.clone().negate(), u.clone().addScaledVector(r, -x * 0.25)); } };
  },
  // Yemek pişir: kepçeyle tencereyi karıştırır, öbür eli ocağın rayında
  cook() {
    const g = new THREE.Group(), l = stick(0.0065, STEEL()), h = stick(0.0105, WOOD()), cup = mesh(new THREE.SphereGeometry(0.03, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xc9ced1, { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide })), soup = cyl(0.082, 0.004, M(0xa8501f, { roughness: 0.35 }), -0.03, 0.716, 0.348); h.name = 'kepçe'; g.add(l, h, cup, soup);
    let a = V(), b = V(), m = V();
    return { g, tool: ['kepçe'], lean: 0.13, look: V(-0.03, 0.7, 0.35), step(dt, t) { const q = t * 1.8; b.set(-0.03 + Math.cos(q) * 0.036, 0.69, 0.348 + Math.sin(q) * 0.036); a.set(-0.09 + Math.cos(q) * 0.02, 0.97, 0.19 + Math.sin(q) * 0.02); m.copy(b).lerp(a, 0.5); l.set(b, m); h.set(m, a); cup.position.copy(b); }, arms(P) { hold(P, 'r', m, a, 0.62, V(0.5, 0, 0.8)); P.onRod('l', V(0.15, 0.685, 0.218), V(-1, 0, 0), V(0, -0.45, 0.9)); } };
  },
  // Ekmek: tezgâhta merdaneyle hamur açar
  bread() {
    const g = new THREE.Group(), y = 0.617, pin = new THREE.Group(); pin.name = 'merdane'; const wd = WOOD(); const a = cyl(0.023, 0.17, wd); a.rotation.z = Math.PI / 2; pin.add(a); for (const s of [-1, 1]) { const h = cyl(0.0112, 0.09, M(0x8a5a30), s * 0.128, 0, 0); h.rotation.z = Math.PI / 2; pin.add(h); }
    const dough = cyl(0.098, 0.016, M(0xf0e2c0, { roughness: 0.9 }), 0, y + 0.022, 0.31, 0.104, 28); g.add(box(0.36, 0.014, 0.23, M(0xc79f68), 0, y + 0.007, 0.33), dough, pin); for (const [x, z, r] of [[0.14, 0.4, 0.03], [-0.13, 0.395, 0.034]]) g.add(mesh(new THREE.SphereGeometry(r, 14, 10).scale(1, 0.7, 1), M(0xf0e2c0, { roughness: 0.9 }), x, y + 0.03, z));
    const p = V();
    return { g, tool: ['merdane'], lean: 0.33, look: V(0, y, 0.29), step(dt, t) { const h = Math.sin(t * 2.4); p.set(0, y + 0.053, 0.29 + h * 0.045); pin.position.copy(p); a.rotation.x = h * 2; dough.scale.set(1 + h * 0.02, 1, 1 + Math.cos(t * 2.4) * 0.03); }, arms(P) { P.onRod('r', V(-0.13, 0, 0).add(p), V(1, 0, 0), V(0, -0.35, 0.9)); P.onRod('l', V(0.13, 0, 0).add(p), V(-1, 0, 0), V(0, -0.35, 0.9)); } };
  },
  // ---------- Dönüşümlü işler ----------
  // Sintineyi bas: iki elle tulumba kolu
  bilge() {
    const g = new THREE.Group(), bar = cyl(0.0105, 0.3, WOOD()), lv = stick(0.009, STEEL()), rodP = stick(0.007, STEEL()), pv = V(0, 0.52, 0.46), p = V(0, 0.72, 0.28); bar.name = 'tulumba kolu'; bar.rotation.z = Math.PI / 2;
    g.add(cyl(0.055, 0.4, M(0x2f6b4a), 0, 0.2, 0.46), cyl(0.062, 0.02, STEEL(), 0, 0.4, 0.46), box(0.2, 0.03, 0.2, M(0x4a5258), 0, 0.015, 0.46), stick(0.012, STEEL()).set(V(0, 0.4, 0.46), pv), bar, lv, rodP);
    const hose = mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 22), BLACK(), 0.2, 0.018, 0.48); hose.rotation.x = Math.PI / 2; g.add(hose);
    return { g, tool: ['tulumba kolu'], lean: 0.18, look: V(0, 0.6, 0.4), step(dt, t) { p.y = 0.71 + Math.sin(t * 2.6) * 0.06; bar.position.copy(p); lv.set(pv, p); rodP.set(V(0, 0.4, 0.46), V(0, 0.5 - Math.sin(t * 2.6) * 0.02, 0.44)); this.lean = 0.18 - Math.sin(t * 2.6) * 0.03; },
      arms(P) { P.onRod('r', V(-0.1, 0, 0).add(p), V(1, 0, 0), V(0, -0.35, 0.9)); P.onRod('l', V(0.1, 0, 0).add(p), V(-1, 0, 0), V(0, -0.35, 0.9)); } };
  },
  // Yakıt filtresi: sol el kabı üstünden tutar, sağ el kayış anahtarını ileri geri çevirir
  fuel() {
    const g = new THREE.Group(), C = V(0.05, 0, 0.32), wr = stick(0.0105, STEEL()), knob = cyl(0.0115, 0.08, BLACK(), C.x, 0.895, C.z), band = mesh(new THREE.TorusGeometry(0.045, 0.005, 8, 24), STEEL(), C.x, 0.775, C.z), p = V(), e = V(); wr.name = 'kayış anahtarı'; knob.name = 'filtre kabı'; band.rotation.x = Math.PI / 2;
    g.add(cyl(0.042, 0.13, M(0xd9a441, { metalness: 0.3 }), C.x, 0.755, C.z), cyl(0.046, 0.03, M(0x37536e), C.x, 0.835, C.z), knob, band, wr, box(0.14, 0.02, 0.12, M(0x2b2f33), C.x, 0.692, C.z)); const old = cyl(0.036, 0.11, M(0x3a2c1e), 0.26, 0.722, 0.36); old.rotation.z = Math.PI / 2; g.add(old);
    return { g, tool: ['kayış anahtarı', 'filtre kabı'], lean: 0.16, look: V(C.x, 0.78, C.z), step(dt, t) { const a = -0.25 + Math.sin(t * 1.9) * 0.3, d = V(-Math.cos(a), 0, -Math.sin(a)); p.copy(C).setY(0.775).addScaledVector(d, 0.046); e.copy(C).setY(0.775).addScaledVector(d, 0.24); wr.set(p, e); },
      arms(P) { P.onRod('r', lerp(p, e, 0.78), e.clone().sub(p).normalize().negate(), V(0, -0.3, 0.9)); P.onRod('l', knob.position, UP, V(-0.45, 0, 0.85)); } };
  },
  // Zincir: uzun saplı çekiçle baklalara tek tek vurup dinler
  chain() {
    const g = new THREE.Group(), pole = stick(0.0105, WOOD()), head = box(0.05, 0.05, 0.11, STEEL()), im = M(0x6a4a38, { roughness: 0.8, metalness: 0.4 }); pole.name = 'uzun çekiç'; g.add(pole, head);
    for (let i = -4; i <= 4; i++) { const k = mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 18).scale(1.35, 1, 1), im, i * 0.105, 0.03, 0.5); k.rotation.x = i % 2 ? Math.PI / 2 : Math.PI / 2 + 0.9; g.add(k); }
    let a = V(), b = V();
    return { g, tool: ['uzun çekiç'], lean: 0.2, look: V(0, 0.05, 0.5), step(dt, t) { const l = Math.pow(Math.abs(Math.sin(t * 1.5)), 0.7) * 0.11, x = Math.sin(t * 0.25) * 0.1; b.set(x - 0.02, 0.085 + l, 0.48); a.set(-0.04, 0.92 + l * 0.35, 0.2); pole.set(b, a); head.position.copy(b); head.quaternion.copy(pole.quaternion); },
      arms(P) { hold(P, 'l', b, a, 0.95, V(-0.5, 0.1, 0.8)); hold(P, 'r', b, a, 0.75, V(0.5, 0.1, 0.8)); } };
  },
  // Makara yağla: sol el makarayı askısından tutar, sağ el fırçayla yağ sürer
  grease() {
    const g = new THREE.Group(), y = 0.79, z = 0.3, br = stick(0.0105, WOOD()), hd = box(0.03, 0.02, 0.05, M(0x3a2c12, { roughness: 1 })), bl = new THREE.Group(), st = cyl(0.0115, 0.1, STEEL(), 0, 0.12, 0); br.name = 'yağ fırçası'; bl.name = 'makara'; bl.position.set(0.07, y, z); g.add(br, hd, bl);
    const wh = cyl(0.05, 0.02, M(0xb08a4a, { metalness: 0.7, roughness: 0.35 })); wh.rotation.x = Math.PI / 2; bl.add(wh, st); for (const s of [-1, 1]) bl.add(box(0.075, 0.125, 0.008, M(0x7a2a20), 0, 0.005, s * 0.018)); g.add(stick(0.008, M(0xd8c79a, { roughness: 0.9 })).set(V(0.07, y + 0.17, z), V(0.07, 2.6, z)));
    const can = cyl(0.05, 0.09, M(0xc9a227), -0.24, 0.045, 0.3); g.add(can, cyl(0.045, 0.004, M(0x4a3510, { roughness: 0.2 }), -0.24, 0.091, 0.3)); let a = V(), b = V();
    return { g, tool: ['makara', 'yağ fırçası'], lean: 0.1, look: V(0.05, y, z), step(dt, t) { const h = Math.sin(t * 4); b.set(0.015 + h * 0.03, y + 0.045, z - 0.03); hd.position.copy(b); a.set(-0.14 + h * 0.025, y + 0.09, z - 0.09); br.set(a, b); wh.rotation.y = t; }, arms(P) { hold(P, 'r', a, b, 0.2, V(0.1, -0.6, 0.8)); P.onRod('l', V(0.07, y + 0.12, z), UP, V(-0.4, 0, 0.9)); } };
  },
  // Kileri say: sol elde yazı tahtası, sağ elde kalem
  pantry() {
    const g = new THREE.Group(), bd = new THREE.Group(), pen = stick(0.0045, M(0xe0b53a)), C = V(0.05, 0.83, 0.28), n = V(), p = V(), e = V(); bd.name = 'yazı tahtası'; pen.name = 'kalem'; bd.position.copy(C); bd.rotation.x = 0.5; g.add(bd, pen);
    bd.add(box(0.15, 0.007, 0.2, M(0x7a5230)), box(0.13, 0.002, 0.17, M(0xf6f2e6), 0, 0.005, -0.008), box(0.05, 0.012, 0.018, STEEL(), 0, 0.009, 0.088)); for (let i = 0; i < 6; i++) bd.add(box(0.09, 0.001, 0.003, M(0x5b6670), -0.01, 0.0065, 0.05 - i * 0.022));
    for (const [x, h, c] of [[-0.24, 0.09, 0xb23a2c], [-0.17, 0.09, 0x3f8a4a], [0.25, 0.11, 0xd9cba6]]) g.add(cyl(0.03, h, M(c, { roughness: 0.4 }), x, 0.617 + h / 2, 0.42));
    return { g, tool: ['yazı tahtası', 'kalem'], lean: 0.06, look: C, step(dt, t) { n.set(0, 1, 0).applyEuler(bd.rotation); p.set(-0.02 + Math.sin(t * 5) * 0.012, 0.007, 0.03 - ((t * 0.02) % 0.09)).applyEuler(bd.rotation).add(C); e.copy(p).addScaledVector(n, 0.075).add(V(-0.012, 0, -0.012)); pen.set(p, e); },
      arms(P) { P.onRod('r', lerp(p, e, 0.8), e.clone().sub(p).normalize(), V(0.5, 0, 0.75)); P.onRod('l', V(0.072, 0, -0.02).applyEuler(bd.rotation).add(C), V(0, 0, -1).applyEuler(bd.rotation).normalize(), V(-0.7, 0.1, 0.5)); } };
  },
  // Çay demle: sağ elde çaydanlık, sol elde bardak
  tea() {
    const g = new THREE.Group(), pot = new THREE.Group(), st = M(0xc9ced1, { metalness: 0.75, roughness: 0.28 }), gl = cyl(0.02, 0.06, M(0xb5481c, { roughness: 0.15, transparent: true, opacity: 0.85 }), 0, 0, 0, 0.016), H = V(-0.11, 0.86, 0.27), G = V(0.11, 0.745, 0.27), flow = stick(0.0022, M(0xa8501f)); pot.name = 'çaydanlık'; gl.name = 'bardak'; g.add(pot, gl, flow);
    pot.add(cyl(0.0105, 0.085, BLACK()), stick(0.006, BLACK()).set(V(0, 0.04, 0), V(0.05, 0.035, 0)), stick(0.006, BLACK()).set(V(0, -0.04, 0), V(0.05, -0.035, 0)), mesh(new THREE.SphereGeometry(0.052, 20, 14).scale(1, 0.92, 1), st, 0.085, 0, 0), cyl(0.026, 0.008, st, 0.085, 0.048, 0), cyl(0.007, 0.012, BLACK(), 0.085, 0.057, 0), stick(0.011, st, 0.006).set(V(0.125, -0.012, 0), V(0.178, 0.038, 0)));
    g.add(cyl(0.085, 0.006, st, 0.2, 0.62, 0.38, 0.09, 28)); for (const [x, z] of [[0.17, 0.35], [0.23, 0.37], [0.19, 0.42]]) g.add(cyl(0.018, 0.055, M(0xb5481c, { roughness: 0.15 }), x, 0.652, z, 0.015)); let k = 0;
    return { g, tool: ['çaydanlık', 'bardak'], lean: 0.1, look: V(0.09, 0.79, 0.27), step(dt, t) { const q = Math.sin(t * 0.9); k = S3(Math.min(1, Math.max(0, q * 1.4 + 0.3))); pot.position.set(H.x + k * 0.02, H.y + (1 - k) * -0.02, H.z); pot.rotation.z = -0.1 - k * 0.5; gl.position.copy(G); const s = V(0.18, 0.04, 0).applyEuler(pot.rotation).add(pot.position); flow.visible = k > 0.85; flow.set(s, V(G.x, G.y + 0.02, G.z)); G.x = 0.11 + (s.x - 0.11) * 0.9 * k; },
      arms(P) { P.onRod('r', pot.position, V(0, 1, 0).applyEuler(pot.rotation), V(0.5, 0, 0.83)); P.onRod('l', gl.position, UP, V(-0.55, 0, 0.83)); } };
  },
  // Soğan, patates soy
  peel() {
    const g = new THREE.Group(), on = new THREE.Group(), kn = new THREE.Group(), O = V(0.055, 0.765, 0.28), K = V(); on.name = 'soğan'; kn.name = 'bıçak'; on.position.copy(O); on.add(mesh(new THREE.SphereGeometry(0.03, 18, 12).scale(1, 0.95, 1), M(0xc98a3a, { roughness: 0.5 })), cyl(0.003, 0.02, M(0x9a6a2a), 0, 0.034, 0, 0.006)); g.add(on, kn);
    kn.add(stick(0.0105, WOOD()).set(V(-0.05, 0, 0), V(0.045, 0, 0)), box(0.075, 0.002, 0.018, STEEL(), 0.08, 0, 0.004)); const bw = mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.07, 26, 1, true), M(0xd9dcdf, { metalness: 0.5, side: THREE.DoubleSide }), 0.02, 0.652, 0.36); g.add(bw, cyl(0.07, 0.004, M(0xd9dcdf), 0.02, 0.62, 0.36)); for (let i = 0; i < 5; i++) g.add(mesh(new THREE.SphereGeometry(0.026, 12, 8), M(i % 2 ? 0xe9dfc0 : 0xf3ead2), 0.02 + Math.cos(i * 1.9) * 0.045, 0.645 + (i % 2) * 0.012, 0.36 + Math.sin(i * 1.9) * 0.045));
    return { g, tool: ['soğan', 'bıçak'], lean: 0.2, look: O, step(dt, t) { const h = Math.sin(t * 2.6); on.rotation.y = t * 0.7; K.set(-0.105 + h * 0.012, 0.782, 0.262 + h * 0.014); kn.position.copy(K); kn.rotation.y = -0.12; },
      arms(P) { P.onRod('r', K, V(1, 0, 0.12).normalize(), V(0, -0.3, 0.9)); P.onRod('l', V(0.012, -0.004, 0).add(O), UP, V(-0.55, 0, 0.83)); } };
  },
  // Bıçak bile: taş tezgâhta, sol el taşın takozunu tutar
  knives() {
    const g = new THREE.Group(), kn = new THREE.Group(), K = V(), y = 0.617; kn.name = 'bıçak'; const kb = cyl(0.0115, 0.05, WOOD(), 0.125, y + 0.075, 0.31); kb.name = 'bileme taşı'; g.add(kn, kb, box(0.24, 0.025, 0.09, WOOD(), 0.04, y + 0.0125, 0.32), box(0.15, 0.022, 0.055, M(0x7d868c, { roughness: 0.95 }), 0.015, y + 0.036, 0.32), box(0.03, 0.025, 0.03, WOOD(), 0.125, y + 0.037, 0.31));
    kn.add(stick(0.0105, BLACK()).set(V(-0.05, 0, 0), V(0.045, 0, 0)), box(0.13, 0.002, 0.026, STEEL(), 0.108, -0.002, 0.004)); for (const [x, r] of [[-0.2, 0.3], [-0.24, 0.25]]) { const q = box(0.1, 0.003, 0.02, STEEL(), x, y + 0.004, 0.42); q.rotation.y = r; g.add(q); }
    return { g, tool: ['bıçak', 'bileme taşı'], lean: 0.24, look: V(0, y + 0.05, 0.32), step(dt, t) { const h = Math.sin(t * 2.8); K.set(-0.11 + h * 0.035, y + 0.07, 0.31 + h * 0.014); kn.position.copy(K); kn.rotation.z = -0.09; }, arms(P) { P.onRod('r', K, V(1, -0.09, 0).normalize(), V(0, -0.3, 0.9)); P.onRod('l', kb.position, UP, V(-0.45, 0, 0.85)); } };
  },
  // Halat ör: sandıkta oturur, kavela ile halatın kollarını birbirine geçirir
  rope() {
    const g = new THREE.Group(), y = 0.585, z = 0.31, rm = () => M(0xcdb67e, { roughness: 1 }), fid = stick(0.0105, WOOD(), 0.0035), main = stick(0.0115, rm()).set(V(0.34, y, z), V(-0.1, y, z)); main.name = 'halat'; fid.name = 'kavela'; seat(g); g.add(main, fid);
    for (let i = 0; i < 12; i++) { const k = mesh(new THREE.TorusGeometry(0.0118, 0.0026, 5, 12), M(0xa8925c, { roughness: 1 }), 0.32 - i * 0.036, y, z); k.rotation.y = Math.PI / 2 + 0.6; g.add(k); }
    for (const [dy, dz] of [[-0.05, 0.03], [-0.07, -0.01], [-0.03, 0.06]]) g.add(stick(0.006, rm()).set(V(-0.1, y, z), V(-0.2, y + dy, z + dz)), stick(0.006, rm()).set(V(-0.2, y + dy, z + dz), V(-0.24, y - 0.2 + dy, z + dz + 0.05)));
    const c1 = mesh(new THREE.TorusGeometry(0.11, 0.0125, 8, 26), rm(), 0.42, 0.014, 0.2); c1.rotation.x = Math.PI / 2; const c2 = c1.clone(); c2.position.y = 0.038; c2.scale.setScalar(0.86); g.add(c1, c2, stick(0.0115, rm()).set(V(0.34, y, z), V(0.42, 0.04, 0.29))); const p = V(), e = V();
    return { g, tool: ['halat', 'kavela'], lean: 0.2, look: V(-0.08, y, z), step(dt, t) { const h = Math.sin(t * 2) * 0.5 + 0.5; e.set(-0.075, y + 0.012 + h * 0.03, z); p.copy(e).add(V(-0.1, 0.085, 0)); fid.set(p.clone().add(V(-0.03, 0.0255, 0)), e); }, arms(P) { P.onRod('l', V(0.1, y, z), V(-1, 0, 0), V(0, -0.3, 0.9)); P.onRod('r', p, e.clone().sub(p).normalize(), V(0, -0.3, 0.9)); } };
  },
  // Kova onar: kova dizinin üstünde, küçük çekiçle perçin döver
  bucket() {
    const g = new THREE.Group(), y = 0.5, z = 0.4, wh = M(0xc9cfd2, { metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }), hm = new THREE.Group(), p = V(); hm.name = 'çekiç'; seat(g); const bk = new THREE.Group(); bk.name = 'kova'; bk.position.set(0.06, y, z); g.add(bk, hm);
    bk.add(mesh(new THREE.CylinderGeometry(0.085, 0.066, 0.17, 26, 1, true), wh, 0, 0.085, 0), cyl(0.066, 0.004, wh, 0, 0.002, 0)); const rim = mesh(new THREE.TorusGeometry(0.085, 0.0105, 8, 30), wh, 0, 0.17, 0); rim.rotation.x = Math.PI / 2; bk.add(rim); g.add(crate(0.22, 0.494, 0.2, 0.06, 0.247, 0.47));
    bk.children[2].castShadow = false; for (const d of [-0.3, 0, 0.3]) bk.add(mesh(new THREE.SphereGeometry(0.005, 8, 6), STEEL(), -Math.cos(d) * 0.08, 0.13, -Math.sin(d) * 0.08));
    hm.add(stick(0.0105, WOOD()).set(V(-0.05, 0, 0), V(0.09, 0, 0)), box(0.022, 0.06, 0.022, STEEL(), 0.1, 0, 0));
    return { g, tool: ['kova', 'çekiç'], lean: 0.17, look: V(-0.02, y + 0.15, z), step(dt, t) { const h = Math.pow(Math.abs(Math.sin(t * 2.6)), 0.6); p.set(-0.125, y + 0.215 + h * 0.03, z - 0.03); hm.position.copy(p); hm.rotation.z = h * 0.42 - 0.06; }, arms(P) { P.onRod('l', V(0.075, 0.17, -0.083).add(bk.position), V(-1, 0, 0.18).normalize(), V(0, -0.3, 0.9)); P.onRod('r', p, V(1, 0, 0).applyEuler(hm.rotation), V(0, -0.3, 0.9)); } };
  },
  // Anten temizle: çubuk anteni dik tutar, bezle tuzunu siler
  antenna() {
    const g = new THREE.Group(), z = 0.3, rod = stick(0.0095, M(0xe8ebec, { roughness: 0.4 }), 0.004).set(V(0, 0.03, z), V(0, 1.75, z)), cl = cyl(0.0175, 0.07, M(0xd8d2c2, { roughness: 1 })), rag = box(0.05, 0.08, 0.004, M(0xd8d2c2, { roughness: 1 })), b = V(); rod.name = 'anten'; cl.name = 'bez'; g.add(rod, cl, rag, cyl(0.03, 0.05, BLACK(), 0, 0.025, z)); g.add(cyl(0.07, 0.12, M(0x3f7fb5), 0.3, 0.06, 0.34, 0.055));
    return { g, tool: ['anten', 'bez'], lean: 0.02, look: V(0, 0.95, z), step(dt, t) { b.set(0, 0.95 + Math.sin(t * 2) * 0.09, z); cl.position.copy(b); rag.position.set(-0.03, b.y - 0.07, z - 0.012); rag.rotation.z = 0.2; }, arms(P) { P.onRod('l', V(0, 0.68, z), UP, V(-0.5, 0, 0.83)); P.onRod('r', b, UP, V(0.55, 0, 0.83)); } };
  },
  // İşaret feneri: camını bezle siler
  lamp() {
    const g = new THREE.Group(), pl = new THREE.Group(), cl = new THREE.Group(), p = V(), e = V(), k = M(0x2c3136, { metalness: 0.4 }); pl.name = 'işaret feneri'; cl.name = 'bez'; g.add(pl, cl);
    pl.add(mesh(new THREE.LatheGeometry([[0, -0.085], [0.045, -0.08], [0.07, -0.035], [0.08, -0.004], [0.084, 0.006], [0.078, 0.01], [0.07, 0.004]].map(q => new THREE.Vector2(...q)), 30), k), cyl(0.074, 0.005, M(0xbfd8e6, { roughness: 0.05, metalness: 0.5, emissive: 0x334a55 }), 0, 0.003, 0), cyl(0.014, 0.06, BLACK(), 0, -0.105, 0)); pl.children[0].material.side = THREE.DoubleSide; pl.position.set(0.05, 0.765, 0.29); pl.rotation.set(-0.3, 0, -0.1);
    cl.add(box(0.06, 0.012, 0.075, M(0xe9e2cf, { roughness: 1 }), 0, 0, 0), box(0.05, 0.004, 0.05, M(0xe9e2cf, { roughness: 1 }), -0.02, 0.004, -0.05));
    return { g, tool: ['işaret feneri', 'bez'], lean: 0.08, look: V(0.03, 0.76, 0.3), step(dt, t) { const q = t * 3.6; p.set(Math.cos(q) * 0.026, 0.016, Math.sin(q) * 0.026).applyEuler(pl.rotation).add(pl.position); cl.position.copy(p); cl.rotation.copy(pl.rotation); },
      arms(P) { const n = V(0, 1, 0).applyEuler(pl.rotation), f = V(0.55, 0.15, 0.5), q = P.palmQ('r', f.addScaledVector(n, -f.dot(n)).normalize(), n.clone().negate()); P.arm('r', p.clone().addScaledVector(n, 0.021).sub(P.inHand('r', [0.085, 0, 0], q)), q, 0.12, V(-0.7, -0.6, -0.3)); e.set(0.08, 0.004, 0).applyEuler(pl.rotation).add(pl.position); P.onRod('l', e, V(0, 0, -1).applyEuler(pl.rotation).normalize(), V(-0.7, 0.1, 0.5)); } };
  },
  // Jurnal yaz: sol el kâğıt ağırlığında, sağ elde kalem
  log() {
    const g = new THREE.Group(), y = 0.702, z = 0.35, pen = stick(0.0045, M(0x1d3f7a)), wt = cyl(0.0115, 0.04, M(0xc9a24a, { metalness: 0.8, roughness: 0.3 }), 0.125, y + 0.04, z), p = V(), e = V(); pen.name = 'kalem'; wt.name = 'kâğıt ağırlığı'; g.add(pen, wt, cyl(0.026, 0.012, M(0xc9a24a, { metalness: 0.8, roughness: 0.3 }), 0.125, y + 0.016, z), box(0.33, 0.01, 0.22, M(0x5a1f1a), 0, y + 0.004, z + 0.03));
    for (const s of [-1, 1]) { const q = box(0.155, 0.004, 0.2, M(0xf4eedb), s * 0.079, y + 0.011, z + 0.03); q.rotation.z = -s * 0.012; g.add(q); for (let i = 0; i < 9; i++) if (s > 0 || i < 5) g.add(box(0.11, 0.0008, 0.0022, M(0x3b4a66), s * 0.079, y + 0.0145, z + 0.105 - i * 0.02)); }
    return { g, tool: ['kalem', 'kâğıt ağırlığı'], lean: 0.24, look: V(-0.04, y, z + 0.02), step(dt, t) { const u = (t * 0.16) % 1; p.set(-0.125 + u * 0.09 + Math.sin(t * 9) * 0.003, y + 0.0145 + Math.abs(Math.sin(t * 7)) * 0.002, z + 0.0); e.copy(p).add(V(-0.012, 0.085, -0.02)); pen.set(p, e); }, arms(P) { P.onRod('r', lerp(p, e, 0.8), e.clone().sub(p).normalize(), V(0.5, 0, 0.75)); P.onRod('l', V(0.125, y + 0.042, z), UP, V(-0.5, 0, 0.8)); } };
  },
  // İlaç dolabı: kutudan şişeyi alır, etiketini okur; sol el kapağın kenarında
  meds() {
    const g = new THREE.Group(), y = 0.702, z = 0.4, wt = M(0xf1f1ec, { roughness: 0.5 }), bo = new THREE.Group(), at = V(); bo.name = 'ilaç şişesi'; g.add(box(0.3, 0.07, 0.17, wt, 0.03, y + 0.035, z), box(0.28, 0.003, 0.15, M(0xb9c0c4), 0.03, y + 0.071, z)); const lid = box(0.3, 0.13, 0.012, wt, 0.03, y + 0.135, z + 0.09), edge = cyl(0.0105, 0.3, STEEL(), 0.03, y + 0.2, z + 0.09); edge.rotation.z = Math.PI / 2; edge.name = 'kutu kapağı'; g.add(lid, edge); for (const [w, h] of [[0.06, 0.02], [0.02, 0.06]]) g.add(box(w, h, 0.002, M(0xc0281e), 0.03, y + 0.135, z + 0.083));
    for (let i = 0; i < 5; i++) g.add(cyl(0.013, 0.05, M([0x8a4b1f, 0xe9e2cf, 0x3f7fb5][i % 3], { roughness: 0.3 }), -0.07 + i * 0.048, y + 0.09, z + 0.03)); bo.add(cyl(0.015, 0.055, M(0x8a4b1f, { roughness: 0.25 })), cyl(0.0155, 0.026, M(0xf6f2e6), 0, -0.004, 0), cyl(0.011, 0.014, wt, 0, 0.034, 0)); g.add(bo);
    return { g, tool: ['ilaç şişesi', 'kutu kapağı'], lean: 0.12, look: at, step(dt, t) { const k = S3(Math.min(1, Math.max(0, Math.sin(t * 0.8) * 1.3 + 0.5))); at.set(-0.1, y + 0.13 + k * 0.14, z - 0.05 - k * 0.09); bo.position.copy(at); bo.rotation.y = Math.sin(t * 1.4) * 0.6; }, arms(P) { P.onRod('r', at, UP, V(0.55, 0, 0.83)); P.onRod('l', V(0.13, y + 0.2, z + 0.09), V(-1, 0, 0), V(0, 0.15, 0.95)); } };
  },
  // Çamaşır: leğende, tahtaya sürte sürte
  laundry() {
    const g = new THREE.Group(), p = V(), cl = new THREE.Group(), wh = M(0xe8ecee, { roughness: 1 }), bd = box(0.26, 0.3, 0.014, WOOD(), 0, 0.57, 0.42); cl.name = 'çamaşır'; bd.rotation.x = 0.95; for (let i = 0; i < 9; i++) { const q = cyl(0.007, 0.24, M(0xc79f68), 0, -0.12 + i * 0.03, -0.009); q.rotation.z = Math.PI / 2; bd.add(q); }
    g.add(crate(0.42, 0.355, 0.34, 0, 0.1775, 0.46), mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.14, 30, 1, true), M(0x4a86b0, { side: THREE.DoubleSide }), 0, 0.43, 0.46), cyl(0.195, 0.004, M(0xd5e6ee, { roughness: 0.1 }), 0, 0.46, 0.46), bd, cl); const ro = cyl(0.0165, 0.3, wh); ro.rotation.z = Math.PI / 2; cl.add(ro, box(0.22, 0.09, 0.008, wh, 0, -0.045, 0.012)); cl.children[1].rotation.x = -0.75;
    const foam = M(0xffffff, { roughness: 0.4, transparent: true, opacity: 0.85 }); for (let i = 0; i < 16; i++) g.add(mesh(new THREE.SphereGeometry(0.014 + (i % 4) * 0.005, 8, 6), foam, Math.cos(i * 2.4) * 0.15 * Math.sqrt(i / 16), 0.465, 0.48 + Math.sin(i * 2.4) * 0.12 * Math.sqrt(i / 16)));
    return { g, tool: ['çamaşır'], lean: 0.3, look: V(0, 0.6, 0.38), step(dt, t) { const h = Math.sin(t * 2.7) * 0.05; p.set(0, 0.645 - h * 0.5, 0.335 + h * 0.75); cl.position.copy(p); }, arms(P) { P.onRod('r', V(-0.1, 0, 0).add(p), V(1, 0, 0), V(0, -0.35, 0.9)); P.onRod('l', V(0.1, 0, 0).add(p), V(-1, 0, 0), V(0, -0.35, 0.9)); } };
  },
  // Yangın tüpü kontrolü: sol el tüpün kolunda, sağ el göstergeyi fırçayla temizler
  ext() {
    const g = new THREE.Group(), X = 0.07, z = 0.34, br = stick(0.0105, WOOD()), hd = box(0.026, 0.02, 0.04, M(0xe9e2cf, { roughness: 1 })), bar = cyl(0.0105, 0.12, BLACK(), X, 0.8, z); bar.rotation.z = Math.PI / 2; bar.name = 'yangın tüpü'; br.name = 'fırça'; g.add(br, hd, bar, crate(0.3, 0.418, 0.26, X, 0.209, z + 0.04), cyl(0.05, 0.27, M(0xb3261e, { roughness: 0.3 }), X, 0.555, z), mesh(new THREE.SphereGeometry(0.05, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0xb3261e, { roughness: 0.3 }), X, 0.69, z), cyl(0.014, 0.07, STEEL(), X, 0.76, z), box(0.05, 0.07, 0.002, M(0xf6f2e6), X, 0.57, z - 0.0505));
    const ga = cyl(0.014, 0.01, M(0xf6f2e6), X, 0.755, z - 0.018); ga.rotation.x = Math.PI / 2; g.add(ga); const hs = mesh(new THREE.TorusGeometry(0.07, 0.007, 8, 20, Math.PI), BLACK(), X + 0.05, 0.7, z); hs.rotation.z = -Math.PI / 2; g.add(hs); let a = V(), b = V();
    return { g, tool: ['yangın tüpü', 'fırça'], lean: 0.12, look: V(X - 0.02, 0.74, z), step(dt, t) { const h = Math.sin(t * 4.2); b.set(X - 0.045 + h * 0.016, 0.735, z - 0.035); hd.position.copy(b); a.set(-0.13 + h * 0.014, 0.785, z - 0.1); br.set(a, b); }, arms(P) { hold(P, 'r', a, b, 0.2, V(0.1, -0.6, 0.8)); P.onRod('l', V(X + 0.035, 0.8, z), V(-1, 0, 0), V(0, -0.2, 0.95)); } };
  },
  // ---------- Acil işler ----------
  // Çatlağı takozla: sol el yama tahtasında, sağ el tokmakla takozu çakar
  wedge() {
    const g = new THREE.Group(), z = 0.44, mal = new THREE.Group(), p = V(), bat = stick(0.0115, WOOD()).set(V(0.13, 0.5, z), V(0.13, 0.98, z)); bat.name = 'yama tahtası'; mal.name = 'tokmak'; g.add(bat, mal, box(0.34, 0.44, 0.025, M(0xa9804c, { roughness: 0.9 }), 0, 0.76, z + 0.05), box(0.38, 0.05, 0.05, WOOD(), 0, 0.985, z + 0.04), box(0.38, 0.05, 0.05, WOOD(), 0, 0.53, z + 0.04), box(0.045, 0.05, 0.08, M(0xd9b27a), -0.0, 0.78, z), stick(0.014, WOOD()).set(V(0, 0.985, z + 0.02), V(0.02, 0.0, 0.18)));
    const wet = new THREE.Mesh(new THREE.CircleGeometry(0.34, 26), M(0x2a1a16, { transparent: true, opacity: 0.45, roughness: 0.05 })); wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.006, 0.36); g.add(wet); mal.add(stick(0.0105, WOOD()).set(V(-0.05, 0, 0), V(0.13, 0, 0)), box(0.045, 0.045, 0.09, M(0x7a4c26), 0.135, 0, 0));
    return { g, tool: ['tokmak', 'yama tahtası'], lean: 0.08, look: V(0, 0.78, z), step(dt, t) { const h = Math.pow(Math.abs(Math.sin(t * 2.2)), 0.6); p.set(-0.135, 0.785, z - 0.125 - h * 0.035); mal.position.copy(p); mal.rotation.y = h * 0.5 - 0.12; }, arms(P) { P.onRod('r', p, V(1, 0, 0).applyEuler(mal.rotation), V(0, -0.1, 0.95)); P.onRod('l', V(0.13, 0.74, z), UP, V(-0.45, 0, 0.85)); } };
  },
  // Kapakları bağla: ambar kapağından gelen halatı iki elle gerer
  lash() { const b = BUILD.rain(); b.g.children[0].name = 'bağlama halatı'; b.tool = ['bağlama halatı']; return b; },
  // Palet kır: tahtayı sehpada testereyle keser
  pallet() {
    const g = new THREE.Group(), y = 0.62, z = 0.42, sw = new THREE.Group(), H = V(), pk = box(0.5, 0.022, 0.085, M(0xb08a55, { roughness: 0.95 }), 0.06, y, z), gr = stick(0.0115, M(0xb08a55)).set(V(0.09, y + 0.022, z - 0.03), V(0.3, y + 0.022, z - 0.03)); gr.name = 'palet tahtası'; sw.name = 'testere'; g.add(pk, gr, sw); for (const x of [-0.12, 0.26]) { g.add(stick(0.014, WOOD()).set(V(x, 0, z - 0.13), V(x, y - 0.01, z)), stick(0.014, WOOD()).set(V(x, 0, z + 0.13), V(x, y - 0.01, z))); }
    sw.add(cyl(0.0105, 0.09, M(0x8a3a22)), box(0.003, 0.055, 0.3, STEEL(), 0, -0.025, 0.17), box(0.014, 0.03, 0.03, M(0x8a3a22), 0, -0.03, 0.02)); for (let i = 0; i < 5; i++) { const q = box(0.36, 0.02, 0.07, M(0xa07c4a, { roughness: 1 }), -0.42, 0.012 + i * 0.021, 0.3); q.rotation.y = 0.5 + (i % 2) * 0.14; g.add(q); }
    return { g, tool: ['testere', 'palet tahtası'], lean: 0.2, look: V(-0.05, y, z), step(dt, t) { const h = Math.sin(t * 3.4) * 0.055; H.set(-0.055, y + 0.075, z - 0.17 + h); sw.position.copy(H); sw.rotation.x = 0.12; }, arms(P) { P.onRod('r', H, V(0, 1, 0).applyEuler(sw.rotation), V(0.35, -0.1, 0.92)); P.onRod('l', V(0.17, y + 0.022, z - 0.03), V(-1, 0, 0), V(0, -0.3, 0.9)); } };
  },
  // Kayıp parçayı ara: elinde fener, köşe bucak bakar
  search() {
    const g = new THREE.Group(), la = new THREE.Group(), at = V(), lk = V(), br = cyl(0.0105, 0.1, BLACK()); br.rotation.z = Math.PI / 2; la.name = 'el feneri'; g.add(la); la.add(br, stick(0.003, STEEL()).set(V(-0.045, 0, 0), V(-0.035, -0.09, 0)), stick(0.003, STEEL()).set(V(0.045, 0, 0), V(0.035, -0.09, 0)), cyl(0.032, 0.03, M(0xc9a227), 0, -0.1, 0, 0.042), cyl(0.036, 0.075, new THREE.MeshBasicMaterial({ color: 0xffe2a0 }), 0, -0.15, 0), cyl(0.045, 0.02, M(0xc9a227), 0, -0.197, 0));
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0.16, depthWrite: false })); pool.rotation.x = -Math.PI / 2; g.add(pool, crate(0.3, 0.2, 0.22, 0.34, 0.1, 0.6));
    return { g, tool: ['el feneri'], lean: 0.16, look: lk, step(dt, t) { const a = Math.sin(t * 0.7); at.set(-0.12 + a * 0.05, 0.92, 0.29); la.position.copy(at); la.rotation.z = Math.sin(t * 1.7) * 0.06; pool.position.set(at.x, 0.008, 0.5); lk.set(a * 0.35, 0.1, 0.62); }, arms(P) { P.onRod('r', at, V(1, 0, 0), V(0, -0.2, 0.95)); } };
  }
};
// Tahta sandık: çıtalı yüz, köşe dikmeleri (düz boyalı kutu gibi durmaz)
function crate(w, h, d, x, y, z) {
  const c = new THREE.Group(), n = Math.max(2, Math.round(h / 0.085)), sh = h / n; c.position.set(x, y, z);
  c.add(box(w - 0.02, h - 0.01, d - 0.02, M(0x3f2c18, { roughness: 1 })));
  for (let i = 0; i < n; i++) { const m = M([0xb08a55, 0xa37d49, 0xba955f][i % 3], { roughness: 0.95 }), yy = -h / 2 + sh * (i + 0.5); c.add(box(w, sh - 0.012, 0.008, m, 0, yy, d / 2), box(w, sh - 0.012, 0.008, m, 0, yy, -d / 2), box(0.008, sh - 0.012, d, m, w / 2, yy, 0), box(0.008, sh - 0.012, d, m, -w / 2, yy, 0)); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) c.add(box(0.03, h, 0.03, M(0x8a6436, { roughness: 0.95 }), a * (w / 2 - 0.008), 0, b * (d / 2 - 0.008)));
  const t = Math.max(2, Math.round(d / 0.08)); for (let i = 0; i < t; i++) c.add(box(w, 0.008, d / t - 0.008, M([0xb08a55, 0xba955f][i % 2], { roughness: 0.95 }), 0, h / 2 - 0.002, -d / 2 + d / t * (i + 0.5)));
  return c;
}
function seat(g) { const w = WOOD(); g.add(box(0.36, 0.33, 0.3, w, 0, 0.165, -0.05)); for (const h of [0.06, 0.165, 0.27]) g.add(box(0.37, 0.012, 0.31, M(0x7d5a34), 0, h, -0.05)); };
export const WORK_JOBS = Object.keys(BUILD);
export function workAct(job) {
  const b = BUILD[job]?.(); if (!b) return null; b.g.name = 'iş:' + job;
  const act = { job, work: true, tool: b.g, tools: b.tool, lean: b.lean, gazeK: 1, miss: 0, held: false, look: b.look, step(dt, t) { b.step(dt, t); act.lean = b.lean + Math.sin(t * 1.4) * 0.006; }, arms(P) { if (!act.on) { act.on = true; P.fresh(); } b.arms(P); }, home() {} };
  act.step(0, 0); return act;
}
