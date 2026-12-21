// Arka plan müziği ve ortam sesi — Web Audio ile oyun içinde üretilir (dosya ve lisans gerektirmez).
// Melankolik: la minör akor yüzeyi (pad) + seyrek, yankılı piyano notaları.
// Hafif gerilim: derinden nabız ve alçak bir uğultu; gece ve kıtlıkta artar. Arkada dalga sesi ve gemi gıcırtısı.
let ctx = null, master, musicBus, ambBus, verbIn, started = false;
let prefs = { music: true, ambience: true };
let mood = { night: 0, tension: 0.2, rain: 0 };
let timers = [];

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
  startSea(); startRain(); scheduleChords(); schedulePiano(); schedulePulse(); scheduleCreak();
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
    timers.push(setTimeout(step, 1500));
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
    timers.push(setTimeout(step, 700));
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
    timers.push(setTimeout(step, 600));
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
function startRain() {
  const n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.002 ? 3 : 0.35);
  const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
  rainGain = ctx.createGain(); rainGain.gain.value = mood.rain * 0.22;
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
    timers.push(setTimeout(step, 9000 + Math.random() * 14000));
  };
  timers.push(setTimeout(step, 6000));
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
  if (rainGain && ctx) rainGain.gain.setTargetAtTime(mood.rain * 0.22, ctx.currentTime, 3);
}
export function pause() { if (ctx && ctx.state === 'running') ctx.suspend(); }
export function resume() { if (ctx && started && ctx.state !== 'running') ctx.resume(); }
