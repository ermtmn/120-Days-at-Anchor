// Gemi içi bölümler: ön duvarı açık "maket kesiti" odalar. Ölçek: mürettebat boyu 1,2 birim (≈1,75 m).
// Her bölüm: { scene, cam:{target, dist, yaw, pitch, yawR, pitchR}, spots, idle, work, update(t, s, lightK, dt) }
import * as THREE from 'three';
import { texMat, enableShadows } from './tex.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, metalness: 0.1, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const cyl = (r, h, m, x = 0, y = 0, z = 0, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); c.position.set(x, y, z); return c; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let _env = null, _comp = 1;
function roomEnv() { return _env; }
// noEnv: cihazda yansıma ortamı çalışmıyorsa ortam yerine ışıklar güçlendirilir
export function initRoomEnv(renderer, RoomEnvironment, noEnv = false) {
  if (noEnv) { _comp = 3.6; return; }
  if (_env) return;
  const pm = new THREE.PMREMGenerator(renderer);
  _env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
}

function label(text, w = 1.2, h = 0.26, bg = '#e9eef3', fg = '#1c2630') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 56;
  const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 256, 56); x.fillStyle = fg;
  x.font = '700 34px -apple-system, Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 30);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}

// Oda dışını dolduran zemin: koyu çelik perde levhaları (siyah boşluk yerine)
let _bg = null;
function backdrop() {
  if (_bg) return _bg;
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#1d2833'); g.addColorStop(0.55, '#121a23'); g.addColorStop(1, '#090e14');
  x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  x.strokeStyle = 'rgba(255,255,255,0.035)'; x.lineWidth = 2;
  for (let y = 40; y < 512; y += 96) { x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); }
  for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(i * 52 + 10, 0); x.lineTo(i * 52 + 10, 512); x.stroke(); }
  x.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 40; y < 512; y += 96) for (let xx = 6; xx < 256; xx += 14) x.fillRect(xx, y - 6, 2, 2);
  _bg = new THREE.CanvasTexture(c); _bg.colorSpace = THREE.SRGBColorSpace;
  return _bg;
}

// Gemi odası ayrıntıları: postalar (dikey takviyeler), süpürgelik, kablo tavası, havalandırma ızgarası,
// su geçirmez kapı, yangın tüpü, çıkış levhası. Her odada aynı gemi dili, odanın ölçüsüne göre.
function shipDetails(g, w, d, h, wallCol, { door = true, gB = g, gL = g, gR = g } = {}) {
  const dark = new THREE.Color(wallCol).multiplyScalar(0.78).getHex();
  const frameM = texMat('paint', dark, 1, 2, { metalness: 0.3 }), steel = M(0x7d868c, { metalness: 0.6, roughness: 0.45 });
  for (let x = -w / 2 + 0.9; x < w / 2 - 0.3; x += 1.1) gB.add(box(0.07, h, 0.05, frameM, x, h / 2, -d / 2 + 0.065));
  for (let z = -d / 2 + 0.9; z < d / 2 - 0.3; z += 1.1) { gL.add(box(0.05, h, 0.07, frameM, -w / 2 + 0.065, h / 2, z)); gR.add(box(0.05, h, 0.07, frameM, w / 2 - 0.065, h / 2, z)); }
  const base = M(0x2a2f33, { roughness: 0.6 });
  gB.add(box(w, 0.09, 0.03, base, 0, 0.045, -d / 2 + 0.055)); gL.add(box(0.03, 0.09, d, base, -w / 2 + 0.055, 0.045, 0)); gR.add(box(0.03, 0.09, d, base, w / 2 - 0.055, 0.045, 0));
  // kablo tavası + kablolar
  g.add(box(w - 0.3, 0.03, 0.16, steel, 0, h - 0.16, -d / 2 + 0.14));
  const cab = M(0x1a1a1a, { roughness: 0.7 });
  for (let i = 0; i < 3; i++) { const c = cyl(0.016, w - 0.32, cab, 0, h - 0.13, -d / 2 + 0.09 + i * 0.045, 6); c.rotation.z = Math.PI / 2; g.add(c); }
  for (let x = -w / 2 + 0.5; x < w / 2; x += 0.8) g.add(box(0.03, 0.12, 0.03, steel, x, h - 0.1, -d / 2 + 0.07));
  // havalandırma ızgarası
  const vent = box(0.42, 0.24, 0.03, steel, w / 2 - 0.55, h - 0.45, -d / 2 + 0.06); g.add(vent);
  for (let i = 0; i < 5; i++) g.add(box(0.38, 0.018, 0.035, M(0x3b4247), w / 2 - 0.55, h - 0.54 + i * 0.045, -d / 2 + 0.075));
  // su geçirmez kapı (sol duvarda): yuvarlak köşeli kasa, kollar
  if (door && d > 2.1) {
    const dz = -d / 2 + 0.75, dh = Math.min(1.3, h - 0.25);
    const dm = texMat('paint', 0x8c9aa3, 1, 2, { metalness: 0.4 });
    gL.add(box(0.06, dh + 0.12, 0.84, steel, -w / 2 + 0.07, dh / 2 + 0.05, dz));
    gL.add(box(0.05, dh, 0.7, dm, -w / 2 + 0.1, dh / 2 + 0.08, dz));
    for (const yy of [0.3, dh - 0.2]) { const lv = box(0.05, 0.03, 0.16, steel, -w / 2 + 0.14, yy, dz + 0.27); lv.rotation.x = 0.5; gL.add(lv); }
    const hd = cyl(0.03, 0.06, steel, -w / 2 + 0.15, dh * 0.55, dz + 0.24, 8); hd.rotation.z = Math.PI / 2; gL.add(hd);
    const sign = label('ÇIKIŞ · EXIT', 0.42, 0.1, '#1f8a4c', '#ffffff'); sign.position.set(-w / 2 + 0.085, dh + 0.22, dz); sign.rotation.y = Math.PI / 2; gL.add(sign);
  }
  // yangın tüpü (sağ duvar)
  const ext = M(0xc62b22, { roughness: 0.35, metalness: 0.2 });
  const tube = cyl(0.075, 0.42, ext, w / 2 - 0.16, 0.5, d / 2 - 0.5, 14); gR.add(tube);
  gR.add(cyl(0.03, 0.06, M(0x222222), w / 2 - 0.16, 0.74, d / 2 - 0.5, 8), box(0.04, 0.18, 0.12, steel, w / 2 - 0.08, 0.55, d / 2 - 0.5));
}

// Ortak oda kabuğu + ışık düzeni (jeneratör kapalıyken yalnız kırmızımsı acil durum ışığı)
// Yıpranma: duvar diplerinde kir ve sürtme izi, tavandan inen pas akıntıları, köşelerde küf;
// zeminde ayak izi lekeleri, kenarlarda birikmiş kir (makine dairesinde yağ lekeleri)
function grime(m, kind, w, d, amt) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvG = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vG;
      float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(gh(i),gh(i+vec2(1,0)),f.x), mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x), f.y); }
      float gf(vec2 p){ return gn(p)*0.5 + gn(p*2.1)*0.3 + gn(p*4.3)*0.2; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float gK = 0.0, rK = 0.0, oil = 0.0;
      {
        vec2 hv = vec2(${(w / 2).toFixed(2)}, ${(d / 2).toFixed(2)});
        ${kind === 'floor' ? `
        vec2 e = hv - abs(vG.xz);
        float edge = 1.0 - smoothstep(0.0, 0.45, min(e.x, e.y));
        gK = edge * 0.55 + smoothstep(0.55, 0.85, gf(vG.xz * 2.2)) * 0.4 + smoothstep(0.6, 0.8, gf(vG.xz * 7.0 + 3.0)) * 0.2;
        rK = smoothstep(0.7, 0.9, gf(vG.xz * 1.3 + 9.0)) * 0.5;
        oil = smoothstep(0.62, 0.72, gf(vG.xz * 0.9 + 21.0));` : `
        vec2 wc = vec2(vG.x + vG.z, vG.y);
        float bottom = 1.0 - smoothstep(0.0, 0.35, vG.y);
        float col = floor(wc.x * 3.0), pick = step(0.72, gh(vec2(col, 2.0)));
        float w2 = 1.0 - abs(fract(wc.x * 3.0) - 0.5) * 2.0;
        float drip = pick * smoothstep(0.8, 0.99, w2) * smoothstep(0.3, 0.8, gf(vec2(col * 0.3, vG.y * 0.9 + gh(vec2(col, 5.0)) * 4.0)));
        float corner = 1.0 - smoothstep(0.0, 0.5, min(hv.x - abs(vG.x), hv.y - abs(vG.z)) + 0.05);
        gK = bottom * (0.5 + 0.5 * gf(wc * vec2(3.0, 8.0))) * 0.7 + corner * smoothstep(0.45, 0.75, gf(wc * 3.0)) * 0.6 + smoothstep(0.62, 0.85, gf(wc * 1.6)) * 0.25;
        rK = drip * 0.9;`}
        gK *= ${amt.toFixed(2)}; rK *= ${amt.toFixed(2)}; oil *= ${(kind === 'floor' && amt > 0.8 ? 1 : 0).toFixed(1)};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.09, 0.04) * (0.7 + 0.6 * gn(vG.xy * 9.0)), clamp(rK, 0.0, 1.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.16, 0.14), clamp(gK, 0.0, 0.75));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.03, 0.035), oil * 0.85);
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + rK * 0.3 + gK * 0.15, 0.0, 1.0);
      roughnessFactor = mix(roughnessFactor, 0.12, oil);`);
  };
  m.customProgramCacheKey = () => 'grime' + kind + w + d + amt;
  return m;
}

function shell(w, d, h, { floor = 0x4a4f52, wall = 0xd9dcd6, ceil = false, floorTex = 'concrete', wallTex = 'paint', dirt = 0.6 } = {}) {
  const scene = new THREE.Scene();
  scene.background = backdrop();
  const g = new THREE.Group(); scene.add(g);
  const fl = box(w, 0.1, d, grime(texMat(floorTex, floor, w / 1.4, d / 1.4), 'floor', w, d, dirt), 0, -0.05, 0); g.add(fl);
  const wB = grime(texMat(wallTex, wall, w / 1.6, h / 1.6), 'wall', w, d, dirt), wS = grime(texMat(wallTex, wall, d / 1.6, h / 1.6), 'wall', w, d, dirt);
  wB.side = wS.side = THREE.DoubleSide;
  // Yan duvarlar ayrı gruplarda: kamera bir duvarın dışına geçince o duvar gizlenir (maket ev görünümü)
  const gB = new THREE.Group(), gL = new THREE.Group(), gR = new THREE.Group(); g.add(gB, gL, gR);
  gB.add(box(w, h, 0.08, wB, 0, h / 2, -d / 2));            // arka duvar
  gL.add(box(0.08, h, d, wS, -w / 2, h / 2, 0));            // sol duvar
  gR.add(box(0.08, h, d, wS, w / 2, h / 2, 0));             // sağ duvar
  scene.userData.walls = [{ g: gL, axis: 'x', lim: -w / 2, sign: -1 }, { g: gR, axis: 'x', lim: w / 2, sign: 1 }, { g: gB, axis: 'z', lim: -d / 2, sign: -1 }];
  if (ceil) g.add(box(w, 0.08, d, M(0xbfc3bd), 0, h, 0));
  shipDetails(g, w, d, h, wall, { gB, gL, gR });
  // kesit kenarı (koyu çerçeve)
  const frame = M(0x1d2b3a);
  g.add(box(w + 0.2, 0.12, 0.12, frame, 0, -0.06, d / 2), box(0.12, h + 0.2, 0.12, frame, -w / 2 - 0.04, h / 2, d / 2), box(0.12, h + 0.2, 0.12, frame, w / 2 + 0.04, h / 2, d / 2));
  if (ceil) g.add(box(w + 0.2, 0.12, 0.12, frame, 0, h + 0.04, d / 2));
  const hemi = new THREE.HemisphereLight(0xdde7f0, 0x20262c, 0.25); scene.add(hemi);
  scene.environment = roomEnv();
  const lamp = new THREE.PointLight(0xfff0d6, 0, w * 2.2, 1.4); lamp.position.set(0, h - 0.15, 0.2); scene.add(lamp);
  lamp.castShadow = true; lamp.shadow.mapSize.set(512, 512); lamp.shadow.bias = -0.003; lamp.shadow.radius = 3;
  const lampMesh = box(0.5, 0.05, 0.18, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d6, emissiveIntensity: 0 }), 0, h - 0.04, 0); g.add(lampMesh);
  const emer = new THREE.PointLight(0xff5a3c, 0, w * 1.8, 1.6); emer.position.set(w / 2 - 0.3, h - 0.25, -d / 2 + 0.3); scene.add(emer);
  const fill = new THREE.DirectionalLight(0xb8c8d8, 0.25); fill.position.set(1, 3, 5); scene.add(fill);
  const lights = (k, t) => {
    lamp.intensity = 16 * k; lampMesh.material.emissiveIntensity = 1.5 * k;
    emer.intensity = (1 - k) * (3 + Math.sin(t * 2) * 0.5);
    hemi.intensity = (0.16 + 0.55 * k) * _comp; fill.intensity = (0.1 + 0.35 * k) * _comp;
  };
  return { scene, g, lights };
}
function rig(target, dist, pitch = 0.32, yawR = 0.28, fitW = 5) { return { target, dist, yaw: 0, pitch, yawR, pitchR: [0.1, 1.0], fitW }; }

// ---------- Köprüüstü ----------
function bridge() {
  const W = 5.2, D = 2.6, H = 1.75, R = shell(W, D, H, { floor: 0x6b7278, wall: 0xe3e6e1 });
  const { scene, g } = R;
  // ön camlar: dışarıda deniz ve gökyüzü
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  // Dış manzara hava ve saate göre çizilir; yağmurda camdan süzülen damlalar
  const PAL = {
    day: { clear: ['#5b8db8', '#c9d8e2', '#2a5671', '#173447'], cloudy: ['#7d8890', '#b4bcc1', '#34505f', '#1d3140'], rain: ['#5e676e', '#8d969c', '#2b414e', '#17262f'] },
    dusk: { clear: ['#3d4f78', '#e0a27a', '#3a3f52', '#1c2230'], cloudy: ['#4b4a52', '#8a7a72', '#2e3540', '#171d26'], rain: ['#3c3d44', '#66605e', '#252d36', '#12181f'] },
    night: { clear: ['#05080f', '#141c2a', '#0a1622', '#050b12'], cloudy: ['#07090d', '#111418', '#0a1218', '#05090d'], rain: ['#06080b', '#0e1114', '#091016', '#04080b'] }
  };
  const drops = Array.from({ length: 70 }, () => ({ x: Math.random() * 512, y: Math.random() * 128, v: 6 + Math.random() * 20, r: 1 + Math.random() * 2.2 }));
  let viewKey = '', lastDraw = 0;
  function drawView(wx, mood, t) {
    const p = PAL[mood][wx];
    const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, p[0]); gr.addColorStop(0.55, p[1]); gr.addColorStop(0.56, p[2]); gr.addColorStop(1, p[3]);
    x.fillStyle = gr; x.fillRect(0, 0, 512, 128);
    if (mood !== 'night' && wx !== 'rain') { x.fillStyle = 'rgba(120,130,140,0.55)'; x.fillRect(380, 62, 90, 9); x.fillRect(395, 54, 6, 8); x.fillRect(430, 50, 4, 12); } // uzakta liman
    if (mood === 'night' && wx !== 'rain') { x.fillStyle = '#ffd98a'; for (let i = 0; i < 9; i++) x.fillRect(382 + i * 10, 66, 2, 2); }
    x.fillStyle = '#0e1a24'; x.beginPath(); x.moveTo(200, 128); x.lineTo(256, 84); x.lineTo(312, 128); x.fill(); // pruva silüeti
    if (wx === 'rain') {
      x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, 0, 512, 128);
      for (const d of drops) {
        const y = (d.y + t * d.v) % 140 - 6;
        x.strokeStyle = 'rgba(220,232,240,0.35)'; x.lineWidth = d.r * 0.6; x.beginPath(); x.moveTo(d.x, y - d.r * 4); x.lineTo(d.x, y); x.stroke();
        x.fillStyle = 'rgba(235,242,248,0.55)'; x.beginPath(); x.arc(d.x, y, d.r, 0, 7); x.fill();
      }
    }
    view.needsUpdate = true;
  }
  const view = new THREE.CanvasTexture(c); view.colorSpace = THREE.SRGBColorSpace;
  drawView('clear', 'day', 0);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, 0.62), new THREE.MeshBasicMaterial({ map: view }));
  glass.position.set(0, 1.2, -D / 2 + 0.05); g.add(glass);
  for (let i = 0; i <= 5; i++) g.add(box(0.06, 0.66, 0.06, M(0x1d2b3a), -W / 2 + 0.2 + i * (W - 0.4) / 5, 1.2, -D / 2 + 0.07));
  // konsol, ekranlar, dümen, telsiz, harita masası
  g.add(box(W - 0.6, 0.62, 0.55, texMat('paint', 0x6f7b83, 4, 1, { metalness: 0.4 }), 0, 0.31, -D / 2 + 0.45));
  const scr = [];
  for (const sx of [-1.4, -0.6, 0.6]) { const s = box(0.52, 0.34, 0.04, new THREE.MeshStandardMaterial({ color: 0x0a1410, emissive: 0x2bd17e, emissiveIntensity: 0 }), sx, 0.72, -D / 2 + 0.32); s.rotation.x = -0.4; g.add(s); scr.push(s); }
  const radar = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), new THREE.MeshStandardMaterial({ color: 0x06120c, emissive: 0x2bd17e, emissiveIntensity: 0 }));
  radar.position.set(1.45, 0.73, -D / 2 + 0.3); radar.rotation.x = -Math.PI / 2 + 0.5; g.add(radar);
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.02), new THREE.MeshBasicMaterial({ color: 0x9bffcf, transparent: true, opacity: 0 }));
  sweep.geometry.translate(0.135, 0, 0); sweep.position.set(0, 0, 0.005); radar.add(sweep);
  const blip = new THREE.Mesh(new THREE.CircleGeometry(0.02, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0 })); blip.position.set(0.12, 0.16, 0.006); radar.add(blip);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 24), M(0x6b4a2b)); wheel.position.set(0, 0.95, -D / 2 + 0.85); wheel.rotation.x = -0.3; g.add(wheel);
  g.add(cyl(0.04, 0.9, M(0x2b3138), 0, 0.45, -D / 2 + 0.85));
  const radio = box(0.5, 0.3, 0.3, M(0x2b3138), -2.15, 0.9, -0.5); g.add(radio);
  const radioLed = box(0.06, 0.06, 0.02, new THREE.MeshBasicMaterial({ color: 0x331111 }), -2.0, 0.95, -0.34); g.add(radioLed);
  g.add(box(0.9, 0.06, 0.7, M(0x8a6a48), 1.9, 0.75, 0.6), box(0.06, 0.72, 0.06, M(0x2b3138), 1.9, 0.38, 0.6));
  const chair = new THREE.Group(); chair.add(cyl(0.22, 0.08, M(0x222222), 0, 0.55, 0), cyl(0.04, 0.55, M(0x444444), 0, 0.27, 0), box(0.4, 0.45, 0.06, M(0x222222), 0, 0.8, 0.2)); chair.position.set(0.8, 0, 0.1); g.add(chair);
  g.add(box(0.75, 0.32, 0.02, new THREE.MeshBasicMaterial({ color: 0xf3efe4 }), 1.9, 0.79, 0.6));
  return {
    scene, cam: rig(V(0, 0.8, 0), 6.4, 0.62, 0.28, 5.2),
    spots: { radio: V(-2.0, 1.3, -0.4), wheel: V(0, 1.2, -0.6) },
    idle: { deniz: V(-0.3, 0, -0.35), riza: V(0.9, 0, 0.5), hamdi: V(1.2, 0, 0.3), levan: V(-1.2, 0, 0.4), yasar: V(-0.8, 0, 0.6) },
    face: { deniz: Math.PI },
    update(t, s, k) {
      R.lights(k, t);
      if (s) {
        const wx = s.weather || 'clear', mood = s.phase === 'night' ? 'night' : s.phase === 'evening' ? 'dusk' : 'day', key = wx + mood;
        if (key !== viewKey || (wx === 'rain' && t - lastDraw > 0.12)) { viewKey = key; lastDraw = t; drawView(wx, mood, t); }
      }
      for (const sc of scr) sc.material.emissiveIntensity = k * (0.5 + 0.1 * Math.sin(t * 3 + sc.position.x));
      radar.material.emissiveIntensity = k * 0.25; sweep.rotation.z = -t * 1.6; sweep.material.opacity = k * 0.9;
      blip.material.opacity = k * (0.5 + 0.5 * Math.max(0, Math.cos(-t * 1.6 - Math.atan2(0.16, 0.12))));
      radioLed.material.color.setHex(k > 0.5 ? (Math.sin(t * 4) > 0 ? 0x5cff8a : 0x1a6b34) : 0x331111);
    }
  };
}

// ---------- Kaptan kamarası ----------
function captain() {
  const W = 3.6, D = 2.6, H = 1.65, R = shell(W, D, H, { floor: 0xc9a77e, wall: 0xf1ebdf, floorTex: 'sole', wallTex: 'lambri', dirt: 0.35 });
  const { scene, g } = R;
  const wood = texMat('ash', 0xa8784a, 1, 1);
  g.add(box(1.0, 0.35, 2.0, wood, -1.2, 0.18, -0.25), box(0.9, 0.12, 1.85, M(0x3d5a7a), -1.2, 0.41, -0.25), box(0.5, 0.08, 0.35, M(0xf2efe8), -1.2, 0.5, -1.0));
  g.add(box(1.1, 0.06, 0.6, wood, 0.8, 0.72, -0.95), box(0.06, 0.7, 0.55, wood, 0.3, 0.35, -0.95), box(0.06, 0.7, 0.55, wood, 1.3, 0.35, -0.95));
  const log = box(0.36, 0.04, 0.26, M(0x5a1f1a), 0.7, 0.77, -0.95); log.rotation.y = 0.2; g.add(log);
  const lampL = new THREE.PointLight(0xffc66b, 0, 3, 2); lampL.position.set(1.15, 1.0, -0.95); scene.add(lampL);
  g.add(cyl(0.05, 0.3, M(0x2b3138), 1.15, 0.9, -0.95));
  g.add(box(0.5, 0.55, 0.45, M(0x4a5056), 1.45, 0.28, 0.4)); // kasa
  g.add(box(0.06, 0.06, 0.02, M(0xc9b36b), 1.45, 0.38, 0.63));
  const port = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), new THREE.MeshBasicMaterial({ color: 0x5b8db8 })); port.position.set(-0.1, 1.1, -D / 2 + 0.05); g.add(port);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.03, 8, 24), M(0xb08a4a, { metalness: 0.6 })); rim.position.copy(port.position); g.add(rim);
  const photo = box(0.26, 0.2, 0.02, M(0x222222), 0.8, 1.15, -D / 2 + 0.06); g.add(photo);
  g.add(box(0.7, 1.4, 0.5, wood, -1.5, 0.7, 1.0)); // dolap
  return {
    scene, cam: rig(V(0, 0.75, 0), 5.0, 0.62, 0.28, 3.6),
    spots: { desk: V(0.8, 1.3, -0.9), safe: V(1.45, 0.9, 0.4) },
    idle: {}, face: {},
    update(t, s, k) { R.lights(k, t); lampL.intensity = 1.2 + 1.5 * k; }
  };
}

// ---------- Mürettebat kamaraları: iki katlı kesit (üstte 3, altta 2 kamara + duş) ----------
function cabins() {
  const scene = new THREE.Scene(); scene.background = backdrop();
  const g = new THREE.Group(); scene.add(g);
  const CW = 1.7, D = 2.2, H = 1.55, wall = grime(texMat('lambri', 0xf1ebdf, 1, 1), 'wall', 99, D, 0.35); wall.side = THREE.DoubleSide;
  const cabFloor = grime(texMat('sole', 0xc9a77e, 1.2, 1.6), 'floor', 99, D, 0.35), bedWood = texMat('ash', 0x9a6c40, 1, 1);
  const hemi = new THREE.HemisphereLight(0xdde7f0, 0x20262c, 0.25); scene.add(hemi);
  scene.environment = roomEnv();
  const fill = new THREE.DirectionalLight(0xb8c8d8, 0.2); fill.position.set(1, 3, 5); scene.add(fill);
  const lamps = [], emers = [];
  const layout = [['riza', -1, 1], ['hamdi', 0, 1], ['yasar', 1, 1], ['levan', -1, 0], ['deniz', 0, 0], [null, 1, 0]];
  const beds = {};
  const decor = {
    riza: m => m.add(box(0.22, 0.16, 0.02, M(0x222222), 0.3, 1.0, -D / 2 + 0.06)),            // kızının fotoğrafı
    hamdi: m => m.add(box(0.3, 0.3, 0.3, M(0x5a6a3a), 0.45, 0.15, 0.2)),                       // alet çantası
    yasar: m => m.add(cyl(0.12, 0.2, M(0xb0b6ba), 0.45, 0.72, -0.8)),                            // demlik
    levan: m => { const f = box(0.5, 0.32, 0.01, M(0xffffff), 0.25, 1.0, -D / 2 + 0.06); m.add(f); m.add(box(0.5, 0.06, 0.012, M(0xd62e2e), 0.25, 1.0, -D / 2 + 0.065), box(0.06, 0.32, 0.012, M(0xd62e2e), 0.25, 1.0, -D / 2 + 0.065)); }, // bayrak
    deniz: m => m.add(box(0.36, 0.02, 0.26, M(0x30363c), 0.45, 0.76, -0.8))                     // dizüstü
  };
  const NAMES = { riza: 'RIZA', hamdi: 'HAMDİ', yasar: 'YAŞAR', levan: 'LEVAN', deniz: 'DENİZ' };
  for (const [who, cx, cy] of layout) {
    const m = new THREE.Group(); m.position.set(cx * CW, cy * (H + 0.12), 0); g.add(m);
    m.add(box(CW, 0.1, D, cabFloor, 0, -0.05, 0), box(CW, H, 0.08, wall, 0, H / 2, -D / 2), box(0.08, H, D, wall, -CW / 2, H / 2, 0));
    if (cx === 1) m.add(box(0.08, H, D, wall, CW / 2, H / 2, 0));
    const lamp = new THREE.PointLight(0xfff0d6, 0, 3.2, 1.6); lamp.position.set(0, H - 0.2, 0.2); m.add(lamp); lamps.push(lamp);
    const em = new THREE.PointLight(0xff5a3c, 0, 2.6, 1.8); em.position.set(0.5, H - 0.3, -0.6); m.add(em); emers.push(em);
    if (!who) { // duş ve lavabo
      m.add(box(0.7, 0.05, 0.7, M(0xe9eef3), -0.3, 0.03, -0.55), box(0.04, 1.2, 0.04, M(0xb0b6ba), -0.3, 0.6, -0.85), box(0.45, 0.12, 0.3, M(0xe9eef3), 0.45, 0.7, -0.85));
      continue;
    }
    m.add(box(0.75, 0.3, 1.7, bedWood, -0.42, 0.15, -0.15), box(0.7, 0.1, 1.6, M(0x4b6a8a), -0.42, 0.35, -0.15), box(0.35, 0.07, 0.28, M(0xf2efe8), -0.42, 0.43, -0.8));
    m.add(box(0.45, 1.1, 0.4, M(0x8e9aa3), 0.55, 0.55, 0.6)); // dolap
    m.add(box(0.5, 0.05, 0.45, M(0x7a5634), 0.45, 0.68, -0.8));
    decor[who](m);
    const nm = label(NAMES[who], 0.9, 0.18); nm.position.set(0, H - 0.18, -D / 2 + 0.06); m.add(nm);
    beds[who] = new THREE.Vector3(-0.42 + cx * CW, cy * (H + 0.12) + 0.4, -0.15);
  }
  const frame = M(0x1d2b3a);
  g.add(box(3 * CW + 0.2, 0.12, 0.12, frame, 0, -0.06, D / 2), box(3 * CW + 0.2, 0.12, 0.12, frame, 0, H + 0.06, D / 2), box(3 * CW + 0.2, 0.12, 0.12, frame, 0, 2 * H + 0.18, D / 2));
  const idle = {}, standAt = {};
  for (const [who, cx, cy] of layout) if (who) standAt[who] = V(0.15 + cx * CW, cy * (H + 0.12), 0.25);
  return {
    scene, cam: rig(V(0, H + 0.05, 0), 7.6, 0.14, 0.22, 5.1),
    spots: {}, idle: standAt, beds, face: {},
    update(t, s, k) {
      for (const l of lamps) l.intensity = 9 * k;
      for (const e of emers) e.intensity = (1 - k) * (2 + Math.sin(t * 2) * 0.3);
      hemi.intensity = 0.07 + 0.55 * k; fill.intensity = 0.05 + 0.3 * k;
    }
  };
}

// ---------- Salon ve kuzine ----------
function mess() {
  const W = 5.0, D = 2.8, H = 1.65, R = shell(W, D, H, { floor: 0x8c8678, wall: 0xeeeae0 });
  const { scene, g } = R;
  // kuzine (sol): ocak, tezgâh, soğuk oda kapısı
  g.add(box(1.8, 0.62, 0.6, texMat('metal', 0xc9ced2, 2, 1, { metalness: 0.7, roughness: 0.6 }), -1.5, 0.31, -D / 2 + 0.35));
  const pot = cyl(0.17, 0.22, M(0x8e969c, { metalness: 0.6 }), -1.9, 0.73, -D / 2 + 0.35); g.add(pot);
  const steam = [];
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })); p.userData.k = i / 4; g.add(p); steam.push(p); }
  const cold = box(0.7, 1.3, 0.08, M(0xcfd8dc, { metalness: 0.4 }), -2.1, 0.65, 0.2); cold.rotation.y = Math.PI / 2; g.add(cold);
  g.add(box(0.05, 0.3, 0.05, M(0x444444), -2.04, 0.7, 0.45));
  // kiler rafı: yiyecek seviyesine göre dolu/boş
  const shelf = new THREE.Group(); shelf.position.set(-0.1, 0, -D / 2 + 0.18); g.add(shelf);
  for (const y of [0.55, 0.95, 1.35]) shelf.add(box(1.1, 0.04, 0.3, M(0x7a5634), 0, y, 0));
  const cans = [];
  const canM = [M(0xc8643b), M(0xd9a520), M(0x6a9c4e), M(0xe9eef3)];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) { const c = cyl(0.045, 0.12, canM[(i + row) % 4], -0.46 + i * 0.13, 0.63 + row * 0.4, 0, 10); shelf.add(c); cans.push(c); }
  // su deposu göstergesi
  const tank = box(0.35, 1.0, 0.35, M(0x9fb7c8), 0.9, 0.5, -D / 2 + 0.25); g.add(tank);
  const lvl = box(0.06, 1, 0.02, new THREE.MeshBasicMaterial({ color: 0x4fb3ff }), 0.9, 0, -D / 2 + 0.44); g.add(lvl);
  // salon (sağ): masa ve banklar
  g.add(box(1.6, 0.06, 0.8, texMat('ash', 0xa8784a, 2, 1), 1.5, 0.7, 0.2), box(0.08, 0.68, 0.08, M(0x2b3138), 1.5, 0.35, 0.2));
  g.add(box(1.6, 0.36, 0.32, M(0x3d5a7a), 1.5, 0.18, -0.45), box(1.6, 0.36, 0.32, M(0x3d5a7a), 1.5, 0.18, 0.85));
  const tv = box(0.6, 0.36, 0.04, new THREE.MeshStandardMaterial({ color: 0x0b0f14, emissive: 0x6fa7cc, emissiveIntensity: 0 }), 1.5, 1.2, -D / 2 + 0.06); g.add(tv);
  return {
    scene, cam: rig(V(0, 0.75, 0), 6.2, 0.62, 0.28, 5.0),
    spots: { stove: V(-1.6, 1.25, -0.9), table: V(1.5, 1.2, 0.2) },
    idle: { yasar: V(-1.5, 0, -0.55) },
    seats: { riza: V(1.0, 0, -0.45), hamdi: V(1.6, 0, -0.45), levan: V(2.1, 0, -0.45), deniz: V(1.2, 0, 0.85), yasar: V(1.9, 0, 0.85) },
    face: { yasar: Math.PI },
    update(t, s, k) {
      R.lights(k, t);
      const food = s ? s.res.f : 50, shown = Math.round(cans.length * Math.min(1, food / 80));
      cans.forEach((c, i) => { c.visible = i < shown; });
      const w = s ? s.res.w / 100 : 0.5; lvl.scale.y = Math.max(0.02, w); lvl.position.y = 0.02 + w * 0.5;
      tv.material.emissiveIntensity = k * (0.3 + 0.15 * Math.sin(t * 7));
      for (const p of steam) { p.userData.k = (p.userData.k + 0.006) % 1; const q = p.userData.k; p.position.set(-1.9 + Math.sin(q * 6 + t) * 0.04, 0.88 + q * 0.6, -D / 2 + 0.35); p.material.opacity = k * 0.35 * (1 - q); p.scale.setScalar(0.6 + q * 1.5); }
    }
  };
}

// ---------- Makine dairesi ----------
function engine() {
  const W = 5.4, D = 3.2, H = 2.2, R = shell(W, D, H, { floor: 0x8a9196, wall: 0xc4ccc8, floorTex: 'metal', dirt: 1.0 });
  const { scene, g } = R;
  const green = texMat('paint', 0x5f7a6a, 2, 1, { metalness: 0.5 }), steel = texMat('metal', 0xaab2b8, 1, 1, { metalness: 0.8 });
  // ana makine (durgun — gemi hacizli)
  g.add(box(2.2, 0.9, 1.0, green, -1.2, 0.45, -0.4));
  for (let i = 0; i < 6; i++) g.add(cyl(0.13, 0.25, steel, -2.0 + i * 0.32, 1.02, -0.4, 12));
  g.add(box(2.2, 0.08, 0.1, M(0xd9a520), -1.2, 0.6, 0.12)); // sarı uyarı şeridi
  // jeneratör (çalışınca titrer, volan döner)
  const gen = new THREE.Group(); gen.position.set(1.4, 0, -0.6); g.add(gen);
  gen.add(box(1.2, 0.6, 0.6, M(0x2f4f7a, { metalness: 0.4 }), 0, 0.3, 0));
  const fly = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20), steel); fly.rotation.z = Math.PI / 2; fly.position.set(0.66, 0.35, 0); gen.add(fly);
  fly.add(box(0.09, 0.5, 0.06, M(0xc8643b), 0, 0, 0)).rotation.set(0, 0, 0);
  const genLed = box(0.08, 0.08, 0.02, new THREE.MeshBasicMaterial({ color: 0x441111 }), -0.4, 0.5, 0.31); gen.add(genLed);
  // yakıt tankı ve seviye göstergesi
  g.add(box(0.7, 1.7, 0.6, M(0x7c2a20), 2.25, 0.85, -1.1));
  const fuel = box(0.06, 1, 0.02, new THREE.MeshBasicMaterial({ color: 0xe0a943 }), 1.88, 0, -0.95); g.add(fuel);
  // borular
  for (const [y, z, c] of [[1.7, -1.5, 0x9a2e2e], [1.85, -1.45, 0x2f6fb3], [1.55, -1.5, 0xd9dcd6]]) { const p = cyl(0.06, W - 0.3, M(c), 0, y, z, 10); p.rotation.z = Math.PI / 2; g.add(p); }
  // tezgâh ve el feneri
  g.add(box(1.1, 0.06, 0.5, M(0x6b5a48), -2.0, 0.75, 1.0), box(0.06, 0.72, 0.45, M(0x2b3138), -2.5, 0.37, 1.0));
  const torch = new THREE.SpotLight(0xfff2cc, 0, 6, 0.5, 0.6, 1.5); torch.position.set(1.6, 1.5, 0.6); torch.target.position.set(1.4, 0.3, -0.6); scene.add(torch, torch.target);
  return {
    scene, cam: rig(V(0, 0.9, 0), 7.0, 0.62, 0.28, 5.4),
    spots: { gen: V(1.4, 1.0, -0.2), tank: V(2.25, 1.9, -1.1) },
    idle: { riza: V(0.3, 0, 0.5) },
    work: { gen: V(1.3, 0, 0.2) },
    face: { riza: Math.PI },
    workFace: { gen: Math.PI },
    update(t, s, k, dt, busy) {
      R.lights(k, t);
      const on = s && s.gen === 'on';
      fly.rotation.x += on ? dt * 18 : 0;
      gen.position.y = on ? Math.sin(t * 60) * 0.006 : 0;
      genLed.material.color.setHex(on ? 0x3cff7a : 0x441111);
      const f = s ? s.res.u / 100 : 0.5; fuel.scale.y = Math.max(0.02, f * 1.5); fuel.position.y = 0.1 + f * 0.75;
      torch.intensity = busy && !on ? 8 : 0;
    }
  };
}

// ---------- Ambar ----------
function hold(cargo) {
  const W = 4.6, D = 3.6, H = 2.8, R = shell(W, D, H, { floor: 0x6a5a4a, wall: 0x8a6a52, ceil: false, floorTex: 'metal', dirt: 0.9 });
  const { scene, g } = R;
  // pas lekeli duvarlar, merdiven, yukarıda açık ambar ağzı ışığı
  for (let i = 0; i < 6; i++) g.add(box(0.04, H, 0.05, M(0x4a3e34), -W / 2 + 0.6 + i * 0.7, H / 2, -D / 2 + 0.06));
  for (let i = 0; i < 8; i++) g.add(box(0.5, 0.03, 0.04, M(0x9aa3a9), -W / 2 + 0.35, 0.3 + i * 0.32, -D / 2 + 0.12));
  const sky = new THREE.DirectionalLight(0xdfe9f2, 1.4); sky.position.set(0, 8, 0); scene.add(sky);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, H, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xdfe9f2, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }));
  shaft.position.set(0.3, H / 2, -0.2); g.add(shaft);
  const c = new THREE.Group(); g.add(c);
  const r = (a, b) => a + Math.random() * (b - a);
  if (cargo === 'cement') {
    const bag = M(0xd8d4cc, { roughness: 1 });
    for (let y = 0; y < 4; y++) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { if (y === 3 && (i + j) % 2) continue; const b = box(0.42, 0.18, 0.28, bag, -0.9 + i * 0.44, 0.09 + y * 0.19, -0.9 + j * 0.3); b.rotation.y = r(-0.08, 0.08); c.add(b); }
  } else if (cargo === 'corn') {
    const heap = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.2, 28), M(0xe0b23a, { roughness: 1 })); heap.position.set(0.2, 0.6, -0.4); heap.scale.z = 0.7; c.add(heap);
  } else if (cargo === 'scrap') {
    const rust = [M(0x6b3a22), M(0x4a4e52), M(0x7c4a2a), M(0x3a3e42)];
    for (let i = 0; i < 70; i++) { const m = rust[i % 4]; const o = Math.random() < 0.5 ? box(r(0.1, 0.6), r(0.05, 0.3), r(0.1, 0.5), m) : cyl(r(0.04, 0.12), r(0.3, 0.9), m); const a = Math.random() * Math.PI * 2, d = Math.random() * 1.4; o.position.set(0.2 + Math.cos(a) * d, r(0.05, 1.0 - d * 0.5), -0.4 + Math.sin(a) * d * 0.7); o.rotation.set(r(0, 3), r(0, 3), r(0, 3)); c.add(o); }
  } else {
    const steel = M(0x5a4a40, { metalness: 0.5 });
    for (let b = 0; b < 6; b++) { const bundle = new THREE.Group(); for (let i = 0; i < 9; i++) { const rod = cyl(0.025, 3.0, steel, (i % 3) * 0.06, Math.floor(i / 3) * 0.06, 0, 6); rod.rotation.z = Math.PI / 2; bundle.add(rod); } bundle.position.set(0, 0.06 + b * 0.2, -1.0 + (b % 3) * 0.45); bundle.rotation.y = r(-0.05, 0.05); c.add(bundle); }
  }
  return {
    scene, cam: rig(V(0, 0.9, 0), 7.0, 0.66, 0.28, 4.6),
    spots: { cargo: V(0.2, 1.4, -0.4) },
    idle: { hamdi: V(-1.4, 0, 0.9) },
    face: { hamdi: Math.PI * 0.8 },
    update(t, s, k) { R.lights(Math.max(k, 0.35), t); }
  };
}

export function buildInteriors(cargo) {
  const out = { bridge: bridge(), captain: captain(), cabins: cabins(), mess: mess(), engine: engine(), hold: hold(cargo) };
  for (const v of Object.values(out)) enableShadows(v.scene);
  return out;
}
