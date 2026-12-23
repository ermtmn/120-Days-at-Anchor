// Koster gövdesi: postalar (enine kesitler) boyunca örülen gerçek gövde formu.
// Eksenler: x = en (iskele -, sancak +), y = yükseklik (su hattı 0, güverte DECK), z = boy (pruva -, kıç +).
// Özellikler: yatık bodoslama (rake), pruvada dışa açılım (flare), yuvarlak sintine dönüşü, düz dip,
// baş ve kıçta yükselen güverte hattı (sheer), yuvarlak köşeli kıç ayna, su altında pervaneye doğru incelen kıç.
import * as THREE from 'three';

export const DECK = 2.5;
export const KEEL = -1.5;
export const BEAM = 3.1;              // yarım en (midship)
export const Z_STERN = 20, Z_BOW = -21.5;

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Güverte hattı yüksekliği (DECK'e eklenir): pruvada baş kasaraya, kıçta hafifçe yükselir
export function sheer(z) {
  if (z < -13.1) return 1.2 * sstep(-13.12, -13.32, z) + 0.3 * sstep(-16, Z_BOW, z);
  if (z > 13) return 0.3 * sstep(13, Z_STERN, z);
  return 0;
}
export function topY(z) { return DECK + sheer(z); }

// Su hattı/güverte planı: z'de, y yüksekliğinde yarım en
export function halfBreadth(z, y) {
  // Bodoslama yatık: alt su hatları daha kıçta biter
  const rake = (topY(z) - y) * 0.32;
  const zb = z - rake;                                // pruva hesabı için kaydırılmış z (alt su hatları daha kıçta sivrilir)
  let b = BEAM;
  // Pruva girişi: z -9'dan uca doğru incelir; üstte daha dolgun (flare)
  if (zb < -9) {
    const t = Math.min(1, (-9 - zb) / (-9 - Z_BOW));
    const flare = 0.55 + 0.45 * sstep(KEEL, topY(z), y); // yukarı doğru dolgunlaşır
    b *= Math.max(0, Math.pow(1 - t, 0.9 + 0.45 * (1 - flare)));   // üstten bakınca V şeklinde sivri pruva (eskiden yuvarlak/küt görünüyordu)
  }
  // Kıç: güvertede ayna köşeleri yuvarlak, su altında pervaneye doğru incelir (run)
  if (z > 12) {
    const t = sstep(12, Z_STERN, z);
    b *= 1 - 0.14 * t;                                 // aynaya doğru hafif daralma
    if (y < 0.4) b *= 1 - 0.85 * t * sstep(0.4, KEEL + 0.2, y);
  }
  // Sintine dönüşü (yarıçap r) ve düz dip
  const r = 0.75;
  if (y < KEEL + r) {
    const dy = KEEL + r - y;
    b = Math.max(0, b - r + Math.sqrt(Math.max(0, r * r - dy * dy)));
  }
  return Math.max(0, b);
}

// Pruva ucunun z'si (y yüksekliğinde) — bodoslama hattı
export function stemZ(y) { return Z_BOW - (topY(Z_BOW) - y) * -0.32; }

// Gövde yüzeyi: y0..y1(z) bandı (iki borda + gerekirse dip ve ayna)
export function hullBand(y0, y1fn, { bottom = false, transom = true, nz = 96, ny = 10 } = {}) {
  const pos = [], uv = [], idx = [];
  const zs = [];
  for (let i = 0; i <= nz; i++) { const u = i / nz; zs.push(Z_STERN + (Z_BOW - Z_STERN) * Math.pow(u, 1)); }
  const rows = []; // her istasyon için [sancak noktaları..., iskele noktaları...]
  const put = (x, y, z) => { pos.push(x, y, z); uv.push(z / 4, y / 4); return pos.length / 3 - 1; };
  for (const z of zs) {
    const ytop = typeof y1fn === 'function' ? y1fn(z) : y1fn;
    const S = [], P = [];
    for (let j = 0; j <= ny; j++) {
      const y = y0 + (ytop - y0) * (j / ny);
      const b = halfBreadth(z, y);
      S.push(put(b, y, z)); P.push(put(-b, y, z));
    }
    rows.push({ S, P, z });
  }
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], b = rows[i + 1];
    for (let j = 0; j < ny; j++) {
      // sancak (dışa bakan yüz)
      idx.push(a.S[j], b.S[j], a.S[j + 1], a.S[j + 1], b.S[j], b.S[j + 1]);
      // iskele (ters sıra)
      idx.push(a.P[j], a.P[j + 1], b.P[j], a.P[j + 1], b.P[j + 1], b.P[j]);
    }
    if (bottom) idx.push(a.P[0], b.P[0], a.S[0], a.S[0], b.P[0], b.S[0]);
  }
  if (transom) { // kıç ayna kapağı (ilk istasyon)
    const r = rows[0];
    for (let j = 0; j < ny; j++) idx.push(r.P[j], r.S[j], r.P[j + 1], r.P[j + 1], r.S[j], r.S[j + 1]);
  }
  { // pruva burnu: son istasyonda iki borda birleşmiyor; araya kapak (önden bakınca gövdenin içi görünmesin), iki yüzlü
    // kapağın kendi köşe noktaları var: bordayla paylaşılan noktalar yüzünden normaller bozuluyor, burun gri/beyaz görünüyordu
    const r = rows[rows.length - 1], z = r.z, cS = [], cP = [];
    for (let j = 0; j <= ny; j++) { const y = pos[r.S[j] * 3 + 1], b = pos[r.S[j] * 3]; cS.push(put(b, y, z)); cP.push(put(-b, y, z)); }
    for (let j = 0; j < ny; j++) idx.push(cS[j], cP[j], cS[j + 1], cS[j + 1], cP[j], cP[j + 1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Güverte planı (y = DECK'te kontur) — güverte, küpeşte ve trabzan için
export function deckShape(y = DECK) {
  const sh = new THREE.Shape(), N = 80;
  const pts = [];
  for (let i = 0; i <= N; i++) { const z = Z_STERN + (Z_BOW - Z_STERN) * (i / N); pts.push([halfBreadth(z, y), z]); }
  sh.moveTo(-pts[0][0], pts[0][1]);
  for (const [x, z] of pts) sh.lineTo(-x, z);
  for (let i = pts.length - 1; i >= 0; i--) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  return sh;
}
// Küpeşte hattı: güverte kenarı boyunca (sheer'i izler)
export function sheerLine(n = 90) {
  const L = [];
  for (let i = 0; i <= n; i++) { const z = Z_STERN + (Z_BOW - Z_STERN) * (i / n); L.push(new THREE.Vector3(halfBreadth(z, topY(z)), topY(z), z)); }
  const R = L.slice().reverse().map(v => new THREE.Vector3(-v.x, v.y, v.z));
  return [new THREE.Vector3(-L[0].x, L[0].y, L[0].z), ...L, ...R];
}
