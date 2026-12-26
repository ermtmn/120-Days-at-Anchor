// Hayatta kalma senaryoları: kumanya gerçekten azalıyor mu, sofrayla bağlantılı mı, yemek biterse ne olur,
// yalnız balık + yağmur + su yapıcıyla yaşanır mı?
// Kartlardan ve görev ödüllerinden gelen yiyecek/su/yakıt yok sayılır (yalnız gemideki kaynaklar).
// Kullanım: node tools/survive.mjs
import * as E from '../www/js/engine.js';
import { JOBS, JOB_IDS } from '../www/js/jobs.js';

const freeze = s => ({ pantry: { ...s.pantry }, f: s.res.f, w: s.res.w, u: s.res.u });
const restore = (s, k) => { s.pantry = k.pantry; s.res.f = k.f; s.res.w = k.w; s.res.u = k.u; };

function run(name, { fish = true, rain = true, maker = true, gen = 'smart', ration = 'equal', seed = 7 }) {
  let now = 1_700_000_000_000;
  const s = E.newGame({ captain: 'Test', gender: 'm', ship: 'X', lang: 'tr', seed, now });
  const allow = id => (id === 'fish' || id === 'net') ? fish : id === 'rain' ? rain : id === 'water' ? maker : id === 'gen' ? (gen === 'smart' ? s.res.u > 20 : gen === 'on') : true;
  const out = { name, foodZero: null, waterZero: null, minF: 100, minW: 100, trace: [] };
  let guard = 0;
  while (s.phase !== 'end' && guard++ < 6000) {
    if (s.phase === 'day') {
      if (s.events.length) { const k = freeze(s); E.resolveEvent(s, s.events[0], 'left', now); restore(s, k); continue; }
      for (const id of JOB_IDS) if (E.jobState(s, id) === 'ready' && allow(id)) E.startJob(s, id, now);
      if (E.canAdvance(s)) { E.passTime(s, E.PASS[Math.floor(Math.random() * 3)]); now += 25 * 60e3; E.tick(s, now); continue; }
      now += 10 * 60e3; E.tick(s, now);
      if (E.endBlock(s) === 'crew') for (const w of E.idleCrew(s)) s.jobsToday.push(Object.keys(JOBS).find(j => JOBS[j].who === w));
      E.endDay(s);
    } else if (s.phase === 'evening') {
      E.evening(s, ration === 'auto' ? (E.foodDays(s) < 4 ? 'half' : 'equal') : ration);
      if (out.foodZero == null && s.res.f <= 0) out.foodZero = s.day;
      if (out.waterZero == null && s.res.w <= 0) out.waterZero = s.day;
      out.minF = Math.min(out.minF, s.res.f); out.minW = Math.min(out.minW, s.res.w);
      if (s.day % 10 === 0 || s.day === 1) out.trace.push(`${String(s.day).padStart(3)}. gün  yiyecek %${s.res.f.toFixed(0).padStart(3)} (${E.foodDays(s).toFixed(1)} gün)  su %${s.res.w.toFixed(0).padStart(3)}  yakıt %${s.res.u.toFixed(0).padStart(3)}  pirinç ${s.pantry.rice.toFixed(1)}kg balık ${s.pantry.fish.toFixed(1)}kg  sağlık ort ${(E.onboard(s).reduce((a, id) => a + s.crew[id].health, 0) / Math.max(1, E.onboard(s).length)).toFixed(0)}`);
    } else if (s.phase === 'night') { if (s.nightCard) { const k = freeze(s); E.chooseNight(s, 'left'); restore(s, k); } now += 30 * 60e3; E.tick(s, now); E.sleep(s); }
  }
  out.end = s.ending ? `${s.ending.kind} (${s.ending.day}. gün)` : '—';
  return out;
}
// Sofra bağlantısı: tek bir akşamda kiler ne kadar azalıyor?
{
  const s = E.newGame({ captain: 'T', gender: 'm', ship: 'X', lang: 'tr', seed: 3, now: 1 });
  s.phase = 'evening'; const k0 = JSON.parse(JSON.stringify(s.pantry)), f0 = s.res.f;
  E.evening(s, 'equal');
  console.log(`Sofra testi (eşit pay, ${E.onboard(s).length + 1} kişi): yiyecek %${f0.toFixed(1)} → %${s.res.f.toFixed(1)}`);
  console.log('  azalan kalemler: ' + Object.keys(k0).filter(id => s.pantry[id] < k0[id] - 1e-6).map(id => `${id} ${k0[id].toFixed(2)}→${s.pantry[id].toFixed(2)}`).join(', '));
}
const SC = [
  ['Yalnız gemideki kaynaklar (balık + yağmur + su yapıcı, jeneratör akıllı)', {}],
  ['Balık tutmadan', { fish: false }],
  ['Balık + yağmur, su yapıcı yok', { maker: false }],
  ['Balık + su yapıcı, jeneratör hep kapalı', { gen: 'off' }],
  ['Yarım pay sürekli', { ration: 'half' }]
];
// birden çok tohumla ortalama (hava rastgele)
{
  const days = []; for (let seed = 1; seed <= 40; seed++) { const r = run('x', { maker: false, seed }); days.push(+r.end.match(/\((\d+)/)[1]); }
  days.sort((a, b) => a - b); console.log(`\nSu yapıcısız (40 tohum): ortalama ${(days.reduce((a, b) => a + b, 0) / days.length).toFixed(1)} gün, medyan ${days[20]}, en az ${days[0]}, en çok ${days[39]}`);
}
for (const [name, o] of SC) {
  const r = run(name, o);
  console.log(`\n== ${name}\n  son: ${r.end} · yiyecek bitti: ${r.foodZero ?? 'hiç'} · su bitti: ${r.waterZero ?? 'hiç'} · en düşük yiyecek %${r.minF.toFixed(0)} su %${r.minW.toFixed(0)}`);
  for (const l of r.trace) console.log('  ' + l);
}
