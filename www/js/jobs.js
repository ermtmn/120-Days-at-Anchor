// Gerçek zamanlı işler. Süreler saniye cinsinden (gerçek zaman).
// who: işi yapan kişi, loc: 3D sahnedeki yer, once: günde bir kez
export const JOBS = {
  gen: {
    who: 'riza', loc: 'engine', dur: 5 * 60, icon: 'u',
    avail: s => s.gen === 'off' && s.res.u > 0,
    done: (s, r) => { s.gen = 'on'; return { m: 4 }; }
  },
  fish: {
    who: 'levan', loc: 'stern', dur: 20 * 60, icon: 'f', once: true,
    avail: s => s.crew.levan.health >= 25,
    // Kış yaklaştıkça balık azalır (31. günden sonra %80, 81. günden sonra %65)
    done: (s, r) => ({ f: Math.round((3 + Math.floor(r() * 6)) * (s.day <= 30 ? 1 : s.day <= 80 ? 0.8 : 0.65)), fKind: 'fish', hp: { levan: -2 } })
  },
  clean: {
    who: 'hamdi', loc: 'hold', dur: 15 * 60, icon: 'hold', once: true,
    avail: s => s.crew.hamdi.health >= 25,
    done: (s, r) => ({ m: 3, mo: { levan: 2, deniz: 2 }, hp: { hamdi: -1 } })
  },
  rain: {
    who: 'deniz', loc: 'hatch', dur: 10 * 60, icon: 'w', once: true,
    avail: s => s.crew.deniz.health >= 25,
    done: (s, r) => ({ w: 3 + Math.floor(r() * 6), hp: { deniz: -1 } })
  }
};
export const JOB_IDS = Object.keys(JOBS);
