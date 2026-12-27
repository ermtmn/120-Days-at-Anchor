// 120 Days at Anchor — oyun motoru (DOM'dan bağımsız, test edilebilir)
// Akış: gündüz (olaylar + gerçek zamanlı işler) → "Günü bitir" → akşam payı → gece olayı → yeni gün
import { CARDS, CARD_BY_ID } from './cards.js';
import { makeIMO, bareName } from './countries.js';
import { JOBS, JOB_IDS, FUEL_DAY, board, onBoard } from './jobs.js';
export { FUEL_DAY };

import * as SO from './social.js';
import { NIGHT } from './nights.js';
export const CREW = ['riza', 'hamdi', 'yasar', 'levan', 'deniz', 'nehir', 'tarik'];
export const RES = ['f', 'w', 'u', 'c', 'h'];
export const FULL_DAYS = 200;
export const DAY_EVENTS = 2;           // günde 2 olay + 1 gece olayı
export const CARGOS = ['cement', 'corn', 'scrap', 'rebar'];

const FOOD_PER = 0.825, WATER_PER = 0.94;   // kişi başı günlük (%); 8 kişilik gemide toplam tüketim eskisiyle aynı

function rng(s) {
  let t = (s.seed = (s.seed + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

// ---------- Kumanya (kiler) ----------
// Yiyecek göstergesi (res.f, %) kilerdeki kalemlerin toplam kalorisinden hesaplanır.
// %100 = 8 kişinin ~15 günlük erzakı. Taze olanlar (balık, patates, soğan) önce tüketilir ve önce bozulur.
export const PANTRY = {
  fish:    { unit: 'kg',  kcal: 1000, fresh: true },
  potato:  { unit: 'kg',  kcal: 770,  fresh: true },
  onion:   { unit: 'kg',  kcal: 400,  fresh: true },
  eggs:    { unit: 'pcs', kcal: 75,   fresh: true },
  rice:    { unit: 'kg',  kcal: 3600, share: 0.18 },
  pasta:   { unit: 'kg',  kcal: 3700, share: 0.16 },
  flour:   { unit: 'kg',  kcal: 3640, share: 0.14 },
  bulgur:  { unit: 'kg',  kcal: 3420, share: 0.09 },
  lentil:  { unit: 'kg',  kcal: 3400, share: 0.07 },
  beans:   { unit: 'kg',  kcal: 3300, share: 0.06 },
  chickpea:{ unit: 'kg',  kcal: 3600, share: 0.05 },
  cans:    { unit: 'pcs', kcal: 600,  share: 0.07 },
  cheese:  { unit: 'kg',  kcal: 3000, share: 0.04 },
  olives:  { unit: 'kg',  kcal: 1450, share: 0.02 },
  paste:   { unit: 'kg',  kcal: 800,  share: 0.01 },
  oil:     { unit: 'l',   kcal: 8200, share: 0.07 },
  sugar:   { unit: 'kg',  kcal: 4000, share: 0.02 },
  tea:     { unit: 'kg',  kcal: 0 },
  salt:    { unit: 'kg',  kcal: 0 }
};
// Temizlik ve bakım malzemesi (yiyecek değil): her gün azalır; biterse hijyen bozulur (moral ve sağlık düşer)
export const SUPPLY = {
  soap:      { unit: 'pcs', start: 30, day: 0.05 },     // kişi başı / gün
  tp:        { unit: 'roll', start: 60, day: 0.3 },
  detergent: { unit: 'l',   start: 12, day: 0.12, clean: 0.4 },
  bleach:    { unit: 'l',   start: 8,  day: 0.05, clean: 0.35 },
  sponge:    { unit: 'pcs', start: 12, day: 0.08 }
};
export const SUPPLY_IDS = Object.keys(SUPPLY);
function initSupplies(s) { s.supplies = {}; for (const id of SUPPLY_IDS) s.supplies[id] = SUPPLY[id].start; }
export function supplyOut(s) { return SUPPLY_IDS.filter(id => (s.supplies?.[id] ?? 1) <= 0); }
function useSupplies(s, n) {
  if (!s.supplies) initSupplies(s);
  for (const id of SUPPLY_IDS) { const d = SUPPLY[id], per = ['detergent', 'bleach', 'sponge'].includes(id) ? d.day : d.day * n; s.supplies[id] = Math.max(0, s.supplies[id] - per); }
  const out = supplyOut(s);
  if (out.includes('soap') || out.includes('tp')) applyFx(s, { m: -2, hp: { all: -1 } });
  if (out.includes('detergent') && out.includes('bleach')) applyFx(s, { hp: { all: -1 } });
}
export function addSupply(s, id, q) { if (!s.supplies) initSupplies(s); s.supplies[id] = (s.supplies[id] || 0) + q; }
export const PANTRY_IDS = Object.keys(PANTRY);
export const FULL_KCAL = 302000;
export const TANKS = { w: 12000, u: 8000 };          // litre: tatlı su ve yakıt tankı kapasitesi
const kcalOf = s => PANTRY_IDS.reduce((a, id) => a + (s.pantry[id] || 0) * PANTRY[id].kcal, 0);
function syncFood(s) { s.res.f = clamp(kcalOf(s) / FULL_KCAL * 100); }
function initPantry(s, pct) {
  s.pantry = {};
  const kcal = FULL_KCAL * pct / 100;
  for (const id of PANTRY_IDS) { const d = PANTRY[id]; s.pantry[id] = d.share ? Math.round(kcal * d.share / d.kcal * 10) / 10 : 0; }
  s.pantry.potato = Math.round(kcal * 0.04 / 770); s.pantry.onion = Math.round(kcal * 0.01 / 400 * 10) / 10; s.pantry.eggs = 30;
  s.pantry.tea = 3.5; s.pantry.salt = 5;
  syncFood(s);
}
// Yiyecek değişimi (% cinsinden). Eksi: önce taze olanlar, sonra kuru erzak oranlı. Artı: kind verilmişse o kalem, yoksa karışık erzak.
function foodDelta(s, df, kind) {
  if (!s.pantry) initPantry(s, s.res.f);
  let k = df / 100 * FULL_KCAL;
  if (k > 0) {
    const room = FULL_KCAL - kcalOf(s); k = Math.min(k, Math.max(0, room));
    if (kind && PANTRY[kind]) s.pantry[kind] = (s.pantry[kind] || 0) + k / PANTRY[kind].kcal;
    else for (const id of PANTRY_IDS) { const d = PANTRY[id]; if (d.share) s.pantry[id] += k * d.share / d.kcal; }
  } else if (k < 0) {
    let need = -k;
    for (const id of ['fish', 'eggs', 'potato', 'onion']) {           // taze olanlar önce (ihtiyacın en çok %80'i; kuru erzak korunur)
      const cap = id === 'fish' ? 0.55 : 0.28;     // taze kalemler birkaç güne yayılır (patates, soğan, yumurta ~3-4 gün)
      const have = (s.pantry[id] || 0) * PANTRY[id].kcal * cap, take = Math.min(have, need * 0.8);
      s.pantry[id] -= take / PANTRY[id].kcal; need -= take;
    }
    for (let pass = 0; pass < 4 && need > 1; pass++) {               // kuru erzak: kalanla orantılı
      const dry = PANTRY_IDS.filter(id => PANTRY[id].share && s.pantry[id] > 0);
      const tot = dry.reduce((a, id) => a + s.pantry[id] * PANTRY[id].kcal, 0); if (tot <= 0) break;
      const want = Math.min(need, tot);
      for (const id of dry) { const part = want * (s.pantry[id] * PANTRY[id].kcal) / tot; s.pantry[id] -= part / PANTRY[id].kcal; }
      need -= want;
    }
    for (const id of ['fish', 'eggs', 'potato', 'onion']) {
      if (need <= 1) break;
      const have = (s.pantry[id] || 0) * PANTRY[id].kcal, take = Math.min(have, need);
      s.pantry[id] -= take / PANTRY[id].kcal; need -= take;
    }
    for (const id of PANTRY_IDS) if (s.pantry[id] < 0.05) s.pantry[id] = 0;
  }
  syncFood(s);
}
// Taze yiyeceğin bozulması (jeneratör kapalıyken soğuk oda çalışmaz)
function spoil(s, rate) {
  // Soğuk oda kapalıyken balık tuzlanırsa (tuz varsa) daha geç bozulur
  const salted = rate > 0.1 && (s.pantry.salt || 0) > 0 && (s.pantry.fish || 0) > 0;
  // Soğuk odaya 25 kg balık sığar; fazlasının dörtte biri her gün bozulur
  if ((s.pantry.fish || 0) > 25) s.pantry.fish = 25 + (s.pantry.fish - 25) * 0.75;
  if (salted) s.pantry.salt = Math.max(0, s.pantry.salt - 0.08);
  for (const id of ['fish', 'eggs', 'potato', 'onion']) s.pantry[id] = Math.max(0, (s.pantry[id] || 0) * (1 - rate * (id === 'fish' ? (salted ? 0.45 : 1.2) : id === 'eggs' ? 0.6 : 0.4)));
  syncFood(s);
}
// Günlük tüketim tahmini (kişi başı) — kumanya ekranında "kaç gün yeter" için
export function foodDays(s) { const n = onboard(s).length + 1; return kcalOf(s) / (FULL_KCAL / 100 * FOOD_PER * n); }

// ---------- Görevler ----------
// metric: ilerlemeyi artıran olay. Günlük 3 görev her sabah, haftalık 2 görev her 7 günde bir yenilenir.
export const QUESTS = {
  // Ödüller hayatta kalmaya yarar: kumanya (kalem kalem), mazot, tatlı su
  d_cards:   { kind: 'daily',  metric: 'cards',     goal: 2, fx: { u: 1.5 } },
  d_job:     { kind: 'daily',  metric: 'jobStart',  goal: 2, fx: { f: 1.5, fKind: 'beans' } },
  d_fish:    { kind: 'daily',  metric: 'fish',      goal: 1, fx: { f: 2, fKind: 'cans' } },
  d_gen:     { kind: 'daily',  metric: 'genEnd',    goal: 1, days: 1, fx: { w: 3 } },
  d_equal:   { kind: 'daily',  metric: 'equal',     goal: 1, fx: { f: 2, fKind: 'pasta' } },
  d_rain:    { kind: 'daily',  metric: 'rainJob',   goal: 1, fx: { w: 3 }, wx: 'rain' },
  d_engine:  { kind: 'daily',  metric: 'v_engine',  goal: 1, fx: { u: 1, sup: { detergent: 2 } } },
  d_bridge:  { kind: 'daily',  metric: 'v_bridge',  goal: 1, fx: { f: 1.5, fKind: 'lentil' } },
  d_mess:    { kind: 'daily',  metric: 'v_mess',    goal: 1, fx: { f: 1.5, fKind: 'oil' } },
  d_clean:   { kind: 'daily',  metric: 'clean',     goal: 1, fx: { sup: { bleach: 1.5, sponge: 2 } } },
  d_talk:    { kind: 'daily',  metric: 'talk',      goal: 2, fx: { u: 1.5 } },
  d_sit: { kind: 'daily', metric: 'pass_sit', goal: 1, fx: { f: 1.5, fKind: 'flour' } },
  d_walk: { kind: 'daily', metric: 'pass_walk', goal: 1, fx: { u: 1 } },
  d_listen: { kind: 'daily', metric: 'pass_radio', goal: 1, fx: { w: 3 } },
  d_all3: { kind: 'daily', metric: 'pass_kinds', goal: 3, fx: { f: 2, fKind: 'cheese' } },
  d_hold: { kind: 'daily', metric: 'v_hold', goal: 1, fx: { sup: { sponge: 2, soap: 2 } } },
  d_corr: { kind: 'daily', metric: 'v_corridor', goal: 1, fx: { sup: { tp: 6 } } },
  d_capt: { kind: 'daily', metric: 'v_captain', goal: 1, fx: { u: 1 } },
  d_work5: { kind: 'daily', metric: 'jobStart', goal: 5, fx: { f: 2, fKind: 'rice' } },
  d_jobs3: { kind: 'daily', metric: 'jobDone', goal: 3, fx: { w: 3 } },
  d_low: { kind: 'daily', metric: 'talkLow', goal: 1, fx: { f: 1.5, fKind: 'potato' } },
  d_urgent: { kind: 'daily', metric: 'jobUrgent', goal: 1, fx: { u: 2, f: 1.5, fKind: 'cans' }, when: s => JOB_IDS.some(j => JOBS[j].urgent && can(s, j)) },
  d_tea: { kind: 'daily', metric: 'job_tea', goal: 1, fx: { f: 1.5, fKind: 'sugar' }, job: 'tea' },
  d_log: { kind: 'daily', metric: 'job_log', goal: 1, fx: { u: 1 }, job: 'log' },
  d_meds: { kind: 'daily', metric: 'job_meds', goal: 1, fx: { sup: { soap: 3 } }, job: 'meds' },
  d_chain: { kind: 'daily', metric: 'job_chain', goal: 1, fx: { u: 1.5 }, job: 'chain' },
  d_laundry: { kind: 'daily', metric: 'job_laundry', goal: 1, fx: { sup: { detergent: 1.5 } }, job: 'laundry' },
  d_bucket: { kind: 'daily', metric: 'job_bucket', goal: 1, fx: { w: 3 }, job: 'bucket' },
  d_lamp: { kind: 'daily', metric: 'job_lamp', goal: 1, fx: { u: 1 }, job: 'lamp' },
  d_antenna: { kind: 'daily', metric: 'job_antenna', goal: 1, fx: { f: 1.5, fKind: 'cans' }, job: 'antenna' },
  w_sit:     { kind: 'weekly', metric: 'pass_sit',  goal: 5, fx: { f: 4, fKind: 'cans' } },
  w_walk:    { kind: 'weekly', metric: 'pass_walk', goal: 5, fx: { u: 3, sup: { bleach: 2 } } },
  w_kinds:   { kind: 'weekly', metric: 'jobKinds',  goal: 12, fx: { u: 3, f: 3, fKind: 'beans' } },
  w_low:     { kind: 'weekly', metric: 'talkLow',   goal: 4, fx: { f: 4, fKind: 'rice' } },
  w_jobs:    { kind: 'weekly', metric: 'jobDone',   goal: 20, fx: { u: 3, f: 3, fKind: 'cans' } },
  w_cards:   { kind: 'weekly', metric: 'cards',     goal: 10, fx: { f: 5, fKind: 'cheese' } },
  w_gen:     { kind: 'weekly', metric: 'genEnd',    goal: 5, days: 5, fx: { sup: { tp: 24, soap: 6 }, w: 4 } },
  w_fish:    { kind: 'weekly', metric: 'fish',      goal: 3, fx: { f: 5, fKind: 'oil' } },
  w_equal:   { kind: 'weekly', metric: 'equal',     goal: 5, fx: { f: 6, fKind: 'rice' } },
  w_talk:    { kind: 'weekly', metric: 'talk',      goal: 12, fx: { u: 3, w: 4 } }
};
const can = (s, j) => s.crew[JOBS[j].who].onboard && onBoard(s, j) && JOBS[j].avail(s);   // bugün yapılabilir mi (sabah, gün başlamadan bakılır)
function rollQuests(s) {
  if (!s.quests) s.quests = { daily: [], weekly: [], week: 0 };
  // Hava uygun mu; jeneratör görevi için depoda yeterli gün mazot ve Rıza var mı (yapılamayacak görev verilmez)
  const okWx = q => (!q.wx || q.wx === (s.weather || 'clear')) && (!q.days || (s.res.u >= q.days * FUEL_DAY && s.crew.riza.onboard)) && (!q.when || q.when(s)) && [q.job, { fish: 'fish', clean: 'clean' }[q.metric]].every(j => !j || can(s, j));
  const last = s.qLast = s.qLast || {};   // aynı görev en az bir hafta sonra (haftalık: iki hafta) geri gelir
  const draw = (kind, n) => {
    let pool = Object.keys(QUESTS).filter(id => QUESTS[id].kind === kind && okWx(QUESTS[id]));
    if (kind === 'daily' && s.weather === 'rain') pool = ['d_rain', ...pool.filter(x => x !== 'd_rain')];
    { const far = pool.filter(id => id === 'd_rain' || s.day - (last[id] ?? -99) > (kind === 'daily' ? 7 : 14)); pool = far.length >= n ? far : pool.sort((a, b) => (last[a] ?? -99) - (last[b] ?? -99)).slice(0, n); }
    if (kind === 'daily' && pool.includes('d_urgent')) pool = ['d_urgent', ...pool.filter(x => x !== 'd_urgent')];
    const out = [];
    while (out.length < n && pool.length) {
      const id = kind === 'daily' && !out.length && (pool[0] === 'd_urgent' || pool[0] === 'd_rain') ? pool[0] : pool[Math.floor(rng(s) * pool.length)];
      last[id] = s.day; out.push({ id, prog: 0, claimed: false }); pool = pool.filter(x => x !== id);
    }
    return out;
  };
  s.quests.daily = draw('daily', 3);
  const week = Math.floor((s.day - 1) / 7) + 1;
  if (s.quests.week !== week) { s.quests.week = week; s.quests.weekly = draw('weekly', 2); }
}
export function qbump(s, metric, n = 1) {
  if (!s.quests) return;
  for (const q of [...s.quests.daily, ...s.quests.weekly]) if (QUESTS[q.id].metric === metric && !q.claimed) q.prog = Math.min(QUESTS[q.id].goal, q.prog + n);
}
export function questDone(q) { return q.prog >= QUESTS[q.id].goal; }
export function claimQuest(s, id) {
  const q = s.quests && [...s.quests.daily, ...s.quests.weekly].find(x => x.id === id);
  if (!q || q.claimed || !questDone(q)) return null;
  q.claimed = true; applyFx(s, QUESTS[id].fx); s.log.push({ day: s.day, quest: id });
  return QUESTS[id].fx;
}
// Bölüm hediyeleri: 30, 60, 90, 120, 150, 179 ve 199. günlerde açılan, normal ödüllerden kıymetli sandıklar; mazotun büyük kısmı burada (azar azar görevlerden de gelir).
export const GIFTS = {
  30:  { u: 25, f: 6, fKind: 'cans', sup: { soap: 10, tp: 30 } },
  60:  { u: 25, w: 15, f: 5, fKind: 'rice', sup: { detergent: 4, bleach: 3 } },
  90:  { u: 25, f: 8, fKind: 'cheese', m: 6 },
  120: { u: 25, w: 15, f: 6, fKind: 'beans', sup: { soap: 10, tp: 30 } },
  150: { u: 25, f: 8, fKind: 'lentil', hp: { all: 5 }, sup: { detergent: 4, bleach: 3 } },
  179: { u: 20, w: 15, h: 8, f: 5, fKind: 'cans' },   // büyük fırtınadan hemen önce
  199: { w: 10, m: 10, hp: { all: 6 } }
};
export const GIFT_DAYS = Object.keys(GIFTS).map(Number);
export function giftState(s, d) { const g = s.gifts || {}; return g[d] ? 'claimed' : s.day >= d ? 'ready' : 'locked'; }
export function claimGift(s, d) {
  if (giftState(s, d) !== 'ready') return null;
  s.gifts = s.gifts || {}; s.gifts[d] = s.day; applyFx(s, GIFTS[d]); s.pantry.tea = (s.pantry.tea || 0) + 1; s.pantry.flour = (s.pantry.flour || 0) + 1.5; return GIFTS[d];   // sandıkta her zaman biraz çay ve un da var
}
export function giftsReady(s) { return GIFT_DAYS.filter(d => giftState(s, d) === 'ready').length; }
export function claimable(s) { return (s.quests ? [...s.quests.daily, ...s.quests.weekly].filter(q => !q.claimed && questDone(q)).length : 0) + giftsReady(s); }
// Oyuncunun gemide gezdiği bölümler (görevler için)
export function visit(s, loc) { if (s.phase === 'day' || s.phase === 'evening') qbump(s, 'v_' + loc); }
// ---------- Birebir konuşma ----------
// Her mürettebatla günde bir kez konuşulur. Konu seçimi küçük ama kalıcı etkiler bırakır.
//  ask: halini sor (moral) · family: ailesini/geçmişini sor (güven; güven düşükse az işe yarar)
//  promise: söz ver (hemen güven, ama tekrarlanan sözler ters teper) · share: kendi payından ver (yiyecek → moral+sağlık)
export const TALK_TOPICS = ['ask', 'family', 'promise', 'share', 'scold'];
export function canTalk(s, id) {
  const p = s.crew[id];
  if (!p || !p.onboard) return 'gone';
  if (s.phase !== 'day' && s.phase !== 'evening') return 'night';
  if ((s.talks || {})[id] === s.day) return 'talked';
  return 'ok';
}
export function mood(p) {
  const v = p.morale * 0.5 + p.trust * 0.5;
  return p.health < 35 ? 'sick' : v >= 65 ? 'hopeful' : v >= 45 ? 'tired' : v >= 28 ? 'tense' : 'angry';
}
// Kusur kaydı: azarın haklı olup olmadığı buna bakar (son 2 gün içinde kavga, sarhoşluk, kazayla biten acele iş, işini yapmama)
const FAULT_CARDS = { n_fight: ['levan', 'deniz'], c_drunk: ['riza'] };
export function markFault(s, id, why) { if (!CREW.includes(id)) return; s.faults = s.faults || {}; s.faults[id] = { d: s.day, why }; }
export function faultOf(s, id) { const f = s.faults?.[id]; return f && s.day - f.d <= 2 ? f : null; }
const unfairCount = s => (s.unfair || []).filter(d => s.day - d <= 7).length;
// Konuşmanın bağlamı: kişinin son günlerde yaşadıkları cevabı ve etkiyi değiştirir.
// Öncelik sırasıyla ilk uyan bağlam seçilir; hiçbiri uymazsa karakterin kendi genel cevabı kullanılır.
export function talkContext(s, id, topic) {
  const p = s.crew[id], fd = foodDays(s), R = (d, k) => SO.recent(s, id, d, k);
  const unfairRecent = R(3, ['scold']).length && !faultOf(s, id), hurtRecent = R(3, ['hurt', 'against', 'passed']).length || unfairRecent;
  const lost = R(5, ['friendLeft'])[0], enemy = SO.enemiesOf(s, id)[0];
  if (topic === 'ask') {
    if (p.health < 35) return { k: 'sick', fx: { mo: { [id]: 4 }, t: { [id]: 2 } } };
    if (unfairRecent) return { k: 'sulk', fx: { mo: { [id]: 2 }, t: { [id]: 1 } } };
    if (lost) return { k: 'grief', o: lost.o, fx: { mo: { [id]: 5 }, t: { [id]: 2 } } };
    if (fd < 3) return { k: 'hungry', fx: { mo: { [id]: 4 }, t: { [id]: 1 } } };
    if (R(2, ['half', 'passed']).length) return { k: 'shortRation', fx: { mo: { [id]: 3 }, t: { [id]: 1 } } };
    if (enemy) return { k: 'feud', o: enemy, fx: { mo: { [id]: 4 }, t: { [id]: 1 } } };
    if (s.day >= 160) return { k: 'lastDays', fx: { mo: { [id]: 5 }, t: { [id]: 1 } } };
    if (p.morale >= 70) return { k: 'good', fx: { mo: { [id]: 4 }, t: { [id]: 1 } } };
  } else if (topic === 'family') {
    if (hurtRecent) return { k: 'notNow', fx: {} };
    if (p.health < 35) return { k: 'sickHome', fx: { t: { [id]: 4 }, mo: { [id]: 3 } } };
    if (s.day >= 60 && p.trust >= 40) return { k: 'homesick', fx: { t: { [id]: 5 }, mo: { [id]: 3 } } };
  } else if (topic === 'promise') {
    if (fd < 3) return { k: 'emptyPromise', fx: { t: { [id]: -2 }, mo: { [id]: -1 } } };
    if (hurtRecent) return { k: 'promiseHurt', fx: { t: { [id]: 1 } } };
  } else if (topic === 'share') {
    if (p.health < 40) return { k: 'shareSick', fx: { f: -1.5, mo: { [id]: 5 }, hp: { [id]: 8 } } };
    if (R(3, ['share']).length) return { k: 'shareAgain', fx: { f: -1.5, mo: { [id]: 3 }, t: { [id]: 2 } } };
    if (fd > 10 && p.morale >= 65) return { k: 'shareFull', fx: { f: -1.5, mo: { [id]: 2 }, t: { [id]: 3 } } };
    if (fd < 3) return { k: 'shareStarving', fx: { f: -1.5, mo: { [id]: 6 }, t: { [id]: 4 }, hp: { [id]: 4 } } };
  }
  return null;
}
export function talkPreview(s, id, topic) {
  const p = s.crew[id], promises = (s.promises || {})[id] || 0;
  const cx = topic !== 'scold' && !(topic === 'promise' && promises >= 2) ? talkContext(s, id, topic) : null;
  if (cx) return cx.fx;
  switch (topic) {
    case 'ask': return { mo: { [id]: 4 }, t: { [id]: 1 } };
    case 'family': return p.trust >= 40 ? { t: { [id]: 4 }, mo: { [id]: 2 } } : { t: { [id]: 1 } };
    case 'promise': return promises >= 2 ? { t: { [id]: -3 }, mo: { [id]: -2 } } : { t: { [id]: 6 - promises * 2 } };
    case 'share': return { f: -1.5, mo: { [id]: 5 }, hp: { [id]: 4 } };
    case 'scold': {
      // haklı azar: kabul eder, düzen toparlanır (güveni düşükse yine de kırılır). Haksız azar: itiraz eder, güven düşer, diğerleri de görür
      if (faultOf(s, id)) return p.trust >= 35 ? { mo: { [id]: -2 }, t: { [id]: 1 }, m: 2 } : { mo: { [id]: -3 }, t: { [id]: -2 }, m: 1 };
      return { t: { [id]: -7 - unfairCount(s) * 2 }, mo: { [id]: -5 }, m: -1 };
    }
  }
  return {};
}
export function talk(s, id, topic) {
  const isLow = onboard(s).every(x => s.crew[x].morale >= s.crew[id].morale - 0.5);   // morali en düşük kişi
  if (canTalk(s, id) !== 'ok' || !TALK_TOPICS.includes(topic)) return null;
  if (topic === 'share' && s.res.f < 2) return null;
  const p = s.crew[id], before = mood(p), ctx = topic !== 'scold' && !(topic === 'promise' && ((s.promises || {})[id] || 0) >= 2) ? talkContext(s, id, topic) : null, fx = talkPreview(s, id, topic);
  const fair = topic === 'scold' ? !!faultOf(s, id) : true;
  const warm = topic === 'family' ? p.trust >= 40 : topic === 'promise' ? ((s.promises || {})[id] || 0) < 2 : topic === 'scold' ? fair && p.trust >= 35 : true;
  applyFx(s, fx);
  if (topic === 'promise') { s.promises = s.promises || {}; s.promises[id] = (s.promises[id] || 0) + 1; }
  // Hafıza: ne konuşulduysa hatırlanır. "Nasılsın?" sorulunca önce aklındakini söyler.
  let mem = null;
  if (topic === 'ask') { mem = SO.salient(s, id); if (mem && ctx && !SO.isBad(mem)) mem = null; else if (mem) SO.markSaid(s, id, mem); }
  if (topic === 'scold') {
    SO.remember(s, id, 'scold');
    if (fair) { s.faults[id] = null; for (const o of SO.friendsOf(s, id)) s.crew[o].trust = clamp(s.crew[o].trust - 1); }
    else {   // haksız: herkes duydu; dostları daha çok bozulur. Bir haftada üçüncü haksız azarda mürettebat topluca itiraz eder
      s.unfair = [...(s.unfair || []).filter(d => s.day - d <= 7), s.day]; var unfairN = s.unfair.length;
      for (const o of onboard(s)) if (o !== id) s.crew[o].trust = clamp(s.crew[o].trust - (SO.friendsOf(s, id).includes(o) ? 3 : 1));
      if (s.unfair.length >= 3 && !s.events.includes('c_protest') && !s.chains.some(c => c.id === 'c_protest')) { s.chains.push({ id: 'c_protest', day: s.day + 1 }); s.unfair = []; }
    }
  }
  if (topic === 'share') SO.remember(s, id, 'share');
  if (topic === 'promise') SO.remember(s, id, 'promise');
  if (topic === 'family' && warm && ctx?.k !== 'notNow') SO.remember(s, id, 'listened');
  s.talks = s.talks || {}; s.talks[id] = s.day;
  qbump(s, 'talk'); if (isLow) qbump(s, 'talkLow');
  s.log.push({ day: s.day, talk: id, topic });
  return { fx, warm, mood: before, mem, fair, unfairN, ctx: ctx && !mem ? { k: ctx.k, o: ctx.o } : null };
}

// Eski kayıtları yeni alanlarla tamamla
export function migrate(s) {
  if (!s) return s;
  if (!s.pantry) initPantry(s, s.res.f);
  if (!s.supplies) initSupplies(s);
  for (const id of PANTRY_IDS) if (s.pantry[id] == null) s.pantry[id] = 0;
  if (!s.quests) rollQuests(s);
  if (!s.weather) s.weather = 'clear';
  if (!s.sea) s.sea = 'calm';
  if (!s.flag) s.flag = 'TR';
  for (const [a, b] of Object.entries({ hidCourt: 'hidTruth', lawyer: 'claim', auction: 'case', sold: 'wages' })) if (s.flags?.[a]) { s.flags[b] = s.flags[a]; delete s.flags[a]; }   // eski hikâyenin bayrakları
  if (!s.crew.nehir && s.pantry) { for (const id of PANTRY_IDS) s.pantry[id] = (s.pantry[id] || 0) * FULL_KCAL / 227000; syncFood(s); }   // 6 kişilik kiler 8 kişiye göre büyür
  for (const id of CREW) if (!s.crew[id]) s.crew[id] = { trust: 55, morale: 60, health: 90, onboard: true };   // eski kayıt: Nehir ile Tarık gemiye katılır
  if (s.clock == null) s.clock = s.phase === 'night' ? NIGHT_AT : DAY_START;
  if (s.phase === 'night' && s.nightCard && NIGHT[s.nightCard]) s.clock = NIGHT[s.nightCard].at;   // eski kayıt: saat olayın saatine gelir
  s.ship = 'Azaleasan'; s.imo = '7704277';   // gemi herkes için aynı
  SO.initSocial(s);
  if (!s.imo) { let q = (s.seed || 1) >>> 0; s.imo = makeIMO(() => ((q = (q * 1664525 + 1013904223) >>> 0) / 4294967296)); }
  s.ship = bareName(s.ship || '') || 'Lodos';
  return s;
}

export function newGame({ captain, gender, ship, flag = 'TR', lang, seed, now = Date.now() }) {
  const s = {
    v: 2, lang, captain, gender, ship: bareName(ship) || 'Lodos', flag,
    seed: (seed ?? now) >>> 0,
    day: 1, phase: 'day', gen: 'off',
    res: { f: 62, w: 52, u: 90, c: 40, h: 80 },
    crew: {}, flags: {}, used: [], chains: [], events: [], jobs: [], jobsToday: [],
    nightCard: null, report: null, ending: null, log: [], stats: { cards: 0, jobs: 0 }
  };
  for (const id of CREW) s.crew[id] = { trust: 55, morale: 60, health: 90, onboard: true };
  initPantry(s, s.res.f); initSupplies(s);
  SO.initSocial(s);
  s.cargo = CARGOS[Math.floor(rng(s) * CARGOS.length)];
  s.imo = '7704277'; s.ship = 'Azaleasan';
  startDay(s, null, [], ['c_gen_fail']);   // 1. gün: jeneratör durmuş olarak başlar
  return s;
}

// Gerilim evresi: 1–30 düzen kurma, 31–80 kıtlık ve gruplaşma, 81–140 şüphe, 141–200 kış ve fırtına
export function stage(s) { return s.day <= 30 ? 1 : s.day <= 80 ? 2 : s.day <= 140 ? 3 : 4; }
export function onboard(s) { return CREW.filter(id => s.crew[id].onboard); }
export function avgTrust(s) {
  const ids = onboard(s); if (!ids.length) return 0;
  return ids.reduce((a, id) => a + s.crew[id].trust, 0) / ids.length;
}

// Hikâyesi bir kez yaşanan kartlar; diğerleri aradan zaman geçince yeniden çıkabilir (200 gün boyunca)
const ONCE = new Set(['d_rations', 'd_post', 'd_visa', 'd_salary', 'd_intern', 'd_court', 'd_inspection', 'd_lifeboat',
  'd_watermaker', 'd_advance', 'd_call_home', 'd_challenge', 'd_rumor', 'n_pact', 'n_lifeboat']);
const REPEAT_CD = 24;
// Kartta adı geçen tayfa (konuşan dahil). Biri gemiden ayrıldıysa kart gelmez: gitmiş adam kavga edemez, nöbet tutamaz.
// İngilizce metne bakılır: Türkçede "Deniz" cümle başında deniz anlamına da gelebiliyor.
const NAMES = { riza: 'Rıza', hamdi: 'Hamdi', yasar: 'Yaşar', levan: 'Levan', deniz: 'Deniz', nehir: 'Nehir', tarik: 'Tarık' };
const CAST = Object.fromEntries(CARDS.map(c => { const tx = [c.text.en, c.left.label.en, c.right.label.en].join(' ');
  return [c.id, CREW.filter(id => id === c.speaker || tx.includes(NAMES[id]))]; }));
export const castOk = (s, c) => CAST[c.id].every(id => s.crew[id].onboard);
const flagOk = (s, need) => !need || (need[0] === '!' ? !s.flags[need.slice(1)] : !!s.flags[need]);
function eligible(c, s, night) {
  if (c.chainOnly || c.week || !!c.night !== night) return false;
  if (s.used.includes(c.id)) {
    if (ONCE.has(c.id)) return false;
    const last = (s.lastSeen || {})[c.id] ?? 0;
    if (s.day - last < (c.cd || (c.repeat ? 1 : REPEAT_CD))) return false;
  }
  if (c.need && !flagOk(s, c.need)) return false;
  if (c.lowTrust && avgTrust(s) >= c.lowTrust) return false;
  if (c.wx && (s.weather || 'clear') !== c.wx) return false;
  if (night && NIGHT[c.id]?.wx && (s.weather || 'clear') !== NIGHT[c.id].wx) return false;
  if (c.minDay && s.day < c.minDay) return false;
  if (c.maxDay && s.day > c.maxDay) return false;
  if (c.full && onboard(s).length < CREW.length) return false;   // "sekiz kişiyiz" diyen kart yalnız kimse ayrılmadıysa
  if (c.gen && s.gen !== c.gen) return false;
  if (c.maxW && s.res.w > c.maxW) return false;            // "su azalıyor" yalnız depo gerçekten azalınca
  if (c.maxTea && (s.pantry?.tea ?? 0) > c.maxTea) return false;
  return castOk(s, c);
}
const pick = (list, s) => list.length ? list[Math.floor(rng(s) * list.length)] : null;

// Günlük hava: dünkü havaya bağlı basit zincir. Gün 1 açık. Yağmurlu günler seyrek ama ardışık gelebilir.
export const WEATHER = ['clear', 'cloudy', 'rain'];
const STORM = d => d >= 181 && d <= 184;      // hikâyenin büyük fırtınası: 181 kararır, 182–184 vurur, 185 diner
function rollWeather(s) {
  if (s.day === 1 || s.day === 185) return 'clear';
  if (STORM(s.day)) return s.day === 181 ? 'cloudy' : 'rain';
  const y = s.weather || 'clear', r = rng(s);
  const pRain = y === 'rain' ? 0.45 : y === 'cloudy' ? 0.34 : 0.18;   // su yapıcısız da bir süre dayanılsın diye biraz daha sık
  const pCloud = y === 'rain' ? 0.35 : 0.22;
  return r < pRain ? 'rain' : r < pRain + pCloud ? 'cloudy' : 'clear';
}
// Deniz durumu: çoğu gün çarşaf ya da hafif dalga; bazen orta dalga, seyrek fırtına.
// Hikâye ilerledikçe (evre) ve gövde zayıfladıkça fırtına olasılığı artar.
export const SEAS = ['calm', 'light', 'moderate', 'storm'];
export function rollSea(s) {
  if (s.day <= 2 || s.day === 185) return 'calm';
  if (STORM(s.day)) return s.day === 181 ? 'moderate' : 'storm';
  const w = s.weather || 'clear', r = rng(s);
  const extra = (Math.min(3, stage(s)) - 1) * 0.03 + (s.res.h < 35 ? 0.08 : 0);
  const p = w === 'rain' ? [0, 0.25, 0.45, 0.3] : w === 'cloudy' ? [0.22, 0.48, 0.25, 0.05] : [0.55, 0.38, 0.06, 0.01];
  p[3] += extra; p[0] = Math.max(0, p[0] - extra);
  const tot = p.reduce((a, b) => a + b, 0); let acc = 0;
  for (let i = 0; i < 4; i++) { acc += p[i] / tot; if (r < acc) return SEAS[i]; }
  return 'calm';
}

function startDay(s, before, left, forced = []) {
  // dünkü sabaha göre azalanlar (kumanya ekranı için)
  s.pantryPrev = s._pm || null; s.suppliesPrev = s._sm || null;
  s._pm = { ...(s.pantry || {}), __w: s.res.w, __u: s.res.u }; s._sm = { ...(s.supplies || {}) };
  const fc = s.fc?.day === s.day ? s.fc : null;   // dün telsizden öğrenildiyse o hava gelir
  s.weather = fc ? fc.weather : rollWeather(s);
  s.sea = fc ? fc.sea : rollSea(s);
  if (s.sea === 'storm') s.res.h = Math.max(1, s.res.h - (fc ? 0 : 1 + Math.floor(rng(s) * 2)));   // fırtına gövdeyi yorar
  s.clock = DAY_START;
  const ev = [...forced];
  // Günlere bağlı olaylar (20. gün aşçı çıplak dolaştı, 40. gün herkes kilo veriyor…)
  for (const c of CARDS) if (c.onDay === s.day && flagOk(s, c.need) && castOk(s, c) && (!c.gone || !s.crew[c.gone].onboard) && (!c.full || onboard(s).length === CREW.length) && !ev.includes(c.id)) ev.push(c.id);
  // Her 7. gün dış dünyadan haftalık haber (hikâye bayraklarına göre sürümü seçilir)
  if (s.day % 7 === 0) {
    const wk = CARDS.find(c => c.week === s.day / 7 && flagOk(s, c.need) && castOk(s, c));
    if (wk && !ev.includes(wk.id)) ev.unshift(wk.id);
  }
  // Yağmurlu günde "yağmur suyu topla" olayı her zaman gelir (sahnede yağmur yağarken)
  if (s.weather === 'rain' && !ev.includes('d_rain') && CARD_BY_ID.d_rain) ev.push('d_rain');
  const due = s.chains.filter(ch => ch.day <= s.day);
  s.chains = s.chains.filter(ch => ch.day > s.day);
  for (const ch of due) {
    const c = CARD_BY_ID[ch.id];
    if (!castOk(s, c)) continue;
    if (ch.id === 'c_gen_fail' && s.gen === 'off') continue;   // zaten durmuş jeneratör yeniden "duramaz"
    if (ch.id === 'c_gen_fail') s.gen = 'off';                  // kart "jeneratör durdu" diyorsa gerçekten durmuştur
    if (!ev.includes(ch.id)) ev.push(ch.id);
  }
  let pool = CARDS.filter(c => eligible(c, s, false) && !ev.includes(c.id));
  // Aynı gün aynı kişiden iki olay gelmesin (sahnede üst üste binmesin)
  const speakers = () => ev.map(id => CARD_BY_ID[id].speaker);
  pool = pool.filter(c => !speakers().includes(c.speaker));
  while (ev.length < 1 && pool.length) {
    const c = pick(pool, s); ev.push(c.id); pool = pool.filter(x => x !== c && x.speaker !== c.speaker);
  }
  s.events = ev;
  s.todayCards = [...ev];
  s.jobsToday = []; s.queue = []; board(s, () => rng(s));
  if (s.wedgeDue === s.day - 1 && (s.jobLast?.wedge ?? -9) < s.day - 1) s.res.h = Math.max(1, s.res.h - 1);   // takozlanmayan çatlak büyür
  if (s.sea === 'storm' && (s.jobLast?.lash ?? -9) < s.day - 2 && s.fc?.day === s.day) s.res.h = Math.max(1, s.res.h - 2);   // geleceği biliniyordu, kapaklar bağlanmadı
  if (JOBS.wedge.need(s)) s.wedgeDue = s.day;
  rollQuests(s);
  s.phase = 'day';
  const news = s.weather === 'rain' ? ['rain'] : s.weather === 'cloudy' ? ['cloudy', 'fog', 'radio', 'silence'] : ['calm', 'gulls', 'heat', 'radio', 'silence'];
  s.report = {
    day: s.day, seen: false, left,
    news: s.day === 1 ? 'first' : news[Math.floor(rng(s) * news.length)],
    delta: before ? Object.fromEntries(RES.map(k => [k, Math.round(s.res[k] - before.res[k])])) : null
  };
  // Sabah: güveni zayıflamış biri kahvaltıda kaptanın bir kararını dile getirir
  if (s.day > 2 && rng(s) < 0.45) {
    const cand = onboard(s).filter(id => s.crew[id].trust < 60).map(id => [id, SO.salient(s, id)]).filter(([, m]) => m && SO.isBad(m));
    if (cand.length) { const [id, m] = cand[Math.floor(rng(s) * cand.length)]; SO.markSaid(s, id, m); s.report.grumble = { id, k: m.k, o: m.o, ago: s.day - m.d }; }
  }
}

// ---------- Etkiler ----------
// Azalan getiri: değer yükseldikçe kazanç küçülür (60'a kadar tam, 100'e yakın beşte bir). Yoksa birkaç günde her şey
// 100'e çakılıyor, kararların ağırlığı kalmıyordu (sanal oyuncu ölçümü).
const gain = (cur, v) => v <= 0 || cur <= 60 ? v : v * Math.max(0.2, (110 - cur) / 50);
// Ekranda gösterilecek gerçek etki (konuşma seçenekleri): nominal değil, o kişide ne kadar değişeceği
export function shownFx(s, id, fx) {
  const o = { ...fx }; for (const [k, f] of [['t', 'trust'], ['mo', 'morale'], ['hp', 'health']]) if (fx[k]?.[id]) { const v = gain(s.crew[id][f], fx[k][id]); o[k] = { ...fx[k], [id]: k === 't' ? SO.trustScale(s, id, v) : v }; }
  return o;
}
const WEAR = { 1: 2, 2: 3, 3: 4, 4: 4 }, GLOOM = { 1: 3, 2: 4.5, 3: 6, 4: 6 };      // evreye göre günlük: gövde yıpranması, moral aşınması
export function applyFx(s, fx, now = Date.now(), fromCard = false) {
  for (const k of RES) if (fx[k]) { if (k === 'f') foodDelta(s, fx.f, fx.fKind); else s.res[k] = clamp(s.res[k] + (k === 'h' ? gain(s.res.h, fx.h) : fx[k])); }
  if (fx.sup) for (const [id, q] of Object.entries(fx.sup)) addSupply(s, id, q);
  if (fx.m) for (const id of onboard(s)) s.crew[id].morale = clamp(s.crew[id].morale + gain(s.crew[id].morale, fx.m));
  for (const [key, field] of [['t', 'trust'], ['mo', 'morale'], ['hp', 'health']]) {
    const map = fx[key]; if (!map) continue;
    for (const [who, v] of Object.entries(map)) {
      const ids = who === 'all' ? onboard(s) : [who];
      for (const id of ids) if (s.crew[id]?.onboard) {
        const dv = field === 'trust' ? SO.trustScale(s, id, gain(s.crew[id].trust, v)) : gain(s.crew[id][field], v);
        s.crew[id][field] = clamp(s.crew[id][field] + dv);
        if (fromCard && field === 'trust' && who !== 'all') { if (v >= 6) SO.remember(s, id, 'helped'); else if (v <= -5) SO.remember(s, id, 'hurt'); }
      }
    }
  }
  if (fx.r) for (const [k, v] of Object.entries(fx.r)) { const [a, b] = k.split('|'); SO.bump(s, a, b, v); }
  if (fx.pair && s.pair) pairFx(s, fx.pair);
  if (fx.end) s.pendingEnd = fx.end;
  if (fx.risk && rng(s) < fx.risk.p) s.pendingEnd = fx.risk.end;
  if (fx.leave) for (const id of fx.leave) if (s.crew[id]?.onboard) { s.crew[id].onboard = false; s.crew[id].leftDay = s.day; SO.onLeave(s, id); s.leftNow = [...(s.leftNow || []), id]; s.events = s.events.filter(e => castOk(s, CARD_BY_ID[e])); }
  if (fx.gen) { s.gen = fx.gen; if (Array.isArray(s.events)) s.events = s.events.filter(id => !(CARD_BY_ID[id].gen && CARD_BY_ID[id].gen !== s.gen) && !(id === 'c_gen_fail' && s.gen === 'on')); }   // bekleyen olay artık doğru değilse kalkar
  if (fx.w > 0 && s.res.w > 45 && Array.isArray(s.events)) s.events = s.events.filter(id => id !== 'g_water_ration');   // su geldiyse "su azalıyor" diyen olay kalkar
  if (fx.set) s.flags[fx.set] = (s.flags[fx.set] || 0) + 1;
  // Kararın devamı: aynı sonuç zaten sıradaysa ya da son 5 günde yaşandıysa eklenmez; yoksa her seferinde gelir
  if (fx.chain && !s.chains.some(c => c.id === fx.chain.id) && !(s.lastSeen?.[fx.chain.id] > s.day - 5)) s.chains.push({ id: fx.chain.id, day: s.day + fx.chain.in });
  // Kartla verilen emir: kişi başka işteyse emir kaybolmaz, elindeki bitince başlar
  if (fx.job) { if (busy(s, JOBS[fx.job].who) && !s.jobs.some(j => j.id === fx.job)) { s.queue = s.queue || []; if (!s.queue.includes(fx.job)) s.queue.push(fx.job); } else startJob(s, fx.job, now, true); }
}

// Kişiye bağlı gece kartları ({a} ile {b}): kavga ve hizip
function pairFx(s, kind) {
  const { a, b } = s.pair, A = s.crew[a], B = s.crew[b];
  const auth = avgTrust(s) >= 45;
  if (kind === 'sideA') {          // kavgada a'nın tarafını tut
    A.trust = clamp(A.trust + 5); B.trust = clamp(B.trust - 7); B.morale = clamp(B.morale - 4);
    SO.bump(s, a, b, -6); SO.remember(s, a, 'sided', b); SO.remember(s, b, 'against', a);
    for (const o of SO.friendsOf(s, b)) if (o !== a) s.crew[o].trust = clamp(s.crew[o].trust - 2);
  } else if (kind === 'peace') {   // ikisini barıştır: otoriten yeterse işe yarar
    if (auth) { SO.bump(s, a, b, 18); A.morale = clamp(A.morale + 2); B.morale = clamp(B.morale + 2); }
    else { SO.bump(s, a, b, 4); applyFx(s, { m: -2 }); }
  } else if (kind === 'confront') { // hizip: Hamdi'yi uyar
    s.crew.hamdi.trust = clamp(s.crew.hamdi.trust - (auth ? 3 : 8)); SO.bump(s, 'hamdi', b, -12);
    if (auth) B.trust = clamp(B.trust + 4); SO.remember(s, 'hamdi', 'scold');
  } else if (kind === 'ignore') {
    SO.bump(s, 'hamdi', b, 6);
  }
}

// Jurnal için: kararın mürettebatın toplam güveninde ve moralinde bıraktığı iz
const crewSum = s => onboard(s).reduce((a, id) => a + s.crew[id].trust + s.crew[id].morale * 0.5, 0);
function noteDecision(s, id, side, before) {
  for (const w of FAULT_CARDS[id] || []) markFault(s, w, id);
  if (id === 'n_feud' && s.pair) { markFault(s, s.pair.a, 'feud'); markFault(s, s.pair.b, 'feud'); }
  const d = crewSum(s) - before; s.stats = s.stats || {};
  if (!s.stats.hardest || d < s.stats.hardest.d) s.stats.hardest = { id, side, d: Math.round(d), day: s.day, pair: s.pair ? { ...s.pair } : undefined };
  if (!s.stats.best || d > s.stats.best.d) s.stats.best = { id, side, d: Math.round(d), day: s.day, pair: s.pair ? { ...s.pair } : undefined };
}

export function hints(card, side) {
  const fx = card[side].fx, out = { res: [], crew: [] };
  for (const k of RES) if (fx[k]) out.res.push(k);
  if (fx.m) out.res.push('m');
  for (const key of ['t', 'mo', 'hp']) if (fx[key]) for (const who of Object.keys(fx[key])) {
    for (const id of who === 'all' ? CREW : [who]) if (!out.crew.includes(id)) out.crew.push(id);
  }
  if (fx.job && !out.crew.includes(JOBS[fx.job].who)) out.crew.push(JOBS[fx.job].who);
  return out;
}

// ---------- Olaylar ----------
export function resolveEvent(s, id, side, now = Date.now()) {
  if (s.phase !== 'day' || !s.events.includes(id)) return;
  const c = CARD_BY_ID[id], b0 = crewSum(s);
  applyFx(s, c[side].fx, now, true);
  noteDecision(s, id, side, b0);
  s.used.push(id); s.lastSeen = s.lastSeen || {}; s.lastSeen[id] = s.day; s.stats.cards++;
  s.events = s.events.filter(e => e !== id);
  s.log.push({ day: s.day, id, side });
  qbump(s, 'cards');
}

// ---------- Gerçek zamanlı işler ----------
export function busy(s, who) { return s.jobs.some(j => JOBS[j.id].who === who); }
export function jobState(s, id) {
  const def = JOBS[id];
  if (s.jobs.some(j => j.id === id)) return 'running';
  if (!s.crew[def.who].onboard) return 'nocrew';
  if (def.once && s.jobsToday.includes(id)) return 'doneToday';
  if (!onBoard(s, id)) return 'unavailable';                        // bugünün panosunda yok
  if (s.phase === 'evening' || (s.phase === 'night' && !def.night)) return 'night';
  if (busy(s, def.who)) return 'busy';
  if (!def.avail(s)) return 'unavailable';
  return 'ready';
}
// İlk günler tempo hızlı: işler 1. gün beşte bir, 2. gün üçte bir, 3. gün üçte iki sürede biter; 4. günden sonra tam süre
const PACE = { 1: 0.2, 2: 0.35, 3: 0.65 };
export const jobDur = (s, id) => Math.max(45, Math.round(JOBS[id].dur * (PACE[s.day] || 1) / 15) * 15);
export function startJob(s, id, now = Date.now(), force = false) {
  const st = jobState(s, id);
  if (st !== 'ready' && !(force && st === 'doneToday')) return null;
  const j = { id, start: now, end: now + jobDur(s, id) * 1000, boosted: false, rushed: false };
  s.jobs.push(j);
  if (s.phase === 'night') applyFx(s, { mo: { [JOBS[id].who]: -2 } });   // kaptan gece uyandırdı
  s.log.push({ day: s.day, job: id, start: true });
  qbump(s, 'jobStart');
  return j;
}
export function remaining(j, now = Date.now()) { return Math.max(0, j.end - now); }

// Riskli acele: kalan süre yarıya iner, %30 kaza olasılığı
export function rush(s, id, now = Date.now()) {
  const j = s.jobs.find(x => x.id === id); if (!j || j.rushed) return null;
  j.end = now + remaining(j, now) / 2; j.rushed = true;
  const accident = rng(s) < 0.3;
  if (accident) { applyFx(s, { hp: { [JOBS[id].who]: -15 }, m: -3 }, now); markFault(s, JOBS[id].who, 'accident'); }
  return { accident };
}
// Erzak teknesi: günde bir kez küçük yiyecek ve su takviyesi
export function supplyBoat(s) {
  s.monet = s.monet || {};
  if (s.monet.boatDay === s.day) return false;
  s.monet.boatDay = s.day;
  applyFx(s, { f: 3, fKind: 'cans', w: 4, m: 1, sup: { soap: 3, tp: 8 } }); s.pantry.tea = (s.pantry.tea || 0) + 0.1;
  s.log.push({ day: s.day, boat: true });
  return true;
}
// İşi hızlandır: risksiz, günde bir iş
export const canBoost = (s, id) => { const j = s.jobs.find(x => x.id === id); return !!j && !j.boosted && s.monet?.boostDay !== s.day; };
export function boost(s, id, now = Date.now()) {
  if (!canBoost(s, id)) return false;
  const j = s.jobs.find(x => x.id === id); s.monet = s.monet || {}; s.monet.boostDay = s.day;
  j.end = now + remaining(j, now) / 2; j.boosted = true;
  return true;
}
// Süresi dolan işleri bitirir; bitenlerin listesini döndürür
export function tick(s, now = Date.now()) {
  const done = [];
  for (const j of [...s.jobs]) {
    // Telefonun saati geri alındıysa iş saatlerce takılmasın: kalan süre işin kendi süresini aşamaz
    { const mx = (j.end - j.start > 0 ? Math.min(j.end - j.start, JOBS[j.id].dur * 1000) : JOBS[j.id].dur * 1000); if (j.end - now > mx) { j.start = now; j.end = now + mx; } }
    if (j.end > now) continue;
    const def = JOBS[j.id];
    s.jobs = s.jobs.filter(x => x !== j);
    if (!s.crew[def.who].onboard) continue;
    const fx = def.done(s, () => rng(s)) || {};
    applyFx(s, fx, now);
    if (!s.jobsToday.includes(j.id)) s.jobsToday.push(j.id);
    s.stats.jobs++;
    s.log.push({ day: s.day, job: j.id, done: true });
    { const L = s.jobLast = s.jobLast || {}, wk = Math.floor((s.day - 1) / 7), k = s.jobKinds?.wk === wk ? s.jobKinds : (s.jobKinds = { wk, ids: [] }); L[j.id] = s.day; if (!k.ids.includes(j.id)) { k.ids.push(j.id); qbump(s, 'jobKinds'); } qbump(s, 'job_' + j.id); if (def.urgent) qbump(s, 'jobUrgent'); }
    qbump(s, 'jobDone'); if (j.id === 'fish') qbump(s, 'fish'); if (j.id === 'rain') qbump(s, 'rainJob'); if (j.id === 'clean') qbump(s, 'clean');
    done.push({ id: j.id, fx });
  }
  for (const id of [...(s.queue || [])]) if (!busy(s, JOBS[id].who)) { s.queue = s.queue.filter(x => x !== id); const j = startJob(s, id, now, true); if (j) j.queued = true; }
  return done;
}

// ---------- Gün sonu ----------
// ---------- Gün içi saat ----------
// Gün 06.00'da başlar. "Ne yapalım?" düğmesi kaptanın vaktini harcar (passTime); yolda olay çıkabilir.
// 18.00'den sonra akşam yemeği: olaylar bitmiş, süren iş kalmamış ve herkes bugün en az bir iş yapmış olmalı.
export const DAY_START = 6 * 60, EVENING_AT = 18 * 60, NIGHT_AT = 21 * 60;
export const running = s => s.jobs.length > 0;
// Bugün henüz hiç iş yapmamış (ve yapabilecek durumda olan) tayfa
export function idleCrew(s) {
  return onboard(s).filter(id => s.crew[id].health >= 25 && !s.jobsToday.some(j => JOBS[j]?.who === id) && !s.jobs.some(j => JOBS[j.id].who === id));
}
export function canAdvance(s) { return s.phase === 'day' && s.events.length === 0 && (s.clock ?? DAY_START) < EVENING_AT; }
// Kaptanın vakti: her seçim 2–3 saat sürer. sit: mürettebatla otur, walk: gemiyi dolaş, radio: telsiz başında bekle.
// Aynı seçim gün içinde tekrarlandıkça daha az işe yarar. Dönen k, i18n'deki metnin anahtarıdır; loc: sahnenin gideceği bölüm.
export const PASS = ['sit', 'walk', 'radio'];
export const passCount = (s, act) => s.passed?.day === s.day ? s.passed[act] || 0 : 0;
const draw = (s, L) => { const l = L.filter(x => x[1] > 0); let r = rng(s) * l.reduce((a, x) => a + x[1], 0); for (const x of l) if ((r -= x[1]) <= 0) return x; return l[l.length - 1]; };
// Yarının havası telsizden öğrenilince değişmez
export function forecast(s) {
  if (s.fc?.day !== s.day + 1) { const c = { ...s, day: s.day + 1 }; c.weather = rollWeather(c); c.sea = rollSea(c); s.seed = c.seed; s.fc = { day: c.day, weather: c.weather, sea: c.sea }; }
  return s.fc;
}
const worstPair = (s, L) => { let w = null; for (const a of L) for (const b of L) if (a < b) { const v = SO.rel(s, a, b); if (v <= -15 && (!w || v < w.v)) w = { a, b, v }; } return w; };
export function passHint(s, act) {
  if (act === 'sit') { const L = onboard(s).filter(id => !busy(s, id)); if (!L.length) return { k: 'tea' }; const w = worstPair(s, L); if (w) return { k: 'pair', who: [w.a, w.b] }; const id = L.sort((a, b) => s.crew[a].morale - s.crew[b].morale)[0]; return { k: s.crew[id].morale < 60 ? 'low' : 'sit', who: [id] }; }
  if (act === 'walk') return { k: 'walk', n: Math.round(s.res.h) };
  return s.fc?.day === s.day + 1 ? { k: 'wx', wx: s.fc.sea === 'storm' ? 'storm' : s.fc.weather } : { k: 'radio' };
}
const PASS_WALK = [   // [metin, ağırlık, bölüm, etki]
  ['cans', 1.5, 'hold', { f: 1.5, fKind: 'cans' }], ['diesel', 1.2, 'engine', { u: 1 }], ['soap', 1.2, 'hold', { sup: { soap: 4, tp: 6 } }], ['cloth', 1.2, 'hold', { sup: { detergent: 1, sponge: 2 } }],
  ['valve', 1.8, 'engine', { h: 2 }], ['rust', 1.8, 'deck', { h: 1.5 }], ['crack', 1.6, 'hold', { h: -2 }], ['rats', 1.4, 'hold', { f: -1.5 }], ['drip', 1.2, 'engine', { u: -1 }], ['nothing', 1.8, 'deck', { m: 1 }]];
export function passTime(s, act) {
  if (!canAdvance(s) || !PASS.includes(act)) return null;
  const n = passCount(s, act), k = [1, 0.5, 0.25][Math.min(2, n)], before = s.clock ?? DAY_START;
  s.clock = Math.min(EVENING_AT, before + 120 + Math.round(rng(s) * 12) * 5); if (EVENING_AT - s.clock < 45) s.clock = EVENING_AT;
  s.passed = { ...(s.passed?.day === s.day ? s.passed : { day: s.day }), [act]: n + 1 };
  let key, loc, fx = {}, who = [];
  if (act === 'sit') {
    const free = onboard(s).filter(id => !busy(s, id)); loc = 'mess';
    if (!free.length) {   // herkes çalışıyor: çay işin başına gider
      const j = s.jobs.slice().sort((a, b) => s.crew[JOBS[a.id].who].morale - s.crew[JOBS[b.id].who].morale)[Math.min(n, s.jobs.length - 1)], id = JOBS[j.id].who;
      key = 'tea'; loc = 'job'; who = [id]; fx = { t: { [id]: 3 * k }, mo: { [id]: 5 * k }, job: null };
    } else {
      const w = worstPair(s, free), rest = free.filter(id => !w || (id !== w.a && id !== w.b)).sort((a, b) => s.crew[a].morale + s.crew[a].trust - s.crew[b].morale - s.crew[b].trust);
      who = [...(w ? [w.a, w.b] : []), ...rest].slice(0, 3);
      key = who.length < 2 ? 'one' : draw(s, [['laugh', 4], ['quiet', 2.5], ['ask', avgTrust(s) < 50 ? 3 : 0], ['peace', w ? 6 : 0], ['quarrel', w ? 3 : 0]])[0];
      const all = v => Object.fromEntries(who.map(id => [id, v * k]));
      fx = { laugh: { t: all(1), mo: all(3) }, one: { t: all(3), mo: all(4) }, quiet: { t: all(2), mo: all(2) }, ask: { t: all(3), mo: all(-1) }, peace: { t: all(1), mo: all(2), r: w && { [w.a + '|' + w.b]: 8 * k } }, quarrel: { mo: all(-3), r: w && { [w.a + '|' + w.b]: -5 } } }[key];
    }
    s.pantry.tea = Math.max(0, s.pantry.tea - 0.01 * (who.length + 1));
  } else if (act === 'walk') {
    const seen = s.passed.w || []; let o = draw(s, PASS_WALK.map(x => [x[0], x[0] === 'nothing' ? x[1] + n * 5 : seen.includes(x[0]) || (x[0] === 'valve' || x[0] === 'rust') && s.res.h > 96 ? 0 : x[0] === 'crack' && s.res.h < 60 ? x[1] * 1.6 : x[1], x[2], x[3]]));
    [key, , loc, fx] = o; s.passed.w = [...seen, key];
  } else {
    loc = 'bridge'; const known = s.fc?.day === s.day + 1, L = onboard(s), id = L[Math.floor(rng(s) * L.length)];
    key = draw(s, [['wx', known ? 0 : 6], ['ship', s.day - (s.passShip ?? -9) >= 6 && !STORM(s.day) ? 1.2 : 0], ['family', n ? 1 : 2], ['others', n ? 0.7 : 1.6], ['agent', s.day < 150 ? 1.2 : 0], ['static', 1.5 + n * 3]])[0];
    if (key === 'wx') { const f = forecast(s); key = f.sea === 'storm' ? 'wxStorm' : f.weather === 'rain' ? 'wxRain' : f.weather === 'cloudy' ? 'wxCloudy' : 'wxClear'; }   // haber hazırlık demek: fırtınada gövde az yorulur, yağmurda kovalar hazırdır
    if (key === 'ship') s.passShip = s.day;
    if (key === 'family') who = [id];
    fx = { ship: { f: 3, fKind: 'cans', w: 3 }, family: { mo: { [id]: 7 } }, others: { m: 2 }, agent: { m: -1.5 } }[key] || {};
  }
  delete fx.job;
  const sum = f => who.length ? who.reduce((a, id) => a + s.crew[id][f], 0) / who.length : onboard(s).reduce((a, id) => a + s.crew[id][f], 0) / onboard(s).length;
  if (key === 'crack') s.leakDay = s.day;                              // bulunan çatlak: acil iş çıkar
  qbump(s, 'pass_' + act); if (n === 0) qbump(s, 'pass_kinds');
  const t0 = sum('trust'), m0 = sum('morale'); applyFx(s, fx);
  const show = { f: fx.f, fKind: fx.fKind, w: fx.w, u: fx.u, h: fx.h, sup: fx.sup, t: sum('trust') - t0, mo: sum('morale') - m0, r: fx.r ? Math.sign(Object.values(fx.r)[0]) : 0 };
  // Yolda olay: tartışma, ilginç bir an… (öğleden sonra biraz daha sık). Yapılan işe uyan kart önce gelir
  let ev = null; const p = 0.55 + (s.clock > 13 * 60 ? 0.1 : 0) + (stage(s) - 1) * 0.05;
  if (rng(s) < p) {
    const pool = CARDS.filter(c => eligible(c, s, false) && !(s.todayCards || []).includes(c.id));
    const near = pool.filter(c => act === 'radio' ? ['radio', 'agent'].includes(c.speaker) : act === 'sit' ? CREW.includes(c.speaker) : ['deck', 'hamdi', 'riza', 'levan', 'tarik'].includes(c.speaker));
    const c = pick(near.length && rng(s) < 0.75 ? near : pool, s);
    if (c) { s.events.push(c.id); s.todayCards = [...(s.todayCards || []), c.id]; ev = c.id; }
  }
  return { act, key, loc, who, show, n, mins: s.clock - before, ev };
}
// Akşama geçiş koşulları; engel varsa nedenini döndürür
export function endBlock(s) {
  if (s.phase !== 'day') return 'phase';
  if (s.events.length) return 'events';
  if ((s.clock ?? DAY_START) < EVENING_AT) return 'early';
  if (running(s)) return 'jobs';
  if (idleCrew(s).length) return 'crew';
  return null;
}
export function canEndDay(s) { return !endBlock(s); }
export function endDay(s) { if (canEndDay(s)) s.phase = 'evening'; }

// Akşam payı: 'equal' eşit, 'half' yarım pay, 'workers' çalışana öncelik
export function evening(s, mode) {
  if (s.phase !== 'evening') return;
  const n = onboard(s).length + 1;
  s.clock = NIGHT_AT;
  // Yaşar bugün yemek pişirdiyse elindekini iyi kullanır: kumanya daha uzun gider
  const mult = (mode === 'half' ? 0.6 : 1) * (s.jobsToday.includes('cook') ? 0.8 : 1);
  foodDelta(s, -FOOD_PER * n * mult);
  s.pantry.tea = Math.max(0, s.pantry.tea - 0.012 * n);
  if (s.pantry.tea <= 0) applyFx(s, { m: -2 });
  if (mode === 'equal') qbump(s, 'equal');
  s.res.w = clamp(s.res.w - WATER_PER * n * (mode === 'half' ? 0.8 : 1));
  if (mode === 'half') applyFx(s, { m: -6, hp: { all: -3 } });
  if (mode === 'workers') { applyFx(s, { t: { hamdi: 4, levan: 4, yasar: -4, deniz: -4 } }); SO.favoritism(s, ['hamdi', 'levan'], ['yasar', 'deniz']); }
  if (mode === 'half') for (const id of onboard(s)) SO.remember(s, id, 'half');
  s.log.push({ day: s.day, ration: mode });
  // Gece havası olaydan önce belli olur (kart "yağmur bastırdı" derken hava açmasın): gündüz yağdıysa çoğunlukla sürer, yoksa bazen bastırır
  if (!STORM(s.day)) s.weather = s.weather === 'rain' ? (rng(s) < 0.6 ? 'rain' : 'cloudy') : (rng(s) < 0.14 ? 'rain' : s.weather);
  if (s.weather === 'rain' && (s.sea || 'calm') === 'calm') s.sea = 'light';
  // Gece: kavga ya da hizip varsa o, yoksa rastgele gece olayı
  const fac = SO.faction(s); s.phase = 'night';
  if (s.feud && s.crew[s.feud.a].onboard && s.crew[s.feud.b].onboard) { s.pair = s.feud; return setNight(s, 'n_feud'); }
  if (fac.length === 1 && s.day - (s.lastFaction || -20) >= 8) { s.pair = { a: 'hamdi', b: fac[0] }; s.lastFaction = s.day; return setNight(s, 'n_faction'); }
  const n2 = STORM(s.day) ? null : pick(CARDS.filter(c => eligible(c, s, true)), s);   // büyük fırtınada herkes ayakta, sıradan gece olayı olmaz
  // Gece her zaman oynanır: olay olsa da olmasa da gemide dolaşılır; sabahı oyuncu başlatır (sleep)
  setNight(s, n2 ? n2.id : null);
}
// Gece olayı: üstteki saat olayın saatine gelir; olay havayı anlatıyorsa (fırtına, süt liman) hava ve deniz de ona uyar
function setNight(s, id) {
  s.nightCard = id; const N = id && NIGHT[id]; s.clock = N ? N.at : NIGHT_AT;
  if (N?.setWx) s.weather = N.setWx;
  if (N?.setSea) s.sea = N.setSea;
}
export function sleep(s) {
  if (s.phase !== 'night' || s.nightCard || running(s)) return;
  endOfDay(s);
}

export function chooseNight(s, side) {
  if (s.phase !== 'night') return;
  const c = CARD_BY_ID[s.nightCard], b0 = crewSum(s);
  applyFx(s, c[side].fx, Date.now(), true);
  noteDecision(s, c.id, side, b0);
  s.used.push(c.id); s.lastSeen = s.lastSeen || {}; s.lastSeen[c.id] = s.day; s.stats.cards++;
  s.log.push(s.pair ? { day: s.day, id: c.id, side, pair: { ...s.pair } } : { day: s.day, id: c.id, side });
  if (c.id === 'n_feud') { s.feud = null; s.lastFeud = s.day; }
  s.pair = null;
  qbump(s, 'cards');
  s.nightCard = null;
}

function endOfDay(s) {
  const before = JSON.parse(JSON.stringify({ res: s.res }));
  // Jeneratör: açıksa yakıt yer ve moral verir; kapalıysa soğuk oda bozulur
  if (s.gen === 'on') {
    s.res.u = clamp(s.res.u - FUEL_DAY);
    qbump(s, 'genEnd');
    if (s.res.u < FUEL_DAY) s.gen = 'off';   // bir günlük mazot kalmadıysa susar; ödüllerle birikince yeniden çalıştırılır
    spoil(s, 0.02);
  } else {
    applyFx(s, { m: -4 });
    spoil(s, 0.35);
    foodDelta(s, -0.6);
  }
  if (s.res.w <= 0) applyFx(s, { hp: { all: -15 }, m: -10 });
  if (s.res.f <= 0) applyFx(s, { hp: { all: -8 }, m: -10 });
  if (s.res.f < 20 || s.res.w < 20) applyFx(s, { m: -4 });
  for (const id of onboard(s)) { const p = s.crew[id]; if (p.morale < 25) p.trust = clamp(p.trust - 3); }
  // Uzun bekleyiş: aylar geçtikçe moral kendiliğinden aşınır (evreye göre); karnı tok olan iyileşir
  const st = stage(s); s.res.h = clamp(s.res.h - WEAR[st]);
  for (const id of onboard(s)) {
    const p = s.crew[id];
    p.morale = clamp(p.morale - GLOOM[st]);
    if (p.morale < 30) p.health = clamp(p.health - 1);
    if (s.res.f > 10 && s.res.w > 10) p.health = clamp(p.health + gain(p.health, s.gen === 'on' ? 2 : 1));
  }
  useSupplies(s, onboard(s).length + 1);
  SO.dailySocial(s, () => rng(s));
  if (s.pendingEnd) return finish(s, s.pendingEnd);
  const left = [...(s.leftNow || [])], already = new Set(left); s.leftNow = [];
  for (const id of onboard(s)) {
    const p = s.crew[id];
    if (p.trust <= 5 && p.morale <= 25) { p.onboard = false; p.leftDay = s.day; left.push(id); }
  }
  for (const id of left) if (!already.has(id)) SO.onLeave(s, id);   // gün içinde ayrılanınki o anda işlendi
  s.jobs = s.jobs.filter(j => s.crew[JOBS[j.id].who].onboard);
  const ids = onboard(s);
  if (s.res.h <= 0) return finish(s, 'storm');
  if (ids.some(id => s.crew[id].health <= 0)) return finish(s, 'evacuation');
  if (ids.length && (avgTrust(s) < 15 || SO.faction(s).length >= 2)) return finish(s, 'mutiny');
  if (s.flags.smuggled >= 1 && s.flags.hidTruth && !s.flags.bmCheck) { s.flags.bmCheck = 1; s.chains.push({ id: 'c_bm_warn', day: s.day + 2 }); }   // önce uyarı kartı; son ancak oyuncu saklamayı seçerse gelir
  if (!ids.length) return finish(s, 'alone');
  if (s.day >= FULL_DAYS) {
    // 200. gün: kim kaldı, sana ne kadar güveniyorlar, maaşlar için teminat ayrıldı mı?
    const all = ids.length === CREW.length, tr = avgTrust(s);
    if (all && tr >= 55) return finish(s, 'home');
    if (s.flags.wages && ids.length >= 4) return finish(s, 'paid');
    return finish(s, 'survived');
  }
  s.day++;
  startDay(s, before, left);
}

// Kaptanın jurnali: oyun sonu özeti
export function journal(s) {
  const L = s.log || [];
  return {
    kind: s.ending?.kind, day: s.ending?.day ?? s.day, trust: s.ending?.trust ?? Math.round(avgTrust(s)),
    crew: CREW.map(id => ({ id, trust: Math.round(s.crew[id].trust), onboard: s.crew[id].onboard, leftDay: s.crew[id].leftDay })),
    hardest: s.stats?.hardest || null, best: s.stats?.best || null,
    stats: {
      cards: s.stats?.cards || 0,
      fish: L.filter(e => e.job === 'fish' && e.done).length,
      talks: L.filter(e => e.talk).length,
      fights: s.used.filter(x => x === 'n_feud').length,
      half: L.filter(e => e.ration === 'half').length,
      quests: L.filter(e => e.quest).length
    }
  };
}

function finish(s, kind) {
  s.phase = 'end'; s.jobs = [];
  s.ending = { kind, day: s.day, trust: Math.round(avgTrust(s)), crew: onboard(s).length };
}

const KEY = 'anchor120.save.v2';
export function save(s) { const t = JSON.stringify(s); try { localStorage.setItem(KEY, t); } catch (e) {} saveHook?.(t); }
let saveHook = null;
export function onSave(fn) { saveHook = fn; }                    // cihaz dosyasına yedek (ui.js)
export function restoreSave(t) { const s = migrate(JSON.parse(t)); if (!s?.crew || !s.day) return null; localStorage.setItem(KEY, t); return s; }
export function load() {
  try { const t = localStorage.getItem(KEY); return t ? migrate(JSON.parse(t)) : null; } catch (e) { return null; }
}
export function clearSave() { try { localStorage.removeItem(KEY); } catch (e) {} saveHook?.(null); }
// Seçeneğin parası kasada var mı? (yetmiyorsa düğme kapanır; iki seçenek de para istiyorsa ikisi de açık kalır)
export function canPay(s, card, side) {
  const cost = x => Math.max(0, -(card[x].fx.c || 0)), other = side === 'left' ? 'right' : 'left';
  return cost(side) <= s.res.c || cost(other) > s.res.c;
}
