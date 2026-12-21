// Catch & Capital'daki döşenebilir PBR dokulardan (Poly Haven CC0 ve kendi üretimi) gerekenleri çıkarır.
// Kullanım: node tools/extract_tex.mjs <catch-and-capital klasörü>
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const src = process.argv[2]; const ctx = { window: { REIS: {} } };
vm.runInNewContext(fs.readFileSync(path.join(src, 'src/tex/textures.js'), 'utf8'), ctx);
const T = ctx.window.REIS.TEX;
const NEED = ['metal', 'paint', 'corr', 'shutter', 'concrete', 'lambri', 'sole', 'ash', 'wood', 'deck', 'rope', 'plaster', 'cloth'];
let n = 0;
for (const base of NEED) for (const s of ['c', 'n', 'r']) {
  const k = `${base}_${s}`; if (!T[k]) continue;
  const m = /^data:image\/(\w+);base64,(.*)$/.exec(T[k]); if (!m) continue;
  fs.writeFileSync(path.join('www/tex', `${k}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`), Buffer.from(m[2], 'base64')); n++;
}
const w = /^data:image\/(\w+);base64,(.*)$/.exec(T.water_n); fs.writeFileSync('www/tex/water_n.' + (w[1] === 'jpeg' ? 'jpg' : w[1]), Buffer.from(w[2], 'base64'));
console.log(n + 1, 'doku');
