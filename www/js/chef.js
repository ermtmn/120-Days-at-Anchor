// Aşçı kıyafeti: kısa pileli şapka ve gövdeye oturan kumaş önlük. Önlük, gövdenin gerçek yüzeyinden ölçülen bir kumaş
// ızgarasıdır; belden yukarısı omurgaya, etek iki uyluğa birden bağlıdır (yürürken ve otururken kumaş gibi gelir).
import * as THREE from 'three';
const _v = new THREE.Vector3();
const lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function clothTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#efece3'; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 9; i++) { const u = 14 + i * 28 + Math.random() * 10, g = x.createLinearGradient(u - 10, 0, u + 12, 0); g.addColorStop(0, 'rgba(90,86,76,0)'); g.addColorStop(0.5, `rgba(90,86,76,${0.07 + Math.random() * 0.08})`); g.addColorStop(1, 'rgba(90,86,76,0)'); x.fillStyle = g; x.fillRect(u - 10, 250, 24, 262); }
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '120,114,100'},.05)`; x.fillRect(Math.random() * 256, Math.random() * 512, 2, 1); }
  x.strokeStyle = 'rgba(120,112,96,.5)'; x.lineWidth = 2; x.setLineDash([5, 4]); x.strokeRect(7, 7, 242, 498);      // dikiş
  x.strokeRect(72, 296, 112, 74); x.setLineDash([]); x.fillStyle = 'rgba(90,84,70,.16)'; x.fillRect(72, 292, 112, 5); // cep
  for (const [u, v, r, a] of [[96, 236, 15, 0.1], [160, 262, 9, 0.12], [122, 408, 20, 0.07], [60, 330, 8, 0.1]]) { x.fillStyle = `rgba(150,92,40,${a})`; x.beginPath(); x.ellipse(u, v, r, r * 0.7, 0.4, 0, 7); x.fill(); }   // yemek lekeleri
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** person: crew3d kişisi (dinlenme pozunda). Döner: gizlenip gösterilecek parçalar. */
export function dressChef(person) {
  const { root, bones: B } = person; if (!B.Head || !B.pelvis || !B.thigh_l) return [];
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), at = b => _v.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv).clone();   // kök uzayı: +z ön, y yukarı
  const meshes = []; root.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const suit = meshes.find(m => /suit/i.test(m.name) || /suit/i.test(m.material.name || '')) || meshes[0], sk = suit.skeleton;
  const idx = Object.fromEntries(sk.bones.map((b, i) => [b.name, i]));
  const isTorso = n => /spine|pelvis|thigh|calf|clavicle/.test(n), isHead = n => n === 'Head';
  const pel = at(B.pelvis), knee = at(B.calf_l), chest = at(B.spine_03), neck = at(B.neck_01), hip = at(B.thigh_l);
  // --- gövde yüzeyi: yükseklik × açı kutularında en dış yarıçap
  const NA = 48, NY = 40, y0 = knee.y - 0.06, y1 = neck.y + 0.02, cz = pel.z + 0.005, R = Array.from({ length: NY }, () => new Float32Array(NA));
  const head = { x: 0, z0: 9, z1: -9, y1: -9, w: 0 };
  const scan = (m, fn) => { const p = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight; const toRoot = inv.clone().multiply(m.matrixWorld);
    for (let i = 0; i < p.count; i++) { let k = 0, w = -1; for (let j = 0; j < 4; j++) if (sw.getComponent(i, j) > w) { w = sw.getComponent(i, j); k = si.getComponent(i, j); } m.getVertexPosition(i, _v).applyMatrix4(toRoot); fn(_v, m.skeleton.bones[k].name); } };
  scan(suit, (v, n) => { if (!isTorso(n) || v.y < y0 || v.y > y1) return; const j = Math.round((v.y - y0) / (y1 - y0) * (NY - 1)), a = Math.atan2(v.x, v.z - cz), i = ((Math.round(a / (2 * Math.PI) * NA) % NA) + NA) % NA; R[j][i] = Math.max(R[j][i], Math.hypot(v.x, v.z - cz)); });
  for (const m of meshes) scan(m, (v, n) => { if (isHead(n)) head.y1 = Math.max(head.y1, v.y); });
  const ring = head.y1 - 0.045;                         // şapka bandının oturduğu yükseklik
  for (const m of meshes) scan(m, (v, n) => { if (isHead(n) && Math.abs(v.y - ring) < 0.012) { head.x = Math.max(head.x, Math.abs(v.x)); head.z0 = Math.min(head.z0, v.z); head.z1 = Math.max(head.z1, v.z); } });
  // boş kutuları komşulardan doldur, sonra yumuşat
  for (let pass = 0; pass < 6; pass++) for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) if (!R[j][i]) { const n = [R[j][(i + 1) % NA], R[j][(i + NA - 1) % NA], R[j - 1]?.[i], R[j + 1]?.[i]].filter(Boolean); if (n.length) R[j][i] = n.reduce((a, b) => a + b) / n.length; }
  const S = R.map((row, j) => row.map((_, i) => { let m = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) m = Math.max(m, R[Math.max(0, Math.min(NY - 1, j + dj))][(i + di + NA) % NA]); return m; }));
  const rad = (y, a) => { const fj = Math.max(0, Math.min(NY - 1.001, (y - y0) / (y1 - y0) * (NY - 1))), fi = ((a / (2 * Math.PI) * NA) % NA + NA) % NA, j = Math.floor(fj), i = Math.floor(fi), u = fi - i, v = fj - j;
    return lerp(lerp(S[j][i], S[j][(i + 1) % NA], u), lerp(S[j + 1][i], S[j + 1][(i + 1) % NA], u), v); };
  const waist = pel.y + 0.055, hipY = hip.y - 0.02;
  // yüzeyde bir nokta: etek kısmında kumaş bacak arasına girmez, kalça hizasından düz iner
  const point = (y, a, off) => { let r = rad(y, a); if (y < hipY) { const rh = rad(hipY, a); r = Math.max(r, rh * lerp(1, 0.74, sm(hipY, hipY - 0.07, y))); } return new THREE.Vector3(Math.sin(a) * (r + off), y, cz + Math.cos(a) * (r + off)); };
  const weights = p => {                              // kemik ağırlıkları: yüksekliğe ve yana göre
    if (p.y >= hipY) { const st = [['pelvis', pel.y], ['spine_01', at(B.spine_01).y], ['spine_02', at(B.spine_02).y], ['spine_03', chest.y]]; if (p.y <= st[0][1]) return [['pelvis', 1]];
      for (let k = 0; k < 3; k++) if (p.y <= st[k + 1][1]) { const t = (p.y - st[k][1]) / Math.max(1e-4, st[k + 1][1] - st[k][1]); return [[st[k][0], 1 - t], [st[k + 1][0], t]]; } return [['spine_03', 1]]; }
    const d = sm(hipY, hipY - 0.12, p.y), l = sm(-0.05, 0.05, p.x * Math.sign(hip.x || 1)); return [['pelvis', 1 - d], ['thigh_l', d * l], ['thigh_r', d * (1 - l)]]; };
  // kök uzayı → bağlama uzayı (dinlenme pozunda bütün kemikler aynı dönüşümü verir)
  const M = new THREE.Matrix4().multiplyMatrices(sk.bones[idx.pelvis].matrixWorld, sk.boneInverses[idx.pelvis]);
  const toBind = inv.clone().multiply(suit.matrixWorld).multiply(suit.bindMatrixInverse).multiply(M).multiply(suit.bindMatrix).invert();
  const parts = [];
  const skinned = (P, UV, I, mat, wf = weights) => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(P.length * 3), si = new Uint16Array(P.length * 4), sw = new Float32Array(P.length * 4);
    P.forEach((p, i) => { wf(p).forEach(([n, w], k) => { si[i * 4 + k] = idx[n]; sw[i * 4 + k] = w; }); _v.copy(p).applyMatrix4(toBind).toArray(pos, i * 3); });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(UV), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.position.copy(suit.position); m.quaternion.copy(suit.quaternion); m.scale.copy(suit.scale); suit.parent.add(m); m.updateMatrixWorld(true); m.bind(sk, suit.bindMatrix); parts.push(m); return m; };
  const cloth = new THREE.MeshStandardMaterial({ map: clothTex(), roughness: 0.92, side: THREE.DoubleSide }), white = new THREE.MeshStandardMaterial({ color: 0xe9e5da, roughness: 0.9, side: THREE.DoubleSide });
  // --- önlük: göğüs parçası dar, belden aşağısı yanlara sarar
  const top = chest.y + (neck.y - chest.y) * 0.58, bot = knee.y + 0.02, half = y => y > waist ? lerp(1.12, 0.62, sm(waist, top, y)) : lerp(1.12, 1.3, sm(waist, hipY, y));
  { const NU = 22, NV = 30, P = [], UV = [], I = [], K = []; for (let v = 0; v <= NV; v++) for (let u = 0; u <= NU; u++) { const y = lerp(top, bot, v / NV), a = lerp(-1, 1, u / NU) * half(y); P.push(point(y, a, 0.011 + (y < hipY ? 0.004 * Math.sin(u * 1.9) * sm(hipY, bot, y) : 0))); UV.push(u / NU, 1 - v / NV); }
    for (let v = 0; v < NV; v++) for (let u = 0; u < NU; u++) { const a = v * (NU + 1) + u; (lerp(top, bot, v / NV) > hipY + 0.035 ? I : K).push(a, a + NU + 1, a + 1, a + 1, a + NU + 1, a + NU + 2); }
    skinned(P, UV, I, cloth); skinned(P, UV, K, cloth).userData.skirt = true; }   // etek ayrı parça: masada otururken gizlenir, tablaya girmez
  // bel bağı (gövdeyi çepeçevre) ve arkada fiyonk
  { const N = 40, P = [], UV = [], I = []; for (let u = 0; u <= N; u++) for (let v = 0; v < 2; v++) { P.push(point(waist + (v ? 0.011 : -0.011), u / N * 2 * Math.PI, 0.016)); UV.push(u / N, v); }
    for (let u = 0; u < N; u++) { const a = u * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } skinned(P, UV, I, white); }
  { const P = [], UV = [], I = [], o = point(waist, Math.PI, 0.022); const strip = pts => { const b = P.length; pts.forEach(([x, y, z], i) => { P.push(new THREE.Vector3(o.x + x, o.y + y + 0.008, o.z - z), new THREE.Vector3(o.x + x, o.y + y - 0.008, o.z - z)); UV.push(i, 0, i, 1); if (i) { const a = b + i * 2; I.push(a - 2, a - 1, a, a, a - 1, a + 1); } }); };
    for (const s of [-1, 1]) { strip([[0, 0, 0], [s * 0.03, 0.018, 0.012], [s * 0.055, 0.006, 0.014], [s * 0.03, -0.01, 0.01], [0, 0, 0.004]]); strip([[0, 0, 0.004], [s * 0.014, -0.04, 0.008], [s * 0.024, -0.09, 0.006]]); } skinned(P, UV, I, white, () => [['pelvis', 0.5], ['spine_01', 0.5]]); }
  // boyun askısı: göğüs köşelerinden ensenin arkasına
  { const n = 24, P = [], UV = [], I = [], a0 = half(top) - 0.04, nr = 0.062; for (let u = 0; u <= n; u++) { const t = u / n, s = t * 2 - 1, k = Math.abs(s); let p;
      if (k > 0.45) { const q = (1 - k) / 0.55, A = point(top, Math.sign(s) * a0, 0.012), C = new THREE.Vector3(Math.sign(s) * nr, neck.y + 0.012, neck.z + 0.012); p = A.clone().lerp(C, q); const rr = rad(p.y, Math.atan2(p.x, p.z - cz)) + 0.01, h = Math.hypot(p.x, p.z - cz); if (q < 0.85 && h < rr) { p.x *= rr / h; p.z = cz + (p.z - cz) * rr / h; } }
      else { const q = s / 0.45 * Math.PI / 2; p = new THREE.Vector3(Math.sin(q) * nr, neck.y + 0.012 + Math.cos(q) * 0.012, neck.z + 0.012 - Math.cos(q) * 0.066); }
      const out = new THREE.Vector3(p.x, 0, p.z - neck.z).normalize().multiplyScalar(0.004); P.push(p.clone().add(out).add(new THREE.Vector3(0, 0.007, 0)), p.clone().add(out).add(new THREE.Vector3(0, -0.007, 0))); UV.push(t, 0, t, 1); if (u) { const a = u * 2; I.push(a - 2, a - 1, a, a, a - 1, a + 1); } }
    skinned(P, UV, I, white, () => [['spine_03', 1]]); }
  // --- şapka: başa oturan bant + pileli, hafif yana yatık yumuşak tepe
  { const rx = Math.max(0.06, head.x) + 0.004, rz = Math.max(0.07, (head.z1 - head.z0) / 2) + 0.004, hc = (head.z0 + head.z1) / 2, N = 96, prof = [[1, 0], [1.01, 0.036], [1.04, 0.04], [1.14, 0.054], [1.21, 0.07], [1.21, 0.084], [1.1, 0.098], [0.84, 0.105], [0.42, 0.104], [0, 0.101]], P = [], UV = [], I = [], C = [];
    prof.forEach(([k, y], j) => { for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI, pl = j > 1 && j < 9 ? Math.cos(a * 24) : 0, kk = k * (1 + 0.028 * pl), lean = sm(0.045, 0.13, y); P.push(Math.sin(a) * rx * kk + 0.012 * lean, ring - 0.004 + y + 0.008 * Math.sin(a + 0.6) * lean, hc + Math.cos(a) * rz * kk - 0.008 * lean); const sh = j < 2 ? 0.9 : 0.93 + 0.07 * pl; C.push(sh, sh, sh * 0.975); UV.push(i / N, y); } });
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; I.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
    // pile gölgesi dokuda (köşe rengi yerine): dikey ince çizgiler
    const c = document.createElement('canvas'); c.width = 384; c.height = 8; const x = c.getContext('2d'); for (let i = 0; i < 384; i++) { const q = 232 + 14 * Math.cos(i / 384 * 48 * Math.PI) | 0; x.fillStyle = `rgb(${q},${q - 2},${q - 9})`; x.fillRect(i, 0, 1, 8); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const hat = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9, side: THREE.DoubleSide })); hat.frustumCulled = false; root.add(hat); hat.updateMatrixWorld(true); B.Head.attach(hat); parts.push(hat); }
  return parts;
}
