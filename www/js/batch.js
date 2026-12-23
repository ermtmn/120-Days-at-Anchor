// Durağan parça birleştirme: bir sahnedeki yüzlerce küçük ağ, malzeme türüne göre birkaç büyük ağda toplanır.
// Asıl ağlar sahnede kalır (konum, yıpranma, ad arama çalışsın) ama çizilmez (layers kapalı).
// Bir parça hareket eder ya da gizlenirse (kapı, volan, konserve…) o karede kendiliğinden birleşimden çıkar ve
// yine tek başına çizilir; hangi parçanın hareketli olduğunu elle işaretlemek gerekmez.
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _c = new THREE.Color();
const own = (m, k) => Object.prototype.hasOwnProperty.call(m, k);

/** makeMat({side, kind}): renksiz, köşe renkli ortak malzeme. skip(o): hiç dokunulmayacak alt ağaçlar. */
export function batchStatic(root, { makeMat, kindOf, skip = () => false, room = false, chunk = 0 }) {
  root.updateMatrixWorld(true); _inv.copy(root.matrixWorld).invert();
  const groups = new Map();
  const visit = (o, chain) => {
    if (!o.visible || skip(o) || o.userData.noWear) return;
    const ch = o === root ? chain : [...chain, o];
    const m0 = o.userData.mat0, g = o.geometry;
    if (o.isMesh && o !== root && m0 && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !m0.transparent && !o.material.transparent && !o.renderOrder
      && (room || !own(m0, 'onBeforeCompile')) && g?.attributes.position && g.attributes.normal && !g.morphAttributes.position && !o.children.length && !own(o, 'onBeforeRender')) {
      const map = o.material.map, kind = room && !map ? kindOf(m0) : null;
      const cz = chunk ? Math.floor(_m.multiplyMatrices(_inv, o.matrixWorld).elements[14] / chunk) : 0;
      const key = (map ? 'M' + o.material.uuid : 'C' + m0.side + '|' + kind) + '|' + cz;
      if (!groups.has(key)) groups.set(key, { list: [], map, kind, side: m0.side, mat: map ? o.material : null });
      groups.get(key).list.push({ o, chain: ch });
    }
    for (const c of o.children) visit(c, ch);
  };
  visit(root, []);

  const out = new THREE.Group(); out.name = 'batch'; out.userData.noWear = true; const entries = [];
  for (const G of groups.values()) {
    if (G.list.length < 2) continue;
    let nv = 0, ni = 0;
    for (const { o } of G.list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), UV = G.map ? new Float32Array(nv * 2) : null, C = new Uint8Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v0 = 0, i0 = 0; const geo = new THREE.BufferGeometry(), items = [];
    for (const { o, chain } of G.list) {
      const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, cnt = p.count;
      _m.multiplyMatrices(_inv, o.matrixWorld); _n.getNormalMatrix(_m); const flip = _m.determinant() < 0;
      for (let i = 0; i < cnt; i++) {
        _v.fromBufferAttribute(p, i).applyMatrix4(_m).toArray(P, (v0 + i) * 3);
        _v.fromBufferAttribute(n, i).applyMatrix3(_n).normalize().toArray(N, (v0 + i) * 3);
        if (UV && uv) { UV[(v0 + i) * 2] = uv.getX(i); UV[(v0 + i) * 2 + 1] = uv.getY(i); }
      }
      const ic = g.index ? g.index.count : cnt;
      for (let i = 0; i < ic; i += 3) { const a = v0 + (g.index ? g.index.getX(i) : i), b = v0 + (g.index ? g.index.getX(i + 1) : i + 1), c = v0 + (g.index ? g.index.getX(i + 2) : i + 2);
        I[i0 + i] = a; I[i0 + i + 1] = flip ? c : b; I[i0 + i + 2] = flip ? b : c; }
      const e = { o, chain, geo, C, v0, vn: cnt, i0, in: ic, tex: !!G.map, live: true }; items.push(e); entries.push(e);
      v0 += cnt; i0 += ic;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    if (UV) geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
    else geo.setAttribute('color', new THREE.BufferAttribute(C, 3, true));
    geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, G.mat || makeMat({ side: G.side, kind: G.kind })); mesh.matrixAutoUpdate = false; out.add(mesh);
  }
  const paint = e => {      // köşe rengi = parçanın o anki rengi (yıpranma kirletince yenilenir) × varsa önceden işlenmiş gölge
    if (e.tex) return; const col = e.o.material.color, vc = e.o.material.vertexColors && e.o.geometry.attributes.color;
    for (let i = 0; i < e.vn; i++) { const k = (e.v0 + i) * 3; _c.copy(col); if (vc) { _c.r *= vc.getX(i); _c.g *= vc.getY(i); _c.b *= vc.getZ(i); }
      // renkler doğrusal uzayda; 8 bitte koyu tonlar bozulmasın diye karekök saklanır (gölgelendirici karesini alır)
      e.C[k] = Math.sqrt(Math.min(1, _c.r)) * 255 + 0.5; e.C[k + 1] = Math.sqrt(Math.min(1, _c.g)) * 255 + 0.5; e.C[k + 2] = Math.sqrt(Math.min(1, _c.b)) * 255 + 0.5; }
  };
  const watch = new Map();  // düğüm → { son durum, ona bağlı parçalar }
  for (const e of entries) {
    paint(e); e.o.layers.disable(0); e.o.geometry.dispose();
    for (const nd of e.chain) { let w = watch.get(nd); if (!w) { w = { n: nd, s: new Float64Array(10), vis: nd.visible, par: nd.parent, es: [] }; snap(nd, w.s); watch.set(nd, w); } w.es.push(e); }
  }
  root.add(out); out.updateMatrixWorld(true);
  function snap(n, s) { const p = n.position, q = n.quaternion, k = n.scale; s[0] = p.x; s[1] = p.y; s[2] = p.z; s[3] = q.x; s[4] = q.y; s[5] = q.z; s[6] = q.w; s[7] = k.x; s[8] = k.y; s[9] = k.z; }
  const same = (n, s) => { const p = n.position, q = n.quaternion, k = n.scale; return s[0] === p.x && s[1] === p.y && s[2] === p.z && s[3] === q.x && s[4] === q.y && s[5] === q.z && s[6] === q.w && s[7] === k.x && s[8] === k.y && s[9] === k.z; };
  let list = [...watch.values()];
  function release(e) {
    if (!e.live) return; e.live = false; e.o.layers.enable(0);
    const ix = e.geo.index; ix.array.fill(e.v0, e.i0, e.i0 + e.in); ix.addUpdateRange(e.i0, e.in); ix.needsUpdate = true;
  }
  return {
    group: out, count: entries.length, meshes: out.children.length,
    check() {               // her karede: değişen düğüm varsa ona bağlı parçaları serbest bırak
      let dirty = false;
      for (const w of list) if (w.n.visible !== w.vis || w.n.parent !== w.par || !same(w.n, w.s)) { for (const e of w.es) release(e); w.gone = dirty = true; }
      if (dirty) list = list.filter(w => !w.gone && w.es.some(e => e.live));
    },
    recolor() { for (const e of entries) if (e.live) paint(e); for (const m of out.children) if (m.geometry.attributes.color) m.geometry.attributes.color.needsUpdate = true; },
    undo() { for (const e of entries) if (e.live) e.o.layers.enable(0); root.remove(out); for (const m of out.children) m.geometry.dispose(); }
  };
}

/** Yuvarlak parçaların kenar sayısını artırır (köşeli görünen lamba, boru, varil). Sonradan bükülmüş geometrilere dokunmaz. */
export function smoothRounds(root, minR = 0.045) {
  const cache = new Map(), bb = g => { g.computeBoundingBox(); return g.boundingBox; };
  root.traverse(o => {
    const g = o.geometry; if (!o.isMesh || !g?.parameters) return; const p = g.parameters; let key, mk, r;
    if (g.type === 'CylinderGeometry') { r = Math.max(p.radiusTop, p.radiusBottom); if (r < minR || p.radialSegments < 7 || p.radialSegments >= 24) return;
      mk = n => new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, n, p.heightSegments, p.openEnded, p.thetaStart, p.thetaLength); }
    else if (g.type === 'SphereGeometry') { r = p.radius; if (r < minR || p.widthSegments >= 24) return;
      mk = n => new THREE.SphereGeometry(p.radius, n, Math.round(n * 0.66), p.phiStart, p.phiLength, p.thetaStart, p.thetaLength); }
    else return;
    // geometri sonradan döndürülmüş/ölçeklenmişse parametreleri artık şeklini anlatmaz: atla
    const ref = bb(mk(g.type === 'SphereGeometry' ? p.widthSegments : p.radialSegments)), cur = bb(g);
    if (g.type === 'SphereGeometry' ? Math.abs(cur.max.y - ref.max.y) + Math.abs(cur.min.y - ref.min.y) > 0.02 * r : ref.max.distanceTo(cur.max) + ref.min.distanceTo(cur.min) > 1e-4) return;
    key = g.type + JSON.stringify(p); let ng = cache.get(key); if (!ng) cache.set(key, ng = mk(r > 0.15 ? 32 : 24)); o.geometry = ng;
  });
}
