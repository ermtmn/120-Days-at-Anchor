// Yumuşak gölge ve ortam kapanması (AO), telefona uygun: her oda (ve güverte) için yukarıdan bir kez "yükseklik haritası"
// çizilir; gölgelendirici çevredeki yüksek eşyaları bu haritadan okuyup altlarını ve diplerini karartır.
// Köşeler (duvar–tavan–zemin) odanın kutusundan hesaplanır. Tavan lambaları yakınını daha çok aydınlatır.
import * as THREE from 'three';

export const mkShadeU = () => ({ uHM: { value: null }, uHB: { value: new THREE.Vector4(0, 0, 1, 1) }, uHY: { value: new THREE.Vector2(0, 1) }, uHK: { value: 0 }, uHInv: { value: new THREE.Matrix4() },
  uBoxA: { value: new THREE.Vector3(-1e3, -1e3, -1e3) }, uBoxB: { value: new THREE.Vector3(1e3, 1e3, 1e3) }, uCorn: { value: 0 },
  uLP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uLC: { value: new THREE.Color(0, 0, 0) } });

export const SHADE_PARS = `
uniform sampler2D uHM; uniform vec4 uHB; uniform vec2 uHY; uniform float uHK, uCorn; uniform mat4 uHInv; uniform vec3 uBoxA, uBoxB, uLC; uniform vec4 uLP[4];
varying vec3 vSW;
float hTap(vec2 p, float y, float r) { vec2 u = (p - uHB.xy) / uHB.zw; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return 0.0;
  float g = texture2D(uHM, u).r * uHY.y + uHY.x - y; return smoothstep(0.015, 0.05 + r * 0.9, g) * (1.0 - 0.55 * smoothstep(0.5, 2.2, g)); }
float shadeK(vec3 wn, out float corner) {
  vec3 q = (uHInv * vec4(vSW, 1.0)).xyz, n = normalize(mat3(uHInv) * wn);
  float fl = max(n.y, 0.0); vec2 c = q.xz + n.xz * 0.13; float s = 0.0, sc = mix(0.55, 1.0, fl);
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 1.0472;
  for (int i = 0; i < 6; i++) { float t = a + float(i) * 1.0472; vec2 d = vec2(cos(t), sin(t)); s += hTap(c + d * 0.07 * sc, q.y, 0.07) + hTap(c + d.yx * 0.2 * sc, q.y, 0.2); }
  vec3 dA = q - uBoxA, dB = uBoxB - q, w = 1.0 - abs(n);
  vec3 e = (1.0 - smoothstep(vec3(0.0), vec3(0.42), min(dA, dB))) * w; corner = 1.0 - uCorn * (1.0 - (1.0 - e.x * 0.42) * (1.0 - e.y * 0.34) * (1.0 - e.z * 0.42));
  return min(0.82, s / 12.0 * uHK * (0.35 + 0.65 * fl));
}
vec3 lampL(vec3 wn) { float L = 0.0; for (int i = 0; i < 4; i++) { vec3 d = uLP[i].xyz - vSW; float r2 = dot(d, d); L += uLP[i].w * (0.25 + 0.75 * max(dot(wn, d) * inversesqrt(r2), 0.0)) / (0.55 + r2); } return uLC * min(L, 1.7); }`;

const hMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uInv: { value: new THREE.Matrix4() }, uY: { value: new THREE.Vector2(0, 1) } },
  vertexShader: 'uniform mat4 uInv; varying float vY; void main(){ vec4 p = uInv * modelMatrix * vec4(position, 1.0); vY = p.y; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec2 uY; varying float vY; void main(){ gl_FragColor = vec4((vY - uY.x) / uY.y, 0.0, 0.0, 1.0); }' });

/** root'un yerel uzayında [x0,z0,x1,z1] alanının y0..y1 arasını yukarıdan çizer; yükseklik (0..1) dokusu döndürür. */
export function heightMap(renderer, root, [x0, z0, x1, z1], y0, y1, size, hide = []) {
  const w = x1 - x0, d = z1 - z0, W = w > d ? size : Math.round(size * w / d), H = w > d ? Math.round(size * d / w) : size;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  root.updateMatrixWorld(true);
  // yukarıdan aşağı bakan dik kamera: ekranın sağı +x, yukarısı -z
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 0, y1 - y0 + 0.2);
  cam.matrixAutoUpdate = false; cam.matrix.makeRotationX(-Math.PI / 2).setPosition((x0 + x1) / 2, y1, (z0 + z1) / 2).premultiply(root.matrixWorld); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldAutoUpdate = false; cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  hMat.uniforms.uInv.value.copy(root.matrixWorld).invert(); hMat.uniforms.uY.value.set(y0, y1 - y0);
  // yalnız dolu, durağan parçalar: saydam, levha gibi ince lekeler ve kişiler girmez
  const off = []; root.traverse(o => { if ((o.isMesh && (o.isSkinnedMesh || Array.isArray(o.material) || (o.material.transparent && !o.userData.mat0) || o.material.isShaderMaterial)) || o.isLine || o.isPoints || o.isSprite || hide.includes(o)) if (o.visible) { off.push(o); o.visible = false; } });
  const sc = root.isScene ? root : new THREE.Scene(), par = root.parent, bg = sc.background, ov = sc.overrideMaterial, env = sc.environment;
  const cc = new THREE.Color(); renderer.getClearColor(cc); const ca = renderer.getClearAlpha(), tm = renderer.toneMapping;
  const list = root.isScene ? null : root;
  if (list) { sc.matrixWorldAutoUpdate = false; sc.children.push(list); }      // ebeveynini değiştirmeden geçici sahnede çiz
  sc.background = null; sc.overrideMaterial = hMat; renderer.setClearColor(0x000000, 1); renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(null);
  sc.background = bg; sc.overrideMaterial = ov; sc.environment = env; renderer.setClearColor(cc, ca); renderer.toneMapping = tm; for (const o of off) o.visible = true;
  if (list) sc.children.length = 0; void par;
  // doku ekseni: u = x yönü, v yukarı = -z  →  gölgelendirici için kutu: z ters çevrilir
  return { tex: rt.texture, rt, box: new THREE.Vector4(x0, z1, w, -d), y: new THREE.Vector2(y0, y1 - y0) };
}
