// 120 Days at Anchor — 3D sahne (Three.js). Demir yerinde ~88 m kuru yük koster gemisi.
// Gemi z ekseni boyunca uzanır: pruva -z (ekranın üstü), kıç +z (kameraya yakın).
import * as THREE from 'three';
import { createCrew } from './crew3d.js';

const FACE_CAM = -2.6;          // kameraya dönük bakış
const JOB_FACE = { gen: 0, fish: -Math.PI / 2, rain: -Math.PI / 2 };
const JOB_CLIP = { gen: 'netcheck', fish: 'fishidle', rain: 'haul' };
const IDLE_CLIP = { riza: 'stand', hamdi: 'stand2', yasar: 'smoke', levan: 'lookout', deniz: 'stand' };
const CREW_COLORS = { riza: 0x3b5f8a, hamdi: 0xd08a2e, yasar: 0xe8e2d4, levan: 0x5d8a4e, deniz: 0xc0504d };
const DECK = 2.5;

// Sahnedeki yerler (işlerin ve konuşmacıların yeri)
export const SPOTS = {
  engine: new THREE.Vector3(1.6, DECK + 1.9, 12.1), // makine dairesi kapısı (köşk önü, sancak)
  stern: new THREE.Vector3(-2.65, DECK, 5.5),   // iskele küpeştesi (balık tutma)
  hatch: new THREE.Vector3(0.6, DECK + 1.2, 5.6),  // ambar kapakları (en kıçtaki)
  bridge: new THREE.Vector3(0, DECK + 6.6, 13), // köprüüstü (telsiz)
  galley: new THREE.Vector3(-1.6, DECK, 11.4),  // kuzine kapısı
  bow: new THREE.Vector3(0, DECK + 1, -17)
};
const IDLE = {
  riza: new THREE.Vector3(2.5, DECK, 9.4), hamdi: new THREE.Vector3(0.2, DECK, 10.6),
  yasar: new THREE.Vector3(-1.3, DECK, 11.2), levan: new THREE.Vector3(-2.6, DECK, 9.3),
  deniz: new THREE.Vector3(1.2, DECK, 9.1)
};
const WORK = {
  engine: new THREE.Vector3(1.6, DECK, 11.5), stern: new THREE.Vector3(-2.65, DECK, 5.6),
  hatch: new THREE.Vector3(2.65, DECK, 5.6)
};

function hullGeometry() {
  // Üstten bakış hattı (x, z): kıç düz, pruva sivri
  const sh = new THREE.Shape();
  sh.moveTo(-3.1, 20); sh.lineTo(3.1, 20); sh.lineTo(3.1, -12);
  sh.bezierCurveTo(3.1, -17, 1.6, -20, 0, -21.5);
  sh.bezierCurveTo(-1.6, -20, -3.1, -17, -3.1, -12); sh.lineTo(-3.1, 20);
  return sh;
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 600);
  const target = new THREE.Vector3(0.2, 3.0, 8.0);
  let camDist = 30, camYaw = Math.PI + 0.55, camPitch = 0.66;

  // Gökyüzü: dikey renk geçişli büyük küre
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(0x5b8db8) }, bot: { value: new THREE.Color(0xd9e4ea) } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying float h; void main(){ gl_FragColor = vec4(mix(bot, top, clamp(h*2.2,0.0,1.0)),1.0); }'
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), skyMat);
  scene.add(sky);
  scene.fog = new THREE.Fog(0xd9e4ea, 90, 330);

  const hemi = new THREE.HemisphereLight(0xdfefff, 0x2a3a48, 1.1);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
  sun.position.set(-40, 60, 30);
  scene.add(hemi, sun);

  // ---------- Deniz ----------
  const SEG = 72, SIZE = 520;
  const seaGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshStandardMaterial({ color: 0x1f4a63, roughness: 0.35, metalness: 0.1, flatShading: true });
  const sea = new THREE.Mesh(seaGeo, seaMat); scene.add(sea);
  const seaBase = seaGeo.attributes.position.array.slice();

  // ---------- Uzaktaki liman: Port Azaleasan ----------
  const port = new THREE.Group();
  const bMat = [0xbfc7cc, 0xa7b0b6, 0xd6d0c4, 0x8e9aa3].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
  for (let i = 0; i < 46; i++) {
    const w = 4 + Math.random() * 8, h = 3 + Math.random() * 14;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), bMat[i % 4]);
    b.position.set(-150 + i * 7 + Math.random() * 3, h / 2, -230 - Math.random() * 20); port.add(b);
  }
  for (let i = 0; i < 4; i++) {   // liman vinçleri
    const c = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xc8643b });
    const leg = new THREE.Mesh(new THREE.BoxGeometry(1, 22, 1), m); leg.position.y = 11; c.add(leg);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 24), m); arm.position.set(0, 22, 6); c.add(arm);
    c.position.set(-60 + i * 22, 0, -212); port.add(c);
  }
  const land = new THREE.Mesh(new THREE.BoxGeometry(520, 3, 60), new THREE.MeshStandardMaterial({ color: 0x6f7a62, roughness: 1 }));
  land.position.set(0, 0.5, -240); port.add(land);
  const portLights = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(
      Array.from({ length: 150 }, (_, i) => [-160 + Math.random() * 330, 2 + Math.random() * 14, -225 - Math.random() * 10]).flat(), 3)),
    new THREE.PointsMaterial({ color: 0xffd27a, size: 1.4, sizeAttenuation: true, transparent: true, opacity: 0 }));
  port.add(portLights);
  scene.add(port);

  // ---------- Gemi ----------
  const navLights = [];
  const ship = new THREE.Group(); scene.add(ship);
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0.15 });
  // Pas: nesne uzayında dikey akıntılar (bordada) ve lekeler (güvertede). Doku dosyası gerektirmez.
  function rusty(hex, amount, patches = false) {
    const m = mat(hex);
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vL;
        float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec3 rust = vec3(0.42,0.21,0.10);
          float r = 0.0;
          ${patches ? `
          float n = vn(vL.xz*0.9) * 0.6 + vn(vL.xz*3.1) * 0.4;
          r = smoothstep(0.62, 0.82, n) * ${amount.toFixed(2)};` : `
          float along = vL.z * 1.6 + vL.x * 0.4;
          float col = floor(along);
          float pick = step(0.72, h1(col));
          float w = 1.0 - abs(fract(along) - 0.5) * 2.0;
          float len = 0.6 + h1(col + 7.0) * 1.6;
          float fromTop = clamp(-vL.y / len, 0.0, 1.0);
          float drip = pick * smoothstep(0.55, 0.95, w) * (1.0 - fromTop);
          float stain = smoothstep(0.7, 0.9, vn(vL.zy*vec2(0.8,2.0))) * 0.5;
          r = clamp(drip + stain, 0.0, 1.0) * ${amount.toFixed(2)};`}
          diffuseColor.rgb = mix(diffuseColor.rgb, rust * (0.7 + 0.6 * vn(vL.xz*7.0)), r);
        }`);
    };
    m.customProgramCacheKey = () => 'rust' + hex + amount + patches;
    return m;
  }
  const outline = hullGeometry();
  const ext = (depth, m, y) => {
    const g = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: 16 });
    g.rotateX(Math.PI / 2); // şekil x/z düzlemine yatar, aşağı doğru uzanır
    const me = new THREE.Mesh(g, m); me.position.y = y; return me;
  };
  ship.add(ext(1.6, mat(0x7c2a20), 0.1));            // su altı: kırmızı boya
  ship.add(ext(2.5, rusty(0x1d2b3a, 0.5), DECK));      // borda: koyu lacivert, pas akıntılı
  const deckMat = rusty(0x34433a, 0.4, true); deckMat.side = THREE.DoubleSide;
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(outline), deckMat);
  deck.geometry.rotateX(Math.PI / 2); deck.position.y = DECK + 0.02; ship.add(deck);
  // Küpeşte duvarı (bordanın devamı) + üst trabzan
  const ring = outline.getPoints(60);
  {
    const pos = [], idx = [];
    ring.forEach((p, i) => { pos.push(p.x, DECK, p.y, p.x, DECK + 0.75, p.y); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const bw = mat(0x1d2b3a); bw.side = THREE.DoubleSide; ship.add(new THREE.Mesh(g, bw));
    const top = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ring.map(p => new THREE.Vector3(p.x, DECK + 0.77, p.y))), new THREE.LineBasicMaterial({ color: 0xc9d2d8 }));
    ship.add(top);
  }
  // Ambar kapakları
  const hatchMat = mat(0x3c5a48);
  for (let i = 0; i < 4; i++) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.8, 5.2), hatchMat);
    h.position.set(0, DECK + 0.4, -10.6 + i * 5.5); ship.add(h);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.1, 0.15), mat(0x2b3f33));
    rib.position.set(0, DECK + 0.82, -8 + i * 5.5); ship.add(rib);
  }
  // Baş kasara ve direk
  {
    const fs = new THREE.Shape();
    fs.moveTo(-3.1, -13.2); fs.lineTo(3.1, -13.2);
    fs.bezierCurveTo(3.1, -17, 1.6, -20, 0, -21.5); fs.bezierCurveTo(-1.6, -20, -3.1, -17, -3.1, -13.2);
    const g = new THREE.ExtrudeGeometry(fs, { depth: 1.2, bevelEnabled: false, curveSegments: 14 }); g.rotateX(Math.PI / 2);
    const fc = new THREE.Mesh(g, rusty(0x1d2b3a, 0.8)); fc.position.y = DECK + 1.2; ship.add(fc);
    const fcd = new THREE.Mesh(new THREE.ShapeGeometry(fs), deckMat); fcd.geometry.rotateX(Math.PI / 2); fcd.position.y = DECK + 1.22; ship.add(fcd);
    // Irgat (demir zinciri makarası) ve çapalar
    const dark = mat(0x2b3138), red = mat(0x7c2a20);
    for (const x of [-0.9, 0.9]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 14), red); drum.rotation.z = Math.PI / 2; drum.position.set(x, DECK + 1.6, -16); ship.add(drum);
      const anchor = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 0.7), dark); anchor.position.set(Math.sign(x) * 2.25, DECK - 0.6, -17.6); anchor.rotation.y = Math.sign(x) * 0.5; ship.add(anchor);
    }
    const winch = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.6), mat(0x3c5a48)); winch.position.set(0, DECK + 1.5, -16); ship.add(winch);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7), mat(0xe9eef3)); mast.position.set(0, DECK + 4, -14.5); ship.add(mast);
  // Kıç köşk (yaşam mahalli + köprüüstü)
  const white = mat(0xeef1f3);
  const lv1 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.1, 7.2), white); lv1.position.set(0, DECK + 1.05, 15.6); ship.add(lv1);
  const lv2 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.0, 5.6), white); lv2.position.set(0, DECK + 3.1, 15.8); ship.add(lv2);
  const br = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.8, 3.4), white); br.position.set(0, DECK + 5.0, 14.6); ship.add(br);
  const brRoof = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.15, 3.8), mat(0x8e9aa3)); brRoof.position.set(0, DECK + 5.95, 14.6); ship.add(brRoof);
  const funnel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 1.8), mat(0x1d2b3a)); funnel.position.set(0, DECK + 5.4, 17.4); ship.add(funnel);
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.5, 1.82), mat(0xe0a943)); band.position.set(0, DECK + 5.9, 17.4); ship.add(band);
  const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2), white); radarMast.position.set(0, DECK + 7.0, 14.6); ship.add(radarMast);
  const radar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.2), mat(0x333a40)); radar.position.set(0, DECK + 8.1, 14.6); ship.add(radar);
  // Kapılar (makine dairesi / kuzine)
  for (const x of [-1.6, 1.6]) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.6), mat(0x55626c)); d.position.set(x, DECK + 0.8, 11.99); ship.add(d);
  }
  // Pencereler: jeneratör açıkken yanar
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1c2833, emissive: 0xffc861, emissiveIntensity: 0, roughness: 0.3 });
  const addWin = (x, y, z, ry = 0) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45), winMat); w.position.set(x, y, z); w.rotation.y = ry; ship.add(w); };
  for (const x of [-2.4, -0.8, 0.8, 2.4]) { addWin(x, DECK + 3.3, 12.99); }
  for (const x of [-3, -1.8, -0.6, 0.6, 1.8, 3]) { addWin(x, DECK + 5.1, 12.89); }
  for (const z of [13.5, 15.3, 17.1]) { addWin(2.91, DECK + 1.3, z, Math.PI / 2); addWin(2.71, DECK + 3.3, z, Math.PI / 2); }
  const deckLamp = new THREE.PointLight(0xffc861, 0, 18, 1.6); deckLamp.position.set(0, DECK + 2.6, 11); ship.add(deckLamp);
  const mastLight = new THREE.Mesh(new THREE.SphereGeometry(0.18), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  mastLight.position.set(0, DECK + 7.6, -14.5); ship.add(mastLight);
  // Demir zinciri
  const chain = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(1.2, DECK + 0.6, -18.5), new THREE.Vector3(2.6, -0.2, -26)]),
    new THREE.LineBasicMaterial({ color: 0x55606a }));
  ship.add(chain);
  // Babalar (palamar bağlama) ve palamar halkaları
  {
    const bm = mat(0x22282e), rope = new THREE.MeshStandardMaterial({ color: 0xb79a6a, roughness: 1 });
    for (const z of [-11.5, -1, 9.2]) for (const x of [-2.6, 2.6]) {
      for (const dz of [-0.22, 0.22]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.38, 10), bm); b.position.set(x, DECK + 0.19, z + dz); ship.add(b); }
    }
    for (const [x, z] of [[-2.3, 10.2], [2.4, -12.3]]) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 6, 16), rope); c.rotation.x = Math.PI / 2; c.position.set(x, DECK + 0.1, z); ship.add(c); }
  }
  // Köprüüstü kanatları, ön camlar, seyir fenerleri (iskele kırmızı, sancak yeşil)
  {
    const glass = new THREE.MeshStandardMaterial({ color: 0x0d1620, roughness: 0.15, metalness: 0.6 });
    const front = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.55, 0.05), glass); front.position.set(0, DECK + 5.25, 12.88); front.rotation.x = -0.12; ship.add(front);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.12, 1.6), white); wing.position.set(0, DECK + 4.15, 13.6); ship.add(wing);
    const lamp = (x, c) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: c })); l.position.set(x, DECK + 4.4, 13.3); ship.add(l); return l; };
    navLights.push(lamp(-4.55, 0xff3b30), lamp(4.55, 0x34c759));
    // Trabzanlar: köprü kanadı ve üst güverte kenarı
    const railM = new THREE.LineBasicMaterial({ color: 0xdfe6ea });
    const railBox = (w, d, y, z) => {
      const pts = [[-w, -d], [w, -d], [w, d], [-w, d], [-w, -d]].map(([x, zz]) => new THREE.Vector3(x, y, z + zz));
      ship.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), railM));
      const pts2 = pts.map(v => v.clone().setY(y - 0.3)); ship.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts2), railM));
    };
    railBox(4.7, 0.8, DECK + 4.85, 13.6); railBox(2.75, 2.85, DECK + 2.75, 15.8);
    // Dış merdiven (iskele tarafı)
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 2.6), mat(0x8e9aa3)); ladder.position.set(-3.2, DECK + 1.1, 12.2); ladder.rotation.x = 0.75; ship.add(ladder);
    // Filika (kapalı, turuncu) ve mataforalar — sancak tarafı
    const boat = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 2.4, 4, 12), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6 }));
    boat.rotation.x = Math.PI / 2; boat.scale.set(1, 1, 0.75); boat.position.set(3.6, DECK + 2.9, 16.2); ship.add(boat);
    for (const z of [15.0, 17.4]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.12), mat(0x8e9aa3)); d.position.set(3.2, DECK + 3.3, z); ship.add(d); }
    // Can salları (beyaz kapsüller)
    for (const z of [13.8, 14.6]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 12), white); r.rotation.z = Math.PI / 2; r.position.set(-3.05, DECK + 2.3, z); ship.add(r); }
    // Pruva direğinde çapraz seren ve fener
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4), white); yard.rotation.z = Math.PI / 2; yard.position.set(0, DECK + 6.4, -14.5); ship.add(yard);
  }
  // Pruvada gemi adı (oyuncunun verdiği ad)
  const nameMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  {
    for (const sx of [-1, 1]) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.55), nameMat);
      pl.position.set(sx * 2.68, DECK + 0.62, -16.4); pl.rotation.y = sx * (Math.PI / 2 - 0.42); ship.add(pl);
    }
  }
  let nameShown = '';
  function setName(name) {
    if (name === nameShown) return; nameShown = name;
    const c = document.createElement('canvas'); c.width = 512; c.height = 88;
    const x = c.getContext('2d'); x.fillStyle = '#e9eef3'; x.font = '700 58px -apple-system, Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(String(name).toLocaleUpperCase('tr-TR'), 256, 46);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (nameMat.map) nameMat.map.dispose(); nameMat.map = t; nameMat.needsUpdate = true;
  }

  // Baca dumanı (jeneratör)
  const smoke = [];
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0x9aa3a9, transparent: true, opacity: 0.0, roughness: 1, depthWrite: false });
  for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), smokeMat.clone()); p.userData.t = i / 8; ship.add(p); smoke.push(p); }

  // ---------- İş görselleri ----------
  const props = {};
  // Yağmur brandası + variller
  props.rain = new THREE.Group();
  const tarp = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.4, 6, 6), new THREE.MeshStandardMaterial({ color: 0x2f6fb3, side: THREE.DoubleSide, roughness: 0.6 }));
  tarp.rotation.x = -Math.PI / 2; tarp.position.set(0, DECK + 1.75, 5.6);
  const tp = tarp.geometry.attributes.position; for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i); tp.setZ(i, -0.3 * (1 - (x * x) / 1.96 - (y * y) / 1.44)); }
  tarp.geometry.computeVertexNormals();
  props.rain.add(tarp);
  for (const x of [-1.05, 1.05]) for (const z of [4.6, 6.6]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3), mat(0xdddddd)); pole.position.set(x, DECK + 1.45, z); props.rain.add(pole);
  }
  const barrelMat = mat(0x2f6fb3);
  props.barrels = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.62, 14), barrelMat); b.position.set(-0.7 + i * 0.7, DECK + 1.11, 5.6); props.rain.add(b); props.barrels.push(b);
  }
  props.rain.visible = false; ship.add(props.rain);
  // Olta + kova
  props.fish = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 3.2), mat(0x4a3420));
  rod.position.set(-3.4, DECK + 1.9, 5.6); rod.rotation.z = 0.9; props.fish.add(rod);
  props.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-4.7, DECK + 2.9, 5.6), new THREE.Vector3(-6.2, 0, 5.6)]), new THREE.LineBasicMaterial({ color: 0xeeeeee }));
  props.fish.add(props.line);
  props.fish.visible = false; ship.add(props.fish);
  props.bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.3, 12), mat(0xc0c6ca));
  props.bucket.position.set(-2.2, DECK + 0.15, 6.4); props.bucket.visible = false; ship.add(props.bucket);
  // Makine dairesinde iş: kapı önünde alet çantası + kıvılcım ışığı
  props.gen = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.4), mat(0xc8643b)); box.position.set(2.4, DECK + 0.18, 11.2); props.gen.add(box);
  props.spark = new THREE.PointLight(0x9fd0ff, 0, 6, 2); props.spark.position.set(1.6, DECK + 1.2, 12.3); props.gen.add(props.spark);
  props.gen.visible = false; ship.add(props.gen);

  // ---------- Mürettebat ----------
  const crew = {};
  for (const [id, col] of Object.entries(CREW_COLORS)) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.75, 4, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }));
    body.position.y = 0.72; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), new THREE.MeshStandardMaterial({ color: 0xe2b48c, roughness: 0.9 }));
    head.position.y = 1.5; g.add(head);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 12), new THREE.MeshStandardMaterial({ color: id === 'riza' ? 0x223344 : 0x1d2b3a }));
    cap.position.y = 1.68; g.add(cap);
    g.position.copy(IDLE[id]); g.rotation.y = FACE_CAM;
    g.userData = { target: IDLE[id].clone(), walking: false, phase: Math.random() * 6, face: FACE_CAM, job: null, wave: false, person: null };
    ship.add(g); crew[id] = g;
  }
  // MakeHuman karakterleri yüklenince kapsüllerin yerini alır
  createCrew(Object.keys(CREW_COLORS)).then(people => {
    for (const [id, person] of Object.entries(people)) {
      const g = crew[id]; if (!g) continue;
      g.children.forEach(c => { c.visible = false; });
      g.add(person.root); g.userData.person = person;
    }
  }).catch(e => console.warn('mürettebat modelleri yüklenemedi', e));

  // ---------- Durum ----------
  let mood = 'day', lightsOn = false, lightK = 0, moodK = 0;
  const DAY = { top: new THREE.Color(0x5b8db8), bot: new THREE.Color(0xd9e4ea), sea: new THREE.Color(0x1f4a63), hemi: 1.1, sun: 2.2 };
  const DUSK = { top: new THREE.Color(0x1d2540), bot: new THREE.Color(0xd98b5f), sea: new THREE.Color(0x1a2d40), hemi: 0.55, sun: 0.9 };
  const NIGHT = { top: new THREE.Color(0x050b16), bot: new THREE.Color(0x1a2a3d), sea: new THREE.Color(0x0b1824), hemi: 0.22, sun: 0.12 };
  const tmp = { top: new THREE.Color(), bot: new THREE.Color(), sea: new THREE.Color() };

  function setState(s, opts = {}) {
    setName(s.ship || '');
    lightsOn = s.gen === 'on';
    mood = s.phase === 'night' ? 'night' : s.phase === 'evening' ? 'dusk' : 'day';
    const running = new Set(s.jobs.map(j => j.id));
    props.gen.visible = running.has('gen');
    props.fish.visible = running.has('fish');
    props.rain.visible = running.has('rain') || s.jobsToday.includes('rain');
    props.bucket.visible = s.jobsToday.includes('fish');
    const jobOf = { gen: ['riza', 'engine'], fish: ['levan', 'stern'], rain: ['deniz', 'hatch'] };
    const busyWho = {};
    for (const id of running) busyWho[jobOf[id][0]] = id;
    const waving = new Set(opts.wave || []);
    for (const [id, g] of Object.entries(crew)) {
      const p = s.crew[id];
      g.visible = !!p?.onboard;
      const job = busyWho[id] || null;
      g.userData.job = job;
      g.userData.wave = !job && waving.has(id) && s.phase === 'day';
      const dest = job ? WORK[jobOf[job][1]] : IDLE[id];
      if (!g.userData.dest || !g.userData.dest.equals(dest)) {
        g.userData.dest = dest.clone();
        const path = [];
        const onSide = p => Math.abs(p.x) > 2.3 && p.z < 8.7;
        if (onSide(dest) || onSide(g.position)) {
          const side = onSide(dest) ? Math.sign(dest.x) : Math.sign(g.position.x);
          if (onSide(g.position)) path.push(new THREE.Vector3(side * 2.65, DECK, 9.0));
          if (onSide(dest)) { if (!onSide(g.position)) path.push(new THREE.Vector3(side * 2.65, DECK, 9.0)); }
        }
        path.push(dest.clone());
        g.userData.path = path;
        g.userData.target.copy(path.shift());
      }
      g.userData.face = job ? JOB_FACE[job] : FACE_CAM;
    }
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Dikey ekranda gemi sığsın diye uzaklığı en-boy oranına göre ayarla
    camDist = 16 / Math.min(1, Math.max(0.42, camera.aspect * 1.15));
    camera.updateProjectionMatrix();
  }

  const clock = { last: performance.now() / 1000, elapsedTime: 0, getDelta() { const n = performance.now() / 1000, d = n - this.last; this.last = n; this.elapsedTime += d; return d; } };
  let running = true, raf = 0, last = 0;
  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta()); const t = clock.elapsedTime;
    // Kamera
    const cx = Math.sin(camYaw) * Math.cos(camPitch), cy = Math.sin(camPitch), cz = Math.cos(camYaw) * Math.cos(camPitch);
    camera.position.set(target.x + cx * camDist, target.y + cy * camDist, target.z + cz * camDist);
    camera.lookAt(target);
    // Dalgalar
    const pa = seaGeo.attributes.position.array;
    for (let i = 0; i < pa.length; i += 3) {
      const x = seaBase[i], z = seaBase[i + 2];
      pa[i + 1] = Math.sin(x * 0.07 + t * 0.9) * 0.35 + Math.cos(z * 0.09 + t * 0.7) * 0.3 + Math.sin((x + z) * 0.15 + t * 1.6) * 0.12;
    }
    seaGeo.attributes.position.needsUpdate = true;
    seaGeo.computeVertexNormals();
    // Gemi hafif yalpa
    ship.rotation.z = Math.sin(t * 0.5) * 0.012; ship.rotation.x = Math.sin(t * 0.37) * 0.006; ship.position.y = Math.sin(t * 0.6) * 0.08;
    // Işık ve gün saati geçişleri
    lightK += ((lightsOn ? 1 : 0) - lightK) * Math.min(1, dt * 2.5);
    const m = mood === 'night' ? NIGHT : mood === 'dusk' ? DUSK : DAY;
    moodK = Math.min(1, moodK + dt * 1.5);
    tmp.top.copy(skyMat.uniforms.top.value).lerp(m.top, dt * 2); skyMat.uniforms.top.value.copy(tmp.top);
    tmp.bot.copy(skyMat.uniforms.bot.value).lerp(m.bot, dt * 2); skyMat.uniforms.bot.value.copy(tmp.bot);
    scene.fog.color.copy(tmp.bot);
    seaMat.color.lerp(m.sea, dt * 2);
    hemi.intensity += (m.hemi - hemi.intensity) * dt * 2; sun.intensity += (m.sun - sun.intensity) * dt * 2;
    const dark = 1 - Math.min(1, hemi.intensity / 1.1);
    winMat.emissiveIntensity = lightK * (0.8 + dark * 2.2);
    deckLamp.intensity = lightK * (2 + dark * 30);
    mastLight.material.color.setScalar(0.4 + lightK * 0.6);
    portLights.material.opacity = Math.min(1, dark * 1.4);
    // Duman
    for (const p of smoke) {
      p.userData.t = (p.userData.t + dt * 0.25) % 1; const k = p.userData.t;
      p.position.set(Math.sin(k * 5 + t) * 0.3 + k * 1.5, DECK + 6.8 + k * 5, 17.4 + k * 2);
      p.scale.setScalar(0.5 + k * 1.6); p.material.opacity = lightK * 0.35 * (1 - k);
    }
    props.spark.intensity = props.gen.visible ? (Math.random() < 0.3 ? 6 : 0) : 0;
    if (props.fish.visible) props.line.rotation.z = Math.sin(t * 1.3) * 0.02;
    // Mürettebat: yürüyüş, yön ve hareket kaydı
    for (const [id, g] of Object.entries(crew)) {
      const u = g.userData;
      if (u.path && u.path.length && g.position.distanceTo(u.target) < 0.06) u.target.copy(u.path.shift());
      const d = u.target.clone().sub(g.position); d.y = 0;
      const dist = d.length();
      let clip;
      if (dist > 0.05) {
        const step = Math.min(dist, dt * 1.5);
        g.position.addScaledVector(d.normalize(), step);
        turnTo(g, Math.atan2(d.x, d.z), dt * 8);
        clip = 'walk';
        g.children[0].position.y = 0.72 + Math.abs(Math.sin(t * 9)) * 0.06;
      } else {
        turnTo(g, u.face, dt * 4);
        clip = u.job ? JOB_CLIP[u.job] : u.wave ? 'wave' : IDLE_CLIP[id];
        g.children[0].position.y = 0.72 + Math.sin(t * 1.5 + u.phase) * 0.015;
      }
      if (u.person && g.visible) { u.person.setClip(clip, clip === 'walk' ? 1.25 : 1); u.person.update(t); }
    }
    for (const l of navLights) l.visible = mood !== 'day' || lightK > 0.5;
    renderer.render(scene, camera);
  }

  function turnTo(g, a, k) {
    let d = a - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    g.rotation.y += d * Math.min(1, k);
  }

  // Ekran koordinatı (işaretler için)
  const v = new THREE.Vector3();
  function project(worldPos) {
    v.copy(worldPos).applyMatrix4(ship.matrixWorld).project(camera);
    return { x: (v.x * 0.5 + 0.5) * canvas.clientWidth, y: (-v.y * 0.5 + 0.5) * canvas.clientHeight, behind: v.z > 1 };
  }
  function anchorOf(key) {
    if (crew[key]) return crew[key].position.clone().add(new THREE.Vector3(0, 1.75, 0));
    return SPOTS[key] ? SPOTS[key].clone().add(new THREE.Vector3(0, 0.5, 0)) : SPOTS.bridge.clone();
  }

  // Tek parmakla hafif döndürme (sınırlı)
  let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: camYaw, pitch: camPitch }; });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    camYaw = Math.max(Math.PI - 0.3, Math.min(Math.PI + 1.2, drag.yaw - (e.clientX - drag.x) * 0.006));
    camPitch = Math.max(0.32, Math.min(0.95, drag.pitch + (e.clientY - drag.y) * 0.004));
  });
  window.addEventListener('pointerup', () => { drag = null; });

  resize(); window.addEventListener('resize', resize);
  frame();

  return {
    setState, resize, project, anchorOf,
    pause() { running = false; cancelAnimationFrame(raf); },
    resume() { if (!running) { running = true; clock.getDelta(); frame(); } },
    dispose() { running = false; cancelAnimationFrame(raf); renderer.dispose(); }
  };
}
