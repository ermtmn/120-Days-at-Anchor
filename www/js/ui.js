// 120 Days at Anchor — arayüz
import * as E from './engine.js';
import { STR, defaultLang } from './i18n.js';

const app = document.getElementById('app');
let S = E.load();
let lang = S?.lang || defaultLang();
let form = { captain: '', gender: 'm', ship: '' };
const T = () => STR[lang];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function fill(text) {
  return esc(text)
    .replaceAll('{captain}', esc(S.captain))
    .replaceAll('{ship}', esc(S.ship))
    .replaceAll('{cargo}', esc(T().cargo[S.cargo]));
}

function render() {
  document.documentElement.lang = lang;
  if (!S) return titleView();
  S.lang = lang;
  E.save(S);
  if (S.phase === 'end') return endView();
  if (S.phase === 'morning') return morningView();
  if (S.phase === 'evening') return eveningView();
  return cardView();
}

// ---------- Başlık / giriş ----------
function hullSvg() {
  return `<svg class="hull" viewBox="0 0 320 92" aria-hidden="true">
    <path d="M10 60 L300 60 L285 80 L30 80 Z" fill="#7a2f22"/>
    <rect x="10" y="52" width="290" height="8" fill="#c8643b"/>
    <rect x="232" y="22" width="48" height="30" fill="#e8eef3"/><rect x="240" y="10" width="30" height="12" fill="#e8eef3"/>
    <rect x="244" y="28" width="8" height="6" fill="#0b1622"/><rect x="258" y="28" width="8" height="6" fill="#0b1622"/>
    <rect x="60" y="44" width="150" height="8" fill="#556b7d"/>
    <line x1="30" y1="52" x2="18" y2="30" stroke="#8aa0b3" stroke-width="2"/>
    <path d="M0 84 Q20 80 40 84 T80 84 T120 84 T160 84 T200 84 T240 84 T280 84 T320 84 V92 H0 Z" fill="#1d3a52"/>
  </svg>`;
}

function titleView() {
  const t = T(), saved = E.load();
  app.innerHTML = `
    <div class="lang">${['tr', 'en'].map(l => `<button data-l="${l}" class="${l === lang ? 'on' : ''}">${l.toUpperCase()}</button>`).join('')}</div>
    <div class="title"><h1>${t.title}</h1><p>${t.subtitle}</p>${hullSvg()}</div>
    <div class="form">
      <label>${t.captainName}</label><input id="cap" maxlength="20" value="${esc(form.captain)}" autocomplete="off">
      <label>${t.gender}</label>
      <div class="seg"><button data-g="m" class="${form.gender === 'm' ? 'on' : ''}">${t.male}</button><button data-g="f" class="${form.gender === 'f' ? 'on' : ''}">${t.female}</button></div>
      <label>${t.shipName}</label><input id="ship" maxlength="20" placeholder="${t.shipPh}" value="${esc(form.ship)}" autocomplete="off">
    </div>
    <div class="spacer"></div>
    <button class="btn" id="go">${t.start}</button>
    ${saved && saved.phase !== 'end' ? `<button class="btn ghost" id="cont">${t.cont}</button>` : ''}
    <p class="hintline">${t.proto}</p>`;
  const cap = app.querySelector('#cap'), ship = app.querySelector('#ship');
  cap.oninput = () => form.captain = cap.value; ship.oninput = () => form.ship = ship.value;
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lang = b.dataset.l; render(); });
  app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { form.gender = b.dataset.g; render(); });
  app.querySelector('#go').onclick = () => {
    const captain = form.captain.trim() || (lang === 'tr' ? 'Kaptan' : 'Captain');
    const shipName = form.ship.trim() || 'Lodos';
    S = E.newGame({ captain, gender: form.gender, ship: shipName, lang });
    render();
  };
  const c = app.querySelector('#cont');
  if (c) c.onclick = () => { S = saved; lang = S.lang; render(); };
}

// ---------- Ortak üst kısım ----------
function header() {
  const t = T();
  const bars = E.RES.map(k => {
    const v = Math.round(S.res[k]);
    return `<div class="bar ${v < 25 ? 'low' : ''}" data-k="${k}"><div class="track"><div class="fill" style="height:${v}%"></div><span class="dot"></span></div>${t.res[k]}</div>`;
  }).join('');
  const faces = E.CREW.map(id => {
    const p = S.crew[id], [name, role] = t.crew[id];
    return `<div class="face ${p.onboard ? '' : 'gone'}" data-c="${id}" title="${role}"><span class="dot"></span>
      <div class="av">${name[0]}</div>${name}<div class="tr"><i style="width:${p.onboard ? p.trust : 0}%"></i></div></div>`;
  }).join('');
  return `<div class="top"><div><span class="ship">${esc(S.ship)}</span><small>${t.anchorage}</small></div>
    <div class="day">${t.day} ${S.day}${t.of}120</div></div>
    <div class="bars">${bars}</div><div class="crew">${faces}</div>`;
}

// ---------- Sabah ----------
function morningView() {
  const t = T(), r = S.report;
  let deltas = '';
  if (r.delta) {
    deltas = `<div class="sub">${t.changes}</div><div class="deltas">` + E.RES.filter(k => r.delta[k]).map(k =>
      `<span class="${r.delta[k] < 0 ? 'neg' : 'pos'}">${t.res[k]} ${r.delta[k] > 0 ? '+' : ''}${r.delta[k]}</span>`).join('') + '</div>';
  }
  const left = (r.left || []).map(id => `<p><b>${t.leftShip(t.crew[id][0])}</b></p>`).join('');
  app.innerHTML = header() + `<div class="stage"><div class="panel">
    <h2>${t.morning}</h2><div class="sub">${t.day} ${S.day}</div>
    <p>${t.news[r.news]}</p>${left}${deltas}</div></div>
    <button class="btn" id="go">${t.toDecisions}</button>`;
  app.querySelector('#go').onclick = () => { E.beginDay(S); render(); };
}

// ---------- Akşam payı ----------
function eveningView() {
  const t = T();
  app.innerHTML = header() + `<div class="stage"><div class="panel">
    <h2>${t.eveningTitle}</h2><div class="sub">${t.eveningText}</div>
    <div class="ration">${['equal', 'half', 'workers'].map(m =>
      `<button data-m="${m}"><b>${t[m][0]}</b><span>${t[m][1]}</span></button>`).join('')}</div></div></div>`;
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { E.evening(S, b.dataset.m); render(); });
}

// ---------- Kart ----------
function speakerInfo(c) {
  const t = T();
  if (t.crew[c.speaker]) return t.crew[c.speaker];
  if (c.speaker === 'captain') return [S.captain, t.speakers.captain];
  return [t.speakers[c.speaker] || '', ''];
}

function cardView() {
  const t = T(), c = E.currentCard(S);
  if (!c) { render(); return; }
  const [who, role] = speakerInfo(c);
  app.className = c.night ? 'night' : '';
  app.innerHTML = header() + `<div class="stage">
    <div class="card" id="card">
      <div class="choice l">${esc(c.left.label[lang])}</div><div class="choice r">${esc(c.right.label[lang])}</div>
      <div class="who">${esc(who)}</div><div class="role">${esc(role)}</div>
      <div class="txt">${fill(c.text[lang])}</div>
      <div class="badge">${esc(who[0] || '?')}</div>
    </div>
    <div class="opts"><button data-s="left">← ${esc(c.left.label[lang])}</button><button data-s="right">${esc(c.right.label[lang])} →</button></div>
    <div class="hintline">${t.swipeHint}</div></div>`;
  app.querySelectorAll('[data-s]').forEach(b => {
    b.onpointerenter = () => showHints(c, b.dataset.s);
    b.onclick = () => decide(b.dataset.s);
  });
  bindSwipe(app.querySelector('#card'), c);
}

function showHints(c, side) {
  app.querySelectorAll('.hint').forEach(e => e.classList.remove('hint'));
  if (!side) return;
  const h = E.hints(c, side);
  h.res.forEach(k => app.querySelector(`.bar[data-k="${k}"]`)?.classList.add('hint'));
  if (h.res.includes('m')) E.CREW.forEach(id => app.querySelector(`.face[data-c="${id}"]`)?.classList.add('hint'));
  h.crew.forEach(id => app.querySelector(`.face[data-c="${id}"]`)?.classList.add('hint'));
}

function decide(side) {
  const card = app.querySelector('#card');
  if (card) { card.style.transform = `translateX(${side === 'left' ? -130 : 130}%) rotate(${side === 'left' ? -18 : 18}deg)`; }
  try { navigator.vibrate?.(12); } catch (e) {}
  setTimeout(() => { E.choose(S, side); app.className = ''; render(); }, 220);
}

function bindSwipe(el, c) {
  let x0 = null, dx = 0;
  const L = el.querySelector('.choice.l'), R = el.querySelector('.choice.r');
  el.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; el.classList.add('drag'); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
    const k = Math.min(1, Math.abs(dx) / 90);
    L.style.opacity = dx < 0 ? k : 0; R.style.opacity = dx > 0 ? k : 0;
    showHints(c, Math.abs(dx) > 30 ? (dx < 0 ? 'left' : 'right') : null);
  });
  const up = () => {
    if (x0 === null) return;
    x0 = null; el.classList.remove('drag');
    if (Math.abs(dx) > 110) return decide(dx < 0 ? 'left' : 'right');
    el.style.transform = ''; L.style.opacity = R.style.opacity = 0; showHints(c, null);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

// ---------- Son ----------
function endView() {
  const t = T(), e = S.ending, [title, text] = t.end[e.kind];
  app.className = '';
  app.innerHTML = `<div class="stage"><div class="panel">
    <h2>${title}</h2><div class="sub">${t.journal} · ${esc(S.captain)} · ${esc(S.ship)}</div>
    <p>${text}</p>
    <div class="stat"><span>${t.survived}</span><b>${e.day}</b></div>
    <div class="stat"><span>${t.avgTrust}</span><b>${e.trust}</b></div>
    <div class="stat"><span>${t.crewLeft}</span><b>${e.crew} / 5</b></div>
  </div></div><button class="btn" id="again">${t.again}</button>`;
  app.querySelector('#again').onclick = () => { E.clearSave(); S = null; render(); };
}

render();
