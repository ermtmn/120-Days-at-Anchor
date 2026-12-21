// Motoru rastgele kararlarla binlerce kez oynatır; sonların dağılımını ve hataları gösterir.
// Kullanım: node tools/simulate.mjs [oyun sayısı] [jobs|nojobs]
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

const N = Number(process.argv[2] || 5000), useJobs = process.argv[3] !== 'nojobs';
const endings = {}, days = [], acc = { f: 0, w: 0, u: 0, gen: 0, jobs: 0 };
const side = () => (Math.random() < 0.5 ? 'left' : 'right');
for (let i = 0; i < N; i++) {
  let now = 1_700_000_000_000;
  const s = E.newGame({ captain: 'Test', gender: 'm', ship: 'Lodos', lang: 'tr', seed: i + 1, now });
  let guard = 0;
  while (s.phase !== 'end' && guard++ < 1000) {
    if (s.phase === 'day') {
      if (s.events.length) { E.resolveEvent(s, s.events[0], side(), now); continue; }
      if (useJobs) for (const id of JOB_IDS) if (E.jobState(s, id) === 'ready') E.startJob(s, id, now);
      now += 30 * 60 * 1000; E.tick(s, now);
      E.endDay(s);
    } else if (s.phase === 'evening') E.evening(s, ['equal', 'half', 'workers'][Math.floor(Math.random() * 3)]);
    else if (s.phase === 'night') E.chooseNight(s, side());
  }
  if (s.phase !== 'end') throw new Error('Oyun bitmedi, döngü hatası');
  endings[s.ending.kind] = (endings[s.ending.kind] || 0) + 1;
  days.push(s.ending.day);
  acc.f += s.res.f; acc.w += s.res.w; acc.u += s.res.u; acc.gen += s.gen === 'on'; acc.jobs += s.stats.jobs;
}
console.log(`Kartlar: ${CARDS.length}, işler: ${JOB_IDS.length}, oyun: ${N}, işlerle: ${useJobs}`);
for (const [k, v] of Object.entries(endings)) console.log(`  ${k.padEnd(12)} %${(100 * v / N).toFixed(1)}`);
console.log(`  ortalama gün: ${(days.reduce((a, b) => a + b, 0) / N).toFixed(2)}`);
console.log(`  son durum ort. yiyecek ${(acc.f / N).toFixed(0)}, su ${(acc.w / N).toFixed(0)}, yakıt ${(acc.u / N).toFixed(0)}, jeneratör açık %${(100 * acc.gen / N).toFixed(0)}, iş ${(acc.jobs / N).toFixed(1)}`);
