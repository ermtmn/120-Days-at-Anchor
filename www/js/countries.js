// Tüm ülkeler (ISO 3166-1 alfa-2). Adlar cihazın diline göre Intl.DisplayNames ile; bayrak emoji'den.
export const CODES = ('AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW').split(' ');
export const flagEmoji = c => String.fromCodePoint(...[...String(c).toUpperCase()].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65));
const dn = {};
export function countryName(c, lang = 'tr') {
  try { dn[lang] = dn[lang] || new Intl.DisplayNames([lang], { type: 'region' }); return dn[lang].of(c) || c; } catch (e) { return c; }
}
export function sortedCountries(lang) {
  const coll = (() => { try { return new Intl.Collator(lang); } catch (e) { return { compare: (a, b) => a < b ? -1 : a > b ? 1 : 0 }; } })();
  return CODES.map(c => ({ c, n: countryName(c, lang) })).sort((a, b) => coll.compare(a.n, b.n));
}
export function defaultFlag() {
  try { const l = (navigator.languages && navigator.languages[0]) || navigator.language || ''; const m = l.match(/-([A-Z]{2})\b/i); if (m && CODES.includes(m[1].toUpperCase())) return m[1].toUpperCase(); } catch (e) {}
  return 'TR';
}
// IMO numarası: 7 hane, son hane kontrol hanesi (ilk altı hane 7,6,5,4,3,2 ile çarpılıp toplanır, toplamın birler basamağı)
export function makeIMO(rand) {
  const d = [8 + (rand() < 0.5 ? 1 : 0)]; for (let i = 0; i < 5; i++) d.push(Math.floor(rand() * 10));
  const chk = d.reduce((a, v, i) => a + v * (7 - i), 0) % 10;
  return d.join('') + chk;
}
// Gemi adı: başında MV (Motor Vessel) yoksa eklenir
export const mvName = n => /^\s*m\.?\s?v\.?\s/i.test(n) ? n.trim() : 'MV ' + String(n).trim();
export const bareName = n => String(n).replace(/^\s*m\.?\s?v\.?\s+/i, '').trim();
