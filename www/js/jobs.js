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
    avail: () => true,
    done: (s, r) => ({ f: 3 + Math.floor(r() * 6), fKind: 'fish', hp: { levan: -2 } })
  },
  clean: {
    who: 'hamdi', loc: 'hold', dur: 15 * 60, icon: 'hold', once: true,
    avail: () => true,
    done: (s, r) => ({ m: 3, mo: { levan: 2, deniz: 2 }, hp: { hamdi: -1 } })
  },
  rain: {
    who: 'deniz', loc: 'hatch', dur: 10 * 60, icon: 'w', once: true,
    avail: () => true,
    done: (s, r) => ({ w: 3 + Math.floor(r() * 6), hp: { deniz: -1 } })
  }
};
export const JOB_IDS = Object.keys(JOBS);
