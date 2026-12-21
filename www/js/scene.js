// 120 Days at Anchor — 3D sahne (Three.js). Demir yerinde ~88 m kuru yük koster gemisi.
// Gemi z ekseni boyunca uzanır: pruva -z (ekranın üstü), kıç +z (kameraya yakın).
import * as THREE from 'three';
import { createCrew } from './crew3d.js';
import { buildInteriors, initRoomEnv } from './interiors.js';
import { RoomEnvironment } from '../vendor/addons/RoomEnvironment.js';
import { texMat, enableShadows } from './tex.js';
import { Sky } from '../vendor/addons/Sky.js';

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
  renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 5000);
  const target = new THREE.Vector3(0.2, 3.6, 8.0);
  let camDist = 30, camYaw = Math.PI + 0.55, camPitch = 0.34;

  // Fiziksel gökyüzü (Preetham) + ondan üretilen yansıma ortamı; gece yıldızlar
  const sky = new Sky(); sky.scale.setScalar(4500); scene.add(sky);
  const SU = sky.material.uniforms;
  SU.rayleigh.value = 1.8; SU.mieCoefficient.value = 0.008; SU.mieDirectionalG.value = 0.86;
  scene.fog = new THREE.Fog(0xb9cbd8, 300, 2600);
  const hemi = new THREE.HemisphereLight(0xdfefff, 0x2a3a48, 0.55);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 220 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  sun.target.position.set(0, 0, 4);
  scene.add(hemi, sun, sun.target);
  const SKY = {
    day: { dir: new THREE.Vector3(-0.5, 0.62, 0.42), fog: 0x9fb6c6, sun: 3.0, hemi: 0.45, sunCol: 0xfff1dc, exp: 0.42, env: 0.45 },
    dusk: { dir: new THREE.Vector3(-0.92, 0.07, 0.38), fog: 0xa86e52, sun: 1.6, hemi: 0.3, sunCol: 0xffb27a, exp: 0.5, env: 0.5 },
    night: { dir: new THREE.Vector3(-0.85, -0.1, 0.5), fog: 0x0a1420, sun: 0.0, hemi: 0.14, sunCol: 0x9fb8ff, exp: 0.85, env: 0.3 }
  };
  const moon = new THREE.DirectionalLight(0x9fb8ff, 0); moon.position.set(30, 60, -40); scene.add(moon);
  const pmrem = new THREE.PMREMGenerator(renderer), envCache = {};
  function envFor(m) {
    if (envCache[m]) return envCache[m];
    const sc = new THREE.Scene(), s2 = new Sky(); s2.scale.setScalar(1000);
    for (const k of ['rayleigh', 'mieCoefficient', 'mieDirectionalG']) s2.material.uniforms[k].value = SU[k].value;
    s2.material.uniforms.sunPosition.value.copy(SKY[m].dir).normalize();
    sc.add(s2);
    if (m === 'night') sc.background = new THREE.Color(0x05080d);
    return (envCache[m] = pmrem.fromScene(sc, 0.04).texture);
  }
  // Yıldızlar
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(
    Array.from({ length: 900 }, () => { const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y) * 0.9 + 0.05; return v.normalize().multiplyScalar(3800).toArray(); }).flat(), 3)),
    new THREE.PointsMaterial({ color: 0xffffff, size: 6, sizeAttenuation: true, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  scene.add(stars);
  let skyMood = null;
  function applySky(m) {
    if (skyMood === m) return; skyMood = m;
    const k = SKY[m];
    SU.sunPosition.value.copy(k.dir).normalize();
    sun.position.copy(k.dir).normalize().multiplyScalar(90).add(sun.target.position);
    sun.color.setHex(k.sunCol);
    scene.environment = envFor(m); scene.environmentIntensity = k.env;
    sky.visible = m !== 'night';
    scene.background = m === 'night' ? new THREE.Color(0x05080d) : null;
  }

  // ---------- Deniz ----------
  const SEG = 72, SIZE = 520;
  const seaGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshStandardMaterial({ color: 0x0b2a3c, roughness: 0.22, metalness: 0.0, envMapIntensity: 0.8 });
  const farSeaMat = new THREE.MeshStandardMaterial({ color: 0x0b2a3c, roughness: 0.28, metalness: 0.0, envMapIntensity: 0.7 });
  const seaNormals = [];
  new THREE.TextureLoader().loadAsync('tex/water_n.jpg').then(t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const a = t.clone(); a.repeat.set(48, 48); a.needsUpdate = true; seaMat.normalMap = a; seaMat.normalScale.set(0.55, 0.55); seaMat.needsUpdate = true;
    const b = t.clone(); b.repeat.set(500, 500); b.needsUpdate = true; farSeaMat.normalMap = b; farSeaMat.normalScale.set(0.4, 0.4); farSeaMat.needsUpdate = true;
    seaNormals.push(a, b);
  }).catch(() => {});
  const sea = new THREE.Mesh(seaGeo, seaMat); scene.add(sea);
  const seaBase = seaGeo.attributes.position.array.slice();

  // ---------- Uzaktaki liman: Port Azaleasan (ufukta, ~2 km) ----------
  // Varsayılan kamera bakış yönünde (kıç-sancak omzu) uzakta durur.
  const PORT_DIR = new THREE.Vector3(0.52, 0, 0.85).normalize(), PORT_DIST = 1500;
  const port = new THREE.Group();
  port.position.copy(PORT_DIR).multiplyScalar(PORT_DIST);
  port.rotation.y = Math.atan2(PORT_DIR.x, PORT_DIR.z);       // limanın cephesi gemiye dönük
  const bMat = [0xaab4ba, 0x96a1a8, 0xc4beb2, 0x7d8a93].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 1, fog: true }));
  const landM = new THREE.MeshStandardMaterial({ color: 0x5f6a56, roughness: 1 });
  const land = new THREE.Mesh(new THREE.BoxGeometry(1400, 8, 160), landM); land.position.set(0, 2, 80); port.add(land);
  const hill = new THREE.Mesh(new THREE.ConeGeometry(260, 90, 6), landM); hill.position.set(-320, 40, 220); hill.scale.z = 0.4; port.add(hill);
  const hill2 = hill.clone(); hill2.position.set(260, 30, 240); hill2.scale.set(0.8, 0.7, 0.4); port.add(hill2);
  for (let i = 0; i < 70; i++) {
    const w = 10 + Math.random() * 22, h = 8 + Math.random() * (i % 9 === 0 ? 60 : 28);
    const bld = new THREE.Mesh(new THREE.BoxGeometry(w, h, 14), bMat[i % 4]);
    bld.position.set(-420 + i * 12 + Math.random() * 6, h / 2 + 4, 30 + Math.random() * 60); port.add(bld);
  }
  const craneM = new THREE.MeshStandardMaterial({ color: 0xc8643b, roughness: 0.9 });
  for (let i = 0; i < 6; i++) {   // konteyner vinçleri
    const c = new THREE.Group();
    const leg = new THREE.Mesh(new THREE.BoxGeometry(3, 55, 3), craneM); leg.position.set(0, 27, 0); c.add(leg);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 70), craneM); arm.position.set(0, 55, -18); c.add(arm);
    c.position.set(-60 + i * 36, 4, 10); port.add(c);
  }
  // Mendirek ve deniz feneri
  const mole = new THREE.Mesh(new THREE.BoxGeometry(260, 5, 10), landM); mole.position.set(240, 2, -30); mole.rotation.y = 0.25; port.add(mole);
  const lh = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 5, 40, 12), new THREE.MeshStandardMaterial({ color: 0xe9eef3, roughness: 0.8 })); lh.position.set(360, 22, -62); port.add(lh);
  const lhTop = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 6, 12), new THREE.MeshStandardMaterial({ color: 0xc0392b })); lhTop.position.set(360, 45, -62); port.add(lhTop);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0 })); beacon.position.set(360, 50, -62); port.add(beacon);
  const portLights = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(
      Array.from({ length: 420 }, () => [-450 + Math.random() * 900, 6 + Math.random() * 40, 20 + Math.random() * 80]).flat(), 3)),
    new THREE.PointsMaterial({ color: 0xffd27a, size: 3.2, sizeAttenuation: true, transparent: true, opacity: 0, fog: false }));
  port.add(portLights);
  scene.add(port);
  // Uzak deniz (dalgasız büyük düzlem; yakın dalgalı düzlemin altında)
  const farSea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), farSeaMat); farSea.rotation.x = -Math.PI / 2; farSea.position.y = -0.4; scene.add(farSea);

  // ---------- Gemi ----------
  const navLights = [];
  const ship = new THREE.Group(); scene.add(ship);
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0.15 });
  // Pas: nesne uzayında dikey akıntılar (bordada) ve lekeler (güvertede). Doku dosyası gerektirmez.
  function rusty(hex, amount, patches = false, tex = null, rx = 1, ry = 1) {
    const m = tex ? texMat(tex, hex, rx, ry, { metalness: 0.15, envMapIntensity: 0.6 }) : mat(hex);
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
          vec3 rust = vec3(0.30,0.15,0.07);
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
  const redPaint = texMat('paint', 0x9a2a22, 0.3, 0.3, { metalness: 0.25 });
  ship.add(ext(1.6, redPaint, 0.1));                                                 // su altı: kırmızı boya
  ship.add(ext(0.55, redPaint, 0.5));                                               // su hattı şeridi (kırmızı)
  ship.add(ext(2.0, rusty(0x2c5b45, 0.28, false, 'paint', 0.28, 0.28), DECK));     // borda: yeşil, pas akıntılı
  const deckMat = rusty(0x8a2c24, 0.35, true, 'metal', 0.7, 0.7); deckMat.side = THREE.DoubleSide;
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(outline), deckMat);
  deck.geometry.rotateX(Math.PI / 2); deck.position.y = DECK + 0.02; ship.add(deck);
  // Küpeşte duvarı (bordanın devamı) + üst trabzan
  const ring = outline.getPoints(60);
  {
    const pos = [], idx = [];
    ring.forEach((p, i) => { pos.push(p.x, DECK, p.y, p.x, DECK + 0.75, p.y); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const bw = texMat('paint', 0x2c5b45, 6, 1, { metalness: 0.2 }); bw.side = THREE.DoubleSide; ship.add(new THREE.Mesh(g, bw));
    const top = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ring.map(p => new THREE.Vector3(p.x, DECK + 0.77, p.y))), new THREE.LineBasicMaterial({ color: 0xc9d2d8 }));
    ship.add(top);
  }
  // Ambar kapakları
  const hatchMat = texMat('shutter', 0x2f6048, 1, 3, { metalness: 0.35 });
  for (let i = 0; i < 4; i++) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.8, 5.2), hatchMat);
    h.position.set(0, DECK + 0.4, -10.6 + i * 5.5); ship.add(h);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.1, 0.15), mat(0x8a2c24));
    rib.position.set(0, DECK + 0.82, -8 + i * 5.5); ship.add(rib);
  }
  // Baş kasara ve direk
  {
    const fs = new THREE.Shape();
    fs.moveTo(-3.1, -13.2); fs.lineTo(3.1, -13.2);
    fs.bezierCurveTo(3.1, -17, 1.6, -20, 0, -21.5); fs.bezierCurveTo(-1.6, -20, -3.1, -17, -3.1, -13.2);
    const g = new THREE.ExtrudeGeometry(fs, { depth: 1.2, bevelEnabled: false, curveSegments: 14 }); g.rotateX(Math.PI / 2);
    const fc = new THREE.Mesh(g, rusty(0x2c5b45, 0.7, false, 'paint', 0.28, 0.28)); fc.position.y = DECK + 1.2; ship.add(fc);
    const fcd = new THREE.Mesh(new THREE.ShapeGeometry(fs), deckMat); fcd.geometry.rotateX(Math.PI / 2); fcd.position.y = DECK + 1.22; ship.add(fcd);
    // Irgat (demir zinciri makarası) ve çapalar
    const dark = mat(0x2b3138), red = mat(0x7c2a20);
    for (const x of [-0.9, 0.9]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 14), red); drum.rotation.z = Math.PI / 2; drum.position.set(x, DECK + 1.6, -16); ship.add(drum);
      const anchor = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 0.7), dark); anchor.position.set(Math.sign(x) * 2.25, DECK - 0.6, -17.6); anchor.rotation.y = Math.sign(x) * 0.5; ship.add(anchor);
    }
    const winch = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.6), mat(0x3c5a48)); winch.position.set(0, DECK + 1.5, -16); ship.add(winch);
  }
  // Kıç köşk (yaşam mahalli + köprüüstü)
  const white = texMat('paint', 0xf2f4f5, 2, 1, { metalness: 0.2 });
  const lv1 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.1, 7.2), white); lv1.position.set(0, DECK + 1.05, 15.6); ship.add(lv1);
  const lv2 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.0, 5.6), white); lv2.position.set(0, DECK + 3.1, 15.8); ship.add(lv2);
  const br = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.8, 3.4), white); br.position.set(0, DECK + 5.0, 14.6); ship.add(br);
  const brRoof = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.15, 3.8), texMat('metal', 0x9aa5ad, 3, 2)); brRoof.position.set(0, DECK + 5.95, 14.6); ship.add(brRoof);
  const funnel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 1.8), texMat('paint', 0xa12b22, 1, 1, { metalness: 0.3 })); funnel.position.set(0, DECK + 5.4, 17.4); ship.add(funnel);
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.45, 1.82), mat(0x15191d)); band.position.set(0, DECK + 5.9, 17.4); ship.add(band);
    // --- Kosterin karakteristik parçaları (referans: klasik Türk kosteri) ---
  const yellow = texMat('paint', 0xf2c21b, 1, 2, { metalness: 0.25 });
  const railM = new THREE.MeshStandardMaterial({ color: 0xf4f6f7, roughness: 0.5, metalness: 0.3 });
  const bar = (a, b, r, m) => {   // iki nokta arasında silindir
    const d = new THREE.Vector3().subVectors(b, a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m);
    c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); ship.add(c); return c;
  };
  // Beyaz trabzan: noktalar boyunca dikmeler + iki yatay boru
  function rail(pts, y, h = 0.55) {
    const P = pts.map(([x, z]) => new THREE.Vector3(x, y, z));
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], n = Math.max(1, Math.round(a.distanceTo(b) / 0.8));
      for (let k = 0; k <= n; k++) { const q = a.clone().lerp(b, k / n); bar(q, q.clone().setY(y + h), 0.025, railM); }
      bar(a.clone().setY(y + h), b.clone().setY(y + h), 0.03, railM); bar(a.clone().setY(y + h * 0.5), b.clone().setY(y + h * 0.5), 0.02, railM);
    }
  }
  // Baş kasara trabzanı (pruva hattı boyunca)
  { const fp = []; for (let i = 0; i <= 10; i++) { const t = i / 10, a = Math.PI * t; fp.push([Math.cos(a) * 2.9 * (1 - 0.15 * Math.sin(a)), -13.4 - Math.sin(a) * 7.2]); } rail(fp, DECK + 1.22); }
  // Köşk katları ve kıç trabzanları
  rail([[-2.9, 12.0], [-2.9, 19.4], [2.9, 19.4], [2.9, 12.0]], DECK + 2.1);
  rail([[-2.7, 13.0], [-2.7, 18.6], [2.7, 18.6], [2.7, 13.0]], DECK + 4.1);
  rail([[-3.0, 19.8], [3.0, 19.8]], DECK, 0.95);
  // Ortadaki yükseltilmiş kırmızı mezarna ve üstündeki trabzan (referanstaki gibi)
  const coam = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.55, 3.0), texMat('paint', 0x9a2a22, 2, 1)); coam.position.set(0, DECK + 1.07, -2.2); ship.add(coam);
  rail([[-2.2, -3.6], [2.2, -3.6], [2.2, -0.8], [-2.2, -0.8], [-2.2, -3.6]], DECK + 1.35, 0.45);
  // Köprüüstü: pencerelerin üstünde kırmızı bant, alt katta kırmızı etek
  const redBand = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.42, 3.45), texMat('paint', 0xb0302a, 3, 1)); redBand.position.set(0, DECK + 5.72, 14.6); ship.add(redBand);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(5.86, 0.45, 7.26), texMat('paint', 0xb0302a, 3, 1)); skirt.position.set(0, DECK + 0.22, 15.6); ship.add(skirt);
  // Sarı radar direği, platformu, trabzanı ve fenerleri
  bar(new THREE.Vector3(-0.35, DECK + 6.0, 14.4), new THREE.Vector3(-0.35, DECK + 8.6, 14.4), 0.09, yellow);
  bar(new THREE.Vector3(0.35, DECK + 6.0, 14.4), new THREE.Vector3(0.35, DECK + 8.6, 14.4), 0.09, yellow);
  const plat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.0), yellow); plat.position.set(0, DECK + 7.4, 14.4); ship.add(plat);
  rail([[-0.75, 13.9], [0.75, 13.9], [0.75, 14.9], [-0.75, 14.9], [-0.75, 13.9]], DECK + 7.44, 0.35);
  const radar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.22), mat(0x2b3138)); radar.position.set(0, DECK + 8.75, 14.4); ship.add(radar);
  // Bumba direkleri (sarı) ve bumbalar: pruvada ve köşk önünde, gemi ortasına doğru kalkık
  const hooks = [];
  for (const [pz, tip] of [[-12.6, new THREE.Vector3(0.6, DECK + 9.2, -4.2)], [9.4, new THREE.Vector3(-0.6, DECK + 8.6, 2.0)]]) {
    const base = new THREE.Vector3(0, DECK, pz), top = new THREE.Vector3(0, DECK + 8.2, pz);
    bar(base, top, 0.22, yellow);
    bar(new THREE.Vector3(-0.9, DECK + 7.4, pz), new THREE.Vector3(0.9, DECK + 7.4, pz), 0.08, yellow);   // çapraz kol
    const heel = new THREE.Vector3(0, DECK + 1.6, pz + Math.sign(-pz) * 0.35);
    bar(heel, tip, 0.12, yellow);                                                                         // bumba
    const wire = new THREE.LineBasicMaterial({ color: 0x2b2b2b });
    ship.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([top, tip]), wire));                 // topenga
    ship.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.9, DECK + 7.4, pz), tip, new THREE.Vector3(0.9, DECK + 7.4, pz)]), wire));
    const hookY = DECK + 3.0;
    ship.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([tip, new THREE.Vector3(tip.x, hookY, tip.z)]), wire)); // yük teli
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.35, 0.18), mat(0xb0302a)); hook.position.set(tip.x, hookY - 0.15, tip.z); ship.add(hook); hooks.push(hook);
    const winchB = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.7, 12), mat(0xb0302a)); winchB.rotation.z = Math.PI / 2; winchB.position.set(pz < 0 ? 0.8 : -1.3, DECK + 0.35, pz + Math.sign(-pz) * 0.8); ship.add(winchB);
  }
  // Usturmaça lastikleri (bordaya asılı)
  const tyreM = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.95 });
  for (const z of [-9, -3, 3, 9, 15]) for (const sx of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.14, 8, 16), tyreM);
    t.position.set(sx * 3.18, DECK - 0.75, z); t.rotation.y = Math.PI / 2; ship.add(t);
  }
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
  mastLight.position.set(0, DECK + 8.4, -12.6); ship.add(mastLight);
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
    railBox(4.7, 0.8, DECK + 4.85, 13.6);
    // Dış merdiven (iskele tarafı)
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 2.6), mat(0x8e9aa3)); ladder.position.set(-3.2, DECK + 1.1, 12.2); ladder.rotation.x = 0.75; ship.add(ladder);
    // Filika (kapalı, turuncu) ve mataforalar — sancak tarafı
    const boat = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 2.4, 4, 12), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6 }));
    boat.rotation.x = Math.PI / 2; boat.scale.set(1, 1, 0.75); boat.position.set(3.6, DECK + 2.9, 16.2); ship.add(boat);
    for (const z of [15.0, 17.4]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.12), mat(0x8e9aa3)); d.position.set(3.2, DECK + 3.3, z); ship.add(d); }
    // Can salları (beyaz kapsüller)
    for (const z of [13.8, 14.6]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 12), white); r.rotation.z = Math.PI / 2; r.position.set(-3.05, DECK + 2.3, z); ship.add(r); }
    // Pruva direğinde çapraz seren ve fener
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

  enableShadows(ship);
  applySky('day');

  // ---------- Bölümler: güverte (dış sahne) + gemi içi odalar ----------
  const deckLoc = {
    scene, root: ship, cam: { target, dist: 30, yaw: Math.PI + 0.55, pitch: 0.24, yawR: null, pitchR: [0.12, 0.95] },
    idle: IDLE, work: WORK, spots: SPOTS
  };
  const LOC = { deck: deckLoc };
  let interiorsBuilt = false;
  function ensureInteriors(cargo) {
    if (interiorsBuilt) return; interiorsBuilt = true;
    initRoomEnv(renderer, RoomEnvironment);
    const ins = buildInteriors(cargo);
    for (const [k, v] of Object.entries(ins)) { v.root = v.scene.children.find(c => c.isGroup) || v.scene; v.cam.yaw0 = v.cam.yaw; LOC[k] = v; }
  }
  let active = 'deck';
  let cam = deckLoc.cam;

  // ---------- Mürettebat ----------
  const crew = {};
  for (const [id, col] of Object.entries(CREW_COLORS)) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.6, 4, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }));
    body.position.y = 0.52; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshStandardMaterial({ color: 0xe2b48c, roughness: 0.9 }));
    head.position.y = 1.05; g.add(head);
    g.position.copy(IDLE[id]); g.rotation.y = FACE_CAM;
    g.userData = { loc: 'deck', target: IDLE[id].clone(), phase: Math.random() * 6, face: FACE_CAM, mode: 'idle', job: null, person: null, dest: null, path: [] };
    ship.add(g); crew[id] = g;
  }
  createCrew(Object.keys(CREW_COLORS)).then(people => {
    for (const [id, person] of Object.entries(people)) {
      const g = crew[id]; if (!g) continue;
      g.children.forEach(c => { c.visible = false; });
      g.add(person.root); g.userData.person = person;
    }
  }).catch(e => console.warn('mürettebat modelleri yüklenemedi', e));

  // Kim nerede: iş → işin yeri; akşam salonda; gece kamarasında; gündüz her biri kendi yerinde
  const DAY_LOC = { riza: s => s.gen === 'on' ? 'engine' : 'deck', hamdi: () => 'deck', yasar: () => 'mess', levan: () => 'deck', deniz: () => 'bridge' };
  const JOB_AT = { gen: ['riza', 'engine'], fish: ['levan', 'deck'], rain: ['deniz', 'deck'] };
  function placeFor(id, s, job) {
    if (job) {
      const [, loc] = JOB_AT[job];
      if (loc === 'deck') return { loc, pos: WORK[{ fish: 'stern', rain: 'hatch' }[job]], face: JOB_FACE[job], mode: 'job' };
      const L = LOC[loc]; return { loc, pos: L.work[job], face: L.workFace?.[job] ?? Math.PI, mode: 'job' };
    }
    if (s.phase === 'night' && LOC.cabins) return { loc: 'cabins', pos: LOC.cabins.beds[id], face: 0, mode: 'sleep' };
    if (s.phase === 'evening' && LOC.mess) return { loc: 'mess', pos: LOC.mess.seats[id], face: LOC.mess.seats[id].z > 0 ? Math.PI : 0, mode: 'sit' };
    const loc = DAY_LOC[id](s);
    if (loc === 'deck' || !LOC[loc]) return { loc: 'deck', pos: IDLE[id], face: FACE_CAM, mode: 'idle' };
    const L = LOC[loc]; return { loc, pos: L.idle[id] || new THREE.Vector3(0, 0, 0.5), face: L.face?.[id] ?? Math.PI, mode: 'idle' };
  }
  function locOfCrew(id) { return crew[id]?.userData.loc || 'deck'; }

  // ---------- Durum ----------
  let mood = 'day', lightsOn = false, lightK = 0, moodK = 0, lastState = null;
  const tmp = { bot: new THREE.Color() };

  function setState(s, opts = {}) {
    lastState = s;
    ensureInteriors(s.cargo);
    setName(s.ship || '');
    lightsOn = s.gen === 'on';
    mood = s.phase === 'night' ? 'night' : s.phase === 'evening' ? 'dusk' : 'day';
    const running = new Set(s.jobs.map(j => j.id));
    props.gen.visible = false;
    props.fish.visible = running.has('fish');
    props.rain.visible = running.has('rain') || s.jobsToday.includes('rain');
    props.bucket.visible = s.jobsToday.includes('fish');
    const busyWho = {};
    for (const id of running) busyWho[JOB_AT[id][0]] = id;
    const waving = new Set(opts.wave || []);
    for (const [id, g] of Object.entries(crew)) {
      const u = g.userData, p = s.crew[id];
      g.visible = !!p?.onboard;
      const job = busyWho[id] || null, pl = placeFor(id, s, job);
      u.job = job; u.mode = pl.mode; u.face = pl.face;
      u.wave = pl.mode === 'idle' && waving.has(id) && s.phase === 'day';
      if (u.loc !== pl.loc) {                       // başka bölüme geçti: oraya ışınla
        LOC[pl.loc].root.add(g); u.loc = pl.loc;
        g.position.copy(pl.pos); u.target.copy(pl.pos); u.dest = pl.pos.clone(); u.path = []; g.rotation.y = pl.face;
        continue;
      }
      if (!u.dest || !u.dest.equals(pl.pos)) {
        u.dest = pl.pos.clone();
        const path = [];
        if (pl.loc === 'deck') {
          const onSide = q => Math.abs(q.x) > 2.3 && q.z < 8.7;
          const side = onSide(pl.pos) ? Math.sign(pl.pos.x) : Math.sign(g.position.x);
          if (onSide(g.position) || onSide(pl.pos)) path.push(new THREE.Vector3(side * 2.65, DECK, 9.0));
        }
        path.push(pl.pos.clone());
        u.path = path; u.target.copy(path.shift());
      }
    }
  }

  function camFit(c) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const k = Math.min(1, Math.max(0.42, (w / h) * 1.15));
    if (c === deckLoc.cam) { c.distNow = 16 / k; return; }
    // Odayı ekran genişliğine sığdır (dikey ekranda yatay görüş açısı dar)
    const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(46) / 2) * (w / h));
    c.distNow = Math.max(c.dist, (c.fitW / 2 + 0.15) / Math.tan(hf / 2) + 0.6);
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    for (const L of Object.values(LOC)) camFit(L.cam);
  }
  function setLocation(k) {
    if (!LOC[k]) return;
    active = k; cam = LOC[k].cam; camFit(cam);
    if (k !== 'deck') { cam.yaw = cam.yaw0 ?? 0; cam.pitch = cam.pitch; }
    camera.fov = k === 'deck' ? 38 : 46; camera.updateProjectionMatrix();
  }

  const clock = { last: performance.now() / 1000, elapsedTime: 0, getDelta() { const n = performance.now() / 1000, d = n - this.last; this.last = n; this.elapsedTime += d; return d; } };
  let running = true, raf = 0;
  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta()); const t = clock.elapsedTime;
    const L = LOC[active];
    // Kamera
    const d = (cam.distNow || cam.dist) * zoomOf(cam);
    const cx = Math.sin(cam.yaw) * Math.cos(cam.pitch), cy = Math.sin(cam.pitch), cz = Math.cos(cam.yaw) * Math.cos(cam.pitch);
    camera.position.set(cam.target.x + cx * d, cam.target.y + cy * d, cam.target.z + cz * d);
    camera.lookAt(cam.target);
    lightK += ((lightsOn ? 1 : 0) - lightK) * Math.min(1, dt * 2.5);
    if (active === 'deck') {
      // Dalgalar
      const pa = seaGeo.attributes.position.array;
      for (let i = 0; i < pa.length; i += 3) {
        const x = seaBase[i], z = seaBase[i + 2];
        pa[i + 1] = Math.sin(x * 0.07 + t * 0.9) * 0.35 + Math.cos(z * 0.09 + t * 0.7) * 0.3 + Math.sin((x + z) * 0.15 + t * 1.6) * 0.12;
      }
      seaGeo.attributes.position.needsUpdate = true;
      seaGeo.computeVertexNormals();
      ship.rotation.z = Math.sin(t * 0.5) * 0.012; ship.rotation.x = Math.sin(t * 0.37) * 0.006; ship.position.y = Math.sin(t * 0.6) * 0.08;
      const sk = SKY[mood === 'dusk' ? 'dusk' : mood === 'night' ? 'night' : 'day'];
      applySky(mood === 'dusk' ? 'dusk' : mood === 'night' ? 'night' : 'day');
      tmp.bot.setHex(sk.fog); scene.fog.color.lerp(tmp.bot, Math.min(1, dt * 2));
      hemi.intensity += (sk.hemi - hemi.intensity) * dt * 2; sun.intensity += (sk.sun - sun.intensity) * dt * 2;
      moon.intensity += ((mood === 'night' ? 0.35 : 0) - moon.intensity) * dt * 2;
      renderer.toneMappingExposure += (sk.exp - renderer.toneMappingExposure) * dt * 2;
      const dark = mood === 'night' ? 1 : mood === 'dusk' ? 0.55 : 0;
      stars.material.opacity += ((mood === 'night' ? 0.9 : 0) - stars.material.opacity) * dt * 1.5;
      for (const n of seaNormals) { n.offset.x += dt * 0.006; n.offset.y += dt * 0.004; }
      winMat.emissiveIntensity = lightK * (0.8 + dark * 2.2);
      deckLamp.intensity = lightK * (2 + dark * 30);
      mastLight.material.color.setScalar(0.4 + lightK * 0.6);
      portLights.material.opacity = Math.min(1, 0.15 + dark * 1.4);
      beacon.material.opacity = (Math.sin(t * 2.4) > 0.6 ? 1 : 0.05) * (0.4 + dark);
      for (const p of smoke) {
        p.userData.t = (p.userData.t + dt * 0.25) % 1; const k = p.userData.t;
        p.position.set(Math.sin(k * 5 + t) * 0.3 + k * 1.5, DECK + 6.8 + k * 5, 17.4 + k * 2);
        p.scale.setScalar(0.5 + k * 1.6); p.material.opacity = lightK * 0.35 * (1 - k);
      }
      if (props.fish.visible) props.line.rotation.z = Math.sin(t * 1.3) * 0.02;
      for (const l of navLights) l.visible = mood !== 'day' || lightK > 0.5;
    } else if (L.update) {
      renderer.toneMappingExposure = 1.0;
      const busy = Object.values(crew).some(g => g.userData.loc === active && g.userData.mode === 'job');
      L.update(t, lastState, lightK, dt, busy);
    }
    // Mürettebat (yalnız bu bölümdekiler)
    for (const [id, g] of Object.entries(crew)) {
      const u = g.userData; if (u.loc !== active) continue;
      if (u.path.length && g.position.distanceTo(u.target) < 0.06) u.target.copy(u.path.shift());
      const dv = u.target.clone().sub(g.position); dv.y = 0;
      const dist = dv.length();
      let clip;
      if (dist > 0.05) {
        g.position.addScaledVector(dv.normalize(), Math.min(dist, dt * 1.5));
        turnTo(g, Math.atan2(dv.x, dv.z), dt * 8);
        clip = 'walk';
      } else {
        g.position.y = u.target.y;
        turnTo(g, u.face, dt * 4);
        clip = u.mode === 'job' ? JOB_CLIP[u.job] : u.mode === 'sleep' ? 'lie' : u.mode === 'sit' ? (id === 'yasar' ? 'tea' : 'sit2') : u.wave ? 'wave' : IDLE_CLIP[id];
      }
      if (u.person && g.visible) { u.person.setClip(clip, clip === 'walk' ? 1.25 : 1); u.person.update(t); }
    }
    renderer.render(L.scene, camera);
  }

  function turnTo(g, a, k) {
    let d = a - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    g.rotation.y += d * Math.min(1, k);
  }

  // Ekran koordinatı (işaretler için). key: mürettebat id'si ya da bölümün bir noktası
  const v = new THREE.Vector3();
  function anchorOf(key) {
    const L = LOC[active];
    if (crew[key]) { if (crew[key].userData.loc !== active) return null; v.copy(crew[key].position).add(new THREE.Vector3(0, crew[key].userData.mode === 'sleep' ? 0.9 : 1.75, 0)); }
    else if (L.spots && L.spots[key]) v.copy(L.spots[key]).add(new THREE.Vector3(0, active === 'deck' ? 0.5 : 0, 0));
    else return null;
    v.applyMatrix4(L.root.matrixWorld).project(camera);
    return { x: (v.x * 0.5 + 0.5) * canvas.clientWidth, y: (-v.y * 0.5 + 0.5) * canvas.clientHeight, behind: v.z > 1 };
  }

  // Tek parmakla hafif döndürme (sınırlı), iki parmakla yakınlaştırma
  let drag = null; const touches = new Map(); let pinch = null;
  const zoomOf = c => c.zoom || 1;
  canvas.addEventListener('pointerdown', e => {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: zoomOf(cam) }; drag = null; return; }
    drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch };
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); cam.zoom = Math.max(0.6, Math.min(active === 'deck' ? 3.2 : 1.6, zoomOf(cam) * (1 + e.deltaY * 0.001))); }, { passive: false });
  window.addEventListener('pointermove', e => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      cam.zoom = Math.max(0.6, Math.min(active === 'deck' ? 3.2 : 1.6, pinch.z * pinch.d / Math.max(20, d)));
      return;
    }
    if (!drag) return;
    const y0 = active === 'deck' ? [Math.PI - 0.3, Math.PI + 1.2] : [(cam.yaw0 ?? 0) - cam.yawR, (cam.yaw0 ?? 0) + cam.yawR];
    cam.yaw = Math.max(y0[0], Math.min(y0[1], drag.yaw - (e.clientX - drag.x) * 0.006));
    cam.pitch = Math.max(cam.pitchR[0], Math.min(cam.pitchR[1], drag.pitch + (e.clientY - drag.y) * 0.004));
  });
  const up = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; drag = null; };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);

  resize(); window.addEventListener('resize', resize);
  frame();

  return {
    setState, resize, anchorOf, setLocation, locOfCrew,
    get location() { return active; },
    pause() { running = false; cancelAnimationFrame(raf); },
    resume() { if (!running) { running = true; clock.getDelta(); frame(); } },
    dispose() { running = false; cancelAnimationFrame(raf); renderer.dispose(); }
  };
}
