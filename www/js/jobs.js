// Gerçek zamanlı işler. Süreler saniye cinsinden (gerçek zaman).
// who: işi yapan kişi, once: günde bir kez, night: gece de yapılabilir (yalnız yağmur suyu)
// Her tayfanın günde en az bir işi olmalı; biri bitince diğeri verilebilir.
const fit = (s, id) => s.crew[id].health >= 25;
export const JOBS = {
  // Rıza (başmakinist)
  gen: {
    who: 'riza', dur: 5 * 60, icon: 'u',
    avail: s => s.gen === 'off' && s.res.u > 0,
    done: (s, r) => { s.gen = 'on'; return { m: 4 }; }
  },
  maint: {
    who: 'riza', dur: 8 * 60, icon: 'gear', once: true,
    avail: s => fit(s, 'riza'),
    done: (s, r) => ({ h: 3, mo: { riza: 3 }, hp: { riza: -1 } })
  },
  water: {
    who: 'riza', dur: 10 * 60, icon: 'w', once: true,
    // Tatlı su yapıcı: kendi küçük pompasıyla deniz suyundan içme suyu üretir, biraz yakıt yer
    // Sökülürse (s2_heater) Rıza 12 günde yedek parçayla yeniden toparlar
    avail: s => { if (s.flags?.noWatermaker && s.wmBroke == null) s.wmBroke = s.day;
      return s.res.u > 1 && (s.wmBroke == null || s.day - s.wmBroke > 12) && fit(s, 'riza'); },
    done: (s, r) => ({ w: 5 + Math.floor(r() * 3), u: -1 })
  },
  // Hamdi (lostromo)
  clean: {
    who: 'hamdi', dur: 15 * 60, icon: 'hold', once: true,
    avail: s => fit(s, 'hamdi'),
    done: (s, r) => ({ m: 3, mo: { levan: 2, deniz: 2 }, hp: { hamdi: -1 } })
  },
  paint: {
    who: 'hamdi', dur: 12 * 60, icon: 'h', once: true,
    avail: s => fit(s, 'hamdi'),
    done: (s, r) => ({ h: 4, mo: { hamdi: 3 }, hp: { hamdi: -1 } })
  },
  // Yaşar (aşçı)
  cook: {
    who: 'yasar', dur: 10 * 60, icon: 'bowl', once: true,
    avail: s => fit(s, 'yasar'),
    done: (s, r) => ({ m: 4, hp: { all: 1 }, mo: { yasar: 2 } })
  },
  bread: {
    who: 'yasar', dur: 8 * 60, icon: 'f', once: true,
    avail: s => fit(s, 'yasar') && (s.pantry?.flour || 0) > 0.5,
    done: (s, r) => ({ m: 3, mo: { all: 1 } })
  },
  // Levan (gemici)
  fish: {
    who: 'levan', dur: 20 * 60, icon: 'f', once: true,
    avail: s => fit(s, 'levan'),
    // Kış yaklaştıkça balık azalır (31. günden sonra %80, 81. günden sonra %65); tamir edilmiş olta %40 fazla getirir
    done: (s, r) => { const k = (s.day <= 30 ? 1 : s.day <= 80 ? 0.8 : 0.65) * (s.netFixed ? 1.4 : 1); s.netFixed = false;
      return { f: Math.round((4 + Math.floor(r() * 6)) * k), fKind: 'fish', hp: { levan: -2 } }; }
  },
  net: {
    who: 'levan', dur: 10 * 60, icon: 'crew', once: true,
    avail: s => fit(s, 'levan'),
    done: (s, r) => { s.netFixed = true; return { mo: { levan: 2 } }; }
  },
  // Deniz (2. zabit)
  rain: {
    who: 'deniz', dur: 10 * 60, icon: 'w', night: true,
    // Yalnız yağmur yağarken; gece de (kaptan Deniz'i uyandırır)
    avail: s => s.weather === 'rain' && fit(s, 'deniz') && s.rainTag !== s.day + s.phase,
    done: (s, r) => { s.rainTag = s.day + s.phase; return { w: 5 + Math.floor(r() * 6), hp: { deniz: -1 } }; }
  },
  radio: {
    who: 'deniz', dur: 8 * 60, icon: 'chat', once: true,
    avail: s => fit(s, 'deniz'),
    done: (s, r) => { const x = r(); return x < 0.3 ? { m: 3 } : x < 0.5 ? { f: 2, fKind: 'cans' } : { t: { deniz: 2 } }; }
  },
  watch: {
    who: 'deniz', dur: 10 * 60, icon: 'wheel', once: true,
    avail: s => fit(s, 'deniz'),
    done: (s, r) => ({ h: 2, mo: { deniz: 1 } })
  }
};
export const JOB_IDS = Object.keys(JOBS);
