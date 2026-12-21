// Döşenebilir PBR dokular (renk / normal / pürüz). Malzeme hemen döner; dokular yüklenince takılır.
// Dokular www/tex altında (Poly Haven CC0 ve Catch & Capital'ın kendi üretimi; bkz. THIRD_PARTY.md).
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const cache = {};
function load(name, kind) {
  const k = `${name}_${kind}`;
  if (!cache[k]) cache[k] = loader.loadAsync(`tex/${k}.jpg`).then(t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (kind === 'c') t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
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
