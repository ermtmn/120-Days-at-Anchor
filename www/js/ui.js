// Dead Anchor — arayüz (yalnızca dikey mobil). Ana ekran 3D gemi; olaylar ve işler sahnenin üstünde.
import * as E from './engine.js';
import * as SO from './social.js';
import * as M from './monet.js';
import { SHIP } from './ship.js';
import * as ST from './stats.js';
import { CARD_BY_ID } from './cards.js';
import { JOBS, JOB_IDS } from './jobs.js';
import { STR, defaultLang } from './i18n.js';
import { NIGHT } from './nights.js';
import { icon } from './icons.js';
import { createScene } from './scene.js';
import * as Audio from './audio.js';
import { sortedCountries, flagEmoji, countryName, defaultFlag, mvName } from './countries.js';

const VERSION = '0.48.2';
const app = document.getElementById('app');
const NATIVE = !!window.Capacitor?.isNativePlatform?.();
// Yalnızca tarayıcıda geliştirme için: ?ts=60 süreleri 60 kat hızlandırır
const TS = NATIVE ? 1 : Math.max(1, Number(new URLSearchParams(location.search).get('ts')) || 1);
const T0 = Date.now();
const now = () => TS === 1 ? Date.now() : T0 + (Date.now() - T0) * TS;

const PREF0 = { haptics: true, music: true, ambience: true, remind: true };
let S = E.load();
M.check().then(() => { if (S && tab === 'settings') render(); });
let lang = S?.lang || defaultLang();
let tab = 'deck';
let sheet = null;            // { type: 'event'|'job', id }
let confirmRestart = false;
let prefs = loadPrefs();
let form = { captain: '', gender: 'm', ship: '', flag: defaultFlag() };
let scene = null, built = false, toastTimer = 0, lastPhase = null;
const T = () => STR[lang];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = sel => app.querySelector(sel);

function loadPrefs() { try { return { ...PREF0, ...(JSON.parse(localStorage.getItem('anchor120.prefs')) || {}) }; } catch (e) { return { ...PREF0 }; } }
function savePrefs() { try { localStorage.setItem('anchor120.prefs', JSON.stringify(prefs)); } catch (e) {} }

// ---------- Yerel eklentiler (iOS) ----------
const plugin = name => { try { return NATIVE ? window.Capacitor.registerPlugin(name) : null; } catch (e) { return null; } };
const Haptics = plugin('Haptics'), Notif = plugin('LocalNotifications');
function haptic(kind = 'light') {
  if (!prefs.haptics) return;
  try { if (Haptics) Haptics.impact({ style: kind === 'medium' ? 'MEDIUM' : 'LIGHT' }); else navigator.vibrate?.(kind === 'medium' ? 20 : 10); } catch (e) {}
}
const NOTIF_ID = Object.fromEntries(JOB_IDS.map((id, i) => [id, 101 + i]));   // her işin kendi bildirimi
async function scheduleJobNotif(j) {
  if (!Notif) return;
  try {
    const p = await Notif.checkPermissions();
    if (p.display !== 'granted') { const r = await Notif.requestPermissions(); if (r.display !== 'granted') return; }
    await Notif.cancel({ notifications: [{ id: NOTIF_ID[j.id] }] });
    await Notif.schedule({ notifications: [{ id: NOTIF_ID[j.id], title: T().notifTitle, body: T().jobDone[j.id], schedule: { at: new Date(j.end), allowWhileIdle: true } }] });
  } catch (e) {}
}
// Kayıt yedeği: iOS yer açmak için tarayıcı deposunu silebilir; 120 günlük oyun kaybolmasın diye dosyaya da yazılır
const FSys = plugin('Filesystem'), BK = { path: 'anchor120-save.json', directory: 'LIBRARY' };
let bkText, bkTimer = 0, bkBusy = Promise.resolve();
function flushBackup() {
  clearTimeout(bkTimer); bkTimer = 0; if (!FSys || bkText === undefined) return; const t = bkText; bkText = undefined;
  bkBusy = bkBusy.then(() => t === null ? FSys.deleteFile(BK) : FSys.writeFile({ ...BK, data: t, encoding: 'utf8' })).catch(() => {});
}
if (FSys) E.onSave(t => { bkText = t; if (t === null) flushBackup(); else if (!bkTimer) bkTimer = setTimeout(flushBackup, 4000); });
async function restoreBackup() {
  if (!FSys || S) return;
  try { const r = await FSys.readFile({ ...BK, encoding: 'utf8' }); if (S || !r?.data) return; S = E.restoreSave(r.data); if (S) { lang = S.lang || lang; render(); } } catch (e) {}
}
// Uzun süre girilmezse nazik hatırlatma: 1, 3 ve 7 gün sonra birer kez (oyuna dönünce silinir, Ayarlar'dan kapatılır)
const REMIND_ID = [201, 202, 203];
async function scheduleReminders() {
  if (!Notif || !prefs.remind || !S || S.phase === 'end') return;
  try {
    if ((await Notif.checkPermissions()).display !== 'granted') return;      // yalnız izin zaten verilmişse; burada izin istenmez
    const t = T(), low = E.onboard(S).slice().sort((a, b) => S.crew[a].trust + S.crew[a].morale - S.crew[b].trust - S.crew[b].morale)[0];
    const who = low ? t.crew[low][0] : '', body = [t.remind1(who, S.day), t.remind2(S.day), t.remind3];
    await Notif.schedule({ notifications: [1, 3, 7].map((d, i) => { const at = new Date(Date.now() + d * 864e5); if (at.getHours() < 10) at.setHours(10, 0); if (at.getHours() > 20) at.setHours(20, 0);
      return { id: REMIND_ID[i], title: t.notifTitle, body: body[i], schedule: { at } }; }) });
  } catch (e) {}
}
async function cancelReminders() { if (Notif) try { await Notif.cancel({ notifications: REMIND_ID.map(id => ({ id })) }); } catch (e) {} }
async function cancelAllNotifs() {
  cancelReminders();
  if (!Notif) return;
  try { await Notif.cancel({ notifications: Object.values(NOTIF_ID).map(id => ({ id })) }); } catch (e) {}
}

function fill(text, pair) {
  const pr = pair || S.pair || {}, nm = id => (id && T().crew[id] ? T().crew[id][0] : '');
  return esc(text).replaceAll('{a}', esc(nm(pr.a))).replaceAll('{b}', esc(nm(pr.b))).replaceAll('{captain}', esc(S.captain)).replaceAll('{ship}', esc(S.ship)).replaceAll('{cargo}', esc(T().cargo[S.cargo]));
}
function fmt(ms) {
  const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
}
function fmtDur(sec) { if (sec < 90) return lang === 'tr' ? `${sec} sn` : `${sec} s`; const m = Math.round(sec / 60); return lang === 'tr' ? `${m} dk` : `${m} min`; }

// ---------- Gelir: reklam, satın alma, geri alma ----------
// Web'de (tarayıcı testi) sahte reklam: 3 sn'lik kart
M.setFakeAd(kind => new Promise(res => {
  const t = T(), el = document.createElement('div'); el.className = 'fakead';
  el.innerHTML = `<div class="fakead-c"><small>${t.adTest}</small><b>${kind === 'rewarded' ? t.adRewarded : t.adInter}</b><i></i><button>${t.close}</button></div>`;
  document.body.appendChild(el); let ok = false; setTimeout(() => { ok = true; el.querySelector('i').textContent = '✓'; }, 3000);
  el.querySelector('button').onclick = () => { el.remove(); res(ok ? 'rewarded' : 'dismissed'); };
}));
async function watchAd(onReward) {
  if (S && E.onboard(S)) {}
  const r = await M.rewarded();
  if (r === 'rewarded') { onReward(); return true; }
  toast(r === 'unavailable' ? T().adNone : T().adSkipped); return false;
}
// Kararı geri al: her karardan hemen önceki durum (oyun başına 3 kez, ödüllü reklamla)
let undoSnap = null, undoUntil = 0;
const UNDO_MAX = 3;
function snapUndo() { undoSnap = JSON.stringify(S); undoUntil = performance.now() + 15000; }
function undoLeft() { return UNDO_MAX - (S?.monet?.undo || 0); }
function renderUndo() {
  let el = document.getElementById('undo');
  const show = S && tab === 'deck' && undoSnap && performance.now() < undoUntil && undoLeft() > 0 && S.phase !== 'end' && !$('#sheet.on');
  if (!show) { if (el) el.remove(); return; }
  if (!el) {
    const host = document.getElementById('dk') || app; host.insertAdjacentHTML('beforeend', `<button id="undo" class="undo"></button>`); el = document.getElementById('undo');
    el.onclick = () => { haptic(); const snap = undoSnap; const used = (S.monet?.undo || 0) + 1;
      watchAd(() => { S = JSON.parse(snap); S.monet = S.monet || {}; S.monet.undo = used; undoSnap = null; E.save(S); if (scene) scene.setState(S); render(); toast(T().undone); }); };
  }
  el.innerHTML = `${icon('undo')}${T().undo} <small>${undoLeft()}</small>`;
}
// Devam et: kötü sona düşülen günün sabahına dön (oyun başına 1 kez)
const MORNING = 'anchor120.morning';
function saveMorning() { try { localStorage.setItem(MORNING, JSON.stringify(S)); } catch (e) {} }
function morningSnap() { try { const v = localStorage.getItem(MORNING); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
const BAD_END = ['mutiny', 'lifeboat', 'blackmarket', 'storm', 'evacuation', 'alone'];
// Tam Sürüm kapısı: 30. günün sonu
function paywallSheet() {
  const t = T();
  return `<div class="sh pay"><div class="shh">${icon('deck')}<b>${t.payTitle}</b><button class="x" data-act="close" aria-label="${t.close}">×</button></div>
    <p>${t.payText}</p>
    <ul class="paylist">${t.payPts.map(x => `<li>${x}</li>`).join('')}</ul>
    <button class="cta" data-act="buy" id="buybtn">${t.buyFull(payPrice || M.FALLBACK_PRICE)}</button>
    <button class="cta ghost" data-act="restore">${t.restore}</button>
    ${M.canTestUnlock() ? `<button class="cta ghost testu" data-act="testunlock">${t.testUnlock}</button>` : ''}</div>`;
}
let payPrice = null;
async function doBuy() {
  const t = T();
  const r = await M.buy(() => new Promise(res => res(confirm(t.fakeBuy(M.FALLBACK_PRICE)))));
  if (r === 'purchased') { toast(t.bought); Audio.sfx('coin'); sheet = null; render(); return; }
  toast(r === 'cancelled' ? t.buyCancelled : r === 'unavailable' ? t.storeNone : t.buyFailed);
}
async function doRestore() { const ok = await M.restore(); toast(ok ? T().restored : T().notOwned); if (ok) { sheet = null; render(); } }

// ---------- Rehber (ilk 3 gün) ----------
// Her adım bir hedef öğeyi parlatır ve yanına balon koyar. Ekranı kilitlemez: oyuncu gösterilen şeye dokunabilir.
// auto: koşul ortadan kalkınca (oyuncu istenen şeyi yaptığında) adım kendiliğinden tamamlanır.
const COACH = [
  { id: 'look', day: 1, auto: false, when: () => tab === 'deck' && S.phase === 'day' && S.report.seen && !sheet, at: () => '#cv', pos: 'mid' },
  { id: 'event', day: 1, auto: true, when: () => tab === 'deck' && S.phase === 'day' && S.report.seen && !sheet && S.events.length > 0, at: () => $('#marks .mk.ev') ? '#marks .mk.ev' : '#endday' },
  { id: 'card', day: 1, auto: true, when: () => tab === 'deck' && sheet?.type === 'event' && S.phase === 'day', at: () => '#sheet .acts', pos: 'above' },
  { id: 'job', day: 1, auto: false, when: () => tab === 'deck' && !sheet && S.phase === 'day' && S.report.seen && !S.events.length, at: () => '#jobpill', pos: 'below' },
  { id: 'pass', day: 1, auto: true, when: () => tab === 'deck' && !sheet && S.phase === 'day' && S.report.seen && E.canAdvance(S) && prefs.tut?.includes('job'), at: () => '#endday', pos: 'above' },
  { id: 'endday', day: 1, auto: true, when: () => tab === 'deck' && !sheet && E.canEndDay(S), at: () => '#endday', pos: 'above' },
  { id: 'evening', day: 1, auto: true, when: () => tab === 'deck' && S.phase === 'evening', at: () => '#sheet', pos: 'above' },
  { id: 'crew', day: 2, auto: true, when: () => tab === 'deck' && S.day >= 2 && S.phase === 'day' && S.report.seen && !sheet, at: () => '[data-tab="crew"]', pos: 'above' },
  { id: 'crewtab', day: 2, auto: false, when: () => tab === 'crew', at: () => '.ccard', pos: 'below' },
  { id: 'hold', day: 2, auto: true, when: () => tab === 'deck' && S.day >= 2 && S.phase === 'day' && S.report.seen && !sheet, at: () => '[data-tab="hold"]', pos: 'above' },
  { id: 'quests', day: 3, auto: true, when: () => tab === 'deck' && S.day >= 3 && S.phase === 'day' && S.report.seen && !sheet, at: () => '[data-tab="log"]', pos: 'above' },
  { id: 'rooms', day: 3, auto: false, when: () => tab === 'deck' && S.day >= 3 && S.phase === 'day' && S.report.seen && !sheet, at: () => '#locbar', pos: 'below' }
];
let coachCur = null;
function coachSeen(id) { prefs.tut = prefs.tut || []; if (!prefs.tut.includes(id)) { prefs.tut.push(id); savePrefs(); } }
function coachCheck() {
  if (!S || S.phase === 'end' || prefs.tutOff) return coachHide();
  const seen = prefs.tut || [];
  // gösterilen adım: oyuncu istenen şeyi yaptıysa tamam say
  if (coachCur) { const st = COACH.find(c => c.id === coachCur); if (st && !st.when()) { if (st.auto) coachSeen(st.id); coachHide(); } }
  const next = COACH.find(c => !seen.includes(c.id) && S.day <= c.day + 2 && c.when());
  if (!next) return coachHide();
  coachShow(next);
}
function coachHide() { coachCur = null; const o = document.getElementById('coach'); if (o) o.remove(); }
function coachShow(st) {
  const sel = st.at(), el = sel && document.querySelector(sel); if (!el) return;
  const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
  const t = T(), [title, body] = t.coach[st.id];
  let o = document.getElementById('coach');
  if (!o || o.dataset.id !== st.id) {
    if (o) o.remove();
    document.body.insertAdjacentHTML('beforeend', `<div id="coach" data-id="${st.id}"><div class="cring"></div><div class="cbub"><b>${title}</b><p>${body}</p>
      <div class="cbtn"><button class="cskip">${t.coachSkip}</button><button class="cok">${t.ok}</button></div></div></div>`);
    o = document.getElementById('coach');
    o.querySelector('.cok').onclick = () => { haptic(); coachSeen(st.id); coachHide(); setTimeout(coachCheck, 50); };
    o.querySelector('.cskip').onclick = () => { haptic(); prefs.tutOff = true; savePrefs(); coachHide(); };
  }
  coachCur = st.id;
  const pad = st.pos === 'mid' ? -40 : 6, ring = o.querySelector('.cring'), bub = o.querySelector('.cbub');
  const ry = st.pos === 'mid' ? r.top + r.height * 0.3 : r.top, rh = st.pos === 'mid' ? r.height * 0.35 : r.height;
  Object.assign(ring.style, { left: r.left - pad + 'px', top: ry - pad + 'px', width: r.width + pad * 2 + 'px', height: rh + pad * 2 + 'px' });
  const vh = window.innerHeight, bh = bub.offsetHeight || 140;
  let top = st.pos === 'above' ? ry - pad - bh - 12 : st.pos === 'mid' ? ry + rh + 20 : ry + rh + pad + 12;
  if (st.pos !== 'above' && top + bh > vh - 90) top = ry - pad - bh - 12;
  const vs = document.querySelector('.vstick'), vr = vs && vs !== el && vs.getBoundingClientRect();   // yürüme düğmesinin üstüne binmez
  if (vr?.width && top + bh > vr.top - 8 && top < vr.bottom) top = Math.min(top, vr.top - bh - 10);
  top = Math.max(60, Math.min(vh - bh - 20, top));
  bub.style.top = top + 'px';
}

// ---------- Ana çizim ----------
function render() {
  document.documentElement.lang = lang;
  if (!S) return introView();
  S.lang = lang;
  E.save(S);
  if (S.phase === 'end') return endView();
  if (!built) build();
  $('#hdr').innerHTML = tab === 'deck' ? headerHtml() : `<div class="ttl">${tabTitle()}</div>`;
  $('#hdr').className = 'hdr' + (tab === 'deck' ? ' over' : ' plain');
  app.classList.toggle('deckmode', tab === 'deck');
  $('#tabbar').innerHTML = tabbarHtml();
  const onDeck = tab === 'deck';
  $('#world').style.display = onDeck ? '' : 'none';
  $('#tabc').style.display = onDeck ? 'none' : '';
  const low = Math.min(...E.RES.map(k => S.res[k])), trust = E.avgTrust(S);
  Audio.setMood({ gen: S.gen === 'on' ? 1 : 0, loc: onDeck && scene ? scene.location : 'deck', out: !!(onDeck && scene && scene.location === 'deck'), rain: S.weather === 'rain' ? 1 : 0, night: S.phase === 'night' ? 1 : S.phase === 'evening' ? 0.6 : 0, tension: Math.max(0.15, Math.min(1, (40 - low) / 30 + (50 - trust) / 40)) });
  if (onDeck) { scene.resume(); scene.resize(); scene.setState(S, { wave: S.events.map(id => CARD_BY_ID[id].speaker) }); renderLocbar(); renderSheet(); }
  else { scene.pause(); $('#tabc').innerHTML = { crew: crewView, hold: holdView, log: logView, settings: settingsView }[tab](); bindTab(); }
  bindTabbar();
  setTimeout(coachCheck, 60);
}

function build() {
  app.className = '';
  app.innerHTML = `<header id="hdr" class="hdr"></header>
    <section class="main game">
      <div id="world"><canvas id="cv"></canvas><div id="loading" class="loading"><div class="spin"></div><span>${T().loading}</span></div><div id="marks"></div><div id="timers" class="timers"></div><nav id="locbar" class="locbar"></nav>
        <button id="endday" class="endday"></button><div id="sheet"></div><div id="toast" class="toast"></div></div>
      <div id="tabc" class="tabc scroll"></div>
    </section><nav id="tabbar" class="tabbar"></nav>`;
  $('#cv').addEventListener('sceneready', () => { const l = $('#loading'); if (l) { l.classList.add('gone'); setTimeout(() => l.remove(), 500); } }, { once: true });
  scene = createScene($('#cv')); bindAim($('#world'));
  $('#cv').addEventListener('fishcatch', e => Audio.sfx(e.detail));
  // 0.17: siyah ekranın asıl nedeni (sis) giderildi; eski geçici seçimi bir kez Yüksek'e döndür
  // 0.20: Yüksek artık kendi ışık hesabımızla (her cihazda çalışır); eski seçim bir kez Yüksek'e döner
  if (prefs.gfxV !== 3) { prefs.gfx = 'high'; prefs.gfxV = 3; savePrefs(); }
  scene.setGfx(prefs.gfx || 'high');
  if (!NATIVE) window.__dbg = { scene, get S() { return S; }, openJob: id => { sheet = { type: 'job', id }; if (JOB_LOC[id][0] === scene.location) scene.focusJob(id); renderSheet(); } };   // yalnız tarayıcıda geliştirme
  built = true;
  $('#endday').onclick = () => {
    const st = edState(); if (!st) return;
    const t = T();
    if (st.act === 'sleep') { haptic('medium'); Audio.sfx('bell'); undoSnap = null;
      // Geçiş reklamı yalnız gece → sabah arasında, dokunuşun hemen ardından: kart açıkken gelip yanlış dokunuşa yol açmasın.
      // Yalnız ücretsiz bölümde, rehber günlerinden sonra, en fazla 3 günde bir
      S.monet = S.monet || {}; const ad = !M.isFull() && S.day > 3 && S.day <= M.FREE_DAYS && S.day - (S.monet.lastInter || 0) >= 3;
      if (ad) S.monet.lastInter = S.day;
      E.sleep(S); render(); if (ad && S.phase !== 'end') M.interstitial(); return; }
    if (st.act === 'event') {
      // Bekleyen ilk olayın bölümüne git ve kartı aç
      haptic(); const id = S.events[0]; goLoc(eventLoc(CARD_BY_ID[id])); sheet = { type: 'event', id }; renderSheet(); { const w = CARD_BY_ID[id].speaker; if (E.CREW.includes(w)) setTimeout(() => scene?.focusCast(w), 60); } return;
    }
    if (st.act === 'advance') {
      haptic(); sheet = { type: 'pass' }; renderSheet(); return;
    }
    if (st.act === 'jobs') { haptic(); toast(t.waitJobs); sheet = { type: 'jobs' }; renderSheet(); return; }
    if (st.act === 'crew') { haptic(); sheet = { type: 'jobs' }; renderSheet(); return; }
    if (S.day >= M.FREE_DAYS && !M.isFull()) { haptic(); sheet = { type: 'pay' }; M.price().then(p => { payPrice = p; if (sheet?.type === 'pay') renderSheet(); }); renderSheet(); return; }
    haptic('medium'); Audio.sfx('bell'); sheet = null; undoSnap = null; E.endDay(S); render();
  };
  requestAnimationFrame(loop);
}
function destroy() { if (scene) scene.dispose(); scene = null; built = false; lastPhase = null; }

// Konuşmacı → sahnedeki yer ve bölüm
const LOCS = ['deck', 'corridor', 'bridge', 'captain', 'mess', 'engine', 'hold'];   // kamaralar kaldırıldı (mürettebat geceleri orada uyur)
const LOC_ICON = { cabin_riza: 'bed', cabin_hamdi: 'bed', cabin_yasar: 'bed', cabin_levan: 'bed', cabin_deniz: 'bed', cabin_nehir: 'bed', cabin_tarik: 'bed', deck: 'deck', corridor: 'door', bridge: 'wheel', captain: 'cap', cabins: 'bed', mess: 'bowl', engine: 'gear', hold: 'hold' };
const JOB_LOC = Object.fromEntries(Object.entries(JOBS).map(([k, d]) => [k, d.at.split(' ')]));
function anchorKey(speaker) {
  if (E.CREW.includes(speaker)) return speaker;
  return { agent: 'radio', radio: 'radio', captain: 'desk', deck: 'hatch' }[speaker] || 'radio';
}
// Genel olay (belli bir kişiye bağlı değil) nerede geçiyor: metin salonu anlatıyorsa salon, yoksa güverte
const placeOf = c => NIGHT[c.id]?.loc || (/[Ss]alon/.test(c.text.tr) ? 'mess' : 'deck');
function eventLoc(c) {
  if (E.CREW.includes(c.speaker)) return scene.locOfCrew(c.speaker);
  return { agent: 'bridge', radio: 'bridge', captain: 'captain', deck: placeOf(c) }[c.speaker] || 'bridge';
}
function glInfo() { try { return scene ? scene.gpu : ''; } catch (e) { return ''; } }
function goLoc(k, auto = false) {
  if (scene.location === k) return; scene.setLocation(k); Audio.setMood({ loc: k, out: k === 'deck' }); $('#marks').innerHTML = ''; renderLocbar(); if (auto) return;   // olay götürdüyse gezme görevi sayılmaz
  const before = E.claimable(S); E.visit(S, k); E.save(S);
  if (E.claimable(S) > before) { $('#tabbar').innerHTML = tabbarHtml(); bindTabbar(); const qn = T().quests[[...S.quests.daily].find(q => q.prog && E.QUESTS[q.id].metric === 'v_' + k)?.id]; if (qn) toast('✓ ' + qn); }
}
function renderLocbar() {
  const bar = $('#locbar'); if (!bar || !S) return;
  const t = T(), cur = scene.location === 'hold2' ? 'hold' : scene.location;
  const evAt = new Set(S.phase === 'day' ? S.events.map(id => eventLoc(CARD_BY_ID[id])) : []);
  for (const j of S.jobs) evAt.add('job:' + JOB_LOC[j.id][0]);
  bar.innerHTML = LOCS.map(k => `<button data-loc="${k}" class="${k === cur ? 'on' : ''}">${icon(LOC_ICON[k])}<span>${k === 'captain' ? t.capShort : k === 'bridge' ? t.brShort : t.locs[k]}</span>${evAt.has(k) ? '<i class="dot2">!</i>' : evAt.has('job:' + k) ? '<i class="dot3"></i>' : ''}</button>`).join('');
  bar.querySelectorAll('[data-loc]').forEach(b => b.onclick = () => { haptic(); sheet = null; goLoc(b.dataset.loc); renderSheet(); });
  bar.querySelector('.on')?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
}

// ---------- Döngü: işaretler + sayaçlar ----------
let lastTick = 0;
function loop() {
  if (!built) return;
  requestAnimationFrame(loop);
  if (!S || S.phase === 'end' || tab !== 'deck') return;
  const t = now();
  if (t - lastTick > 500) {
    lastTick = t; coachCheck(); renderUndo(); if (tab === 'deck') updateEndday();
    const done = E.tick(S, t);
    for (const j of S.jobs) if (j.queued) { j.queued = false; scheduleJobNotif(j); }   // sıradaki emir başladı
    if (done.length) {
      for (const d of done) toast(T().jobDone[d.id]);
      Audio.sfx(done.some(d => d.id === 'gen') ? 'genStart' : 'ding');
      haptic('medium'); render();
    }
  }
  drawMarks(t);
}

// Şu an iş verilebilecek kişiler: başka işte olmayan ve yapılacak işi kalan
const crewJobs = id => JOB_IDS.filter(j => JOBS[j].who === id).sort((a, b) => !!JOBS[b].urgent - !!JOBS[a].urgent);   // acil iş en üstte
const urgentJob = id => JOB_IDS.find(j => JOBS[j].urgent && (!id || JOBS[j].who === id) && ['ready', 'busy'].includes(E.jobState(S, j)));
const idleCrew = () => E.onboard(S).filter(id => crewJobs(id).some(j => E.jobState(S, j) === 'ready'));
function drawMarks(t) {
  { const w = $('#world'); if (w && (w.scrollLeft || w.scrollTop)) w.scrollLeft = w.scrollTop = 0; }   // iOS taşmadan kaydırmışsa geri al
  if (!prefs.walkHint && S && S.phase !== 'end') { prefs.walkHint = 1; savePrefs(); setTimeout(() => toast(T().walkHint), 1800); }
  const box = $('#marks'); if (!box) return;
  const items = [];
  if (S.phase === 'day') {
    for (const id of S.events) {
      const c = CARD_BY_ID[id];
      if (eventLoc(c) !== scene.location) continue;
      items.push({ key: 'ev-' + id, html: '!', cls: 'mk ev', at: c.speaker === 'deck' && placeOf(c) === 'mess' ? 'table' : anchorKey(c.speaker), data: `data-ev="${id}"` });
    }
  }
  // Koridor: kapıların üstünde isim düğmeleri; dokununca o bölüme gidilir (merdivenler kat değiştirir)
  if (scene.location === 'corridor') {
    const t = T();
    for (const [k, d] of scene.doorsHere()) {
      const st = d.to === 'up' || d.to === 'down', cab = d.to.startsWith('cabin_') ? d.to.slice(6) : null;
      const name = st ? (d.to === 'up' ? t.floorUp : t.floorDown) : cab ? t.crew[cab][0] : t.locs[d.to];
      const ic = st ? 'stairs' : cab ? 'bed' : LOC_ICON[d.to] || 'door';
      // merdivenler ekranda sabit, büyük düğmeler (kamera nereye bakarsa baksın görünür): aşağı solda, yukarı sağda
      items.push({ key: 'door-' + k, html: `${icon(ic)}<span>${name}</span>`, cls: 'mk door' + (st ? ' stairs' : ''), at: 'door_' + k, data: `data-door="${d.to}"`,
        fixed: st ? (d.to === 'up' ? 'right' : 'left') : null });
    }
  }
  // Güverte: yürüme (birinci şahıs) ile kuşbakışı arasında geçiş
  if (scene.location === 'deck') { const w = scene.deckWalk; items.push({ key: 'view', html: icon(w ? 'map' : 'walk'), cls: 'mk viewbtn', fixed: 'right', data: 'data-view="1"' }); }
  // Ambar: iki ambar var; altta 1. / 2. ambar seçici
  if (scene.location === 'hold' || scene.location === 'hold2') for (const [k, n] of [['hold', 1], ['hold2', 2]])
    items.push({ key: 'hsel' + n, html: `<span>${T().holdNo(n)}</span>`, cls: 'mk hsel' + (scene.location === k ? ' on' : ''), fixed: 'h' + n, data: `data-hsel="${k}"` });
  // Odalarda kapının üstünde "Koridor" düğmesi: basınca odanın bulunduğu koridor katına çıkılır
  { const ex = scene.exitHere && scene.exitHere(); if (ex) items.push({ key: 'exit', html: `${icon('door')}<span>${T().locs.corridor}</span>`, cls: 'mk door stairs', at: 'door_exit', fixed: 'left', data: `data-exit="${ex.floor}"` }); }
  // İşler: süre kutuları ve iş ikonları yerine tek düğme; dokununca bütün işlerin listesi açılır
  const tb = $('#timers');
  if (tb) {
    const n = S.jobs.length, f = S.phase === 'day' ? idleCrew().length : 0, done = !n && !f, T1 = T(), key = [n, f, S.phase, lang].join();
    tb.classList.toggle('off', S.phase !== 'day' && !n);
    if (tb.dataset.k !== key) { tb.dataset.k = key; tb.innerHTML = `<button class="jobpill" id="jobpill">${icon(done ? 'check' : 'target')}${done ? `<span>${T1.jobsDone}</span>` : `${n ? `<span>${T1.jobsOn(n)}</span>` : ''}${n && f ? '<i></i>' : ''}${f ? `<u>${T1.jobsFree(f)}</u>` : ''}`}</button>`;
      bindMark(tb.firstElementChild); }
    document.querySelectorAll('#sheet [data-rem]').forEach(e => { const j = S.jobs.find(x => x.id === e.dataset.rem), v = j ? fmt(E.remaining(j, t)) : '0:00'; if (e.textContent !== v) e.textContent = v; });
  }
  // Var olan düğümleri koru, yalnızca konum ve metni güncelle (dokunma kaybolmasın)
  const seen = new Set(), doors = [], near = [];
  for (const it of items) {
    seen.add(it.key);
    let el = box.querySelector(`[data-k="${it.key}"]`);
    if (!el) {
      box.insertAdjacentHTML('beforeend', `<button data-k="${it.key}" ${it.data} class="${it.cls}">${it.html}</button>`);
      el = box.lastElementChild; el._h = it.html;
      bindMark(el);
    } else {
      // içerik yalnız gerçekten değişince yazılır: her karede yeniden yazmak dokunuşu yutuyordu (birkaç kez basmak gerekiyordu)
      if (el._c !== it.cls) { el._c = it.cls; el.className = it.cls; }
      if (el._h !== it.html) { el.innerHTML = it.html; el._h = it.html; }
    }
    if (it.fixed) { const W2 = box.clientWidth || innerWidth, H2 = box.clientHeight || innerHeight; el.style.visibility = '';
      if (it.fixed === 'h1' || it.fixed === 'h2') { const w2 = it.fixed === 'h2' ? 0 : (box.querySelector('[data-k="hsel2"]')?.offsetWidth || 120) + 8; el.style.transform = `translate(${W2 - 16 - w2}px, ${H2 - 96}px) translate(-100%, -100%)`; continue; }   // sağ altta yan yana
      el.style.transform = it.fixed === 'right' ? `translate(${W2 - 16}px, ${H2 - 96}px) translate(-100%, -100%)` : `translate(16px, ${H2 - (scene.fpActive ? 132 : 96)}px) translate(0, -100%)`; continue; }   // solda joystick varsa onun üstünde
    const p = scene.anchorOf(it.at);
    if (!p) { el.style.visibility = 'hidden'; continue; }
    if (it.key.startsWith('ev-') || it.key.startsWith('job-')) { near.push({ el, p, it }); continue; }
    el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
    el.style.visibility = p.behind ? 'hidden' : '';
    if (!p.behind && it.cls.includes('door')) doors.push({ el, x: p.x, y: p.y, d: p.d });
  }
  placeMarks(near, box);
  // Kapı etiketleri çakışmasın: yakındaki kapının etiketi kalır, arkasında kalan uzak etiket gizlenir (yaklaşınca görünür)
  doors.sort((a, b) => a.d - b.d); const placed = [];
  for (const o of doors) { const w = o.el.offsetWidth || 90, h = o.el.offsetHeight || 34, r = { l: o.x - w / 2 - 3, r: o.x + w / 2 + 3, t: o.y - h - 2, b: o.y + 2 };
    if (placed.some(q => r.l < q.r && r.r > q.l && r.t < q.b && r.b > q.t)) { o.el.style.visibility = 'hidden'; continue; } placed.push(r); }
  for (const el of [...box.children]) if (!seen.has(el.dataset.k)) el.remove();
}

// Olay ve iş işaretleri her zaman dokunulabilir: görüş dışındakiler, hangi yana dönülecekse o kenarda okla bekler;
// üst şeridin ve alttaki düğmelerin altında kalmaz, üst üste binmez.
function placeMarks(list, box) {
  const W2 = box.clientWidth || innerWidth, H2 = box.clientHeight || innerHeight, bar = $('#locbar'), wt = box.getBoundingClientRect().top;
  const top = (bar ? bar.getBoundingClientRect().bottom - wt : 120) + 46, tm = $('#timers'), topR = tm && tm.childElementCount ? tm.getBoundingClientRect().bottom - wt + 46 : top, bot = H2 - 236, tmL = tm && tm.childElementCount ? tm.getBoundingClientRect().left - box.getBoundingClientRect().left - 24 : W2 - 130;
  const put = [], tags = scene.tagRects(), hitTag = (x, y) => tags.find(q => Math.abs(q.x - x) < q.w + 22 && y > q.y - q.h - 1 && y - 42 < q.y + q.h + 1), edge = { '-1': top + 60, 1: Math.max(topR, top + 60) };
  // önce yapılabilecek işler ve olaylar yer bulur; yapılmışlar boş yer kalırsa görünür
  const isAct = it => /\b(ev|ready|running)\b/.test(it.cls), clash = (x, y) => put.some(q => Math.abs(q.x - x) < 42 && Math.abs(q.y - y) < 41);
  list.sort((a, b) => isAct(b.it) - isAct(a.it) || a.p.d - b.p.d);
  for (const { el, p, it } of list) {
    const act = it.cls.includes('ev') || it.cls.includes('ready') || it.cls.includes('running');   // yapılmış/meşgul işler kenarda yer tutmaz
    let { x, y } = p; const out = p.behind || x < 14 || x > W2 - 14;
    if (out && !act) { el.style.visibility = 'hidden'; continue; }
    const sd = p.behind ? p.side : x < W2 / 2 ? -1 : 1;
    if (out) { x = sd < 0 ? 30 : W2 - 30; y = edge[sd]; for (let k = 0, q; k < 4 && (q = hitTag(x, y)); k++) y = q.y + q.h + 45; edge[sd] = y + 48; }
    else { x = Math.max(26, Math.min(W2 - 26, x)); y = Math.max(x > tmL ? topR : top, Math.min(bot, y));
      for (let k = 0; k < 6; k++) { const q = put.find(q => Math.abs(q.x - x) < 42 && Math.abs(q.y - y) < 40); if (!q) break; y = q.y + 42; }
      for (let k = 0, q; k < 5 && (q = hitTag(x, y)); k++) { const u = q.y - q.h - 3; y = u - 42 > top - 46 && !put.some(o => Math.abs(o.x - x) < 42 && Math.abs(o.y - u) < 40) && !hitTag(x, u) ? u : q.y + q.h + 45; } }
    if (clash(x, y) || y > bot || y < top) {   // sıkışık ekran: çakışmayan en yakın boş yer aranır (önce isimleri de örtmeyen)
      let best = null, bd = 1e9; for (const tagOk of [false, true]) { for (let cx = 30; cx <= W2 - 26; cx += 22) for (let cy = cx > tmL ? topR : top; cy <= bot; cy += 14) { const d = Math.hypot(cx - x, (cy - y) * 0.8); if (d < bd && !clash(cx, cy) && (tagOk || !hitTag(cx, cy))) { bd = d; best = [cx, cy]; } } if (best) break; }
      if (best) [x, y] = best; else if (!act) { el.style.visibility = 'hidden'; continue; } }
    put.push({ x, y }); el.classList.toggle('edgeL', out && sd < 0); el.classList.toggle('edgeR', out && sd > 0);
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`; el.style.visibility = '';
    const H = el._hs || (el._hs = []), now = performance.now(), l = H[H.length - 1]; if (!l || Math.hypot(l.x - x, l.y - y) > 3) { if (l) l.end = now; H.push({ x, y, t: now, end: 0 }); if (H.length > 24) H.shift(); }
  }
}
// İşaret, kişi yürüdükçe yer değiştirir: parmak yolda iken yerinden kayan işaret, son 0,35 sn içinde o noktadaysa dokunuş yine ona sayılır.
function aimedMark(x, y) {
  const b = $('#marks').getBoundingClientRect(), now = performance.now(); let best = null, bd = 24; const d0 = (h, t) => h.t <= t && (!h.end || h.end >= t);   // parmağın yola çıktığı an orada olan öncelikli
  for (const el of document.querySelectorAll('#marks .mk.ev, #marks .mk.job')) for (const h of el._hs || []) { if (h.end && now - h.end > 350) continue; const d = Math.hypot(b.left + h.x - x, b.top + h.y - 19 - y) + (d0(h, now - 180) ? 0 : 12); if (d < bd) { bd = d; best = el; } }
  return best;
}
function bindAim(w) {
  let a = null;
  w.addEventListener('touchstart', e => { a = null; const p = e.changedTouches[0], t = e.target.closest('.mk, .tmr') || e.target; if (e.touches.length > 1 || !(t.id === 'cv' || t.matches('.mk.ev, .mk.job, .tmr'))) return; const m = aimedMark(p.clientX, p.clientY); if (m && m !== t) a = { m, x: p.clientX, y: p.clientY }; }, { capture: true, passive: true });
  w.addEventListener('touchend', e => { const p = e.changedTouches[0], q = a; a = null; if (!q || !q.m.isConnected || Math.hypot(p.clientX - q.x, p.clientY - q.y) > 14) return; e.preventDefault(); e.stopPropagation(); onMark(q.m); }, { capture: true });
  w.addEventListener('touchcancel', () => { a = null; }, { capture: true });
}

// İşaretler kamerayla birlikte kayar: parmak kalkana kadar işaret yerinden oynarsa tarayıcı tıklamayı düşürür.
// Bu yüzden dokunuş, başladığı işarete sayılır (parmak kaymadıysa); preventDefault ikinci tıklamayı önler.
function bindMark(el) {
  let x0 = 0, y0 = 0, on = false;
  el.addEventListener('touchstart', e => { const p = e.changedTouches[0]; x0 = p.clientX; y0 = p.clientY; on = e.touches.length === 1; }, { passive: true });
  el.addEventListener('touchcancel', () => { on = false; });
  el.addEventListener('touchend', e => { const p = e.changedTouches[0]; if (!on || Math.hypot(p.clientX - x0, p.clientY - y0) > 14) return; on = false; e.preventDefault(); onMark(el); });
  el.onclick = () => onMark(el);
}
function onMark(el) {
  if (el.id === 'jobpill') { haptic(); sheet = sheet?.type === 'jobs' ? null : { type: 'jobs' }; renderSheet(); return; }
  if (el.dataset.view) { haptic(); scene.setDeckWalk(!scene.deckWalk); const k = el.dataset.k; el.remove(); return; }
  if (el.dataset.hsel) { haptic(); Audio.sfx('door'); sheet = null; goLoc(el.dataset.hsel); renderSheet(); return; }
  if (el.dataset.exit != null) {
    haptic(); Audio.sfx('door'); sheet = null; const f = +el.dataset.exit; goLoc('corridor'); scene.setFloor(f); $('#marks').innerHTML = ''; renderSheet(); toast(T().floorName[f]); return;
  }
  if (el.dataset.door) {
    haptic(); const to = el.dataset.door;
    if (to === 'up' || to === 'down') { scene.setFloor(scene.floor + (to === 'up' ? 1 : -1)); $('#marks').innerHTML = ''; Audio.sfx('door'); toast(T().floorName[scene.floor]); return; }
    sheet = null; Audio.sfx('door'); goLoc(to); renderSheet(); return;
  }
  haptic(); if (el.dataset.ev) Audio.sfx('card');
  if (el.dataset.ev) sheet = { type: 'event', id: el.dataset.ev };
  else if (el.dataset.job) { sheet = { type: 'job', id: el.dataset.job }; if (JOB_LOC[el.dataset.job][0] === scene.location) scene.focusJob(el.dataset.job); }
  renderSheet();
}

function toast(msg) {
  const el = $('#toast'); if (!el) return;
  el.textContent = msg; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2600);
}

// ---------- Alt paneller (sahnenin üstünde) ----------
function renderSheet() {
  const box = $('#sheet'), t = T();
  let html = '';
  // Evre değişince ilgili bölüme geç: akşam salon, gece kamaralar, sabah güverte
  if (S.phase !== lastPhase) { lastPhase = S.phase; const N = S.phase === 'night' && NIGHT[S.nightCard];   // gece olayı nerede geçiyorsa sahne orada açılır
    goLoc(N ? N.loc : { evening: 'mess', night: 'deck', day: 'deck' }[S.phase] || 'deck', !!N); if (N?.loc === 'corridor') { scene.setFloor(1); renderLocbar(); }  setTimeout(() => scene?.focusCast(), 60); }
  if (S.phase === 'evening') html = eveningSheet();
  else if (S.phase === 'night') html = S.nightCard ? cardSheet(CARD_BY_ID[S.nightCard], true) : '';
  else if (!S.report.seen) html = reportSheet();
  else if (sheet?.type === 'event' && S.events.includes(sheet.id)) html = cardSheet(CARD_BY_ID[sheet.id], false);
  else if (sheet?.type === 'jobs') html = jobsSheet();
  else if (sheet?.type === 'who') html = whoSheet(sheet.id);
  else if (sheet?.type === 'job') html = jobSheet(sheet.id);
  else if (sheet?.type === 'pay') html = paywallSheet();
  else if (sheet?.type === 'pass' && E.canAdvance(S)) html = passSheet();
  else if (sheet?.type === 'passed') html = passedSheet(sheet.r);
  else sheet = null;
  box.innerHTML = html;
  box.className = html ? 'on' : '';
  setTimeout(coachCheck, 60);
  // Günü bitir butonu
  updateEndday(!!html);
  bindSheet();
}

// Alttaki ana düğme: olay → zamanı ilerlet → (engel nedeni) → akşam yemeği; gece: sabahı bekle
const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function edState() {
  const t = T();
  if (S.phase === 'night') {
    if (S.nightCard) return null;
    if (E.running(S)) return { cls: 'wait off', html: `${icon('clock')}${t.jobsRunning(fmt(Math.max(...S.jobs.map(j => E.remaining(j, now())))))}`, act: 'jobs' };
    return { cls: 'night', html: `${icon('sun')}${t.sleepBtn}`, act: 'sleep' };
  }
  if (S.phase !== 'day') return null;
  if (S.events.length) return { cls: 'wait', html: `<b class="exc">!</b>${t.eventsWaiting(S.events.length)}`, act: 'event' };
  if ((S.clock ?? E.DAY_START) < E.EVENING_AT) return { cls: '', html: `${icon('clock')}${t.advance}<small>${hhmm(S.clock ?? E.DAY_START)}</small>`, act: 'advance' };
  const b = E.endBlock(S);
  if (b === 'jobs') return { cls: 'wait off', html: `${icon('clock')}${t.jobsRunning(fmt(Math.max(...S.jobs.map(j => E.remaining(j, now())))))}`, act: 'jobs' };
  if (b === 'crew') return { cls: 'wait', html: `${icon('crew')}${t.needJobs(((l) => l.length > 2 ? `${l[0]} +${l.length - 1}` : l.join(', '))(E.idleCrew(S).map(id => t.crew[id][0])))}`, act: 'crew' };
  return { cls: '', html: `${icon('bowl')}${t.supper}`, act: 'evening' };
}
function updateEndday(sheetOpen) {
  const ed = $('#endday'); if (!ed || !S) return;
  const open = sheetOpen ?? !!$('#sheet.on');
  const st = open ? null : edState();
  if (!st) { ed.style.display = 'none'; return; }
  ed.style.display = '';
  const cls = 'endday ' + st.cls;
  if (ed.className !== cls) ed.className = cls;
  if (ed.dataset.h !== st.html) { ed.dataset.h = st.html; ed.innerHTML = st.html; }
  ed.dataset.act = st.act;
}

function reportSheet() {
  const t = T(), r = S.report;
  const chips = r.delta ? E.RES.filter(k => r.delta[k]).map(k =>
    `<span class="chip ${r.delta[k] < 0 ? 'neg' : 'pos'}">${icon(k)}${r.delta[k] > 0 ? '+' : ''}${r.delta[k]}</span>`).join('') : '';
  const left = (r.left || []).map(id => `<p><b>${t.leftShip(t.crew[id][0])}</b></p>`).join('');
  return `<div class="sh"><div class="shh">${icon(S.weather === 'rain' ? 'rain' : S.weather === 'cloudy' ? 'cloud' : 'sun')}<b>${t.morning}</b><span>${t.day} ${S.day}</span></div>
    <p>${t.news[r.news]}</p>${S.day > 1 && t.seaNote[S.sea || 'calm'] ? `<p class="seanote ${S.sea}">${icon('wave')}${t.seaNote[S.sea || 'calm']}</p>` : ''}${left}${grumbleHtml(r.grumble)}${chips ? `<div class="chips">${chips}</div>` : ''}
    <button class="cta" data-act="report">${t.ok}</button></div>`;
}

function memLine(m, who) {
  const t = T(), o = m.o && t.crew[m.o] ? t.crew[m.o][0] : '';
  return t.memSay[m.k](o, t.agoTxt(m.ago ?? 0));
}
function grumbleHtml(g) {
  if (!g || !S.crew[g.id]) return '';
  const t = T();
  return `<div class="grumble"><img src="img/crew/${g.id}.jpg" alt="" onerror="this.remove()"><div><small>${t.grumble(t.crew[g.id][0])}</small><p>${esc(memLine(g))}</p></div></div>`;
}
function speakerInfo(c) {
  const t = T();
  if (t.crew[c.speaker]) return t.crew[c.speaker];
  if (c.speaker === 'captain') return [S.captain, t.speakers.captain];
  if (c.speaker === 'deck') return [t.locs[placeOf(c)], ''];
  return [t.speakers[c.speaker] || '', ''];
}
function cardSheet(c, night) {
  const [who, role] = speakerInfo(c);
  return `<div class="sh card2 ${night ? 'nightc' : ''}">
    <div class="who"><b>${esc(who[0] || '?')}${E.CREW.includes(c.speaker) ? `<img class="ph" src="img/crew/${c.speaker}.jpg" alt="" onerror="this.remove()">` : ''}</b><div><strong>${esc(who)}</strong><small>${esc(role)}</small></div>
      ${night ? '' : `<button class="x" data-act="close" aria-label="${T().close}">×</button>`}</div>
    <p class="txt">${fill(c.text[lang])}</p>
    <div class="acts">${['left', 'right'].map(sd => { const ok = E.canPay(S, c, sd); return `<button data-side="${sd}" data-id="${c.id}" ${ok ? '' : 'disabled'}>${fill(c[sd].label[lang])}${ok ? '' : `<small>${T().noCash}</small>`}${c[sd].fx.leave ? `<small class="warn">${T().willLeave(c[sd].fx.leave.map(id => T().crew[id][0]).join(', '))}</small>` : c[sd].fx.end ? `<small class="warn">${T().willEnd}</small>` : ''}</button>`; }).join('')}</div></div>`;
}

// İşler listesi: boştakiler üstte ("İş ver"), çalışanların kalan süresi sağda
const facing = (id, p) => { const c = 2 * Math.PI * 20; return `<span class="fc ${p == null ? 'idle' : ''}"><b>${T().crew[id][0][0]}</b><img src="img/crew/${id}.jpg" alt="" onerror="this.remove()"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20"/>${p == null ? '' : `<circle class="pr" cx="22" cy="22" r="20" stroke-dasharray="${c * p} ${c}"/>`}</svg></span>`; };
const jobPart = j => Math.max(0.02, Math.min(1, 1 - E.remaining(j, now()) / Math.max(1, j.end - j.start)));
function jobsSheet() {
  const t = T(), free = idleCrew(), rows = E.onboard(S).map(id => ({ id, j: S.jobs.find(x => JOBS[x.id].who === id), f: free.includes(id) }));
  rows.sort((a, b) => !!(b.f && urgentJob(b.id)) - !!(a.f && urgentJob(a.id)) || b.f - a.f || !!b.j - !!a.j || (a.j && b.j ? a.j.end - b.j.end : 0));
  const loc = (k) => k === 'captain' ? t.capShort : k === 'bridge' ? t.brShort : t.locs[k];
  return `<div class="sh jobs"><div class="shh"><b>${t.jobsTitle}</b><button class="x" data-act="close" aria-label="${t.close}">×</button></div>${rows.map(({ id, j, f }) =>
    `<button class="jrow" ${j ? `data-openjob="${j.id}"` : `data-who="${id}"`}>${facing(id, j ? jobPart(j) : f ? null : 1)}<span class="jt"><b>${t.crew[id][0]}</b><small>${j ? `${t.jobs[j.id][0]} · ${loc(JOB_LOC[j.id][0])}` : f ? (urgentJob(id) ? `<i class="urg">${t.urgent}</i> ${t.jobs[urgentJob(id)][0]}` : t.jobIdle) : S.crew[id].health < 25 ? t.jobSick : t.jobRest}</small></span>${j ? `<em data-rem="${j.id}">${fmt(E.remaining(j, now()))}</em>` : f ? `<span class="give">${t.jobGive}</span>` : `<span class="okd">${icon('check')}</span>`}</button>`).join('')}</div>`;
}
// Bir kişinin yapabileceği işler
function whoSheet(id) {
  const t = T(), run = S.jobs.find(x => JOBS[x.id].who === id), L = crewJobs(id).map(j => [j, E.jobState(S, j)]).filter(([, st]) => st !== 'unavailable');
  return `<div class="sh jobs"><div class="shh"><button class="bk" data-act="joblist" aria-label="${t.jobsTitle}">${icon('back')}</button>${facing(id, run ? jobPart(run) : null)}<b>${t.crew[id][0]}<small>${t.crew[id][1]}</small></b><button class="x" data-act="close" aria-label="${t.close}">×</button></div>${L.map(([j, st]) =>
    `<div class="jopt ${st}">${icon(JOBS[j].icon)}<span class="jt"><b>${JOBS[j].urgent ? `<i class="urg">${t.urgent}</i> ` : ''}${t.jobs[j][0]}</b><small>${t.jobs[j][1]}</small><small class="du">${fmtDur(E.jobDur(S, j))}</small></span>${st === 'ready' ? `<button class="give" data-startjob="${j}">${t.jobStart}</button>` : `<span class="st">${t.state[st] || t.state.busy}</span>`}</div>`).join('') || `<p class="muted">${t.jobRest}</p>`}</div>`;
}
function jobSheet(id) {
  const t = T(), def = JOBS[id], st = E.jobState(S, id), run = S.jobs.find(j => j.id === id);
  const [name, desc] = t.jobs[id], [who] = t.crew[def.who];
  let foot;
  if (run) {
    foot = `<div class="timer" id="jobtimer" data-rem="${id}">${fmt(E.remaining(run, now()))}</div>
      ${JOB_LOC[id][0] !== scene.location || !sheet.seen ? `<button class="cta ghost" data-act="seejob">${t.jobSee(who)}</button>` : ''}
      <div class="acts one"><button data-act="boost" class="adbtn" ${run.boosted ? 'disabled' : ''}>${icon('play')}<span><b>${t.boost[0]}</b><small>${t.boost[1]}</small></span></button></div>`;
  } else if (st === 'ready') foot = `<button class="cta" data-act="start" data-id="${id}">${t.start2} · ${fmtDur(E.jobDur(S, id))}</button>`;
  else foot = `<p class="muted">${t.state[st] || ''}</p>`;
  return `<div class="sh"><div class="shh">${icon(def.icon)}<b>${name}</b><button class="x" data-act="close" aria-label="${t.close}">×</button></div>
    <p>${desc}</p>
    <div class="chips"><span class="chip">${icon('crew')}${who}</span><span class="chip">${icon('sun')}${fmtDur(E.jobDur(S, id))}</span></div>${foot}</div>`;
}

// "Ne yapalım?": kaptan vaktini neye harcar (engine.js passTime)
const PASS_ICON = { sit: 'bowl', walk: 'walk', radio: 'chat' };
function passSheet() {
  const t = T(), P = t.pass, hint = a => { const h = E.passHint(S, a), nm = (h.who || []).map(id => t.crew[id][0]); return h.k === 'walk' ? P.hint.walk(h.n) : h.k === 'wx' ? P.hint.wx(h.wx) : P.hint[h.k](...nm); };
  return `<div class="sh"><div class="shh">${icon('clock')}<b>${P.title}</b><small>${hhmm(S.clock ?? E.DAY_START)}</small><button class="x" data-act="close" aria-label="${t.close}">×</button></div>
    <div class="ration pass">${E.PASS.map(a => `<button data-pass="${a}"><span class="ico">${icon(PASS_ICON[a])}</span><span class="pt"><b>${P[a]}</b><span>${hint(a)}</span>${E.passCount(S, a) ? `<span class="ag">${P.again}</span>` : ''}</span><em>${P.dur}</em></button>`).join('')}</div></div>`;
}
function passFx(f) {
  const out = [], chip = (v, h) => out.push(`<span class="fx ${v < 0 ? 'neg' : 'pos'}">${h}</span>`), sg = v => v < 0 ? '−' : '+';
  for (const k of ['f', 'u', 'w']) if (f[k]) chip(f[k], rewardText({ [k]: Math.abs(f[k]), fKind: f.fKind || 'rice' }).replace('</svg>', '</svg>' + sg(f[k])));
  if (f.sup) for (const [id, q] of Object.entries(f.sup)) chip(1, rewardText({ sup: { [id]: q } }).replace('</svg>', '</svg>+'));
  if (f.h) chip(f.h, `${icon('h')}${sg(f.h)}${Math.abs(f.h)}`);
  for (const [k, ic] of [['t', 'trust'], ['mo', 'm']]) if (Math.abs(f[k]) >= 0.05) chip(f[k], `${icon(ic)}${sg(f[k])}${Math.round(Math.abs(f[k]) * 10) / 10}`);
  return out.join('');
}
function passedSheet(r) {
  const t = T(), P = t.pass, nm = r.who.map(id => t.crew[id][0]), ev = r.ev && S.events.includes(r.ev);
  return `<div class="sh"><div class="shh">${icon(PASS_ICON[r.act])}<b>${P[r.act]}</b><small>${P.took(Math.floor(r.mins / 60), r.mins % 60, hhmm(S.clock))}</small></div>
    <p class="txt">${P.out[r.key](P.and(nm), ...nm)}</p><div class="fxs pfx">${passFx(r.show)}</div>
    <button class="cta" data-act="${ev ? 'passev' : 'close'}">${ev ? P.look : P.cont}</button></div>`;
}
function doPass(act) {
  const r = E.passTime(S, act); if (!r) return; E.save(S); haptic('medium'); Audio.sfx('decide');
  const j = r.loc === 'job' && S.jobs.find(x => JOBS[x.id].who === r.who[0]), loc = j ? JOB_LOC[j.id][0] : r.loc === 'job' ? 'deck' : r.loc;
  if (r.loc === 'mess') scene.gather(r.who);
  goLoc(loc, true); sheet = { type: 'passed', r }; render();
  setTimeout(() => { if (sheet?.type !== 'passed') return; if (j) scene.focusJob(j.id); else if (r.loc === 'mess') scene.focusCast(r.who); }, 60);
}

function eveningSheet() {
  const t = T(), ic = { equal: 'bowl', half: 'f', workers: 'crew' };
  return `<div class="sh"><div class="shh">${icon('moon')}<b>${t.eveningTitle}</b></div><p class="muted">${t.eveningText}</p>
    <div class="ration">${['equal', 'half', 'workers'].map(m =>
      `<button data-m="${m}"><span class="ico">${icon(ic[m])}</span><span><b>${t[m][0]}</b><span>${t[m][1]}</span></span></button>`).join('')}</div></div>`;
}

function bindSheet() {
  const box = $('#sheet');
  box.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
    const a = b.dataset.act; haptic();
    if (a === 'report') { S.report.seen = true; E.save(S); saveMorning(); if (S.day >= 4) M.startAds(); }
    if (a === 'buy') { doBuy(); return; }
    if (a === 'restore') { doRestore(); return; }
    if (a === 'testunlock') { M.testUnlock(); toast(T().bought); sheet = null; render(); return; }
    if (a === 'close') sheet = null;
    if (a === 'joblist') sheet = { type: 'jobs' };
    if (a === 'passev') { sheet = null; render(); $('#endday').onclick(); return; }
    if (a === 'seejob') { goLoc(JOB_LOC[sheet.id][0]); scene.focusJob(sheet.id); sheet.seen = 1; }
    if (a === 'start') { const j = E.startJob(S, sheet.id, now()); if (j) { scheduleJobNotif(j); sheet = null; haptic('medium'); } }
    if (a === 'rush') {
      const r = E.rush(S, sheet.id, now());
      if (r?.accident) toast(T().accident(T().crew[JOBS[sheet.id].who][0]));
      const j = S.jobs.find(x => x.id === sheet.id); if (j) scheduleJobNotif(j);
    }
    if (a === 'boost') { const id = sheet.id; watchAd(() => { E.boost(S, id, now()); const j = S.jobs.find(x => x.id === id); if (j) scheduleJobNotif(j); E.save(S); render(); }); return; }
    render();
  });
  box.querySelectorAll('[data-pass]').forEach(b => b.onclick = () => doPass(b.dataset.pass));
  box.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { haptic(); sheet = { type: 'who', id: b.dataset.who }; renderSheet(); });
  box.querySelectorAll('[data-openjob]').forEach(b => b.onclick = () => { haptic(); sheet = { type: 'job', id: b.dataset.openjob }; renderSheet(); });
  box.querySelectorAll('[data-startjob]').forEach(b => b.onclick = () => { const j = E.startJob(S, b.dataset.startjob, now()); if (j) { scheduleJobNotif(j); haptic('medium'); sheet = idleCrew().length ? { type: 'jobs' } : null; } render(); });
  box.querySelectorAll('[data-side]').forEach(b => b.onclick = () => {
    haptic('medium');
    Audio.sfx('decide');

    if (S.phase === 'night') E.chooseNight(S, b.dataset.side);
    else { E.resolveEvent(S, sheet.id, b.dataset.side, now()); for (const j of S.jobs) scheduleJobNotif(j); sheet = null; }
    render();
  });
  box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { haptic('medium'); E.evening(S, b.dataset.m); render(); });
  const tm = box.querySelector('#jobtimer');
  if (tm) {
    const id = sheet.id;
    const upd = () => { const j = S.jobs.find(x => x.id === id); if (!j || !box.contains(tm)) return; tm.textContent = fmt(E.remaining(j, now())); requestAnimationFrame(upd); };
    upd();
  }
}

// ---------- Üst bilgi ve sekmeler ----------
function ring(v) {
  const r = 19, c = 2 * Math.PI * r, col = v < 25 ? 'var(--bad)' : v < 50 ? 'var(--warn)' : 'var(--ok)';
  return `<svg class="ring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="${r}" fill="none" stroke="#1b2e40" stroke-width="3.5"/>
    <circle cx="22" cy="22" r="${r}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${c * v / 100} ${c}"/></svg>`;
}
function headerHtml() {
  const t = T(), night = S.phase !== 'day';
  const res = E.RES.map(k => {
    const v = Math.round(S.res[k]);
    return `<div class="rc ${v < 25 ? 'low' : v < 50 ? 'mid' : ''}" data-k="${k}" aria-label="${t.res[k]} ${v}">${icon(k)}<div class="mb"><i style="width:${v}%"></i></div></div>`;
  }).join('');
  const crew = E.CREW.map(id => {
    const p = S.crew[id], [name] = t.crew[id];
    return `<div class="cf ${p.onboard ? '' : 'gone'}" data-c="${id}"><div class="av">${ring(p.onboard ? p.trust : 0)}<b>${name[0]}</b></div><span class="nm">${name}</span></div>`;
  }).join('');
  return `<div class="hrow"><div class="ship">${flagEmoji(SHIP.flag)} ${esc(SHIP.name)}<small>IMO ${SHIP.imo} · ${SHIP.port}</small></div>
      <div class="daypill">${icon(S.weather === 'rain' ? 'rain' : S.weather === 'cloudy' ? 'cloud' : night ? 'moon' : 'sun')}${S.day}<span>/${E.FULL_DAYS}</span><em>${hhmm(S.clock ?? E.DAY_START)}</em></div></div>
`;
}
function tabTitle() { const t = T(); return { crew: t.crewTitle, hold: t.holdTitle, log: t.logTitle, settings: t.settingsTitle }[tab]; }
function tabbarHtml() {
  const t = T();
  const lowRes = E.RES.some(k => S.res[k] < 25);
  const lowTrust = E.onboard(S).some(id => S.crew[id].trust < 25);
  const items = [['deck', 'deck', S.events.length > 0 && tab !== 'deck'], ['crew', 'crew', lowTrust], ['hold', 'f', lowRes], ['log', 'target', E.claimable(S) > 0], ['settings', 'settings']];
  return items.map(([id, ic, badge]) =>
    `<button data-tab="${id}" class="${tab === id ? 'on' : ''}" aria-label="${t.tabs[id]}">${icon(ic)}${t.tabs[id]}${badge ? '<i class="badge"></i>' : ''}</button>`).join('');
}
function bindTabbar() {
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    if (tab === b.dataset.tab) return;
    tab = b.dataset.tab; confirmRestart = false; haptic(); render(); $('#tabc').scrollTop = 0;   // yeni sekme hep baştan açılsın
  });
}

function meter(ic, v) {
  const col = v < 25 ? 'var(--bad)' : v < 50 ? 'var(--warn)' : 'var(--ok)';
  return `<div class="meter">${icon(ic)}<div class="mb"><i style="width:${v}%;background:${col}"></i></div><em>${Math.round(v)}</em></div>`;
}
// ---------- Mürettebat: kartlar + birebir konuşma ----------
let crewOpen = null, talkOpen = null, talkRes = null;
function fxChips(fx) {
  const out = [];
  if (fx.f) out.push([`f`, fx.f]);
  for (const [k, ic] of [['t', 'trust'], ['mo', 'm'], ['hp', 'health']]) if (fx[k]) for (const v of Object.values(fx[k])) out.push([ic, v]);
  return out.map(([ic, v]) => `<span class="fx ${v < 0 ? 'neg' : 'pos'}">${icon(ic)}${v > 0 ? '+' : ''}${Math.round(v * 10) / 10}</span>`).join('');
}
function statBar(ic, label, v) {
  const col = v < 25 ? 'var(--bad)' : v < 50 ? 'var(--warn)' : 'var(--ok)';
  return `<div class="sbar">${icon(ic)}<span>${label}</span><div class="mb"><i style="width:${v}%;background:${col}"></i></div><em>${Math.round(v)}</em></div>`;
}
function crewView() {
  const t = T();
  const cards = E.CREW.map(id => {
    const p = S.crew[id], [name, role] = t.crew[id];
    const ph = `<img class="ph" src="img/crew/${id}.jpg" alt="" onerror="this.remove()">`;
    if (!p.onboard) return `<div class="ccard gone"><div class="cph"><b>${name[0]}</b>${ph}</div><div class="grow"><strong>${name}</strong><small>${role} · ${t.leftTag}</small></div></div>`;
    const md = E.mood(p), job = S.jobs.find(j => JOBS[j.id].who === id);
    const loc = scene ? t.locs[scene.locOfCrew(id)] || '' : '';
    const where = job ? `${t.jobs[job.id][0]} · ${fmt(E.remaining(job, now()))}` : loc;
    const need = p.health < 40 ? 'health' : p.trust < 40 ? 'trust' : p.morale < 40 ? 'morale' : 'none';
    const can = E.canTalk(S, id), open = crewOpen === id;
    const res = talkRes && talkRes.id === id ? talkRes : null;
    const reply = res ? (res.mem ? memLine({ ...res.mem, ago: S.day - res.mem.d }) : res.ctx && t.ctxLines[res.ctx.k] ? (t.ctxWho[res.ctx.k]?.[id] ? () => t.ctxWho[res.ctx.k][id] : t.ctxLines[res.ctx.k][E.CREW.indexOf(id) % 2])(res.ctx.o ? t.crew[res.ctx.o][0] : '') : res.topic === 'scold' && res.fair === false ? t.scoldUnfair[id][Math.min(1, Math.max(0, (res.unfairN || 1) - 1))] : t.replies[id][res.topic][res.warm && (res.topic !== 'ask' || ['hopeful', 'tired'].includes(res.mood)) ? 0 : 1]) : '';
    const names = l => l.length ? l.map(o => t.crew[o][0]).join(', ') : '';
    const good = E.CREW.filter(o => o !== id && S.crew[o].onboard && SO.rel(S, id, o) >= SO.FRIEND);
    const bad = E.CREW.filter(o => o !== id && S.crew[o].onboard && SO.rel(S, id, o) <= -15);
    const relHtml = (good.length || bad.length) ? `<div class="rels">${good.length ? `<span class="rg">${t.relGood}: <b>${names(good)}</b></span>` : ''}${bad.length ? `<span class="rb">${t.relBad}: <b>${names(bad)}</b></span>` : ''}</div>` : '';
    const mems = []; for (const m of [...(S.mem?.[id] || [])].reverse()) { if (S.day - m.d > 14 || mems.some(x => x.k === m.k && x.o === m.o)) continue; mems.push(m); if (mems.length >= 3) break; }
    const memHtml = mems.length ? `<div class="mems"><h4>${t.memTitle}</h4>${mems.map(m => { const v = t.memShort[m.k], o = m.o && t.crew[m.o] ? t.crew[m.o][0] : ''; return `<p class="${SO.isBad(m) ? 'bad' : 'good'}"><span>${t.agoTxt(S.day - m.d)}</span>${esc(typeof v === 'function' ? v(o) : v)}</p>`; }).join('')}</div>` : '';
    const topics = talkOpen === id ? `<div class="topics">${E.TALK_TOPICS.map(tp => {
        const fx = E.shownFx(S, id, E.talkPreview(S, id, tp)), dis = tp === 'share' && S.res.f < 2;
        const f = tp === 'scold' ? E.faultOf(S, id) : null, sub = tp === 'scold' ? (f ? t.scoldHasWhy(t.scoldWhy[f.why] || '') : t.scoldNoWhy) : t.topics[tp][1];
        return `<button class="topic${tp === 'scold' && !f ? ' unfair' : ''}" data-topic="${tp}" data-who="${id}" ${dis ? 'disabled' : ''}><b>${t.topics[tp][0]}</b><small>${sub}</small><span class="fxs">${fxChips(fx)}</span></button>`;
      }).join('')}</div>` : '';
    const talkBtn = can === 'ok' ? `<button class="talkb" data-talk="${id}">${icon('chat')}${t.talkBtn}</button>`
      : `<span class="talkd">${can === 'talked' ? t.talkDone : t.talkNight}</span>`;
    return `<div class="ccard ${open ? 'open' : ''} md-${md}" data-open="${id}">
      <div class="ctop"><div class="cph">${ring(p.trust)}<b>${name[0]}</b>${ph}</div>
        <div class="grow"><strong>${name}</strong><small>${role}</small>
          <div class="cmeta"><span class="mood">${t.moods[md]}</span><span class="where">${icon('pin')}${esc(where)}</span></div></div></div>
      <div class="sbars">${statBar('trust', t.trust, p.trust)}${statBar('m', t.morale, p.morale)}${statBar('health', t.health, p.health)}</div>
      ${relHtml}
      ${open ? `${memHtml}<p class="bio">${t.bios[id]}</p><ul class="help">${['trust', 'morale', 'health'].map(k => `<li>${icon(k === 'morale' ? 'm' : k)}${t.statHelp[k]}</li>`).join('')}</ul>` : ''}
      ${res ? `<div class="reply"><div class="rph">${ph}<b>${name[0]}</b></div><div><p>${reply}</p><span class="fxs">${fxChips(res.fx)}</span></div></div>` : ''}
      <div class="cfoot"><span class="need">${t.needL}: <b>${t.needs[need]}</b></span>${talkBtn}</div>
      ${topics}
    </div>`;
  }).join('');
  return `<p class="crewhint">${t.crewHint}</p>${cards}`;
}
function holdView() {
  const t = T(), P = S.pantry || {}, Sp = S.supplies || {}, n = E.onboard(S).length + 1, prev = S.pantryPrev || {}, prevS = S.suppliesPrev || {};
  const fmtQ = (v, u) => (u === 'pcs' || u === 'roll' ? Math.round(v) : v < 10 ? (Math.round(v * 10) / 10).toLocaleString(lang) : Math.round(v).toLocaleString(lang)) + ' ' + t.units[u];
  const MAX = { fish: 25, potato: 30, onion: 12, eggs: 60, rice: 40, pasta: 35, flour: 30, bulgur: 20, lentil: 20, beans: 15, chickpea: 12, cans: 70, cheese: 8, olives: 6, paste: 5, oil: 8, sugar: 6, tea: 5, salt: 5 };
  // bir günde ne kadar azaldı (dün sabaha göre) ve bu hızla kaç gün yeter
  const rate = (now, was) => was != null && was > now ? was - now : 0;
  const line = (id, v, max, unit, was) => {
    const pct = Math.min(100, v / max * 100), r = rate(v, was), days = r > 0 ? Math.floor(v / r) : null;
    const col = v <= 0 ? 'var(--bad)' : (days != null && days < 4) || pct < 15 ? 'var(--warn)' : '#6fa7cc';
    const trend = v <= 0 ? `<em class="out">${t.outOf}</em>` : r > 0 ? `<em class="down">▼ ${fmtQ(r, unit)}${t.perDay}${days != null && days < 30 ? ` · ${t.daysLeft(days)}` : ''}</em>` : was != null && v > was + 1e-6 ? `<em class="up">▲ ${fmtQ(v - was, unit)}</em>` : '';
    return `<div class="pline ${v <= 0 ? 'out' : ''}"><span class="pn">${id}</span><span class="pq">${fmtQ(v, unit)}</span>${trend}
      <div class="mb"><i style="width:${pct}%;background:${col}"></i></div></div>`;
  };
  const food = id => line(t.pantry[id], P[id] || 0, MAX[id] || 20, E.PANTRY[id].unit, prev[id]);
  const sup = id => line(t.supply[id], Sp[id] || 0, E.SUPPLY[id].start, E.SUPPLY[id].unit, prevS[id]);
  // özet kartları: yiyecek / su / yakıt / temizlik
  const fd = Math.max(0, Math.floor(E.foodDays(S)));
  const wPer = 1.25 * n, wd = Math.floor(S.res.w / wPer), ud = S.gen === 'on' ? Math.floor(S.res.u / E.FUEL_DAY) : null;
  const supOut = E.supplyOut(S).length, supLow = E.SUPPLY_IDS.filter(id => (Sp[id] || 0) < E.SUPPLY[id].start * 0.2).length;
  const card = (ic, label, val, sub, bad) => `<div class="scard ${bad ? 'bad' : ''}">${icon(ic)}<b>${val}</b><span>${label}</span><small>${sub}</small></div>`;
  const sum = `<div class="scards">
    ${card('f', t.foodShort, t.dShort(fd), `${Math.round(S.res.f)}%`, fd < 4)}
    ${card('w', t.waterTank, t.dShort(wd), `${Math.round(S.res.w / 100 * E.TANKS.w).toLocaleString(lang)} ${t.units.l}`, wd < 4)}
    ${card('u', t.fuelTank, ud == null ? t.genOffShort : t.dShort(ud), `${Math.round(S.res.u / 100 * E.TANKS.u).toLocaleString(lang)} ${t.units.l}`, S.res.u < 15)}
    ${card('clean', t.cleanShort, supOut ? t.outN(supOut) : supLow ? t.lowN(supLow) : t.okShort, t.supplyShort, supOut > 0)}
    ${card('h', t.res.h, `${Math.round(S.res.h)}%`, t.hullSub, S.res.h < 30)}
    ${card('c', t.res.c, `${Math.round(S.res.c)}`, t.cashSub, S.res.c < 8)}
  </div>`;
  // azalanlar: en hızlı tükenenler (kaç gün kaldığına göre)
  const all = [...E.PANTRY_IDS.map(id => ({ name: t.pantry[id], v: P[id] || 0, was: prev[id], unit: E.PANTRY[id].unit, max: MAX[id] || 20 })),
    ...E.SUPPLY_IDS.map(id => ({ name: t.supply[id], v: Sp[id] || 0, was: prevS[id], unit: E.SUPPLY[id].unit, max: E.SUPPLY[id].start }))];
  const low = all.map(x => ({ ...x, r: rate(x.v, x.was) })).filter(x => (x.v <= 0 && x.was > 0) || (x.r > 0 && x.v / x.r < 7)).sort((a, b) => (a.r ? a.v / a.r : 0) - (b.r ? b.v / b.r : 0)).slice(0, 5);
  const lowHtml = low.length ? `<div class="pgroup lowg"><h3>${t.runningLow}<small>${t.runningLowHelp}</small></h3>${low.map(x => line(x.name, x.v, x.max, x.unit, x.was)).join('')}</div>` : '';
  return `${boatHtml()}${sum}
    ${S.gen !== 'on' ? `<div class="warnrow">${t.coldOff}${S.res.u < E.FUEL_DAY ? `<br>${t.fuelWait(Math.round(S.res.u / 100 * E.TANKS.u), Math.round(E.FUEL_DAY / 100 * E.TANKS.u))}` : ''}</div>` : ''}
    ${(P.tea || 0) <= 0 ? `<div class="warnrow">${t.noTea}</div>` : ''}
    ${lowHtml}
    <p class="phelp">${t.pantryHelp}</p>
    <div class="pgroup"><h3>${t.fresh}</h3>${['fish', 'eggs', 'potato', 'onion'].map(food).join('')}</div>
    <div class="pgroup"><h3>${t.dry}</h3>${['rice', 'pasta', 'flour', 'bulgur', 'lentil', 'beans', 'chickpea'].map(food).join('')}</div>
    <div class="pgroup"><h3>${t.otherFood}</h3>${['cans', 'cheese', 'olives', 'paste', 'oil', 'sugar', 'tea', 'salt'].map(food).join('')}</div>
    <div class="pgroup"><h3>${t.supplies}</h3>${E.SUPPLY_IDS.map(sup).join('')}</div>
    <div class="pgroup"><h3>${t.tanks}</h3>${line(t.waterTank, Math.round(S.res.w / 100 * E.TANKS.w), E.TANKS.w, 'l', prev.__w != null ? prev.__w / 100 * E.TANKS.w : null)}${line(t.fuelTank, Math.round(S.res.u / 100 * E.TANKS.u), E.TANKS.u, 'l', prev.__u != null ? prev.__u / 100 * E.TANKS.u : null)}</div>`;
}
function boatHtml() {
  const t = T(), used = S.monet?.boatDay === S.day;
  return `<div class="boat ${used ? 'used' : ''}">${icon('boat')}<div class="grow"><b>${t.boatTitle}</b><small>${used ? t.boatUsed : t.boatText(rewardText({ f: 3, fKind: 'cans', w: 4, sup: { soap: 3, tp: 8 } }).replace(/<[^>]+>/g, ''))}</small></div>
    ${used ? '' : `<button class="qbtn" data-boat="1">${M.isFull() ? t.boatCall : t.boatAd}</button>`}</div>`;
}
// Görev ödülü: hayatta kalma kaynağı, miktar ve birimiyle (ör. "4 kg pirinç", "160 lt mazot")
function rewardText(fx) {
  const t = T(), out = [];
  if (fx.f) { const k = fx.fKind || 'rice', d = E.PANTRY[k], q = fx.f / 100 * E.FULL_KCAL / d.kcal; out.push(`${icon('f')}${d.unit === 'pcs' ? Math.round(q) : Math.round(q * 10) / 10} ${t.units[d.unit]} ${t.pantry[k].toLocaleLowerCase(lang)}`); }
  if (fx.u) out.push(`${icon('u')}${Math.round(fx.u / 100 * E.TANKS.u)} ${t.units.l} ${t.fuelTank.toLocaleLowerCase(lang)}`);
  if (fx.w) out.push(`${icon('w')}${Math.round(fx.w / 100 * E.TANKS.w)} ${t.units.l} ${t.waterTank.toLocaleLowerCase(lang)}`);
  if (fx.sup) for (const [id, q] of Object.entries(fx.sup)) out.push(`${icon('clean')}${Math.round(q * 10) / 10} ${t.units[E.SUPPLY[id].unit]} ${t.supply[id].toLocaleLowerCase(lang)}`);
  if (fx.m > 0) out.push(`${icon('crew')}${t.moraleUp(fx.m)}`);
  return out.join(' · ');
}
function giftsHtml() {
  const t = T();
  const chest = d => {
    const st = E.giftState(S, d), left = d - S.day;
    return `<div class="gift ${st}"><div class="gico">${icon(st === 'claimed' ? 'check' : 'gift')}</div><b>${t.giftDay(d)}</b>
      <small>${st === 'locked' ? t.giftIn(left) : st === 'claimed' ? t.claimed : t.giftReady}</small>
      ${st === 'ready' ? `<button class="qbtn" data-gift="${d}">${t.giftOpen}</button>` : st === 'claimed' ? '' : `<span class="gfx">${t.surprise}</span>`}</div>`;
  };
  return `<div class="qsec"><h3 class="qh">${t.giftsTitle}<small>${t.giftsHelp}</small></h3><div class="gifts">${E.GIFT_DAYS.map(chest).join('')}</div></div>`;
}
function questsHtml() {
  const t = T(), Q = S.quests; if (!Q) return '';
  const item = q => {
    const d = E.QUESTS[q.id], done = E.questDone(q);
    const rw = rewardText(d.fx);
    return `<div class="quest ${q.claimed ? 'claimed' : done ? 'done' : ''}"><div class="qic">${icon(q.claimed ? 'check' : done ? 'gift' : 'target')}</div><div class="grow"><b>${t.quests[q.id]}</b>
      <div class="qbar"><i style="width:${q.prog / d.goal * 100}%"></i></div><small>${q.prog}/${d.goal} · <span class="rw">${rw}</span></small></div>
      ${q.claimed ? `<span class="qok">${t.claimed}</span>` : done ? `<button class="qbtn" data-claim="${q.id}">${t.claim}</button>` : ''}</div>`;
  };
  const left = 7 - ((S.day - 1) % 7);
  return `<div class="qsec"><h3 class="qh">${t.daily}<small>${t.resetDaily}</small></h3>${Q.daily.map(item).join('')}</div>
    <div class="qsec"><h3 class="qh">${t.weekly} · ${t.weekN(Q.week)}<small>${t.resetWeekly(left)}</small></h3>${Q.weekly.map(item).join('')}</div>`;
}
function logView() {
  const t = T();
  return `<p class="phelp">${t.questsHelp}</p>${giftsHtml()}${questsHtml()}`;
}
function settingsView() {
  const t = T(), full = M.isFull();
  if (!full && !payPrice) M.price().then(p => { if (p && !payPrice) { payPrice = p; if (tab === 'settings') render(); } });
  const tile = (key, on, ic, label) => `<button class="tgl ${on ? 'on' : ''}" data-tg="${key}">${icon(ic)}<span>${label}</span><i>${on ? t.on : t.off}</i></button>`;
  return `<div class="setwrap">
    ${full ? `<div class="store owned"><div class="stbadge">★</div><div><b>${t.fullLabel}</b><small>${t.fullOwned}</small></div></div>`
    : `<div class="store"><div class="stglow"></div>
        <div class="sttop"><span class="sttag">${t.storeTag}</span><b>${t.fullLabel}</b><small>${t.storeSub}</small></div>
        <ul class="stlist">${t.payPts.map(x => `<li>${x}</li>`).join('')}</ul>
        <button class="stbuy" data-pay="buy">${t.buyFull(payPrice || M.FALLBACK_PRICE)}</button>
        <button class="stlink" data-pay="restore">${t.restore}</button></div>`}
    <h4 class="sethd">${t.setSound}</h4>
    <div class="tgls">${tile('music', prefs.music, 'note', t.music)}${tile('ambience', prefs.ambience, 'wave', t.ambienceShort)}${tile('haptics', prefs.haptics, 'vib', t.haptics)}</div>
    <h4 class="sethd">${t.setGame}</h4>
    <div class="pane slim">
      <div class="set"><span>${t.language}</span><div class="seg">${['tr', 'en'].map(l => `<button data-l="${l}" class="${lang === l ? 'on' : ''}">${l.toUpperCase()}</button>`).join('')}</div></div>
      <div class="set"><span>${t.gfx}</span><div class="seg">${['high', 'mid', 'low'].map(q => `<button data-gfx="${q}" class="${(prefs.gfx || 'high') === q ? 'on' : ''}">${t.gfxOpt[q]}</button>`).join('')}</div></div>
      <button class="setrow" data-tg="remind"><span>${t.remindSet}</span><b>${prefs.remind ? t.on : t.off}</b></button>
      <button class="setrow" id="tutagain"><span>${t.coachAgain}</span><b>›</b></button>
    </div>
    <h4 class="sethd">${t.setMore}</h4>
    <div class="pane slim">
      ${full ? `<button class="setrow" data-pay="restore"><span>${t.restore}</span><b>›</b></button>` : ''}
      <button class="setrow" data-pay="privacy"><span>${t.adPriv}</span><b>›</b></button>
      <a class="setrow" href="https://azaleasan.com" target="_blank" rel="noopener"><span>${t.privacy}</span><b>›</b></a>
      ${M.canTestUnlock() ? `<button class="setrow" data-pay="${full ? 'testlock' : 'testunlock'}"><span>${t.testLabel}</span><b>${full ? t.testLockB : t.testUnlockB}</b></button>` : ''}
    </div>
    <button class="cta ghost danger" id="restart">${confirmRestart ? t.restartQ : t.restart}</button>
    <details class="credits"><summary>${t.creditsT} · ${t.version} ${VERSION}</summary><p>${t.credits}</p></details>
  </div>`;
}
function bindTab() {
  app.querySelectorAll('[data-open]').forEach(c => c.onclick = e => {
    if (e.target.closest('button')) return;
    crewOpen = crewOpen === c.dataset.open ? null : c.dataset.open; haptic(); render();
  });
  app.querySelectorAll('[data-talk]').forEach(b => b.onclick = () => { talkOpen = talkOpen === b.dataset.talk ? null : b.dataset.talk; talkRes = null; haptic(); render(); });
  app.querySelectorAll('[data-topic]').forEach(b => b.onclick = () => {
    const id = b.dataset.who, sf = E.shownFx(S, id, E.talkPreview(S, id, b.dataset.topic)), r = E.talk(S, id, b.dataset.topic); if (!r) return; r.fx = sf;
    talkRes = { id, topic: b.dataset.topic, ...r }; talkOpen = null; E.save(S); haptic(); render();
  });
  app.querySelectorAll('[data-boat]').forEach(b => b.onclick = () => { haptic(); watchAd(() => { if (E.supplyBoat(S)) { E.save(S); Audio.sfx('coin'); toast(T().boatCame); render(); } }); });
  app.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => { haptic(); const a = b.dataset.pay;
    if (a === 'buy') doBuy(); else if (a === 'restore') doRestore(); else if (a === 'privacy') M.privacyOptions().then(ok => { if (!ok) toast(T().adPrivNone); });
    else if (a === 'testlock') { M.testLock(); render(); } else if (a === 'testunlock') { M.testUnlock(); render(); } });
  app.querySelectorAll('[data-gift]').forEach(b => b.onclick = () => { const fx = E.claimGift(S, +b.dataset.gift); if (fx) { E.save(S); haptic('heavy'); Audio.sfx('coin'); Audio.sfx('bell'); render(); toast(T().giftGot + ' ' + rewardText(fx).replace(/<[^>]+>/g, '')); } });
  app.querySelectorAll('[data-claim]').forEach(b => b.onclick = () => { const fx = E.claimQuest(S, b.dataset.claim); if (fx) { E.save(S); haptic('medium'); Audio.sfx('coin'); render(); toast('+ ' + rewardText(fx).replace(/<[^>]+>/g, '')); } });
  if (tab !== 'settings') return;
  const ta = $('#tutagain'); if (ta) ta.onclick = () => { prefs.tut = []; prefs.tutOff = false; savePrefs(); haptic(); toast(T().coachReset); };
  app.querySelectorAll('[data-gfx]').forEach(b => b.onclick = () => { prefs.gfx = b.dataset.gfx; savePrefs(); if (scene) scene.setGfx(prefs.gfx); haptic(); render(); });
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lang = b.dataset.l; haptic(); render(); });
  app.querySelectorAll('[data-tg]').forEach(b => b.onclick = () => { const k = b.dataset.tg; prefs[k] = !prefs[k]; savePrefs(); Audio.setPrefs(prefs); haptic(); render(); });
  $('#restart').onclick = () => {
    if (!confirmRestart) { confirmRestart = true; haptic('medium'); return render(); }
    E.clearSave(); cancelAllNotifs(); S = null; tab = 'deck'; sheet = null; confirmRestart = false; destroy(); render();
  };
}

// ---------- Giriş ----------
function hullSvg() {
  return `<svg class="hullart" viewBox="0 0 340 110" aria-hidden="true">
    <path d="M12 70 L320 70 L304 92 L34 92 Z" fill="#7a2f22"/><rect x="12" y="62" width="308" height="8" fill="#c8643b"/>
    <rect x="246" y="28" width="52" height="34" fill="#e9eef3"/><rect x="254" y="14" width="34" height="14" fill="#e9eef3"/>
    <rect x="258" y="36" width="9" height="7" fill="#0a1420"/><rect x="273" y="36" width="9" height="7" fill="#0a1420"/>
    <rect x="62" y="52" width="164" height="10" fill="#556b7d"/><line x1="30" y1="62" x2="18" y2="36" stroke="#8399ad" stroke-width="2"/>
    <line x1="40" y1="70" x2="40" y2="104" stroke="#8399ad" stroke-width="1.5" stroke-dasharray="3 3"/>
    <path d="M0 96 Q20 92 40 96 T80 96 T120 96 T160 96 T200 96 T240 96 T280 96 T320 96 T360 96 V110 H0 Z" fill="#1d3a52"/></svg>`;
}
// Giriş ekranında dönen gemi: 36 karelik çevre görüntüsü (oyundaki gemiden çizildi). Kendi kendine yavaşça döner;
// parmakla sağa-sola kaydırınca döndürülür, bırakınca savrulup yavaşlar ve sonra yeniden kendi döner.
function introView() {
  destroy();
  const t = T(), saved = E.load();
  app.className = 'full';
  // Tek ekran, kaydırmasız: üstte başlık ve dil, ortada büyük dönen gemi ve kısa künye,
  // altta tek satır (kaptan adı · cinsiyet · ülke) ve başlat düğmesi
  const sz = `${String(SHIP.loa).replace('.', lang === 'tr' ? ',' : '.')} × ${String(SHIP.beam).replace('.', lang === 'tr' ? ',' : '.')} m`;
  const cur = sortedCountries(lang).find(o => o.c === form.flag);
  app.innerHTML = `<div class="intro">
    <div class="itop"><div class="ititle"><h1>${t.title}</h1><p>${t.subtitle}</p></div>
      <div class="seg">${['tr', 'en'].map(l => `<button data-l="${l}" class="${l === lang ? 'on' : ''}">${l.toUpperCase()}</button>`).join('')}</div></div>
    <div class="shipcard"><div class="turn still" role="img" aria-label="${SHIP.name}">
      <div class="shipname">${flagEmoji(SHIP.flag)} ${SHIP.name}</div></div>
      <div class="shipinfo"><span><i>IMO</i>${SHIP.imo}</span><span><i>${t.sBuilt}</i>${SHIP.built}</span><span><i>${t.sSize}</i>${sz}</span>
        <span><i>${t.sType}</i>${SHIP.type}</span><span><i>${t.sPort}</i>${SHIP.port}</span><span><i>AIS</i>${SHIP.ais}</span></div></div>
    <div class="irow">
      <input id="cap" maxlength="20" value="${esc(form.captain)}" placeholder="${t.captainName}" aria-label="${t.captainName}" autocomplete="off" autocapitalize="words" enterkeyhint="done">
      <div class="gsel" role="radiogroup" aria-label="${t.gender}"><button data-g="m" class="${form.gender === 'm' ? 'on' : ''}" aria-label="${t.male}">${icon('man')}</button><button data-g="f" class="${form.gender === 'f' ? 'on' : ''}" aria-label="${t.female}">${icon('woman')}</button></div>
      <label class="fsel" aria-label="${t.flagLabel}"><span>${flagEmoji(form.flag)}</span><select id="flag">${sortedCountries(lang).map(o => `<option value="${o.c}" ${o.c === form.flag ? 'selected' : ''}>${flagEmoji(o.c)}  ${esc(o.n)}</option>`).join('')}</select></label>
    </div>
    <div class="ibtns">${saved && saved.phase !== 'end' ? `<button class="cta ghost" id="cont">${t.cont}</button>` : ''}
      <button class="cta go" id="go">${icon('play')}<span>${t.start}</span></button></div></div>`;
  const cap = $('#cap');
  cap.oninput = () => form.captain = cap.value;
  $('#flag').onchange = e => { form.flag = e.target.value; haptic(); app.querySelector('.fsel span').textContent = flagEmoji(form.flag); };
  cap.onkeydown = e => { if (e.key === 'Enter') cap.blur(); };
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lang = b.dataset.l; render(); });
  app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { form.gender = b.dataset.g; haptic(); render(); });
  $('#go').onclick = () => {
    haptic('medium'); cancelAllNotifs();
    S = E.newGame({ captain: form.captain.trim() || (lang === 'tr' ? 'Kaptan' : 'Captain'), gender: form.gender, ship: SHIP.bare, flag: form.flag, lang, now: now() });
    tab = 'deck'; sheet = null; render();
  };
  const c = $('#cont');
  if (c) c.onclick = () => { S = saved; lang = S.lang; tab = 'deck'; render(); };
}

// ---------- Son ----------
function endView() {
  destroy(); cancelAllNotifs(); coachHide();
  const t = T(), e = S.ending, [title, text] = t.end[e.kind], J = E.journal(S);
  const ms = morningSnap(), canCont = BAD_END.includes(e.kind) && !S.monet?.cont && ms && ms.day === e.day && ms.phase !== 'end';
  app.className = 'full';
  const crewRows = J.crew.map(c => {
    const [name, role] = t.crew[c.id], col = c.trust < 25 ? 'var(--bad)' : c.trust < 50 ? 'var(--warn)' : 'var(--ok)';
    return `<div class="jcrew ${c.onboard ? '' : 'gone'}"><div class="jph"><b>${name[0]}</b><img src="img/crew/${c.id}.jpg" alt="" onerror="this.remove()"></div>
      <div class="grow"><strong>${name}</strong><small>${role} · ${c.onboard ? t.stayed : t.leftOn(c.leftDay ?? '?')}</small>
      <div class="mb"><i style="width:${c.trust}%;background:${col}"></i></div></div><em>${c.trust}</em></div>`;
  }).join('');
  const dec = (d, label) => {
    if (!d || !CARD_BY_ID[d.id]) return '';
    const c = CARD_BY_ID[d.id];
    return `<div class="jdec"><h4>${label}<span>${t.day} ${d.day}</span></h4><p>${fill(c.text[lang], d.pair)}</p><b>→ ${fill(c[d.side].label[lang], d.pair)}</b></div>`;
  };
  const st = J.stats;
  const chips = Object.keys(t.statsL).filter(k => st[k]).map(k => `<span class="jchip"><b>${st[k]}</b>${t.statsL[k]}</span>`).join('');
  app.innerHTML = `<div class="journalv">
    <div class="jhead"><small>${t.journal} · ${flagEmoji(S.flag || 'TR')} ${esc(mvName(S.ship))} · ${esc(S.captain)}</small>
      <h2>${title}</h2><p>${text}</p></div>
    <div class="jnums"><div><b>${J.day}</b><span>${t.survived}</span></div><div><b>${J.trust}</b><span>${t.avgTrust}</span></div><div><b>${J.crew.filter(c => c.onboard).length}/${E.CREW.length}</b><span>${t.crewLeft}</span></div></div>
    <h3 class="jh">${t.crewTitle}</h3>${crewRows}
    ${dec(J.hardest && J.hardest.d < 0 ? J.hardest : null, t.endHardest)}
    ${dec(J.best && J.best.d > 0 ? J.best : null, t.endBest)}
    ${chips ? `<div class="jchips">${chips}</div>` : ''}
    <div id="gstats"></div>
    ${canCont ? `<button class="cta warm" id="cont1">${icon('undo')}${t.contDay}</button>` : ''}
    <button class="cta" id="share">${icon('share')}${t.shareJ}</button>
    <button class="cta ghost" id="again">${t.again}</button></div>`;
  $('#again').onclick = () => { E.clearSave(); try { localStorage.removeItem(MORNING); } catch (e) {} S = null; render(); };
  const cb = $('#cont1');
  if (cb) cb.onclick = () => { haptic(); const snap = morningSnap();
    watchAd(() => { S = snap; S.monet = S.monet || {}; S.monet.cont = true; S.report.seen = true; E.save(S); saveMorning(); render(); toast(T().contDone); }); };
  // Dünya istatistiği: bu sonla bitirenlerin oranı ve en uzun dayanan kaptanlar
  if (ST.statsOn()) (async () => {
    if (await ST.submit(S, J)) E.save(S);
    const [sh, tp] = await Promise.all([ST.share(e.kind), ST.top(10)]);
    const box = $('#gstats'); if (!box) return;
    box.innerHTML = `${sh ? `<p class="gshare">${t.endShare(sh.pct, title)}</p>` : ''}
      ${tp.length ? `<h3 class="jh">${t.topTitle}</h3><div class="toplist">${tp.map((r, i) => `<div class="toprow"><em>${i + 1}</em><span>${flagEmoji(r.flag)} <b>${esc(r.captain)}</b><small>${esc(mvName(r.ship))} · ${(T().end[r.kind] || [''])[0]}</small></span><strong>${r.day}</strong></div>`).join('')}</div>` : ''}`;
  })();
  $('#share').onclick = () => { haptic(); shareJournal(J, title).catch(() => toast(t.shareFail)); };
}

// Paylaşılabilir jurnal görseli (1080×1350): sonuç, gün, mürettebat, en zor karar
function loadImg(src) { return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }
function wrapText(x, text, maxW) {
  const words = String(text).split(' '), lines = []; let ln = '';
  for (const w of words) { const tt = ln ? ln + ' ' + w : w; if (x.measureText(tt).width > maxW && ln) { lines.push(ln); ln = w; } else ln = tt; }
  if (ln) lines.push(ln); return lines;
}
async function journalImage(J, title) {
  const t = T(), W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), F = '-apple-system, "SF Pro Display", Inter, sans-serif';
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c1a2a'); g.addColorStop(1, '#13283d'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // ufuk ve demirli gemi silueti
  x.fillStyle = '#1d3a52'; x.fillRect(0, 300, W, 4);
  x.fillStyle = '#0a1622'; x.beginPath(); x.moveTo(640, 300); x.lineTo(1000, 300); x.lineTo(985, 272); x.lineTo(940, 272); x.lineTo(940, 236); x.lineTo(905, 236); x.lineTo(905, 272); x.lineTo(660, 272); x.closePath(); x.fill();
  x.fillStyle = '#e3b04b'; x.font = `600 30px ${F}`; x.fillText(`${t.journal.toLocaleUpperCase(lang)} · ${t.day.toLocaleUpperCase(lang)} ${J.day}`, 72, 110);
  x.fillStyle = '#eef3f7'; x.font = `800 84px ${F}`; x.fillText(title, 72, 210);
  x.fillStyle = '#9fb3c4'; x.font = `500 34px ${F}`; x.fillText(`${mvName(S.ship)} · ${countryName(S.flag || 'TR', lang)} · ${t.captainShort} ${S.captain}`, 72, 262);
  // sayılar
  const nums = [[J.day, t.survived], [J.trust, t.avgTrust], [`${J.crew.filter(q => q.onboard).length}/${E.CREW.length}`, t.crewLeft]];
  nums.forEach(([v, l], i) => { const bx = 72 + i * 320; x.fillStyle = 'rgba(255,255,255,0.06)'; x.beginPath(); x.roundRect(bx, 350, 290, 160, 24); x.fill();
    x.fillStyle = '#eef3f7'; x.font = `800 72px ${F}`; x.fillText(String(v), bx + 28, 440); x.fillStyle = '#9fb3c4'; x.font = `500 28px ${F}`; x.fillText(l, bx + 28, 486); });
  // mürettebat
  const imgs = await Promise.all(J.crew.map(q => loadImg(`img/crew/${q.id}.jpg`)));
  J.crew.forEach((q, i) => { const cx = 72 + i * 192 + 80, cy = 640;
    x.save(); x.beginPath(); x.arc(cx, cy, 72, 0, Math.PI * 2); x.closePath(); x.clip();
    if (imgs[i]) { x.filter = q.onboard ? 'none' : 'grayscale(1) brightness(0.6)'; x.drawImage(imgs[i], cx - 72, cy - 72, 144, 144); x.filter = 'none'; } else { x.fillStyle = '#28415a'; x.fillRect(cx - 72, cy - 72, 144, 144); }
    x.restore();
    const col = q.trust < 25 ? '#e0705a' : q.trust < 50 ? '#e3b04b' : '#5cc28a';
    x.strokeStyle = col; x.lineWidth = 8; x.beginPath(); x.arc(cx, cy, 78, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q.trust / 100); x.stroke();
    x.textAlign = 'center'; x.fillStyle = '#eef3f7'; x.font = `700 30px ${F}`; x.fillText(t.crew[q.id][0], cx, cy + 122);
    x.fillStyle = q.onboard ? '#9fb3c4' : '#e0705a'; x.font = `500 24px ${F}`; x.fillText(q.onboard ? `${t.trust} ${q.trust}` : t.leftShort(q.leftDay ?? '?'), cx, cy + 156); x.textAlign = 'left'; });
  // en zor karar
  const hd = J.hardest && J.hardest.d < 0 && CARD_BY_ID[J.hardest.id] ? J.hardest : null;
  let y = 900;
  if (hd) { const card = CARD_BY_ID[hd.id], plain = s0 => fill(s0, hd.pair).replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    x.fillStyle = '#e3b04b'; x.font = `700 30px ${F}`; x.fillText(`${t.endHardest.toLocaleUpperCase(lang)} · ${t.day} ${hd.day}`, 72, y); y += 52;
    x.fillStyle = '#d9e3ea'; x.font = `italic 500 34px ${F}`; for (const ln of wrapText(x, plain(card.text[lang]), W - 144).slice(0, 4)) { x.fillText(ln, 72, y); y += 46; }
    x.fillStyle = '#eef3f7'; x.font = `700 34px ${F}`; x.fillText('→ ' + plain(card[hd.side].label[lang]), 72, y + 8); y += 70; }
  // istatistik
  const st = J.stats, parts = Object.keys(t.statsL).filter(k => st[k]).map(k => `${st[k]} ${t.statsL[k]}`);
  x.fillStyle = '#9fb3c4'; x.font = `500 30px ${F}`; for (const ln of wrapText(x, parts.join(' · '), W - 144).slice(0, 2)) { x.fillText(ln, 72, Math.max(y, 1180)); y = Math.max(y, 1180) + 42; }
  x.fillStyle = '#5f7a90'; x.font = `600 28px ${F}`; x.fillText(`${t.title} · Azaleasan`, 72, H - 60);
  return c;
}
async function shareJournal(J, title) {
  const t = T(), c = await journalImage(J, title), data = c.toDataURL('image/png'), text = t.shareText(mvName(S.ship), J.day, title);
  if (NATIVE) {
    const FS = plugin('Filesystem'), Share = plugin('Share');
    const w = await FS.writeFile({ path: `jurnal-${Date.now()}.png`, data: data.split(',')[1], directory: 'CACHE' });
    await Share.share({ title: t.title, text, files: [w.uri], dialogTitle: t.shareJ });
    return;
  }
  const blob = await (await fetch(data)).blob(), file = new File([blob], 'jurnal.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text, title: t.title }); return; }
  const a = document.createElement('a'); a.href = data; a.download = 'jurnal.png'; document.body.appendChild(a); a.click(); a.remove();
}

// Uygulama arka plandan dönünce süreleri hemen güncelle
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { Audio.pause(); flushBackup(); scheduleReminders(); return; }
  Audio.resume(); cancelReminders();
  if (!S || S.phase === 'end' || !built) return;
  const done = E.tick(S, now());
  for (const d of done) toast(T().jobDone[d.id]);
  render();
});

Audio.arm(prefs);
cancelReminders();
render();
restoreBackup();
