// Catch & Capital'daki MakeHuman karakterlerinden (CC0) ve Mixamo'dan pişirilmiş hareketlerden
// bu oyunun ihtiyacı olanları ayrı dosyalara çıkarır. Kullanım: node tools/extract_crew.mjs <catch-and-capital klasörü>
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const src = process.argv[2];
if (!src) { console.error('catch-and-capital klasörünü verin'); process.exit(1); }
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(src, 'src/data/charsmh.js'), 'utf8'), ctx);
vm.runInNewContext(fs.readFileSync(path.join(src, 'src/data/anims.js'), 'utf8'), ctx);
// Ham gövdeler geçici klasöre çıkar; tools/crew/build.py bunları portrelere benzetip www/models/crew içine koyar
const BODIES = ['m3_casual', 'm4_casual'];
const raw = '/tmp/ch/all', out = 'www/models/crew'; fs.mkdirSync(raw, { recursive: true });
for (const id of BODIES) fs.writeFileSync(path.join(raw, `${id}.glb`), Buffer.from(ctx.window.CC_MH[id], 'base64'));
console.log('sonra: python3 tools/crew/build.py /tmp/ch/all && cp /tmp/ch/out/*.glb www/models/crew/');
const CLIPS = ['stand', 'stand2', 'walk', 'talk', 'wave', 'haul', 'netcheck', 'fishidle', 'point', 'smoke', 'lookout', 'happy', 'lie', 'sit2', 'tea'];
const A = ctx.window.CC_ANIM, anim = { bones: A.bones, clips: {} };
for (const k of CLIPS) if (A.clips[k]) anim.clips[k] = A.clips[k];
fs.writeFileSync(path.join(out, 'anims.json'), JSON.stringify(anim));
console.log('anims', Object.keys(anim.clips).join(','), (fs.statSync(path.join(out, 'anims.json')).size / 1024).toFixed(0) + ' KB');
