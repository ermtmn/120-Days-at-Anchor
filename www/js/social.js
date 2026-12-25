// Mürettebat arası ilişkiler ve kaptanın kararlarının hafızası.
//
// İlişki: her ikili için -100..100 arası puan (s.rel["a|b"]). Başlangıç değerleri karakterlerin geçmişinden gelir.
//  - Kayırma (akşam "çalışana öncelik"), stres (ikisinin de morali çok düşük), kavgalar ve kartlar ilişkiyi bozar;
//    iyi günler ve barıştırma onarır.
//  - Dost (≥30) olanların morali birbirine yaklaşır; dostu gemiyi terk eden kırılır.
//  - Düşman (≤-35) olanlar arasında gece kavga çıkabilir (n_feud kartı, {a}/{b} yer tutucuları).
//  - Hamdi'nin güveni düşükken yanına çektiği dostlar bir hizip kurar; hizip büyürse isyan.
//
// Hafıza: her kişi kaptanın kendisini ilgilendiren kararlarını hatırlar (s.mem[id] = [{d, k, o?}]).
//  - Konuşmada ("Nasılsın?") ve sabah raporunda bu kararları söyler: "Geçen hafta Yaşar'ı kayırdın".
//  - Yakın zamanda kırılan kişinin güveni zor kazanılır; yakın zamanda kollanan kişinin güveni zor kaybedilir.

export const CREW_IDS = ['riza', 'hamdi', 'yasar', 'levan', 'deniz', 'nehir', 'tarik'];
const clamp = (v, a = -100, b = 100) => Math.max(a, Math.min(b, v));
export const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
export const FRIEND = 30, ENEMY = -30;

// Başlangıç: Rıza ile Hamdi eski gemi arkadaşı; Yaşar herkesle iyi, Levan'ı kollar; Hamdi genç zabite tepeden bakar.
const START = {
  'hamdi|riza': 25, 'riza|yasar': 10, 'levan|riza': 0, 'deniz|riza': 5,
  'hamdi|yasar': 5, 'hamdi|levan': -5, 'deniz|hamdi': -20,
  'levan|yasar': 20, 'deniz|yasar': 10, 'deniz|levan': 5,
  // Nehir sorularıyla Hamdi'yi yorar, Deniz'i yetiştirir; Tarık herkesin küçük kardeşi, Hamdi'nin sabrını zorlar
  'deniz|nehir': 20, 'hamdi|nehir': -10, 'nehir|riza': 10, 'nehir|yasar': 10, 'levan|nehir': 5, 'nehir|tarik': 15,
  'levan|tarik': 12, 'hamdi|tarik': -5, 'tarik|yasar': 18, 'riza|tarik': 0, 'deniz|tarik': 10
};
export function initSocial(s) {
  if (!s.rel) { s.rel = {}; } for (const [k, v] of Object.entries(START)) if (s.rel[k] == null) s.rel[k] = v;
  if (!s.mem) { s.mem = {}; } for (const id of CREW_IDS) if (!s.mem[id]) s.mem[id] = [];
}
export const rel = (s, a, b) => (a === b ? 100 : s.rel?.[key(a, b)] ?? 0);
export function bump(s, a, b, v) { if (a === b || !s.rel) return; const k = key(a, b); s.rel[k] = clamp((s.rel[k] ?? 0) + v); }

export function friendsOf(s, id, min = FRIEND) { return CREW_IDS.filter(o => o !== id && s.crew[o]?.onboard && rel(s, id, o) >= min); }
export function enemiesOf(s, id, max = ENEMY) { return CREW_IDS.filter(o => o !== id && s.crew[o]?.onboard && rel(s, id, o) <= max); }

// ---------- Hafıza ----------
// Türler: scold (azarladın), share (payını verdin), promise (söz verdin), listened (ailesini dinledin),
//  favored / passed (akşam payında kayırdın / atladın; o = kayrılanlar), half (yarım pay), helped / hurt (kartta kolladın / kırdın),
//  sided / against (kavgada tarafını tuttun / karşı çıktın; o = diğeri), friendLeft (dostu gitti; o = dost)
const WEIGHT = { hurt: 3, scold: 3, against: 3, passed: 2, promise: 2, half: 1, friendLeft: 3, helped: 2, share: 2, sided: 2, listened: 1, favored: 1 };
const BAD = new Set(['hurt', 'scold', 'against', 'passed', 'half', 'friendLeft']);
export function remember(s, id, k, o) {
  if (!s.mem?.[id]) return;
  const list = s.mem[id];
  const last = list[list.length - 1];
  if (last && last.k === k && last.d === s.day && last.o === o) return;
  list.push(o ? { d: s.day, k, o } : { d: s.day, k });
  if (list.length > 14) list.splice(0, list.length - 14);
}
export function recent(s, id, days = 7, kinds) {
  return (s.mem?.[id] || []).filter(m => s.day - m.d <= days && (!kinds || kinds.includes(m.k)));
}
// Güven değişimine hafızanın etkisi: kırgın adamın güveni zor kazanılır, kollanmış adamınki zor kaybedilir.
export function trustScale(s, id, v) {
  if (!s.mem) return v;
  if (v > 0) { const n = recent(s, id, 7, ['hurt', 'scold', 'against', 'passed']).length; return n >= 2 ? v * 0.6 : v; }
  if (v < 0) { const n = recent(s, id, 7, ['helped', 'share', 'sided', 'listened']).length; return n >= 2 ? v * 0.75 : v; }
  return v;
}
// Söylenecek en belirgin anı: söylenmemiş, son 12 gün içinde, ağırlığı en yüksek olan
export function salient(s, id) {
  const cands = (s.mem?.[id] || []).filter(m => !m.s && s.day - m.d <= 12);
  if (!cands.length) return null;
  let best = null, bs = -1;
  for (const m of cands) {
    if (m.k === 'promise' && s.day - m.d < 5) continue;   // söz yeni verildiyse henüz hatırlatmaz
    const sc = (WEIGHT[m.k] || 1) * (1 - (s.day - m.d) / 16);
    if (sc > bs) { bs = sc; best = m; }
  }
  return best;
}
export function markSaid(s, id, m) { if (m) m.s = 1; }
export const isBad = m => BAD.has(m.k);

// ---------- Günlük ilişki akışı ----------
export function dailySocial(s, rng) {
  if (!s.rel) return;
  const ids = CREW_IDS.filter(id => s.crew[id].onboard);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = s.crew[ids[i]], b = s.crew[ids[j]];
    if (a.morale < 40 && b.morale < 40) bump(s, ids[i], ids[j], -2);       // gerginlik bulaşır
    else if (a.morale >= 60 && b.morale >= 60) bump(s, ids[i], ids[j], 1);  // iyi günde yakınlaşırlar
    const k = key(ids[i], ids[j]); s.rel[k] += s.rel[k] > 0 ? -0.3 : s.rel[k] < 0 ? 0.3 : 0;   // zamanla sönümlenir
  }
  // Dostların morali birbirine yaklaşır
  const mo = Object.fromEntries(ids.map(id => [id, s.crew[id].morale]));
  for (const id of ids) {
    const fr = friendsOf(s, id); if (!fr.length) continue;
    const avg = fr.reduce((x, o) => x + mo[o], 0) / fr.length;
    s.crew[id].morale = Math.max(0, Math.min(100, s.crew[id].morale + (avg - mo[id]) * 0.1));
  }
  // Kavga: en kötü ikili düşmansa ve son kavgadan beri 4 gün geçtiyse, gece kavga çıkabilir
  if (!s.feud && (s.day - (s.lastFeud || -10)) >= 4) {
    let worst = null, wv = ENEMY;
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const v = rel(s, ids[i], ids[j]); if (v <= wv) { wv = v; worst = [ids[i], ids[j]]; }
    }
    if (worst && rng() < 0.45) s.feud = { a: worst[0], b: worst[1] };
  }
}

// Akşam payı kayırma: kayrılanlar ile atlananlar arasında ilişki bozulur, atlananlar bunu hatırlar
export function favoritism(s, favored, passed) {
  for (const a of favored) for (const b of passed) if (s.crew[a]?.onboard && s.crew[b]?.onboard) bump(s, a, b, -3);
  for (const b of passed) if (s.crew[b]?.onboard) remember(s, b, 'passed', favored.find(a => s.crew[a]?.onboard));
  for (const a of favored) if (s.crew[a]?.onboard) remember(s, a, 'favored');
}

// Gemiyi terk eden kişinin dostları kırılır
export function onLeave(s, id) {
  for (const o of CREW_IDS) {
    if (o === id || !s.crew[o].onboard) continue;
    if (rel(s, id, o) >= FRIEND) { s.crew[o].morale = Math.max(0, s.crew[o].morale - 10); s.crew[o].trust = Math.max(0, s.crew[o].trust - 5); remember(s, o, 'friendLeft', id); }
  }
}

// Hamdi'nin hizbi: güveni düşükken onunla arası iyi ve sana güveni zayıf olanlar
export function faction(s) {
  const h = s.crew.hamdi;
  if (!h?.onboard || h.trust >= 35) return [];
  return CREW_IDS.filter(o => o !== 'hamdi' && s.crew[o].onboard && rel(s, 'hamdi', o) >= 20 && s.crew[o].trust < 40);
}
