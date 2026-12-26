// Metin gözcüsü: motoru yüzlerce kez oynatır; ekrana gelen her kartın söylediğini o anki oyun durumuyla karşılaştırır
// (saat, hava, deniz, jeneratör, mevsim, stok, gemide olmayan kişi, kedi). Kullanım: node tools/gozcu/metin.mjs [oyun]
import * as E from '../../www/js/engine.js';
import { CARDS, CARD_BY_ID } from '../../www/js/cards.js';
import { NIGHT, nightOf } from '../../www/js/nights.js';
import { JOBS, JOB_IDS } from '../../www/js/jobs.js';
const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const inR = (c, a, b) => a <= b ? c >= a && c <= b : c >= a || c <= b;
const NAMES = { riza: /Rıza/, hamdi: /Hamdi/, yasar: /Yaşar/, levan: /Levan/, deniz: /\bDeniz\b(?! suyu)/, nehir: /Nehir/, tarik: /Tarık/ };
const found = new Map(), add = (id, m) => { const k = id + ' | ' + m; found.set(k, (found.get(k) || 0) + 1); };
// yazım: iki dilde de sayı/saat/ad aynı mı
for (const c of CARDS) {
  const tr = c.text.tr, en = c.text.en, num = t => (t.match(/\d+/g) || []).map(Number).sort((a, b) => a - b).join();
  if (num(tr) !== num(en) && num(tr) && num(en)) add(c.id, `sayılar iki dilde farklı: ${num(tr)} / ${num(en)}`);
  for (const [id, re] of Object.entries(NAMES)) if (re.test(tr) !== re.test(en) && !/deniz/.test(id)) add(c.id, `${id}: ad yalnız bir dilde`);
  if (/\bRiza\b|\bYasar\b/.test(tr + en)) add(c.id, 'ad yanlış yazılmış');
  if (c.night && !NIGHT[c.id]) add(c.id, 'gece kartının saati yok');
}
for (const id of Object.keys(NIGHT)) if (!CARD_BY_ID[id]) add(id, 'saat tablosunda var, kart yok');
function check(s, c, clock) {
  const t = c.text.tr, wx = s.weather, day = s.day, N = c.night ? nightOf(c.id, s.pair) : null;
  const time = t.match(/[Ss]aat (\d\d)[.:](\d\d)/); if (time && +time[1] * 60 + +time[2] !== clock) add(c.id, `kart ${time[0]}, oyun ${hm(clock)}`);
  if (/[Gg]ece yarısı/.test(t) && !inR(clock, 23 * 60, 100)) add(c.id, `"gece yarısı", oyun ${hm(clock)}`);
  if (c.night && !inR(clock, 21 * 60, 5 * 60)) add(c.id, `gece kartı, oyun ${hm(clock)}`);
  if (!c.night && /[Öö]ğleden sonra/.test(t) && clock < 720) add(c.id, `"öğleden sonra", oyun ${hm(clock)}`);
  if (!c.night && /[Kk]ahvaltıda/.test(t) && clock > 600) add(c.id, `"kahvaltıda", oyun ${hm(clock)}`);
  if (!c.night && /[Aa]kşam (yemeğinde|salonda)|akşam bir/.test(t) && !/[Dd]ün akşam/.test(t) && clock < 1080) add(c.id, `"akşam", oyun ${hm(clock)}`);
  if (!c.night && /[Ss]aat (on|dokuz|sekiz|bir|iki|üç)(d|t)/.test(t)) add(c.id, 'yazıyla saat');
  if (/[Yy]ağmur başladı|[Yy]ağmur köprü|[Yy]ağmur duşu|sağanak/.test(t) && wx !== 'rain') add(c.id, `yağmur anlatıyor, hava ${wx}`);
  if (/yıldızlar çok|[Aa]y ışığı|[Gg]ökyüzü açık/.test(t) && wx !== 'clear') add(c.id, `açık gökyüzü anlatıyor, hava ${wx}`);
  if (/ayna gibi|süt liman/.test(t) && s.sea !== 'calm') add(c.id, `durgun deniz anlatıyor, deniz ${s.sea}`);
  if (c.night && /fırtınası|dalgalar güverteye/.test(t) && s.sea !== 'storm') add(c.id, `fırtına anlatıyor, deniz ${s.sea}`);
  if (/çok sıcak|güneş çarp/.test(t) && (wx === 'rain' || day > 80)) add(c.id, `sıcak anlatıyor, hava ${wx} gün ${day}`);
  if (/kar yağmış|buz gibi|eksi derece|don yaptı/.test(t) && day < 70) add(c.id, `kış anlatıyor, gün ${day}`);
  if (/[Jj]eneratör kapalı|Karanlıktayız|Karanlıkta Deniz/.test(t) && s.gen === 'on' ) add(c.id, 'jeneratör kapalı diyor, açık');
  if (/[Jj]eneratörden tıkırtı|[Jj]eneratörü gece kapat|müzik çalıyor/.test(t) && !c.night && s.gen === 'off' && !/saatliğine/.test(t)) add(c.id, 'jeneratör çalışıyor diyor, kapalı');
  if (/[Tt]atlı su azalıyor/.test(t) && s.res.w > 55) add(c.id, 'su azalıyor diyor, depo yarıdan dolu');
  if (/son çay paket/.test(t) && s.pantry.tea > 1.2) add(c.id, 'son çay diyor, dolapta bol çay var');
  if (/\bKedi (gece|yine)/.test(t) && !s.flags?.cat && !JSON.stringify(s.flags || {}).includes('cat')) add(c.id, 'kediden söz ediyor, kedi yok');
  for (const [id, re] of Object.entries(NAMES)) if (re.test(t) && !s.crew[id].onboard) add(c.id, `${id} gemide değil ama kartta`);
  if (N) for (const id of N.cast) if (id !== c.speaker && !NAMES[id].test(t) && N.cast.length < 5 && c.id !== 'n_bottle' && !['n_feud', 'n_faction', 'n_lights'].includes(c.id)) add(c.id, `sahnede ${id} var, kartta yok`);
}
const G = Number(process.argv[2] || 400); let shown = 0; const seen = new Set();
for (let g = 0; g < G; g++) {
  let now = 1.7e12; const s = E.newGame({ captain: 'Test', gender: 'm', ship: 'x', lang: 'tr', seed: g * 37 + 1, now }); let k = 0;
  const show = c => { shown++; seen.add(c.id); check(s, c, s.clock); };
  while (s.phase !== 'end' && k++ < 6000) {
    if (s.phase === 'day') {
      if (s.events.length) { const c = CARD_BY_ID[s.events[0]]; show(c); E.resolveEvent(s, c.id, Math.random() < 0.7 ? 'left' : 'right', now); continue; }
      for (const id of JOB_IDS) if (E.jobState(s, id) === 'ready') E.startJob(s, id, now);
      if (E.canAdvance(s)) { E.passTime(s, E.PASS[Math.floor(Math.random() * 3)]); now += 15e5; E.tick(s, now); continue; }
      now += 6e5; E.tick(s, now); if (E.endBlock(s) === 'crew') for (const w of E.idleCrew(s)) s.jobsToday.push(Object.keys(JOBS).find(j => JOBS[j].who === w)); E.endDay(s);
      if (s.res.f < 30) E.applyFx(s, { f: 40, w: 40, u: 20 });      // uzun yaşasın ki bütün kartlar görülsün
      for (const id of E.onboard(s)) s.crew[id].trust = Math.max(25, s.crew[id].trust), s.crew[id].health = Math.max(50, s.crew[id].health);
    } else if (s.phase === 'evening') E.evening(s, 'equal');
    else if (s.phase === 'night') { if (s.nightCard) { show(CARD_BY_ID[s.nightCard]); E.chooseNight(s, Math.random() < 0.5 ? 'left' : 'right'); } else { now += 6e5; E.tick(s, now); E.sleep(s); } }
    else break;
  }
}
console.log(`${G} oyun, ${shown} kart gösterimi, ${seen.size}/${CARDS.length} farklı kart görüldü`);
for (const [k, n] of [...found].sort()) console.log('BULGU', k, `(${n})`);
if (!found.size) console.log('Bulgu yok'); process.exitCode = found.size ? 1 : 0;
