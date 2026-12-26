// Gece olaylarının saati, geçtiği yer ve oradaki kişiler: kart "Saat 03.00" diyorsa üstteki saat de 03:00'tür,
// "salonda Rıza ile Hamdi" diyorsa sahne salona geçer ve ikisi oradadır. at: gece yarısından önce >= 21*60, sonrası 0..6*60.
const h = (a, b = 0) => a * 60 + b;
const N = (at, loc = 'deck', cast = [], extra = {}) => ({ at, loc, cast, ...extra });
const ALL = ['riza', 'hamdi', 'yasar', 'levan', 'deniz', 'nehir', 'tarik'];
export const NIGHT = {
  n_panic: N(h(0, 20), 'deck', ALL), n_feud: N(h(22, 30), 'mess', 'pair'), n_faction: N(h(23, 40), 'deck', 'pair'), n_lifeboat: N(h(2, 30), 'deck', ['levan', 'deniz']),
  n_whisper: N(h(23, 30), 'captain', ['yasar']), n_bottle: N(h(22, 40), 'deck', ['levan', 'hamdi']), n_chain: N(h(2, 10)), n_nightmare: N(h(3), 'captain'),
  n_fight: N(h(1, 30), 'deck', ['levan', 'deniz']), n_lights: N(h(23, 10)), n_rats: N(h(22, 15), 'mess', ['yasar']), n_pact: N(h(23, 20), 'captain', ['hamdi']),
  s1n_cold: N(h(22, 50), 'mess', ['levan', 'deniz']), s1n_boat: N(h(1, 50)), s1n_stars: N(h(23, 15), 'deck', ['riza'], { wx: 'clear' }), s1n_snore: N(h(2, 20), 'corridor', ['deniz']),
  s1n_call: N(h(0, 10), 'corridor'), s1n_anchor: N(h(1, 10)), s1n_dream: N(h(4, 10), 'captain'),
  s2n_theft: N(h(1, 40), 'mess', ['levan']), s2n_shout: N(h(0, 40), 'deck', ALL), s2n_storm: N(h(2), 'deck', [], { setWx: 'rain', setSea: 'storm' }), s2n_whisper2: N(h(23, 50), 'corridor', ['yasar', 'deniz']),
  s2n_fishnight: N(h(22, 20), 'deck', ['levan']), s2n_cry: N(h(23, 55), 'deck', ['hamdi']), s2n_lights2: N(h(23, 5), 'deck', ['deniz']),
  s3n_freeze: N(h(3, 20), 'deck', ['levan']), s3n_flare: N(h(1, 20)), s3n_memories: N(h(23, 40), 'mess', ALL), s3n_hamdi_door: N(h(0, 30), 'captain', ['hamdi']),
  s3n_aurora: N(h(2, 40), 'deck', ['deniz'], { wx: 'clear', setSea: 'calm' }),
  gn_rain_night: N(h(23, 30), 'deck', [], { wx: 'rain' }), gn_noise: N(h(1)), gn_talk_late: N(h(0, 15), 'mess', ['riza', 'hamdi']), gn_insomnia: N(h(2, 50), 'captain'),
  en_radar: N(h(1, 20), 'bridge', ['nehir']), en_zeynep: N(h(22, 40), 'deck', ['tarik']), en_story: N(h(23, 10), 'mess', ['tarik', 'riza']),
  s4n_ice: N(h(1, 10), 'deck', ['tarik'], { wx: 'clear' }), s4n_pump: N(h(3), 'engine', ['riza', 'levan']), s4n_stars: N(h(23, 20), 'bridge', ['nehir'], { wx: 'clear' }),
  s4n_mess: N(h(1, 30), 'mess', ['yasar']), s4n_boatlights: N(h(2, 20)),
  gn_ship_lights: N(h(22, 10), 'deck', ALL), gn_cat_night: N(h(3, 40), 'corridor', ['levan'])
};
export const nightOf = (id, pair) => { const n = NIGHT[id]; if (!n) return null; return n.cast === 'pair' ? { ...n, cast: pair ? [pair.a, pair.b] : [] } : n; };
