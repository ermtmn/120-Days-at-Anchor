// Motoru binlerce kez oynatır; sonların dağılımını ve hataları gösterir.
// İki oyuncu tipi: "rastgele" (kararlar yazı-tura, ama işleri başlatır ve ödülleri alır)
// ve "iyi" (kaynak ve güven dengesine bakarak seçer, konuşur, eşit pay dağıtır).
// Kullanım: node tools/simulate.mjs [oyun sayısı]
import * as E from '../www/js/engine.js';
import { CARDS, CARD_BY_ID } from '../www/js/cards.js';
import { JOBS, JOB_IDS } from '../www/js/jobs.js';

for (const c of CARDS) {
  for (const side of ['left', 'right']) {
    const fx = c[side].fx;
    if (fx.chain && !CARD_BY_ID[fx.chain.id]) throw new Error(`${c.id}: zincir kartı yok -> ${fx.chain.id}`);
    if (fx.job && !JOBS[fx.job]) throw new Error(`${c.id}: iş yok -> ${fx.job}`);
    for (const l of ['tr', 'en']) if (!c[side].label[l]) throw new Error(`${c.id}.${side}: ${l} etiketi eksik`);
  }
  for (const l of ['tr', 'en']) if (!c.text[l]) throw new Error(`${c.id}: ${l} metni eksik`);
}
for (let w = 1; w <= 28; w++) if (!CARDS.some(c => c.week === w)) throw new Error(`hafta ${w} kartı yok`);

// Firestore kuralları oyunla aynı sınırları kullanmalı; yoksa biten oyunun istatistiği sessizce reddedilir
const rules = (await import('node:fs')).readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
for (const [k, v] of [['day', E.FULL_DAYS], ['crew', E.CREW.length]]) { const m = rules.match(new RegExp(`\\.${k} <= (\\d+)`)); if (+m?.[1] !== v) throw new Error(`firestore.rules ${k} sınırı ${m?.[1]}, oyunda ${v}`); }

const N = Number(process.argv[2] || 2000);
const clone = o => JSON.parse(JSON.stringify(o));
// "İyi" oyuncunun değerlendirmesi: kararı kopya üzerinde dener, kaynak + güven + moral toplamına bakar
function score(s) {
  const ids = E.onboard(s);
  const crew = ids.reduce((a, id) => a + s.crew[id].trust * 1.2 + s.crew[id].morale + s.crew[id].health * 0.8, 0);
  const res = Math.min(s.res.f, 60) * 3 + Math.min(s.res.w, 60) * 3 + Math.min(s.res.u, 50) * 1.5 + s.res.h * 1.5;
  return crew + res + ids.length * 60 - (s.pendingEnd ? 5000 : 0);
}
function best(s, apply) {
  const a = clone(s), b = clone(s); apply(a, 'left'); apply(b, 'right');
  return score(a) >= score(b) ? 'left' : 'right';
}
function play(seed, good) {
  let now = 1_700_000_000_000;
  const s = E.newGame({ captain: 'Test', gender: 'm', ship: 'Lodos', lang: 'tr', seed, now });
  const coin = () => (Math.random() < 0.5 ? 'left' : 'right');
  let guard = 0;
  while (s.phase !== 'end' && guard++ < 5000) {
    if (s.phase === 'day') {
      if (s.events.length) {
        const id = s.events[0];
        E.resolveEvent(s, id, good ? best(s, (x, side) => E.resolveEvent(x, id, side, now)) : coin(), now); continue;
      }
      // Herkese iş: hazır olan her işi başlat (iyi oyuncu yakıt azsa jeneratörü açmaz)
      for (const id of JOB_IDS) if (E.jobState(s, id) === 'ready' && (!good || id !== 'gen' || s.res.u > 15)) E.startJob(s, id, now);
      if (good && s.clock === E.DAY_START) {
        for (const l of ['engine', 'bridge', 'mess']) E.visit(s, l);
        const order = E.onboard(s).sort((a, b) => s.crew[a].trust + s.crew[a].morale - s.crew[b].trust - s.crew[b].morale);
        for (const id of order.slice(0, 3)) E.talk(s, id, s.crew[id].trust >= 40 ? 'family' : 'ask');
      }
      if (E.canAdvance(s)) { E.passTime(s, good ? E.PASS.slice().sort((a, b) => E.passCount(s, a) - E.passCount(s, b))[0] : E.PASS[Math.floor(Math.random() * 3)]); now += 25 * 60 * 1000; E.tick(s, now); continue; }
      now += 10 * 60 * 1000; E.tick(s, now);
      for (const q of [...s.quests.daily, ...s.quests.weekly]) E.claimQuest(s, q.id); for (const d of E.GIFT_DAYS) E.claimGift(s, d);
      if (E.endBlock(s) === 'crew') { const idle = E.idleCrew(s); let started = false; for (const id of JOB_IDS) if (E.jobState(s, id) === 'ready') { E.startJob(s, id, now); started = true; } if (!started) for (const w of idle) s.jobsToday.push(Object.keys(JOBS).find(j => JOBS[j].who === w)); }
      if (process.env.TRACE && good && seed === 1 && s.day % 6 === 0 && s.phase === 'day' && E.canEndDay(s)) console.log(s.day, 'f', s.res.f.toFixed(0), 'w', s.res.w.toFixed(0), 'u', s.res.u.toFixed(0), 'h', s.res.h.toFixed(0), E.onboard(s).map(id => id[0] + ':' + s.crew[id].health.toFixed(0) + '/' + s.crew[id].morale.toFixed(0) + '/' + s.crew[id].trust.toFixed(0)).join(' '));
      E.endDay(s);
    } else if (s.phase === 'evening') {
      const mode = good ? (E.foodDays(s) < 4 ? 'half' : 'equal') : ['equal', 'half', 'workers'][Math.floor(Math.random() * 3)];
      E.evening(s, mode);
      for (const q of [...s.quests.daily, ...s.quests.weekly]) E.claimQuest(s, q.id); for (const d of E.GIFT_DAYS) E.claimGift(s, d);
    } else if (s.phase === 'night') { if (s.nightCard) E.chooseNight(s, good ? best(s, (x, side) => E.chooseNight(x, side)) : coin()); now += 30 * 60 * 1000; E.tick(s, now); E.sleep(s); }
  }
  if (s.phase !== 'end') throw new Error('Oyun bitmedi, döngü hatası');
  if (process.env.WHY && good && s.ending.kind === 'evacuation') console.log('EVAC', seed, s.ending.day, 'f', s.res.f.toFixed(0), 'w', s.res.w.toFixed(0), 'u', s.res.u.toFixed(0), E.onboard(s).map(id => id + ':' + s.crew[id].health.toFixed(0)).join(' '), 'flags', Object.keys(s.flags).join(','));
  return s;
}
for (const [name, good] of [['rastgele', false], ['iyi', true]]) {
  const endings = {}, days = [], acc = { feud: 0, fac: 0, mem: 0 };
  const n = good ? Math.max(50, Math.floor(N / 10)) : N;
  for (let i = 0; i < n; i++) {
    const s = play(i + 1, good);
    endings[s.ending.kind] = (endings[s.ending.kind] || 0) + 1;
    days.push(s.ending.day);
    acc.feud += s.used.filter(x => x === 'n_feud').length; acc.fac += s.used.filter(x => x === 'n_faction').length;
    acc.mem += Object.values(s.mem).reduce((a, l) => a + l.length, 0);
  }
  days.sort((a, b) => a - b);
  console.log(`\n[${name}] oyun: ${n}, kart: ${CARDS.length}`);
  for (const [k, v] of Object.entries(endings).sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(12)} %${(100 * v / n).toFixed(1)}`);
  console.log(`  gün: ortalama ${(days.reduce((a, b) => a + b, 0) / n).toFixed(1)}, medyan ${days[Math.floor(n / 2)]}, %10: ${days[Math.floor(n * 0.1)]}, %90: ${days[Math.floor(n * 0.9)]}`);
  console.log(`  oyun başına kavga ${(acc.feud / n).toFixed(1)}, hizip uyarısı ${(acc.fac / n).toFixed(1)}`);
}
