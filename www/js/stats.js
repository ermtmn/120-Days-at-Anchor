// Firebase istatistikleri (Firestore REST, SDK'sız): oyun sonları ve "en uzun dayanan kaptanlar".
// Yapılandırma build.js'te (firebase: { apiKey, projectId }); yoksa her şey sessizce kapalı kalır.
// Kurallar: firestore.rules (yalnız ekleme ve okuma; güncelleme/silme yok, alanlar doğrulanır).
import { BUILD } from './build.js';

const cfg = BUILD.firebase;
export const statsOn = () => !!(cfg && cfg.apiKey && cfg.projectId);
const base = () => `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
const KINDS = ['home', 'paid', 'survived', 'mutiny', 'lifeboat', 'blackmarket', 'storm', 'evacuation', 'alone'];

async function post(url, body) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(`${url}?key=${encodeURIComponent(cfg.apiKey)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
    if (!r.ok) throw new Error('http ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}
const clip = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

// Oyun sonunu bir kez gönderir (S.statsSent ile işaretlenir)
export async function submit(S, J) {
  if (!statsOn() || S.statsSent || !KINDS.includes(J.kind)) return false;
  const f = {
    kind: { stringValue: J.kind }, day: { integerValue: String(J.day) }, trust: { integerValue: String(J.trust) },
    crew: { integerValue: String(J.crew.filter(c => c.onboard).length) },
    score: { integerValue: String(J.day * 1000 + J.trust * 10 + J.crew.filter(c => c.onboard).length) },
    captain: { stringValue: clip(S.captain, 24) || '—' }, ship: { stringValue: clip(S.ship, 24) || '—' }, flag: { stringValue: clip(S.flag || 'TR', 2) },
    lang: { stringValue: S.lang === 'en' ? 'en' : 'tr' }, ts: { timestampValue: new Date().toISOString() }, v: { integerValue: '1' }
  };
  try { await post(`${base()}/endings`, { fields: f }); S.statsSent = true; return true; } catch (e) { return false; }
}

const count = async where => {
  const q = { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'endings' }], ...(where ? { where } : {}) }, aggregations: [{ alias: 'n', count: {} }] } };
  const r = await post(`${base()}:runAggregationQuery`, q);
  return Number(r?.[0]?.result?.aggregateFields?.n?.integerValue || 0);
};
// Bu sonla bitirenlerin oranı (%)
export async function share(kind) {
  if (!statsOn()) return null;
  try {
    const [n, all] = await Promise.all([count({ fieldFilter: { field: { fieldPath: 'kind' }, op: 'EQUAL', value: { stringValue: kind } } }), count(null)]);
    return all >= 5 ? { pct: Math.round(100 * n / all), all } : null;
  } catch (e) { return null; }
}
// En uzun dayanan kaptanlar (gün, sonra güven)
export async function top(n = 10) {
  if (!statsOn()) return [];
  try {
    const r = await post(`${base()}:runQuery`, { structuredQuery: { from: [{ collectionId: 'endings' }], orderBy: [{ field: { fieldPath: 'score' }, direction: 'DESCENDING' }], limit: n } });
    return (r || []).filter(x => x.document).map(x => { const F = x.document.fields; const g = k => F[k]?.stringValue ?? Number(F[k]?.integerValue ?? 0);
      return { captain: g('captain'), ship: g('ship'), flag: g('flag'), day: g('day'), trust: g('trust'), crew: g('crew'), kind: g('kind') }; });
  } catch (e) { return []; }
}
