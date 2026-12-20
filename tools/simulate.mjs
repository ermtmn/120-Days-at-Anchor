// Motoru rastgele kararlarla binlerce kez oynatır; sonların dağılımını ve hataları gösterir.
import * as E from '../www/js/engine.js';
import { CARDS, CARD_BY_ID } from '../www/js/cards.js';

// Kart verisi kontrolü
for (const c of CARDS) {
  for (const side of ['left', 'right']) {
    const ch = c[side].fx.chain;
    if (ch && !CARD_BY_ID[ch.id]) throw new Error(`${c.id}: zincir kartı yok -> ${ch.id}`);
    for (const l of ['tr', 'en']) if (!c[side].label[l]) throw new Error(`${c.id}.${side}: ${l} etiketi eksik`);
  }
  for (const l of ['tr', 'en']) if (!c.text[l]) throw new Error(`${c.id}: ${l} metni eksik`);
}

const N = Number(process.argv[2] || 5000), endings = {}, days = [];
const policies = {
  random: () => (Math.random() < 0.5 ? 'left' : 'right'),
};
for (let i = 0; i < N; i++) {
  const s = E.newGame({ captain: 'Test', gender: 'm', ship: 'Lodos', lang: 'tr', seed: i + 1 });
  let guard = 0;
  while (s.phase !== 'end' && guard++ < 500) {
    if (s.phase === 'morning') E.beginDay(s);
    else if (s.phase === 'evening') E.evening(s, ['equal', 'half', 'workers'][Math.floor(Math.random() * 3)]);
    else E.choose(s, policies.random());
  }
  if (s.phase !== 'end') throw new Error('Oyun bitmedi, döngü hatası');
  endings[s.ending.kind] = (endings[s.ending.kind] || 0) + 1;
  days.push(s.ending.day);
}
console.log(`Kartlar: ${CARDS.length}, oyun: ${N}`);
for (const [k, v] of Object.entries(endings)) console.log(`  ${k.padEnd(12)} %${(100 * v / N).toFixed(1)}`);
console.log(`  ortalama gün: ${(days.reduce((a, b) => a + b, 0) / N).toFixed(2)}`);
