// 120 Days at Anchor — 3D sahne (Three.js). Demir yerinde ~88 m kuru yük koster gemisi.
// Gemi z ekseni boyunca uzanır: pruva -z (ekranın üstü), kıç +z (kameraya yakın).
import * as THREE from '../vendor/three.module.js';

const CREW_COLORS = { riza: 0x3b5f8a, hamdi: 0xd08a2e, yasar: 0xe8e2d4, levan: 0x5d8a4e, deniz: 0xc0504d };
const DECK = 2.5;

// Sahnedeki yerler (işlerin ve konuşmacıların yeri)
export const SPOTS = {
  engine: new THREE.Vector3(1.6, DECK, 11.4),   // makine dairesi kapısı (köşk önü, sancak)
  stern: new THREE.Vector3(-2.6, DECK, 5.5),    // iskele küpeştesi (balık tutma)
  hatch: new THREE.Vector3(0, DECK + 0.8, -2),  // ambar kapakları
  bridge: new THREE.Vector3(0, DECK + 6.6, 13), // köprüüstü (telsiz)
  galley: new THREE.Vector3(-1.6, DECK, 11.4),  // kuzine kapısı
  bow: new THREE.Vector3(0, DECK + 1, -17)
};
const IDLE = {
  riza: new THREE.Vector3(2.2, DECK, 10.6), hamdi: new THREE.Vector3(0.1, DECK, 6.6),
  yasar: new THREE.Vector3(-2.0, DECK, 10.6), levan: new THREE.Vector3(-2.1, DECK, 8.2),
  deniz: new THREE.Vector3(2.0, DECK, 4.4)
};
const WORK = {
  engine: new THREE.Vector3(1.6, DECK, 11.5), stern: new THREE.Vector3(-2.5, DECK, 5.6),
  hatch: new THREE.Vector3(2.6, DECK, -2)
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
  const target = new THREE.Vector3(0, 3.2, 5.5);
  let camDist = 44, camYaw = Math.PI + 0.55, camPitch = 0.58;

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
  const ship = new THREE.Group(); scene.add(ship);
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0.15 });
  const outline = hullGeometry();
  const ext = (depth, m, y) => {
    const g = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: 16 });
    g.rotateX(Math.PI / 2); // şekil x/z düzlemine yatar, aşağı doğru uzanır
    const me = new THREE.Mesh(g, m); me.position.y = y; return me;
  };
  ship.add(ext(1.6, mat(0x8a2e22), 0.1));            // su altı: kırmızı boya
  ship.add(ext(2.5, mat(0x1d2b3a), DECK));            // borda: koyu lacivert
  const sheer = ext(0.12, mat(0xe9eef3), DECK + 0.05); ship.add(sheer); // güverte kenarı beyaz şerit
  const deckMat = mat(0x5c6a5a); deckMat.side = THREE.DoubleSide;
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(outline), deckMat);
  deck.geometry.rotateX(Math.PI / 2); deck.position.y = DECK + 0.02; ship.add(deck);
  // Küpeşte (bulwark)
  const railPts = outline.getPoints(40).map(p => new THREE.Vector3(p.x, DECK + 0.9, p.y));
  const rail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(railPts), new THREE.LineBasicMaterial({ color: 0xdfe6ea }));
  ship.add(rail);
  // Ambar kapakları
  const hatchMat = mat(0x3c5a48);
  for (let i = 0; i < 4; i++) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.8, 5.2), hatchMat);
    h.position.set(0, DECK + 0.4, -10.6 + i * 5.5); ship.add(h);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.1, 0.15), mat(0x2b3f33));
    rib.position.set(0, DECK + 0.82, -8 + i * 5.5); ship.add(rib);
  }
  // Baş kasara ve direk
  const fc = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1, 3.4), mat(0x1d2b3a)); fc.position.set(0, DECK + 0.5, -15.2); ship.add(fc);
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
  // Baca dumanı (jeneratör)
  const smoke = [];
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0x9aa3a9, transparent: true, opacity: 0.0, roughness: 1, depthWrite: false });
  for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), smokeMat.clone()); p.userData.t = i / 8; ship.add(p); smoke.push(p); }

  // ---------- İş görselleri ----------
  const props = {};
  // Yağmur brandası + variller
  props.rain = new THREE.Group();
  const tarp = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.6, 6, 6), new THREE.MeshStandardMaterial({ color: 0x2f6fb3, side: THREE.DoubleSide, roughness: 0.6 }));
  tarp.rotation.x = -Math.PI / 2; tarp.position.set(0, DECK + 2.1, -2);
  const tp = tarp.geometry.attributes.position; for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i); tp.setZ(i, -0.5 * (1 - (x * x) / 4.4 - (y * y) / 3.3)); }
  tarp.geometry.computeVertexNormals();
  props.rain.add(tarp);
  for (const x of [-1.6, 1.6]) for (const z of [-3.6, -0.4]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3), mat(0xdddddd)); pole.position.set(x * 1.25, DECK + 1.45, z); props.rain.add(pole);
  }
  const barrelMat = mat(0x2f6fb3);
  props.barrels = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 14), barrelMat); b.position.set(-0.9 + i * 0.9, DECK + 1.3, -2); props.rain.add(b); props.barrels.push(b);
  }
  props.rain.visible = false; ship.add(props.rain);
  // Olta + kova
  props.fish = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 3.2), mat(0x4a3420));
  rod.position.set(-3.4, DECK + 1.9, 5.6); rod.rotation.z = 0.9; props.fish.add(rod);
  props.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-4.7, DECK + 2.9, 5.6), new THREE.Vector3(-6.2, 0, 5.6)]), new THREE.LineBasicMaterial({ color: 0xeeeeee }));
  props.fish.add(props.line);
  props.fish.visible = false; ship.add(props.fish);
  props.bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.5, 12), mat(0xc0c6ca));
  props.bucket.position.set(-1.7, DECK + 0.25, 6.6); props.bucket.visible = false; ship.add(props.bucket);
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
    g.position.copy(IDLE[id]);
    g.userData = { target: IDLE[id].clone(), walking: false, phase: Math.random() * 6 };
    ship.add(g); crew[id] = g;
  }

  // ---------- Durum ----------
  let mood = 'day', lightsOn = false, lightK = 0, moodK = 0;
  const DAY = { top: new THREE.Color(0x5b8db8), bot: new THREE.Color(0xd9e4ea), sea: new THREE.Color(0x1f4a63), hemi: 1.1, sun: 2.2 };
  const DUSK = { top: new THREE.Color(0x1d2540), bot: new THREE.Color(0xd98b5f), sea: new THREE.Color(0x1a2d40), hemi: 0.55, sun: 0.9 };
  const NIGHT = { top: new THREE.Color(0x050b16), bot: new THREE.Color(0x1a2a3d), sea: new THREE.Color(0x0b1824), hemi: 0.22, sun: 0.12 };
  const tmp = { top: new THREE.Color(), bot: new THREE.Color(), sea: new THREE.Color() };

  function setState(s, presence = {}) {
    lightsOn = s.gen === 'on';
    mood = s.phase === 'night' ? 'night' : s.phase === 'evening' ? 'dusk' : 'day';
    const running = new Set(s.jobs.map(j => j.id));
    props.gen.visible = running.has('gen');
    props.fish.visible = running.has('fish');
    props.rain.visible = running.has('rain') || s.jobsToday.includes('rain');
    props.bucket.visible = s.jobsToday.includes('fish');
    const jobOf = { gen: ['riza', 'engine'], fish: ['levan', 'stern'], rain: ['deniz', 'hatch'] };
    const busyWho = {};
    for (const id of running) busyWho[jobOf[id][0]] = WORK[jobOf[id][1]];
    for (const [id, g] of Object.entries(crew)) {
      const p = s.crew[id];
      g.visible = !!p?.onboard;
      const t = busyWho[id] || presence[id] || IDLE[id];
      g.userData.target.copy(t);
    }
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Dikey ekranda gemi sığsın diye uzaklığı en-boy oranına göre ayarla
    camDist = 30 / Math.min(1, Math.max(0.42, camera.aspect * 1.15));
    camera.updateProjectionMatrix();
  }

  const clock = new THREE.Clock();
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
    // Mürettebat yürüyüşü
    for (const g of Object.values(crew)) {
      const d = g.userData.target.clone().sub(g.position); d.y = 0;
      const dist = d.length();
      if (dist > 0.05) {
        const step = Math.min(dist, dt * 2.6);
        g.position.addScaledVector(d.normalize(), step);
        g.rotation.y = Math.atan2(d.x, d.z);
        g.children[0].position.y = 0.72 + Math.abs(Math.sin(t * 9)) * 0.06;
      } else {
        g.children[0].position.y = 0.72 + Math.sin(t * 1.5 + g.userData.phase) * 0.015;
      }
    }
    renderer.render(scene, camera);
  }

  // Ekran koordinatı (işaretler için)
  const v = new THREE.Vector3();
  function project(worldPos) {
    v.copy(worldPos).applyMatrix4(ship.matrixWorld).project(camera);
    return { x: (v.x * 0.5 + 0.5) * canvas.clientWidth, y: (-v.y * 0.5 + 0.5) * canvas.clientHeight, behind: v.z > 1 };
  }
  function anchorOf(key) {
    if (crew[key]) return crew[key].position.clone().add(new THREE.Vector3(0, 2.2, 0));
    return SPOTS[key] ? SPOTS[key].clone().add(new THREE.Vector3(0, 1.4, 0)) : SPOTS.bridge.clone();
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
