// Gerçek zamanlı işler. Süreler saniye cinsinden (gerçek zaman).
// who: işi yapan kişi, once: günde bir kez, night: gece de yapılabilir (yalnız yağmur suyu)
// Her tayfanın günde en az bir işi olmalı; biri bitince diğeri verilebilir.
const fit = (s, id) => s.crew[id].health >= 25;
export const FUEL_DAY = 3.5;   // jeneratörün bir günde yaktığı mazot (%); depoda bu kadar yoksa çalıştırılamaz
export const JOBS = {
  // Rıza (başmakinist)
  gen: {
    who: 'riza', at: 'engine gen', dur: 5 * 60, icon: 'u',
    avail: s => s.gen === 'off' && s.res.u >= FUEL_DAY,
    done: () => ({ m: 4, gen: 'on' })
  },
  maint: {
    who: 'riza', at: 'engine bench', dur: 8 * 60, icon: 'gear', once: true,
    avail: s => fit(s, 'riza'),
    done: (s, r) => ({ h: 3, mo: { riza: 3 }, hp: { riza: -1 } })
  },
  water: {
    who: 'riza', at: 'engine evap', dur: 8 * 60, icon: 'w', once: true,
    // Tatlı su yapıcı: kendi küçük pompasıyla deniz suyundan içme suyu üretir, biraz yakıt yer
    // Sökülürse (s2_heater) Rıza 12 günde yedek parçayla yeniden toparlar
    avail: s => { if (s.flags?.noWatermaker && s.wmBroke == null) s.wmBroke = s.day;
      return s.res.u > 0.5 && (s.wmBroke == null || s.day - s.wmBroke > 12) && fit(s, 'riza'); },
    done: (s, r) => ({ w: 6 + Math.floor(r() * 4), u: -0.5 })
  },
  // Hamdi (lostromo)
  clean: {
    who: 'hamdi', at: 'hold floor', dur: 10 * 60, icon: 'hold', once: true,
    avail: s => fit(s, 'hamdi'),
    done: (s, r) => {   // temizlik deterjan ve çamaşır suyu harcar; bitmişse iş pek fayda etmez
      const sp = s.supplies || {}, ok = (sp.detergent || 0) > 0.2 || (sp.bleach || 0) > 0.2;
      if (s.supplies) { s.supplies.detergent = Math.max(0, (sp.detergent || 0) - 0.4); s.supplies.bleach = Math.max(0, (sp.bleach || 0) - 0.35); s.supplies.sponge = Math.max(0, (sp.sponge || 0) - 0.5); }
      return ok ? { m: 3, hp: { all: 1 }, mo: { levan: 2, deniz: 2 } } : { m: 1, hp: { hamdi: -1 } };
    }
  },
  paint: {
    who: 'hamdi', at: 'deck paint', dur: 9 * 60, icon: 'h', once: true,
    avail: s => s.weather !== 'rain' && fit(s, 'hamdi'),   // yağmurda yapılmaz
    done: (s, r) => ({ h: 4, mo: { hamdi: 3 }, hp: { hamdi: -1 } })
  },
  // Yaşar (aşçı)
  cook: {
    who: 'yasar', at: 'mess stove', dur: 8 * 60, icon: 'bowl', once: true,
    avail: s => fit(s, 'yasar'),
    done: (s, r) => ({ m: 4, hp: { all: 1 }, mo: { yasar: 2 } })
  },
  bread: {
    who: 'yasar', at: 'mess counter', dur: 8 * 60, icon: 'f', once: true,
    avail: s => fit(s, 'yasar') && (s.pantry?.flour || 0) > 0.5,
    done: (s, r) => ({ m: 3, mo: { all: 1 } })
  },
  // Levan (gemici)
  fish: {
    who: 'levan', at: 'deck stern', dur: 12 * 60, icon: 'f', once: true,
    avail: s => fit(s, 'levan'),
    // Kış yaklaştıkça balık azalır (31. günden sonra %80, 81. günden sonra %65); tamir edilmiş olta %40 fazla getirir
    done: (s, r) => { const k = (s.day <= 30 ? 1 : s.day <= 80 ? 0.8 : s.day <= 140 ? 0.65 : 0.55) * (s.netFixed ? 1.4 : 1); s.netFixed = false;
      return { f: Math.round((3 + Math.floor(r() * 4)) * k * 10) / 10, fKind: 'fish', hp: { levan: -2 } }; }
  },
  net: {
    who: 'levan', at: 'deck net', dur: 7 * 60, icon: 'crew', once: true,
    avail: s => fit(s, 'levan'),
    done: (s, r) => { s.netFixed = true; return { mo: { levan: 2 } }; }
  },
  // Deniz (2. zabit)
  rain: {
    who: 'deniz', at: 'deck hatch', dur: 8 * 60, icon: 'w', night: true,
    // Yalnız yağmur yağarken; gece de (kaptan Deniz'i uyandırır)
    avail: s => s.weather === 'rain' && fit(s, 'deniz') && s.rainTag !== s.day + s.phase,
    done: (s, r) => { s.rainTag = s.day + s.phase; return { w: 12 + Math.floor(r() * 9) + (s.fc?.day === s.day ? 4 : 0), hp: { deniz: -1 } }; }   // yağmur günü tanklara ciddi su girer
  },
  radio: {
    who: 'deniz', at: 'bridge radio', dur: 8 * 60, icon: 'chat', once: true,
    avail: s => fit(s, 'deniz'),
    done: (s, r) => { const x = r(); return x < 0.3 ? { m: 3 } : x < 0.5 ? { f: 2, fKind: 'cans' } : { t: { deniz: 2 } }; }
  },
  watch: {
    who: 'deniz', at: 'bridge wheel', dur: 8 * 60, icon: 'wheel', once: true,
    avail: s => fit(s, 'deniz'),
    done: (s, r) => ({ h: 2, mo: { deniz: 1 } })
  },
  // Nehir (1. zabit)
  chart: {
    who: 'nehir', at: 'bridge chart', dur: 7 * 60, icon: 'map', once: true,
    avail: s => fit(s, 'nehir'),
    done: (s, r) => ({ h: 1, mo: { nehir: 2 } })
  },
  sound: {
    who: 'nehir', at: 'deck sound', dur: 8 * 60, icon: 'h', once: true,
    avail: s => fit(s, 'nehir'),
    done: (s, r) => ({ h: 2, mo: { nehir: 1 } })
  },
  // Tarık (gemici)
  wash: {
    who: 'tarik', at: 'deck wash', dur: 8 * 60, icon: 'clean', once: true,
    avail: s => s.weather !== 'rain' && fit(s, 'tarik'),   // yağmurda yapılmaz
    done: (s, r) => ({ h: 1.5, m: 1, hp: { tarik: -1 } })
  },
  dishes: {
    who: 'tarik', at: 'mess sink', dur: 6 * 60, icon: 'bowl', once: true,
    avail: s => fit(s, 'tarik'),
    done: (s, r) => ({ hp: { all: 1 }, mo: { yasar: 1 } })
  },
  // ---------- Dönüşümlü işler: her gün panoya bir kısmı çıkar (rollBoard) ----------
  bilge: { who: 'riza', at: 'engine bilge', dur: 8 * 60, icon: 'w', once: true, avail: s => fit(s, 'riza'), done: () => ({ h: 1.5, hp: { riza: -1 } }) },
  fuel: { who: 'riza', at: 'engine bench', dur: 7 * 60, icon: 'u', once: true, avail: s => fit(s, 'riza') && s.res.u > 1, done: () => ({ u: 1, h: 1, mo: { riza: 1 } }) },
  chain: { who: 'hamdi', at: 'deck chain', dur: 9 * 60, icon: 'deck', once: true, avail: s => fit(s, 'hamdi'), done: () => ({ h: 1.5, mo: { hamdi: 2 }, hp: { hamdi: -1 } }) },
  grease: { who: 'hamdi', at: 'deck grease', dur: 7 * 60, icon: 'gear', once: true, avail: s => fit(s, 'hamdi'), done: () => ({ h: 1, mo: { hamdi: 3 } }) },
  pantry: { who: 'yasar', at: 'mess counter', dur: 6 * 60, icon: 'log', once: true, avail: s => fit(s, 'yasar'), done: () => ({ f: 0.5, fKind: 'lentil', t: { yasar: 1 } }) },   // çürümeden ayrılan erzak
  tea: { who: 'yasar', at: 'mess counter', dur: 5 * 60, icon: 'bowl', once: true, avail: s => fit(s, 'yasar') && (s.pantry?.tea || 0) > 0.1, done: s => { s.pantry.tea = Math.max(0, s.pantry.tea - 0.08); return { mo: { all: 1 } }; } },
  peel: { who: 'yasar', at: 'mess counter', dur: 7 * 60, icon: 'f', once: true, avail: s => fit(s, 'yasar') && ((s.pantry?.potato || 0) + (s.pantry?.onion || 0)) > 0.3, done: () => ({ m: 2, hp: { all: 0.3 } }) },
  knives: { who: 'yasar', at: 'mess counter', dur: 5 * 60, icon: 'gear', once: true, avail: s => fit(s, 'yasar'), done: () => ({ m: 1, mo: { yasar: 3 } }) },
  rope: { who: 'levan', at: 'deck net', dur: 8 * 60, icon: 'crew', once: true, avail: s => fit(s, 'levan'), done: () => ({ h: 1, mo: { levan: 3 } }) },
  bucket: { who: 'levan', at: 'deck net', dur: 7 * 60, icon: 'w', once: true, avail: s => fit(s, 'levan'), done: () => ({ w: 1, mo: { levan: 1 } }) },
  antenna: { who: 'deniz', at: 'deck antenna', dur: 8 * 60, icon: 'chat', once: true, avail: s => fit(s, 'deniz') && s.weather !== 'rain', done: () => ({ m: 2, t: { deniz: 1 } }) },
  lamp: { who: 'deniz', at: 'bridge wheel', dur: 6 * 60, icon: 'sun', once: true, avail: s => fit(s, 'deniz'), done: () => ({ h: 1, mo: { deniz: 3 } }) },
  log: { who: 'nehir', at: 'bridge chart', dur: 7 * 60, icon: 'log', once: true, avail: s => fit(s, 'nehir'), done: () => ({ t: { nehir: 2 }, m: 1 }) },
  meds: { who: 'nehir', at: 'bridge chart', dur: 7 * 60, icon: 'health', once: true, avail: s => fit(s, 'nehir'), done: () => ({ hp: { all: 0.4 }, t: { nehir: 1 } }) },
  laundry: { who: 'tarik', at: 'deck wash', dur: 8 * 60, icon: 'clean', once: true, avail: s => fit(s, 'tarik') && s.weather !== 'rain', done: s => { if (s.supplies) s.supplies.detergent = Math.max(0, (s.supplies.detergent || 0) - 0.2); return { mo: { all: 1 } }; } },
  ext: { who: 'tarik', at: 'deck wash', dur: 6 * 60, icon: 'check', once: true, avail: s => fit(s, 'tarik'), done: () => ({ h: 1, mo: { tarik: 1 } }) },
  // ---------- Duruma bağlı acil işler: yalnız gerektiğinde çıkar; wedge ve lash yapılmazsa ertesi gün gövde yıpranır ----------
  wedge: { who: 'tarik', at: 'hold wedge', dur: 8 * 60, icon: 'h', once: true, urgent: true, need: s => (s.res.h < 55 && s.day - (s.jobLast?.wedge ?? -9) >= 4) || s.leakDay === s.day || s.leakDay === s.day - 1, avail: s => fit(s, 'tarik'), done: s => { s.leakDay = -9; return { h: 4, hp: { tarik: -2 }, t: { all: 1 } }; } },
  lash: { who: 'hamdi', at: 'deck lash', dur: 8 * 60, icon: 'hold', once: true, urgent: true, need: s => s.day === 180 || s.day === 181 || (s.fc?.day === s.day + 1 && s.fc.sea === 'storm'), avail: s => fit(s, 'hamdi'), done: () => ({ h: 2, t: { all: 1 }, hp: { hamdi: -1 } }) },
  pallet: { who: 'yasar', at: 'hold pallet', dur: 8 * 60, icon: 'f', once: true, urgent: true, need: s => s.day >= 141 && s.day % 3 === 0, avail: s => fit(s, 'yasar'), done: () => ({ hp: { all: 1.5 }, m: 2 }) },
  search: { who: 'riza', at: 'hold search', dur: 8 * 60, icon: 'target', once: true, urgent: true, need: s => s.day >= 106 && s.day < 136 && s.day % 4 === 2 && !!(s.flags.toldFlap || s.flags.hidFlap) && !s.flags.flapBack, avail: s => fit(s, 'riza'), done: () => ({ h: 1, t: { all: 1 }, mo: { riza: 2 } }) }
};
// Her gün panoda duranlar: hayatta kalma işleri. Öbürleri kişinin havuzundan sırayla gelir; n: günde kaç tanesi
const ALWAYS = ['gen', 'water', 'cook', 'fish', 'rain'];
const POOL = { riza: [1, 'maint', 'bilge', 'fuel'], hamdi: [2, 'clean', 'paint', 'chain', 'grease'], yasar: [1, 'bread', 'tea', 'peel', 'pantry', 'knives'], levan: [1, 'net', 'rope', 'bucket'], deniz: [2, 'radio', 'watch', 'antenna', 'lamp'], nehir: [2, 'chart', 'log', 'meds', 'sound'], tarik: [2, 'wash', 'dishes', 'laundry', 'ext'] };
const FIRST = ['maint', 'clean', 'paint', 'bread', 'net', 'radio', 'watch', 'chart', 'sound', 'wash', 'dishes'];   // 1. gün: rehberin anlattığı temel işler
export function board(s, rnd = Math.random) {
  if (s.board?.day === s.day) return s.board.ids;
  const seen = s.jobSeen = s.jobSeen || {}, last = s.jobLast = s.jobLast || {}, ids = [];
  for (const [who, [n, ...L]] of Object.entries(POOL)) {
    if (s.day === 1) { ids.push(...L.filter(j => FIRST.includes(j))); continue; }
    const ok = L.filter(j => JOBS[j].avail(s) || s.crew[who].health < 25), fresh = ok.filter(j => last[j] !== s.day - 1);   // dün yapılan bugün gelmez
    ids.push(...(fresh.length >= n ? fresh : ok).map(j => [j, (seen[j] || 0) + rnd() * 1.6]).sort((a, b) => a[1] - b[1]).slice(0, n).map(x => x[0]));   // en uzun süredir görünmeyen önce
  }
  for (const j of ids) seen[j] = s.day;
  s.board = { day: s.day, ids }; return ids;
}
export const onBoard = (s, id) => s.testJob === id || ALWAYS.includes(id) || (JOBS[id].urgent ? !!JOBS[id].need(s) : board(s).includes(id));
export const JOB_IDS = Object.keys(JOBS);
