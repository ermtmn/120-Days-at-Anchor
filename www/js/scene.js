// 120 Days at Anchor — 3D sahne (Three.js). Demir yerinde ~88 m kuru yük koster gemisi.
// Gemi z ekseni boyunca uzanır: pruva -z (ekranın üstü), kıç +z (kameraya yakın).
import * as THREE from 'three';
import { createCrew } from './crew3d.js';
import { GLTFLoader } from '../vendor/addons/GLTFLoader.js';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';
import { CARDS } from './cards.js';
import { STR } from './i18n.js';
import { nightOf } from './nights.js';
import { dressChef } from './chef.js';
import { sitAct } from './table.js';
import { workAct } from './work.js';
import { JOBS } from './jobs.js';
import { SHIP } from './ship.js';
import { buildInteriors, initRoomEnv } from './interiors.js';
import { wearStage, roomWear, deckWear, tintTree } from './wear.js';
import { RoomEnvironment } from '../vendor/addons/RoomEnvironment.js';
import { texMat, texReady } from './tex.js';
import { kindOf, detailPatch, bevelBoxes } from './detail.js';
import { batchStatic, smoothRounds } from './batch.js';
import { mkShadeU, SHADE_PARS, heightMap } from './shade.js';
import { Sky } from '../vendor/addons/Sky.js';
import { createSkyLayers, createOcean } from './cc_env.js';
import { flagEmoji, countryName } from './countries.js';
import { hullBand, halfBreadth, topY, deckShape, sheerLine, KEEL, Z_STERN, Z_BOW } from './hull.js';

const FACE_CAM = -2.6;          // kameraya dönük bakış
const JOB_FACE = { gen: 0, fish: -Math.PI / 2, rain: Math.PI, clean: 0, paint: -Math.PI / 2, net: 0, sound: 0, wash: 0, chain: -Math.PI / 2, grease: -Math.PI / 2, antenna: Math.PI / 2, lash: 0 };
const JOB_CLIP = { fish: 'fishidle', net: 'sit2', rope: 'sit2', bucket: 'sit2' };   // öbür işlerde ayakta; kollar ve alet work.js'te
const IDLE_CLIP = { riza: 'stand', hamdi: 'stand2', yasar: 'smoke', levan: 'lookout', deniz: 'stand', nehir: 'stand', tarik: 'stand2' };
const CREW_COLORS = { riza: 0x3b5f8a, hamdi: 0xd08a2e, yasar: 0xe8e2d4, levan: 0x5d8a4e, deniz: 0xc0504d, nehir: 0x8a6fc0, tarik: 0xe0654a };
const DECK = 2.5;

// Sahnedeki yerler (işlerin ve konuşmacıların yeri)
export const SPOTS = {
  engine: new THREE.Vector3(1.6, DECK + 1.9, 12.1), // makine dairesi kapısı (köşk önü, sancak)
  stern: new THREE.Vector3(-2.65, DECK + 1.75, 5.6),   // iskele küpeştesi (balık tutma): işaret başın üstünde, karakteri kapatmaz
  hatch: new THREE.Vector3(0.6, DECK + 1.2, 7.0),  // ambar kapakları (en kıçtaki)
  bridge: new THREE.Vector3(0, DECK + 6.6, 13), // köprüüstü (telsiz)
  galley: new THREE.Vector3(-1.6, DECK, 11.4),  // kuzine kapısı
  bow: new THREE.Vector3(0, DECK + 1, -17),
  paint: new THREE.Vector3(-2.6, DECK + 1.75, -5.2), net: new THREE.Vector3(0.05, DECK + 1.6, 9.15), sound: new THREE.Vector3(0.75, DECK + 1.6, 10.35), wash: new THREE.Vector3(-1.0, DECK + 1.6, 10.55)
};
const IDLE = {
  riza: new THREE.Vector3(2.5, DECK, 9.4), hamdi: new THREE.Vector3(0.2, DECK, 10.6),
  yasar: new THREE.Vector3(-1.3, DECK, 11.2), levan: new THREE.Vector3(-2.2, DECK, 9.1), nehir: new THREE.Vector3(2.4, DECK, 8.7), tarik: new THREE.Vector3(-0.75, DECK, 10.2),
  deniz: new THREE.Vector3(1.2, DECK, 9.1)
};
const WORK = {
  engine: new THREE.Vector3(1.6, DECK, 11.5), stern: new THREE.Vector3(-2.65, DECK, 5.6),
  hatch: new THREE.Vector3(0.9, DECK, 9.3),           // yağmur: brandanın ipini ambarın kıç ucundan çeker, yan geçitler açık kalır
  paint: new THREE.Vector3(-2.6, DECK, -5.2), net: new THREE.Vector3(0.05, DECK, 9.15), sound: new THREE.Vector3(0.75, DECK, 10.35), wash: new THREE.Vector3(-1.0, DECK, 10.55),
  chain: new THREE.Vector3(0.7, DECK, -10.78), lash: new THREE.Vector3(0.3, DECK, -10.72),   // baş tarafta, kapağın önündeki geçit
  grease: new THREE.Vector3(0.9, DECK, -1.0), antenna: new THREE.Vector3(-0.9, DECK, -1.0)       // iki ambarın arasındaki geçit
};


// Pencere arkasındaki oda ("interior mapping"): camın ardında bakış açısına göre derinliği değişen bir kamara.
// Duvar, zemin, tavan lambası, dolap/perde silüeti; jeneratör açıkken ışıklı. Pencere boyutu (yarı en/boy) ve oda derinliği verilir.
const roomLit = { value: 0 }, roomSky = { value: new THREE.Color(0x8fa7ba) };
function roomWindowMat(hw, hh, depth = 2.0, porthole = false) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uLit: roomLit, uSky: roomSky, uHW: { value: new THREE.Vector3(hw, hh, depth) }, uPort: { value: porthole ? 1 : 0 } },
    vertexShader: `varying vec3 vPos; varying vec3 vCam; varying vec2 vUv; varying vec3 vSeed;
      void main(){ vPos = position; vUv = uv; vCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; vSeed = modelMatrix[3].xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uLit, uPort; uniform vec3 uSky, uHW; varying vec3 vPos; varying vec3 vCam; varying vec2 vUv; varying vec3 vSeed;
      float hs(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        vec3 d = normalize(vPos - vCam); d = vec3(d.x / uHW.x, d.y / uHW.y, d.z / uHW.z); if (d.z > -0.001) d.z = -0.001;
        vec3 o = vec3(p, 0.0);
        float tx = (sign(d.x) - o.x) / d.x, ty = (sign(d.y) - o.y) / d.y, tz = (-1.0 - o.z) / d.z;
        float t = min(tx, min(ty, tz)); vec3 h = o + d * t;
        float r = hs(floor(vSeed * 2.0)), on = step(0.22, r) * uLit;
        vec3 wall = r < 0.45 ? vec3(0.86, 0.82, 0.72) : r < 0.75 ? vec3(0.72, 0.8, 0.85) : vec3(0.9, 0.9, 0.88);
        vec3 col;
        if (t == tz) { col = wall; // arka duvar: dolap ya da resim silüeti
          if (r > 0.5 && h.x > 0.2 && h.x < 0.8 && h.y < 0.5) col = vec3(0.45, 0.3, 0.18);
          else if (h.x > -0.6 && h.x < -0.1 && h.y > 0.1 && h.y < 0.45) col = vec3(0.35, 0.42, 0.5); }
        else if (t == ty) col = d.y < 0.0 ? vec3(0.35, 0.12, 0.09) : vec3(0.93, 0.93, 0.9);
        else col = wall * 0.82;
        if (t == ty && d.y < 0.0 && abs(h.x) < 0.6 && h.z > -0.75 && h.z < -0.2) col = vec3(0.3, 0.38, 0.55);   // yatak/kanepe
        float depthFade = 1.0 - (-h.z) * 0.35;
        float lamp = (t == ty && d.y > 0.0) ? smoothstep(0.5, 0.0, length(h.xz - vec2(0.0, -0.5))) : 0.0;
        vec3 lit = col * (0.55 + 0.45 * depthFade) * vec3(1.0, 0.9, 0.72) + vec3(1.0, 0.92, 0.75) * lamp * 1.2;
        vec3 dark = col * 0.05 + vec3(0.01, 0.015, 0.02);
        vec3 c = mix(dark, lit, on);
        // perde (yanlarda) ve camdan yansıyan gökyüzü
        float curtain = (r > 0.3 && uPort < 0.5) ? smoothstep(0.62, 0.7, abs(p.x)) : 0.0;
        c = mix(c, mix(vec3(0.05, 0.08, 0.06), vec3(0.55, 0.62, 0.48), on), curtain * 0.9);
        vec3 rd = reflect(normalize(vPos - vCam), vec3(0.0, 0.0, 1.0));
        vec3 refl = mix(uSky * vec3(0.3, 0.42, 0.5), uSky * 1.05, smoothstep(-0.12, 0.1, rd.y));     // yansıyan ufuk: altta deniz, üstte gökyüzü
        refl += uSky * 0.18 * smoothstep(0.06, 0.0, abs(fract(p.x * 0.35 + p.y * 0.25 + 0.3) - 0.5) - 0.06);   // camdaki parıltı şeridi
        float fres = 0.5 + 0.35 * pow(1.0 - abs(normalize(vCam - vPos).z), 3.0);
        c = mix(c, refl, fres * (1.0 - on * 0.7));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`
  });
  return m;
}

// Tanılama günlüğü: cihazda görülen render hataları (Ayarlar > Tanılama)
export function diagLog(msg) {
  try {
    const k = 'anchor120.diag', a = JSON.parse(localStorage.getItem(k) || '[]');
    a.push(new Date().toISOString().slice(5, 19) + ' ' + String(msg).slice(0, 600));
    localStorage.setItem(k, JSON.stringify(a.slice(-12)));
  } catch (e) {}
}
export function diagRead() { try { return JSON.parse(localStorage.getItem('anchor120.diag') || '[]'); } catch (e) { return []; } }
export function diagClear() { try { localStorage.removeItem('anchor120.diag'); } catch (e) {} }

export function createScene(canvas) {
  const offAll = new AbortController();
  let gfx = 'high';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Bağlam kaybı (iOS uygulamayı arka plana alınca olabilir): yansıma ortamları yeniden üretilsin
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); diagLog('context lost'); });
  canvas.addEventListener('webglcontextrestored', () => { diagLog('context restored'); for (const k in envCache) delete envCache[k]; skyMood = null; });
  try {
    const oe = console.error.bind(console);
    console.error = (...a) => { try { const m = a.map(String).join(' '); if (/THREE|WebGL|shader/i.test(m)) diagLog(m); } catch (e) {} oe(...a); };
  } catch (e) {}
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  // Yerleşik gölge haritası kapalı: malzemelerimiz ışığı kendisi hesaplıyor, bu gölgeler hiç görünmediği hâlde
  // sahneyi her karede yeniden çizdiriyordu. Gölge shade.js'teki yükseklik haritasından gelir.
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 5000);
  const target = new THREE.Vector3(0.2, 3.6, 8.0);
  let camDist = 30, camYaw = Math.PI + 0.55, camPitch = 0.34;

  // Fiziksel gökyüzü (Preetham) + ondan üretilen yansıma ortamı; gece yıldızlar
  const sky = new Sky(); sky.scale.setScalar(4500); scene.add(sky);
  const SU = sky.material.uniforms;
  SU.rayleigh.value = 1.2; SU.mieCoefficient.value = 0.004; SU.mieDirectionalG.value = 0.82; if (SU.turbidity) SU.turbidity.value = 2.2;
  // Not: three.js sisi (scene.fog) bazı iPhone GPU'larında ışıklı yüzeyleri simsiyah yapıyor (cihazda ölçüldü).
  // Bu yüzden sahnede sis yok; uzaklık pusu, ufuk halkası ve limanın renk karışımıyla veriliyor. fogObj yalnız renk/mesafe tutar.
  const fogObj = new THREE.Fog(0xb9cbd8, 300, 2600); scene.fog = null;
  const hemi = new THREE.HemisphereLight(0xdfefff, 0x2a3a48, 0.55);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 220 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  sun.target.position.set(0, 0, 4);
  scene.add(hemi, sun, sun.target);
  // Denizden yansıyan soğuk dolgu ışığı: gölgede kalan bordaya renk verir
  const bounce = new THREE.DirectionalLight(0x86aec4, 0.4); bounce.position.set(40, 6, -30); scene.add(bounce);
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
  scene.add(stars); stars.visible = false;   // yerine Catch & Capital yıldızları (cc_env)
  let skyMood = null, NOENV = false;
  function applySky(m) {
    if (skyMood === m) return; skyMood = m;
    const k = SKY[m];
    SU.sunPosition.value.copy(k.dir).normalize();
    sun.position.copy(k.dir).normalize().multiplyScalar(90).add(sun.target.position);
    sun.color.setHex(k.sunCol);
    scene.environment = NOENV ? null : envFor(m); scene.environmentIntensity = k.env;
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
  // Yağmur damlalarının denizde açtığı halkalar + yağmurda pürüzlenen yüzey
  const rainU = { uRain: { value: 0 }, uT: { value: 0 } };
  seaMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, rainU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSW = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vSW; uniform float uRain, uT;
      float rh(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*45758.5453); }
      float ripples(vec2 w){
        float acc = 0.0;
        for (int k = 0; k < 2; k++) {
          vec2 q = w / (0.9 + float(k) * 0.55) + float(k) * 7.3;
          vec2 id = floor(q), f = fract(q) - 0.5;
          float ph = rh(id), age = fract(uT * (0.8 + ph * 0.6) + ph * 9.0);
          vec2 c = (vec2(rh(id + 3.1), rh(id + 7.7)) - 0.5) * 0.5;
          float d = length(f - c), r = age * 0.42;
          acc += smoothstep(0.045, 0.0, abs(d - r)) * (1.0 - age) * step(0.25, rh(id + 1.3));
        }
        return acc;
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float rip = 0.0;
      if (uRain > 0.01) {
        float fade = 1.0 - smoothstep(18.0, 60.0, length(vViewPosition));
        rip = ripples(vSW) * fade * uRain;
        roughnessFactor = min(1.0, roughnessFactor + uRain * 0.28);
      }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n      totalEmissiveRadiance += vec3(0.55, 0.62, 0.68) * rip * 0.35;');
  };
  seaMat.customProgramCacheKey = () => 'sea-rain';
  const sea = new THREE.Mesh(seaGeo, seaMat); scene.add(sea);

  // Bulut örtüsü: kapalı/yağmurlu günlerde gökyüzünü kurşuni bir kubbe kaplar
  const ovcU = { value: 0 };
  const domeGeo = new THREE.SphereGeometry(2000, 32, 16);
  {
    const cols = [], P = domeGeo.attributes.position;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 2000, k = Math.max(0, y); const v = 1.0 - k * 0.38; cols.push(v, v, v * 1.02); }
    domeGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  }
  const domeMat = new THREE.MeshBasicMaterial({ color: 0xa7b0b6, vertexColors: true, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
  const dome = new THREE.Mesh(domeGeo, domeMat); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  const DOME_COL = { day: new THREE.Color(0x98a2a9), dusk: new THREE.Color(0x5e5552), night: new THREE.Color(0x0a0e13) };

  // Yağmur çizgileri: kameranın baktığı noktanın çevresinde düşen ince çizgiler (rüzgârla hafif eğik)
  const rainMat = new THREE.ShaderMaterial({
    uniforms: { uT: rainU.uT, uRain: rainU.uRain, uCol: { value: new THREE.Color(0xe4ecf2) } },
    transparent: true, depthWrite: false,
    vertexShader: `attribute float e; uniform float uT; varying float vE;
      void main(){ vec3 p = position; vE = e;
        p.y = mod(p.y - uT * (13.0 + fract(p.x * 3.7) * 4.0), 26.0) - 4.0;
        p.y += e * 1.1; p.x += e * 0.16 + (p.y) * 0.04;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uRain; uniform vec3 uCol; varying float vE;
      void main(){ gl_FragColor = vec4(uCol, uRain * 0.6 * (0.25 + 0.75 * vE)); }`
  });
  const rain = new THREE.Group(); scene.add(rain);
  {
    const N = 2600, pos = new Float32Array(N * 6), e = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const x = (Math.random() - 0.5) * 70, y = Math.random() * 26, z = (Math.random() - 0.5) * 70;
      pos.set([x, y, z, x, y, z], i * 6); e[i * 2] = 0; e[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    const lines = new THREE.LineSegments(g, rainMat); lines.frustumCulled = false; rain.add(lines);
  }
  rain.visible = false;
  const seaBase = seaGeo.attributes.position.array.slice();

  // ---------- Ufuk pusu (sis yerine) ----------
  // Gemiyi çevreleyen iki saydam halka: altta pus rengi, yukarı doğru saydamlaşır. Rengi sis rengini izler.
  const hazeMats = [];
  function hazeRing(radius, height, a0) {
    const g = new THREE.CylinderGeometry(radius, radius, height, 72, 6, true), P = g.attributes.position, col = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) { const h = (P.getY(i) + height / 2) / height; col.set([1, 1, 1, a0 * Math.pow(1 - h, 1.6)], i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.BackSide, fog: false });
    const mesh = new THREE.Mesh(g, m); mesh.position.y = height / 2 - 25; mesh.renderOrder = -0.5; mesh.frustumCulled = false; scene.add(mesh);
    hazeMats.push(m); return mesh;
  }
  // (ufuk pusu halkası kaldırıldı: okyanus kendi sisini çiziyor, gökyüzü berrak kalsın)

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
  // Liman uzakta puslu görünsün: malzeme renkleri pus rengine karıştırılır (her karede pus rengiyle güncellenir)
  const portTint = [];
  port.traverse(o => { const m = o.material; if (o.isMesh && m && m.color && !m.isMeshBasicMaterial && !portTint.some(p => p.m === m)) portTint.push({ m, base: m.color.clone() }); });
  // Uzak deniz (dalgasız büyük düzlem; yakın dalgalı düzlemin altında)
  const farSea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), farSeaMat); farSea.rotation.x = -Math.PI / 2; farSea.position.y = -0.4; scene.add(farSea);

  // ---------- Gemi ----------
  const navLights = [];
  const ship = new THREE.Group(); scene.add(ship);
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0.15 });
  // Pas: nesne uzayında dikey akıntılar (bordada) ve lekeler (güvertede). Doku dosyası gerektirmez.
  // Yıpranmış boya: pas akıntıları, sac levha dikişleri, kir, su hattı yosunu ve ıslaklık (birikinti) — tek shader
  const wetU = { value: 0.15 };
  function rusty(hex, amount, patches = false, tex = null, rx = 1, ry = 1, yTop = 0, kind = 'hull') {
    const m = tex ? texMat(tex, hex, rx, ry, { metalness: 0.15, envMapIntensity: 0.6 }) : mat(hex);
    m.onBeforeCompile = sh => {
      sh.uniforms.uWet = wetU;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vL; uniform float uWet;
        float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ return vn(p)*0.5 + vn(p*2.03)*0.25 + vn(p*4.1)*0.15 + vn(p*8.3)*0.1; }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        float rK = 0.0, gK = 0.0, pud = 0.0;
        {
          vec3 rust = vec3(0.21,0.085,0.035), grime = vec3(0.16,0.15,0.13);
          ${kind === 'deck' ? `
          float n = fbm(vL.xz*0.8);
          rK = smoothstep(0.55, 0.78, n) * ${amount.toFixed(2)} + smoothstep(0.7, 0.9, fbm(vL.xz*4.0)) * 0.25;
          gK = smoothstep(2.0, 3.0, abs(vL.x)) * 0.55 + smoothstep(0.5, 0.8, fbm(vL.xz*1.7 + 9.0)) * 0.3;
          float seam = 1.0 - smoothstep(0.0, 0.035, abs(fract(vL.z / 1.8) - 0.5) * 1.8);
          gK += seam * 0.35;
          pud = smoothstep(0.52, 0.6, fbm(vL.xz*0.45 + 3.0)) * (1.0 - smoothstep(2.6, 3.0, abs(vL.x)));` : kind === 'super' ? `
          float along = vL.x * 2.2 + vL.z * 2.2;
          float col = floor(along);
          float pick = step(0.6, h1(col));
          float w = 1.0 - abs(fract(along) - 0.5) * 2.0;
          float start = h1(col + 3.0);
          float drip = pick * smoothstep(0.6, 0.98, w) * smoothstep(0.35, 0.75, fbm(vec2(col*0.37, vL.y*0.5 + start*5.0)));
          rK = drip * ${amount.toFixed(2)};
          gK = smoothstep(0.55, 0.85, fbm(vL.xy*1.3 + vL.zz*0.7)) * 0.35;` : `
          float along = vL.z * 1.6 + vL.x * 0.4;
          float col = floor(along);
          float pick = step(0.66, h1(col));
          float w = 1.0 - abs(fract(along) - 0.5) * 2.0;
          float len = 0.6 + h1(col + 7.0) * 2.2;
          float fromTop = clamp((${yTop.toFixed(2)} - vL.y) / len, 0.0, 1.0);
          float drip = pick * smoothstep(0.78, 0.99, w) * pow(1.0 - fromTop, 1.6) * (0.6 + 0.4 * vn(vec2(col, vL.y * 3.0)));
          float stain = smoothstep(0.62, 0.85, fbm(vL.zy*vec2(0.6,1.6))) * 0.7;
          float seamV = 1.0 - smoothstep(0.0, 0.03, abs(fract(vL.z / 2.4) - 0.5) * 2.4);
          float seamH = 1.0 - smoothstep(0.0, 0.025, abs(fract((vL.y - 0.5) / 1.0) - 0.5));
          rK = clamp(drip + stain + (seamV + seamH) * 0.25 * smoothstep(0.4, 0.7, fbm(vL.zy*2.0)), 0.0, 1.0) * ${amount.toFixed(2)};
          float scum = (1.0 - smoothstep(0.5, 1.15, vL.y)) * (0.55 + 0.45 * fbm(vL.zy*vec2(1.5,6.0)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13,0.16,0.09), scum * 0.75);
          gK = smoothstep(0.6, 0.9, fbm(vL.zy*vec2(0.3,1.2) + 5.0)) * 0.35;`}
          diffuseColor.rgb = mix(diffuseColor.rgb, rust * (0.6 + 0.8 * fbm(vL.xz*7.0 + vL.yy*3.0)), clamp(rK, 0.0, 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, grime, clamp(gK, 0.0, 0.8));
          float wetAll = uWet * ${kind === 'deck' ? '1.0' : '0.35'};
          diffuseColor.rgb *= 1.0 - wetAll * 0.28 - pud * uWet * 0.25;
        }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + rK * 0.35 + gK * 0.15, 0.0, 1.0);
        roughnessFactor = mix(roughnessFactor, 0.05, clamp(pud * uWet * 1.4, 0.0, 1.0));
        roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.55, uWet * ${kind === 'deck' ? '0.9' : '0.4'});`);
    };
    m.customProgramCacheKey = () => 'rust2' + hex + amount + kind + yTop;
    return m;
  }
  const outline = deckShape();
  // Su hattında köpük: gövdeyi saran şerit; dalgayla aynı formülle yükselir, gövdeye çarpan suyu taklit eder
  const foamU = { uT: { value: 0 }, uLight: { value: 1 } };
  {
    const N = 160, pts = [];
    for (let i = 0; i < N; i++) {
      const a = i / N, side = a < 0.5 ? 1 : -1, f = a < 0.5 ? a * 2 : (1 - a) * 2;
      const z = Z_STERN + 0.6 - (Z_STERN + 0.6 - (Z_BOW + 0.35)) * f;
      const hb = z > Z_STERN ? halfBreadth(Z_STERN, 0.0) * (1 - (z - Z_STERN) / 0.6) : halfBreadth(z, 0.0);
      pts.push(new THREE.Vector2(side * hb, z));
    }
    const pos = [], uv = [], idx = [], W = [];
    let arc = 0;
    for (let i = 0; i <= N; i++) {
      const p = pts[i % N], pn = pts[(i + 1) % N], pp = pts[(i - 1 + N) % N];
      if (i) arc += p.distanceTo(pp);
      const tx = pn.x - pp.x, tz = pn.y - pp.y, l = Math.hypot(tx, tz) || 1;
      let nx = tz / l, nz = -tx / l; if (nx * p.x + nz * (p.y - 0) < 0 && Math.abs(p.x) > 0.3) { nx = -nx; nz = -nz; }
      const bow = Math.max(0, (-p.y - 12) / 9), w = 1.6 + bow * 1.6;
      pos.push(p.x - nx * 0.05, 0, p.y - nz * 0.05, p.x + nx * w, 0, p.y + nz * w);
      uv.push(arc, 0, arc, 1);
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const fm = new THREE.ShaderMaterial({
      uniforms: foamU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: `uniform float uT; varying vec2 vUv; varying vec2 vW;
        float wv(vec2 q){ return sin(q.x*0.07 + uT*0.9)*0.35 + cos(q.y*0.09 + uT*0.7)*0.3 + sin((q.x+q.y)*0.15 + uT*1.6)*0.12; }
        void main(){ vUv = uv; vec3 p = position; vW = p.xz;
          // deniz ağı kaba (7,2 m): köpük, ağın doğrusal ara değerini izlesin
          float C = ${(520 / 72).toFixed(4)}; vec2 g = (p.xz + 260.0) / C; vec2 i = floor(g), f = fract(g);
          vec2 o = i * C - 260.0;
          float h = mix(mix(wv(o), wv(o + vec2(C, 0.0)), f.x), mix(wv(o + vec2(0.0, C)), wv(o + vec2(C, C)), f.x), f.y);
          p.y = h + 0.1;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uT, uLight; varying vec2 vUv; varying vec2 vW;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
        void main(){
          float v = vUv.y;
          vec2 q = vec2(vUv.x*1.6, v*3.0 - uT*0.35);
          float n = vn(q*2.0 + vec2(0.0, uT*0.2))*0.55 + vn(q*5.3 - uT*0.3)*0.3 + vn(q*11.0)*0.15;
          float pulse = 0.5 + 0.5*sin(uT*1.3 + vUv.x*0.4);
          float edge = 1.0 - smoothstep(0.0, 0.35 + 0.3*pulse, v);
          float lace = smoothstep(0.45, 0.75, n) * (1.0 - smoothstep(0.3, 1.0, v));
          float a = clamp(edge * (0.55 + 0.45*n) + lace*0.6, 0.0, 1.0) * smoothstep(0.42, 0.6, n + edge*0.4);
          gl_FragColor = vec4(vec3(1.0) * uLight, min(1.0, a * 1.25));
        }`
    });
    const foam = new THREE.Mesh(g, fm); foam.renderOrder = 2; foam.frustumCulled = false; scene.add(foam); foam.visible = false; // okyanus kendi köpüğünü çiziyor
  }
  // Gövde: su altı (kırmızı, dip ve ayna dahil), su hattı şeridi (kırmızı), borda (yeşil, pas akıntılı)
  const redPaint = texMat('paint', 0x9a2a22, 1, 1, { metalness: 0.25 });
  const hullM = (m) => { m.side = THREE.DoubleSide; return m; };
  ship.add(new THREE.Mesh(hullBand(KEEL, 0.0, { bottom: true }), hullM(redPaint)));
  // Referans (MV Azaleasan, fotoğraflar): lacivert borda, balastta yüksekte görünen kırmızı karina
  ship.add(new THREE.Mesh(hullBand(0.0, 0.95, { ny: 3 }), hullM(redPaint)));
  const hullTop = new THREE.Mesh(hullBand(0.95, z => topY(z), { ny: 12 }), hullM(rusty(0x1f3a66, 0.38, false, 'paint', 1, 1, DECK))); ship.add(hullTop);
  // Dümen ve pervane
  {
    const dark = new THREE.MeshStandardMaterial({ color: 0x7a2a22, roughness: 0.7, metalness: 0.3 });
    const rud = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 1.1), dark); rud.position.set(0, -0.75, Z_STERN + 0.35); ship.add(rud);
    const bronze = new THREE.MeshStandardMaterial({ color: 0xb08a4a, roughness: 0.35, metalness: 0.9 });
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), bronze); hub.position.set(0, -0.8, Z_STERN - 0.35); ship.add(hub);
    for (let i = 0; i < 4; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.22), bronze); bl.position.set(0, -0.8, Z_STERN - 0.35); bl.rotation.z = i * Math.PI / 2; bl.rotation.y = 0.35; bl.geometry.translate(0, 0.31, 0); ship.add(bl); }
  }
  const deckMat = rusty(0x8a2c24, 0.5, true, 'metal', 0.7, 0.7, 0, 'deck'); deckMat.side = THREE.DoubleSide;
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(outline), deckMat);
  deck.geometry.rotateX(Math.PI / 2); deck.position.y = DECK + 0.02; ship.add(deck);
  // Küpeşte duvarı (bordanın devamı) + üst trabzan
  const ring = sheerLine(90);
  {
    const pos = [], idx = [];
    ring.forEach((p, i) => { pos.push(p.x, p.y, p.z, p.x, p.y + 0.7, p.z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const bw = texMat('paint', 0x1f3a66, 6, 1, { metalness: 0.2 }); bw.side = THREE.DoubleSide; ship.add(new THREE.Mesh(g, bw));
    // küpeşte kapağı: borda üstünde boydan boya boru (ince parlak çizgi gece ışıldıyordu)
    const top = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring.map(p => new THREE.Vector3(p.x, p.y + 0.705, p.z)), false, 'catmullrom', 0), 380, 0.03, 6), texMat('paint', 0x9aa4aa, 30, 1, { metalness: 0.3 }));
    ship.add(top);
  }
  // Ambar kapakları (referans fotoğraflardaki gibi katlanır panel kapaklar):
  // iki ambar ağzı — baş direkle direk köşkü arası ve direk köşküyle köşk arası. Her ağızda: dikmeli (braketli) mezarna,
  // üst flanş, kapak kilitleri (kliit), 4 panel; panellerin üstünde enine kuşaklar, kenar etekleri, panel arası menteşe topuzları,
  // ilk panelde hidrolik silindirler ve mezarna önünde "No.1 HOLD" yazısı. Aynı malzemeli parçalar tek geometride birleştirilir.
  {
    const parts = { coam: [], plate: [], rib: [], dark: [], steel: [] };
    const B = (key, w, h, d, x, y, z, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); parts[key].push(g); };
    const C = (key, r, len, x, y, z) => { const g = new THREE.CylinderGeometry(r, r, len, 10); g.rotateZ(Math.PI / 2); g.translate(x, y, z); parts[key].push(g); };
    const CH = 0.62, HW = 1.94, CT = DECK + CH;        // mezarna yüksekliği, yarı genişlik, mezarna üstü
    const hatches = [[-10.0, -4.0, 1], [-0.45, 8.35, 2]];
    for (const [z0, z1, no] of hatches) {
      const L = z1 - z0, zc = (z0 + z1) / 2;
      // mezarna duvarları + üst flanş
      B('coam', 0.1, CH, L, -HW, DECK + CH / 2, zc); B('coam', 0.1, CH, L, HW, DECK + CH / 2, zc);
      B('coam', 2 * HW + 0.1, CH, 0.1, 0, DECK + CH / 2, z0); B('coam', 2 * HW + 0.1, CH, 0.1, 0, DECK + CH / 2, z1);
      B('coam', 0.22, 0.05, L + 0.22, -HW - 0.05, CT, zc); B('coam', 0.22, 0.05, L + 0.22, HW + 0.05, CT, zc);
      B('coam', 2 * HW + 0.32, 0.05, 0.22, 0, CT, z0 - 0.05); B('coam', 2 * HW + 0.32, 0.05, 0.22, 0, CT, z1 + 0.05);
      // dikme braketleri ve kliitler (yanlarda ~0.9 m arayla)
      const nb = Math.round(L / 0.9);
      for (let i = 0; i <= nb; i++) {
        const z = z0 + 0.15 + (L - 0.3) * i / nb;
        for (const sx of [-1, 1]) {
          B('coam', 0.14, CH - 0.08, 0.05, sx * (HW + 0.1), DECK + (CH - 0.08) / 2, z);         // braket (dikme)
          if (i % 2 === 0) B('dark', 0.07, 0.16, 0.08, sx * (HW + 0.1), CT + 0.1, z + 0.2);     // kliit
        }
      }
      // paneller
      const NP = 4, gap = 0.05, PL = (L + 0.1 - gap * (NP - 1)) / NP;
      for (let p = 0; p < NP; p++) {
        const pz0 = z0 - 0.05 + p * (PL + gap), pc = pz0 + PL / 2;
        B('plate', 2 * HW + 0.2, 0.06, PL, 0, CT + 0.2, pc);                              // üst sac (hafif bombeli görünüm için iki eğik yarım)
        B('plate', 0.06, 0.2, PL, -HW - 0.08, CT + 0.08, pc); B('plate', 0.06, 0.2, PL, HW + 0.08, CT + 0.08, pc);   // etekler
        B('plate', 2 * HW + 0.2, 0.2, 0.074, 0, CT + 0.08, pz0 + 0.025); B('plate', 2 * HW + 0.2, 0.2, 0.074, 0, CT + 0.08, pz0 + PL - 0.025);
        B('dark', 2 * HW + 0.2, 0.03, PL - 0.02, 0, CT + 0.01, pc);                         // conta şeridi (koyu)
        for (const f of [0.22, 0.5, 0.78]) B('rib', 2 * HW + 0.05, 0.07, 0.1, 0, CT + 0.265, pz0 + PL * f);   // enine kuşaklar
        B('rib', 0.08, 0.06, PL - 0.1, 0, CT + 0.26, pc);                                    // orta boyuna kuşak
        for (const sx of [-1, 1]) B('rib', 0.08, 0.05, PL - 0.1, sx * (HW - 0.35), CT + 0.255, pc);
        if (p < NP - 1) for (const sx of [-1, 1]) C(p % 2 ? 'steel' : 'dark', 0.06, 0.3, sx * (HW - 0.2), CT + 0.24, pz0 + PL + gap / 2);   // menteşe / tekerlek
        if (p === 0) for (const sx of [-1, 1]) {                                              // hidrolik silindir
          const a = new THREE.Vector3(sx * (HW - 0.12), DECK + 0.3, z0 - 0.16), b = new THREE.Vector3(sx * (HW - 0.12), CT + 0.34, z0 + 0.3);
          const len = a.distanceTo(b), g = new THREE.CylinderGeometry(0.05, 0.05, len, 8);
          g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
          const m = a.clone().add(b).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); parts.steel.push(g);
        }
      }
      // "No.N HOLD" yazısı mezarnanın baş yüzünde
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
      const cx = cv.getContext('2d'); cx.fillStyle = '#f2f2ee'; cx.font = 'bold 40px Helvetica, Arial, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(`No.${no} HOLD`, 128, 34);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.37), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
      lab.position.set(0, DECK + 0.34, z0 - 0.07); lab.rotation.y = Math.PI; ship.add(lab);
    }
    const MATS = {
      coam: rusty(0x7a3024, 0.35, false, 'paint', 2, 1, DECK + CH),
      plate: texMat('paint', 0x84352a, 2, 2, { metalness: 0.3, roughness: 0.7 }),
      rib: texMat('paint', 0x6e2a21, 2, 1, { metalness: 0.3 }),
      dark: mat(0x2a2624), steel: mat(0x9aa0a4)
    };
    for (const [k, list] of Object.entries(parts)) if (list.length) ship.add(new THREE.Mesh(mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g)), MATS[k]));
  }
  // Baş kasara ve direk
  {
    const fs = new THREE.Shape(), FN = 30;
    const fz = i => -13.2 + (Z_BOW + 0.05 + 13.2) * (i / FN);
    fs.moveTo(-halfBreadth(-13.2, DECK + 1.2), -13.2);
    for (let i = 0; i <= FN; i++) fs.lineTo(halfBreadth(fz(i), DECK + 1.2), fz(i));
    for (let i = FN; i >= 0; i--) fs.lineTo(-halfBreadth(fz(i), DECK + 1.2), fz(i));
    const fwW = halfBreadth(-13.2, DECK + 0.6) * 2;
    const front = new THREE.Mesh(new THREE.BoxGeometry(fwW, 1.22, 0.12), texMat('paint', 0xf2f4f5, 3, 1)); front.position.set(0, DECK + 0.61, -13.2); ship.add(front);
    const fcd = new THREE.Mesh(new THREE.ShapeGeometry(fs), deckMat); fcd.geometry.rotateX(Math.PI / 2); fcd.position.y = DECK + 1.22; ship.add(fcd);
    // (ırgat, çapalar ve zincir aşağıdaki ayrıntı bölümünde)
  }
  // Kıç köşk (yaşam mahalli + köprüüstü)
  const white = rusty(0xf2f4f5, 0.32, false, 'paint', 2, 1, 0, 'super');
  let nameBoard = null, flagMesh = null, flagBase = null;
  const imoPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.26), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  imoPlate.position.set(0, DECK + 1.92, 11.975); imoPlate.rotation.y = Math.PI; ship.add(imoPlate);
  const steelM = texMat('metal', 0x9aa5ad, 3, 2);
  const lv1 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.1, 6.2), white); lv1.position.set(0, DECK + 1.05, 15.1); ship.add(lv1);
  const lv2 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.0, 5.2), white); lv2.position.set(0, DECK + 3.1, 15.6); ship.add(lv2);
  const br = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.8, 2.1), white); br.position.set(0, DECK + 5.0, 15.15); ship.add(br);   // ön kısmı içi boş (camlardan köprüüstü görünür)
  // Kat güverteleri: her katın üstünde dışarı taşan saç levha (sundurma)
  for (const [w, d, y, z] of [[5.6, 7.2, DECK + 2.12, 15.4], [5.2, 5.62, DECK + 4.12, 15.6]]) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), steelM); lip.position.set(0, y, z); ship.add(lip);
  }
  // Köprüüstü kanatları: iki yana taşan açık platform, alt destekleri ve kumanda pultları
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 2.0), white); wing.position.set(sx * 3.05, DECK + 4.15, 13.9); ship.add(wing);
    const wingWall = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.08), white); wingWall.position.set(sx * 3.05, DECK + 4.6, 12.13); ship.add(wingWall);
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 2.0), white); sideWall.position.set(sx * 3.68, DECK + 4.6, 13.9); ship.add(sideWall);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), white); brace.position.set(sx * 3.3, DECK + 3.8, 13.2); brace.rotation.z = sx * 0.6; ship.add(brace);
    const pult = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.9, 0.35), mat(0x5a6670)); pult.position.set(sx * 3.46, DECK + 4.66, 13.3); ship.add(pult);
    const pultTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.35), mat(0x1d242a)); pultTop.position.set(sx * 3.46, DECK + 5.13, 13.3); pultTop.rotation.x = -0.35; ship.add(pultTop);
  }
  const brRoof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 3.8), steelM); brRoof.position.set(0, DECK + 5.95, 14.5); ship.add(brRoof);
  // Eğik köprüüstü camları ve üstünde güneşlik
  {
    // Not: buradaki camlar iPhone'da siyah görünüyordu (oda gölgelendiricisi eğik camda bozuluyor);
    // gökyüzünü yansıtan basit cam: yukarısı açık mavi, aşağısı koyu
    const gc = document.createElement('canvas'); gc.width = 8; gc.height = 64; const gx = gc.getContext('2d');
    const gg = gx.createLinearGradient(0, 0, 0, 64); gg.addColorStop(0, '#b9cfde'); gg.addColorStop(0.55, '#7f9db2'); gg.addColorStop(1, '#3f5a6c'); gx.fillStyle = gg; gx.fillRect(0, 0, 8, 64);
    const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
    const glass = new THREE.MeshBasicMaterial({ map: gt, side: THREE.DoubleSide, transparent: true, opacity: 0.22, depthWrite: false });   // saydam: içerisi görünür
    const front = new THREE.Mesh(new THREE.BoxGeometry(4.9, 1.0, 0.1), white); front.position.set(0, DECK + 4.55, 12.95); ship.add(front);
    for (let i = 0; i < 5; i++) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.72), glass); pane.position.set(-1.92 + i * 0.96, DECK + 5.32, 12.9); pane.rotation.set(0.22, Math.PI, 0, 'YXZ'); ship.add(pane);
      pane.userData.win = true;
    }
    for (let i = 0; i <= 5; i++) { const mul = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.06), white); mul.position.set(-2.4 + i * 0.96, DECK + 5.32, 12.89); mul.rotation.x = 0.22; ship.add(mul); }
    const visor = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.05, 0.55), white); visor.position.set(0, DECK + 5.78, 12.72); visor.rotation.x = 0.18; ship.add(visor);
  }
  // Baca (gerçekçi): oval kesitli, yukarı doğru daralan ve kıça yatık gövde; taban eteği, kaynak dikişleri, siyah tepe bandı,
  // tepe çemberi ve ızgara, iki ana egzoz (yağmur şapkalı) + jeneratör egzozu, kıç yüzde tırmanma basamakları, yanlarda panjur,
  // önde düdük. İki yanda beyaz daire üstünde Azaleasan logosu (vektör çizim: img/azaleasan_logo.svg).
  const funnelM = texMat('paint', 0xc4482c, 1, 2, { metalness: 0.3 });
  {
    const fg = new THREE.Group(); fg.position.set(0, DECK + 4.12, 17.3); fg.rotation.x = 0.08; ship.add(fg);
    const SX = 0.85, SZ = 1.15, H = 2.5, rAt = y => 0.98 - 0.12 * (y / H);
    const oval = (g, y = 0) => { const m = new THREE.Mesh(g, g.userData.m); m.scale.set(SX, 1, SZ); m.position.y = y; fg.add(m); return m; };
    const lathe = (y0, y1, m, dr = 0) => { const pts = []; for (let i = 0; i <= 6; i++) { const y = y0 + (y1 - y0) * i / 6; pts.push(new THREE.Vector2(rAt(y) + dr, y)); } const g = new THREE.LatheGeometry(pts, 40); g.userData.m = m; return oval(g); };
    const blackM = mat(0x15191d), seamM = texMat('paint', 0xa63a24, 1, 1, { metalness: 0.3 }), steelF = mat(0x8c949a);
    lathe(0, 2.02, funnelM); lathe(2.02, H, blackM, 0.004);
    { const g = new THREE.CylinderGeometry(1.06, 1.1, 0.14, 40); g.userData.m = seamM; oval(g, 0.07); }               // taban eteği
    for (const y of [0.7, 1.4]) { const g = new THREE.TorusGeometry(rAt(y) + 0.004, 0.012, 4, 40); g.rotateX(Math.PI / 2); g.userData.m = seamM; oval(g, y); }   // kaynak dikişi
    { const g = new THREE.TorusGeometry(rAt(H), 0.04, 6, 40); g.rotateX(Math.PI / 2); g.userData.m = blackM; oval(g, H); }   // tepe çemberi
    { const g = new THREE.CircleGeometry(rAt(H) - 0.02, 32); g.rotateX(-Math.PI / 2); g.userData.m = mat(0x0c0e10); oval(g, H - 0.08); }
    for (let i = -3; i <= 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.03), blackM); b.scale.set(SX, 1, 1); b.position.set(0, H - 0.05, i * 0.26); fg.add(b); }   // ızgara
    // egzozlar: iki ana boru + jeneratör borusu, uçta kıça bakan yağmur şapkası
    for (const [x, z, r, h] of [[-0.24, 0.1, 0.11, 0.75], [0.24, 0.1, 0.11, 0.75], [0, -0.35, 0.065, 0.5]]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h + 0.3, 14), mat(0x2a2f33)); pipe.position.set(x, H + h / 2 - 0.15, z); fg.add(pipe);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.012, 0.014, 5, 14), steelF); ring.rotation.x = Math.PI / 2; ring.position.set(x, H + h - 0.15, z); fg.add(ring);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.25, 0.06, 14), mat(0x2a2f33)); hat.position.set(x, H + h - 0.05, z + 0.02); hat.rotation.x = 0.35; fg.add(hat);
    }
    // kıç yüzde basamaklar ve korkuluk boruları
    for (let y = 0.3; y < H - 0.1; y += 0.28) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.025, 0.025), steelF); st.position.set(0, y, rAt(y) * SZ + 0.06); fg.add(st); }
    for (const x of [-0.17, 0.17]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, H - 0.2, 6), steelF); b.position.set(x, H / 2, rAt(H / 2) * SZ + 0.06); b.rotation.x = -0.05; fg.add(b); }
    // düdük
    { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.11, 0.32, 12), mat(0xc9b36b)); w.rotation.x = -Math.PI / 2; w.position.set(0, 2.15, -rAt(2.15) * SZ - 0.16); fg.add(w);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.14), mat(0x2a2f33)); st.position.set(0, 2.15, -rAt(2.15) * SZ - 0.02); fg.add(st); }
    // Azaleasan logosu: beyaz daire + vektör logo (SVG tuvale çizilir)
    const lc = document.createElement('canvas'); lc.width = lc.height = 512; const g = lc.getContext('2d');
    const paintBase = () => { g.clearRect(0, 0, 512, 512); };   // zeminsiz: yalnız A işareti bacanın boyasına basılı
    paintBase();
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 4;
    const img = new Image(); img.onload = () => { paintBase(); const w = 480, h = w * 150 / 240; g.drawImage(img, 256 - w / 2, 256 - h / 2, w, h); lt.needsUpdate = true; };
    img.src = 'img/azaleasan_mark.svg';
    const ly = 1.2, tilt = Math.atan(0.12 * SX / H);
    for (const sx of [-1, 1]) {   // işaret bacanın kavisli yüzüne oturur (düz levha değil)
      const pg = new THREE.PlaneGeometry(1.3, 1.3, 24, 8), P = pg.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const u = P.getX(i), y = ly + P.getY(i), r = rAt(y), z = -sx * u, k = Math.max(0, 1 - (z / (SZ * r)) ** 2);
        P.setXYZ(i, sx * (SX * r * Math.sqrt(k) + 0.012), y, z);
      }
      pg.computeVertexNormals();
      const lg = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: lt, roughness: 0.6, transparent: true, depthWrite: false, side: THREE.DoubleSide })); fg.add(lg);
    }
  }
    // --- Kosterin karakteristik parçaları (referans: klasik Türk kosteri) ---
  const yellow = texMat('paint', 0xeef0ec, 1, 2, { metalness: 0.2 });       // (eski sarı) artık beyaz direk boyası
  const mastRed = texMat('paint', 0x77352b, 1, 2, { metalness: 0.2, roughness: 0.85 });   // soluk, paslı kırmızı (kapaklarla uyumlu)
  const railM = new THREE.MeshStandardMaterial({ color: 0xf4f6f7, roughness: 0.5, metalness: 0.3 });
  const thin = [];   // korkuluk, basamak: gölge haritasında basamaklı leke bırakıyordu
  const bar = (a, b, r, m) => {   // iki nokta arasında silindir
    const d = new THREE.Vector3().subVectors(b, a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m);
    c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); ship.add(c); if (r <= 0.06) thin.push(c); return c;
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
  { const fp = []; for (let i = 0; i <= 12; i++) { const z = -13.4 + (Z_BOW + 0.6 + 13.4) * (i / 12); fp.push([halfBreadth(z, DECK + 1.2) - 0.12, z]); } for (let i = 12; i >= 0; i--) { const z = -13.4 + (Z_BOW + 0.6 + 13.4) * (i / 12); fp.push([-(halfBreadth(z, DECK + 1.2) - 0.12), z]); } rail(fp, DECK + 1.22); }
  // Köşk katları ve kıç trabzanları
  rail([[-2.75, 11.85], [-2.75, 18.95], [-2.26, 18.95]], DECK + 2.17); rail([[-1.54, 18.95], [1.54, 18.95]], DECK + 2.17); rail([[2.26, 18.95], [2.75, 18.95], [2.75, 11.85]], DECK + 2.17);   // arkada kıç iskelesi ağızları açık
  rail([[-1.86, 11.85], [1.86, 11.85]], DECK + 2.17);   // 1. kat ön kenarı (merdiven ağızları açık)
  rail([[-2.55, 14.92], [-2.55, 18.35], [2.55, 18.35], [2.55, 14.92]], DECK + 4.17);   // köprü kanadı boyunca açık: kapının önünden korkuluk geçmez
  rail([[-3.66, 14.92], [-2.55, 14.92]], DECK + 4.21); rail([[3.66, 14.92], [2.55, 14.92]], DECK + 4.21);   // kanadın arka kenarı
  { const w = halfBreadth(21.7, topY(21.7)) - 0.1; rail([[-w, 21.7], [w, 21.7]], topY(21.7) + 0.7, 0.45); }
  // İki ambar arasında vinç köşkü: güverteye oturan gövde, üstünde vinçler ve trabzan; baş ve kıç yanından enine geçilir
  const coam = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.345, 1.8), texMat('paint', 0x84352a, 2, 2, { metalness: 0.3, roughness: 0.7 })); coam.position.set(0, DECK + 0.6725, -2.2); ship.add(coam);   // ambar kapaklarıyla aynı soluk, paslı ton
  rail([[-1.88, -3.03], [1.88, -3.03], [1.88, -1.37], [-1.88, -1.37], [-1.88, -3.03]], DECK + 1.35, 0.45);
  // Köprüüstü: pencerelerin üstünde kırmızı bant, alt katta kırmızı etek
  const redBand = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.28, 3.25), texMat('paint', 0xb0302a, 3, 1)); redBand.position.set(0, DECK + 5.81, 14.6); ship.add(redBand);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(4.66, 0.45, 6.26), texMat('paint', 0xb0302a, 3, 1)); skirt.position.set(0, DECK + 0.22, 15.1); ship.add(skirt);
  let radarSpin = null;
  // Köprüüstü üstünde beyaz kafes A-çerçeve direk (fotoğraftaki gibi): iki bacak, çapraz kafes, radar platformu, sinyal direği
  {
    const L0 = [new THREE.Vector3(-2.2, DECK + 6.0, 13.5), new THREE.Vector3(2.2, DECK + 6.0, 13.5)];
    const T0 = [new THREE.Vector3(-0.55, DECK + 9.0, 14.3), new THREE.Vector3(0.55, DECK + 9.0, 14.3)];
    const B0 = [new THREE.Vector3(-2.2, DECK + 6.0, 15.4), new THREE.Vector3(2.2, DECK + 6.0, 15.4)];
    for (let i = 0; i < 2; i++) { bar(L0[i], T0[i], 0.09, yellow); bar(B0[i], T0[i], 0.07, yellow); }
    for (let k = 1; k <= 4; k++) {        // kafes: bacaklar arası yatay ve çapraz çubuklar
      const u = k / 5, a = L0[0].clone().lerp(T0[0], u), b = L0[1].clone().lerp(T0[1], u);
      bar(a, b, 0.035, yellow);
      if (k < 4) { const a2 = L0[0].clone().lerp(T0[0], (k + 1) / 5), b2 = L0[1].clone().lerp(T0[1], (k + 1) / 5); bar(a, b2, 0.025, yellow); bar(b, a2, 0.025, yellow); }
    }
    const plat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 1.3), yellow); plat.position.set(0, DECK + 9.0, 14.3); ship.add(plat);
    rail([[-0.85, 13.65], [0.85, 13.65], [0.85, 14.95], [-0.85, 14.95], [-0.85, 13.65]], DECK + 9.04, 0.35);
    const radar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.2), mat(0xe9ecee)); radar.position.set(0, DECK + 9.4, 14.3); ship.add(radar); radarSpin = radar;
    const rped = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 8), mat(0xe9ecee)); rped.position.set(0, DECK + 9.2, 14.3); ship.add(rped);
    bar(new THREE.Vector3(0, DECK + 9.0, 14.7), new THREE.Vector3(0, DECK + 11.4, 14.7), 0.05, yellow);          // sinyal direği
    bar(new THREE.Vector3(-0.9, DECK + 10.6, 14.7), new THREE.Vector3(0.9, DECK + 10.6, 14.7), 0.03, yellow);     // seren
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat(0xf4f6f7)); dome.position.set(0.55, DECK + 9.35, 14.85); ship.add(dome);
  }
  // Bumba direkleri (fotoğraftaki gibi): pruvada ve gemi ortasındaki direk köşkünün üstünde iki uzun direk.
  // Alt yarısı kırmızı, üstü beyaz; tepede beyaz başlık ve küçük platform. Her direkte öne ve arkaya yatırılmış iki bumba,
  // topenga telleri, yan çarmıhlar; direk dibinde kırmızı vinç köşkü ve mantar havalandırmalar.
  const hooks = [];
  const wire = new THREE.LineBasicMaterial({ color: 0x2b2b2b });
  const line = (pts) => ship.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
  for (const pz of [-12.4, -2.2]) {
    const y0 = pz === -2.2 ? DECK + 1.35 : DECK, H = DECK + 10.2;
    const base = new THREE.Vector3(0, y0, pz), mid = new THREE.Vector3(0, DECK + 5.4, pz), top = new THREE.Vector3(0, H, pz);
    bar(base, mid, 0.3, mastRed); bar(mid, top, 0.26, yellow);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.34, 0.35, 14), yellow); cap.position.set(0, H + 0.15, pz); ship.add(cap);
    const ring2 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 14), yellow); ring2.position.set(0, DECK + 8.6, pz); ship.add(ring2);
    for (let a = 0; a < 6; a++) { const an = a / 6 * Math.PI * 2; bar(new THREE.Vector3(Math.cos(an) * 0.6, DECK + 8.6, pz + Math.sin(an) * 0.6), new THREE.Vector3(Math.cos(an) * 0.6, DECK + 9.0, pz + Math.sin(an) * 0.6), 0.015, railM); }
    // bumba göbeği (kırmızı çapraz kol) ve vinç köşkü
    bar(new THREE.Vector3(-0.85, DECK + 2.6, pz), new THREE.Vector3(0.85, DECK + 2.6, pz), 0.12, mastRed);
    if (pz !== -2.2) { const wh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.2), mastRed); wh.position.set(0, DECK + 0.5, pz); ship.add(wh); }
    // iki bumba: öne ve arkaya, alçak açıyla yatırılmış
    for (const dir of [-1, 1]) {
      const heel = new THREE.Vector3(dir * 0.35, DECK + 2.6, pz + dir * 0.3), tip = new THREE.Vector3(dir * 0.6, DECK + 3.9, pz + dir * 6.4);
      bar(heel, tip, 0.11, yellow);
      line([top, tip]);                                                        // topenga
      line([new THREE.Vector3(-0.85, DECK + 2.6, pz), tip]);
      const hookY = DECK + 2.2;
      line([tip, new THREE.Vector3(tip.x, hookY, tip.z)]);
      const hook = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.15), mat(0xb0302a)); hook.position.set(tip.x, hookY - 0.12, tip.z); ship.add(hook); hooks.push(hook);
    }
    // yan çarmıhlar
    for (const sx of [-1, 1]) for (const dz of [-1.2, 1.2]) line([new THREE.Vector3(0, DECK + 8.4, pz), new THREE.Vector3(sx * (halfBreadth(pz + dz, DECK) - 0.15), DECK + 0.75, pz + dz)]);
    // mantar havalandırmalar (kırmızı)
    for (const sx of [-1, 1]) {
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.4, 10), mastRed); v.position.set(sx * 1.6, DECK + 0.7 + (pz === -2.2 ? 0.6 : 0), pz + (pz === -2.2 ? 0.62 : 0.9)); ship.add(v);
      const vc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.22, 12), mastRed); vc.position.set(sx * 1.6, DECK + 1.5 + (pz === -2.2 ? 0.6 : 0), pz + (pz === -2.2 ? 0.62 : 0.9)); ship.add(vc);
    }
  }
  // Köşk önünde iki kısa kırmızı direk (kingpost) ve mantar havalandırmalar
  for (const sx of [-1, 1]) {
    bar(new THREE.Vector3(sx * 1.4, DECK, 9.6), new THREE.Vector3(sx * 1.4, DECK + 2.8, 9.6), 0.16, mastRed);
    const vc = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.18, 0.22, 12), mastRed); vc.position.set(sx * 1.4, DECK + 2.9, 9.6); ship.add(vc);
  }
  // (Usturmaça lastikleri kaldırıldı: bu tip kosterlerde bordada lastik olmaz)
  // Kapılar: menteşeden açılan çelik kapılar (mürettebat yaklaşınca açılır). Ana güverte (makine/kuzine),
  // 1. kat (kamaralar), köprüüstü kanadı ve ambar kaportası.
  const DOORS = [], paneM = roomWindowMat(0.1, 0.1, 1.4, true);
  const doorM = texMat('paint', 0x6d7f88, 1, 2, { metalness: 0.3 }), jambM = texMat('paint', 0x4d5a62, 1, 2, { metalness: 0.4 }), dogM = mat(0xb9c0c4), darkIn = new THREE.MeshBasicMaterial({ color: 0x14181b });
  function addDoor(x, y, z, ry, w = 0.8, h = 1.6) {
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(w, h), darkIn); hole.position.set(x, y + h / 2, z); hole.rotation.y = ry; hole.translateZ(0.006); ship.add(hole);
    const piv = new THREE.Group(); piv.position.set(x, y, z); piv.rotation.y = ry; ship.add(piv);
    const hinge = new THREE.Group(); hinge.position.set(-w / 2, 0, 0.012); piv.add(hinge);
    const B = (par, bw, bh, bd, m, bx, by, bz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m); q.position.set(bx, by, bz); par.add(q); return q; };
    // kasa: iki yan, üst, eşik
    for (const sx of [-1, 1]) B(piv, 0.07, h + 0.07, 0.07, jambM, sx * (w / 2 + 0.035), h / 2 + 0.035, 0.02);
    B(piv, w + 0.14, 0.07, 0.07, jambM, 0, h + 0.035, 0.02); B(piv, w, 0.05, 0.08, jambM, 0, 0.025, 0.025);
    // kanat: gövde, içerlek pano kenarı, menteşeler, kilit kolları, tutamak, küçük lomboz
    B(hinge, w - 0.01, h - 0.06, 0.04, doorM, w / 2, h / 2 + 0.02, 0.015);
    for (const sx of [0.07, w - 0.07]) B(hinge, 0.03, h - 0.2, 0.014, jambM, sx, h / 2 + 0.02, 0.04);
    for (const yy of [0.12, h - 0.08]) B(hinge, w - 0.14, 0.03, 0.014, jambM, w / 2, yy, 0.04);
    for (const yy of [h * 0.2, h * 0.8]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 10), dogM); k.position.set(0.012, yy, 0.05); hinge.add(k); }
    for (const yy of [h * 0.24, h * 0.72]) { const k = B(hinge, 0.15, 0.028, 0.03, dogM, w - 0.09, yy, 0.062); k.rotation.z = 0.45; }
    B(hinge, 0.03, 0.17, 0.02, dogM, w - 0.15, h * 0.47, 0.085); for (const e of [-1, 1]) B(hinge, 0.024, 0.02, 0.05, dogM, w - 0.15, h * 0.47 + e * 0.075, 0.06);
    if (h > 1.2) { const rr = 0.095, rim = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.018, 8, 24), dogM); rim.position.set(w / 2, h * 0.76, 0.042); hinge.add(rim);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(rr, 24), paneM); gl.position.set(w / 2, h * 0.76, 0.04); hinge.add(gl); }
    const d = { hinge, at: new THREE.Vector3(x, y, z), open: 0 }; DOORS.push(d); return d;
  }
  // gemilerde köşk kapıları iskele ve sancak yanlarındadır: ana güverte kapıları köşkün yan duvarında
  for (const sx of [-1, 1]) addDoor(sx * 2.32, DECK, 12.6, sx * Math.PI / 2);
  // Pencereler: jeneratör açıkken yanar
  const winMat = roomWindowMat(0.3, 0.225, 2.2);
  Object.defineProperty(winMat, 'emissiveIntensity', { set(v) { roomLit.value = Math.min(1, v / 1.4); }, get() { return roomLit.value; } });
  const addWin = (x, y, z, ry = 0) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45), winMat); w.position.set(x, y, z); w.rotation.y = ry; ship.add(w); };
  const frameM = mat(0x8c969e);
  const addFrame = (x, y, z, ry, w, h) => { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; ship.add(f);   // cam çevresinde kabartma çerçeve, altta damlalık
    const q = (bw, bh, bx, by, bd = 0.05) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), frameM); m.position.set(bx, by, bd / 2 - 0.01); f.add(m); };
    for (const sx of [-1, 1]) q((w - 0.6) / 2 + 0.01, h, sx * (w / 2 - (w - 0.6) / 4), 0); q(w, (h - 0.45) / 2 + 0.01, 0, h / 2 - (h - 0.45) / 4); q(w + 0.06, (h - 0.45) / 2 + 0.01, 0, -h / 2 + (h - 0.45) / 4, 0.08); };
  for (const x of [-1.6, -0.55, 0.55, 1.6]) { addFrame(x, DECK + 3.3, 12.99, Math.PI, 0.72, 0.57); addWin(x, DECK + 3.3, 12.982, Math.PI); }
  for (const x of [-1.6, -0.6, 0.6, 1.6]) { addFrame(x, DECK + 1.5, 11.99, Math.PI, 0.72, 0.57); addWin(x, DECK + 1.5, 11.982, Math.PI); }
  // Yan bordalarda çerçeveli lomboz (alt kat) ve pencere (üst kat)
  const portM = roomWindowMat(0.19, 0.19, 2.0, true); const portSet = { emissiveIntensity: 0 };
  for (const z of [13.6, 14.9, 16.2, 17.5]) for (const sx of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.026, 10, 32), frameM); rim.position.set(sx * 2.315, DECK + 1.3, z); rim.rotation.y = Math.PI / 2; ship.add(rim);
    const g = new THREE.Mesh(new THREE.CircleGeometry(0.19, 32), portM); g.position.set(sx * 2.312, DECK + 1.3, z); g.rotation.y = sx * Math.PI / 2; ship.add(g);
  }
  for (const z of [14.0, 15.8, 17.4]) for (const sx of [-1, 1]) { addFrame(sx * 2.41, DECK + 3.3, z, sx * Math.PI / 2, 0.72, 0.57); addWin(sx * 2.415, DECK + 3.3, z, sx * Math.PI / 2); }
  for (const sx of [-1, 1]) { addFrame(sx * 2.41, DECK + 5.15, 14.5, sx * Math.PI / 2, 0.72, 0.57); addWin(sx * 2.415, DECK + 5.15, 14.5, sx * Math.PI / 2); }
  // Dış merdivenler: ana güverte → 1. kat → 2. kat (iki yanda)
  {
    const stairM = mat(0xdfe3e6);
    const stair = (x, y0, y1, z0, z1) => {
      const n = Math.round((y1 - y0) / 0.25);
      for (let i = 1; i < n; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, Math.min(0.22, Math.abs(z1 - z0) / n * 1.4 + 0.06)), stairM); st.position.set(x, y0 + (y1 - y0) * i / n, z0 + (z1 - z0) * i / n); ship.add(st); thin.push(st); }
      for (const dx of [-0.32, 0.32]) bar(new THREE.Vector3(x + dx, y0, z0), new THREE.Vector3(x + dx, y1, z1), 0.03, railM);
      for (const dx of [-0.32, 0.32]) bar(new THREE.Vector3(x + dx, y0 + 0.8, z0), new THREE.Vector3(x + dx, y1 + 0.8, z1), 0.02, railM);
    };
    // Üst kat: 1. katın önündeki şeritten yana doğru çıkıp köprüüstü kanadının önündeki sahanlığa varır
    // (eski merdiven köprüüstünün ön duvarına dayanıyordu)
    const stairX = (z, x0, x1, y0, y1) => {
      const n = Math.round((y1 - y0) / 0.25);
      for (let i = 1; i < n; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.6), stairM); st.position.set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, z); ship.add(st); thin.push(st); }
      for (const dz of [-0.32, 0.32]) bar(new THREE.Vector3(x0, y0, z + dz), new THREE.Vector3(x1, y1, z + dz), 0.03, railM);
      for (const dz of [-0.32, 0.32]) bar(new THREE.Vector3(x0, y0 + 0.8, z + dz), new THREE.Vector3(x1, y1 + 0.8, z + dz), 0.02, railM);
    };
    for (const sx of [-1, 1]) {
      stair(sx * 2.2, DECK, DECK + 2.17, 10.2, 11.9);
      stairX(12.6, sx * 0.45, sx * 2.9, DECK + 2.17, DECK + 4.17);
      stair(sx * 1.95, DECK, DECK + 1.22, -11.8, -13.25);                 // ana güverteden baş kasaraya
      stair(sx * 1.9, DECK, DECK + 2.17, 20.35, 18.92);           // 1. kat arkasından kıç güverteye
      const land = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.85), mat(0xe9ecee)); land.position.set(sx * 3.05, DECK + 4.15, 12.6); ship.add(land);
    }
  }
  // Can simitleri (turuncu) trabzanlarda
  {
    const ringM = new THREE.MeshStandardMaterial({ color: 0xf06a1c, roughness: 0.6 }), tape = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 });
    for (const [x, y, z, ry] of [[2.78, DECK + 2.55, 17.2, Math.PI / 2], [-2.78, DECK + 2.55, 14.0, Math.PI / 2], [0, DECK + 2.55, 18.98, 0], [3.7, DECK + 4.55, 14.2, Math.PI / 2], [0, DECK + 1.6, -13.3, 0]]) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 20), ringM); r.position.set(x, y, z); r.rotation.y = ry; ship.add(r);
      for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 8, 3, 0.18), tape); t.position.copy(r.position); t.rotation.y = ry; t.rotateZ(k * Math.PI / 2); ship.add(t); }
    }
  }
  // Havalandırma mantarları ve kaz boyunları
  {
    const vm = mat(0xe8ecee);
    for (const [x, z] of [[-2.3, 11.0], [2.3, 11.0]]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 10), vm); pipe.position.set(x, DECK + 0.35, z); ship.add(pipe);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), vm); cap.position.set(x, DECK + 0.72, z); ship.add(cap);
    }
    for (const [x, z] of [[-1.8, 18.5], [1.8, 18.5]]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 8), vm); pipe.position.set(x, DECK + 4.47, z); ship.add(pipe);
      const neck = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.08, 6, 10, Math.PI), vm); neck.position.set(x, DECK + 4.77, z + 0.15); neck.rotation.y = Math.PI / 2; ship.add(neck);
    }
  }
  // Klima dış üniteleri, köprü adı panosu, projektör, kırbaç antenler, sinyal sereni ve flama ipleri
  {
    for (const [x, z] of [[-2.2, 16.6], [2.2, 17.6]]) { const ac = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.3), mat(0xd9dde0)); ac.position.set(x, DECK + 2.45, z); ship.add(ac); const fan = new THREE.Mesh(new THREE.CircleGeometry(0.15, 14), mat(0x3a4046)); fan.position.set(x, DECK + 2.45, z - 0.16); fan.rotation.y = Math.PI; ship.add(fan); }
    const nb = document.createElement('canvas'); nb.width = 512; nb.height = 64; const ng = nb.getContext('2d');
    nameBoard = { canvas: nb, ctx: ng };
    const nbM = new THREE.MeshBasicMaterial({ transparent: true }); nameBoard.mat = nbM;
    const nbMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.3), nbM); nbMesh.position.set(0, DECK + 6.17, 12.7); nbMesh.rotation.y = Math.PI; ship.add(nbMesh);
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.3, 12), mat(0x2b3138)); spot.rotation.x = Math.PI / 2; spot.position.set(1.6, DECK + 6.2, 13.1); ship.add(spot);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12), new THREE.MeshBasicMaterial({ color: 0xeef3ff })); lens.position.set(1.6, DECK + 6.2, 12.94); lens.rotation.y = Math.PI; ship.add(lens);
    const antM = mat(0xeeeeee);
    for (const [x, z, h] of [[-2.2, 15.8, 2.6], [2.2, 15.8, 2.6], [-1.0, 16.0, 1.8]]) bar(new THREE.Vector3(x, DECK + 6.0, z), new THREE.Vector3(x, DECK + 6.0 + h, z), 0.025, antM);
    const domeM = mat(0xf4f4f4);
    for (const x of [-1.4, 1.0]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), domeM); d.position.set(x, DECK + 6.25, 15.9); ship.add(d); }
    bar(new THREE.Vector3(-1.4, DECK + 8.1, 14.4), new THREE.Vector3(1.4, DECK + 8.1, 14.4), 0.04, yellow);
    const hal = new THREE.LineBasicMaterial({ color: 0x333333 });
    for (const sx of [-1, 1]) ship.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(sx * 1.35, DECK + 8.1, 14.4), new THREE.Vector3(sx * 2.2, DECK + 6.0, 13.0)]), hal));
    // Bayrak: gönderden kıça doğru uzanan, rüzgârda dalgalanan bez (gerçek bayrak çizimi, flag-icons MIT)
    const fg = new THREE.PlaneGeometry(1.05, 0.7, 24, 12); fg.translate(0.525, 0, 0);
    flagBase = fg.attributes.position.array.slice();
    const flag = new THREE.Mesh(fg, liteMat({ color: new THREE.Color(0xffffff), side: THREE.DoubleSide })); flagMesh = flag;
    flag.position.set(0, DECK + 2.95, 21.62); flag.rotation.y = -Math.PI / 2; ship.add(flag);
    bar(new THREE.Vector3(0, DECK, 21.6), new THREE.Vector3(0, DECK + 3.3, 21.6), 0.025, antM);
  }
  // ===== Ayrıntı paketi: baş üstü (ırgat, stoperler, zincir, çapalar, fener direği), direk donanımı,
  // köprüüstü (saydam camlar ardında iç mekân, kapılar, pusula güvertesi), kıç (palamar donanımı) =====
  {
    const parts = new Map();   // malzeme → geometri listesi; sonunda her malzeme tek parça olur
    const put = (m, g) => { if (!parts.has(m)) parts.set(m, []); if (kx !== 1) { g.scale(kx, 1, 1); g.computeVertexNormals(); } parts.get(m).push(g.index ? g.toNonIndexed() : g); };
    let kx = 1;
    const BX = (m, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); put(m, g); };
    const CY = (m, r1, r2, len, x, y, z, axis = 'y', seg = 14) => { const g = new THREE.CylinderGeometry(r1, r2, len, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); put(m, g); };
    const TB = (m, a, b, r, seg = 8) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); const c = a.clone().addScaledVector(d, 0.5); g.translate(c.x, c.y, c.z); put(m, g); };
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const FD = DECK + 1.22;
    const steel = mat(0x8c949a), darkS = mat(0x2a2e31), green = texMat('paint', 0x3f5f4c, 1, 1, { metalness: 0.3 }), redP = texMat('paint', 0x77352b, 1, 1, { metalness: 0.2, roughness: 0.85 }),
      blackP = mat(0x17191b), whiteP = texMat('paint', 0xf1f3f2, 1, 1), chainM = new THREE.MeshStandardMaterial({ color: 0x3b3632, roughness: 0.8, metalness: 0.5 }), yellowP = mat(0xd9b23a);

    // --- Irgat (windlass): kaide, iki zincir göbeği (kaplan), fren tamburları ve volanları, ırgat başları, motor ---
    const WZ = -15.0, WK = 0.62; kx = WK;   // dar pruvada iki yanından geçilebilsin diye ince ırgat
    BX(darkS, 2.9, 0.1, 1.0, 0, FD + 0.05, WZ);
    for (const x of [-1.05, 0, 1.05]) BX(green, 0.26, 0.42, 0.75, x, FD + 0.31, WZ);
    CY(steel, 0.08, 0.08, 2.9, 0, FD + 0.55, WZ, 'x');
    BX(green, 0.62, 0.5, 0.62, 0, FD + 0.65, WZ); CY(green, 0.2, 0.2, 0.55, 0, FD + 0.6, WZ + 0.55, 'z'); BX(darkS, 0.2, 0.12, 0.2, 0, FD + 0.96, WZ);
    for (const sx of [-1, 1]) {
      kx = WK; CY(darkS, 0.3, 0.3, 0.2, sx * 0.62, FD + 0.55, WZ, 'x', 16);                         // zincir göbeği
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; BX(darkS, 0.22, 0.07, 0.09, sx * 0.62, FD + 0.55 + Math.sin(a) * 0.31, WZ + Math.cos(a) * 0.31, 0, -a); }
      CY(redP, 0.37, 0.37, 0.13, sx * 0.4, FD + 0.55, WZ, 'x', 18);                        // fren tamburu
      TB(steel, V3(sx * 0.4, FD + 0.55, WZ - 0.42), V3(sx * 0.4, FD + 1.05, WZ - 0.55), 0.03);   // fren mili
      const hw = new THREE.TorusGeometry(0.15, 0.025, 6, 16); hw.rotateX(Math.PI / 2); hw.scale(1 / WK, 1, 1); hw.translate(sx * 0.4, FD + 1.07, WZ - 0.56); put(redP, hw);   // volan
      CY(steel, 0.2, 0.25, 0.36, sx * 1.33, FD + 0.55, WZ, 'x', 14);                       // ırgat başı
      CY(darkS, 0.15, 0.15, 0.06, sx * 0.62, FD + 0.03, WZ + 0.5, 'y', 14);                // zincir borusu (zincirlik)
      // stoper (guillotine) ve güverte zincir borusu
      kx = 1; const HZ = -18.75, HX = sx * 1.12;
      BX(darkS, 0.32, 0.18, 0.7, sx * 0.86, FD + 0.09, -17.55, sx * -0.13);
      BX(redP, 0.42, 0.06, 0.1, sx * 0.86, FD + 0.24, -17.4, sx * -0.13);
      const ring = new THREE.TorusGeometry(0.22, 0.06, 8, 18); ring.rotateX(Math.PI / 2); ring.translate(HX, FD + 0.04, HZ); put(darkS, ring);
      CY(blackP, 0.17, 0.17, 0.02, HX, FD + 0.03, HZ, 'y', 16);
      // babalar ve kapalı loçalar
      for (const [bx, bz] of [[sx * 1.7, -14.3], [sx * 1.05, -19.55]]) for (const dz of [-0.17, 0.17]) CY(blackP, 0.1, 0.12, 0.34, bx, FD + 0.17, bz + dz, 'y', 12);
      BX(blackP, 0.06, 0.24, 0.42, sx * (halfBreadth(-14.3, FD) - 0.16), FD + 0.32, -14.3);
      // bordadaki loça (hawse) çerçevesi
      const hz = -17.6, hx = halfBreadth(hz, DECK + 0.3), sl = Math.atan2(halfBreadth(hz - 0.5, DECK + 0.3) - halfBreadth(hz + 0.5, DECK + 0.3), -1);
      const lip = new THREE.TorusGeometry(0.27, 0.06, 8, 20); lip.rotateY(sx * (Math.PI / 2 - sl)); lip.translate(sx * (hx + 0.03), DECK + 0.3, hz); put(darkS, lip);
      const hole = new THREE.CircleGeometry(0.22, 18); hole.rotateY(sx * (Math.PI / 2 - sl)); hole.translate(sx * (hx + 0.02), DECK + 0.3, hz); put(blackP, hole);
    }
    // İskele çapası loçasında (yuvasında): gövde, taç, iki tırnak
    {
      const hz = -17.6, hx = halfBreadth(hz, DECK - 0.3), sl = Math.atan2(halfBreadth(hz - 0.5, DECK - 0.3) - halfBreadth(hz + 0.5, DECK - 0.3), -1), ry = -(Math.PI / 2 - sl);
      const ag = new THREE.Group(); ag.position.set(-(hx + 0.1), DECK - 0.05, hz); ag.rotation.y = ry; ship.add(ag);
      const am = blackP, add = (g, x, y, z, rz = 0) => { const m = new THREE.Mesh(g, am); m.position.set(x, y, z); m.rotation.z = rz; ag.add(m); };
      add(new THREE.BoxGeometry(0.13, 0.85, 0.1), 0, 0, 0);
      add(new THREE.BoxGeometry(0.5, 0.14, 0.14), 0, -0.45, 0);
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.16, 0.38, 0.12), sx * 0.24, -0.33, 0.05, sx * 0.45);
      add(new THREE.TorusGeometry(0.06, 0.02, 6, 10), 0, 0.46, 0);
    }
    // Fener direği (pruvada): demir feneri, demirli gemi işareti (siyah top), çan
    {
      const pz = -19.95;
      TB(whiteP, V3(0, FD, pz), V3(0, FD + 3.0, pz), 0.07, 10);
      TB(whiteP, V3(-0.45, FD + 2.55, pz), V3(0.45, FD + 2.55, pz), 0.035);
      CY(darkS, 0.07, 0.07, 0.18, 0, FD + 3.1, pz);
      const anc = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff6dc })); anc.position.set(0, FD + 3.25, pz); ship.add(anc); navLights.push(anc);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), blackP); ball.position.set(0, FD + 2.1, pz - 0.45); ship.add(ball);
      ship.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(0, FD + 3.0, pz), V3(0, FD + 2.36, pz - 0.45)]), new THREE.LineBasicMaterial({ color: 0x222222 })));
      const bell = new THREE.CylinderGeometry(0.08, 0.15, 0.22, 14, 1, true); bell.translate(0.13, FD + 1.3, pz); put(yellowP, bell);
    }

    // --- Demir zinciri: sancak ırgatından stopere, güverte borusundan aşağı, bordadaki loçadan denize ---
    {
      const pts = [];
      const deckRun = sx => [V3(sx * 0.62 * WK, FD + 0.24, WZ - 0.3), V3(sx * 0.62 * WK, FD + 0.08, WZ - 0.7), V3(sx * 0.62, FD + 0.08, WZ - 1.7), V3(sx * 0.86, FD + 0.12, -17.55), V3(sx * 1.12, FD + 0.06, -18.65)];
      const links = [];
      const addRun = (P, spacing = 0.13) => {
        const curve = new THREE.CatmullRomCurve3(P, false, 'centripetal'), n = Math.max(2, Math.round(curve.getLength() / spacing));
        for (let i = 0; i < n; i++) { const a = curve.getPointAt(i / n), b = curve.getPointAt(Math.min(1, (i + 1) / n)); links.push([a, b, i % 2]); }
      };
      addRun(deckRun(1)); addRun(deckRun(-1));
      const hz = -17.6, hx = halfBreadth(hz, DECK + 0.3) + 0.06;
      // denize: loçadan önce dik, sonra ileri doğru açılarak (zincir gergin, gemi demirde) suya girer, su altında devam eder
      addRun([V3(hx, DECK + 0.25, hz), V3(hx + 0.25, DECK - 0.6, hz - 0.5), V3(hx + 0.75, 0.6, hz - 2.0), V3(hx + 1.3, -0.2, hz - 4.2), V3(hx + 1.9, -1.6, hz - 7.0), V3(hx + 2.4, -3.2, hz - 9.5)]);
      const lg = new THREE.TorusGeometry(0.055, 0.02, 5, 10); lg.scale(1, 1.55, 1);
      const im = new THREE.InstancedMesh(lg, chainM, links.length), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), up = V3(0, 1, 0);
      links.forEach(([a, b, odd], i) => {
        const d = b.clone().sub(a); if (d.lengthSq() < 1e-6) d.set(0, 0, -1); d.normalize();
        q.setFromUnitVectors(up, d); if (odd) q.multiply(q2.setFromAxisAngle(up, Math.PI / 2));
        M4.compose(a.clone().lerp(b, 0.5), q, V3(1, 1, 1)); im.setMatrixAt(i, M4);
      });
      im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; ship.add(im);
    }

    // --- Direk donanımı: tırmanma basamakları, makaralar, yük projektörleri, direk fenerleri, vinçler ---
    for (const pz of [-12.4, -2.2]) {
      const H = DECK + 10.2, y0 = pz === -2.2 ? DECK + 1.35 : DECK + 1.0;
      for (let y = y0 + 0.35; y < H - 0.4; y += 0.32) BX(steel, 0.26, 0.03, 0.03, 0, y, pz + 0.33);                    // basamaklar (kıç yüzde)
      TB(steel, V3(-0.13, y0 + 0.3, pz + 0.3), V3(-0.13, H - 0.4, pz + 0.3), 0.012); TB(steel, V3(0.13, y0 + 0.3, pz + 0.3), V3(0.13, H - 0.4, pz + 0.3), 0.012);
      for (const dz of [-0.3, 0.3]) { BX(darkS, 0.14, 0.2, 0.08, 0, H - 0.25, pz + dz); BX(darkS, 0.13, 0.18, 0.08, 0, DECK + 2.95, pz + dz * 1.4); }   // makaralar
      for (const dz of [-1, 1]) {
        BX(darkS, 0.22, 0.16, 0.2, 0, DECK + 7.9, pz + dz * 0.32, 0, dz * 0.5);                                       // yük projektörü
        const tipZ = pz + dz * 6.4; BX(darkS, 0.13, 0.18, 0.08, dz > 0 ? 0.6 : -0.6, DECK + 3.75, tipZ);              // bumba ucu makarası
        CY(steel, 0.09, 0.09, 0.22, dz > 0 ? 0.35 : -0.35, DECK + 2.6, pz + dz * 0.3, 'x', 10);                      // bumba ayağı (kaz boynu)
      }
      BX(whiteP, 0.16, 0.2, 0.12, 0, H - 1.25, pz - 0.3);                                                             // direk feneri
      // kargo vinçleri (iki adet): tambur + tel + motor
      const wy = pz === -2.2 ? DECK + 1.35 : DECK + 1.0, wz = pz === -2.2 ? [pz - 0.58, pz + 0.58] : [pz + 0.05];
      for (const z of wz) for (const sx of [-1, 1]) {
        const x = sx * (pz === -2.2 ? 0.85 : 0.5);
        BX(darkS, 0.62, 0.08, 0.42, x, wy + 0.04, z);
        CY(redP, 0.15, 0.15, 0.34, x, wy + 0.27, z, 'x', 14); CY(darkS, 0.2, 0.2, 0.04, x - 0.19, wy + 0.27, z, 'x', 14); CY(darkS, 0.2, 0.2, 0.04, x + 0.19, wy + 0.27, z, 'x', 14);
        BX(green, 0.26, 0.26, 0.3, x + sx * 0.38, wy + 0.2, z);
      }
    }

    // --- Köprüüstü: camların ardında iç mekân (konsol, dümen, radar ekranları, koltuklar), kapılar, pusula güvertesi ---
    {
      const iy = DECK + 4.1, z0 = 13.02, z1 = 14.1;
      BX(mat(0x3d4448), 4.7, 0.04, z1 - z0, 0, iy + 0.02, (z0 + z1) / 2);                       // zemin
      BX(mat(0x6e767b), 4.7, 1.8, 0.04, 0, iy + 0.9, z1 - 0.02);                                // arka duvar (iç)
      BX(mat(0xd8dbd8), 4.7, 0.04, z1 - z0, 0, iy + 1.78, (z0 + z1) / 2);                       // tavan (iç)
      for (const sx of [-1, 1]) BX(white, 0.06, 1.8, z1 - z0, sx * 2.37, iy + 0.9, (z0 + z1) / 2);   // yan duvarlar
      BX(mat(0x4a5258), 4.4, 0.95, 0.42, 0, iy + 0.48, z0 + 0.28);                             // seyir konsolu
      BX(mat(0x23282c), 4.4, 0.05, 0.46, 0, iy + 0.97, z0 + 0.3, 0, -0.25);
      const scr = new THREE.MeshBasicMaterial({ color: 0x1f6f5c }), scr2 = new THREE.MeshBasicMaterial({ color: 0x23466e });
      for (const [x, m] of [[-1.5, scr], [-0.6, scr2], [0.9, scr], [1.7, scr2]]) { const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), m); sc.position.set(x, iy + 1.1, z0 + 0.45); sc.rotation.set(-0.35, Math.PI, 0, 'YXZ'); ship.add(sc); }
      CY(mat(0x23282c), 0.12, 0.16, 0.9, 0.15, iy + 0.45, z0 + 0.75);                         // dümen kolonu
      const wheel = new THREE.TorusGeometry(0.2, 0.025, 6, 18); wheel.translate(0.15, iy + 0.95, z0 + 0.62); put(mat(0x6b4a2e), wheel);
      for (const x of [-1.2, 1.3]) { CY(mat(0x2a2f33), 0.05, 0.05, 0.55, x, iy + 0.28, z0 + 0.85); BX(mat(0x2a2f33), 0.45, 0.1, 0.45, x, iy + 0.6, z0 + 0.85); BX(mat(0x2a2f33), 0.45, 0.5, 0.08, x, iy + 0.88, z0 + 1.06); }
      for (const sx of [-1, 1]) {                                                                // köprüüstü yan kapıları
        for (let k = 0; k < 4; k++) BX(white, 0.05, 0.85, 0.05, sx * 3.68, DECK + 4.65, 13.0 + k * 0.6);   // kanat duvarı dikmeleri
      }
      for (let i = 0; i < 5; i++) { const a = V3(-1.92 + i * 0.96, DECK + 5.0, 12.84), b = a.clone().add(V3(0.32, 0.5, 0.12)); TB(blackP, a, b, 0.012, 5); }   // silecekler
      // pusula güvertesi: trabzan, manyetik pusula, düdük
      rail([[-2.5, 12.85], [2.5, 12.85], [2.5, 16.15], [-2.5, 16.15], [-2.5, 12.85]], DECK + 6.01, 0.5);
      CY(whiteP, 0.16, 0.2, 0.6, 0.4, DECK + 6.31, 16.0); const dome = new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2); dome.translate(0.4, DECK + 6.61, 16.0); put(mat(0x9fb3c2), dome);
      CY(yellowP, 0.03, 0.12, 0.38, 0, DECK + 7.2, 13.75, 'z', 12);
      const spot2 = new THREE.CylinderGeometry(0.13, 0.18, 0.3, 12); spot2.rotateX(Math.PI / 2); spot2.translate(-1.6, DECK + 6.2, 13.1); put(mat(0x2b3138), spot2);
    }

    // --- Kıç: palamar donanımı (babalar, makaralı loçalar, palamar ırgatı, halat kangalları), kıç trabzan dikmeleri ---
    {
      const ty = DECK + 0.02, tr = topY(21.2);   // güverte düz; küpeşte kıçta yükselir
      for (const sx of [-1, 1]) {
        for (const dz of [-0.17, 0.17]) CY(blackP, 0.1, 0.12, 0.34, sx * 2.6, ty + 0.17, 21.2 + dz, 'y', 12);
        const hb = halfBreadth(21.7, tr) - 0.12;
        BX(blackP, 0.42, 0.2, 0.08, sx * (hb - 0.3), tr + 0.75, 21.78); CY(steel, 0.06, 0.06, 0.36, sx * (hb - 0.3), tr + 0.75, 21.78, 'x', 10);   // makaralı loça
        const coil = new THREE.TorusGeometry(0.26, 0.07, 6, 16); coil.rotateX(Math.PI / 2); coil.translate(sx * 1.25, ty + 0.07, 21.15); put(mat(0xb79a6a), coil);
        const coil2 = new THREE.TorusGeometry(0.18, 0.06, 6, 14); coil2.rotateX(Math.PI / 2); coil2.translate(sx * 1.25, ty + 0.17, 21.15); put(mat(0xb79a6a), coil2);
      }
      // köşk arkasında palamar ırgatı (çift tamburlu)
      BX(darkS, 1.5, 0.08, 0.5, 0, ty + 0.04, 21.15);
      CY(redP, 0.17, 0.17, 0.5, -0.38, ty + 0.3, 21.15, 'x'); CY(redP, 0.17, 0.17, 0.5, 0.38, ty + 0.3, 21.15, 'x');
      BX(green, 0.3, 0.32, 0.36, 0, ty + 0.24, 21.15);
      for (const sx of [-1, 1]) CY(steel, 0.12, 0.15, 0.24, sx * 0.78, ty + 0.3, 21.15, 'x');
    }

    // Kapılar: 1. kat (kamaralar), köprüüstü kanadı, ambar kaportası
    for (const sx of [-1, 1]) {
      addDoor(sx * 2.41, DECK + 2.17, 13.3, sx * Math.PI / 2, 0.6, 1.45);   // 1. kat kapısı yan duvarda
      addDoor(sx * 2.41, DECK + 4.12, 13.6, sx * Math.PI / 2, 0.62, 1.45);
      addDoor(sx * 1.15, DECK, -13.13, 0, 0.6, 0.95);    // baş kasara kapısı (ambar ve baş depoya iniş)
    }
    for (const [m, list] of parts) ship.add(new THREE.Mesh(mergeGeometries(list), m));
  }
  // iPhone'da nokta ışık, gölge alan yüzeyleri karartıyor: güverte lambası ışık değil, parlayan bir hale
  const deckLamp = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffc861, transparent: true, opacity: 0, depthWrite: false }));
  deckLamp.position.set(0, DECK + 2.6, 11); deckLamp.intensity = 0; ship.add(deckLamp);
  const mastLight = new THREE.Mesh(new THREE.SphereGeometry(0.18), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  mastLight.position.set(0, DECK + 8.4, -12.6); ship.add(mastLight);
  // Babalar (palamar bağlama) ve palamar halkaları
  {
    const bm = mat(0x22282e), rope = new THREE.MeshStandardMaterial({ color: 0xb79a6a, roughness: 1 });
    for (const z of [-3.4, -1, 9.2]) for (const sx of [-1, 1]) {
      const x = sx * (halfBreadth(z, DECK) - 0.15);   // bordanın içinde kalsın
      for (const dz of [-0.22, 0.22]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.38, 10), bm); b.position.set(x, DECK + 0.19, z + dz); ship.add(b); }
    }
    for (const [x, z] of [[-1.15, -10.95]]) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 6, 16), rope); c.rotation.x = Math.PI / 2; c.position.set(x, DECK + 0.1, z); ship.add(c); }
  }
  // Köprüüstü kanatları, ön camlar, seyir fenerleri (iskele kırmızı, sancak yeşil)
  {
    // (eski koyu cam bandı kaldırıldı: köprüüstü camlarının önünde siyah şerit gibi görünüyordu)
    const wing = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.12, 1.6), white); wing.position.set(0, DECK + 4.15, 13.6); ship.add(wing);
    const lamp = (x, c) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: c })); l.position.set(x, DECK + 4.4, 13.3); ship.add(l); return l; };
    navLights.push(lamp(-3.55, 0xff3b30), lamp(3.55, 0x34c759));
    // Trabzanlar: köprü kanadı ve üst güverte kenarı
    const railM = new THREE.LineBasicMaterial({ color: 0xdfe6ea });
    const railBox = (w, d, y, z) => {
      const pts = [[-w, -d], [w, -d], [w, d], [-w, d], [-w, -d]].map(([x, zz]) => new THREE.Vector3(x, y, z + zz));
      ship.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), railM));
      const pts2 = pts.map(v => v.clone().setY(y - 0.3)); ship.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts2), railM));
    };
    // (kanadın ön kenarındaki eski ince korkuluk çizgileri kaldırıldı: merdiven sahanlığını kapatıyordu)
    // Dış merdiven (iskele tarafı)
    // Filika (kapalı, turuncu) ve mataforalar — sancak tarafı
    const boat = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 2.4, 4, 12), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6 }));
    boat.rotation.x = Math.PI / 2; boat.scale.set(1, 1, 0.75); boat.position.set(3.6, DECK + 2.9, 16.2); ship.add(boat);
    for (const z of [15.0, 17.4]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.12), mat(0x8e9aa3)); d.position.set(3.2, DECK + 3.3, z); ship.add(d); }
    // Can salları (beyaz kapsüller)
    // Can salları (gerçekçi): beyaz cam elyaf kapsül (ortada birleşim bandı, uçlarda kapak ve tahliye delikleri),
    // turuncu bağlama kayışları, eğik çelik beşik (denize doğru kayar), hidrostatik bırakma aparatı ve boza halatı, etiket
    for (const z of [13.7, 14.75]) {
      const rg = new THREE.Group(); rg.position.set(-3.05, DECK + 2.24, z); rg.rotation.z = -0.12; ship.add(rg);
      const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.62, 6, 16), mat(0xf3f3ef)); shell.rotation.z = Math.PI / 2; shell.position.y = 0.22; rg.add(shell);
      const seam = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.02, 6, 20), mat(0xdedfda)); seam.rotation.y = Math.PI / 2; seam.position.y = 0.22; rg.add(seam);
      for (const sx of [-0.32, 0.32]) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.012, 6, 20), mat(0xe6e6e1)); rib.rotation.y = Math.PI / 2; rib.position.set(sx, 0.22, 0); rg.add(rib); }
      for (const sx of [-0.16, 0.16]) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.018, 4, 20, Math.PI * 1.15), mat(0xe8701a)); st.rotation.set(0, Math.PI / 2, -Math.PI * 0.07); st.position.set(sx, 0.22, 0); rg.add(st); }
      // beşik: iki eyer + iki ray + ayaklar
      for (const sx of [-0.26, 0.26]) { const sad = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 4, 12, Math.PI * 0.55), mat(0x8c949a)); sad.rotation.set(0, Math.PI / 2, Math.PI * 1.22); sad.position.set(sx, 0.22, 0); rg.add(sad); }
      for (const dz of [-0.17, 0.17]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.04), mat(0x8c949a)); r.position.set(0, 0.0, dz); rg.add(r); }
      for (const [x, dz] of [[-0.38, -0.17], [-0.38, 0.17], [0.38, -0.17], [0.38, 0.17]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.04), mat(0x8c949a)); l.position.set(x, -0.06, dz); rg.add(l); }
      // hidrostatik bırakma aparatı ve boza halatı
      const hru = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.06), mat(0x1d2226)); hru.position.set(0.44, 0.05, 0.12); rg.add(hru);
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.2), mat(0xd9302a)); tag.position.set(-0.53, 0.22, 0); rg.add(tag);
      ship.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2.62, DECK + 2.32, z + 0.12), new THREE.Vector3(-2.75, DECK + 2.2, z + 0.12), new THREE.Vector3(-2.68, DECK + 2.17, z + 0.2)]), new THREE.LineBasicMaterial({ color: 0xd8c9a0 })));
      // etiket: "LIFERAFT 6P"
      const lc = document.createElement('canvas'); lc.width = 256; lc.height = 48; const lx = lc.getContext('2d'); lx.fillStyle = '#f3f3ef'; lx.fillRect(0, 0, 256, 48); lx.fillStyle = '#c62b22'; lx.font = '700 30px Helvetica, Arial, sans-serif'; lx.textAlign = 'center'; lx.fillText('LIFERAFT 6P', 128, 34);
      const tx = new THREE.CanvasTexture(lc); tx.colorSpace = THREE.SRGBColorSpace;
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.08), new THREE.MeshBasicMaterial({ map: tx })); lab.position.set(0, 0.22, -0.265); lab.rotation.y = Math.PI; rg.add(lab);
    }
    // Pruva direğinde çapraz seren ve fener
  }
  // Pruvada gemi adı (oyuncunun verdiği ad)
  const nameMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  {
    // Ad şeridi gövdenin kavisini izler (düz levha kavisli pruvada gövdenin içine giriyordu)
    for (const sx of [-1, 1]) {
      const nz = -14.6, ny = DECK + 0.5, W = 3.4, H = 0.52, N = 32;
      const g = new THREE.PlaneGeometry(W, H, N, 2), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const u = P.getX(i), v = P.getY(i);                 // u: -W/2..W/2 (metin soldan sağa)
        const z = nz + (sx > 0 ? -u : u), y = ny + v;        // sancakta baş sağda, iskelede baş solda
        P.setXYZ(i, sx * (halfBreadth(z, y) + 0.05), y, z);
      }
      g.computeVertexNormals();
      const pl = new THREE.Mesh(g, nameMat); pl.renderOrder = 2; ship.add(pl);
    }
  }
  const sternMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  { const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), sternMat); pl.position.set(0, DECK - 0.2, Z_STERN + 0.02); ship.add(pl); }
  let nameShown = '';
  function setName(name, flag = 'TR', imo = '', lang = 'tr') {
    const key = name + flag + imo + lang; if (key === nameShown) return; nameShown = key;
    const c = document.createElement('canvas'); c.width = 512; c.height = 88;
    const x = c.getContext('2d'); x.fillStyle = '#e9eef3'; x.font = '700 58px -apple-system, Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(String(name).toLocaleUpperCase('tr-TR'), 256, 46);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (nameMat.map) nameMat.map.dispose(); nameMat.map = t; nameMat.needsUpdate = true;
    const c2 = document.createElement('canvas'); c2.width = 512; c2.height = 144;
    const y2 = c2.getContext('2d'); y2.fillStyle = '#e9eef3'; y2.textAlign = 'center'; y2.textBaseline = 'middle';
    // Kıç aynası (fotoğraftaki gibi): üstte küçük IMO, ortada ad, altta bağlama limanı
    y2.font = '600 20px -apple-system, Inter, sans-serif'; y2.fillText(imo ? 'IMO ' + imo : '', 256, 16);
    y2.font = '700 54px -apple-system, Inter, sans-serif'; y2.fillText(String(name).toLocaleUpperCase('tr-TR'), 256, 64);
    y2.font = '700 32px -apple-system, Inter, sans-serif'; y2.fillText(String(lang).toLocaleUpperCase('tr-TR'), 256, 116);
    const t2 = new THREE.CanvasTexture(c2); t2.colorSpace = THREE.SRGBColorSpace;
    if (sternMat.map) sternMat.map.dispose(); sternMat.map = t2; sternMat.needsUpdate = true;
    // bayrak (seçilen ülke) ve köşk önündeki IMO levhası
    { const code = String(flag || 'TR').toLowerCase(), img = new Image();
      img.onload = () => {
        const fc = document.createElement('canvas'); fc.width = 384; fc.height = 256; const fx = fc.getContext('2d');
        fx.drawImage(img, 0, 0, 384, 256);
        // kumaş dokusu: ince yatay iplik izi ve kenarda hafif kir
        fx.globalAlpha = 0.06; fx.fillStyle = '#000'; for (let y = 0; y < 256; y += 3) fx.fillRect(0, y, 384, 1);
        fx.globalAlpha = 1; const gr = fx.createLinearGradient(0, 0, 384, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.85, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,30,20,0.18)'); fx.fillStyle = gr; fx.fillRect(0, 0, 384, 256);
        const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 4;
        if (flagMesh.material.map) flagMesh.material.map.dispose();
        flagMesh.material.map = ft; flagMesh.material.needsUpdate = true;
      };
      img.src = `img/flags/${code}.svg`; }
    { const ic = document.createElement('canvas'); ic.width = 256; ic.height = 48; const ix = ic.getContext('2d'); ix.fillStyle = '#f2f4f5'; ix.fillRect(0, 0, 256, 48); ix.fillStyle = '#1b2a3a';
      ix.font = '700 30px -apple-system, Inter, sans-serif'; ix.textAlign = 'center'; ix.textBaseline = 'middle'; ix.fillText(imo ? 'IMO ' + imo : '', 128, 26);
      const it = new THREE.CanvasTexture(ic); it.colorSpace = THREE.SRGBColorSpace; imoPlate.material.map = it; imoPlate.material.needsUpdate = true; }
    if (nameBoard) {
      const g = nameBoard.ctx; g.clearRect(0, 0, 512, 64); g.fillStyle = '#f2f4f5'; g.fillRect(0, 0, 512, 64);
      g.strokeStyle = '#9aa6ae'; g.lineWidth = 3; g.strokeRect(2, 2, 508, 60);
      g.fillStyle = '#1b2a3a'; g.font = '700 40px -apple-system, Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(name).toLocaleUpperCase('tr-TR'), 256, 34);
      const t3 = new THREE.CanvasTexture(nameBoard.canvas); t3.colorSpace = THREE.SRGBColorSpace;
      if (nameBoard.mat.map) nameBoard.mat.map.dispose(); nameBoard.mat.map = t3; nameBoard.mat.needsUpdate = true;
    }
  }

  // Baca dumanı (jeneratör)
  const smoke = [];
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0x8a9298, transparent: true, opacity: 0.0, depthWrite: false });
  for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), smokeMat.clone()); p.userData.t = i / 8; ship.add(p); smoke.push(p); }

  // ---------- İş görselleri ----------
  const props = {};
  // Yağmur brandası + variller
  props.rain = new THREE.Group();
  props.rain.position.set(0, 0.12, 1.4);   // yeni kapak paneli üstü (kuşaklar dahil) biraz daha yüksek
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
  // Catch & Capital oltacısı: karbon kamış (mantar sap, makara), misina suya iner; ara ara balık çeker, kovaya atar
  const rodG = new THREE.Group();
  const along = (r0, r1, z0, z1, color, seg = 6) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, z1 - z0, seg), mat(color)); m.rotation.x = Math.PI / 2; m.position.z = (z0 + z1) / 2; rodG.add(m); return m; };
  along(0.009, 0.004, -0.35, 3.1, 0x1a1c1e);           // kamış
  along(0.011, 0.011, -0.33, 0.1, 0x5a3b1e, 8);         // mantar sap
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10), mat(0x9aa2a8)); r.rotation.z = Math.PI / 2; r.position.set(0, -0.05, 0.02); rodG.add(r); } // makara
  for (const z of [0.6, 1.3, 2.0, 2.6]) { const k = new THREE.Mesh(new THREE.TorusGeometry(0.014 - z * 0.002, 0.003, 4, 8), mat(0x9aa2a8)); k.position.set(0, -0.016, z); rodG.add(k); } // halkalar
  props.rod = rodG; props.fish.add(rodG);
  props.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xe6eef2, transparent: true, opacity: 0.7 }));
  props.line.frustumCulled = false; props.fish.add(props.line);
  { const fg2 = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0xb9c6ce)); b.scale.set(0.6, 0.8, 1.6); fg2.add(b);
    const tl = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.08, 4), mat(0x8e9ca6)); tl.rotation.x = -Math.PI / 2; tl.position.z = -0.12; fg2.add(tl);
    fg2.visible = false; props.catchFish = fg2; props.fish.add(fg2); }
  props.fishT = { st: 'fish', next: 25, ct: 0 };
  props.fish.visible = false; ship.add(props.fish);
  props.bucket = new THREE.Group(); props.bucket.position.set(-2.62, DECK, 6.45); props.bucket.visible = false; ship.add(props.bucket);
  // Catch & Capital olta takımı ve balık kovası (Sketchfab, FrodoUndead, CC BY 4.0)
  {
    const gl = new GLTFLoader(), fit = (o, h) => { const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3()); const k = h / Math.max(sz.x, sz.y, sz.z); o.scale.setScalar(k); const b2 = new THREE.Box3().setFromObject(o); o.position.y -= b2.min.y; const c = b2.getCenter(new THREE.Vector3()); o.position.x -= c.x; o.position.z -= c.z; };
    const prep = o => o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    gl.load('models/props/bucket_fish.glb', g => { const o = g.scene; fit(o, 0.36); prep(o); const w = new THREE.Group(); w.add(o); props.bucket.add(w); applyGfx(props.bucket); }, undefined, () => {});
    gl.load('models/props/tackle.glb', g => { const o = g.scene; fit(o, 0.5); prep(o); const w = new THREE.Group(); w.add(o); w.position.set(-2.6, DECK, 4.55); w.rotation.y = 0.6; props.fish.add(w); applyGfx(props.fish); }, undefined, () => {});
  }
  // Makine dairesinde iş: kapı önünde alet çantası + kıvılcım ışığı
  props.gen = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.4), mat(0xc8643b)); box.position.set(2.4, DECK + 0.18, 11.2); props.gen.add(box);
  props.spark = new THREE.Object3D(); props.spark.intensity = 0; props.spark.position.set(1.6, DECK + 1.2, 12.3); props.gen.add(props.spark);
  props.gen.visible = false; ship.add(props.gen);

  applySky('day');

  // ---------- Catch & Capital gökyüzü ve okyanusu ----------
  sea.visible = false; farSea.visible = false;
  const ccSky = createSkyLayers(scene, renderer, sky);
  const waterN = new THREE.TextureLoader().load('tex/water_n.jpg'); waterN.wrapS = waterN.wrapT = THREE.RepeatWrapping;
  const ocean = createOcean(scene, ccSky, waterN, { grid: 130, size: 800 });
  ocean.setWaves(-0.6, 0.6); let seaF = -0.6, seaTarget = -0.6, seaState = 'calm';
  const SEA_F = { calm: -0.62, light: 0.5, moderate: 1.9, storm: 4.4 };
  ocean.setHulls([{ x: 0, z: -0.75, head: Math.PI, L: 41.8, beam: 6.3, foam: 1 }]);
  // Işık durumu (ruh hâli + hava) yumuşak geçişle; gökyüzü katmanlarına ve okyanusa verilir
  const LT = { sun: new THREE.Vector3(-0.5, 0.62, 0.42).normalize(), day: 1, dusk: 0, night: 0, storm: 0 };
  const ccFog = { color: new THREE.Color(0x9fb6c6), density: 0.0011 };
  let ccSetT = 0;

  // Cihaz öz-testi: yansıma ortamı (PMREM) ve gölge haritası bu GPU'da gerçekten çalışıyor mu?
  // Çalışmıyorsa yüzeyler kararır (koyu boyalar simsiyah görünür). O zaman ortam yerine ışıklar güçlenir,
  // gölgeler kapanır. Sonuçlar Ayarlar > Tanılama'ya yazılır.
  let envComp = 1;
  // (Cihaz öz-testi kaldırıldı: açılışı yavaşlatıyordu; ortam ve gölge cihazda çalışıyor.)

  // Grafik kalitesi: high = tüm malzemeler; mid = normal haritası ve özel shader olmadan Standard;
  // low = Lambert (en sade). Işık saçan (emissive) ve iskeletli malzemelere dokunulmaz.
  const convCache = new Map();
  // Orta: three.js ışık kodunu kullanmadan, normalden güneş + gök ışığını kendimiz hesaplarız (bazı iPhone'larda
  // yerleşik ışık hesabı belirli yüzeyleri karartıyor). Işık değerleri her karede ruh hâline göre güncellenir.
  const liteU = { uSunDir: { value: new THREE.Vector3(-0.5, 0.62, 0.42).normalize() }, uSun: { value: new THREE.Color(0.45, 0.43, 0.4) },
    uAmb: { value: new THREE.Color(0.5, 0.52, 0.55) }, uSky: { value: new THREE.Color(0.12, 0.13, 0.15) }, ...mkShadeU() };
  // Odalar için ayrı ışık: tavan lambaları (jeneratör açıkken) + pencerelerden gün ışığı; kapalıyken kırmızı acil ışığı
  const roomU = { uSunDir: { value: new THREE.Vector3(0.25, 0.9, 0.35).normalize() }, uSun: { value: new THREE.Color(0.5, 0.48, 0.44) },
    uAmb: { value: new THREE.Color(0.55, 0.55, 0.56) }, uSky: { value: new THREE.Color(0.1, 0.1, 0.11) }, ...mkShadeU() };
  function liteMat(base, flat, orig = null, U = null, det = null, batch = false) {
    const m = new THREE.MeshBasicMaterial({ ...base, toneMapped: false, color: flat ? new THREE.Color(0x0f3a57) : base.color });
    const shd = !flat && gfx === 'high';      // yumuşak gölge yalnız Yüksek ayarda
    const ob = orig && orig.onBeforeCompile, ok = orig && orig.customProgramCacheKey ? orig.customProgramCacheKey() : '';
    m.onBeforeCompile = sh => {
      if (ob) ob(sh);
      const bump = det ? detailPatch(sh, det) : false;
      Object.assign(sh.uniforms, U || liteU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN; varying vec3 vSW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_SKINNING\nvWN = normalize(mat3(modelMatrix) * objectNormal);\n#else\nvWN = normalize(mat3(modelMatrix) * normal);\n#endif')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvSW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN; uniform vec3 uSunDir, uSun, uAmb, uSky;' + (shd ? SHADE_PARS : ''))
        .replace('#include <color_fragment>', batch ? 'diffuseColor.rgb *= vColor.rgb * vColor.rgb;' : '#include <color_fragment>')
        .replace('#include <opaque_fragment>', `vec3 wn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0);${bump ? '\n        wn = detBump(wn);' : ''}
        ${!shd ? 'outgoingLight *= uAmb + uSun * max(dot(wn, uSunDir), 0.0) + uSky * (0.5 + 0.5 * wn.y);'
          : `float crn; float sh = shadeK(wn, crn);
        outgoingLight *= (uAmb * (1.0 - 0.62 * sh) + (uSun * max(dot(wn, uSunDir), 0.0) + lampL(wn)) * (1.0 - 0.9 * sh) + uSky * (0.5 + 0.5 * wn.y) * (1.0 - 0.6 * sh)) * crn;`}
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'lite' + (flat ? 'f' : '') + (U === roomU ? 'r' : '') + ok + (det ? 'd' + det : '') + (batch ? 'b' : '') + (shd ? 's' : '');
    return m;
  }
  function convMat(m, q, flat = false, room = false) {
    const key = m.uuid + q + (flat ? 'f' : '') + (room ? 'r' : ''); if (convCache.has(key)) return convCache.get(key);
    const base = { color: m.color, map: m.map, side: m.side, transparent: m.transparent, opacity: m.opacity, vertexColors: m.vertexColors };
    // high: kendi ışık hesabı + pas/kir/ıslaklık gölgelendiricisi; mid: kendi ışık hesabı, sade; low: önceden hesaplanmış ışık
    const c = room && q !== 'low' ? liteMat(base, false, null, roomU, kindOf(m))
      : q === 'high' ? liteMat(base, flat, flat ? null : m)
      : q === 'mid' ? liteMat(base, flat)
      : new THREE.MeshBasicMaterial({ ...base, vertexColors: !flat, toneMapped: false, color: flat ? new THREE.Color(0x0d3550) : m.color });
    convCache.set(key, c); (m.userData.lites = m.userData.lites || []).push(c); return c;
  }
  function applyGfx(root, room = false) {
    root.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh) return;
      if (!o.userData.mat0) {
        const m = o.material;
        if (!m || Array.isArray(m) || !m.isMeshStandardMaterial || (m.emissive && m.emissive.getHex() !== 0)) return;
        o.userData.mat0 = m;
      }
      const flat = o === sea || o === farSea;
      o.material = convMat(o.userData.mat0, gfx, flat, room);
      if (flat && gfx === 'low') return;
      if (flat) return;
      // Basit: ışık GPU'da hesaplanmaz; güneş yönüne göre gölgelendirme köşe renklerine önceden işlenir
      if (gfx === 'low') {
        if (!o.userData.geoLow) o.userData.geoLow = bakeShade(o);
        if (!o.userData.geo0) o.userData.geo0 = o.geometry;
        o.geometry = o.userData.geoLow;
      } else if (o.userData.geo0) o.geometry = o.userData.geo0;
    });
  }
  const SUN_BAKE = new THREE.Vector3(-0.5, 0.62, 0.42).normalize(), nm = new THREE.Matrix3(), nv = new THREE.Vector3();
  function bakeShade(o) {
    const g = o.geometry.clone(); o.updateWorldMatrix(true, false);
    if (!g.attributes.normal) g.computeVertexNormals();
    nm.getNormalMatrix(o.matrixWorld);
    const N = g.attributes.normal, col = new Float32Array(N.count * 3);
    for (let i = 0; i < N.count; i++) {
      nv.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      const sh = Math.min(1.0, 0.5 + 0.42 * Math.max(0, nv.dot(SUN_BAKE)) + 0.12 * (nv.y * 0.5 + 0.5));
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = sh;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }
  // Yüksek: gemi geometrilerini bir kez taze kopyalarla değiştir (GPU tampon sorunu ihtimaline karşı)
  let freshDone = false;
  function freshGeometry() {
    if (freshDone) return; freshDone = true;
    ship.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.geo0) { const g = o.geometry.clone(); o.geometry = g; } });
    const sg = sea.geometry.clone(); sea.geometry = sg;
  }
  // Karakterler: güvertede kendi ışık hesabımızla (bu iPhone'da yerleşik ışık güvertede karartıyor), odalarda yerleşik ışıkla
  const crewLiteCache = new Map();
  function crewLite(g, on) {
    g.traverse(o => {
      if (!o.isMesh || o.userData.blob) return;
      if (!o.userData.cmat0) o.userData.cmat0 = o.material;
      const m0 = o.userData.cmat0;
      if (Array.isArray(m0)) { o.material = m0; return; }
      // Güvertede dış ışık, odalarda oda ışığı (roomU): odadaki karakterler eşyalarla aynı aydınlıkta görünür
      const key = on ? m0 : (o.userData.cmatR || (o.userData.cmatR = { m0 }));
      let lm = crewLiteCache.get(key);
      if (!lm) { lm = liteMat({ color: m0.color, map: m0.map, side: m0.side, transparent: m0.transparent, opacity: m0.opacity, alphaTest: m0.alphaTest }, false, m0, on ? null : roomU); crewLiteCache.set(key, lm); }
      o.material = lm;
    });
  }
  function setGfx(q) {
    gfx = ['high', 'mid', 'low'].includes(q) ? q : 'high';
    applyGfx(ship); applyGfx(sea); applyGfx(farSea); applyGfx(port);
    for (const L of Object.values(LOC)) if (L.batch) { L.batch.undo(); L.batch = null; }
    for (const [k, L] of Object.entries(LOC)) if (k !== 'deck') applyGfx(L.scene, true);
    if (Object.values(crew).some(g => g.userData.person)) { crewLiteCache.clear(); for (const g of Object.values(crew)) if (g.userData.person) crewLite(g, g.userData.loc === 'deck'); }
    if (wearStageNow >= 0) applyWear(wearStageNow, true);
    diagLog('gfx ' + gfx); prepAll();
  }

  // ---------- Hazırlık: gölge haritası + parça birleştirme (her bölüm için bir kez, arka planda) ----------
  let texOk = false; texReady().then(() => { texOk = true; prepAll(); });
  const _bx = new THREE.Box3();
  function prepLoc(k) {
    const L = LOC[k]; if (!L || L.batch || !texOk) return;
    const deck = k === 'deck', root = deck ? ship : L.root;
    if (gfx === 'high' && !L.shade) {
      if (deck) L.shade = [heightMap(renderer, ship, [-3.4, -21.6, 3.4, 22.2], DECK - 0.1, DECK + 6.2, 1024, [...Object.values(props), ...thin])];
      else if (L.scene.userData.box) { const b = L.scene.userData.box; L.shade = (L.floors || [0]).map(y => heightMap(renderer, L.scene, [-b.w / 2, -b.d / 2, b.w / 2, b.d / 2], y - 0.02, y + b.h - 0.28, 640)); }
      if (!deck) {   // tavan lambaları: parlayan malzemeli, tavana yakın parçalar
        const b = L.scene.userData.box; L.lampAt = [];
        L.scene.traverse(o => { const m = o.material; if (!o.isMesh || !m?.emissive || m.emissive.getHex() === 0 || m.emissive.r < 0.7 || m.emissive.g < 0.6) return;
          _bx.setFromObject(o); const c = _bx.getCenter(new THREE.Vector3()), fl = (L.floors || [0]).filter(y => c.y > y + (b?.h || 1.6) * 0.62 && c.y <= y + (b?.h || 1.6) + 0.1); if (fl.length) L.lampAt.push([c, fl[0]]); });
      }
      if (k === active) useShade();
    }
    L.batch = batchStatic(root, { kindOf, room: !deck, chunk: deck ? 14 : 0, skip: o => notCrew(o) || Object.values(props).includes(o),
      makeMat: ({ side, kind }) => gfx === 'low' ? lowBatchMat(side) : liteMat({ color: new THREE.Color(0xffffff), side, vertexColors: true }, false, null, deck ? null : roomU, kind, true) });
  }
  function lowBatchMat(side) {
    const m = new THREE.MeshBasicMaterial({ side, vertexColors: true, toneMapped: false });
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb * vColor.rgb;'); };
    m.customProgramCacheKey = () => 'lowb'; return m;
  }
  let prepT = 0;
  function prepAll() {
    clearTimeout(prepT); if (!texOk) return;
    const step = () => { if (!running) { prepT = setTimeout(step, 800); return; }   // sıradaki bölüm; önce ekrandaki
      const k = [active, ...Object.keys(LOC)].find(x => LOC[x] && !LOC[x].batch);
      if (!k) return;
      try { prepLoc(k); if (k !== active && ready) renderer.compileAsync(LOC[k].scene, camera).catch(() => {}); } catch (e) { diagLog('prep ' + k + ' ' + e.message); LOC[k].batch = { check() {}, recolor() {}, undo() {} }; }
      prepT = setTimeout(step, 180); };
    prepT = setTimeout(step, 60);
  }
  function useShade() {
    const L = LOC[active], deck = active === 'deck', U = deck ? liteU : roomU, fi = deck ? 0 : Math.min(L.floor || 0, (L.shade?.length || 1) - 1), sh = L.shade?.[fi];
    U.uHK.value = sh ? (deck ? 1.35 : 1.9) : 0; if (!sh) { U.uCorn.value = 0; U.uLP.value.forEach(v => v.set(0, 0, 0, 0)); return; }
    U.uHM.value = sh.tex; U.uHB.value.copy(sh.box); U.uHY.value.copy(sh.y);
    if (deck) return;
    const b = L.scene.userData.box, y0 = (L.floors || [0])[fi]; U.uHInv.value.identity(); U.uCorn.value = 1;
    U.uBoxA.value.set(-b.w / 2 + 0.04, y0, -b.d / 2 + 0.04); U.uBoxB.value.set(b.w / 2 - 0.04, y0 + b.h - 0.04, b.d / 2 - 0.04);
    const ls = (L.lampAt || []).filter(([, y]) => y === y0).slice(0, 4), w = ls.length ? 1.5 / Math.sqrt(ls.length) : 0;
    U.uLP.value.forEach((v, i) => ls[i] ? v.set(ls[i][0].x, ls[i][0].y - 0.05, ls[i][0].z, w) : v.set(0, 0, 0, 0));
  }

  // ---------- Bölümler: güverte (dış sahne) + gemi içi odalar ----------
  const deckLoc = {
    scene, root: ship, cam: { target, dist: 30, yaw: Math.PI + 0.55, pitch: 0.24, yawR: null, pitchR: [-1.0, 1.45] },
    idle: IDLE, work: WORK, spots: SPOTS
  };
  const LOC = { deck: deckLoc };
  // Odaların camları gerçek açıklık: önce güverte sahnesi oyuncunun gözünden (odanın gemideki yerinden) çizilir, sonra oda üstüne.
  // Oda kutusu köşkün hemen önündeki boşluğa yerleştirilir ki camdan bakınca köşkün kendi duvarı araya girmesin.
  const vcam = new THREE.PerspectiveCamera(72, 1, 0.12, 6000); vcam.matrixAutoUpdate = false;
  const _vA = new THREE.Matrix4(), _vB = new THREE.Matrix4(), _vf = new THREE.Frustum(), _vm = new THREE.Matrix4(), _vq = new THREE.Vector3(), _vs = new THREE.Vector4();
  const vCtr = new THREE.Vector3(), _vsz = new THREE.Vector2();
  let deckExp = 0.42, portal = null;
  function findPortal(L) {                 // ekranda cam varsa: camların ekrandaki sınırları (yalnız orası çizilir)
    const vw = L.scene.userData.view; if (!vw) return null;
    if (!L.windows) { L.windows = []; L.scene.traverse(o => { if (o.name === 'window') L.windows.push(o); }); L.scene.updateMatrixWorld(true); }
    camera.updateMatrixWorld(); _vm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _vf.setFromProjectionMatrix(_vm);
    let x0 = 1, y0 = 1, x1 = -1, y1 = -1, any = false;
    for (const o of L.windows) { if (!_vf.intersectsObject(o)) continue;
      const b = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox); any = true;
      for (let i = 0; i < 4; i++) { const v = _vs.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, 0, 1).applyMatrix4(o.matrixWorld).applyMatrix4(_vm);
        if (v.w <= 0.02) { x0 = y0 = -1; x1 = y1 = 1; continue; }
        x0 = Math.min(x0, v.x / v.w); x1 = Math.max(x1, v.x / v.w); y0 = Math.min(y0, v.y / v.w); y1 = Math.max(y1, v.y / v.w); } }
    if (!any) return null;
    x0 = Math.max(-1, x0); y0 = Math.max(-1, y0); x1 = Math.min(1, x1); y1 = Math.min(1, y1); if (x1 <= x0 || y1 <= y0) return null;
    if (!vw.m) vw.m = new THREE.Matrix4().makeTranslation(vw.at.x, DECK + vw.at.y, vw.at.z).multiply(_vB.makeRotationY(vw.ry)).multiply(_vA.makeTranslation(-vw.p.x, -vw.p.y, -vw.p.z));
    vCtr.setFromMatrixPosition(_vA.multiplyMatrices(vw.m, camera.matrixWorld)).applyMatrix4(ship.matrixWorld); vCtr.y = 0;
    return { x0, y0, x1, y1, m: vw.m };
  }
  function drawPortal(P) {
    vcam.fov = camera.fov; vcam.aspect = camera.aspect; vcam.updateProjectionMatrix(); ship.updateMatrixWorld();
    vcam.matrix.multiplyMatrices(_vA.multiplyMatrices(ship.matrixWorld, P.m), camera.matrixWorld); vcam.matrix.decompose(vcam.position, vcam.quaternion, vcam.scale); vcam.updateMatrixWorld(true);
    renderer.getSize(_vsz); const w = _vsz.x, h = _vsz.y, X = Math.floor((P.x0 + 1) / 2 * w) - 1, Y = Math.floor((P.y0 + 1) / 2 * h) - 1;
    renderer.toneMappingExposure = deckExp; renderer.setScissor(X, Y, Math.ceil((P.x1 - P.x0) / 2 * w) + 3, Math.ceil((P.y1 - P.y0) / 2 * h) + 3); renderer.setScissorTest(true);
    renderer.render(scene, vcam); renderer.setScissorTest(false); renderer.toneMappingExposure = 1.0;
  }
  let interiorsBuilt = false;
  function ensureInteriors(cargo) {
    if (interiorsBuilt) return; interiorsBuilt = true;
    initRoomEnv(renderer, RoomEnvironment, NOENV);
    const ins = buildInteriors(cargo);
    for (const v of Object.values(ins)) smoothRounds(v.scene);
    for (const v of Object.values(ins)) bevelBoxes(v.scene);   // eşya kenarları hafif yuvarlak (wear'dan önce)
    for (const [k, v] of Object.entries(ins)) { v.root = v.scene.children.find(c => c.isGroup) || v.scene; v.cam.yaw0 = v.cam.yaw; if (v.exit) { v.spots = v.spots || {}; v.spots.door_exit = v.exit.at; } LOC[k] = v;
      const bx = v.scene.userData.box, cfg = WEAR_CFG[k] || WEAR_CFG[k.startsWith('cabin_') ? 'cabin' : 'room'];
      if (bx) v.wear = roomWear(v.root, bx, { seed: k.length * 31 + k.charCodeAt(0), levels: v.floors || [0], ...cfg }); applyGfx(v.scene, true); }
    wearStageNow = -1; texOk = false; texReady().then(() => { texOk = true; prepAll(); });
  }
  let active = 'deck';
  let cam = deckLoc.cam;

  // ---------- Yıpranma (25 günde bir kademe) ----------
  const WEAR_CFG = {
    corridor: { grime: 1.2, rust: 0.6, webs: 1.2, webFrom: 5 },
    engine: { grime: 1.5, oil: 2.2, soot: 1.2, webs: 0.6, webFrom: 5, tint: 0.35, dirt: 0x2e2822 },
    hold: { grime: 0.8, oil: 1.2, rust: 1, webs: 2.2, webFrom: 2, spiders: 1, tint: 0.18 },
    hold2: { grime: 0.8, oil: 1.4, rust: 1, webs: 2.4, webFrom: 2, spiders: 1, tint: 0.18 },
    bridge: { grime: 0.6, webs: 0.4, webFrom: 6, tint: 0.12 }, room: { grime: 0.7, webs: 0.4, webFrom: 6 }, cabin: { grime: 0.6, webs: 0.3, webFrom: 6 }
  };
  let wearStageNow = -1, deckW = null;
  const notCrew = o => !!o.userData.person || Object.values(crew).includes(o);
  function applyWear(stage, force) {
    if (stage === wearStageNow && !force) return; wearStageNow = stage;
    if (!deckW) { const pts = []; const r = (a, b) => a + Math.random() * (b - a);
      for (let i = 0; i < 26; i++) { const z = r(-11.5, 9.5), side = Math.random() < 0.5 ? -1 : 1; pts.push([side * r(2.3, 2.7), z, 1]); }   // kapak ile küpeşte arası
      for (let i = 0; i < 8; i++) pts.push([r(-1.6, 2.6), r(10.2, 11.6), 1.2]);                                                         // makine kapısı önü
      for (let i = 0; i < 5; i++) pts.push([r(-1.5, 1.5), r(-14.5, -13.3), 0.9]);                                                       // baş tarafı
      deckW = deckWear(ship, pts, DECK, 11); }
    deckW.set(stage); tintTree(ship, stage / 7 * 0.22, 0x5a3e2c, notCrew);
    for (const [k, L] of Object.entries(LOC)) if (L.wear) { L.wear.set(stage); const cfg = WEAR_CFG[k] || WEAR_CFG[k.startsWith('cabin_') ? 'cabin' : 'room']; tintTree(L.root, stage / 7 * (cfg.tint ?? 0.2), cfg.dirt ?? 0x4a3a2a, notCrew); }
    for (const L of Object.values(LOC)) L.batch?.recolor();
  }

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
  // Ayak altında yumuşak temas gölgesi (kişiler havada durmasın)
  let blobM = null;
  // Mürettebatın adı: başının üstünde küçük koyu bir etiket (iş rengi noktası, ad, görev). Ekranda hep aynı boyda;
  // çok yakında ve uzakta kaybolur, duvarın arkasından görünmez.
  const TAG_H = 24; let tagLang = 'tr';                        // etiket yüksekliği (pt)
  function drawTag(sp, id) {
    const [nm, role] = STR[tagLang].crew[id], c = sp.userData.c, x = c.getContext('2d'), F = '-apple-system, "SF Pro Rounded", Inter, sans-serif', f1 = '600 40px ' + F, f2 = '500 31px ' + F;
    x.font = f1; const w1 = x.measureText(nm).width; x.font = f2; const w2 = x.measureText(role).width, W = Math.ceil(w1 + w2 + 34 + 26 + 18 + 30); c.width = W + 8; c.height = 80;
    x.fillStyle = 'rgba(14,20,27,.66)'; x.beginPath(); x.roundRect(4, 4, W, 72, 36); x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(214,178,110,.55)'; x.stroke();
    x.fillStyle = '#' + new THREE.Color(CREW_COLORS[id]).getHexString(); x.beginPath(); x.arc(36, 40, 9, 0, 7); x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.55)'; x.stroke();
    x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = f1; x.fillStyle = '#f6f1e6'; x.fillText(nm, 56, 42); x.font = f2; x.fillStyle = '#d9bd86'; x.fillText(role, 56 + w1 + 16, 43);
    sp.material.map?.dispose(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; sp.material.map = t; sp.material.needsUpdate = true; sp.userData.ar = c.width / c.height;
  }
  function nameTag(id) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false, sizeAttenuation: false })); s.userData.c = document.createElement('canvas'); drawTag(s, id); s.renderOrder = 20; s.visible = false; return s;
  }
  const _nt = new THREE.Vector3();
  function nameTags() {
    const tl = [], fp = fpOn(), h = canvas.clientHeight || 800, k = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / h * TAG_H;
    for (const g of Object.values(crew)) { const u = g.userData, s = u.tag; if (!s) continue;
      if (u.loc !== active || !g.visible) { s.visible = false; continue; }
      const lie = u.mode === 'sleep' && !u.path.length, sit = u.mode === 'sit' && !u.path.length && u.seated; s.position.y = (lie ? 0.42 : sit ? 1.12 : 1.34) + (u.chef && u.loc === 'mess' ? 0.13 : 0);
      const d = s.getWorldPosition(_nt).distanceTo(camera.position), o = fp ? Math.min(1, Math.max(0, (d - 0.7) / 0.5)) * Math.min(1, Math.max(0, (11 - d) / 3)) : Math.min(1, Math.max(0, (45 - d) / 10));
      s.visible = o > 0.02; s.material.opacity = 0.92 * o; s.scale.set(k * s.userData.ar, k, 1);
      if (s.visible) { const pp = _nt.clone().project(camera), U = s.userData; U.d = d; U.sx = pp.x * camera.aspect; U.sy = pp.y; U.w = s.userData.ar; tl.push(s); } }
    // iki etiket ekranda üst üste binerse uzaktaki yukarı kayar
    const th = TAG_H / h * 2; tl.sort((a, b) => a.userData.d - b.userData.d);
    for (let i = 1; i < tl.length; i++) for (let j = 0; j < i; j++) { const A = tl[i].userData, B = tl[j].userData; if (Math.abs(A.sx - B.sx) < (A.w + B.w) / 2 * th && Math.abs(A.sy - B.sy) < th * 1.08) { const up = B.sy + th * 1.1 - A.sy; A.sy += up; tl[i].position.y += up * A.d * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2); } }
  }
  function blobShadow() {
    if (!blobM) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.45, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      blobM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.5), blobM); m.rotation.x = -Math.PI / 2; m.position.y = 0.018; m.renderOrder = 3; m.userData.blob = true; return m;
  }
  createCrew(Object.keys(CREW_COLORS)).then(people => {
    for (const [id, person] of Object.entries(people)) {
      const g = crew[id]; if (!g) continue;
      g.children.forEach(c => { c.visible = false; });
      g.add(person.root); g.userData.person = person;
      if (id === 'yasar') { g.updateMatrixWorld(true); g.userData.chef = dressChef(person); }   // mutfakta/salonda giyer, dışarıda çıkarır
      g.add(blobShadow()); g.add(g.userData.tag = nameTag(id)); crewLite(g, g.userData.loc === 'deck');
    }
  }).catch(e => console.warn('mürettebat modelleri yüklenemedi', e));

  // Kim nerede: iş → işin yeri; akşam salonda; gece kamarasında; gündüz her biri kendi yerinde
  const DAY_LOC = { riza: s => s.gen === 'on' ? 'engine' : 'deck', hamdi: () => 'deck', yasar: () => 'mess', levan: () => 'deck', deniz: () => 'bridge', nehir: () => 'bridge', tarik: () => 'deck' };
  const JOB_AT = Object.fromEntries(Object.entries(JOBS).map(([k, d]) => [k, [d.who, d.at.split(' ')[0]]]));
  // ---------- Güvertede yürüyüş yolları: merdivenler, kapılar ----------
  // Odaya giden kişi güvertede kapıya ya da merdivenden yukarı yürür, kapı açılır, içeri girer (ve tersi).
  const L1 = DECK + 2.17, WG = DECK + 4.21;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const upTo1 = sd => [V3(sd * 2.2, DECK, 9.95), V3(sd * 2.2, L1, 11.9)];
  const upToWing = sd => [...upTo1(sd), V3(sd * 2.2, L1, 12.1), V3(sd * 0.22, L1, 12.1), V3(sd * 0.4, L1, 12.6), V3(sd * 2.9, DECK + 4.17, 12.6), V3(sd * 2.98, WG, 12.9)];
  function roomRoute(loc, sd) {           // güverteden odaya: son nokta kapı/kaybolma noktası
    if (loc === 'bridge' || loc === 'captain') return [...upToWing(sd), V3(sd * 3.0, WG, 13.6), V3(sd * 2.6, WG, 13.6)];   // üst kat
    if (loc === 'mess' || loc.startsWith('cabin_')) return [...upTo1(sd), V3(sd * 2.6, L1, 12.4), V3(sd * 2.6, L1, 13.3), V3(sd * 2.5, L1, 13.3)];   // orta kat (yan kapı)
    if (loc === 'hold') return [V3(sd * 1.32, DECK, -11.3), V3(sd * 1.32, DECK, -12.7), V3(sd * 1.15, DECK, -13.0)];
    return [V3(sd * 2.66, DECK, 12.6), V3(sd * 2.5, DECK, 12.6)];   // ana güverte yan kapısı
  }
  const lvl = q => q.y > DECK + 3 ? 2 : q.y > DECK + 1.5 ? 1 : 0;
  function deckPath(from, to) {
    const path = [], lf = lvl(from), lt = lvl(to);
    if (lf > 0 && lt === lf) return path;
    if (lf > 0) {                         // önce aşağı in (aynı yandan)
      const sd = Math.sign(from.x) || 1;
      const down = lf === 2 ? [V3(sd * 2.98, WG, 12.9), V3(sd * 2.9, DECK + 4.17, 12.6), V3(sd * 0.4, L1, 12.6), V3(sd * 0.22, L1, 12.1), V3(sd * 2.2, L1, 12.1), V3(sd * 2.2, L1, 11.9), V3(sd * 2.2, DECK, 9.95)] : [...(from.z > 12.3 ? [...(from.z > 13.5 ? [V3(sd * 2.6, L1, from.z)] : []), V3(sd * 2.6, L1, 13.3), V3(sd * 2.6, L1, 12.4)] : []), V3(sd * 2.2, L1, 11.9), V3(sd * 2.2, DECK, 9.95)];   // kapıdan ya da yandan gelen, köşkün köşesini dolaşır
      path.push(...down);
    }
    if (lt > 0) {                         // yukarı çık
      const sd = Math.sign(to.x) || 1, start = path.length ? path[path.length - 1] : from;
      path.push(...mainPath(start, V3(sd * 2.2, DECK, 9.95)));
      path.push(...(lt === 2 ? upToWing(sd) : upTo1(sd)).filter((q, i) => i > 0 || !path.length || q.distanceTo(path[path.length - 1]) > 0.1));
      return path;
    }
    path.push(...mainPath(path.length ? path[path.length - 1] : from, to));
    return path;
  }
  // Ana güvertede yol bulma: ambar ağızları, direkler, merdivenler ve köşk engel; kişi engelin ya da merdivenin içinden geçmez.
  const CR = 0.2, GC = 0.1, GX0 = -30, GX1 = 30, GZ0 = -129, GZ1 = 215, GW = GX1 - GX0 + 1;
  const crewBlock = () => [...MAIN_BLOCK, [-2.16, 8.5, 2.16, 8.65], [-2.42, 11.95, 2.42, 17.6], [-2.33, 17.5, 2.33, 18.2], ...ST_BLOCK];
  let _cb = null, _gf = null;
  function crewFree(x, z) { _cb = _cb || crewBlock(); return z > -12.95 && z < 21.5 && Math.abs(x) < halfBreadth(z, DECK) - (z > 17.4 && z < 18.7 ? 0.19 : 0.27) && !_cb.some(r => x > r[0] - CR && x < r[2] + CR && z > r[1] - CR && z < r[3] + CR); }
  const gFree = (i, j) => i >= GX0 && i <= GX1 && j >= GZ0 && j <= GZ1 && _gf[(j - GZ0) * GW + i - GX0] === 1;
  function nearFree(p) {                 // en yakın serbest hücre
    if (!_gf) { _gf = new Uint8Array(GW * (GZ1 - GZ0 + 1)); for (let j = GZ0; j <= GZ1; j++) for (let i = GX0; i <= GX1; i++) if (crewFree(i * GC, j * GC)) _gf[(j - GZ0) * GW + i - GX0] = 1; }
    const i0 = Math.round(p.x / GC), j0 = Math.round(p.z / GC); let best = null, bd = 1e9;
    for (let r = 0; r < 14 && !best; r++) for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) if (gFree(i, j)) { const d = Math.hypot(i * GC - p.x, j * GC - p.z); if (d < bd) { bd = d; best = [i, j]; } }
    return best;
  }
  const sightFree0 = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.06); for (let k = 1; k < n; k++) if (!crewFree(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) return false; return true; };
  function mainPath(a, b, avoid = null) {                        // avoid: yolda duran (çalışan, oturan) kişiler; çevrelerinden dolaşılır
    const A = nearFree(a), B = nearFree(b); if (!A || !B) return [];
    const av = (avoid || []).map(p => [p.x, p.z, Math.hypot(p.x - a.x, p.z - a.z) - 0.1, Math.hypot(p.x - b.x, p.z - b.z) - 0.1]), nr = (p, x, z) => Math.hypot(p.x - x, p.z - z) < 0.25;
    const clr = (x, z) => av.every(q => { const d = Math.hypot(q[0] - x, q[1] - z); return d >= 0.43 || (nr(a, x, z) && d >= q[2]) || (nr(b, x, z) && d >= q[3]); });   // yalnız başlangıç ve varış dibinde daha yakına izin var
    const sightFree = (ax, az, bx, bz) => { if (!sightFree0(ax, az, bx, bz)) return false; if (!av.length) return true; const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.06); for (let k = 1; k < n; k++) if (!clr(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) return false; return true; };
    if (crewFree(a.x, a.z) && crewFree(b.x, b.z) && sightFree(a.x, a.z, b.x, b.z)) return [];
    const id = (i, j) => (j - GZ0) * GW + i - GX0, from = new Int32Array(_gf.length).fill(-1), q = [B]; from[id(...B)] = id(...B);
    for (let h = 0; h < q.length && from[id(...A)] < 0; h++) { const [i, j] = q[h];
      for (const [di, dj] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = i + di, y = j + dj; if (!gFree(x, y) || from[id(x, y)] >= 0 || (av.length && !clr(x * GC, y * GC)) || (di && dj && !(gFree(x, j) && gFree(i, y)))) continue; from[id(x, y)] = id(i, j); q.push([x, y]); } }
    if (from[id(...A)] < 0) return [];
    const P = []; let k = id(...A); for (let g = 0; g < 4000; g++) { P.push([(k % GW + GX0) * GC, (Math.floor(k / GW) + GZ0) * GC]); if (from[k] === k) break; k = from[k]; }
    const out = []; let c = 0; out.push(P[0]);
    while (c < P.length - 1) { let n = P.length - 1; while (n > c + 1 && !sightFree(P[c][0], P[c][1], P[n][0], P[n][1])) n--; out.push(P[n]); c = n; }
    return out.map(([x, z]) => V3(x, DECK, z));
  }
  const armRoom = (x, z) => crewFree(x, z) && [0, 1, 2, 3, 4, 5, 6, 7].every(k => Math.abs(x) > 2.4 || crewFree(x + Math.cos(k * Math.PI / 4) * 0.16, z + Math.sin(k * Math.PI / 4) * 0.16));   // duran kişi kollarını oynatınca da eşyaya değmesin (dar yan geçit hariç)
  const safeSpot = p => { if (crewFree(p.x, p.z)) return p; const f = nearFree(p); return f ? V3(f[0] * GC, DECK, f[1] * GC) : p; };
  // köprü kanadında sigara molası noktaları
  const SMOKE_AT = [V3(3.28, WG, 14.1), V3(-3.28, WG, 14.2)];
  // Oda içinde yol: yerdeki eşyalar (diz ile göğüs arası) ızgaraya işlenir; kişi masanın, koltuğun, dümenin çevresinden dolaşır
  const RC = 0.06, RR = 0.15, _t = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _im = new THREE.Matrix4();
  function roomNav(L, fl = 0, R = RR) {
    L.navs = L.navs || {}; const key = R === RR ? fl : fl + '|' + R; if (L.navs[key]) return L.navs[key]; const bx = L.scene.userData.box; if (!bx) return null; const YA = (L.floors ? L.floors[fl] : 0) + 0.12, YB = YA + 0.83;
    const W = Math.ceil(bx.w / RC), H = Math.ceil(bx.d / RC), hit = new Uint8Array(W * H), cell = (x, z) => [Math.floor((x + bx.w / 2) / RC), Math.floor((z + bx.d / 2) / RC)];
    L.root.updateMatrixWorld(true); _im.copy(L.root.matrixWorld).invert();
    const visit = o => { if (!o.visible || o.userData.person || o.name === 'batch' || o.isSprite || o.userData.noHit || (o.isMesh && (o.userData.mat0 || o.material).transparent && (o.userData.mat0 || o.material).opacity < 0.2)) return;
      const p = o.isMesh && !o.isSkinnedMesh && o.geometry?.attributes.position;
      if (p) { const m = _im.clone().multiply(o.matrixWorld), ix = o.geometry.index, n = ix ? ix.count : p.count;
        for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) _t[k].fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m); const [a, b, c] = _t;
          if (Math.max(a.y, b.y, c.y) < YA || Math.min(a.y, b.y, c.y) > YB) continue;
          const q = Math.min(160, Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / 0.05)));
          for (let u = 0; u <= q; u++) for (let v = 0; v <= q - u; v++) { const e = u / q, f = v / q, g = 1 - e - f, y = a.y * g + b.y * e + c.y * f; if (y < YA || y > YB) continue; const [ci, cj] = cell(a.x * g + b.x * e + c.x * f, a.z * g + b.z * e + c.z * f); if (ci >= 0 && cj >= 0 && ci < W && cj < H) hit[cj * W + ci] = 1; } } }
      for (const c of o.children) visit(c); };
    visit(L.root);
    const free = new Uint8Array(W * H).fill(1), r = Math.ceil(R / RC);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (i < r || j < r || i >= W - r || j >= H - r) free[j * W + i] = 0; if (hit[j * W + i]) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (Math.hypot(di, dj) * RC <= R && i + di >= 0 && i + di < W && j + dj >= 0 && j + dj < H) free[(j + dj) * W + i + di] = 0; }
    { const comp = new Int32Array(W * H); let best = 0, bn = 0, c = 0;                  // yalnız en büyük bağlantılı alan: köşede kapalı kalan ceplere kimse düşmesin
      for (let s0 = 0; s0 < W * H; s0++) if (free[s0] && !comp[s0]) { c++; const q = [s0]; comp[s0] = c; for (let h = 0; h < q.length; h++) { const k = q[h], i = k % W; for (const n of [i > 0 ? k - 1 : -1, i < W - 1 ? k + 1 : -1, k - W, k + W]) if (n >= 0 && n < W * H && free[n] && !comp[n]) { comp[n] = c; q.push(n); } } if (q.length > bn) { bn = q.length; best = c; } }
      for (let k = 0; k < W * H; k++) if (comp[k] !== best) free[k] = 0; }
    const ctr = (i, j) => [(i + 0.5) * RC - bx.w / 2, (j + 0.5) * RC - bx.d / 2], ok = (x, z) => { const [i, j] = cell(x, z); return i >= 0 && j >= 0 && i < W && j < H && free[j * W + i] === 1; };
    const near = p => { let best = null, bd = 9; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (free[j * W + i]) { const [x, z] = ctr(i, j), d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = [i, j]; } } return best; };
    const sight = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.03); for (let k = 0; k <= n; k++) if (!ok(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n)) return false; return true; };
    const path = (a, b) => { if (sight(a.x, a.z, b.x, b.z)) return []; const A = near(a), B = near(b); if (!A || !B) return []; const id = (i, j) => j * W + i, from = new Int32Array(W * H).fill(-1), q = [B]; from[id(...B)] = id(...B);
      for (let h = 0; h < q.length && from[id(...A)] < 0; h++) { const [i, j] = q[h]; for (const [di, dj] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= W || y >= H || !free[id(x, y)] || from[id(x, y)] >= 0 || (di && dj && !(free[id(x, j)] && free[id(i, y)]))) continue; from[id(x, y)] = id(i, j); q.push([x, y]); } }
      if (from[id(...A)] < 0) return []; const P = []; let k = id(...A); for (let g = 0; g < 9999; g++) { P.push(ctr(k % W, Math.floor(k / W))); if (from[k] === k) break; k = from[k]; }
      const out = [P[0]]; let c = 0; while (c < P.length - 1) { let n = P.length - 1; while (n > c + 1 && !sight(P[c][0], P[c][1], P[n][0], P[n][1])) n--; out.push(P[n]); c = n; } return out.map(([x, z]) => V3(x, 0, z)); };
    return L.navs[key] = { ok, near: p => { if (ok(p.x, p.z)) return p; const n = near(p); if (!n) return p; const [x, z] = ctr(...n); return V3(x, 0, z); }, path };
  }
  // Mürettebat, kolları da eşyaya girmesin diye oyuncudan daha geniş pay bırakır; oda bu payla bölünüyorsa pay daralır
  function crewNav(L) {
    if (L.cnav !== undefined) return L.cnav; const base = roomNav(L); if (!base) return L.cnav = null;
    for (const R of [0.24, 0.21, 0.18]) { const n = roomNav(L, 0, R); if ((L.walk || []).every(w => { const q = n.near(w); return q !== w || n.ok(w.x, w.z) ? Math.hypot(q.x - w.x, q.z - w.z) < 0.5 : false; })) return L.cnav = n; }
    return L.cnav = base;
  }
  const roomPath = (L, a, b) => L.route ? L.route(a, b) : L.floors ? [] : crewNav(L)?.path(a, b) || [];
  const SMOKES = { yasar: true, hamdi: true };   // gün içinde masada otururken sigara içenler (sigara sağ elde, bardak solda)
  // Kahve içenler: her öğün (sabah–akşam–gece) sırayla değişen iki üç kişi; öbürleri çay içer
  function coffee(id) { const s = lastState, k = CREW_ORDER.indexOf(id), n = (s?.day || 1) * 3 + (s?.phase === 'evening' ? 1 : s?.phase === 'night' ? 2 : 0); return (k * 3 + n * 2) % 7 < 2 + n % 2; }
  const seatAt = (id, relax) => ({ loc: 'mess', pos: LOC.mess.seats[id], face: (LOC.mess.seatFace?.[id] ?? (LOC.mess.seats[id].z > 0 ? Math.PI : 0)), mode: 'sit', relax });
  // Gece olayında adı geçenler olayın yerindedir
  const NIGHT_DECK = [[-2.55, 8.3], [-1.75, 9.15], [-0.7, 9.3], [0.5, 9.3], [1.7, 9.2], [-1.2, 10.3], [0.0, 10.4]], NIGHT_STAND = { n_feud: [[-1.26, 0.3], [-0.74, -0.26]], s2n_theft: [[-1.5, -0.35]], n_rats: [[-1.5, -0.35]] };
  function nightPlace(id, s) {
    const N = s.nightCard && nightOf(s.nightCard, s.pair), i = N ? N.cast.indexOf(id) : -1, L = i >= 0 && LOC[N.loc]; if (!L) return null;
    if (N.loc === 'deck') return { loc: 'deck', pos: safeSpot(V3(NIGHT_DECK[i][0], DECK, NIGHT_DECK[i][1])), face: 0, mode: 'idle', talk: true };
    if (N.loc === 'mess') { const st = NIGHT_STAND[s.nightCard]; return st ? { loc: 'mess', pos: V3(st[i][0], 0, st[i][1]), face: st.length > 1 ? Math.atan2(st[1 - i][0] - st[i][0], st[1 - i][1] - st[i][1]) : 0.6, mode: 'idle', talk: true } : seatAt(id); }
    if (N.loc === 'corridor') { const w = L.walk[1 + i]; return { loc: 'corridor', pos: V3(w.x, L.floors[1], w.z), face: -Math.PI / 2, mode: 'idle', talk: true }; }
    if (s.nightCard === 'en_radar') return { loc: 'bridge', pos: crewNav(L).near(V3(2.05, 0, -0.6)), face: Math.PI, mode: 'idle', talk: true };
    return { loc: N.loc, pos: crewNav(L).near(V3(N.loc === 'captain' ? -0.12 : 0.1, 0, N.loc === 'captain' ? -0.4 : 0.35)), face: 0, mode: 'idle', talk: true };
  }
  function placeFor(id, s, job) {
    if (job) {
      const [, loc] = JOB_AT[job];
      if (loc === 'deck') return { loc, pos: WORK[JOBS[job].at.split(' ')[1]], face: JOB_FACE[job] ?? 0, mode: 'job' };
      const L = LOC[loc]; return { loc, pos: L.work[job], face: L.workFace?.[job] ?? Math.PI, mode: 'job' };
    }
    // Gece: biri güvertede nöbette (her gece sırayla), ikisi salonda çay başında, diğerleri kamarada uyur
    if (s.phase === 'night') {
      const np = nightPlace(id, s); if (np) { np.snap = true; return np; }   // olayın kişileri yürüyerek gelmez, sahne açılınca yerindedir
      const on = CREW_ORDER.filter(x => s.crew[x]?.onboard), k = on.indexOf(id), n = on.length || 1, w = s.day % n;
      if (k === w) return { loc: 'deck', pos: new THREE.Vector3(-2.65, DECK, -9.5), face: Math.PI, mode: 'idle' };
      if (LOC.mess && (k === (w + 1) % n || k === (w + 2) % n)) return { loc: 'mess', pos: LOC.mess.seats[id], face: (LOC.mess.seatFace?.[id] ?? (LOC.mess.seats[id].z > 0 ? Math.PI : 0)), mode: 'sit' };
      const C = LOC['cabin_' + id]; if (C) return { loc: 'cabin_' + id, pos: C.bed, face: C.bedFace ?? 0, mode: 'sleep' };   // herkes kendi kamarasında uyur
    }
    if (s.phase === 'evening' && LOC.mess) return { loc: 'mess', pos: LOC.mess.seats[id], face: (LOC.mess.seatFace?.[id] ?? (LOC.mess.seats[id].z > 0 ? Math.PI : 0)), mode: 'sit' };
    const w = crew[id]?.userData.wander;
    if (w?.loc === 'mess' && s.phase === 'day' && LOC.mess) return w.snap ? { ...seatAt(id), snap: true } : seatAt(id, SMOKES[id]);   // salonda boş duran ayakta beklemez, oturur
    if (w && s.phase === 'day') return { loc: w.loc, pos: w.pos, face: w.face, mode: 'idle' };
    const loc = DAY_LOC[id](s);
    if (loc === 'mess' && LOC.mess) return seatAt(id, SMOKES[id]);
    if (loc === 'deck' || !LOC[loc]) return { loc: 'deck', pos: IDLE[id], face: FACE_CAM, mode: 'idle' };
    const L = LOC[loc]; return { loc, pos: L.idle[id] || new THREE.Vector3(0, 0, 0.5), face: L.face?.[id] ?? Math.PI, mode: 'idle' };
  }
  function locOfCrew(id) { return crew[id]?.userData.loc || 'deck'; }
  // Boştaki mürettebat gün içinde gemide dolaşır: güvertede küpeşte boyunca ve köşk önünde, ya da salona,
  // köprüüstüne, makineye, ambara iner. Olayı bekleyen kişi yerinde durur (oyuncu onu bulsun).
  const WANDER_LOCS = ['deck', 'deck', 'deck', 'corridor', 'mess', 'bridge', 'engine', 'hold'];
  function deckPoint() {
    if (Math.random() < 0.6) for (let n = 0; n < 8; n++) {   // küpeşte boyu, köşkün yanından kıça kadar: ambar ile küpeşte arasındaki boşluğun ortasında durur, babanın yanındaki dar yerde durmaz
      const z = -11 + Math.random() * 32, sd = Math.random() < 0.5 ? -1 : 1; if (!crewFree(sd * 2.55, z)) continue;
      let a = 2.55, b = 2.55; while (a > 2.2 && crewFree(sd * (a - 0.03), z)) a -= 0.03; while (b < 3.2 && crewFree(sd * (b + 0.03), z)) b += 0.03;
      if (b - a >= 0.28) return V3(sd * (a + b) / 2, DECK, z);
    }
    return safeSpot(V3(-1.9 + Math.random() * 3.8, DECK, 9.0 + Math.random() * 2.6));
  }
  function pickWander(id) {
    const g = crew[id], u = g.userData;
    let loc = SMOKES[id] && Math.random() < (id === 'yasar' ? 0.6 : 0.35) ? 'mess' : Math.random() < 0.55 ? u.loc : WANDER_LOCS[Math.floor(Math.random() * WANDER_LOCS.length)];
    if (!LOC[loc] || (loc !== 'deck' && !LOC[loc].walk)) loc = 'deck';
    // ara sıra köprü kanadına çıkıp sigara içer (aynı anda en çok bir kişi bir noktada)
    if (Math.random() < 0.16) {
      const busy = new Set(Object.values(crew).map(c => c.userData.wander?.smoke).filter(x => x != null));
      const k = [0, 1].find(i => !busy.has(i));
      if (k != null) { const p = SMOKE_AT[k]; u.wander = { loc: 'deck', pos: p.clone(), face: Math.sign(p.x) * Math.PI / 2 + (Math.random() - 0.5) * 0.6, smoke: k }; u.nextWander = clock.elapsedTime + 40 + Math.random() * 30; return; }
    }
    const pos = loc === 'deck' ? deckPoint() : LOC[loc].walk[Math.floor(Math.random() * LOC[loc].walk.length)].clone();
    if (loc !== 'deck' && LOC[loc].walk && !LOC[loc].floors) pos.copy(crewNav(LOC[loc])?.near(pos) || pos);
    u.wander = { loc, pos: freeSpot(loc, pos, g), face: Math.random() * Math.PI * 2 - Math.PI };
    u.nextWander = clock.elapsedTime + 18 + Math.random() * 35;
  }
  // Kaptan mürettebatla oturunca: adı geçenler masada yerindedir (yürüyerek gelmezler)
  function gather(ids) { for (const id of ids) { const g = crew[id], u = g?.userData; if (!g || u.job) continue; u.exiting = u.exitDone = false; u.yield = null; u.wander = { loc: 'mess', pos: LOC.mess.seats[id].clone(), face: 0, snap: true }; u.nextWander = clock.elapsedTime + 75; if (u.loc === 'mess') { const p = LOC.mess.seats[id]; g.position.copy(p); u.target.copy(p); u.dest = p.clone(); u.path = []; } } if (lastState) setState(lastState); }
  function wanderTick() {
    const s = lastState; if (!s || s.phase !== 'day') return;
    const waiting = new Set(s.events.map(e => (CREW_SPEAKER[e] || null)).filter(Boolean));
    let changed = false;
    for (const [id, g] of Object.entries(crew)) {
      const u = g.userData; if (u.job || !g.visible || waiting.has(id)) continue;
      if (!u.nextWander) { u.nextWander = clock.elapsedTime + 4 + Math.random() * 20; continue; }
      if (clock.elapsedTime < u.nextWander) continue;
      // başka bölüme geçecekse ve şu an ekrandaysa önce kapıya yürür, sonra geçer
      pickWander(id); changed = true;
    }
    if (changed) setState(s);
  }

  // ---------- Durum ----------
  let wetTarget = 0.12, weather = 'clear';
  const CREW_SPEAKER = Object.fromEntries(CARDS.map(c => [c.id, ['riza', 'hamdi', 'yasar', 'levan', 'deniz', 'nehir', 'tarik'].includes(c.speaker) ? c.speaker : null]));
  let wanderT = 0;
  const DBG_WX = (() => { try { return new URLSearchParams(location.search).get('wx'); } catch { return null; } })();
  const DBG_WEAR = (() => { try { const v = new URLSearchParams(location.search).get('wear'); return v == null ? null : +v; } catch { return null; } })();
  const DBG_WET = (() => { try { const v = new URLSearchParams(location.search).get('wet'); return v == null ? null : +v; } catch { return null; } })();
  let lastNight = '', mood = 'day', lightsOn = false, lightK = 0, moodK = 0, lastState = null;
  const tmp = { bot: new THREE.Color() };

  let doorT = 0;
  function setState(s, opts = {}) {
    if (s.lang && s.lang !== tagLang && STR[s.lang]) { tagLang = s.lang; for (const [id, g] of Object.entries(crew)) if (g.userData.tag) drawTag(g.userData.tag, id); }
    lastState = DBG_WX ? { ...s, weather: DBG_WX } : s;
    ensureInteriors(s.cargo);
    setName(SHIP.bare, SHIP.flag, SHIP.imo, SHIP.port);
    lightsOn = s.gen === 'on';
    applyWear(DBG_WEAR ?? wearStage(s.day));
    mood = s.phase === 'night' ? 'night' : (s.phase === 'evening' || (s.phase === 'day' && (s.clock || 0) >= 17 * 60)) ? 'dusk' : 'day';
    const running = new Set(s.jobs.map(j => j.id));
    props.gen.visible = false;
    props.fish.visible = running.has('fish');
    props.rain.visible = running.has('rain') || s.jobsToday.includes('rain');
    weather = DBG_WX || s.weather || 'clear';
    seaState = s.sea || 'calm'; seaTarget = SEA_F[seaState] ?? -0.6;
    wetTarget = weather === 'rain' || running.has('rain') ? 1 : mood === 'night' ? 0.6 : mood === 'dusk' ? 0.35 : s.jobsToday.includes('rain') ? 0.45 : 0.12;
    props.bucket.visible = s.jobsToday.includes('fish') || running.has('fish');
    const busyWho = {};
    for (const id of running) busyWho[JOB_AT[id][0]] = id;
    const waving = new Set(opts.wave || []), nk = s.phase === 'night' && s.nightCard ? s.day + s.nightCard : '', snapAll = nk && nk !== lastNight; lastNight = nk || lastNight;   // gece olayı açılınca herkes zaten yerindedir (saat ilerledi)
    for (const [id, g] of Object.entries(crew)) {
      const u = g.userData, p = s.crew[id];
      g.visible = !!p?.onboard;
      const job = busyWho[id] || null, pl = placeFor(id, s, job);
      pl.snap = snapAll || (pl.snap && u.loc !== pl.loc); if (job) u.wander = null;
      if (snapAll) { u.exiting = u.exitDone = false; u.wander = null; if (u.loc === pl.loc) { g.position.copy(pl.pos); u.target.copy(pl.pos); u.dest = pl.pos.clone(); u.path = []; g.rotation.y = pl.face; } }
      u.job = job; u.mode = pl.mode; u.face = pl.face; u.relax = !!pl.relax; u.talk = !!pl.talk;
      u.wave = pl.mode === 'idle' && waving.has(id) && s.phase === 'day';
      if (u.loc !== pl.loc) {                       // başka bölüme geçiyor
        // ekrandaysa önce yürüyerek çıksın: güvertede kapıya/merdivene, odada kapıya
        if (pl.snap) u.exiting = false;
        if (u.loc === active && g.visible && !u.exiting && !u.exitDone && !pl.snap) {
          u.exiting = true; u.dest = null; u.exitT = clock.elapsedTime;
          if (u.loc === 'deck') { const sd = Math.sign(g.position.x) || 1, r = roomRoute(pl.loc, sd); u.path = [...deckPath(g.position, r[0]), ...r]; }
          else { const ex = LOC[u.loc].walk ? LOC[u.loc].walk[0].clone() : g.position.clone(); u.path = [...roomPath(LOC[u.loc], g.position, ex), ex]; }
          u.target.copy(u.path.shift()); continue;
        }
        if (u.exiting) continue;
        if (pl.loc === 'deck' && active === 'deck' && u.loc && u.loc !== 'deck' && !pl.snap) {   // kapıdan sırayla çıkılır: eşikte biri varsa arkadaki bekler
          const q = roomRoute(u.loc, (Math.sign(pl.pos.x) || 1) * (stairUpBusy(Math.sign(pl.pos.x) || 1) ? -1 : 1)).pop();
          if (Object.values(crew).some(o => o !== g && o.visible && o.userData.loc === 'deck' && Math.abs(o.position.y - q.y) < 0.8 && Math.hypot(o.position.x - q.x, o.position.z - q.z) < 0.5)) { g.visible = true; clearTimeout(doorT); doorT = setTimeout(() => lastState && setState(lastState), 700); continue; }
        }
        u.exitDone = false;
        const from = u.loc;
        LOC[pl.loc].root.add(g); u.loc = pl.loc; crewLite(g, pl.loc === 'deck');
        // güverteye çıkıyor ve güverte ekrandaysa: kapıdan/merdivenden çıkıp yerine yürüsün
        if (pl.loc === 'deck' && active === 'deck' && from && from !== 'deck' && !pl.snap) {
          let sd = Math.sign(pl.pos.x) || 1; if (stairUpBusy(sd)) sd = -sd; const r = roomRoute(from, sd).reverse();
          g.position.copy(r[0]); u.path = [...r.slice(1), ...deckPath(r[r.length - 1], pl.pos), pl.pos.clone()]; u.target.copy(u.path.shift()); u.dest = pl.pos.clone();
          continue;
        }
        g.position.copy(pl.pos); u.target.copy(pl.pos); u.dest = pl.pos.clone(); u.path = []; g.rotation.y = pl.face;
        continue;
      }
      if (u.yield && !u.job) continue;                        // birine yol veriyor
      if (!u.dest || !u.dest.equals(pl.pos)) {
        u.dest = pl.pos.clone();
        const path = [];
        if (pl.loc === 'deck') path.push(...deckPath(g.position, pl.pos));   // merdiven, kapı ve kapak çevresinden
        else path.push(...roomPath(LOC[pl.loc], g.position, pl.pos));
        path.push(pl.pos.clone());
        u.path = path; u.target.copy(path.shift());
      }
    }
  }

  function camFit(c) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const k = Math.min(1, Math.max(0.42, (w / h) * 1.15));
    if (c === deckLoc.cam) { c.distNow = 16 / k; return; }
    // Oda ekranı doldursun: genişliğin ~%60'ı görünür, kalanına parmakla kaydırarak bakılır
    const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(46) / 2) * (w / h));
    const vf = THREE.MathUtils.degToRad(46) / 2, need = (c.fitH || 1.8) * Math.cos(c.pitch) + (c.fitD || 2.8) * Math.sin(c.pitch);
    c.distNow = Math.max(1.4, need * 0.5 / Math.tan(vf) * 0.86);
    c.halfView = Math.tan(hf / 2) * c.distNow;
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
    active = k; cam = LOC[k].cam; camFit(cam); prepLoc(k); useShade();
    if (!cam.base) cam.base = { target: cam.target.clone(), pitch: cam.pitch, yaw: cam.yaw };
    if (k !== 'deck') { cam.yaw = cam.yaw0 ?? 0; cam.target.copy(cam.base.target); cam.pitch = cam.base.pitch; cam.zoom = 1; cam.yawFree = Math.PI; cam.pitchR = [0.05, 1.45];
      if (LOC[k].scene?.userData?.box) roomStart(k); }
    else if (deckWalk) deckWalkStart();
    syncGoal(cam); vel.yaw = vel.pitch = 0; if (stick) stickEnd();
    camera.fov = k === 'deck' ? 38 : 72; camera.near = k === 'deck' ? (deckWalk ? 0.05 : 0.5) : 0.04; camera.far = k === 'deck' ? 5000 : 80; camera.updateProjectionMatrix();   // odada yakın duvarlar kırpılmasın
  }
  function deckWalkStart() {
    const c = deckLoc.cam; if (!c.orbit) c.orbit = { yaw: c.yaw, pitch: c.pitch, zoom: c.zoom || 1, pitchR: c.pitchR, target: c.target.clone() };
    if (!c.eye) { c.eye = fpEyeDefault('deck'); c.gEye = c.eye.clone(); c.yaw = 0.08; c.pitch = 0.04; }
    c.zoom = c.gZoom = Math.min(1, c.wZoom || 1); c.pitchR = [-0.95, 1.25]; c.yawFree = Math.PI; c.yaw0 = 0;
  }
  function setDeckWalk(on) {
    if (on === deckWalk) return; const c = deckLoc.cam;
    if (on) { deckWalk = true; deckWalkStart(); }
    else { deckWalk = false; c.wZoom = c.zoom; const o = c.orbit; if (o) { c.yaw = o.yaw; c.pitch = o.pitch; c.zoom = o.zoom; c.pitchR = o.pitchR; c.target.copy(o.target); } }
    if (active === 'deck') { syncGoal(c); camera.near = deckWalk ? 0.05 : 0.5; camera.fov = 38; camera.updateProjectionMatrix(); }
  }

  // Odalarda birinci şahıs bakış: kamera odanın içinde bir noktada durur; tek parmak etrafa bakar (360°),
  // iki parmak sıkıştırınca görüş açısı daralır/genişler, iki parmakla kaydırınca oda içinde yürür.
  // Girişte en geniş açı (en uzak görünüm): kamera bakış yönünün tersindeki duvarın önünde, yukarıda.
  const FP_FOV = [30, 84];
  // Güvertede de kaptanın gözünden yürünür (varsayılan); istenirse "kuşbakışı" yörünge görünümüne geçilir
  let deckWalk = true;
  const ROOM_PITCH = 0.1;                               // odaya girince hafif aşağı; göz her yerde mürettebatın göz hizasında (EYE_H)
  const EYE_H = 1.12;                                   // göz yüksekliği (kişi boyu 1.2)
  const fpOn = () => active === 'deck' ? deckWalk : !!LOC[active]?.scene?.userData?.box;
  // Güvertede yürünebilir alan: baş kasarası ile köşk arası, küpeştelerin içi; ambar kapakları ve direk köşkleri engel
  const DECK_BLOCK = [[-2.16, -10.2, 2.16, -3.82], [-2.16, -0.63, 2.16, 8.53], [-0.95, -12.95, 0.95, -11.65], [-1.95, -3.1, 1.95, -1.3]];
  const SIDE = 0.2;                                     // küpeşteden en az bu kadar içeride
  function deckClampMain(P) {                            // ana güvertede en yakın serbest noktaya it (başlangıç / iş odağı)
    P.z = Math.max(-12.85, Math.min(11.7, P.z));
    const hb = halfBreadth(P.z, DECK) - SIDE; P.x = Math.max(-hb, Math.min(hb, P.x));
    for (const [x0, z0, x1, z1] of DECK_BLOCK) {
      if (P.x > x0 && P.x < x1 && P.z > z0 && P.z < z1) {   // en yakın kenara it
        const dl = P.x - x0, dr = x1 - P.x, df = P.z - z0, db = z1 - P.z, m = Math.min(dl, dr, df, db);
        if (m === dl) P.x = x0; else if (m === dr) P.x = x1; else if (m === df) P.z = z0; else P.z = z1;
      }
    }
    P.y = DECK + EYE_H;
  }
  // Güvertenin her yeri: ana güverte, baş kasara, köşk 1. katı (önü, yanları, arkası), köprüüstü kanatları,
  // kıç güverte; aralarında merdivenler. Her bölge bir alan + zemin yüksekliği; bir adımda en çok WALK_STEP
  // yükseklik farkı aşılır (merdivenler eğimli bölge), böylece kat kenarından düşülmez ya da duvara tırmanılmaz.
  const L1Y = DECK + 2.17, WGY = DECK + 4.21, FCY = DECK + 1.22, WALK_STEP = 0.3;
  const inR = (x, z, r) => x > r[0] && x < r[2] && z > r[1] && z < r[3];
  const mirror = r => [[r[0], r[1], r[2], r[3]], [-r[2], r[1], -r[0], r[3]]];
  const ST1 = mirror([1.9, 10.2, 2.5, 11.95]), STF = mirror([1.7, -13.3, 2.2, -11.75]), STK = mirror([1.58, 18.7, 2.22, 20.36]), STX = mirror([0.42, 12.32, 2.92, 12.88]);
  const ramp = (r, a0, a1, y0, y1, axis) => ({ c: (x, z) => inR(x, z, r), y: (x, z) => { const v = axis === 'z' ? z : Math.abs(x); const k = Math.max(0, Math.min(1, (v - a0) / (a1 - a0))); return y0 + (y1 - y0) * k; } });
  const BITTS = [-3.4, -1, 9.2].flatMap(z => mirror([halfBreadth(z, DECK) - 0.29, z - 0.36, halfBreadth(z, DECK) + 0.2, z + 0.36]));   // babalar
  const MAIN_BLOCK = [...DECK_BLOCK, ...BITTS, ...mirror([1.15, 9.35, 1.65, 9.85]), ...mirror([1.35, -11.75, 1.85, -11.25]), ...ST1, ...STF];
  const FC_BLOCK = [[-1.02, -15.6, 1.02, -14.4], ...mirror([1.55, -14.62, 1.9, -13.98]), ...mirror([0.55, -18.0, 1.2, -17.1]), ...mirror([0.8, -19.05, 1.45, -18.45])];
  const L1_BLOCK = [[-2.45, 12.95, 2.45, 18.27], ...mirror([0.42, 12.32, 2.3, 12.88])];   // merdivenin yüksek ucunun altından yan geçide geçilir
  const ST_BLOCK = [[-0.9, 20.88, 0.9, 21.42], ...mirror([2.46, 20.88, 2.76, 21.52]), ...mirror([0.88, 20.82, 1.6, 21.48]), ...STK];
  const WING_BLOCK = [...mirror([3.25, 13.1, 3.66, 13.5]), ...STX];
  const WALK = [
    { c: (x, z) => z > -12.9 && z < 11.75 && Math.abs(x) < halfBreadth(z, DECK) - SIDE && !MAIN_BLOCK.some(r => inR(x, z, r)), y: () => DECK },
    { c: (x, z) => z > 11.6 && z < 18.4 && Math.abs(x) > 2.42 && !ST1.some(r => inR(x, z, r)) && Math.abs(x) < halfBreadth(z, DECK) - 0.13, y: () => DECK },   // köşkün iki yanındaki geçit (ana güverte kapıları)
    { c: (x, z) => z > -19.0 && z < -13.18 && Math.abs(x) < halfBreadth(z, FCY) - SIDE && !FC_BLOCK.some(r => inR(x, z, r)), y: () => FCY },
    { c: (x, z) => z > 11.92 && z < 18.78 && Math.abs(x) < 2.6 && !L1_BLOCK.some(r => inR(x, z, r)), y: () => L1Y },
    { c: (x, z) => z > 18.3 && z < 21.58 && Math.abs(x) < halfBreadth(z, DECK) - 0.13 && !ST_BLOCK.some(r => inR(x, z, r)), y: () => DECK },   // kıç güverte: köşkün arkasında bir yandan öbürüne
    { c: (x, z) => Math.abs(x) > 2.5 && Math.abs(x) < 3.55 && z > 12.22 && z < 14.75 && !WING_BLOCK.some(r => inR(x, z, r)), y: () => WGY },
    ...ST1.map(r => ramp(r, 10.2, 11.95, DECK, L1Y, 'z')),
    ...STF.map(r => ramp(r, -11.8, -13.25, DECK, FCY, 'z')),
    ...STK.map(r => ramp(r, 20.35, 18.92, DECK, L1Y, 'z')),
    ...STX.map(r => ramp(r, 0.45, 2.9, L1Y, WGY - 0.04, 'x'))
  ];
  function floorAt(x, z, cur) {                         // bu noktada, şu anki zemine yakın en yüksek zemin (yoksa null)
    let best = null;
    for (const W of WALK) if (W.c(x, z)) { const y = W.y(x, z); if (Math.abs(y - cur) <= WALK_STEP && (best == null || y > best)) best = y; }
    return best;
  }
  const deckPos = { x: 0, z: 0, f: DECK, ok: false };
  function deckClamp(P, reset) {
    if (reset || !deckPos.ok || Math.hypot(P.x - deckPos.x, P.z - deckPos.z) > 0.8) {   // yeni başlangıç: ana güverteye yerleş
      deckClampMain(P); Object.assign(deckPos, { x: P.x, z: P.z, f: DECK, ok: true }); return;
    }
    // küçük adımlarla ilerle; engelde duvar boyunca kay
    const n = Math.max(1, Math.ceil(Math.hypot(P.x - deckPos.x, P.z - deckPos.z) / 0.04));
    const dx = (P.x - deckPos.x) / n, dz = (P.z - deckPos.z) / n;
    for (let i = 0; i < n; i++) {
      const x = deckPos.x, z = deckPos.z; let f;
      if ((f = floorAt(x + dx, z + dz, deckPos.f)) != null) { deckPos.x = x + dx; deckPos.z = z + dz; }
      else if ((f = floorAt(x + dx, z, deckPos.f)) != null) deckPos.x = x + dx;
      else if ((f = floorAt(x, z + dz, deckPos.f)) != null) deckPos.z = z + dz;
      else break;
      deckPos.f = f;
    }
    P.x = deckPos.x; P.z = deckPos.z; P.y = deckPos.f + EYE_H;
  }
  function fpEyeDefault(k) {
    const v = fpEye0(k); if (k === 'deck') return v; v.y = (LOC[k].scene.userData.box?.y0 || 0) + EYE_H + (k === 'bridge' ? 0.05 : 0); const L = LOC[k], N = roomNav(L, L.floors ? L.floor || 0 : 0); L.lastOk = null; if (N && !N.ok(v.x, v.z)) { const n = N.near(v); v.x = n.x; v.z = n.z; } return v;
  }
  function fpEye0(k) {
    if (k === 'deck') return new THREE.Vector3(-2.72, DECK + EYE_H, 10.4);   // iskele geçidinde, köşkün önünde, pruvaya bakarak
    if (LOC[k].eye0 && !(LOC[k].floors && LOC[k].floor)) return LOC[k].eye0.clone();   // odaya özel başlangıç noktası
    const L = LOC[k], bx = L.scene.userData.box, y0 = L.cam.yaw0 ?? 0, m = Math.max(0.3, Math.min(bx.w, bx.d) * 0.22);   // duvardan biraz içeride: arkaya dönünce duvara yapışık kalmasın
    const fx = Math.sin(y0), fz = Math.cos(y0);         // bakışın tersi yönünde (yatayda) duvara yaslan
    const tx = fx > 0.01 ? bx.w / 2 - m : fx < -0.01 ? -bx.w / 2 + m : 0, tz = fz > 0.01 ? bx.d / 2 - m : fz < -0.01 ? -bx.d / 2 + m : 0;
    return new THREE.Vector3(tx, (bx.y0 || 0) + Math.min(bx.h - 0.2, bx.h * 0.78), tz);
  }
  function fpClamp(P) {
    if (active === 'deck') { if (P === cam.gEye) deckClamp(P); return; }
    const bx = LOC[active].scene.userData.box, m = 0.22;
    P.x = Math.max(-bx.w / 2 + m, Math.min(bx.w / 2 - m, P.x)); P.z = Math.max(-bx.d / 2 + m, Math.min(bx.d / 2 - m, P.z)); const y0 = bx.y0 || 0; P.y = Math.max(y0 + 0.5, Math.min(y0 + bx.h - 0.15, P.y));
    // oyuncu da eşyanın içinden geçmez: masa, dümen, makine, merdiven çevresinden dolanır (duvar boyunca kayar)
    if (P !== cam.gEye) return; const L = LOC[active], N = roomNav(L, L.floor || 0); if (!N) return; const q = L.lastOk;
    if (!N.ok(P.x, P.z)) { if (q && q.y0 === y0 && N.ok(q.x, q.z)) { if (N.ok(P.x, q.z)) P.z = q.z; else if (N.ok(q.x, P.z)) P.x = q.x; else { P.x = q.x; P.z = q.z; } } else { const n = N.near(P); P.x = n.x; P.z = n.z; } }
    L.lastOk = { x: P.x, z: P.z, y0 };
  }
  // Koridor gibi iki katlı yerlerde kat değiştir: kamera o katın kutusuna geçer
  function setFloor(n) {
    const L = LOC[active]; if (!L?.floors) return;
    L.floor = Math.max(0, Math.min(L.floors.length - 1, n)); L.scene.userData.box.y0 = L.floors[L.floor]; useShade();
    cam.gEye = fpEyeDefault(active); cam.eye.copy(cam.gEye); cam.gYaw = cam.yaw = cam.yaw0 ?? 0;
  }
  function roomStart(k) {
    if (LOC[k].floors && LOC[k].floor == null) LOC[k].floor = 0;
    cam.fp = true; cam.yaw = cam.yaw0 ?? 0; cam.pitch = ROOM_PITCH; cam.pitchR = [-0.95, 1.25];
    cam.zoom = 1; cam.eye = fpEyeDefault(k); cam.gEye = cam.eye.clone();
  }
  const _lk = new THREE.Vector3();
  const CREW_ORDER = ['riza', 'hamdi', 'yasar', 'levan', 'deniz', 'nehir', 'tarik'];
  const clock = { last: performance.now() / 1000, elapsedTime: 0, getDelta() { const n = performance.now() / 1000, d = n - this.last; this.last = n; this.elapsedTime += d; return d; } };
  let running = true, raf = 0;
  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta()); const t = clock.elapsedTime;
    const L = LOC[active];
    // Kamera: dokunuşlar hedef değerleri değiştirir, kamera oraya yumuşakça gider; parmak bırakılınca savrulma sönerek sürer
    if (!drag && !pinch && (Math.abs(vel.yaw) > 0.002 || Math.abs(vel.pitch) > 0.002)) {
      cam.gYaw = clampYaw(cam.gYaw + vel.yaw * dt); cam.gPitch = Math.max(cam.pitchR[0], Math.min(cam.pitchR[1], cam.gPitch + vel.pitch * dt));
      const dec = Math.exp(-dt * 3.2); vel.yaw *= dec; vel.pitch *= dec;
    }
    if (cam.gYaw != null) {
      const k = 1 - Math.exp(-dt * 13);
      cam.yaw += (cam.gYaw - cam.yaw) * k; cam.pitch += (cam.gPitch - cam.pitch) * k; cam.zoom = zoomOf(cam) + (cam.gZoom - zoomOf(cam)) * k;
      cam.target.lerp(cam.gTarget, k);
    }
    { const on = fpOn(); if (stickEl._on !== on) { stickEl._on = on; stickEl.style.display = on ? '' : 'none'; if (!on && stick) stickEnd(); (canvas.closest('#app') || document.body).classList.toggle('fpmode', on); } }
    if (fpOn() && cam.eye) {
      // sanal joystick: ileri/geri ve yana yürü (bakılan yöne göre); yürürken hafif baş sallantısı
      let walking = 0;
      if (stick && (stick.fx || stick.fy)) {
        const sp = (active === 'deck' ? 1.9 : 1.0) * dt, sy = Math.sin(cam.yaw), cy2 = Math.cos(cam.yaw);
        cam.gEye.x += (-sy * stick.fy + cy2 * stick.fx) * sp; cam.gEye.z += (-cy2 * stick.fy - sy * stick.fx) * sp; fpClamp(cam.gEye);
        walking = Math.min(1, Math.hypot(stick.fx, stick.fy));
      }
      bobT += dt * 8.5 * walking; bobA += ((walking ? 1 : 0) - bobA) * Math.min(1, dt * 6);
      cam.eye.lerp(cam.gEye, 1 - Math.exp(-dt * 10)); fpClamp(cam.eye);
      camera.position.copy(cam.eye); camera.position.y += Math.sin(bobT * 2) * 0.012 * bobA; camera.position.x += Math.cos(bobT) * 0.006 * bobA * Math.cos(cam.yaw);
      const cp = Math.cos(cam.pitch);
      _lk.set(cam.eye.x - Math.sin(cam.yaw) * cp, cam.eye.y - Math.sin(cam.pitch), cam.eye.z - Math.cos(cam.yaw) * cp); camera.lookAt(_lk);
      const fov = FP_FOV[0] + (FP_FOV[1] - FP_FOV[0]) * (zoomOf(cam) - ZR()[0]) / (ZR()[1] - ZR()[0]);
      if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    } else {
    const d = (cam.distNow || cam.dist) * zoomOf(cam);
    // Güvertede gökyüzüne bakış: eğim alt sınırın altına inince kamera yükseklikte kalır, bakış yukarı kalkar
    const P0 = 0.04, pc = Math.max(P0, cam.pitch), look = Math.min(1.25, Math.max(0, P0 - cam.pitch) * 1.25);
    const cx = Math.sin(cam.yaw) * Math.cos(pc), cy = Math.sin(pc), cz = Math.cos(cam.yaw) * Math.cos(pc);
    camera.position.set(cam.target.x + cx * d, cam.target.y + cy * d, cam.target.z + cz * d);
    if (active !== 'deck') {   // oda içinde kal: kamera duvarların, tavanın ve zeminin içinde
      const bx = LOC[active]?.scene?.userData?.box;
      if (bx) { const m = 0.18, P = camera.position;
        P.x = Math.max(-bx.w / 2 + m, Math.min(bx.w / 2 - m, P.x)); P.z = Math.max(-bx.d / 2 + m, Math.min(bx.d / 2 - m, P.z)); P.y = Math.max(0.35, Math.min(bx.h - 0.12, P.y)); }
    }
    if (look > 0) { _lk.copy(cam.target); _lk.y += Math.tan(look) * d * Math.cos(pc); camera.lookAt(_lk); } else camera.lookAt(cam.target);
    }
    lightK += ((lightsOn ? 1 : 0) - lightK) * Math.min(1, dt * 2.5);
    if (active !== 'deck') {   // oda ışığı: lambalar (lightK) + pencereden gün ışığı (gece azalır)
      const day = mood === 'night' ? 0.15 : mood === 'dusk' ? 0.55 : 1, on = lightK;
      roomU.uAmb.value.setRGB(0.24 + 0.34 * on + 0.14 * day + (1 - on) * 0.04, 0.2 + 0.36 * on + 0.14 * day, 0.2 + 0.36 * on + 0.15 * day);
      const lampK = roomU.uCorn.value ? 1 : 0, sk = 0.42 - 0.2 * lampK;     // lamba ışığı varsa genel ışıktan düşülür
      roomU.uSun.value.setRGB(0.18 + sk * on + 0.1 * day, 0.15 + (sk - 0.02) * on + 0.1 * day, 0.15 + (sk - 0.06) * on + 0.1 * day);
      roomU.uLC.value.setRGB(0.52 * on, 0.48 * on, 0.4 * on);
      roomU.uSky.value.setRGB(0.1 * day, 0.11 * day, 0.13 * day);
    }
    portal = active !== 'deck' && (ready || firstFrame) ? findPortal(L) : null;
    const ctr = active === 'deck' ? cam.target : vCtr;
    if (active === 'deck' || portal) {      // camdan güverte görünüyorsa deniz, gökyüzü ve gemi de işler
      // Dalgalar
      // Okyanus ve gökyüzü (Catch & Capital): hedef ışık durumuna yumuşak geçiş
      {
        const mk = mood === 'dusk' ? 'dusk' : mood === 'night' ? 'night' : 'day';
        const tg = { day: mk === 'day' ? 1 : mk === 'dusk' ? 0.3 : 0, dusk: mk === 'dusk' ? 1 : 0, night: mk === 'night' ? 1 : 0, storm: Math.max(weather === 'rain' ? 0.6 : weather === 'cloudy' ? 0.3 : 0, seaState === 'storm' ? 0.85 : seaState === 'moderate' ? 0.25 : 0) };
        const kk = Math.min(1, dt * 0.8); let ch = 0;
        for (const key of ['day', 'dusk', 'night', 'storm']) { const d = tg[key] - LT[key]; if (Math.abs(d) > 0.002) { LT[key] += d * kk; ch = 1; } }
        LT.sun.lerp(SKY[mk].dir.clone().normalize(), kk).normalize();
        ccFog.color.copy(fogObj.color); ccFog.density = 0.0011 * (1 + LT.storm * 2.2 + (weather === 'rain' ? 1.2 : 0));
        if (ch && t - ccSetT > 0.4 || !ccSetT) { ccSetT = t || 0.01; ccSky.set(LT); }
        ccSky.update(t, ctr);
        ocean.update(t, ctr, LT, ccFog, weather === 'rain');
        // deniz durumu yavaşça değişir (çarşaf ↔ fırtına)
        if (Math.abs(seaTarget - seaF) > 0.01) { seaF += (seaTarget - seaF) * Math.min(1, dt * 0.25); ocean.setWaves(seaF, 0.6); }
      }
      foamU.uT.value = t;
      foamU.uLight.value += ((mood === 'night' ? 0.16 : mood === 'dusk' ? 0.62 : 1) - foamU.uLight.value) * Math.min(1, dt * 2);
      wetU.value += ((DBG_WET ?? wetTarget) - wetU.value) * Math.min(1, dt * 0.6);
      { // gemi dalgaların üstünde: baş/kıç/iskele/sancak yüksekliklerinden yükseklik, baş-kıç ve yalpa (yumuşatılmış)
        const yb = ocean.surf(0, -18, t), ys = ocean.surf(0, 17, t), yp = ocean.surf(-3, 0, t), yr = ocean.surf(3, 0, t);
        const ty = (yb + ys + yp + yr) / 4 * 0.6, tpx = Math.atan2(yb - ys, 35) * 0.5, trz = Math.atan2(yr - yp, 6) * 0.35;
        ship.position.y += (ty - ship.position.y) * Math.min(1, dt * 2); ship.rotation.x += (tpx - ship.rotation.x) * Math.min(1, dt * 2); ship.rotation.z += (trz - ship.rotation.z) * Math.min(1, dt * 2);
      }
      const sk = SKY[mood === 'dusk' ? 'dusk' : mood === 'night' ? 'night' : 'day'];
      applySky(mood === 'dusk' ? 'dusk' : mood === 'night' ? 'night' : 'day');
      tmp.bot.setHex(sk.fog);
      const ovcT = weather === 'rain' ? 1 : weather === 'cloudy' ? 0.62 : 0;
      ovcU.value += (ovcT - ovcU.value) * Math.min(1, dt * 0.8);
      const ovc = ovcU.value, rk = Math.max(0, (ovc - 0.7) / 0.3);
      rainU.uT.value = t; rainU.uRain.value += ((weather === 'rain' ? 1 : 0) - rainU.uRain.value) * Math.min(1, dt * 0.8);
      rain.visible = rainU.uRain.value > 0.02; rain.position.set(ctr.x, 0, ctr.z);
      domeMat.opacity = Math.min(0.97, ovc * 1.05); domeMat.color.copy(DOME_COL[mood === 'dusk' ? 'dusk' : mood === 'night' ? 'night' : 'day']);
      tmp.bot.lerp(domeMat.color, ovc * 0.85); fogObj.color.lerp(tmp.bot, Math.min(1, dt * 2));
      roomSky.value.copy(fogObj.color);
      fogObj.near = 300 - ovc * 200; fogObj.far = 2600 - ovc * 1800 - rk * 300;
      for (const hm of hazeMats) hm.color.copy(fogObj.color);
      { const nk = mood === 'night' ? 0.25 : mood === 'dusk' ? 0.65 : 1, sk2 = (1 - ovc * 0.7) * nk;
        liteU.uSunDir.value.copy(sk.dir).normalize();
        liteU.uSun.value.setRGB(0.45 * sk2, (mood === 'dusk' ? 0.33 : 0.43) * sk2, (mood === 'dusk' ? 0.24 : 0.4) * sk2);
        const na = mood === 'night' ? 0.35 : 1; liteU.uAmb.value.setRGB((0.5 * nk + 0.03) * na, (0.52 * nk + 0.04) * na, (0.55 * nk + 0.07) * na); liteU.uSky.value.setRGB(0.12 * nk, 0.13 * nk, 0.15 * nk); }
      const pk = Math.min(0.85, 0.3 + ovc * 0.45);
      port.traverse(o => { if (o.isMesh && o.userData.mat0 && o.material !== o.userData.mat0 && o.material.color) o.material.color.copy(o.userData.mat0.color).lerp(fogObj.color, pk); });
      hemi.intensity += (sk.hemi * (1 + ovc * 0.35) * envComp - hemi.intensity) * dt * 2; sun.intensity += (sk.sun * (1 - ovc * 0.78) - sun.intensity) * dt * 2;
      moon.intensity += ((mood === 'night' ? 0.35 : 0) - moon.intensity) * dt * 2;
      bounce.intensity += ((mood === 'night' ? 0.05 : mood === 'dusk' ? 0.25 : 0.45) * envComp - bounce.intensity) * dt * 2;
      deckExp += (sk.exp * (NOENV ? 1.3 : 1) - deckExp) * dt * 2; if (active === 'deck') renderer.toneMappingExposure = deckExp;
      const dark = mood === 'night' ? 1 : mood === 'dusk' ? 0.55 : 0;
      stars.material.opacity += ((mood === 'night' ? 0.9 * (1 - ovc) : 0) - stars.material.opacity) * dt * 1.5;
      for (const n of seaNormals) { n.offset.x += dt * 0.006; n.offset.y += dt * 0.004; }
      winMat.emissiveIntensity = lightK * (0.8 + dark * 2.2); portSet.emissiveIntensity = 0;
      deckLamp.material.opacity = lightK * dark * 0.25;
      mastLight.material.color.setScalar(0.4 + lightK * 0.6);
      portLights.material.opacity = Math.min(1, 0.15 + dark * 1.4);
      beacon.material.opacity = (Math.sin(t * 2.4) > 0.6 ? 1 : 0.05) * (0.4 + dark);
      for (const p of smoke) {
        p.userData.t = (p.userData.t + dt * 0.25) % 1; const k = p.userData.t;
        p.position.set(Math.sin(k * 5 + t) * 0.3 + k * 1.5, DECK + 7.25 + k * 5, 17.55 + k * 2);
        p.scale.setScalar(0.5 + k * 1.6); p.material.opacity = lightK * 0.35 * (1 - k);
      }
      if (flagMesh && flagBase) {   // bayrak dalgası: gönderde sabit, uca doğru büyüyen dalga
        const pa = flagMesh.geometry.attributes.position, A = pa.array;
        for (let i = 0; i < A.length; i += 3) { const x = flagBase[i], y = flagBase[i + 1], k = x / 1.05;
          A[i + 2] = k * (Math.sin(x * 5.2 - t * 6.5 + y * 1.4) * 0.09 + Math.sin(x * 9 - t * 9.1) * 0.025);
          A[i] = x - k * k * 0.06; A[i + 1] = y - k * k * 0.05; }
        pa.needsUpdate = true; flagMesh.geometry.computeVertexNormals();
      }
      for (const l of navLights) l.visible = mood !== 'day' || lightK > 0.5;
    }
    if (active !== 'deck' && L.update) {
      renderer.toneMappingExposure = 1.0;
      const busy = Object.values(crew).some(g => g.userData.loc === active && g.userData.mode === 'job');
      if (!L.hands) { L.hands = []; L.scene.traverse(o => { if (o.name === 'hourHand' || o.name === 'minuteHand') L.hands.push(o); }); }
      if (lastState) for (const h of L.hands) h.rotation.z = -(lastState.clock || 0) / (h.name === 'hourHand' ? 720 : 60) * Math.PI * 2;   // duvar saatleri oyunun saatini gösterir
      L.update(t, lastState, lightK, dt, busy); if (L.wear) L.wear.tick(t);
      for (const wl of (L.scene.userData.walls || [])) wl.g.visible = !(camera.position[wl.axis] * wl.sign > Math.abs(wl.lim) + 0.05);
    }
    if (t - wanderT > 1) { wanderT = t; wanderTick(); }
    talkStep(t);
    // Mürettebat (yalnız bu bölümdekiler)
    for (const g of Object.values(crew)) { const u = g.userData, f = u.fs || (u.fs = new THREE.Vector3()); u.went = u.fsL === u.loc ? Math.hypot(g.position.x - f.x, g.position.z - f.z) / Math.max(dt, 0.001) : 9; f.copy(g.position); u.fsL = u.loc; }
    for (const [id, g] of Object.entries(crew)) {
      const u = g.userData; if (u.loc !== active && u.exiting) { u.exiting = false; u.exitDone = true; u.path = []; if (lastState) setTimeout(() => setState(lastState), 0); }   // kapıya yürürken oyuncu odadan çıktıysa orada donup kalmaz, işine gider
      if (u.loc !== active && !(portal && u.loc === 'deck')) continue;
      const hd = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
      if (u.mode === 'idle' && !u.path.length && hd(g.position, u.target) < 0.5 && hd(g.position, u.target) > 0.05 && peers(g).some(o => hd(o.position, u.target) < R_PERS && o.position.distanceTo(o.userData.target) < 0.05)) { u.target.x = g.position.x; u.target.z = g.position.z; }
      if (u.path.length && hd(g.position, u.target) < 0.06) { g.position.y = u.target.y; u.target.copy(u.path.shift()); }
      if (!u.seg || !u.seg.t.equals(u.target)) u.seg = { t: u.target.clone(), y0: g.position.y, len: Math.max(0.001, hd(g.position, u.target)) };
      if (u.mode === 'idle' && !u.path.length && !u.exiting && u.loc === active && u.loc !== 'deck' && !LOC[u.loc].floors) {   // kalabalıkta itilip eşyanın dibinde kaldıysa kimseyi beklemeden en yakın boş yere çıkar
        const RN = crewNav(LOC[u.loc]), p = g.position; if (RN && !RN.ok(p.x, p.z)) { const n = RN.near(p), d = hd(n, p); if (d > 0.04) { const k = Math.min(1, dt * 1.2 / d); p.x += (n.x - p.x) * k; p.z += (n.z - p.z) * k; u.target.x = p.x; u.target.z = p.z; } } }
      const dv = u.target.clone().sub(g.position); dv.y = 0;
      const dist = dv.length();
      if (dist > 0.05 && u.mode === 'idle' && !u.exiting && !u.yield) { u.stT = (u.stT || 0) + dt; if (u.stT > 4) { if (u.stP && hd(u.stP, g.position) < 0.12) { u.path = []; u.target.copy(g.position); } u.stT = 0; u.stP = g.position.clone(); } } else { u.stT = 0; u.stP = null; }   // yolu biri kapatmışsa olduğu yerde durur, yerinde yürümez
      if (u.exiting && !u.path.length && dist > 0.05 && dist < 0.5 && u.blkT > 0.3) { u.target.x = g.position.x; u.target.z = g.position.z; continue; }   // kapının önü kalabalık: eşikten içeri girmiş sayılır
      let clip, over = null; u.seated = u.mode === 'sit' && dist <= 0.05 && Math.abs(Math.atan2(Math.sin(u.face - g.rotation.y), Math.cos(u.face - g.rotation.y))) < 0.12;   // önce masaya döner, sonra oturur
      if (dist > 0.05) {
        dv.normalize(); const ox = g.position.x, oz = g.position.z, dx0 = dv.x, dz0 = dv.z, st = Math.min(dist, dt * 1.5);
        u.sitT = u.mode === 'sit' && !u.path.length && dist < 0.9 ? (u.sitT || 0) + dt : 0;   // sandalyesinin dibinde oturanlardan kaçarken takılmasın
        if (u.sitT < 2) avoid(g, dv, u.path.length === 0 && dist < 0.5);
        if (!stairHold(g)) g.position.addScaledVector(dv, st);
        // başkasından kaçarken küpeşteye, merdivene ya da kapağa girmesin: o adımda kendi yolundan yürür
        if (u.loc === 'deck' && Math.abs(g.position.y - DECK) < 0.03 && !crewFree(g.position.x, g.position.z)) { g.position.x = ox + dx0 * st; g.position.z = oz + dz0 * st; dv.set(dx0, 0, dz0); }
        const RN = u.loc !== 'deck' && !LOC[u.loc].floors && u.loc === active ? crewNav(LOC[u.loc]) : null;
        if (RN && !RN.ok(g.position.x, g.position.z) && RN.ok(ox, oz)) { g.position.x = ox + dx0 * st; g.position.z = oz + dz0 * st; dv.set(dx0, 0, dz0); }
        // merdivende: yükseklik yürünen yolla orantılı değişir
        const k = 1 - Math.min(1, hd(g.position, u.target) / u.seg.len); g.position.y = u.seg.y0 + (u.target.y - u.seg.y0) * k;
        turnTo(g, Math.atan2(dv.x, dv.z), dt * 8);
        u.blkT = u.went < 0.25 ? (u.blkT || 0) + dt : 0;                  // önü kapalı: yerinde adım atmaz, bekler
        clip = u.blkT > 0.3 ? 'stand' : 'walk';
      } else {
        g.position.y = u.target.y;
        if (u.exiting && !u.path.length) {            // kapıdan girdi: bir sonraki bölüme geç
          u.exiting = false; u.exitDone = true; g.visible = false; if (lastState) setTimeout(() => setState(lastState), 0);
        }
        turnTo(g, u.faceTo ?? u.face, dt * 4);
        const smoking = u.mode === 'idle' && u.wander?.smoke != null && !u.path.length;
        clip = u.fishBreak === 'sit' ? 'sit2' : u.fishBreak === 'stand' ? 'stand' : u.mode === 'job' ? JOB_CLIP[u.job] || 'stand' : u.mode === 'sleep' ? 'lie' : u.mode === 'sit' ? (u.seated || u.act ? 'sit2' : 'stand') : id === 'riza' && lastState?.phase === 'night' && lastState.nightCard === 's1n_stars' ? 'smoke' : u.talk ? 'talk' : u.wave ? 'wave' : smoking ? 'smoke' : IDLE_CLIP[id];
        over = u.mode === 'sit' && u.relax ? 'smoke' : null;
        if (clip === 'smoke' || over) smokeStep(g);
      }
      const tea = u.seated && u.loc === 'mess' && LOC.mess.tea?.[id];         // masada: çayını gerçekten eline alır
      if (tea) { if (!u.act || u.act.smoking !== u.relax) { u.act?.home(); u.act = sitAct(SMOKES[id] ? 'l' : 'r', { home: tea.position, inv: tea.quaternion.clone().invert(), cup: tea.userData.cup }, { smoke: u.relax, reach: id === 'nehir' ? 0.06 : 0, seed: SIT_SEED[id], thick: id === 'levan' ? 0.006 : 0 }); } u.act.step(dt, t, u.speaking); }
      else if (dist <= 0.05 && !u.path.length && (nTool = nightTool(id, u) || (u.mode === 'job' && u.job !== 'fish' && u.job))) {      // işin aleti elinde: kartta ne yazıyorsa onu yapar
        if (!u.act || u.act.job !== nTool) { u.act?.home(); const A = u.act = workAct(nTool); if (A) { A.home = () => g.remove(A.tool); g.add(A.tool); crewLite(g, u.loc === 'deck'); } } u.act?.step(dt, t); }
      else if (u.act) { u.act.home(); u.act = null; }
      if (u.exiting && clock.elapsedTime - (u.exitT || 0) > 40) { u.exiting = false; u.exitDone = true; if (lastState) setState(lastState); }   // takılırsa
      if (u.chef) { const on = u.loc === 'mess'; for (const c of u.chef) c.visible = on && !(c.userData.skirt && u.seated); }
      if (u.person && g.visible) { u.person.setClip(clip, clip === 'walk' ? 1.25 : 1, over); u.person.update(t, dt, u.gaze, u.act); }
    }
    separate(); yieldStep(t);
    nameTags(); LOC.mess?.setTea?.(id => active === 'mess' && crew[id].visible && crew[id].userData.loc === 'mess' && crew[id].userData.seated, coffee);
    if (active === 'deck') for (const d of DOORS) {      // yaklaşan biri varsa kapı açılır
      const near = Object.values(crew).some(c => c.visible && c.userData.loc === 'deck' && Math.hypot(c.position.x - d.at.x, c.position.z - d.at.z) < 1.0 && Math.abs(c.position.y - d.at.y) < 1.2);
      d.open += ((near ? 1 : 0) - d.open) * Math.min(1, dt * 4); d.hinge.rotation.y = -d.open * 1.75;
    }
    if (active === 'deck' && props.fish.visible) fishStep(t, dt);
    cigUpdate(dt);
    if (active === 'deck' && radarSpin) radarSpin.rotation.y += dt * 1.4;
    L.batch?.check(); if (portal) LOC.deck.batch?.check(); if (active === 'deck' || portal) liteU.uHInv.value.copy(ship.matrixWorld).invert();
    if (ready || active !== 'deck') {
      if (portal) { const bg = L.scene.background; drawPortal(portal); renderer.autoClear = false; renderer.clearDepth(); L.scene.background = null; renderer.render(L.scene, camera); L.scene.background = bg; renderer.autoClear = true; }
      else renderer.render(L.scene, camera);
      if (!firstFrame) { firstFrame = true; try { canvas.dispatchEvent(new Event('sceneready')); } catch (e) {} } }
    if (++frameNo % 30 === 0 && frameNo < 3000) guardShaders(L.scene);
  }

  // Bakışlar: bir arada duranlardan biri konuşur, dinleyen herkes ona, o da konuştuğu kişiye bakar. Kart açıksa konuşan kaptana (kameraya) bakar;
  // kaptan birine iyice yaklaşınca o da başını çevirir. Ayaktaki kişi, boynu yetmeyecekse gövdesiyle de döner.
  const NIGHT_TOOL = { en_zeynep: ['tarik', 'phone'], s2n_theft: ['levan', 'can'], n_bottle: ['levan', 'bottle'] }; let nTool = null;      // gece kartında adı geçen eşya gerçekten elinde
  const nightTool = (id, u) => { const s = lastState, q = s?.phase === 'night' && NIGHT_TOOL[s.nightCard]; return q && q[0] === id && u.mode === 'idle' ? q[1] : null; };
  const SIT_SEED = { riza: 0.62, hamdi: 0.2, yasar: 0.35, levan: 0.85, deniz: 0.5, nehir: 0.55, tarik: 0.3 };
  const talk = { spk: null, to: null, until: 0 }, headAt = g => g.userData.person.bones.Head.getWorldPosition(new THREE.Vector3()).add(_up06);
  const _up06 = new THREE.Vector3(0, 0.03, 0);
  function talkStep(t) {
    const L = Object.entries(crew).filter(([, g]) => { const u = g.userData; return g.visible && u.person && u.loc === active && !u.exiting && !u.path.length && !u.job && !u.fishBreak && u.wander?.smoke == null && ['sit', 'idle'].includes(u.mode) && Math.hypot(g.position.x - u.target.x, g.position.z - u.target.z) < 0.06; });
    for (const g of Object.values(crew)) { const u = g.userData; u.gaze = null; u.faceTo = null; u.speaking = false; u.look = null; }
    const card = lastState?.phase === 'night' && lastState.nightCard && nightOf(lastState.nightCard, lastState.pair)?.loc === active ? CREW_SPEAKER[lastState.nightCard] : null, ids = L.map(x => x[0]), near = (a, b) => crew[a].position.distanceTo(crew[b].position) < 2.6, cam3 = camera.position;
    if (ids.length > 1 && (t > talk.until || !ids.includes(talk.spk) || !ids.includes(talk.to))) {
      const pool = ids.filter(i => ids.some(j => j !== i && near(i, j)) && !crew[i].userData.act?.sipping), next = pool.includes(talk.to) && Math.random() < 0.6 ? talk.to : pool[Math.random() * pool.length | 0];
      const hear = next ? ids.filter(j => j !== next && near(next, j)) : []; talk.spk = next || null; talk.to = hear[Math.random() * hear.length | 0] || null; talk.until = t + 3.5 + Math.random() * 4;
    }
    for (const [id, g] of L) {
      const u = g.userData, nt = nightTool(id, u); let who = null; if (nt === 'phone') continue;      // telefonuna bakıyor
      if (nt === 'can') who = 'kaptan';                                                            // suçüstü: gözü kaptanda
      else if (card && ids.includes(card)) who = id === card ? 'kaptan' : near(id, card) ? card : null;
      else if (talk.spk && ids.length > 1) who = id === talk.spk ? talk.to : near(id, talk.spk) ? talk.spk : null;
      if (u.mode === 'idle' && fpOn() && Math.hypot(cam3.x - g.getWorldPosition(_lk2).x, cam3.z - _lk2.z) < 1.3) who = 'kaptan';
      if (who === 'kaptan' && u.mode === 'sit') { const p = g.getWorldPosition(_lk2), a = Math.atan2(cam3.x - p.x, cam3.z - p.z) - u.face; if (Math.cos(a) < 0.17) who = null; }   // kaptan arkasındaysa boynunu burmaz
      if (!who || (who !== 'kaptan' && !ids.includes(who))) continue;
      u.look = who; u.speaking = id === (card && ids.includes(card) ? card : talk.spk); u.gaze = who === 'kaptan' ? cam3.clone() : headAt(crew[who]);
      if (u.mode === 'idle') { const p = g.getWorldPosition(_lk2), a = Math.atan2(u.gaze.x - p.x, u.gaze.z - p.z), d = Math.atan2(Math.sin(a - u.face), Math.cos(a - u.face)); if (Math.abs(d) > 0.7) u.faceTo = u.face + d - Math.sign(d) * 0.6; }
    }
  }
  const _lk2 = new THREE.Vector3();

  // Çarpışma önleme: yürüyen kişi önündekini görür ve sağından dolaşır (ikisi de yürüyorsa ikisi de sağa kayar,
  // karşılaşınca çarpışmazlar); çok yaklaşınca itilir. Duran iki kişi üst üste gelirse boşta olan kenara çekilir.
  // Merdivende/kapıda (yükseklik farkı olanlar) ve oturan/yatanlar itilmez.
  const R_PERS = 0.42, _o = new THREE.Vector3();
  const peers = g => Object.values(crew).filter(o => o !== g && o.visible && o.userData.loc === g.userData.loc && Math.abs(o.position.y - g.position.y) < 0.8);
  function avoid(g, dir, nearEnd) {
    let sx = 0, sz = 0;
    for (const o of peers(g)) {
      if (g.userData.mode === 'sit' && o.userData.seated) continue;   // salondaki şerit oturanların arkasından zaten açık geçer; onlardan kaçıp duvara sürtünmesin
      const rx = o.position.x - g.position.x, rz = o.position.z - g.position.z, d = Math.hypot(rx, rz);
      if (d > 1.1 || d < 1e-4) continue;
      const ahead = (rx * dir.x + rz * dir.z) / d; if (ahead < 0.2) continue;         // yalnız önümüzdekiler
      if (nearEnd && o.userData.target && Math.hypot(o.userData.target.x - g.userData.target.x, o.userData.target.z - g.userData.target.z) < 0.3) continue;
      const cross = dir.x * rz - dir.z * rx, side = cross > 0.05 ? -1 : 1;              // diğeri solda → sağa; tam öndeyse sağa
      const w = (1 - d / 1.1) * ahead * 1.6;
      sx += -dir.z * side * w; sz += dir.x * side * w;
    }
    if (sx || sz) { dir.x += sx; dir.z += sz; dir.normalize(); }
  }
  // Duvar ve eşya bilgisiyle ayırma: itilen kişi duvara dayanmışsa kenardan kayar, o da olmazsa öbürü çekilir. Sonunda hâlâ R_TOUCH'tan yakın
  // kalan varsa yürüyenler o kareyi yerinde bekler: kare başında ayrı olan iki kişi hiçbir karede birbirine değmez.
  const R_TOUCH = 0.3, isFixed = g => ['sit', 'sleep'].includes(g.userData.mode) || !!g.userData.fishBreak, far = g => Math.hypot(g.position.x - g.userData.target.x, g.position.z - g.userData.target.z) > 0.05;
  const standOk = g => { const u = g.userData, L = LOC[u.loc]; if (u.loc === 'deck') { const flat = Math.abs(g.position.y - DECK) < 0.03; return flat ? (x, z) => crewFree(x, z) : null; } if (L.floors) return (x, z) => true; const N = crewNav(L); return N ? (x, z) => N.ok(x, z) : () => true; };
  const TURN = [0, 0.7, -0.7, 1.25, -1.25, 1.6, -1.6];
  function shove(g, nx, nz, m) {                                    // (nx,nz) yönüne m kadar; olmadıysa false
    const ok = standOk(g), p = g.position; if (!ok) return false; const was = ok(p.x, p.z);
    for (const a of TURN) { const c = Math.cos(a), s = Math.sin(a), x = p.x + (nx * c - nz * s) * m, z = p.z + (nx * s + nz * c) * m; if (was && !ok(x, z)) continue; const w = far(g); p.x = x; p.z = z; if (!w) { g.userData.target.x = x; g.userData.target.z = z; } return true; }
    return false;
  }
  // Dış merdiven tek kişilik: yukarı çıkacak kişi, inen varsa aşağıda bekler; kapıdan inecek kişi, çıkan varsa öbür yandan iner
  const onStair = g => g.userData.loc === 'deck' && g.position.y > DECK + 0.03, goesUp = g => (g.userData.path[g.userData.path.length - 1] || g.userData.target).y > DECK + 1, ghost = g => onStair(g) && g.userData.blkT > 5;
  const stairHold = g => g.userData.loc === 'deck' && !onStair(g) && g.userData.target.y > DECK + 0.1 && Object.values(crew).some(o => o !== g && o.visible && onStair(o) && !goesUp(o) && Math.sign(o.position.x) === Math.sign(g.position.x));
  const stairUpBusy = sd => Object.values(crew).some(o => o.visible && o.userData.loc === 'deck' && goesUp(o) && far(o) && (Math.sign(o.position.x) || 1) === sd && (onStair(o) || Math.hypot(o.position.x - sd * 2.2, o.position.z - 9.95) < 0.6));
  function separate() {
    const list = Object.values(crew).filter(g => g.visible && g.userData.loc === active), pair = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (Math.abs(list[i].position.y - list[j].position.y) < 0.8 && !(isFixed(list[i]) && isFixed(list[j]))) pair.push([list[i], list[j]]);
    const gap = (a, b) => Math.hypot(b.position.x - a.position.x, b.position.z - a.position.z);
    for (let it = 0; it < 5; it++) {
      let any = false;
      for (const [a, b] of pair) {
        const d = gap(a, b); if (d >= R_PERS - 0.002) continue;
        const wa = far(a), wb = far(b), mv = (g, w, ow) => !isFixed(g) && (w || g.userData.mode === 'idle') ? 1 : 0; let ka = mv(a, wa, wb), kb = mv(b, wb, wa); if (!ka && !kb) continue; any = true;
        const nx = d > 1e-4 ? (b.position.x - a.position.x) / d : 1, nz = d > 1e-4 ? (b.position.z - a.position.z) / d : 0, m = Math.min(0.05, (R_PERS - d) / (ka + kb));
        const ra = ka && shove(a, -nx, -nz, m), rb = kb && shove(b, nx, nz, m); if (ka && !ra && kb) shove(b, nx, nz, m); else if (kb && !rb && ka) shove(a, -nx, -nz, m);
      }
      if (!any) break;
    }
    for (let it = 0; it < list.length; it++) {                       // son güvence
      let any = false;
      for (const [a, b] of pair) if (gap(a, b) < R_TOUCH && !(a.userData.fs && b.userData.fs && gap(a, b) >= Math.hypot(b.userData.fs.x - a.userData.fs.x, b.userData.fs.z - a.userData.fs.z) - 1e-5) && !(ghost(a) || ghost(b))) for (const g of [a, b]) { const f = g.userData.fs; if (f && (g.position.x !== f.x || g.position.z !== f.z)) { const w = far(g); g.position.x = f.x; g.position.z = f.z; if (!w) { g.userData.target.x = f.x; g.userData.target.z = f.z; } any = true; } }
      if (!any) break;
    }
  }
  // Yol verme: dar geçitte burun buruna gelen iki kişiden işi acil olmayan, geçidin ağzına (öbürünün yolundan uzağa) çekilir, geçince yoluna döner
  function yieldStep(t) {
    for (const g of Object.values(crew)) { const u = g.userData, y = u.yield; if (!y) continue; if (u.loc !== y.loc || !y.to.visible || t > y.until || (t > y.min && y.to.position.distanceTo(g.position) > 1.0 && (!far(y.to) || y.to.position.distanceTo(y.at) > 1.2))) { u.yield = null; u.dest = null; if (lastState) setTimeout(() => setState(lastState), 0); } }
    for (const g of Object.values(crew)) {
      const u = g.userData; if (u.loc !== active || u.yield || !g.visible || !far(g)) { u.slP = null; continue; }
      if (!u.slP || u.slP.distanceTo(g.position) > 0.3) { u.slP = g.position.clone(); u.slT = t; } const stall = t - u.slT > 1.6;   // yerinde kıpırdanıp ilerleyemeyen de takılmış sayılır
      if (!(u.blkT > 0.9) && !stall) continue;
      // önünü iş başındaki biri kapatmışsa (balık tutan Levan dar yan geçidi doldurur) öbür yandan dolaşır
      if (active === 'deck' && Math.abs(g.position.y - DECK) < 0.03 && !(t < u.reT)) {
        const still = peers(g).filter(q => !far(q) && Math.abs(q.position.y - DECK) < 0.4 && (isFixed(q) || q.userData.mode === 'job'));
        if (still.some(q => q.position.distanceTo(g.position) < 0.85)) { u.reT = t + 5; const P = [u.target, ...u.path]; let k = P.findIndex(p => p.y > DECK + 0.1); if (k < 0) k = P.length; if (k > 0) { const w = mainPath(g.position, P[k - 1], still.map(q => q.position)); if (w.length) { u.path = [...w.slice(1).map(p => p.clone()), P[k - 1].clone(), ...P.slice(k)]; u.target.copy(u.path.shift()); u.blkT = 0; continue; } } }
      }
      if (!(u.blkT > 0.9)) continue;
      const o = peers(g).filter(q => !q.userData.yield && !isFixed(q) && !(q.userData.mode === 'job' && !far(q))).sort((a, b) => a.position.distanceTo(g.position) - b.position.distanceTo(g.position))[0]; if (!o || o.position.distanceTo(g.position) > 0.6) continue;
      const rank = q => (far(q) ? 0 : -10) + (q.userData.mode === 'idle' ? 0 : 5) + CREW_ORDER.indexOf(q.userData.id ?? Object.keys(crew).find(k => crew[k] === q)) * 0.1, w = rank(g) < rank(o) ? g : o, p = w === g ? o : g;   // w çekilir, p geçer
      if (active === 'deck' ? Math.abs(w.position.y - DECK) > 0.03 : LOC[active].floors) continue;
      const N = active === 'deck' ? { ok: crewFree, path: mainPath } : crewNav(LOC[active]); if (!N) continue;
      const way = [p.position, p.userData.target, ...p.userData.path], seg = (x, z) => { let m = 9; for (let i = 0; i < way.length - 1; i++) { const a = way[i], b = way[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l)); m = Math.min(m, Math.hypot(x - a.x - dx * k, z - a.z - dz * k)); } return m; };
      // w'den başlayan taşma araması: p'nin üstünden geçmeden varılabilen, onun yolundan uzak ilk yer
      const S = 0.12, k0 = (i, j) => i * 1000 + j, seen = new Map([[k0(0, 0), null]]), q = [[0, 0]], X = i => w.position.x + i * S, Z = j => w.position.z + j * S; let end = null;
      for (let h = 0; h < q.length && h < 9000; h++) { const [i, j] = q[h]; if (h && seg(X(i), Z(j)) > 0.52) { end = q[h]; break; }
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = [i + a, j + b], K = k0(...n), x = X(n[0]), z = Z(n[1]); if (seen.has(K) || !N.ok(x, z) || Math.hypot(x - p.position.x, z - p.position.z) < 0.37) continue; seen.set(K, [i, j]); q.push(n); } }
      if (!end) { u.blkT = 0; continue; }
      const v = w.userData, pts = []; for (let e = end; e && (e[0] || e[1]); e = seen.get(k0(...e))) pts.unshift(new THREE.Vector3(X(e[0]), w.position.y, Z(e[1])));
      v.yield = { to: p, at: w.position.clone(), loc: active, min: t + 1.5, until: t + 20 }; v.dest = pts[pts.length - 1].clone(); v.path = pts.filter((e, i) => i % 3 === 2 || i === pts.length - 1); v.target.copy(v.path.shift()); v.blkT = u.blkT = 0;
    }
  }
  // İstenen yere en yakın, başkasının durduğu ya da gittiği yere en az 0,5 uzak boş nokta
  function freeSpot(loc, pos, me) {
    const L = LOC[loc]; if (!L || L.floors) return pos; const oth = Object.values(crew).filter(o => o !== me && o.visible && o.userData.loc === loc).map(o => o.userData.dest || o.position), N = loc === 'deck' ? null : crewNav(L), ok = (x, z) => (N ? N.ok(x, z) : loc !== 'deck' || armRoom(x, z)) && oth.every(q => Math.hypot(q.x - x, q.z - z) >= (loc === 'deck' ? 0.75 : 0.5));   // güvertede dip dibe yığılmazlar
    if (Math.abs(pos.y - (loc === 'deck' ? DECK : 0)) > 0.05 || ok(pos.x, pos.z)) return pos;
    for (let R = 0.15; R < 2.6; R += 0.15) for (let k = 0; k < 16; k++) { const x = pos.x + Math.cos(k * Math.PI / 8) * R, z = pos.z + Math.sin(k * Math.PI / 8) * R; if (ok(x, z)) return new THREE.Vector3(x, pos.y, z); }
    return pos;
  }
  // Sigara (Catch & Capital'deki sigaradan): beyaz gövde, turuncu filtre, kızaran kor. Sağ elde işaret ve orta
  // parmak arasında durur; içen kişi elini ağzına götürünce filtre dudağa gelir. Kordan ince duman yükselir,
  // ara ara ağızdan duman üflenir. Sigara içme hareketi yapan herkes (güverte, köprü kanadı, odalar, olta molası) bunu taşır.
  const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const cigGeo = (() => {                                   // birimler oyun ölçüsünde (1 birim ≈ 1,46 m), sigara +Z yönünde
    const body = new THREE.CylinderGeometry(0.0055, 0.0055, 0.052, 8); body.rotateX(Math.PI / 2); body.translate(0, 0, 0.032);
    const filt = new THREE.CylinderGeometry(0.0057, 0.0057, 0.016, 8); filt.rotateX(Math.PI / 2); filt.translate(0, 0, -0.002);
    const ember = new THREE.CylinderGeometry(0.0052, 0.0056, 0.006, 8); ember.rotateX(Math.PI / 2); ember.translate(0, 0, 0.061);
    const ash = new THREE.CylinderGeometry(0.0053, 0.0055, 0.003, 8); ash.rotateX(Math.PI / 2); ash.translate(0, 0, 0.0655);
    return { body, filt, ember, ash }; })();
  const cigMats = { body: new THREE.MeshBasicMaterial({ color: 0xf4f2ec }), filt: new THREE.MeshBasicMaterial({ color: 0xd9893b }),
    ember: new THREE.MeshBasicMaterial({ color: 0xff5a14, toneMapped: false }), ash: new THREE.MeshBasicMaterial({ color: 0x8c8a86 }) };
  const cigs = {};
  const cA = new THREE.Vector3(), cB = new THREE.Vector3(), cC = new THREE.Vector3(), cD = new THREE.Vector3(), cF = new THREE.Vector3(), cM = new THREE.Matrix4(), cUp = new THREE.Vector3(), cQ = new THREE.Quaternion();
  // Gözcü için: elde görünen eşyanın ele/ağza uzaklığı (santimetre) ve kabul sınırı
  function heldCheck(g) {
    const u = g.userData, B = u.person?.bones, o = [], CM = 146; if (!B) return o; const C = cigs[g.uuid];
    if (C?.m.visible) { const gp = B.index_02_r.getWorldPosition(new THREE.Vector3()).add(B.middle_02_r.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5); o.push(['sigara elde değil', C.m.getWorldPosition(new THREE.Vector3()).distanceTo(gp) * CM, 1.5]); if (C.mouthK > 0.97) o.push(['sigara ağza gelmiyor', u.person.root.localToWorld(u.person.poser.mouth()).distanceTo(gp) * CM, 9]); C.near = Math.min(C.near ?? 99, u.person.root.localToWorld(u.person.poser.mouth()).distanceTo(gp) * CM); }
    if (active === 'deck' && u.job === 'fish' && !u.fishBreak && props.rod.visible && !props.fishT.brk) { const r = props.rod; r.updateMatrixWorld(true); for (const s of ['l', 'r']) for (const f of ['index_03_', 'thumb_03_']) { const p = r.worldToLocal(B[f + s].getWorldPosition(new THREE.Vector3())); o.push(['el oltaya değmiyor ' + s, Math.hypot(p.x, p.y) * CM, 5]); } }
    return o;
  }
  function makeCig() {
    const m = new THREE.Group(); for (const k of ['body', 'filt', 'ember', 'ash']) m.add(new THREE.Mesh(cigGeo[k], cigMats[k]));
    m.userData.noHit = true; m.visible = false;
    const puffs = []; for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0xd9dcdf, transparent: true, opacity: 0, depthWrite: false }));
      sp.visible = false; sp.userData = { life: 9, v: new THREE.Vector3() }; puffs.push(sp); }
    return { m, puffs, tipT: 0, exT: 2 + Math.random() * 2, mouthK: 0, on: -1 };
  }
  function smokeStep(g) {                                   // bu karede içiyor işareti; konum kare sonunda (kemikler güncellenince) hesaplanır
    if (!g.userData.person?.bones?.index_02_r) return;
    const C = cigs[g.uuid] || (cigs[g.uuid] = makeCig()); C.on = frameNo; C.g = g;
  }
  function emit(C, par, pos, vel, size, life, op) {
    const sp = C.puffs.find(q => q.userData.life >= q.userData.max || !q.visible); if (!sp) return;
    if (sp.parent !== par) par.add(sp);
    sp.position.copy(pos); sp.userData.v.copy(vel); sp.userData.life = 0; sp.userData.max = life; sp.userData.s0 = size; sp.userData.op = op; sp.visible = true;
  }
  function cigUpdate(dt) {
    for (const C of Object.values(cigs)) {
      const g = C.g, on = C.on === frameNo && g && g.visible && g.parent;
      if (C.m.visible !== !!on) C.m.visible = !!on;
      if (on) {
        const par = g.parent; if (C.m.parent !== par) par.add(C.m);
        const B = g.userData.person.bones; g.updateMatrixWorld(true); if (!g.userData.act) g.userData.person.poser.toLips();
        B.index_02_r.getWorldPosition(cA); B.middle_02_r.getWorldPosition(cB); B.pinky_01_r.getWorldPosition(cC); B.index_01_r.getWorldPosition(cD);
        const grip = cA.add(cB).multiplyScalar(0.5);            // işaret ve orta parmağın ortası
        cF.subVectors(cD, cC).normalize();                       // serçeden işarete: avuç yanı — sigara parmakların arasından dışarı uzanır
        B.Head.getWorldPosition(cC); const toMouth = cC.distanceTo(grip);
        C.mouthK += ((toMouth < 0.2 ? 1 : 0) - C.mouthK) * Math.min(1, dt * 6);
        cUp.set(0, 1, 0); g.getWorldDirection(cB);              // ağızdayken sigara ileri bakar, aşağıdayken hafif sarkar
        cF.lerp(cB, 0.35 + 0.4 * C.mouthK).addScaledVector(cUp, -0.25 * (1 - C.mouthK)).normalize();
        cD.copy(grip).add(cF); cM.lookAt(cD, grip, cUp);        // +Z ekseni cF yönüne
        C.m.quaternion.setFromRotationMatrix(cM); C.m.quaternion.premultiply(par.getWorldQuaternion(cQ).invert());
        C.m.position.copy(par.worldToLocal(grip.clone())); C.m.scale.setScalar(1 / (par.getWorldScale(cD).x || 1));
        cigMats.ember.color.setHSL(0.04, 1, 0.45 + 0.12 * C.mouthK + 0.05 * Math.sin(clock.elapsedTime * 9));   // nefes çekince kor parlar
        // kordan ince duman
        if ((C.tipT -= dt) <= 0) { C.tipT = 0.18 + Math.random() * 0.12;
          C.m.updateMatrixWorld(true); cA.set(0, 0, 0.068); C.m.localToWorld(cA);
          emit(C, par, par.worldToLocal(cA.clone()), cB.set((Math.random() - 0.5) * 0.03, 0.16, (Math.random() - 0.5) * 0.03), 0.025, 2.2, 0.4); }
        // ağızdan üfleme (elini indirdikten hemen sonra)
        if ((C.exT -= dt) <= 0 && C.mouthK < 0.5) { C.exT = 3.5 + Math.random() * 2.5;
          B.Head.getWorldPosition(cA); g.getWorldDirection(cB); cA.addScaledVector(cB, 0.09); cA.y -= 0.06;
          for (let k = 0; k < 4; k++) emit(C, par, par.worldToLocal(cA.clone()), cC.copy(cB).multiplyScalar(0.22 + k * 0.05).add(cD.set((Math.random() - 0.5) * 0.05, 0.05, (Math.random() - 0.5) * 0.05)), 0.04, 2.4, 0.42); }
      }
      for (const sp of C.puffs) { if (!sp.visible) continue; const U = sp.userData; U.life += dt; const k = U.life / U.max;
        if (k >= 1) { sp.visible = false; continue; }
        sp.position.addScaledVector(U.v, dt); U.v.multiplyScalar(Math.exp(-dt * 0.9)); U.v.y += dt * 0.05;
        sp.scale.setScalar(U.s0 + k * 0.28); sp.material.opacity = U.op * (k < 0.1 ? k / 0.1 : 1 - k); }
    }
  }
  // Olta: kamış Levan'ın sağ elinde, denize doğru kalkık. Misina suya iner; 40–80 sn'de bir balık çeker,
  // kamışı kaldırır, balık misinayla yukarı gelir ve kovaya gider (Catch & Capital oltacı döngüsü).
  const _h = new THREE.Vector3(), _tip = new THREE.Vector3(), _w = new THREE.Vector3(), _fw = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _bk = new THREE.Vector3(), _hp = new THREE.Vector3();
  // Sigara molası: ara ara kamışı küpeşteye dayar, ambar mezarnasına oturup sigara içer, izmariti yere atar ve oltaya döner
  const SIT_AT = new THREE.Vector3(-2.15, DECK, 4.2), BUTTS = [];
  function fishBreak(g, t, dt) {
    const u = g.userData, F = props.fishT, B = F.brk; B.t += dt;
    if (B.ph === 'go' && !u.path.length && g.position.distanceTo(SIT_AT) < 0.08) { B.ph = 'sit'; B.t = 0; u.face = -Math.PI / 2; u.fishBreak = 'sit'; g.position.y = DECK + 0.16; }
    else if (B.ph === 'sit') { g.position.y = DECK + 0.16; smokeStep(g); if (B.t > B.dur) { B.ph = 'flick'; B.t = 0; u.fishBreak = 'stand'; g.position.y = DECK; } }
    else if (B.ph === 'flick') {
      if (B.t > 0.8 && !B.dropped) { B.dropped = true; 
        const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.035, 6), new THREE.MeshBasicMaterial({ color: 0xd8c9a8 }));
        g.userData.person.bones.hand_r.getWorldPosition(_hp); ship.worldToLocal(_hp); bt.position.copy(_hp); bt.userData = { vy: 0.4, vx: -0.6, life: 0 }; ship.add(bt); BUTTS.push(bt); }
      if (B.t > 1.6) { B.ph = 'back'; u.fishBreak = null; u.path = []; u.target.copy(WORK.stern); }
    } else if (B.ph === 'back' && g.position.distanceTo(WORK.stern) < 0.08) { u.face = JOB_FACE.fish; F.brk = null; F.st = 'fish'; F.next = 8 + Math.random() * 10; }
    else if (B.ph === 'go' && B.t > 30) { F.brk = null; u.fishBreak = null; u.target.copy(WORK.stern); }   // takılırsa
  }
  function buttsStep(dt) {                        // izmarit düşer, yerde birkaç dakika durur
    for (let i = BUTTS.length - 1; i >= 0; i--) { const b = BUTTS[i], d = b.userData; d.life += dt;
      if (b.position.y > DECK + 0.01) { d.vy -= 9.8 * dt; b.position.x += d.vx * dt; b.position.y = Math.max(DECK + 0.006, b.position.y + d.vy * dt); b.rotation.z += dt * 8; }
      else b.rotation.z = Math.PI / 2;
      if (d.life > 240) { ship.remove(b); BUTTS.splice(i, 1); } }
  }
  function fishStep(t, dt) {
    const g = crew.levan, P = g && g.userData.person, F = props.fishT;
    buttsStep(dt);
    if (F.brk && P && P.bones && g.userData.job === 'fish') {
      if (F.held) { F.held = false; P.poser.relax('l'); P.poser.relax('r'); }
      fishBreak(g, t, dt);
      // kamış küpeşteye dayalı, misina suda kalır
      const r = props.rod; r.position.set(-2.82, DECK + 0.15, 5.0); _tip.set(-3.6, DECK + 2.6, 5.4); r.parent.localToWorld(_tip); r.parent.worldToLocal(_tip.clone());
      r.lookAt(ship.localToWorld(new THREE.Vector3(-3.6, DECK + 2.6, 5.4))); r.updateMatrixWorld(true); _tip.set(0, 0, 3.1).applyMatrix4(r.matrixWorld);
      props.rod.visible = props.line.visible = true; props.catchFish.visible = false;
      _w.copy(_tip); _fw.set(-1, 0, 0).transformDirection(ship.matrixWorld); _fw.y = 0; _fw.normalize(); _w.addScaledVector(_fw, 6); _w.y = ocean.surf(_w.x, _w.z, t);
      const pa = props.line.geometry.attributes.position, l0 = props.line.worldToLocal(_tip.clone()), l1 = props.line.worldToLocal(_w.clone());
      pa.setXYZ(0, l0.x, l0.y, l0.z); pa.setXYZ(1, l1.x, l1.y, l1.z); pa.needsUpdate = true;
      return;
    }
    if (F.brk && g?.userData.job !== 'fish') F.brk = null;                                  // mola sırasında iş bittiyse yarım mola sonraki işe kalmaz
    if (g && g.userData.fishBreak) { g.userData.fishBreak = null; if (g.userData.loc === 'deck') g.position.y = DECK; }
    if (!P || !P.bones || !g.visible || g.userData.job !== 'fish' || g.userData.path.length || g.position.distanceTo(g.userData.target) > 0.1 || (!F.held && Math.abs(Math.atan2(Math.sin(g.userData.face - g.rotation.y), Math.cos(g.userData.face - g.rotation.y))) > 0.12)) { if (F.held) { F.held = false; P?.poser?.relax('l'); P?.poser?.relax('r'); } props.rod.visible = props.line.visible = props.catchFish.visible = false; return; }
    props.rod.visible = props.line.visible = true;
    // durum: bekle → çek (kamış kalkar, balık gelir) → kovaya at
    if (F.st === 'fish') { F.smokeIn = (F.smokeIn ?? 50 + Math.random() * 40) - dt;
      if (F.smokeIn <= 0 && F.next > 6) { F.smokeIn = 110 + Math.random() * 90; F.brk = { ph: 'go', t: 0, dur: 22 + Math.random() * 12 }; const u = g.userData; u.path = []; u.target.copy(SIT_AT); return; }
      F.next -= dt; if (F.next <= 0) { F.st = 'catch'; F.ct = 0; try { canvas.dispatchEvent(new CustomEvent('fishcatch', { detail: 'reel' })); } catch (e) {} } }
    else { if (F.ct < 1.25 && F.ct + dt >= 1.25) { try { canvas.dispatchEvent(new CustomEvent('fishcatch', { detail: 'splash' })); } catch (e) {} }
      F.ct += dt; if (F.ct > 9) { F.st = 'fish'; F.next = 40 + Math.random() * 40; props.catchFish.visible = false; } }
    let lift = 0.62 + (((t % 38) < 1.2) ? Math.sin((t % 38) / 1.2 * Math.PI) * 0.15 : 0);
    if (F.st === 'catch') { const c = F.ct; lift = c < 1.2 ? 0.62 + c / 1.2 * 0.5 : c < 6 ? 1.12 : Math.max(0.62, 1.12 - (c - 6) / 3 * 0.5); }
    const PO = P.poser; if (!F.held) PO.fresh(); F.held = true; PO.begin(); P.root.localToWorld(_h.set(-0.05, 0.665 + Math.sin(t * 1.3) * 0.004, 0.125));   // sapın dibi karnın önünde; iki el sapı kavrar
    _fw.set(Math.sign(g.position.x) || -1, 0, 0).transformDirection(ship.matrixWorld); _fw.y = 0; _fw.normalize();   // küpeşteden dışarı, denize
    _tip.copy(_h).addScaledVector(_fw, Math.cos(lift)).addScaledVector(_up, Math.sin(lift));
    const r = props.rod; r.parent.worldToLocal(r.position.copy(_h)); r.lookAt(_tip);
    r.translateZ(0.33); r.updateMatrixWorld(true);
    { const loc = z => PO.toLocal(r.localToWorld(new THREE.Vector3(0, 0, z))), a = loc(-0.255), b = loc(-0.1), d = b.clone().sub(a).normalize(); PO.onRod('l', a, d, new THREE.Vector3(-0.45, -0.4, 0.8)); PO.onRod('r', b, d, new THREE.Vector3(0.45, -0.4, 0.8)); }
    _tip.set(0, 0, 3.1).applyMatrix4(r.matrixWorld);
    // su noktası: Levan'ın 8 m önünde, dalganın yüzeyinde
    _w.copy(_h).addScaledVector(_fw, 8); _w.y = ocean.surf(_w.x, _w.z, t);
    let e = _w.clone();
    const fishV = props.catchFish;
    if (F.st === 'catch') { const c = F.ct;
      if (c > 1.2 && c < 6) { const u = Math.min(1, (c - 1.2) / 3); e.lerp(_bk.copy(_tip).add(new THREE.Vector3(0, -0.6, 0)), u); fishV.visible = true; fishV.parent.worldToLocal(fishV.position.copy(e).add(new THREE.Vector3(0, -0.08, 0))); fishV.rotation.set(Math.PI / 2 + Math.sin(t * 14) * 0.5, 0, Math.sin(t * 11) * 0.6); }
      else if (c >= 6 && c < 8.5) { const u = (c - 6) / 2.5; props.bucket.getWorldPosition(_bk); _bk.y += 0.45; e.copy(_tip).add(new THREE.Vector3(0, -0.6, 0)).lerp(_bk, u); fishV.visible = true; fishV.parent.worldToLocal(fishV.position.copy(e).add(new THREE.Vector3(0, -0.08, 0))); }
      else fishV.visible = false; }
    const pa = props.line.geometry.attributes.position, l0 = props.line.worldToLocal(_tip.clone()), l1 = props.line.worldToLocal(e);
    pa.setXYZ(0, l0.x, l0.y, l0.z); pa.setXYZ(1, l1.x, l1.y, l1.z); pa.needsUpdate = true;
  }

  // Koruma: bir cihazda derlenemeyen özel shader olursa o malzemeyi sade hâline çevir
  // (siyah/görünmez yüzey yerine düz boya) ve hatayı Ayarlar > Tanılama için sakla.
  let frameNo = 0, firstFrame = false; const fixed = new Set();
  function guardShaders(root) {
    root.traverse(o => {
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of mats) {
        if (fixed.has(m)) continue;
        const prog = renderer.properties.get(m).currentProgram;
        const dg = prog && prog.diagnostics;
        if (!dg || dg.runnable) continue;
        fixed.add(m);
        diagLog('shader:' + (m.name || m.type) + ' ' + ((dg.fragmentShader && dg.fragmentShader.log) || '') + ' ' + ((dg.vertexShader && dg.vertexShader.log) || '') + ' ' + (dg.programLog || ''));
        if (m.isShaderMaterial) { o.visible = false; continue; }
        m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'plain-' + m.uuid; m.needsUpdate = true;
      }
    });
  }
  function turnTo(g, a, k) {
    let d = a - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    g.rotation.y += d * Math.min(1, k);
  }

  // Ekran koordinatı (işaretler için). key: mürettebat id'si ya da bölümün bir noktası
  const v = new THREE.Vector3();
  const _av = new THREE.Vector3();
  // Gece olayı açılınca kaptan olaydaki kişilere döner; salonda masanın, köprüde konsolun karşısına geçer
  const CAST_EYE = { mess: [[0.42, 1.12], [0.42, -0.85], [2.25, -0.82], [2.3, 1.15]], bridge: [[1.0, 0.75]] };
  function focusCast(who = null) {
    const s = lastState, N = who ? { loc: active, cast: [].concat(who) } : s?.phase === 'night' && s.nightCard && nightOf(s.nightCard, s.pair); if (!N || N.loc !== active || !N.cast.length || !fpOn()) return; const L = N.cast.map(i => crew[i]).filter(g => g?.visible && g.userData.loc === active); if (!L.length) return;
    const c = cam, m = L.reduce((a, g) => a.add(g.position), new THREE.Vector3()).multiplyScalar(1 / L.length), es = CAST_EYE[active]; if (!c.gEye) return;
    // bakış yerlerinden kişilerin birbirine en yakın göründüğü, kimsenin burnunun dibi olmayan seçilir
    let e = null, best = 9e9; for (const q of es || []) { const an = L.map(g => Math.atan2(g.position.x - q[0], g.position.z - q[1])), dm = Math.min(...L.map(g => Math.hypot(g.position.x - q[0], g.position.z - q[1]))); let sp = 0; for (const a of an) for (const b of an) sp = Math.max(sp, Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))); const sc = sp + (dm < 0.7 ? 2 : 0) + (es.indexOf(q) ? 0.12 : 0); if (sc < best) { best = sc; e = q; } }
    if (e && !(N.loc === 'mess' && (NIGHT_STAND[s.nightCard] || L.some(g => g.userData.mode !== 'sit')))) { c.gEye.x = c.eye.x = e[0]; c.gEye.z = c.eye.z = e[1]; LOC[active].lastOk = null; }
    const dx = c.gEye.x - m.x, dz = c.gEye.z - m.z, d = Math.hypot(dx, dz); if (d < 0.25) return; const y = Math.atan2(dx, dz); c.gYaw = c.yaw = y; c.gPitch = c.pitch = d < 1.6 ? 0.3 : 0.2;   // yüzler kartın üstünde kalsın
  }
  // İsim etiketlerinin ekrandaki yeri: iş işaretleri bunların üstünü kapatmasın
  function tagRects() {
    const W = canvas.clientWidth, H = canvas.clientHeight, o = []; for (const g of Object.values(crew)) { const s = g.userData.tag, U = s?.userData; if (!s?.visible || s.material.opacity < 0.25 || U.sx == null) continue; o.push({ x: (U.sx / camera.aspect * 0.5 + 0.5) * W, y: (-U.sy * 0.5 + 0.5) * H, w: U.w * TAG_H / 2, h: TAG_H / 2 }); } return o;
  }
  function anchorOf(key) {
    const L = LOC[active];
    if (crew[key]) { if (crew[key].userData.loc !== active) return null; v.copy(crew[key].position).add(new THREE.Vector3(0, crew[key].userData.mode === 'sleep' ? 0.9 : 1.75, 0)); }
    else if (L.spots && L.spots[key]) v.copy(L.spots[key]).add(new THREE.Vector3(0, active === 'deck' ? 0.5 : 0, 0));
    else return null;
    v.applyMatrix4(L.root.matrixWorld); const d = v.distanceTo(camera.position), side = _av.copy(v).applyMatrix4(camera.matrixWorldInverse).x < 0 ? -1 : 1; v.project(camera);
    return { x: (v.x * 0.5 + 0.5) * canvas.clientWidth, y: (-v.y * 0.5 + 0.5) * canvas.clientHeight, behind: v.z > 1, d, side };
  }

  // Dokunma: güvertede tek parmak döndürür; odalarda tek parmak odada gezdirir (sağa-sola kaydırma, yukarı-aşağı eğim).
  // İki parmak: parmakların arasındaki noktaya doğru yakınlaştırır ve kaydırır. Çift dokunuş görünümü sıfırlar.
  let drag = null; const touches = new Map(); let pinch = null, lastTap = 0;
  // Sanal joystick: sol altta sabit durur (kullanılmazken yarı saydam); topuzu ittiğin yöne yürürsün
  let stick = null, bobT = 0, bobA = 0;
  const stickEl = document.createElement('div'); stickEl.className = 'vstick'; stickEl.innerHTML = '<i></i>';
  (canvas.parentElement || document.body).appendChild(stickEl);
  const STICK_R = 44;
  stickEl.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); const r = stickEl.getBoundingClientRect();
    stick = { id: e.pointerId, x0: r.left + r.width / 2, y0: r.top + r.height / 2, fx: 0, fy: 0 }; stickEl.classList.add('on');
    try { stickEl.setPointerCapture(e.pointerId); } catch (er) {}
    stickMove(e);
  });
  function stickMove(e) {
    let dx = e.clientX - stick.x0, dy = e.clientY - stick.y0; const d = Math.hypot(dx, dy); if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
    const dz = 0.14, n = Math.hypot(dx, dy) / STICK_R, f = n < dz ? 0 : (n - dz) / (1 - dz);
    stick.fx = n ? dx / (n * STICK_R) * f : 0; stick.fy = n ? -dy / (n * STICK_R) * f : 0;   // yukarı = ileri
    stickEl.firstChild.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }
  function stickEnd() { stick = null; stickEl.classList.remove('on'); stickEl.firstChild.style.transform = 'translate(-50%,-50%)'; }
  const vel = { yaw: 0, pitch: 0 };
  const zoomOf = c => c.zoom || 1;
  // Güverte: geniş uzaklaşma; odalar: içeri yaklaşma ve odanın tamamını görecek kadar uzaklaşma
  const ZR = () => fpOn() ? [0.35, 1] : active === 'deck' ? [0.12, 3.5] : [0.32, 1.75];   // odada 1 = en geniş açı
  // Güvertedeki işe dokununca kamera işi yapan kişinin önüne gelir (kişi, açılan kartın üstünde kalır)
  // kamera kıç taraftan, işin yapıldığı küpeşte boyunca bakar; hedef kişinin biraz arkasında, böylece kişi ekranın üst yarısında kalır
  const FOCUS = { fish: [-2.65, 5.6, -0.4], rain: [0.9, 9.3, 0.4], paint: [-2.6, -5.2, -0.4], net: [0.05, 9.15, 0.4], sound: [0.75, 10.35, 0.4], wash: [-1.0, 10.55, 0.4], rope: [0.05, 9.15, 0.4], bucket: [0.05, 9.15, 0.4], laundry: [-1.0, 10.55, 0.4], ext: [-1.0, 10.55, 0.4],
    chain: [0.7, -10.78, -0.4, -0.75, -10.95], lash: [0.3, -10.72, -0.4, 1.7, -10.95], grease: [0.9, -1.0, -0.4, -0.55, -1.0], antenna: [-0.9, -1.0, -0.4, 0.55, -1.0] };   // son iki sayı: gözün duracağı yer
  function focusJob(id) {
    if (active !== 'deck') {                                  // odada: başı işin yapıldığı yere çevir
      const p = LOC[active]?.work?.[id], c = cam; if (!p || !c.gEye) return; const e = LOC[active].workEye?.[id]; if (e) { c.gEye.x = c.eye.x = e.x; c.gEye.z = c.eye.z = e.z; LOC[active].lastOk = null; } const dx = c.gEye.x - p.x, dz = c.gEye.z - p.z; if (Math.hypot(dx, dz) < 0.3) return;
      let y = Math.atan2(dx, dz); while (y - c.yaw > Math.PI) y -= 2 * Math.PI; while (y - c.yaw < -Math.PI) y += 2 * Math.PI; c.gYaw = y; c.gPitch = 0.16; return;
    }
    const f = FOCUS[id]; if (!f) return;
    const c = deckLoc.cam;
    if (deckWalk) { c.gEye.set(f[3] ?? f[0] * 0.55, DECK + EYE_H, f[4] ?? f[1] + 2.6); deckClamp(c.gEye, true); c.gYaw = Math.atan2(c.gEye.x - f[0], c.gEye.z - f[1]); c.gPitch = 0.12; return; } c.gTarget = (c.gTarget || new THREE.Vector3()).set(f[0] * 0.9, DECK + 0.8, f[1] + 3); c.gYaw = f[2]; c.gPitch = 0.55; c.gZoom = 0.37;
  }
  function syncGoal(c) { c.gYaw = c.yaw; c.gPitch = c.pitch; c.gZoom = zoomOf(c); c.gTarget = (c.gTarget || new THREE.Vector3()).copy(c.target); }
  function clampYaw(y) { if (active === 'deck' || !cam.yawFree || cam.yawFree >= Math.PI) return y; const y0 = cam.yaw0 ?? 0; return Math.max(y0 - cam.yawFree, Math.min(y0 + cam.yawFree, y)); }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function groundAt(px, py) {           // ekran noktasının, hedef yüksekliğindeki yatay düzlemle kesiştiği yer
    const r = canvas.getBoundingClientRect();
    ndc.set(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); plane.constant = -cam.target.y;
    return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null;
  }
  function clampTarget() {
    const b = cam.base ? cam.base.target : cam.target, g = cam.gTarget;
    if (active === 'deck') { g.x = Math.max(-9, Math.min(9, g.x)); g.z = Math.max(-24, Math.min(24, g.z)); }
    else { g.x = Math.max(b.x - cam.fitW / 2, Math.min(b.x + cam.fitW / 2, g.x)); g.z = Math.max(b.z - 1.5, Math.min(b.z + 1.5, g.z)); }
    g.y = b.y;
  }
  function setZoom(z, px, py) {
    if (cam.gYaw == null) syncGoal(cam);
    const [lo, hi] = ZR(), old = cam.gZoom, nz = Math.max(lo, Math.min(hi, z));
    // yalnız yakınlaşırken parmakların altındaki noktaya doğru kay (uzaklaşırken görüntü yerinde kalsın)
    if (px != null && nz < old && !fpOn()) { const p = groundAt(px, py); if (p) cam.gTarget.lerp(p, Math.min(1, (1 - nz / old) * 0.9)); }
    cam.gZoom = nz; clampTarget();
  }
  const W = () => Math.max(320, canvas.clientWidth);
  canvas.addEventListener('pointerdown', e => {
    if (!cam.base) cam.base = { target: cam.target.clone(), pitch: cam.pitch, yaw: cam.yaw };
    if (cam.gYaw == null) syncGoal(cam);
    vel.yaw = vel.pitch = 0;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.gZoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, ang: Math.atan2(b.y - a.y, b.x - a.x), yaw: cam.gYaw }; drag = null; return;
    }
    const now = performance.now();
    if (now - lastTap < 280 && fpOn()) { cam.gZoom = 1; cam.gPitch = ROOM_PITCH; cam.gYaw = cam.yaw0 ?? 0; cam.gEye = fpEyeDefault(active); }
    else if (now - lastTap < 280 && cam.base) { cam.gTarget.copy(cam.base.target); cam.gZoom = 1; cam.gPitch = active !== 'deck' && LOC[active].scene?.userData?.box ? Math.min(cam.base.pitch, 0.3) : cam.base.pitch; cam.gYaw = active === 'deck' ? cam.base.yaw : (cam.yaw0 ?? 0); }
    lastTap = now;
    drag = { x: e.clientX, y: e.clientY, yaw: cam.gYaw, pitch: cam.gPitch, lx: e.clientX, ly: e.clientY, lt: now };
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); setZoom((cam.gZoom ?? zoomOf(cam)) * (1 + e.deltaY * 0.001), e.clientX, e.clientY); }, { passive: false });
  window.addEventListener('pointermove', e => {
    if (stick && e.pointerId === stick.id) { stickMove(e); return; }
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      setZoom(pinch.z * pinch.d / Math.max(20, d), mx, my);
      // iki parmakla çevirme (bükme) de döndürür
      const ang = Math.atan2(b.y - a.y, b.x - a.x); let da = ang - pinch.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > 0.04) cam.gYaw = clampYaw(pinch.yaw - da);
      // iki parmağı birlikte kaydırınca görüntü kayar
      if (fpOn()) {   // iki parmakla kaydırma: oda içinde yürü (yukarı = ileri, yana = yana)
        const k = 3.0 / W(), dx = mx - pinch.mx, dy = my - pinch.my, sy = Math.sin(cam.gYaw), cy2 = Math.cos(cam.gYaw);
        cam.gEye.x += (sy * dy - cy2 * dx) * k; cam.gEye.z += (cy2 * dy + sy * dx) * k; fpClamp(cam.gEye);   // yukarı itince ileri, sahneyi tutup çeker gibi yana
      } else {
      const p0 = groundAt(pinch.mx, pinch.my), p1 = groundAt(mx, my);
      if (p0 && p1) { cam.gTarget.add(p0.sub(p1).multiplyScalar(0.9)); clampTarget(); }
      }
      pinch.mx = mx; pinch.my = my;
      return;
    }
    if (!drag) return;
    // tek parmak: bir ekran genişliği ≈ 200° dönüş; dikey sürükleme eğim
    const fp = fpOn(), sg = 1;                          // birinci şahıs ve kuşbakışı: parmak sağa → sağa bak, yukarı → yukarı bak
    const ky = (fp ? 2.4 : 3.5) / W(), kp = (fp ? 1.8 : 2.2) / W();
    cam.gYaw = clampYaw(drag.yaw - sg * (e.clientX - drag.x) * ky);
    cam.gPitch = Math.max(cam.pitchR[0], Math.min(cam.pitchR[1], drag.pitch + sg * (e.clientY - drag.y) * kp));
    const now = performance.now(), dtm = Math.max(1, now - drag.lt) / 1000;
    vel.yaw = vel.yaw * 0.6 + (-sg * (e.clientX - drag.lx) * ky / dtm) * 0.4; vel.pitch = vel.pitch * 0.6 + (sg * (e.clientY - drag.ly) * kp / dtm) * 0.4;
    drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now;
  }, { signal: offAll.signal });
  const up = e => {
    if (stick && e.pointerId === stick.id) { stickEnd(); return; }
    touches.delete(e.pointerId);
    if (drag && performance.now() - drag.lt > 90) vel.yaw = vel.pitch = 0;   // parmak durup bırakıldıysa savrulma yok
    vel.yaw = Math.max(-4, Math.min(4, vel.yaw)); vel.pitch = Math.max(-2, Math.min(2, vel.pitch));
    if (touches.size < 2) pinch = null; drag = null;
  };
  window.addEventListener('pointerup', up, { signal: offAll.signal }); window.addEventListener('pointercancel', up, { signal: offAll.signal });

  // Odaları açılışta arka planda bir kez küçük bir hedefe çiz: shader derlemesi ve doku yüklemesi
  // geçiş anında değil şimdi olsun (geçişteki donmayı önler)
  function warmupOld() {
    const rt = new THREE.WebGLRenderTarget(8, 8), keys = Object.keys(LOC).filter(k => k !== 'deck');
    const step = () => {
      const k = keys.shift(); if (!k) { rt.dispose(); return; }
      if (k !== active) { try { renderer.setRenderTarget(rt); renderer.render(LOC[k].scene, camera); } catch (e) {} renderer.setRenderTarget(null); }
      setTimeout(step, 120);
    };
    setTimeout(step, 1500);
  }
  // Açılış: tüm güverte shader'larını arka planda derle (paralel derleme), hazır olunca çizmeye başla
  let ready = false;
  try {
    renderer.compileAsync(scene, camera).then(() => { ready = true; }).catch(() => { ready = true; });
  } catch (e) { ready = true; }
  setTimeout(() => { ready = true; }, 6000);
  // Odalar: oyun açıldıktan sonra sırayla arka planda derlenir (geçişte donma olmasın)
  setTimeout(async () => {
    for (const k of Object.keys(LOC)) if (k !== 'deck') { try { await renderer.compileAsync(LOC[k].scene, camera); } catch (e) {} }
  }, 5000);

  resize(); window.addEventListener('resize', resize, { signal: offAll.signal });
  if (deckWalk) { deckWalkStart(); syncGoal(cam); camera.near = 0.05; camera.updateProjectionMatrix(); }   // açılışta güvertede kaptanın gözünden
  frame();

  return {
    setState, resize, anchorOf, tagRects, focusCast, gather, setLocation, locOfCrew, setGfx, setFloor, exitHere: () => LOC[active]?.exit || null, get fpActive() { return fpOn(); }, setDeckWalk, get deckWalk() { return deckWalk; }, focusJob, get floor() { return LOC[active]?.floor ?? 0; }, doorsHere: () => { const L = LOC[active]; return L?.doors ? Object.entries(L.doors).filter(([, d]) => d.floor === (L.floor || 0)) : []; },
    get location() { return active; }, get _loc() { return LOC; }, get _cam() { return cam; }, get _portal() { return portal; }, _roomNav: roomNav, _crewNav: crewNav, get _info() { return renderer.info; }, _camera: camera, get _rod() { return props.rod; }, _smokeAt: SMOKE_AT[0], _held: heldCheck, _walk: { floorAt, DECK, pos: deckPos, crewFree, mainPath, deckPath, roomRoute, crew },
    get ready() { return firstFrame; },
    get gpu() { try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); return (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) + ' · WebGL' + (renderer.capabilities.isWebGL2 ? '2' : '1') + ' · ' + renderer.capabilities.precision; } catch (e) { return ''; } },
    pause() { running = false; cancelAnimationFrame(raf); },
    resume() { if (!running) { running = true; clock.getDelta(); frame(); } },
    dispose() { running = false; cancelAnimationFrame(raf); offAll.abort(); renderer.dispose(); renderer.forceContextLoss(); }   // yeni oyunda eski sahne bellekte kalmasın
  };
}
