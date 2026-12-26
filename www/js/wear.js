// Geminin yıpranması: 25 günde bir kademe (0..7). Gün geçtikçe boya kirlenir ve paslanır, duvar/tavanda lekeler,
// güverte, ambar ve makine dairesinde yağ/mazot lekeleri çoğalır; ~125. günden sonra koridorda örümcek ağları,
// ambarda ağlar ve örümcekler belirir. Her şey tohumlu rastgele yerleşir (her oyunda aynı yerde, kademeyle açılır).
import * as THREE from 'three';

export const wearStage = day => Math.max(0, Math.min(7, Math.floor(((day || 1) - 1) / 25)));

function rnd(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

const TEX = {};
function tex(kind) {
  if (TEX[kind]) return TEX[kind];
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), r = rnd(kind.length * 977 + 13);
  if (kind === 'oil') {               // koyu, kenarı yumuşak, içi parlak yağ/mazot lekesi
    for (let i = 0; i < 7; i++) { const cx = S / 2 + (r() - 0.5) * S * 0.45, cy = S / 2 + (r() - 0.5) * S * 0.35, rr = S * (0.12 + r() * 0.22);
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, 'rgba(22,17,12,.34)'); g.addColorStop(0.6, 'rgba(28,20,14,.2)'); g.addColorStop(1, 'rgba(25,18,12,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill(); }
    for (let i = 0; i < 3; i++) { const g = x.createRadialGradient(S * (0.4 + r() * 0.2), S * (0.4 + r() * 0.2), 0, S / 2, S / 2, S * 0.2); g.addColorStop(0, 'rgba(90,70,110,.25)'); g.addColorStop(1, 'rgba(60,90,70,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
  } else if (kind === 'grime') {      // kahverengi kir/küf lekesi
    for (let i = 0; i < 40; i++) { const cx = S / 2 + (r() - 0.5) * S * 0.6, cy = S / 2 + (r() - 0.5) * S * 0.6, rr = S * (0.04 + r() * 0.14);
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, `rgba(${60 + r() * 30},${48 + r() * 20},${30},.32)`); g.addColorStop(1, 'rgba(60,45,30,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill(); }
  } else if (kind === 'rust') {       // yukarıdan aşağı pas akıntısı
    for (let i = 0; i < 7; i++) { const sx = S * (0.3 + r() * 0.4), w = 4 + r() * 14, len = S * (0.5 + r() * 0.5), g = x.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, 'rgba(125,58,22,.75)'); g.addColorStop(1, 'rgba(125,58,22,0)'); x.fillStyle = g; x.fillRect(sx, 0, w, len); }
    const g = x.createRadialGradient(S / 2, 12, 0, S / 2, 12, S * 0.25); g.addColorStop(0, 'rgba(110,50,20,.8)'); g.addColorStop(1, 'rgba(110,50,20,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S * 0.4);
  } else if (kind === 'soot') {       // makinede is/duman lekesi (yukarı doğru)
    const g = x.createRadialGradient(S / 2, S * 0.85, 0, S / 2, S * 0.6, S * 0.5); g.addColorStop(0, 'rgba(10,10,10,.7)'); g.addColorStop(1, 'rgba(10,10,10,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  } else if (kind === 'webc') {       // köşe/tavan ağı: üst kenarın ortasından aşağı yelpaze gibi açılan teller ve sarkık halkalar
    x.strokeStyle = 'rgba(245,245,240,.85)'; x.lineWidth = 1.4; const n = 11, cx = S / 2, R = S * 0.95, ang = i => Math.PI * (0.06 + 0.88 * i / (n - 1));
    for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx + Math.cos(ang(i)) * R * 0.55, Math.sin(ang(i)) * R); x.stroke(); }
    for (let k = 1; k < 13; k++) { const rr = k / 13; x.beginPath(); for (let i = 0; i < n; i++) { const a = ang(i), px = cx + Math.cos(a) * R * 0.55 * rr, py = Math.sin(a) * R * rr * (1 + 0.06 * Math.sin(i * 2.3 + k)); i ? x.quadraticCurveTo((px + x._lx) / 2, (py + x._ly) / 2 + 4, px, py) : x.moveTo(px, py); x._lx = px; x._ly = py; } x.stroke(); }
    x.strokeStyle = 'rgba(245,245,240,.4)'; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(cx + (r() - 0.5) * S * 0.5, r() * S * 0.3); x.lineTo(cx + (r() - 0.5) * S, r() * S); x.stroke(); }
  } else if (kind === 'web') {        // köşe örümcek ağı: sol üst köşeden yayılan teller ve sarmal
    x.strokeStyle = 'rgba(235,235,230,.75)'; x.lineWidth = 1.2; const n = 9, R = S * 0.95, ang = i => i / (n - 1) * Math.PI / 2;
    for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(ang(i)) * R, Math.sin(ang(i)) * R); x.stroke(); }
    for (let k = 1; k < 14; k++) { const rr = k * R / 14; x.beginPath(); for (let i = 0; i < n; i++) { const a = ang(i), sag = rr * (0.9 + 0.08 * Math.sin(i * 2 + k)); i ? x.lineTo(Math.cos(a) * sag, Math.sin(a) * sag) : x.moveTo(Math.cos(a) * sag, Math.sin(a) * sag); } x.stroke(); }
    x.strokeStyle = 'rgba(235,235,230,.35)'; for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(r() * S * 0.6, r() * S * 0.6); x.lineTo(r() * S, r() * S); x.stroke(); }
  } else if (kind === 'webflat') {    // asılı, düzensiz ağ (ambar)
    x.strokeStyle = 'rgba(245,245,240,.8)'; x.lineWidth = 1.4; const cx = S / 2, cy = S / 2, n = 12;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * S * 0.5, cy + Math.sin(a) * S * 0.5); x.stroke(); }
    for (let k = 1; k < 12; k++) { x.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = k * S * 0.04 * (0.92 + 0.1 * Math.sin(i * 3 + k)); i ? x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (TEX[kind] = t);
}
const MATS = {};
function mat(kind) {
  if (MATS[kind]) return MATS[kind];
  const m = new THREE.MeshBasicMaterial({ map: tex(kind), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide, toneMapped: false,
    color: kind.startsWith('web') ? 0xc8c8c2 : 0xffffff });
  m.userData.noWear = true; return (MATS[kind] = m);
}

// Örümcek: gövde + baş + 8 bacak
function spider(s = 1) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x0c0a08 });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.022 * s, 8, 6), m));
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.013 * s, 6, 5), m); h.position.y = 0.026 * s; g.add(h);
  for (let i = 0; i < 8; i++) { const side = i < 4 ? -1 : 1, k = i % 4, l = new THREE.Mesh(new THREE.CylinderGeometry(0.0025 * s, 0.0025 * s, 0.07 * s, 3), m);
    l.position.set(side * 0.03 * s, (0.012 - k * 0.009) * s, 0); l.rotation.z = side * (1.1 + (k - 1.5) * 0.25); g.add(l); }
  g.userData.spider = true; return g;
}

/** Bir odaya yıpranma katmanı ekler. box: {w,d,h}; levels: kat zeminlerinin y değerleri. Dönen nesnenin set(stage) metodu var. */
export function roomWear(root, box, { seed = 1, levels = [0], grime = 1, oil = 0, soot = 0, webs = 0, webFrom = 5, spiders = 0, rust = 0, back = false } = {}) {
  const r = rnd(seed * 7919 + 1), grp = new THREE.Group(); grp.userData.noWear = true; root.add(grp);
  const { w, d, h } = box, items = [], spiderList = [];
  const add = (m, st) => { m.userData.st = st; m.renderOrder = 2; grp.add(m); items.push(m); return m; };
  const plane = (kind, sw, sh) => new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), mat(kind));
  const walls = [[0, -d / 2, 0, w], [-w / 2, 0, Math.PI / 2, d], [w / 2, 0, -Math.PI / 2, d]]; if (back) walls.push([0, d / 2, Math.PI, w]);
  for (const y0 of levels) {
    // duvarlarda kir (alt kısımlarda yoğun) ve pas akıntısı; tavanda lekeler
    for (let i = 0; i < Math.round(8 * grime); i++) for (const st of [1, 3, 5, 7]) {
      if (r() > 0.6) continue;
      const [cx, cz, ry, len] = walls[Math.floor(r() * walls.length)], u = (r() - 0.5) * (len - 0.6), s = 0.5 + r() * 0.9, y = y0 + 0.2 + r() * (h * 0.7);
      const p = add(plane('grime', s, s * (0.6 + r() * 0.5)), st); p.rotation.y = ry;
      p.position.set(cx + Math.cos(ry) * u + Math.sin(ry) * 0.012, y, cz - Math.sin(ry) * u + Math.cos(ry) * 0.012);
    }
    for (let i = 0; i < Math.round(5 * (grime + rust)); i++) {
      const st = 1 + Math.floor(r() * 7), [cx, cz, ry, len] = walls[Math.floor(r() * walls.length)], u = (r() - 0.5) * (len - 0.6), s = 0.35 + r() * 0.4;
      const p = add(plane('rust', s, s * 1.8), st); p.rotation.y = ry;
      p.position.set(cx + Math.cos(ry) * u + Math.sin(ry) * 0.013, y0 + h - s * 0.9 - 0.08, cz - Math.sin(ry) * u + Math.cos(ry) * 0.013);
    }
    for (let i = 0; i < Math.round(4 * grime); i++) {      // tavan lekeleri
      const st = 1 + Math.floor(r() * 7), s = 0.5 + r() * 0.8, p = add(plane('grime', s, s), st); p.rotation.x = Math.PI / 2;
      p.position.set((r() - 0.5) * (w - 0.6), y0 + h - 0.05, (r() - 0.5) * (d - 0.4));
    }
    for (let i = 0; i < Math.round(6 * oil + 3 * grime); i++) {   // zeminde yağ/mazot ve kir
      const st = Math.max(0, Math.min(7, Math.floor(r() * 8 - (oil > 1 ? 2 : 0)))), s = 0.35 + r() * (oil ? 1.1 : 0.6), p = add(plane(oil && r() < 0.75 ? 'oil' : 'grime', s, s * (0.6 + r() * 0.6)), st);
      p.rotation.x = -Math.PI / 2; p.rotation.z = r() * 6.28; p.position.set((r() - 0.5) * (w - 0.5), y0 + 0.012 + r() * 0.004, (r() - 0.5) * (d - 0.4));
    }
    for (let i = 0; i < Math.round(5 * soot); i++) {      // makinede is
      const st = Math.floor(r() * 7), [cx, cz, ry, len] = walls[Math.floor(r() * walls.length)], u = (r() - 0.5) * (len - 0.6), s = 0.7 + r() * 0.9;
      const p = add(plane('soot', s, s), st); p.rotation.y = ry; p.position.set(cx + Math.cos(ry) * u + Math.sin(ry) * 0.014, y0 + h * 0.55, cz - Math.sin(ry) * u + Math.cos(ry) * 0.014);
    }
    // örümcek ağları: tavan köşelerinde ve kirişlerde, kademe ilerledikçe çoğalır
    if (webs) {
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      for (let i = 0; i < Math.round(6 * webs); i++) {
        const st = Math.min(7, webFrom + Math.floor(r() * (8 - webFrom))), s2 = 0.45 + r() * 0.5 * webs, p = add(plane('webc', s2, s2), st);
        if (i < 4) {   // köşe: iki duvar arasında çapraz, dikey düzlem
          const [sx, sz] = corners[i]; p.position.set(sx * (w / 2 - s2 * 0.33), y0 + h - s2 / 2 - 0.01, sz * (d / 2 - s2 * 0.33)); p.rotation.y = Math.atan2(-sx, -sz) + Math.PI;
        } else {       // tavan ile duvar arasında: duvara yakın, hafif eğik
          const sz = r() < 0.5 ? -1 : 1; p.position.set((r() - 0.5) * (w - 1), y0 + h - s2 / 2 - 0.01, sz * (d / 2 - 0.06)); p.rotation.y = sz > 0 ? Math.PI : 0; p.rotation.x = -sz * 0.35;
        }
      }
      if (spiders) for (let i = 0; i < Math.round(3 * webs); i++) {   // asılı, düz ağlar (ambar)
        const st = Math.min(7, webFrom + Math.floor(r() * (8 - webFrom))), s = 0.7 + r() * 0.9, p = add(plane('webflat', s, s), st);
        p.position.set((r() - 0.5) * (w - 1.5), y0 + h - 0.35 - r() * 0.6, (r() < 0.5 ? -1 : 1) * (d / 2 - 0.03)); if (p.position.z > 0) p.rotation.y = Math.PI;
        for (let k = 0; k < spiders; k++) { const sp = spider(1.3 + r()); sp.position.copy(p.position).add(new THREE.Vector3((r() - 0.5) * s * 0.4, (r() - 0.5) * s * 0.4, -Math.sign(p.position.z) * 0.015)); sp.rotation.z = r() * 6; add(sp, Math.min(7, st + k)); spiderList.push(sp); }
      }
    }
  }
  let cur = -1;
  return {
    set(stage) { if (stage === cur) return; cur = stage; for (const m of items) m.visible = stage >= m.userData.st; },
    tick(t) { for (let i = 0; i < spiderList.length; i++) { const s = spiderList[i]; if (s.visible) s.rotation.z += Math.sin(t * 0.7 + i * 3) * 0.004; } }
  };
}

/** Güverte: yağ lekeleri (ambar kapakları çevresi, makine kapısı önü). place(x,z) güverte noktalarını döndürür. */
export function deckWear(ship, pts, deckY, seed = 3) {
  const r = rnd(seed), grp = new THREE.Group(); grp.userData.noWear = true; ship.add(grp); const items = [];
  for (const [x, z, sc] of pts) {
    const s = (0.5 + r() * 0.9) * (sc || 1), p = new THREE.Mesh(new THREE.PlaneGeometry(s, s * (0.6 + r() * 0.5)), mat(r() < 0.7 ? 'oil' : 'grime'));
    p.rotation.x = -Math.PI / 2; p.rotation.z = r() * 6.28; p.position.set(x, deckY + 0.015, z); p.userData.st = Math.floor(r() * 8); p.renderOrder = 2; grp.add(p); items.push(p);
  }
  let cur = -1;
  return { set(stage) { if (stage === cur) return; cur = stage; for (const m of items) m.visible = stage >= m.userData.st; } };
}

/** Boya kirlenmesi: ağacın malzeme renklerini kir rengine doğru kaydırır (mürettebat hariç). */
export function tintTree(root, k, dirt = 0x5a4632, skip = o => false) {
  const D = new THREE.Color(dirt);
  const visit = o => {
    if (skip(o) || o.userData.noWear) return;
    if (o.isMesh && !o.isSkinnedMesh) { const m0 = o.userData.mat0;
      for (const m of [m0, o.material]) {
        if (!m || Array.isArray(m) || !m.color || m.userData?.noWear || m.transparent || (m.emissive && m.emissive.getHex() !== 0)) continue;
        // dönüştürülmüş malzemenin asıl rengi, kaynağının asıl rengidir (kalite değişince kir iki kez binmesin)
        if (!m.userData.c0) m.userData.c0 = (m !== m0 && m0?.userData?.c0) ? m0.userData.c0.clone() : m.color.clone();
        m.color.copy(m.userData.c0).lerp(D, k);
      } }
    for (const c of o.children) visit(c);
  };
  visit(root);
}
