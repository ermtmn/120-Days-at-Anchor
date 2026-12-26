// Duruş düzeltici: kaydedilmiş hareketin üstüne, karede hesaplanan kol, parmak ve bakış.
// El, tuttuğu şeyin tam üstüne gider (iki kemikli kol çözümü); bardak ve sigara elden konum alır, el eşyadan değil.
// Bütün hesap kişinin kendi uzayında: +z ileri, +y yukarı, sağ kol -x tarafında.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const FN = ['thumb', 'index', 'middle', 'ring', 'pinky'];
// İnce belli bardağı baş, işaret ve orta parmakla tutuş (tools/gozcu/README: parmak ucu bardak camına 0-3 mm)
export const GRIP = { thumb: [0.262, 0.216, 0.008], opp: 0.467, index: [0.301, 1.279, 0.879], middle: [0.479, 1.271, 1.122], ring: [0.26, 1.35, 0.8], pinky: [-0.05, 1.0, 0.7], lift: { ring: 0.1, pinky: 0.5 } };
const REST = { thumb: [0, 0.05, 0.02], opp: -0.5, index: [0.02, 0.12, 0.08], middle: [0.04, 0.16, 0.1], ring: [0.05, 0.18, 0.1], pinky: [0.05, 0.18, 0.1], lift: {} };
const FIST = { thumb: [-0.208, -0.046, -0.028], opp: 0.133, index: [0.414, 1.055, 0.664], middle: [0.44, 1.14, 0.717], ring: [0.46, 1.2, 0.74], pinky: [0.5, 1.2, 0.74], lift: {} };   // ince sapı (olta) kavrayan yumruk
export const ROD_AT = [0.073, 0, 0.021];
export const CUP_AT = [0.073, 0.010, 0.052];                       // bardağın ekseni: elin içinde (parmak yönü, başparmak yönü, avuç yönü)
export const CUP_H = 0.045;                                        // bardağın tutulduğu yükseklik (tabaktan)

export function makePoser(root, bones, rest) {
  const pos0 = n => V().setFromMatrixPosition(bones[n].matrixWorld), frame = (x, y) => { const z = V().crossVectors(x, y).normalize(); const y2 = V().crossVectors(z, x).normalize(); return new THREE.Matrix4().makeBasis(x, y2, z); };
  const mapQ = (x0, y0, x1, y1) => Q().setFromRotationMatrix(frame(x1, y1).multiply(frame(x0, y0).transpose()));
  const S = {}, mouth0 = V(0, -0.015, 0.083), eye0 = V(0, 0.028, 0.07);
  for (const s of ['r', 'l']) {
    const sg = s === 'r' ? 1 : -1, sh = pos0('upperarm_' + s), el = pos0('lowerarm_' + s), h = pos0('hand_' + s);
    const f = pos0('middle_01_' + s).sub(h).normalize(), a = pos0('index_01_' + s).sub(pos0('pinky_01_' + s)); a.addScaledVector(f, -a.dot(f)).normalize();
    const n = V().crossVectors(a, f).multiplyScalar(sg), u = el.clone().sub(sh), w = h.clone().sub(el), hinge = V().crossVectors(u, w).normalize();
    const axB = V().crossVectors(f, n).normalize(), axO = V().crossVectors(a, n).normalize(), axL = V().crossVectors(f, a).normalize(), fing = [];
    for (const k of FN) for (let j = 1; j <= 3; j++) {
      const b = bones[`${k}_0${j}_${s}`]; if (!b) continue;
      const rw = b.getWorldQuaternion(Q()), pi = b.parent.getWorldQuaternion(Q()).invert();
      const mk = C => { const R = Q().setFromAxisAngle(axB, C[k][j - 1]); if (j === 1 && k === 'thumb') R.premultiply(Q().setFromAxisAngle(axO, C.opp)); if (j === 1 && C.lift[k]) R.premultiply(Q().setFromAxisAngle(axL, C.lift[k])); return pi.clone().multiply(R).multiply(rw); };
      fing.push({ b, qr: b.quaternion.clone(), q0: mk(REST), q1: mk(GRIP), q2: mk(FIST) });
    }
    S[s] = { sg, f, a, n, u: u.clone().normalize(), w: w.clone().normalize(), l1: u.length(), l2: w.length(), hinge, fing, B: ['upperarm_', 'lowerarm_', 'hand_'].map(k => bones[k + s]), R: ['upperarm_', 'lowerarm_', 'hand_'].map(k => rest[k + s]) };
  }
  const mi = new THREE.Matrix4(), rq = Q(), tq = Q(), pq = Q(), tp = V(), ts = V();
  const begin = () => { root.updateMatrixWorld(true); mi.copy(root.matrixWorld).invert(); root.matrixWorld.decompose(tp, rq, ts); };
  const at = n => V().setFromMatrixPosition(bones[n].matrixWorld).applyMatrix4(mi);
  const setD = (b, r, d) => { tq.copy(rq).multiply(d).multiply(r); b.parent.updateWorldMatrix(true, false); b.parent.matrixWorld.decompose(tp, pq, ts); b.quaternion.copy(pq.invert().multiply(tq)); b.updateMatrixWorld(true); };
  const getD = (b, r) => { b.matrixWorld.decompose(tp, pq, ts); return rq.clone().invert().multiply(pq).multiply(r.clone().invert()); };
  // El duruşu: f parmak yönü; a başparmak yönü ya da n avuç yönü
  const handQ = (s, f, a) => mapQ(S[s].f, S[s].a, f.clone().normalize(), a);
  const palmQ = (s, f, n) => handQ(s, f, V().crossVectors(f, n).multiplyScalar(S[s].sg));
  const inHand = (s, c, q) => V().addScaledVector(S[s].f, c[0]).addScaledVector(S[s].a, c[1]).addScaledVector(S[s].n, c[2]).applyQuaternion(q);
  function arm(s, w, q, k, pole, fist = false) {                                  // bilek w'ye, el q yönünde; dirsek pole tarafına
    const A = S[s], sh = at('upperarm_' + s), d = w.clone().sub(sh), L = A.l1 + A.l2 - 0.002, dist = Math.min(L, Math.max(0.06, d.length())), miss = d.length() - dist; d.normalize();
    const x = (A.l1 * A.l1 - A.l2 * A.l2 + dist * dist) / (2 * dist), r = Math.sqrt(Math.max(0, A.l1 * A.l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    const el = sh.clone().addScaledVector(d, x).addScaledVector(p, r), wr = sh.clone().addScaledVector(d, dist), u1 = el.clone().sub(sh).normalize(), w1 = wr.clone().sub(el).normalize(), h1 = V().crossVectors(u1, w1).normalize();
    setD(A.B[0], A.R[0], mapQ(A.u, A.hinge, u1, h1));
    const fd = mapQ(A.w, A.hinge, w1, h1), rel = fd.clone().invert().multiply(q), tw = Q().set(A.w.x, A.w.y, A.w.z, 0), pr = rel.x * A.w.x + rel.y * A.w.y + rel.z * A.w.z;   // bileğin burulmasının yarısı ön kola yayılır (kol bükülüp incelmesin)
    tw.set(A.w.x * pr, A.w.y * pr, A.w.z * pr, rel.w).normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w);
    setD(A.B[1], A.R[1], fd.multiply(Q().slerp(tw, 0.55))); setD(A.B[2], A.R[2], q); fingers(s, k, fist); return miss;
  }
  function fingers(s, k, fist = false) { for (const F of S[s].fing) F.b.quaternion.slerpQuaternions(F.q0, fist ? F.q2 : F.q1, k); bones['hand_' + s].updateMatrixWorld(true); }
  const relax = s => { for (const F of S[s].fing) F.b.quaternion.copy(F.qr); };   // parmaklar kendi doğal haline
  const G = { y: 0, p: 0, k: 0 }, lim = (v, m) => Math.max(-m, Math.min(m, v)), eu = new THREE.Euler();
  function gaze(tgt, dt, w = 1) {                                   // hedef: dünya noktası; baş en çok 80° döner (göğüs, boyun ve baş paylaşır)
    begin(); let y = G.y, p = G.p, on = 0; const hd = bones.Head;
    if (tgt) { const e = eye0.clone().applyMatrix4(mi.clone().multiply(hd.matrixWorld).multiply(new THREE.Matrix4().makeRotationFromQuaternion(rest.Head.clone().invert()))), H = at('Head'); e.copy(H); e.y += 0.03; const d = tgt.clone().applyMatrix4(mi).sub(e); y = lim(Math.atan2(d.x, d.z), 1.4); p = Math.min(0.82, Math.max(-0.55, -Math.atan2(d.y, Math.hypot(d.x, d.z)))); on = w; }
    const a = 1 - Math.exp(-dt * 5); G.y += (y - G.y) * a; G.p += (p - G.p) * a; G.k += (on - G.k) * a;
    if (G.k < 0.01) return;
    const look = Q().setFromEuler(eu.set(G.p, G.y, 0, 'YXZ')), part = m => Q().setFromEuler(eu.set(G.p * m, G.y * m, 0, 'YXZ'));
    const s3 = bones.spine_03; if (s3) setD(s3, rest.spine_03, part(0.16 * G.k).multiply(getD(s3, rest.spine_03)));
    setD(bones.neck_01, rest.neck_01, getD(bones.neck_01, rest.neck_01).slerp(part(0.55), G.k)); setD(hd, rest.Head, getD(hd, rest.Head).slerp(look, G.k));
  }
  const mouth = () => { begin(); return mouth0.clone().applyQuaternion(getD(bones.Head, rest.Head)).add(at('Head')); };
  // Tutma noktası (dünya) ve elin başparmak ekseni: bardak buraya oturur
  const holdAt = (s, c) => { begin(); const q = getD(S[s].B[2], S[s].R[2]); return { p: inHand(s, c, q).add(at('hand_' + s)).applyMatrix4(root.matrixWorld), up: S[s].a.clone().applyQuaternion(q).applyQuaternion(rq) }; };
  // Ayakta sigara: kayıttaki el ağza yaklaşınca parmakların arası tam dudağa getirilir
  function toLips(s = 'r') {
    begin(); const gp = at('index_02_' + s).add(at('middle_02_' + s)).multiplyScalar(0.5), m = mouth(); m.z += 0.012; const d = m.clone().sub(gp), u = 1 - Math.min(1, Math.max(0, (d.length() - 0.05) / 0.12)), w = u * u * (3 - 2 * u); if (w < 0.01) return;
    const sh = at('upperarm_' + s), pole = at('lowerarm_' + s).sub(sh); arm(s, at('hand_' + s).addScaledVector(d, w), getD(S[s].B[2], S[s].R[2]), 0, pole); relax(s);
  }
  // Elin kavradığı nokta c (elin içinde) dünya doğrusunun üstünde: olta sapı
  function onRod(s, p, dir, f) { return grip(s, p, dir, f, ROD_AT, V(S[s].sg * -0.6, -0.7, -0.35), true); }
  // Bilek: elin ön kola göre büküldüğü açı (derece). flex avuç/el üstü yönünde, dev başparmak/serçe yönünde; kayıttaki düz duruş sıfırdır
  const DEG = 180 / Math.PI, bend = (s, fore, q) => { const A = S[s], c = v => fore.dot(v.clone().applyQuaternion(q)), cf = c(A.f); return [Math.atan2(c(A.n), cf) * DEG - A.b0[0], Math.atan2(c(A.a), cf) * DEG - A.b0[1]]; };
  for (const s of ['r', 'l']) { const A = S[s], cf = A.w.dot(A.f); A.b0 = [Math.atan2(A.w.dot(A.n), cf) * DEG, Math.atan2(A.w.dot(A.a), cf) * DEG]; }
  const over = (v, a, b) => { const e = Math.max(0, Math.abs(v) - a) / b; return e * e; };
  // Sapı kavrayan el: el sapın çevresinde döner, biraz eğik tutar, dirsek açılır; bileğin en az büküldüğü tutuş aranır.
  // İlk karede geniş taranır, sonra kareden kareye küçük adımlarla izlenir (el zıplamaz)
  function grip(s, p, dir, f, at0, pole, fist) {
    const A = S[s], sh = at('upperarm_' + s), D = dir.clone().normalize(), f0 = f.clone().addScaledVector(D, -f.dot(D)).normalize(), side = V().crossVectors(D, f0), L = A.l1 + A.l2 - 0.002, o = A.opt;
    const make = ([th, ps, ph]) => {
      const fd = f0.clone().applyAxisAngle(D, th / DEG), ax = V().crossVectors(D, fd).normalize(), q = handQ(s, fd.clone().applyAxisAngle(ax, ps / DEG), D.clone().applyAxisAngle(ax, ps / DEG)), w = p.clone().sub(inHand(s, at0, q));
      const d = w.clone().sub(sh), len = d.length(), dist = Math.min(L, Math.max(0.06, len)); d.normalize(); const pl = pole.clone().applyAxisAngle(d, ph / DEG);
      const x = (A.l1 * A.l1 - A.l2 * A.l2 + dist * dist) / (2 * dist), r = Math.sqrt(Math.max(0, A.l1 * A.l1 - x * x)), el = sh.clone().addScaledVector(d, x).addScaledVector(pl.clone().addScaledVector(d, -pl.dot(d)).normalize(), r);
      const [fx, dv] = bend(s, w.clone().sub(el).normalize(), q);
      return { q, w, pl, c: over(fx, 18, 22) + over(dv, 8, 14) + Math.max(0, len - L) * 60 + Math.max(0, 0.13 - len) * 30 + 0.12 * ((th / 60) ** 2 + (ps / 20) ** 2 + (ph / 35) ** 2) };
    };
    let best = null, bo = null; const tryO = v => { const m = make(v); if (!best || m.c < best.c) { best = m; bo = v; } };
    const scan = () => { for (let th = -90; th <= 90; th += 22.5) for (const ps of [-24, -12, 0, 12, 24]) for (const ph of [-45, -22, 0, 22, 45]) tryO([th, ps, ph]); };
    if (o && A.goal) {                                               // daha iyi tutuşa sıçramadan, kare kare geçilir
      const e = A.goal.map((v, k) => v - o[k]), m = Math.max(...e.map(Math.abs)), st = Math.min(1, 5 / Math.max(m, 0.01)), v = o.map((x, k) => x + e[k] * st); if (st === 1) A.goal = null;
      const g = make(v); A.opt = v; return arm(s, g.w, g.q, 1, g.pl, fist);
    }
    if (!o) scan(); else tryO(o);
    const lim3 = [100, 26, 50], st = o ? [2, 1, 1.5] : [8, 5, 8];
    for (let n = 0; n < (o ? 2 : 6); n++) for (let k = 0; k < 3; k++) for (const g of [-1, 1]) { const v = bo.slice(); v[k] = Math.max(-lim3[k], Math.min(lim3[k], v[k] + g * st[k] / (o ? 1 : 1 + n * 0.6))); tryO(v); }
    if (o && best.c > 1.9 && (A.wait = (A.wait || 0) + 1) > 5) { A.wait = 0; const now = best, was = bo; scan(); if (best.c < now.c * 0.6) A.goal = bo; best = now; bo = was; }   // yerel çukurda kaldıysa geniş taranır
    A.opt = bo; return arm(s, best.w, best.q, 1, best.pl, fist);
  }
  const fresh = () => { S.r.opt = S.l.opt = S.r.goal = S.l.goal = null; };                 // yeni iş: tutuş baştan aranır
  const wrist = s => { begin(); return bend(s, at('hand_' + s).sub(at('lowerarm_' + s)).normalize(), getD(S[s].B[2], S[s].R[2])).map(v => Math.round(v)); };   // ölçüm (tools/gozcu/gorev.py)
  const headD = () => { begin(); return getD(bones.Head, rest.Head); };
  return { relax, begin, headD, toLips, onRod, grip, fresh, wrist, arm, fingers, gaze, mouth, holdAt, handQ, palmQ, inHand, at, side: S, getD, G, toLocal: v => v.clone().applyMatrix4(mi) };
}
