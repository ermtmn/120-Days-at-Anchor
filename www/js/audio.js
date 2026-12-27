// Arka plan müziği ve ortam sesi — Web Audio ile oyun içinde üretilir (dosya ve lisans gerektirmez).
// Melankolik: la minör akor yüzeyi (pad) + seyrek, yankılı piyano notaları.
// Hafif gerilim: derinden nabız ve alçak bir uğultu; gece ve kıtlıkta artar. Arkada dalga sesi ve gemi gıcırtısı.
let ctx = null, master, musicBus, ambBus, verbIn, started = false;
let prefs = { music: true, ambience: true };
let mood = { night: 0, tension: 0.2, rain: 0, gen: 0, loc: 'deck', out: false };   // out: oyuncu güvertede (yağmur yalnız orada duyulur; oda ve menülerde susar)
const timers = new Set();
function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); try { if (ctx) fn(); } catch (e) {} }, ms); timers.add(id); }

// Akorlar: Am(add9) – Fmaj7 – Dm7 – E7sus4 → Am …  (MIDI)
const CHORDS = [[45, 57, 60, 64, 71], [41, 53, 57, 60, 64], [38, 50, 57, 60, 65], [40, 52, 57, 59, 62]];
const MELODY = [69, 72, 74, 76, 79, 81, 84, 64, 67];   // la minör pentatonik (piyano)
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

function impulse(sec = 3.5) {
  const n = ctx.sampleRate * sec, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
  return b;
}
function noiseBuf(sec = 4) {
  const n = ctx.sampleRate * sec, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let last = 0; for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } // kahverengi gürültü
  return b;
}

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  master.connect(comp).connect(ctx.destination);
  const verb = ctx.createConvolver(); verb.buffer = impulse();
  verbIn = ctx.createGain(); verbIn.gain.value = 0.9; verbIn.connect(verb);
  const verbOut = ctx.createGain(); verbOut.gain.value = 0.55; verb.connect(verbOut).connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = prefs.music ? 1 : 0; musicBus.connect(master); musicBus.connect(verbIn);
  ambBus = ctx.createGain(); ambBus.gain.value = prefs.ambience ? 1 : 0; ambBus.connect(master);
  master.gain.setTargetAtTime(0.55, ctx.currentTime, 2.5);
  startSea(); startRain(); startGen(); scheduleChords(); schedulePiano(); schedulePulse(); scheduleCreak(); scheduleGulls(); scheduleChain();
}

// ---------- Akor yüzeyi ----------
function pad(notes, t, dur) {
  const out = ctx.createGain(); out.gain.value = 0;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700 + 500 * (1 - mood.night); lp.Q.value = 0.4;
  out.connect(lp).connect(musicBus);
  for (const m of notes) for (const det of [-6, 5]) {
    const o = ctx.createOscillator(); o.type = m < 50 ? 'triangle' : 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det;
    const g = ctx.createGain(); g.gain.value = m < 50 ? 0.09 : 0.028; o.connect(g).connect(out);
    o.start(t); o.stop(t + dur + 4);
  }
  out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.5, t + 3); out.gain.setValueAtTime(0.5, t + dur - 1); out.gain.linearRampToValueAtTime(0, t + dur + 3.5);
}
function scheduleChords() {
  let i = 0, next = ctx.currentTime + 0.3;
  const step = () => {
    while (next < ctx.currentTime + 4) { pad(CHORDS[i % CHORDS.length], next, 9.5); i++; next += 9.5; }
    later(step, 1500);
  };
  step();
}

// ---------- Seyrek piyano ----------
function piano(m, t, vel) {
  const g = ctx.createGain(); g.gain.value = 0; g.connect(musicBus);
  for (const [mul, type, amp] of [[1, 'triangle', 1], [2, 'sine', 0.35], [3, 'sine', 0.12]]) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = hz(m) * mul;
    const a = ctx.createGain(); a.gain.value = amp; o.connect(a).connect(g); o.start(t); o.stop(t + 6);
  }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11 * vel, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + 5.5);
}
function schedulePiano() {
  let next = ctx.currentTime + 4;
  const step = () => {
    while (next < ctx.currentTime + 4) {
      if (Math.random() < 0.55) {
        const m = MELODY[Math.floor(Math.random() * MELODY.length)] - (mood.night > 0.5 ? 12 : 0);
        piano(m, next, 0.6 + Math.random() * 0.4);
        if (Math.random() < 0.25) piano(m - 5, next + 0.75, 0.5);
      }
      next += 1.5 + Math.random() * 1.5;
    }
    later(step, 700);
  };
  step();
}

// ---------- Gerilim: derinden nabız ----------
function schedulePulse() {
  let next = ctx.currentTime + 6;
  const step = () => {
    while (next < ctx.currentTime + 3) {
      const k = Math.min(1, mood.tension * 0.8 + mood.night * 0.5);
      if (k > 0.15) for (const off of [0, 0.32]) {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(62, next + off); o.frequency.exponentialRampToValueAtTime(38, next + off + 0.35);
        const g = ctx.createGain(); g.gain.setValueAtTime(0, next + off); g.gain.linearRampToValueAtTime(0.22 * k * (off ? 0.6 : 1), next + off + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, next + off + 0.5);
        o.connect(g).connect(musicBus); o.start(next + off); o.stop(next + off + 0.6);
      }
      next += 2.2 - 0.6 * k;
    }
    later(step, 600);
  };
  step();
}

// ---------- Ortam: dalga ve gıcırtı ----------
let seaGain = null;
function startSea() {
  const src = ctx.createBufferSource(); src.buffer = noiseBuf(); src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
  seaGain = ctx.createGain(); seaGain.gain.value = 0.16;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11; const lfoG = ctx.createGain(); lfoG.gain.value = 0.08; lfo.connect(lfoG).connect(seaGain.gain);
  src.connect(lp).connect(seaGain).connect(ambBus); src.start(); lfo.start();
}
// Yağmur: beyaz gürültü (hışırtı) + seyrek damla tıkırtıları; hava yağmurluyken açılır
let rainGain = null;
export const rainLevel = () => mood.out ? mood.rain * 0.13 : 0;
export const rainNow = () => rainGain ? rainGain.gain.value : null;   // sınama için
function startRain() {
  const n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.002 ? 3 : 0.35);
  const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
  rainGain = ctx.createGain(); rainGain.gain.value = rainLevel();
  src.connect(hp).connect(lp).connect(rainGain).connect(ambBus); src.start();
}
function scheduleCreak() {
  const step = () => {
    if (ctx.state === 'running') {
      const t = ctx.currentTime + 0.1, src = ctx.createBufferSource(); src.buffer = noiseBuf(1);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 18; bp.frequency.setValueAtTime(180 + Math.random() * 120, t); bp.frequency.linearRampToValueAtTime(320 + Math.random() * 200, t + 0.9);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.3); g.gain.linearRampToValueAtTime(0, t + 1.0);
      src.connect(bp).connect(g).connect(ambBus); src.start(t); src.stop(t + 1.1);
    }
    later(step, 9000 + Math.random() * 14000);
  };
  later(step, 6000);
}

// ---------- Jeneratör uğultusu ----------
// 50 Hz temel + harmonikler, hafif dalgalanan yük; makine dairesinde yüksek, diğer bölümlerde boğuk ve kısık
let genGain = null, genLP = null;
function startGen() {
  genGain = ctx.createGain(); genGain.gain.value = 0;
  genLP = ctx.createBiquadFilter(); genLP.type = 'lowpass'; genLP.frequency.value = 400;
  for (const [f, a] of [[50, 0.5], [100, 0.35], [150, 0.18], [200, 0.1], [25, 0.25]]) {
    const o = ctx.createOscillator(); o.type = f === 25 ? 'sine' : 'sawtooth'; o.frequency.value = f;
    const g = ctx.createGain(); g.gain.value = a * 0.12; o.connect(g).connect(genLP); o.start();
  }
  const rumble = ctx.createBufferSource(); rumble.buffer = noiseBuf(2); rumble.loop = true;
  const rb = ctx.createBiquadFilter(); rb.type = 'bandpass'; rb.frequency.value = 90; rb.Q.value = 1.5;
  const rg = ctx.createGain(); rg.gain.value = 0.25; rumble.connect(rb).connect(rg).connect(genLP); rumble.start();
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.7; const lg = ctx.createGain(); lg.gain.value = 0.015; lfo.connect(lg).connect(genGain.gain); lfo.start();
  genLP.connect(genGain).connect(ambBus);
  setGen();
}
function setGen() {
  if (!genGain) return;
  const inEngine = mood.loc === 'engine', inside = mood.loc !== 'deck';
  const v = !mood.gen ? 0 : inEngine ? 0.55 : inside ? 0.12 : 0.07;
  genGain.gain.setTargetAtTime(v, ctx.currentTime, 0.6);
  genLP.frequency.setTargetAtTime(inEngine ? 1400 : 320, ctx.currentTime, 0.4);
}
// ---------- Martılar (gündüz, yağmursuz) ----------
function gull(t, vol = 0.12) {
  const n = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const t0 = t + i * (0.22 + Math.random() * 0.08), o = ctx.createOscillator(); o.type = 'sawtooth';
    const f0 = 1500 + Math.random() * 500;
    o.frequency.setValueAtTime(f0 * 0.8, t0); o.frequency.linearRampToValueAtTime(f0 * 1.15, t0 + 0.05); o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t0 + 0.2);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 2;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
    o.connect(bp).connect(g).connect(ambBus); g.connect(verbIn); o.start(t0); o.stop(t0 + 0.22);
  }
}
function scheduleGulls() {
  const step = () => {
    if (ctx.state === 'running' && mood.night < 0.5 && mood.rain < 0.5 && mood.loc === 'deck') gull(ctx.currentTime + 0.1, 0.05 + Math.random() * 0.06);
    later(step, 12000 + Math.random() * 25000);
  };
  later(step, 8000);
}
// ---------- Demir zinciri: seyrek metal tıngırtısı (güvertede) ----------
function clank(t, vol = 0.08) {
  for (const [f, d] of [[620, 0.5], [1310, 0.35], [2240, 0.25]]) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * (0.97 + Math.random() * 0.06);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol * d, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.6 + d);
    o.connect(g).connect(ambBus); g.connect(verbIn); o.start(t); o.stop(t + 1.2);
  }
}
function scheduleChain() {
  const step = () => {
    if (ctx.state === 'running' && mood.loc === 'deck') { const t = ctx.currentTime + 0.1; clank(t, 0.05 + mood.rain * 0.04); if (Math.random() < 0.5) clank(t + 0.18, 0.035); }
    later(step, 15000 + Math.random() * 20000 - mood.rain * 8000);
  };
  later(step, 11000);
}
// ---------- Tek seferlik efektler ----------
// bell: gemi çanı (gün bitince iki vuruş) · ding: iş bitti · reel: olta makarası · splash: balık sudan çıkar
// card: kâğıt hışırtısı · decide: karar · coin: ödül · genStart: jeneratör çalışır
function bell(t, vol = 0.18) {
  for (const [f, d] of [[880, 1], [1760, 0.5], [2640, 0.3], [1318, 0.25]]) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol * d, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 2.4 * d + 0.4);
    o.connect(g).connect(master); g.connect(verbIn); o.start(t); o.stop(t + 3);
  }
}
function noiseHit(t, dur, f, q, vol, type = 'bandpass') {
  const src = ctx.createBufferSource(), n = ctx.sampleRate * dur, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  src.buffer = b; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  src.connect(fl).connect(g).connect(master); src.start(t); return src;
}
export function sfx(name) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + 0.02, fx = prefs.ambience;
  if (name === 'bell') { bell(t); bell(t + 0.55); return; }
  if (name === 'ding') { bell(t, 0.1); return; }
  if (!fx) return;
  if (name === 'reel') { for (let i = 0; i < 18; i++) noiseHit(t + i * 0.055, 0.02, 3800, 6, 0.08); return; }
  if (name === 'splash') { noiseHit(t, 0.5, 900, 0.7, 0.2, 'lowpass'); noiseHit(t + 0.05, 0.3, 2500, 1, 0.08); return; }
  if (name === 'door') { noiseHit(t, 0.14, 420, 1.2, 0.2, 'lowpass'); noiseHit(t + 0.2, 0.09, 1600, 2, 0.06); return; }
  if (name === 'card') { noiseHit(t, 0.14, 3000, 0.8, 0.06, 'highpass'); return; }
  if (name === 'decide') { const o = ctx.createOscillator(); o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.15); const g = ctx.createGain(); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g).connect(master); o.start(t); o.stop(t + 0.25); return; }
  if (name === 'coin') { for (const [f, dt] of [[1320, 0], [1760, 0.08]]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const g = ctx.createGain(); g.gain.setValueAtTime(0.08, t + dt); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.35); o.connect(g).connect(master); o.start(t + dt); o.stop(t + dt + 0.4); } return; }
  if (name === 'genStart') { // marş: hırıltı, öksürme, oturma
    for (let i = 0; i < 3; i++) noiseHit(t + i * 0.35, 0.28, 120, 1.2, 0.25, 'lowpass');
    noiseHit(t + 1.1, 0.6, 180, 1, 0.3, 'lowpass'); return; }
}

// ---------- Dışa açık ----------
// iOS ses çalmak için kullanıcı dokunuşu ister: ilk dokunuşta başlat
export function arm(p) {
  prefs = { ...prefs, ...p };
  if (started) return;
  const go = () => { started = true; init(); if (ctx && ctx.state !== 'running') ctx.resume(); window.removeEventListener('pointerdown', go); window.removeEventListener('touchend', go); };
  window.addEventListener('pointerdown', go); window.addEventListener('touchend', go);
}
export function setPrefs(p) {
  prefs = { ...prefs, ...p };
  if (!ctx) return;
  musicBus.gain.setTargetAtTime(prefs.music ? 1 : 0, ctx.currentTime, 0.4);
  ambBus.gain.setTargetAtTime(prefs.ambience ? 1 : 0, ctx.currentTime, 0.4);
}
// night: 0 gündüz … 1 gece; tension: 0 rahat … 1 kriz
export function setMood(m) {
  mood = { ...mood, ...m };
  if (seaGain && ctx) seaGain.gain.setTargetAtTime(0.14 + mood.night * 0.06 + mood.rain * 0.04, ctx.currentTime, 2);
  if (rainGain && ctx) rainGain.gain.setTargetAtTime(rainLevel(), ctx.currentTime, mood.out ? 0.6 : 0.3);
  if (ctx) setGen();
}
let paused = false;
export function pause() { paused = true; if (ctx && ctx.state === 'running') ctx.suspend(); }
export function resume() { paused = false; if (ctx && started && ctx.state !== 'running') ctx.resume().catch(() => {}); }

// iOS sesi zaman zaman keser: reklam, bildirim, arama, ekran kilidi ya da WebKit'in "interrupted" durumu.
// Bekçi: oyun görünürken bağlam durmuşsa yeniden başlatır; saat ilerlemiyorsa bağlamı baştan kurar. Böylece müzik ve ortam sesi hiç bitmez.
let lastT = -1, stall = 0;
function rebuild() {
  for (const id of timers) clearTimeout(id); timers.clear();
  const old = ctx; ctx = null; seaGain = null; rainGain = null; lastT = -1; stall = 0;
  try { old && old.close(); } catch (e) {}
  init(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
}
function watchdog() {
  if (!started || paused || document.hidden) { lastT = -1; return; }
  if (!ctx) { init(); return; }
  if (ctx.state !== 'running') { ctx.resume().catch(() => {}); stall++; if (stall > 4) rebuild(); return; }
  if (lastT >= 0 && ctx.currentTime - lastT < 0.5) { if (++stall > 2) rebuild(); } else stall = 0;
  lastT = ctx.currentTime;
}
setInterval(watchdog, 2500);
const kick = () => { if (started && ctx && ctx.state !== 'running' && !paused) ctx.resume().catch(() => {}); };
window.addEventListener('pointerdown', kick, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastT = -1; kick(); } });
try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
