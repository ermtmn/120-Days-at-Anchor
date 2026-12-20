// 120 Days at Anchor — arayüz (yalnızca dikey mobil)
import * as E from './engine.js';
import { CARD_BY_ID } from './cards.js';
import { STR, defaultLang } from './i18n.js';
import { icon } from './icons.js';

const VERSION = '0.2.0 (Faz 1)';
const app = document.getElementById('app');
let S = E.load();
let lang = S?.lang || defaultLang();
let tab = 'deck';
let confirmRestart = false;
let prefs = loadPrefs();
let form = { captain: '', gender: 'm', ship: '' };
const T = () => STR[lang];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function loadPrefs() { try { return JSON.parse(localStorage.getItem('anchor120.prefs')) || { haptics: true }; } catch (e) { return { haptics: true }; } }
function savePrefs() { try { localStorage.setItem('anchor120.prefs', JSON.stringify(prefs)); } catch (e) {} }

// iOS'ta Capacitor Haptics eklentisi varsa onu kullanır; yoksa sessizce geçer
function haptic(kind = 'light') {
  if (!prefs.haptics) return;
  try {
    const C = window.Capacitor;
    if (C?.isNativePlatform?.()) {
      haptic.p ||= C.registerPlugin('Haptics');
      return haptic.p.impact({ style: kind === 'medium' ? 'MEDIUM' : 'LIGHT' });
    }
    navigator.vibrate?.(kind === 'medium' ? 20 : 10);
  } catch (e) {}
}

function fill(text) {
  return esc(text).replaceAll('{captain}', esc(S.captain)).replaceAll('{ship}', esc(S.ship)).replaceAll('{cargo}', esc(T().cargo[S.cargo]));
}

function render() {
  document.documentElement.lang = lang;
  if (!S) return introView();
  S.lang = lang;
  E.save(S);
  if (S.phase === 'end') return endView();
  app.className = '';
  const body = { deck: deckView, crew: crewView, hold: holdView, log: logView, settings: settingsView }[tab]();
  app.innerHTML = body + tabbar();
  bindTabbar();
  bindTab();
}

// ---------- Alt sekme çubuğu ----------
function tabbar() {
  const t = T();
  const lowRes = E.RES.some(k => S.res[k] < 25);
  const lowTrust = E.onboard(S).some(id => S.crew[id].trust < 25);
  const items = [['deck', 'deck'], ['crew', 'crew', lowTrust], ['hold', 'hold', lowRes], ['log', 'log'], ['settings', 'settings']];
  return `<nav class="tabbar">${items.map(([id, ic, badge]) =>
    `<button data-tab="${id}" class="${tab === id ? 'on' : ''}" aria-label="${t.tabs[id]}">${icon(ic)}${t.tabs[id]}${badge ? '<i class="badge"></i>' : ''}</button>`
  ).join('')}</nav>`;
}
function bindTabbar() {
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    if (tab === b.dataset.tab) return;
    tab = b.dataset.tab; confirmRestart = false; haptic(); render();
  });
}

// ---------- Üst bilgi (güverte) ----------
function ring(v) {
  const r = 19, c = 2 * Math.PI * r, col = v < 25 ? 'var(--bad)' : v < 50 ? 'var(--warn)' : 'var(--ok)';
  return `<svg class="ring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="${r}" fill="none" stroke="#1b2e40" stroke-width="3.5"/>
    <circle cx="22" cy="22" r="${r}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${c * v / 100} ${c}"/></svg>`;
}
function header() {
  const t = T(), night = S.phase === 'card' && E.currentCard(S)?.night;
  const res = E.RES.map(k => {
    const v = Math.round(S.res[k]);
    return `<div class="rc ${v < 25 ? 'low' : v < 50 ? 'mid' : ''}" data-k="${k}" aria-label="${t.res[k]} ${v}"><span class="dot"></span>${icon(k)}<div class="mb"><i style="width:${v}%"></i></div></div>`;
  }).join('');
  const crew = E.CREW.map(id => {
    const p = S.crew[id], [name] = t.crew[id];
    return `<div class="cf ${p.onboard ? '' : 'gone'}" data-c="${id}"><span class="dot"></span>
      <div class="av">${ring(p.onboard ? p.trust : 0)}<b>${name[0]}</b></div><span class="nm">${name}</span></div>`;
  }).join('');
  return `<header class="hdr">
    <div class="hrow"><div class="ship">${esc(S.ship)}<small>${t.anchorage}</small></div>
      <div class="daypill">${icon(night ? 'moon' : 'sun')}${S.day}<span>/120</span></div></div>
    <div class="res">${res}</div><div class="crewrow">${crew}</div></header>`;
}

// ---------- Güverte sekmesi ----------
function deckView() {
  const t = T();
  if (S.phase === 'morning') {
    const r = S.report;
    const chips = r.delta ? E.RES.filter(k => r.delta[k]).map(k =>
      `<span class="chip ${r.delta[k] < 0 ? 'neg' : 'pos'}">${icon(k)}${r.delta[k] > 0 ? '+' : ''}${r.delta[k]}</span>`).join('') : '';
    const left = (r.left || []).map(id => `<p><b>${t.leftShip(t.crew[id][0])}</b></p>`).join('');
    return header() + `<section class="main"><div class="morning"><div class="pane">
      <div class="weather">${icon('sun')}<h2>${t.morning}</h2></div>
      <p>${t.news[r.news]}</p>${left}
      ${chips ? `<div class="sub">${t.changes}</div><div class="chips">${chips}</div>` : ''}</div></div>
      <button class="cta" id="go">${t.toDecisions}</button></section>`;
  }
  if (S.phase === 'evening') {
    const ic = { equal: 'bowl', half: 'f', workers: 'crew' };
    return header() + `<section class="main"><div class="morning"><div class="pane">
      <div class="weather">${icon('moon')}<h2>${t.eveningTitle}</h2></div><div class="sub">${t.eveningText}</div>
      <div class="ration">${['equal', 'half', 'workers'].map(m =>
        `<button data-m="${m}"><span class="ico">${icon(ic[m])}</span><span><b>${t[m][0]}</b><span>${t[m][1]}</span></span></button>`).join('')}</div>
      </div></div></section>`;
  }
  const c = E.currentCard(S);
  const [who, role] = speakerInfo(c);
  return header() + `<section class="main ${c.night ? 'night' : ''}">
    <div class="stage"><div class="card" id="card">
      <div class="choice" id="choice"></div>
      <div class="who"><b>${esc(who[0] || '?')}</b><div><strong>${esc(who)}</strong><small>${esc(role)}</small></div></div>
      <div class="txt">${fill(c.text[lang])}</div>
      <div class="tag">${icon(c.night ? 'moon' : 'sun')}${c.night ? t.night : t.dayTime}</div>
    </div></div>
    <div class="acts"><button data-s="left"><span class="ar">←</span>${esc(c.left.label[lang])}</button>
      <button data-s="right" class="r">${esc(c.right.label[lang])}<span class="ar">→</span></button></div>
  </section>`;
}

function speakerInfo(c) {
  const t = T();
  if (t.crew[c.speaker]) return t.crew[c.speaker];
  if (c.speaker === 'captain') return [S.captain, t.speakers.captain];
  return [t.speakers[c.speaker] || '', ''];
}

function bindTab() {
  if (tab === 'deck') {
    app.querySelector('#go')?.addEventListener('click', () => { haptic(); E.beginDay(S); render(); });
    app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { haptic('medium'); E.evening(S, b.dataset.m); render(); });
    const card = app.querySelector('#card');
    if (card) {
      const c = E.currentCard(S);
      app.querySelectorAll('[data-s]').forEach(b => {
        b.addEventListener('pointerdown', () => showHints(c, b.dataset.s));
        b.addEventListener('pointerleave', () => showHints(c, null));
        b.onclick = () => decide(b.dataset.s);
      });
      bindSwipe(card, c);
    }
  }
  if (tab === 'settings') {
    app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lang = b.dataset.l; haptic(); render(); });
    app.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { prefs.haptics = b.dataset.h === '1'; savePrefs(); haptic(); render(); });
    app.querySelector('#restart').onclick = () => {
      if (!confirmRestart) { confirmRestart = true; haptic('medium'); return render(); }
      E.clearSave(); S = null; tab = 'deck'; confirmRestart = false; render();
    };
  }
}

function showHints(c, side) {
  app.querySelectorAll('.hint').forEach(e => e.classList.remove('hint'));
  const ch = app.querySelector('#choice');
  if (!side) { if (ch) ch.style.opacity = 0; return; }
  const h = E.hints(c, side);
  h.res.forEach(k => app.querySelector(`.rc[data-k="${k}"]`)?.classList.add('hint'));
  const crew = h.res.includes('m') ? E.CREW : h.crew;
  crew.forEach(id => app.querySelector(`.cf[data-c="${id}"]`)?.classList.add('hint'));
}

function decide(side) {
  const card = app.querySelector('#card');
  if (card) { card.classList.remove('drag'); card.style.transform = `translateX(${side === 'left' ? -140 : 140}%) rotate(${side === 'left' ? -16 : 16}deg)`; }
  haptic('medium');
  setTimeout(() => { E.choose(S, side); render(); }, 230);
}

function bindSwipe(el, c) {
  let x0 = null, y0 = 0, dx = 0, lastSide = null;
  const ch = el.querySelector('#choice');
  el.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; dx = 0; el.classList.add('drag'); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    const dy = (e.clientY - y0) * 0.15;
    el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 20}deg)`;
    const side = Math.abs(dx) > 24 ? (dx < 0 ? 'left' : 'right') : null;
    if (side) { ch.textContent = c[side].label[lang]; ch.style.opacity = Math.min(1, Math.abs(dx) / 80); }
    else ch.style.opacity = 0;
    if (side !== lastSide) { if (side) haptic(); showHints(c, side); lastSide = side; }
  });
  const up = () => {
    if (x0 === null) return;
    x0 = null; el.classList.remove('drag');
    if (Math.abs(dx) > Math.min(110, window.innerWidth * 0.26)) return decide(dx < 0 ? 'left' : 'right');
    el.style.transform = ''; ch.style.opacity = 0; showHints(c, null); lastSide = null;
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

// ---------- Mürettebat sekmesi ----------
function meter(ic, v) {
  const col = v < 25 ? 'var(--bad)' : v < 50 ? 'var(--warn)' : 'var(--ok)';
  return `<div class="meter">${icon(ic)}<div class="mb"><i style="width:${v}%;background:${col}"></i></div><em>${Math.round(v)}</em></div>`;
}
function crewView() {
  const t = T();
  const rows = E.CREW.map(id => {
    const p = S.crew[id], [name, role] = t.crew[id];
    return `<div class="row ${p.onboard ? '' : 'gone'}" style="${p.onboard ? '' : 'opacity:.45'}">
      <div class="av">${ring(p.onboard ? p.trust : 0)}<b>${name[0]}</b></div>
      <div class="grow"><strong>${name}</strong><small>${p.onboard ? role : t.leftTag}</small>
      ${p.onboard ? `<div class="meters">${meter('trust', p.trust)}${meter('m', p.morale)}${meter('health', p.health)}</div>` : ''}</div></div>`;
  }).join('');
  return `<header class="hdr"><div class="ttl">${t.crewTitle}</div></header>
    <section class="main scroll">${rows}
    <div class="chips" style="justify-content:center;margin-top:6px;color:var(--mute)">
      <span class="chip">${icon('trust')}${t.trust}</span><span class="chip">${icon('m')}${t.morale}</span><span class="chip">${icon('health')}${t.health}</span></div>
    </section>`;
}

// ---------- Ambar sekmesi ----------
function holdView() {
  const t = T();
  const cells = E.RES.map(k => {
    const v = Math.round(S.res[k]);
    return `<div class="row">${icon(k)}<span class="val" style="color:${v < 25 ? 'var(--bad)' : 'inherit'}">${v}</span><small>${t.res[k]}</small>
      <div class="meter" style="width:100%;grid-template-columns:1fr"><div class="mb"><i style="width:${v}%;background:${v < 25 ? 'var(--bad)' : v < 50 ? 'var(--warn)' : '#6fa7cc'}"></i></div></div></div>`;
  }).join('');
  return `<header class="hdr"><div class="ttl">${t.holdTitle}</div></header>
    <section class="main scroll">
      <div class="row">${icon('hold')}<div class="grow"><small>${t.cargoLabel}</small><strong>${esc(t.cargo[S.cargo])}</strong></div></div>
      <div class="bigres">${cells}</div>
    </section>`;
}

// ---------- Jurnal sekmesi ----------
function logView() {
  const t = T(), log = S.log || [];
  if (!log.length) return `<header class="hdr"><div class="ttl">${t.logTitle}</div></header><section class="main"><p class="empty">${t.logEmpty}</p></section>`;
  let html = '', lastDay = null;
  for (const e of [...log].reverse()) {
    if (e.day !== lastDay) { html += `<div class="logday">${t.day} ${e.day}</div>`; lastDay = e.day; }
    if (e.ration) { html += `<div class="logitem">${t.rationLog}: <b>${t[e.ration][0]}</b></div>`; continue; }
    const c = CARD_BY_ID[e.id]; if (!c) continue;
    const [who] = speakerInfo(c);
    html += `<div class="logitem">${fill(c.text[lang])}<small>${esc(who)} · <b>${esc(c[e.side].label[lang])}</b></small></div>`;
  }
  return `<header class="hdr"><div class="ttl">${t.logTitle}</div></header><section class="main scroll">${html}</section>`;
}

// ---------- Ayarlar sekmesi ----------
function settingsView() {
  const t = T();
  return `<header class="hdr"><div class="ttl">${t.settingsTitle}</div></header>
    <section class="main scroll"><div class="pane">
      <div class="set"><span>${t.language}</span><div class="seg">${['tr', 'en'].map(l => `<button data-l="${l}" class="${lang === l ? 'on' : ''}">${l.toUpperCase()}</button>`).join('')}</div></div>
      <div class="set"><span>${t.haptics}</span><div class="seg"><button data-h="1" class="${prefs.haptics ? 'on' : ''}">${t.on}</button><button data-h="0" class="${!prefs.haptics ? 'on' : ''}">${t.off}</button></div></div>
      <div class="set"><a class="linkrow" href="https://azaleasan.com" target="_blank" rel="noopener">${t.privacy}</a></div>
      <div class="set"><span>${t.version}</span><span style="color:var(--mute)">${VERSION}</span></div>
    </div>
    <button class="cta ghost danger" id="restart">${confirmRestart ? t.restartQ : t.restart}</button>
    </section>`;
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
function introView() {
  const t = T(), saved = E.load();
  app.className = 'full';
  app.innerHTML = `<div class="intro">
    <div class="lang"><div class="seg">${['tr', 'en'].map(l => `<button data-l="${l}" class="${l === lang ? 'on' : ''}">${l.toUpperCase()}</button>`).join('')}</div></div>
    <div class="logo"><h1>${t.title}</h1><p>${t.subtitle}</p></div>${hullSvg()}
    <div class="field"><label>${t.captainName}</label><input id="cap" maxlength="20" value="${esc(form.captain)}" autocomplete="off" autocapitalize="words" enterkeyhint="next"></div>
    <div class="field"><label>${t.gender}</label><div class="gender">
      <button data-g="m" class="${form.gender === 'm' ? 'on' : ''}">${t.male}</button><button data-g="f" class="${form.gender === 'f' ? 'on' : ''}">${t.female}</button></div></div>
    <div class="field"><label>${t.shipName}</label><input id="ship" maxlength="20" placeholder="${t.shipPh}" value="${esc(form.ship)}" autocomplete="off" autocapitalize="words" enterkeyhint="go"></div>
    <div class="grow1"></div>
    <button class="cta" id="go">${t.start}</button>
    ${saved && saved.phase !== 'end' ? `<button class="cta ghost" id="cont">${t.cont}</button>` : ''}
    <p class="note">${t.proto}</p></div>`;
  const cap = app.querySelector('#cap'), ship = app.querySelector('#ship');
  cap.oninput = () => form.captain = cap.value; ship.oninput = () => form.ship = ship.value;
  ship.onkeydown = e => { if (e.key === 'Enter') ship.blur(); };
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lang = b.dataset.l; render(); });
  app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { form.gender = b.dataset.g; haptic(); render(); });
  app.querySelector('#go').onclick = () => {
    haptic('medium');
    S = E.newGame({
      captain: form.captain.trim() || (lang === 'tr' ? 'Kaptan' : 'Captain'),
      gender: form.gender, ship: form.ship.trim() || 'Lodos', lang
    });
    tab = 'deck'; render();
  };
  const c = app.querySelector('#cont');
  if (c) c.onclick = () => { S = saved; lang = S.lang; tab = 'deck'; render(); };
}

// ---------- Son ----------
function endView() {
  const t = T(), e = S.ending, [title, text] = t.end[e.kind];
  app.className = 'full';
  app.innerHTML = `<div class="intro"><div class="grow1"></div><div class="pane">
    <h2>${title}</h2><div class="sub">${t.journal} · ${esc(S.captain)} · ${esc(S.ship)}</div><p>${text}</p>
    <div class="stat"><span>${t.survived}</span><b>${e.day}</b></div>
    <div class="stat"><span>${t.avgTrust}</span><b>${e.trust}</b></div>
    <div class="stat"><span>${t.crewLeft}</span><b>${e.crew} / 5</b></div></div>
    <div class="grow1"></div><button class="cta" id="again">${t.again}</button></div>`;
  app.querySelector('#again').onclick = () => { E.clearSave(); S = null; render(); };
}

render();
