// Catch & Capital'den alınan gökyüzü ve okyanus (aynı geliştiricinin oyunu): bulut kubbesi, evresine göre ay,
// yıldızlar, güneş parlaması ve Gerstner dalgalı okyanus. Hepsi özel gölgelendirici: three.js'in yerleşik ışık ve sis
// kodunu kullanmaz (bazı iPhone'larda o kod yüzeyleri karartıyor). Sis rengi/yoğunluğu okyanusa uniform olarak verilir.
import * as T from 'three';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const NOISE_GLSL = 'float g3h(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float g3n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(g3h(i),g3h(i+vec3(1,0,0)),f.x),mix(g3h(i+vec3(0,1,0)),g3h(i+vec3(1,1,0)),f.x),f.y),mix(mix(g3h(i+vec3(0,0,1)),g3h(i+vec3(1,0,1)),f.x),mix(g3h(i+vec3(0,1,1)),g3h(i+vec3(1,1,1)),f.x),f.y),f.z);}';

const OCEAN_VS = `
uniform float uT, uQ; uniform vec4 uW[6]; uniform vec2 uOff;
varying vec3 vW; varying vec3 vN; varying float vH; varying float vJ;
void main(){
  vec2 xz = position.xz + uOff; vec3 p = vec3(xz.x, 0.0, xz.y); vec3 n = vec3(0.0,1.0,0.0); float jac = 0.0; float fall = 1.0 - smoothstep(260.0, 1100.0, length(position.xz));
  for(int i=0;i<6;i++){ vec2 D = uW[i].xy; float A = uW[i].z * fall, L = uW[i].w; if(A<=0.0) continue; float k = 6.2831853/L, w = sqrt(9.8*k), ph = k*dot(D,xz) - w*uT + float(i)*1.7; float Cc = cos(ph), S = sin(ph);
    p.x += uQ*A*D.x*Cc; p.z += uQ*A*D.y*Cc; p.y += A*S; n.x -= D.x*k*A*Cc; n.z -= D.y*k*A*Cc; n.y -= uQ*k*A*S; jac += uQ*k*A*S; }
  vH = p.y; p.y += modelMatrix[3].y; vW = p; vN = n; vJ = jac; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.0);
}`;
const OCEAN_FS = `
uniform vec3 uSun, uSunCol, uDeep, uShal, uFogCol; uniform float uAmp, uFogD, uT, uStorm, uRain, uNight, uDay; uniform vec4 uBoat; uniform vec4 uSch[8]; uniform float uCov, uFlash; uniform vec4 uBoat2;
uniform vec3 uLampP, uLampC, uLamp2P, uLamp2C; uniform samplerCube uEnv; uniform vec4 uSee; uniform sampler2D uWN; uniform vec4 uHA[24]; uniform vec4 uHB[24]; uniform vec4 uHC[24]; uniform int uHN; uniform float uCalm;
varying vec3 vW; varying vec3 vN; varying float vH; varying float vJ;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }
float hbf(float u){ float bow = max(0.0,(u-0.45)/0.55); return u<0.45 ? 0.82+0.18*sin(u/0.45*1.5707963) : sqrt(max(0.0,1.0-bow*bow)); }
void main(){
  // Tekne gövdesinin içine düşen su parçaları çizilmez: su tekneye girmez.
  for(int i=0;i<24;i++){ if(i>=uHN) break; vec4 A = uHA[i]; vec2 rel = vW.xz - A.xy; float s = sin(A.z), c = cos(A.z); float lz = rel.x*s + rel.y*c, lx = rel.x*c - rel.y*s; float u = lz/A.w + 0.5; if(u>0.004 && u<0.996){ float wf = 1.0; vec4 Hc = uHC[i]; if(Hc.y > 0.0){ float yr = vW.y - Hc.x - lx*Hc.w - lz*uHB[i].w; wf = pow(clamp((yr + Hc.y)/(Hc.y + Hc.z), 0.0, 1.0), 0.45); } float kk = uHB[i].y, hf = kk < 0.0 && u < 0.45 ? 0.94+0.06*sin(u/0.45*1.5707963) : hbf(u); if(abs(lx) < uHB[i].x*hf*abs(kk)*wf + (kk < 0.0 && u < 0.08 ? 0.06 : 0.0)) discard; } }
  vec3 v = normalize(cameraPosition - vW); float dist = length(cameraPosition - vW);
  vec3 n = normalize(vN);
  vec2 q = vW.xz*0.32 + vec2(uT*0.22, uT*0.15); float e = 0.07; float b0 = fbm(q), bx = fbm(q+vec2(e,0.0)), bz = fbm(q+vec2(0.0,e));
  vec2 q2 = vW.xz*1.7 - vec2(uT*0.5, uT*0.31); float c0 = vn(q2), cx = vn(q2+vec2(e,0.0)), cz = vn(q2+vec2(0.0,e));
  float det = exp(-dist/80.0)*(1.0-uCalm*0.85);
  vec3 w1 = texture2D(uWN, vW.xz*0.045 + vec2(uT*0.012, uT*0.007)).xyz*2.0-1.0, w2 = texture2D(uWN, vW.xz*0.13 - vec2(uT*0.021, -uT*0.015)).xyz*2.0-1.0, w3 = texture2D(uWN, vW.xz*0.41 + vec2(uT*0.04, uT*0.03)).xyz*2.0-1.0;
  vec2 rip = (w1.xy*0.9 + w2.xy*0.6 + w3.xy*0.35*exp(-dist/30.0));
  n = normalize(n + (vec3(rip.x, 0.0, rip.y)*0.55 + vec3(b0-bx, 0.0, b0-bz)*0.6)*det);
  float hN = clamp(vH/(uAmp*1.6+0.01)*0.5+0.5, 0.0, 1.0);
  vec3 base = mix(uDeep, uShal, pow(hN,1.7)*0.7);
  float sss = pow(max(dot(v, -uSun)*0.5+0.5,0.0),4.0) * hN * (0.4+0.6*uDay); base += uShal*sss*0.9;
  vec3 r = reflect(-v, n); r.y = abs(r.y);
  vec3 sky = textureLod(uEnv, r, 1.0 + uCalm*2.5).rgb;
  float fr = 0.02 + 0.98*pow(1.0-max(dot(n,v),0.0),5.0);
  vec3 col = mix(base, sky, clamp(fr,0.0,1.0)*0.92);
  float sp = max(dot(r,uSun),0.0);
  col += uSunCol * (pow(sp, 600.0)*14.0 + pow(sp, 60.0)*0.35) * (1.0-uStorm*0.8);
  // v1.11: güneş/ay yolu boyunca kıvılcımlar (dalga yüzlerinde çakıp sönen parıltılar)
  { float gl = step(0.93, vn(vW.xz*3.1 + vec2(uT*1.3, -uT*0.9))) * pow(sp, 90.0); col += uSunCol * gl * 9.0 * exp(-dist/220.0) * (1.0-uStorm*0.8); }
  // bulut gölgeleri denizde akar
  { float cs = smoothstep(0.58-uCov*0.35, 0.9-uCov*0.2, fbm(vW.xz*0.006 + vec2(uT*0.012, uT*0.005))); col *= 1.0 - 0.3*cs*uDay*(1.0-uStorm*0.5); }
  float fn = fbm(vW.xz*0.55 + uT*0.27);
  float foam = smoothstep(0.6-uStorm*0.3, 1.1, vJ + fn*0.55)*(1.0-uCalm);
  foam += smoothstep(0.8, 1.0, hN) * smoothstep(0.45,0.85,fn) * 0.55 * (1.0-uCalm);
  vec2 rel = vW.xz - uBoat.xy; float ch = cos(uBoat.z), shh = sin(uBoat.z); vec2 lc = vec2(rel.x*ch - rel.y*shh, rel.x*shh + rel.y*ch);
  float back = lc.y; float wake = 0.0; /* v1.11: kıç tarafı (önceden ters yöndeydi) */
  // v1.11: kıç izi — pervanenin arkasında çalkantılı beyaz şerit, iki yana açılan Kelvin kolları (≈19,5°), aradaki enine dalgacıklar; hızla büyür, uzaklaştıkça söner
  if(back > -1.5 && uBoat.w > 0.25){ float sp2 = min(1.0, uBoat.w/4.0), bw = uBoat2.x, bk = max(back, 0.0), fade = exp(-bk/(14.0 + uBoat.w*9.0));
    float trail = smoothstep(bw*0.6 + bk*0.07, 0.0, abs(lc.x)) * smoothstep(0.32, 0.62, vn(vec2(lc.x*2.2, bk*1.1 - uT*2.5))*0.6 + fn*0.45) * exp(-bk/(9.0 + uBoat.w*5.0));
    float arm = bw*0.45 + bk*0.354, armL = smoothstep(0.5 + bk*0.025, 0.0, abs(abs(lc.x) - arm)) * smoothstep(0.42, 0.72, vn(vec2(bk*1.6 - uT*1.2, lc.x*1.6))*0.65 + fn*0.45) * fade;
    float trans = (0.5 + 0.5*cos(bk*6.2831853/max(1.5, uBoat.w*uBoat.w*0.64))) * smoothstep(arm, arm*0.3, abs(lc.x)) * 0.25 * fade;
    wake = (trail*1.1 + armL*0.7 + trans*smoothstep(0.5,0.9,fn+0.3)) * sp2 * smoothstep(-1.5, 0.6, back);
    n = normalize(n + vec3(sin(bk*3.0 - uT*4.0)*0.12*trail, 0.0, cos(lc.x*4.0)*0.08*armL)); }
  for(int i=0;i<8;i++){ vec4 sc = uSch[i]; if(sc.w<=0.0) continue; float dd = length(vW.xz-sc.xy); float bb = smoothstep(sc.z, sc.z*0.15, dd)*sc.w; float bn = vn(vW.xz*2.4 + uT*vec2(1.7,-1.1)); foam += bb*smoothstep(0.5,0.85,bn)*(0.55+0.45*sin(uT*3.1+float(i)*2.0)); }
  for(int i=0;i<24;i++){ if(i>=uHN) break; vec4 A = uHA[i]; vec2 rl = vW.xz - A.xy; float s = sin(A.z), c = cos(A.z); float lz = rl.x*s + rl.y*c, lx = rl.x*c - rl.y*s; float u = lz/A.w + 0.5; float hw = uHB[i].x*hbf(clamp(u,0.0,1.0)); float dd = (u>0.0&&u<1.0) ? abs(lx)-hw : length(vec2(max(abs(lx)-hw,0.0), (u<0.0?-u:u-1.0)*A.w)); float bowK = 1.0 + 2.2*smoothstep(0.62, 1.02, u)*max(0.0, uHB[i].z - 0.3); foam += smoothstep(0.22 + 0.25*bowK*step(0.6,u), 0.0, dd)*smoothstep(0.45,0.85,fn+0.15)*0.32*uHB[i].z*bowK; }
  if(uRain>0.0){ vec2 pp = vW.xz*2.5; vec2 cc = floor(pp); float ph = fract(uT*1.6 + h2(cc)*7.0), tk = floor(uT*1.6 + h2(cc)*7.0); float on = step(0.55, h2(cc + tk*0.37)); vec2 ce = cc + 0.5 + (vec2(h2(cc+1.3), h2(cc+2.7))-0.5)*0.4; float dd = length(pp - ce); float ring = smoothstep(0.05, 0.0, abs(dd - ph*0.45))*(1.0-ph); foam += ring*on*uRain*0.9*exp(-dist/25.0); }
  foam = clamp(foam + wake, 0.0, 1.0);
  vec3 foamCol = vec3(0.9,0.94,0.96)*(0.15+0.85*uDay) + uSunCol*0.08;
  col = mix(col, foamCol, foam*0.85);
  vec3 l1 = uLampP - vW, l2 = uLamp2P - vW; col += uLampC*(pow(max(dot(r, normalize(l1)),0.0), 120.0)*0.9 + 0.05/(1.0+dot(l1,l1)*0.12)); col += uLamp2C*pow(max(dot(r, normalize(l2)),0.0), 90.0)*0.7;
  float f = 1.0-exp(-dist*uFogD*1.1); col = mix(col, uFogCol, clamp(f,0.0,1.0));
  float al = 1.0; if(uSee.w > 0.0){ float sd = length(vW.xz - uSee.xy); al = mix(1.0, uSee.w, smoothstep(uSee.z, uSee.z*0.25, sd)); }
  gl_FragColor = vec4(col, al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Gökyüzü katmanları: bulutlar, yıldızlar, ay (evreli), güneş halesi. sky: var olan Preetham Sky (yansıma küpüne girsin diye katman 1).
export function createSkyLayers(scene, renderer, sky) {
  const E = {};
  sky.layers.enable(1);
  const cloudMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.BackSide, uniforms: { uT: { value: 0 }, uSun: { value: new T.Vector3() }, uCov: { value: 0.3 }, uDay: { value: 1 }, uDusk: { value: 0 }, uFlash: { value: 0 }, uMoonL: { value: 0.5 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w*0.99999; }',
    fragmentShader: NOISE_GLSL + 'varying vec3 vD; uniform float uT,uCov,uDay,uDusk,uFlash,uMoonL; uniform vec3 uSun; float fb(vec2 p){ return g3n(vec3(p,0.0))*0.5+g3n(vec3(p*2.1,1.3))*0.26+g3n(vec3(p*4.3,2.7))*0.13+g3n(vec3(p*8.7,4.1))*0.07+g3n(vec3(p*17.3,6.2))*0.04; } void main(){ if(vD.y<0.0) discard; vec2 p = vD.xz/(vD.y+0.12)*1.5 + vec2(uT*0.006,uT*0.0025); float n = fb(p); float c = smoothstep(0.6-uCov*0.42, 0.93-uCov*0.22, n)*smoothstep(0.0,0.16,vD.y); vec2 sd = normalize(uSun.xz+vec2(1e-4))*0.08; float sh = clamp((n - fb(p+sd))*5.0 + 0.55, 0.12, 1.0); float sunA = max(dot(vD,uSun),0.0); vec3 lit = mix(vec3(0.55,0.6,0.68), vec3(1.0,0.99,0.96), sh); vec3 cc = mix(vec3(0.07,0.08,0.11) + vec3(0.1,0.12,0.16)*uMoonL*sh, lit, uDay); cc = mix(cc, vec3(1.0,0.6,0.4)*(0.45+0.55*sh), uDusk*0.65); cc = mix(cc, cc*0.5, uCov*0.65); cc += vec3(1.0,0.95,0.85)*pow(sunA,10.0)*(1.0-smoothstep(0.35,1.0,c))*1.4*max(uDay,uDusk); cc += vec3(0.75,0.8,1.0)*uFlash*(0.6+0.8*sh); gl_FragColor = vec4(cc*(0.03+uDay*1.4) + vec3(0.8,0.85,1.0)*uFlash*0.9, c*(0.3+0.6*max(max(uDay,uDusk),0.35*uMoonL)) + uFlash*c*0.3); }'
  });
  const clouds = new T.Mesh(new T.SphereGeometry(3500, 32, 16), cloudMat); clouds.layers.enable(1); clouds.renderOrder = -5; clouds.frustumCulled = false; scene.add(clouds);
  const sg = new T.BufferGeometry(), sp = []; let seed = 77; const r0 = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1600; i++) { const th = r0() * TAU, y = 0.05 + r0() * 0.95, rr = Math.sqrt(1 - y * y); sp.push(Math.cos(th) * rr * 3000, y * 3000, Math.sin(th) * rr * 3000); }
  sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
  { const c = []; for (let i = 0; i < 1600; i++) { const b = 0.25 + 0.75 * Math.pow(r0(), 2.2), w = r0(); c.push(b * (0.86 + 0.14 * w), b * 0.93, b * (1 - 0.14 * w)); } sg.setAttribute('color', new T.Float32BufferAttribute(c, 3)); }   // kimi parlak kimi sönük
  const starTx = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
  const stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, map: starTx, vertexColors: true, size: 3.4 * Math.min(2, renderer.getPixelRatio()) / 2 + 1, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false })); /* yansıma küpüne girmez: küpte her yıldız iri bir leke olup denizde beyaz dikdörtgenler yapıyordu */ stars.frustumCulled = false; scene.add(stars);
  const moonCv = document.createElement('canvas'); moonCv.width = moonCv.height = 128; const moonTx = new T.CanvasTexture(moonCv); moonTx.colorSpace = T.SRGBColorSpace;
  const moon = new T.Sprite(new T.SpriteMaterial({ map: moonTx, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false })); moon.scale.setScalar(140); scene.add(moon);
  const glowTx = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(0.08, 'rgba(255,240,210,0.9)'); gr.addColorStop(0.3, 'rgba(255,215,160,0.25)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const t2 = new T.CanvasTexture(c); t2.colorSpace = T.SRGBColorSpace; return t2; })();
  const sunGlow = new T.Sprite(new T.SpriteMaterial({ map: glowTx, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false, blending: T.AdditiveBlending })); sunGlow.scale.setScalar(900); scene.add(sunGlow);
  E.moonIllum = 0.5;
  E.setMoonPhase = function (ph) {
    ph = ((ph % 1) + 1) % 1; const x = moonCv.getContext('2d'), R0 = 50, k = Math.cos(ph * TAU); E.moonIllum = (1 - k) / 2;
    x.clearRect(0, 0, 128, 128); const hg = x.createRadialGradient(64, 64, R0 * 0.9, 64, 64, 64); hg.addColorStop(0, 'rgba(220,228,255,' + (0.25 * E.moonIllum) + ')'); hg.addColorStop(1, 'rgba(220,228,255,0)'); x.fillStyle = hg; x.fillRect(0, 0, 128, 128);
    x.save(); x.beginPath(); x.arc(64, 64, R0, 0, TAU); x.fillStyle = 'rgba(40,46,60,0.35)'; x.fill(); x.clip();
    x.fillStyle = '#F4F1E6'; x.beginPath(); const wax = ph < 0.5; x.arc(64, 64, R0, -Math.PI / 2, Math.PI / 2, !wax); x.ellipse(64, 64, Math.abs(k) * R0, R0, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === wax); x.fill();
    x.globalAlpha = 0.18; x.fillStyle = '#9A9A90'; [[52, 50, 9], [74, 70, 12], [60, 80, 6], [80, 46, 7]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }); x.restore(); moonTx.needsUpdate = true;
  };
  E.setMoonPhase((Date.now() / 864e5 - 10962.76) / 29.530588);
  // yansıma küpü: gökyüzü katmanlarından (katman 1)
  const cubeRT = new T.WebGLCubeRenderTarget(128, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  const cubeCam = new T.CubeCamera(1, 5000, cubeRT); cubeCam.layers.set(1); scene.add(cubeCam);
  E.cube = cubeRT.texture; E.dirty = true;
  // L: { sun (yön), day, dusk, night, storm }
  E.set = function (L) {
    cloudMat.uniforms.uSun.value.copy(L.sun); cloudMat.uniforms.uCov.value = clamp(0.25 + L.storm * 0.8, 0, 1); cloudMat.uniforms.uDay.value = L.day; cloudMat.uniforms.uDusk.value = L.dusk;
    stars.material.opacity = L.night * (1 - L.storm);
    const mv = new T.Vector3(-L.sun.x, Math.max(0.25, -L.sun.y), -L.sun.z * 0.6).normalize(); E.moonDir = mv; moon.material.opacity = L.night * Math.max(0, 1 - L.storm * 1.4); cloudMat.uniforms.uMoonL.value = L.night * E.moonIllum;
    E.L = L; E.dirty = true;
  };
  E.update = function (t, camPos) {
    cloudMat.uniforms.uT.value = t;
    for (const o of [sky, clouds, stars]) { o.position.x = camPos.x; o.position.z = camPos.z; }
    if (E.moonDir) moon.position.set(camPos.x + E.moonDir.x * 2800, E.moonDir.y * 2800, camPos.z + E.moonDir.z * 2800);
    if (E.L) { const Ls = E.L, sa = Ls.day * (1 - Ls.storm) * (Ls.sun.y > -0.02 ? 1 : 0); sunGlow.position.set(camPos.x + Ls.sun.x * 2900, Ls.sun.y * 2900, camPos.z + Ls.sun.z * 2900); sunGlow.material.opacity = Math.min(1, sa * 0.85 + Ls.dusk * 0.4) * (1 - Ls.storm); sunGlow.scale.setScalar(700 + Ls.dusk * 500); }
    if (E.dirty) { E.dirty = false; cubeCam.position.set(camPos.x, 2, camPos.z); cubeCam.update(renderer, scene); }
  };
  return E;
}

// Okyanus: Gerstner dalgaları, köpük, güneş/ay yolu, yağmur halkaları, gövde maskesi (su gemiye girmez), gövde çevresinde köpük
export function createOcean(scene, env, waterN, opts = {}) {
  const O = { waves: [], Q: 0.6, env };
  const NG = opts.grid || 140, SZ = opts.size || 800, pos = [], idx = [];
  const coord = i => { const t = i / NG * 2 - 1; return Math.sign(t) * Math.pow(Math.abs(t), 1.9) * SZ / 2; };
  for (let j = 0; j <= NG; j++) for (let i = 0; i <= NG; i++) pos.push(coord(i), 0, coord(j));
  for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { const a = j * (NG + 1) + i; idx.push(a, a + NG + 2, a + 1, a, a + NG + 1, a + NG + 2); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const U = {
    uT: { value: 0 }, uQ: { value: 0.6 }, uW: { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 0)) }, uOff: { value: new T.Vector2() },
    uSun: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Vector3(1, 1, 1) }, uDeep: { value: new T.Vector3() }, uShal: { value: new T.Vector3() }, uFogCol: { value: new T.Vector3() },
    uAmp: { value: 1 }, uFogD: { value: 0.0012 }, uStorm: { value: 0 }, uRain: { value: 0 }, uNight: { value: 0 }, uDay: { value: 1 }, uBoat: { value: new T.Vector4() }, uBoat2: { value: new T.Vector4(2, 0, 0, 0) }, uCov: { value: 0.3 }, uFlash: { value: 0 }, uSch: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, 0)) },
    uLampP: { value: new T.Vector3() }, uLampC: { value: new T.Vector3() }, uLamp2P: { value: new T.Vector3() }, uLamp2C: { value: new T.Vector3() },
    uEnv: { value: env.cube }, uHA: { value: Array.from({ length: 24 }, () => new T.Vector4(0, 0, 0, 0)) }, uHB: { value: Array.from({ length: 24 }, () => new T.Vector4(0, 0, 0, 0)) }, uHC: { value: Array.from({ length: 24 }, () => new T.Vector4(0, 0, 0, 0)) }, uHN: { value: 0 }, uCalm: { value: 0 }, uSee: { value: new T.Vector4(0, 0, 0, 0) }, uWN: { value: waterN }
  };
  const mat = new T.ShaderMaterial({ uniforms: U, vertexShader: OCEAN_VS, fragmentShader: OCEAN_FS });
  const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = -1; scene.add(mesh);
  // Ufka kadar kesintisiz deniz: aynı gölgelendiriciyle yakın ızgaranın dışında geniş bir halka (dalgalar uzakta söner, pus ufukta birleşir)
  if (opts.ring !== false) {
    const rg = new T.RingGeometry(SZ / 2 - 24, opts.ring || 4800, 160, 10); rg.rotateX(-Math.PI / 2);
    const ring = new T.Mesh(rg, mat); ring.frustumCulled = false; ring.renderOrder = -1; mesh.add(ring); O.ring = ring;
  }
  O.far = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.MeshBasicMaterial({ color: 0x0B3A52, fog: false })); O.far.rotation.x = -Math.PI / 2; O.far.renderOrder = -2; scene.add(O.far);
  O.mesh = mesh; O.U = U;
  O.setWaves = function (force, dir) {
    const A = 0.1 + force * 0.15; O.Q = clamp(0.35 + force * 0.06, 0.35, 0.85); U.uQ.value = O.Q;
    const base = [[34, 1, 0], [21, 0.62, 0.45], [13.5, 0.4, -0.5], [8.2, 0.22, 0.9], [5.6, 0.08, -1.1], [3.2, 0, 1.6]];
    O.waves = base.map(([L, a, da]) => { const ang = dir + da; return [Math.cos(ang), Math.sin(ang), A * a, L]; });
    O.waves.forEach((w, i) => U.uW.value[i].set(w[0], w[1], w[2], w[3]));
    U.uAmp.value = O.waves[0][2] + O.waves[1][2];
  };
  O.surf = function (x, z, t) {
    const Q = U.uQ.value, N = O.waves.length; let x0 = x, z0 = z;
    for (let it = 0; it < 4; it++) { let dx = 0, dz = 0; for (let i = 0; i < N; i++) { const w = O.waves[i]; if (w[2] <= 0) continue; const k = TAU / w[3], ph = k * (w[0] * x0 + w[1] * z0) - Math.sqrt(9.8 * k) * t + i * 1.7, c = Math.cos(ph); dx += Q * w[2] * w[0] * c; dz += Q * w[2] * w[1] * c; } x0 = x - dx; z0 = z - dz; }
    let y = 0; for (let i = 0; i < N; i++) { const w = O.waves[i]; if (w[2] <= 0) continue; const k = TAU / w[3], ph = k * (w[0] * x0 + w[1] * z0) - Math.sqrt(9.8 * k) * t + i * 1.7; y += w[2] * Math.sin(ph); }
    return y;
  };
  O.setHulls = function (boats) { const n = Math.min(24, boats.length); U.uHN.value = n; for (let i = 0; i < n; i++) { const b = boats[i]; U.uHA.value[i].set(b.x, b.z, b.head, b.L); U.uHB.value[i].set(b.beam / 2, b.k || 0.985, b.foam == null ? 1 : b.foam, b.pitch || 0); U.uHC.value[i].set(b.y || 0, b.draft || 0, b.free || 0, b.roll || 0); } };
  // L: ışık durumu, fog: { color (T.Color), density }
  O.update = function (t, camPos, L, fog, rain) {
    U.uT.value = t; const cell = 2; U.uOff.value.set(Math.round(camPos.x / cell) * cell, Math.round(camPos.z / cell) * cell);
    U.uSun.value.copy(L.night > 0.6 ? new T.Vector3(-L.sun.x, Math.max(0.25, -L.sun.y), -L.sun.z * 0.6).normalize() : L.sun);
    const sc = L.night > 0.6 ? 0.12 + 0.4 * (env.moonIllum != null ? env.moonIllum : 0.5) : (0.4 + 2.4 * L.day) * (1 - L.storm * 0.7); U.uCov.value = clamp(0.25 + L.storm * 0.8, 0, 1);
    U.uSunCol.value.set(1 * sc, (0.95 - L.dusk * 0.35) * sc, (0.88 - L.dusk * 0.5) * sc);
    const deep = new T.Color('#05324A').lerp(new T.Color('#021019'), L.night).lerp(new T.Color('#1E2E35'), L.storm * 0.5);
    const shal = new T.Color('#1A8C9A').lerp(new T.Color('#06222B'), L.night).lerp(new T.Color('#3C5A60'), L.storm * 0.5);
    U.uDeep.value.set(deep.r, deep.g, deep.b); U.uShal.value.set(shal.r, shal.g, shal.b);
    U.uStorm.value = L.storm; U.uNight.value = L.night; U.uDay.value = L.day; U.uRain.value = rain ? 1 : 0;
    U.uFogCol.value.set(fog.color.r, fog.color.g, fog.color.b); U.uFogD.value = fog.density;
    O.far.material.color.copy(deep).lerp(shal, 0.25).lerp(fog.color, 0.5);
    O.far.position.set(camPos.x, -1.2, camPos.z); O.far.material.color.copy(fog.color);
  };
  return O;
}
