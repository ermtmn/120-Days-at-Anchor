// 120 Days at Anchor — oyun motoru (DOM'dan bağımsız, test edilebilir)
// Akış: gündüz (olaylar + gerçek zamanlı işler) → "Günü bitir" → akşam payı → gece olayı → yeni gün
import { CARDS, CARD_BY_ID } from './cards.js';
import { JOBS } from './jobs.js';

export const CREW = ['riza', 'hamdi', 'yasar', 'levan', 'deniz'];
export const RES = ['f', 'w', 'u', 'c', 'h'];
export const PROTO_DAYS = 10;          // Faz prototipi: 10 gün (tam oyun 120)
export const DAY_EVENTS = 2;           // günde 2 olay + 1 gece olayı
export const CARGOS = ['cement', 'corn', 'scrap', 'rebar'];

const FOOD_PER = 1.1, WATER_PER = 1.25, FUEL_DAY = 5;

function rng(s) {
  let t = (s.seed = (s.seed + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

export function newGame({ captain, gender, ship, lang, seed, now = Date.now() }) {
  const s = {
    v: 2, lang, captain, gender, ship,
    seed: (seed ?? now) >>> 0,
    day: 1, phase: 'day', gen: 'off',
    res: { f: 62, w: 52, u: 75, c: 40, h: 80 },
    crew: {}, flags: {}, used: [], chains: [], events: [], jobs: [], jobsToday: [],
    nightCard: null, report: null, ending: null, log: [], stats: { cards: 0, jobs: 0 }
  };
  for (const id of CREW) s.crew[id] = { trust: 55, morale: 60, health: 90, onboard: true };
  s.cargo = CARGOS[Math.floor(rng(s) * CARGOS.length)];
  startDay(s, null, [], ['c_gen_fail']);   // 1. gün: jeneratör durmuş olarak başlar
  return s;
}

export function onboard(s) { return CREW.filter(id => s.crew[id].onboard); }
export function avgTrust(s) {
  const ids = onboard(s); if (!ids.length) return 0;
  return ids.reduce((a, id) => a + s.crew[id].trust, 0) / ids.length;
}

function eligible(c, s, night) {
  if (c.chainOnly || !!c.night !== night) return false;
  if (s.used.includes(c.id) && !c.repeat) return false;
  if (c.wx && (s.weather || 'clear') !== c.wx) return false;
  if (c.minDay && s.day < c.minDay) return false;
  if (c.maxDay && s.day > c.maxDay) return false;
  if (c.gen && s.gen !== c.gen) return false;
  if (CREW.includes(c.speaker) && !s.crew[c.speaker].onboard) return false;
  return true;
}
const pick = (list, s) => list.length ? list[Math.floor(rng(s) * list.length)] : null;

// Günlük hava: dünkü havaya bağlı basit zincir. Gün 1 açık. Yağmurlu günler seyrek ama ardışık gelebilir.
export const WEATHER = ['clear', 'cloudy', 'rain'];
function rollWeather(s) {
  if (s.day === 1) return 'clear';
  const y = s.weather || 'clear', r = rng(s);
  const pRain = y === 'rain' ? 0.4 : y === 'cloudy' ? 0.3 : 0.12;
  const pCloud = y === 'rain' ? 0.35 : 0.3;
  return r < pRain ? 'rain' : r < pRain + pCloud ? 'cloudy' : 'clear';
}

function startDay(s, before, left, forced = []) {
  s.weather = rollWeather(s);
  const ev = [...forced];
  // Yağmurlu günde "yağmur suyu topla" olayı her zaman gelir (sahnede yağmur yağarken)
  if (s.weather === 'rain' && !ev.includes('d_rain') && CARD_BY_ID.d_rain) ev.push('d_rain');
  const due = s.chains.filter(ch => ch.day <= s.day);
  s.chains = s.chains.filter(ch => ch.day > s.day);
  for (const ch of due) {
    const c = CARD_BY_ID[ch.id];
    if (CREW.includes(c.speaker) && !s.crew[c.speaker].onboard) continue;
    if (!ev.includes(ch.id)) ev.push(ch.id);
  }
  let pool = CARDS.filter(c => eligible(c, s, false) && !ev.includes(c.id));
  // Aynı gün aynı kişiden iki olay gelmesin (sahnede üst üste binmesin)
  const speakers = () => ev.map(id => CARD_BY_ID[id].speaker);
  pool = pool.filter(c => !speakers().includes(c.speaker));
  while (ev.length < DAY_EVENTS && pool.length) {
    const c = pick(pool, s); ev.push(c.id); pool = pool.filter(x => x !== c && x.speaker !== c.speaker);
  }
  s.events = ev;
  s.jobsToday = [];
  s.phase = 'day';
  const news = s.weather === 'rain' ? ['rain'] : s.weather === 'cloudy' ? ['cloudy', 'fog', 'ferry', 'radio'] : ['calm', 'gulls', 'heat', 'ferry', 'radio'];
  s.report = {
    day: s.day, seen: false, left,
    news: s.day === 1 ? 'first' : news[Math.floor(rng(s) * news.length)],
    delta: before ? Object.fromEntries(RES.map(k => [k, Math.round(s.res[k] - before.res[k])])) : null
  };
}

// ---------- Etkiler ----------
export function applyFx(s, fx, now = Date.now()) {
  for (const k of RES) if (fx[k]) s.res[k] = clamp(s.res[k] + fx[k]);
  if (fx.m) for (const id of onboard(s)) s.crew[id].morale = clamp(s.crew[id].morale + fx.m);
  for (const [key, field] of [['t', 'trust'], ['mo', 'morale'], ['hp', 'health']]) {
    const map = fx[key]; if (!map) continue;
    for (const [who, v] of Object.entries(map)) {
      const ids = who === 'all' ? onboard(s) : [who];
      for (const id of ids) if (s.crew[id]?.onboard) s.crew[id][field] = clamp(s.crew[id][field] + v);
    }
  }
  if (fx.gen) s.gen = fx.gen;
  if (fx.set) s.flags[fx.set] = (s.flags[fx.set] || 0) + 1;
  if (fx.chain && !s.used.includes(fx.chain.id)) s.chains.push({ id: fx.chain.id, day: s.day + fx.chain.in });
  if (fx.job) startJob(s, fx.job, now, true);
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
  const c = CARD_BY_ID[id];
  applyFx(s, c[side].fx, now);
  s.used.push(id); s.stats.cards++;
  s.events = s.events.filter(e => e !== id);
  s.log.push({ day: s.day, id, side });
}

// ---------- Gerçek zamanlı işler ----------
export function busy(s, who) { return s.jobs.some(j => JOBS[j.id].who === who); }
export function jobState(s, id) {
  const def = JOBS[id];
  if (s.jobs.some(j => j.id === id)) return 'running';
  if (!s.crew[def.who].onboard) return 'nocrew';
  if (def.once && s.jobsToday.includes(id)) return 'doneToday';
  if (busy(s, def.who)) return 'busy';
  if (!def.avail(s)) return 'unavailable';
  return 'ready';
}
export function startJob(s, id, now = Date.now(), force = false) {
  const st = jobState(s, id);
  if (st !== 'ready' && !(force && st === 'doneToday')) return null;
  const j = { id, start: now, end: now + JOBS[id].dur * 1000, boosted: false, rushed: false };
  s.jobs.push(j);
  s.log.push({ day: s.day, job: id, start: true });
  return j;
}
export function remaining(j, now = Date.now()) { return Math.max(0, j.end - now); }

// Riskli acele: kalan süre yarıya iner, %30 kaza olasılığı
export function rush(s, id, now = Date.now()) {
  const j = s.jobs.find(x => x.id === id); if (!j || j.rushed) return null;
  j.end = now + remaining(j, now) / 2; j.rushed = true;
  const accident = rng(s) < 0.3;
  if (accident) applyFx(s, { hp: { [JOBS[id].who]: -15 }, m: -3 }, now);
  return { accident };
}
// Ödüllü reklam karşılığı hızlandırma: risksiz, iş başına bir kez
export function boost(s, id, now = Date.now()) {
  const j = s.jobs.find(x => x.id === id); if (!j || j.boosted) return false;
  j.end = now + remaining(j, now) / 2; j.boosted = true;
  return true;
}
// Süresi dolan işleri bitirir; bitenlerin listesini döndürür
export function tick(s, now = Date.now()) {
  const done = [];
  for (const j of [...s.jobs]) {
    if (j.end > now) continue;
    const def = JOBS[j.id];
    s.jobs = s.jobs.filter(x => x !== j);
    if (!s.crew[def.who].onboard) continue;
    const fx = def.done(s, () => rng(s)) || {};
    applyFx(s, fx, now);
    if (!s.jobsToday.includes(j.id)) s.jobsToday.push(j.id);
    s.stats.jobs++;
    s.log.push({ day: s.day, job: j.id, done: true });
    done.push({ id: j.id, fx });
  }
  return done;
}

// ---------- Gün sonu ----------
export function canEndDay(s) { return s.phase === 'day' && s.events.length === 0; }
export function endDay(s) { if (canEndDay(s)) s.phase = 'evening'; }

// Akşam payı: 'equal' eşit, 'half' yarım pay, 'workers' çalışana öncelik
export function evening(s, mode) {
  if (s.phase !== 'evening') return;
  const n = onboard(s).length + 1;
  const mult = mode === 'half' ? 0.6 : 1;
  s.res.f = clamp(s.res.f - FOOD_PER * n * mult);
  s.res.w = clamp(s.res.w - WATER_PER * n * (mode === 'half' ? 0.8 : 1));
  if (mode === 'half') applyFx(s, { m: -6, hp: { all: -3 } });
  if (mode === 'workers') applyFx(s, { t: { hamdi: 4, levan: 4, yasar: -4, deniz: -4 } });
  s.log.push({ day: s.day, ration: mode });
  const n2 = pick(CARDS.filter(c => eligible(c, s, true)), s);
  if (n2) { s.nightCard = n2.id; s.phase = 'night'; }
  else endOfDay(s);
}

export function chooseNight(s, side) {
  if (s.phase !== 'night') return;
  const c = CARD_BY_ID[s.nightCard];
  applyFx(s, c[side].fx);
  s.used.push(c.id); s.stats.cards++;
  s.log.push({ day: s.day, id: c.id, side });
  s.nightCard = null;
  endOfDay(s);
}

function endOfDay(s) {
  const before = JSON.parse(JSON.stringify({ res: s.res }));
  // Jeneratör: açıksa yakıt yer ve moral verir; kapalıysa soğuk oda bozulur
  if (s.gen === 'on') {
    s.res.u = clamp(s.res.u - FUEL_DAY);
    if (s.res.u <= 0) s.gen = 'off';
  } else {
    applyFx(s, { m: -4, f: -3 });
  }
  if (s.res.w <= 0) applyFx(s, { hp: { all: -15 }, m: -10 });
  if (s.res.f <= 0) applyFx(s, { hp: { all: -8 }, m: -10 });
  if (s.res.f < 20 || s.res.w < 20) applyFx(s, { m: -4 });
  for (const id of onboard(s)) { const p = s.crew[id]; if (p.morale < 25) p.trust = clamp(p.trust - 3); }
  const left = [];
  for (const id of onboard(s)) {
    const p = s.crew[id];
    if (p.trust <= 5 && p.morale <= 25) { p.onboard = false; left.push(id); }
  }
  s.jobs = s.jobs.filter(j => s.crew[JOBS[j.id].who].onboard);
  const ids = onboard(s);
  if (ids.some(id => s.crew[id].health <= 0) || s.res.h <= 0) return finish(s, 'evacuation');
  if (ids.length && avgTrust(s) < 15) return finish(s, 'mutiny');
  if (s.flags.smuggled >= 1 && s.flags.hidCourt && rng(s) < 0.15) return finish(s, 'blackmarket');
  if (!ids.length) return finish(s, 'alone');
  if (s.day >= PROTO_DAYS) return finish(s, 'proto');
  s.day++;
  startDay(s, before, left);
}

function finish(s, kind) {
  s.phase = 'end'; s.jobs = [];
  s.ending = { kind, day: s.day, trust: Math.round(avgTrust(s)), crew: onboard(s).length };
}

const KEY = 'anchor120.save.v2';
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
export function load() {
  try { const t = localStorage.getItem(KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; }
}
export function clearSave() { try { localStorage.removeItem(KEY); } catch (e) {} }
