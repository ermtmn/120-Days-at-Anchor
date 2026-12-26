// Masada oturan kişinin elleri: ince belli bardağı alır, ağzına götürür, yudumlar, tabağına bırakır; istenirse öbür elle sigara içer.
// Bardak elden konum alır (elde değilken tabağında durur), eller tablanın üstünde kalır.
import * as THREE from 'three';
import { CUP_AT, CUP_H } from './pose.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const TOP = 0.514, RIM = 0.06 - CUP_H, RAD = 0.0175;
const mix = (A, B, k) => ({ w: A.w.clone().lerp(B.w, k), q: A.q.clone().slerp(B.q, k), k: A.k + (B.k - A.k) * k });

// cup: { home: V3 (tabağın yeri, dünya), cup: Group (elde taşınan bardak) }
export function sitAct(side, tea, { smoke = false, seed = Math.random(), thick = 0, reach = 0 } = {}) {
  const sg = side === 'r' ? -1 : 1, os = side === 'r' ? 'l' : 'r';       // sağ el -x tarafında
  let ph = 'rest', T = seed * 6, D = 3 + seed * 6, sm = 'rest', sT = 0, sD = 2 + seed * 3, first = true;
  const fold = seed > 0.45;                                                // kimi kolunu önüne kavuşturur, kimi elini uzatır: herkes aynı durmasın
  const NEXT = { rest: ['reach', 0.75], reach: ['grab', 0.35], grab: ['lift', 1.15], lift: ['sip', 1.5], sip: ['lower', 1.2], lower: ['free', 0.35], free: ['back', 0.7], back: ['rest', 0] };
  const act = {
    lean: 0.12, gazeK: 1, held: false, ph, side, smoking: smoke, sipping: false, miss: 0,
    home() { ph = 'rest'; T = 0; D = 2 + Math.random() * 4; sm = 'rest'; sT = 0; tea.cup.position.set(0, 0, 0); tea.cup.quaternion.identity(); act.held = false; },
    // gözcü (tools/gozcu/temas.py) hareketi istediği anda dondurur
    freeze(p, k, m = 'rest', mk = 0) { act.frozen = true; ph = p; D = 1; T = k; sm = m; sD = 1; sT = mk; },
    step(dt, t, talking) {
      if (act.frozen) dt = 0; else T += dt; if (T >= D && !act.frozen) { if (!(ph === 'rest' && (talking || sm !== 'rest'))) { T = 0; [ph, D] = NEXT[ph]; if (ph === 'rest') D = 5 + Math.random() * 8; } }
      if (smoke) { sT += dt; if (!act.frozen && sT >= sD && !(sm === 'rest' && ph !== 'rest')) { sT = 0; [sm, sD] = { rest: ['up', 1.0], up: ['drag', 1.6], drag: ['down', 1.1], down: ['rest', 5 + Math.random() * 6] }[sm]; } }
      act.ph = ph; act.sipping = ph === 'sip' || (ph === 'lift' && T > 0.6 * D) || sm === 'drag';
      act.lean = 0.12 + reach + Math.sin(t * 1.5 + seed * 9) * 0.008 - 0.05 * act.lift(); act.gazeK = 1 - 0.75 * act.lift();
    },
    lift() { return Math.max(ph === 'lift' ? S(T / D) : ph === 'sip' ? 1 : ph === 'lower' ? 1 - S(T / D) : 0, sm === 'up' ? S(sT / sD) : sm === 'drag' ? 1 : sm === 'down' ? 1 - S(sT / sD) : 0); },
    arms(P) {
      const m = P.mouth(), k = S(T / D), up = V(0, 1, 0), home = P.toLocal(tea.home), y0 = home.y - TOP + TOP;
      const grip = (s, g, f, a) => { const q = P.handQ(s, f, a); return { q, w: g.clone().sub(P.inHand(s, CUP_AT, q)), k: 1 }; };
      const flat = (s, x, z, inw = 0.42) => { const q = P.palmQ(s, V(-Math.sign(x) * inw, 0.03, 0.9).normalize(), V(0, -1, 0)); return { q, w: V(x, y0 + 0.03 + thick, z), k: 0 }; };
      const rest = flat(side, sg * 0.2, 0.275, 0.2 + seed * 0.12), hold = grip(side, home.clone().add(V(0, CUP_H, 0)), V(-sg * 0.42, 0, 0.9), up);
      const pre = { q: hold.q, w: hold.w.clone().add(V(sg * 0.05, 0.026, -0.012)), k: 0.1 };
      const tilt = ph === 'sip' ? 0.16 + 0.62 * Math.sin(Math.PI * S(T / D)) : 0.16, ax = V(0, Math.cos(tilt), -Math.sin(tilt)), rf = V(0, -Math.sin(tilt), -Math.cos(tilt));
      const lip = m.clone().addScaledVector(ax, -RIM).addScaledVector(rf, -RAD), f = V(-sg * 0.985, 0, 0.174); f.addScaledVector(ax, -f.dot(ax)).normalize();
      const sip = grip(side, lip, f, ax);
      let H = rest;
      if (ph === 'reach') H = mix(rest, pre, k); else if (ph === 'grab') H = mix(pre, hold, k); else if (ph === 'lift') H = mix(hold, sip, k); else if (ph === 'sip') H = sip;
      else if (ph === 'lower') H = mix(sip, hold, k); else if (ph === 'free') H = mix(hold, pre, k); else if (ph === 'back') H = mix(pre, rest, k);
      if (ph === 'lift' || ph === 'lower') { const u = ph === 'lift' ? k : 1 - k; H.w.y += Math.sin(Math.PI * u) * 0.012; H.k = 1; }
      if (ph === 'reach' || ph === 'back') H.w.y += Math.sin(Math.PI * k) * 0.018;
      const L = act.lift();
      // içerken dirsek yana kalkar: bilek kırılmadan bardak dudağa gelir (tools/gozcu/bilek.py)
      act.miss = P.arm(side, H.w, H.q, H.k, V(sg * (0.75 + 0.25 * L), -0.38 - 0.04 * L, -0.35 + 0.35 * L));
      act.held = ph === 'lift' || ph === 'sip' || ph === 'lower';
      if (act.held) { const h = P.holdAt(side, CUP_AT); tea.cup.quaternion.setFromUnitVectors(up, h.up); tea.cup.position.copy(h.p).addScaledVector(h.up, -CUP_H).sub(tea.home); tea.cup.quaternion.premultiply(tea.inv); tea.cup.position.applyQuaternion(tea.inv); }
      else { tea.cup.position.set(0, 0, 0); tea.cup.quaternion.identity(); }
      // öbür el: masada durur ya da sigara
      const o = fold ? flat(os, -sg * 0.145, 0.222, 1.25) : flat(os, -sg * (0.15 + seed * 0.03), 0.255 + seed * 0.02, 0.35 + seed * 0.5);
      if (!smoke) { P.arm(os, o.w, o.q, o.k, V(-sg * 0.75, -0.55, -0.35)); return; }
      const q1 = P.palmQ(os, V(sg * 0.62, 0.78, 0.05).normalize(), V(sg * 0.15, 0.05, -1)), C = [0.1, 0.008, 0.012], hi = { q: q1, w: m.clone().add(V(0, 0, 0.012)).sub(P.inHand(os, C, q1)), k: 0.12 };
      const ql = P.palmQ(os, V(sg * 0.3, 0.12, 0.92).normalize(), V(sg * 0.55, -0.8, 0)), lo = { q: ql, w: V(-sg * 0.17, y0 + 0.042, 0.285), k: 0.12 };
      const u = sm === 'up' ? S(sT / sD) : sm === 'drag' ? 1 : sm === 'down' ? 1 - S(sT / sD) : 0;
      const c = mix(lo, hi, u); act.dragK = u; P.arm(os, c.w, c.q, c.k, V(-sg * 0.75, -0.6, -0.3));
    }
  };
  return act;
}
