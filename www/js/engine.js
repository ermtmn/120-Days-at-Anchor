// 120 Days at Anchor — oyun motoru (DOM'dan bağımsız, test edilebilir)
import { CARDS, CARD_BY_ID } from './cards.js';

export const CREW = ['riza', 'hamdi', 'yasar', 'levan', 'deniz'];
export const RES = ['f', 'w', 'u', 'c', 'h'];
export const PROTO_DAYS = 10;          // Faz 1 prototipi: 10 gün (tam oyun 120)
export const DAY_CARDS = 2;            // günde 2 gündüz kartı + 1 gece kartı
export const CARGOS = ['cement', 'corn', 'scrap', 'rebar'];

// Günlük tüketim (kişi başı, eşit payda)
const FOOD_PER = 1.1, WATER_PER = 1.25, FUEL_DAY = 4;

function rng(state) {
  // mulberry32 — kayıtla devam edebilmek için tohum state içinde
  let t = (state.seed = (state.seed + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

export function newGame({ captain, gender, ship, lang, seed }) {
  const s = {
    v: 1, lang, captain, gender, ship,
    seed: (seed ?? Date.now()) >>> 0,
    day: 1, phase: 'morning',
    res: { f: 62, w: 52, u: 75, c: 40, h: 80 },
    crew: {}, flags: {}, used: [], chains: [], queue: [], report: null, ending: null, log: [],
    stats: { cards: 0 }
  };
  for (const id of CREW) s.crew[id] = { trust: 55, morale: 60, health: 90, onboard: true };
  s.cargo = CARGOS[Math.floor(rng(s) * CARGOS.length)];
  s.report = morningReport(s, null);
  return s;
}

export function onboard(s) { return CREW.filter(id => s.crew[id].onboard); }
export function avgTrust(s) {
  const ids = onboard(s); if (!ids.length) return 0;
  return ids.reduce((a, id) => a + s.crew[id].trust, 0) / ids.length;
}

function eligible(c, s, night) {
  if (c.chainOnly || !!c.night !== night) return false;
  if (s.used.includes(c.id)) return false;
  if (c.minDay && s.day < c.minDay) return false;
  if (c.maxDay && s.day > c.maxDay) return false;
  if (CREW.includes(c.speaker) && !s.crew[c.speaker].onboard) return false;
  return true;
}

function pick(list, s) { return list.length ? list[Math.floor(rng(s) * list.length)] : null; }

export function buildQueue(s) {
  const q = [];
  // Önce zamanı gelen zincir kartlar
  const due = s.chains.filter(ch => ch.day <= s.day);
  s.chains = s.chains.filter(ch => ch.day > s.day);
  for (const ch of due) {
    const c = CARD_BY_ID[ch.id];
    if (CREW.includes(c.speaker) && !s.crew[c.speaker].onboard) continue;
    q.push(ch.id);
  }
  let pool = CARDS.filter(c => eligible(c, s, false) && !q.includes(c.id));
  while (q.length < DAY_CARDS && pool.length) {
    const c = pick(pool, s); q.push(c.id); pool = pool.filter(x => x !== c);
  }
  q.push('#evening');
  const n = pick(CARDS.filter(c => eligible(c, s, true)), s);
  if (n) q.push(n.id);
  s.queue = q;
}

export function beginDay(s) { buildQueue(s); advance(s); }

function advance(s) {
  const next = s.queue[0];
  if (!next) return endOfDay(s);
  s.phase = next === '#evening' ? 'evening' : 'card';
}

export function currentCard(s) {
  return s.phase === 'card' ? CARD_BY_ID[s.queue[0]] : null;
}

export function applyFx(s, fx) {
  for (const k of RES) if (fx[k]) s.res[k] = clamp(s.res[k] + fx[k]);
  if (fx.m) for (const id of onboard(s)) s.crew[id].morale = clamp(s.crew[id].morale + fx.m);
  for (const [key, field] of [['t', 'trust'], ['mo', 'morale'], ['hp', 'health']]) {
    const map = fx[key]; if (!map) continue;
    for (const [who, v] of Object.entries(map)) {
      const ids = who === 'all' ? onboard(s) : [who];
      for (const id of ids) if (s.crew[id]?.onboard) s.crew[id][field] = clamp(s.crew[id][field] + v);
    }
  }
  if (fx.set) s.flags[fx.set] = (s.flags[fx.set] || 0) + 1;
  if (fx.chain && !s.used.includes(fx.chain.id)) s.chains.push({ id: fx.chain.id, day: s.day + fx.chain.in });
}

// Karta dokunmadan önce ipucu: hangi kaynak/kişi etkilenir (miktar yok)
export function hints(card, side) {
  const fx = card[side].fx, out = { res: [], crew: [] };
  for (const k of RES) if (fx[k]) out.res.push(k);
  if (fx.m) out.res.push('m');
  for (const key of ['t', 'mo', 'hp']) if (fx[key]) for (const who of Object.keys(fx[key])) {
    for (const id of who === 'all' ? CREW : [who]) if (!out.crew.includes(id)) out.crew.push(id);
  }
  return out;
}

export function choose(s, side) {
  const c = currentCard(s); if (!c) return;
  applyFx(s, c[side].fx);
  s.used.push(c.id); s.stats.cards++;
  (s.log ||= []).push({ day: s.day, id: c.id, side });
  s.queue.shift();
  advance(s);
}

// Akşam payı: 'equal' eşit, 'half' yarım pay, 'workers' çalışana öncelik
export function evening(s, mode) {
  if (s.phase !== 'evening') return;
  const n = onboard(s).length + 1; // + kaptan
  const mult = mode === 'half' ? 0.6 : 1;
  s.res.f = clamp(s.res.f - FOOD_PER * n * mult);
  s.res.w = clamp(s.res.w - WATER_PER * n * (mode === 'half' ? 0.8 : 1));
  s.res.u = clamp(s.res.u - FUEL_DAY);
  if (mode === 'half') applyFx(s, { m: -6, hp: { all: -3 } });
  if (mode === 'workers') applyFx(s, { t: { hamdi: 4, levan: 4, yasar: -4, deniz: -4 } });
  s.lastRation = mode;
  (s.log ||= []).push({ day: s.day, ration: mode });
  s.queue.shift();
  advance(s);
}

function endOfDay(s) {
  const before = JSON.parse(JSON.stringify({ res: s.res, crew: s.crew }));
  // Kıtlık etkileri
  if (s.res.w <= 0) applyFx(s, { hp: { all: -15 }, m: -10 });
  if (s.res.f <= 0) applyFx(s, { hp: { all: -8 }, m: -10 });
  if (s.res.u <= 0) applyFx(s, { m: -5 });
  if (s.res.f < 20 || s.res.w < 20) applyFx(s, { m: -4 });
  // Moral düşükse güven de yavaşça erir
  for (const id of onboard(s)) {
    const p = s.crew[id];
    if (p.morale < 25) p.trust = clamp(p.trust - 3);
  }
  // Gemiyi terk edenler
  const left = [];
  for (const id of onboard(s)) {
    const p = s.crew[id];
    if (p.trust <= 5 && p.morale <= 25) { p.onboard = false; left.push(id); }
  }
  // Sonlar
  const ids = onboard(s);
  if (ids.some(id => s.crew[id].health <= 0) || s.res.h <= 0) return finish(s, 'evacuation');
  if (ids.length && avgTrust(s) < 15) return finish(s, 'mutiny');
  if (s.flags.smuggled >= 1 && s.flags.hidCourt && rng(s) < 0.15) return finish(s, 'blackmarket');
  if (!ids.length) return finish(s, 'alone');
  if (s.day >= PROTO_DAYS) return finish(s, 'proto');
  s.day++;
  s.report = morningReport(s, before, left);
  s.phase = 'morning';
}

function morningReport(s, before, left = []) {
  const news = ['calm', 'fog', 'gulls', 'heat', 'ferry', 'radio'];
  return {
    day: s.day,
    news: news[Math.floor(rng(s) * news.length)],
    left,
    delta: before ? Object.fromEntries(RES.map(k => [k, Math.round(s.res[k] - before.res[k])])) : null
  };
}

function finish(s, kind) {
  s.phase = 'end';
  s.ending = { kind, day: s.day, trust: Math.round(avgTrust(s)), crew: onboard(s).length };
}

export function save(s) { try { localStorage.setItem('anchor120.save', JSON.stringify(s)); } catch (e) {} }
export function load() {
  try { const t = localStorage.getItem('anchor120.save'); return t ? JSON.parse(t) : null; } catch (e) { return null; }
}
export function clearSave() { try { localStorage.removeItem('anchor120.save'); } catch (e) {} }
