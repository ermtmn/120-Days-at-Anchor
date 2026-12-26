// Gerçek zamanlı işler. Süreler saniye cinsinden (gerçek zaman).
// who: işi yapan kişi, once: günde bir kez, night: gece de yapılabilir (yalnız yağmur suyu)
// Her tayfanın günde en az bir işi olmalı; biri bitince diğeri verilebilir.
const fit = (s, id) => s.crew[id].health >= 25;
export const FUEL_DAY = 3.5;   // jeneratörün bir günde yaktığı mazot (%); depoda bu kadar yoksa çalıştırılamaz
export const JOBS = {
  // Rıza (başmakinist)
  gen: {
    who: 'riza', dur: 5 * 60, icon: 'u',
    avail: s => s.gen === 'off' && s.res.u >= FUEL_DAY,
    done: () => ({ m: 4, gen: 'on' })
  },
  maint: {
    who: 'riza', dur: 8 * 60, icon: 'gear', once: true,
    avail: s => fit(s, 'riza'),
    done: (s, r) => ({ h: 3, mo: { riza: 3 }, hp: { riza: -1 } })
  },
  water: {
    who: 'riza', dur: 8 * 60, icon: 'w', once: true,
    // Tatlı su yapıcı: kendi küçük pompasıyla deniz suyundan içme suyu üretir, biraz yakıt yer
    // Sökülürse (s2_heater) Rıza 12 günde yedek parçayla yeniden toparlar
    avail: s => { if (s.flags?.noWatermaker && s.wmBroke == null) s.wmBroke = s.day;
      return s.res.u > 0.5 && (s.wmBroke == null || s.day - s.wmBroke > 12) && fit(s, 'riza'); },
    done: (s, r) => ({ w: 6 + Math.floor(r() * 4), u: -0.5 })
  },
  // Hamdi (lostromo)
  clean: {
    who: 'hamdi', dur: 10 * 60, icon: 'hold', once: true,
    avail: s => fit(s, 'hamdi'),
    done: (s, r) => {   // temizlik deterjan ve çamaşır suyu harcar; bitmişse iş pek fayda etmez
      const sp = s.supplies || {}, ok = (sp.detergent || 0) > 0.2 || (sp.bleach || 0) > 0.2;
      if (s.supplies) { s.supplies.detergent = Math.max(0, (sp.detergent || 0) - 0.4); s.supplies.bleach = Math.max(0, (sp.bleach || 0) - 0.35); s.supplies.sponge = Math.max(0, (sp.sponge || 0) - 0.5); }
      return ok ? { m: 3, hp: { all: 1 }, mo: { levan: 2, deniz: 2 } } : { m: 1, hp: { hamdi: -1 } };
    }
  },
  paint: {
    who: 'hamdi', dur: 9 * 60, icon: 'h', once: true,
    avail: s => s.weather !== 'rain' && fit(s, 'hamdi'),   // yağmurda yapılmaz
    done: (s, r) => ({ h: 4, mo: { hamdi: 3 }, hp: { hamdi: -1 } })
  },
  // Yaşar (aşçı)
  cook: {
    who: 'yasar', dur: 8 * 60, icon: 'bowl', once: true,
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
    who: 'levan', dur: 12 * 60, icon: 'f', once: true,
    avail: s => fit(s, 'levan'),
    // Kış yaklaştıkça balık azalır (31. günden sonra %80, 81. günden sonra %65); tamir edilmiş olta %40 fazla getirir
    done: (s, r) => { const k = (s.day <= 30 ? 1 : s.day <= 80 ? 0.8 : s.day <= 140 ? 0.65 : 0.55) * (s.netFixed ? 1.4 : 1); s.netFixed = false;
      return { f: Math.round((3 + Math.floor(r() * 4)) * k * 10) / 10, fKind: 'fish', hp: { levan: -2 } }; }
  },
  net: {
    who: 'levan', dur: 7 * 60, icon: 'crew', once: true,
    avail: s => fit(s, 'levan'),
    done: (s, r) => { s.netFixed = true; return { mo: { levan: 2 } }; }
  },
  // Deniz (2. zabit)
  rain: {
    who: 'deniz', dur: 8 * 60, icon: 'w', night: true,
    // Yalnız yağmur yağarken; gece de (kaptan Deniz'i uyandırır)
    avail: s => s.weather === 'rain' && fit(s, 'deniz') && s.rainTag !== s.day + s.phase,
    done: (s, r) => { s.rainTag = s.day + s.phase; return { w: 12 + Math.floor(r() * 9) + (s.fc?.day === s.day ? 4 : 0), hp: { deniz: -1 } }; }   // yağmur günü tanklara ciddi su girer
  },
  radio: {
    who: 'deniz', dur: 8 * 60, icon: 'chat', once: true,
    avail: s => fit(s, 'deniz'),
    done: (s, r) => { const x = r(); return x < 0.3 ? { m: 3 } : x < 0.5 ? { f: 2, fKind: 'cans' } : { t: { deniz: 2 } }; }
  },
  watch: {
    who: 'deniz', dur: 8 * 60, icon: 'wheel', once: true,
    avail: s => fit(s, 'deniz'),
    done: (s, r) => ({ h: 2, mo: { deniz: 1 } })
  },
  // Nehir (1. zabit)
  chart: {
    who: 'nehir', dur: 7 * 60, icon: 'map', once: true,
    avail: s => fit(s, 'nehir'),
    done: (s, r) => ({ h: 1, mo: { nehir: 2 } })
  },
  sound: {
    who: 'nehir', dur: 8 * 60, icon: 'h', once: true,
    avail: s => fit(s, 'nehir'),
    done: (s, r) => ({ h: 2, mo: { nehir: 1 } })
  },
  // Tarık (gemici)
  wash: {
    who: 'tarik', dur: 8 * 60, icon: 'clean', once: true,
    avail: s => s.weather !== 'rain' && fit(s, 'tarik'),   // yağmurda yapılmaz
    done: (s, r) => ({ h: 1, m: 1, hp: { tarik: -1 } })
  },
  dishes: {
    who: 'tarik', dur: 6 * 60, icon: 'bowl', once: true,
    avail: s => fit(s, 'tarik'),
    done: (s, r) => ({ hp: { all: 1 }, mo: { yasar: 1 } })
  }
};
export const JOB_IDS = Object.keys(JOBS);
