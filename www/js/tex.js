// Döşenebilir PBR dokular (renk / normal / pürüz). Malzeme hemen döner; dokular yüklenince takılır.
// Dokular www/tex altında (Poly Haven CC0 ve Catch & Capital'ın kendi üretimi; bkz. THIRD_PARTY.md).
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const cache = {};
// Renk dokusunu ortalaması beyaza yakın olacak şekilde dengele: malzemenin rengi aynı kalır, doku yalnız desen katar
function level(t) {
  const S = Math.min(512, t.image.width), c = document.createElement('canvas'); c.width = S; c.height = Math.round(S * t.image.height / t.image.width);
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(t.image, 0, 0, c.width, c.height);
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data, m = [0, 0, 0]; let n = 0;
  for (let i = 0; i < d.length; i += 64) { for (let k = 0; k < 3; k++) m[k] += d[i + k]; n++; }
  const lum = (m[0] + m[1] + m[2]) / 3 / n, g = m.map(v => 243 / Math.max(20, lum * 0.35 + (v / n) * 0.65));   // tonun üçte biri dokudan gelsin
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) { const v = d[i + k] * g[k]; d[i + k] = v > 255 ? 255 : v; }
  x.putImageData(im, 0, 0); t.image = c; t.needsUpdate = true;
}
function load(name, kind) {
  const k = `${name}_${kind}`;
  if (!cache[k]) cache[k] = loader.loadAsync(`tex/${k}.jpg`).then(t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (kind === 'c') t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (kind === 'c') level(t);
    return t;
  }).catch(() => null);
  return cache[k];
}

// name: doku adı (metal, paint, shutter, corr, concrete, lambri, sole, ash, wood, plaster, rope)
// rx, ry: tekrar sayısı (box yüzü başına ya da UV birimi başına)
export function texMat(name, color = 0xffffff, rx = 1, ry = 1, extra = {}) {
  const { normalScale = 1, ...rest } = extra;
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0.15, ...rest });
  m.normalScale = new THREE.Vector2(normalScale, normalScale);
  const slots = { c: 'map', n: 'normalMap', r: 'roughnessMap' };
  for (const [kind, slot] of Object.entries(slots)) {
    load(name, kind).then(t => {
      if (!t) return;
      const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true;
      m[slot] = c; m.needsUpdate = true;
      // sahnenin bu malzemeden türettiği hafif malzemelere de tak (önceden yalnız asıl malzemeye takılıyor, hiç görünmüyordu)
      if (slot === 'map') for (const l of m.userData.lites || []) { l.map = c; l.needsUpdate = true; }
    });
  }
  return m;
}

// Gölge ayarı: sahnedeki dolu ağlar gölge verir ve alır (çizgi, nokta ve saydamlar hariç)
export function enableShadows(root, { cast = true, receive = true } = {}) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some(m => m.transparent || m.isMeshBasicMaterial || m.isShaderMaterial)) return;
    o.castShadow = cast; o.receiveShadow = receive;
  });
}

/** Şimdiye kadar istenen bütün dokular yüklenince çözülür. */
export const texReady = () => Promise.allSettled(Object.values(cache)).then(() => new Promise(r => setTimeout(r, 0)));
