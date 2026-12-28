/* Prep: a static, offline phone app. No build step, no backend.
   Weeks live in weeks/*.json and are listed in weeks/index.json. New week = new file, no code change. */
(() => {
'use strict';

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const DAY3 = { sun: 'Sun', mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat' };
const DAYFULL = { sun: 'Sunday', mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday' };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Cook tabs come from the week file: one per day that has cook notes.
const hasCook = (w, d) => !!(w && w.cook && w.cook[d] && Object.keys(w.cook[d]).length);
const tabsFor = w => [{ id: 'week', label: 'Week' }, { id: 'shop', label: 'Shop' },
  ...DAYS.filter(d => hasCook(w, d)).map(d => ({ id: d, label: DAY3[d] }))];
const isCookTab = id => DAYS.includes(id);
const shopDay = w => (w && DAYS.includes(w.shopDay) ? w.shopDay : 'sun');
const ICON = {
  week: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M7.5 14h2M11 14h2M14.5 14h2M7.5 17h2M11 17h2"/>',
  shop: '<path d="M3 4h2.3l2.2 10.5h10.2l2.1-7H6.4"/><circle cx="9.2" cy="19.3" r="1.4"/><circle cx="16.6" cy="19.3" r="1.4"/>',
  cook: '<path d="M4.5 10.5h15v5.5a4.5 4.5 0 0 1-4.5 4.5H9a4.5 4.5 0 0 1-4.5-4.5zM2.5 10.5h19M8 7.5c0-1.5 1.5-1.5 1.5-3M12 7.5c0-1.5 1.5-1.5 1.5-3M16 7.5c0-1.5 1.5-1.5 1.5-3"/>',
  prev: '<path d="M14 6l-6 6 6 6"/>',
  next: '<path d="M10 6l6 6-6 6"/>',
};
const svg = (p, sw) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const CHECK = svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3);

/* ---------- tiny DOM helper (text only, never innerHTML for data) ---------- */
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, v);
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}
const icon = (p, sw) => { const s = document.createElement('span'); s.innerHTML = svg(p, sw); return s.firstChild; };

/* ---------- dates (Australia/Sydney, never UTC) ---------- */
function sydneyToday() {
  const q = new URLSearchParams(location.search).get('date');
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;            // ?date=2026-12-15 for testing
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
const toMs = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const fromMs = ms => new Date(ms).toISOString().slice(0, 10);
const addDays = (iso, n) => fromMs(toMs(iso) + n * 86400000);
const dayKey = iso => DAYS[new Date(toMs(iso)).getUTCDay()];
const diffDays = (a, b) => Math.round((toMs(a) - toMs(b)) / 86400000);
const fmt = iso => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MON[m - 1]}`; };

/* ---------- state ---------- */
const S = { weeks: [], cur: 0, real: 0, covered: true, today: sydneyToday(), tab: 'week' };
let swReg = null;

/* ---------- saved ticks: one localStorage key per week ---------- */
const tkey = w => 'ticks:' + w.weekStart + (w.rev ? ':' + w.rev : '');   // bump rev when a week's lists are rewritten
function loadTicks(w) { try { return JSON.parse(localStorage.getItem(tkey(w)) || '{}') || {}; } catch (e) { return {}; } }
function setTick(w, id, on) {
  const t = loadTicks(w);
  if (on) t[id] = 1; else delete t[id];
  try { localStorage.setItem(tkey(w), JSON.stringify(t)); } catch (e) { /* private mode: ticks last for this visit only */ }
}
function resetWeek(w) { try { localStorage.removeItem(tkey(w)); } catch (e) {} }

/* ---------- week loading and resolving ---------- */
async function loadWeeks() {
  const idx = await (await fetch('weeks/index.json')).json();
  const names = (Array.isArray(idx) ? idx : idx.weeks || []).map(n => String(n).replace(/\.json$/, ''));
  const out = await Promise.all(names.map(async n => {
    try { const r = await fetch(`weeks/${n}.json`); if (!r.ok) throw new Error(r.status); return await r.json(); }
    catch (e) { return null; }
  }));
  const weeks = out.filter(w => w && /^\d{4}-\d{2}-\d{2}$/.test(w.weekStart || ''));
  weeks.sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  return weeks;
}
function resolve(weeks, today) {
  let best = -1, bestDist = Infinity, covered = false;
  weeks.forEach((w, i) => {
    const end = addDays(w.weekStart, 6);
    let d = 0;
    if (today < w.weekStart) d = diffDays(w.weekStart, today);
    else if (today > end) d = diffDays(today, end);
    if (d < bestDist) { bestDist = d; best = i; covered = d === 0; }
  });
  return { index: best, covered };
}
const viewing = () => S.weeks[S.cur];
const isRealWeek = () => S.covered && S.cur === S.real;
const containsToday = w => S.today >= w.weekStart && S.today <= addDays(w.weekStart, 6);

function launchTab() {
  try {
    const o = JSON.parse(sessionStorage.getItem('prep-tab') || 'null');
    if (o && o.date === S.today && tabsFor(S.weeks[S.real]).some(t => t.id === o.tab)) return o.tab;   // tapped a tab this session
  } catch (e) {}
  const d = dayKey(S.today);
  if (!S.covered) return d === 'sun' ? 'shop' : 'week';
  const w = S.weeks[S.real];
  return d === shopDay(w) ? 'shop' : hasCook(w, d) ? d : 'week';
}

/* ---------- screen wake lock on cook tabs ---------- */
let wake = null;
async function wantWake(on) {
  try {
    if (on && 'wakeLock' in navigator && !document.hidden) { if (!wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } }
    else if (wake) { await wake.release(); wake = null; }
  } catch (e) { wake = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && isCookTab(S.tab)) wantWake(true); });

/* ---------- pieces ---------- */
const isDone = li => (li.querySelector('input').checked ? 1 : 0);
// Unticked first, ticked last, each group in its original order. Rows glide to their new place.
function resort(ul, animate) {
  if (!ul) return;
  const items = [...ul.children];
  const before = new Map(items.map(li => [li, li.getBoundingClientRect().top]));
  const sorted = [...items].sort((a, b) => (isDone(a) - isDone(b)) || (a.dataset.i - b.dataset.i));
  if (sorted.every((li, i) => li === items[i])) return;
  sorted.forEach(li => ul.append(li));
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    sorted.forEach(li => {
      const dy = before.get(li) - li.getBoundingClientRect().top;
      if (dy) li.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  }
}
function tickRow(w, id, ticks, text, qty, note) {
  const input = h('input', { type: 'checkbox', checked: !!ticks[id], 'data-id': id });
  const li = h('li', { 'data-i': id.split(':').pop() }, h('label', { class: 'tick' },
    input, h('span', { class: 'box' }, icon('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3)),
    h('span', { class: 'txt' }, text, note ? h('small', {}, note) : null),
    qty ? h('span', { class: 'qty' }, qty) : null));
  input.addEventListener('change', () => {
    setTick(w, id, input.checked); updateCounts();
    clearTimeout(li._t); li._t = setTimeout(() => resort(li.parentNode, true), 380); // let the tick show first
  });
  return li;
}
function tickSection(w, title, prefix, items, ticks, toRow) {
  if (!Array.isArray(items) || !items.length) return null;
  const list = h('ul', { class: 'group' }, items.map((it, i) => toRow(it, `${prefix}:${i}`)));
  resort(list, false);
  const count = h('span', { class: 'count' });
  const head = h('h2', {}, h('span', {}, title), count);
  const sec = h('section', { 'data-count-for': '1' }, head, list);
  sec._count = count; sec._list = list;
  return sec;
}
function updateCounts() {
  document.querySelectorAll('[data-count-for]').forEach(sec => {
    const boxes = sec._list.querySelectorAll('input[type=checkbox]');
    const done = [...boxes].filter(b => b.checked).length;
    sec._count.textContent = `${done} of ${boxes.length}`;
  });
}
const plainTicks = (w, title, prefix, items, ticks) =>
  tickSection(w, title, prefix, items, ticks, (it, id) => tickRow(w, id, ticks, String(it)));

function resetButton(w) {
  return h('div', {}, h('div', { class: 'space' }),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => {
      if (confirm(`Clear all ticks for ${w.title}?`)) { resetWeek(w); render(); }
    } }, `Reset this week (${w.title})`));
}

/* ---------- tabs ---------- */
function renderShop(w) {
  const t = loadTicks(w), out = [];
  const shop = Array.isArray(w.shop) ? w.shop : [];
  const stores = [];
  shop.forEach((it, i) => { const s = it.store || 'Shopping'; let g = stores.find(x => x.s === s); if (!g) stores.push(g = { s, items: [] }); g.items.push([it, i]); });
  stores.forEach(g => {
    const list = h('ul', { class: 'group' }, g.items.map(([it, i]) => tickRow(w, `shop:${i}`, t, it.item, it.qty, it.note)));
    resort(list, false);
    const count = h('span', { class: 'count' });
    const sec = h('section', { 'data-count-for': '1' }, h('h2', {}, h('span', {}, g.s), count), list);
    sec._count = count; sec._list = list;
    out.push(sec);
  });
  const pantry = plainTicks(w, 'Pantry check', 'pantry', w.pantry, t);
  if (pantry) out.push(pantry);
  if (!out.length) out.push(h('div', { class: 'card' }, h('p', {}, 'No shopping list for this week yet.')));
  const sd = shopDay(w);
  if (hasCook(w, sd)) {
    out.push(h('div', { class: 'space' }), h('button', { class: 'btn', type: 'button', onclick: () => go(sd) }, `On to the ${DAY3[sd]} cook`));
  }
  out.push(resetButton(w));
  return out;
}

function renderCook(w, day) {
  const c = (w.cook && w.cook[day]) || {};
  const t = loadTicks(w), out = [];
  if (!Object.keys(c).length) {
    return [h('div', { class: 'card' }, h('p', {}, `No ${DAYFULL[day]} cook notes for this week.`)), resetButton(w)];
  }
  const hasHead = c.title || c.makes || c.feeds || c.minutes;
  if (hasHead) out.push(h('div', { class: 'card' }, c.title ? h('p', { class: 'title' }, c.title) : null,
    c.makes ? h('p', {}, h('b', {}, 'Makes: '), c.makes) : null,
    c.feeds ? h('p', {}, h('b', {}, 'Feeds: '), c.feeds) : null,
    c.minutes ? h('p', { class: 'meta', style: 'margin-top:4px' }, `About ${c.minutes} minutes`) : null));
  const secs = [
    plainTicks(w, 'Before you start', `cook:${day}:before`, c.before, t),
    plainTicks(w, 'Ingredients', `cook:${day}:need`, c.need, t),
    plainTicks(w, 'Steps', `cook:${day}:steps`, c.steps, t),
    plainTicks(w, 'After cooking', `cook:${day}:after`, c.after, t),
  ];
  out.push(...secs.filter(Boolean));
  out.push(resetButton(w));
  return out;
}

function cookLine(w, d) {
  const c = w.cook && w.cook[d];
  if (!c || !Object.keys(c).length) return null;
  return h('span', {}, h('i', {}, 'Cook'), h('b', {}, c.title || 'Cook day'));
}

// The next cook day from today on, looking into following weeks too.
function nextCook() {
  for (let wi = S.real; wi < S.weeks.length; wi++) {
    const w = S.weeks[wi];
    for (let di = 0; di < 7; di++) {
      const date = addDays(w.weekStart, di), day = DAYS[di], c = w.cook && w.cook[day];
      if (date >= S.today && c && Object.keys(c).length) return { wi, day, date, c };
    }
  }
  return null;
}
function nextCookCard() {
  if (!isRealWeek()) return null;
  const n = nextCook(); if (!n) return null;
  const d = diffDays(n.date, S.today);
  const when = d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `In ${d} days`;
  const what = (n.day === shopDay(S.weeks[n.wi]) ? 'Shop, then ' : '') + (n.c.title || 'cook');
  return h('button', { class: 'next', type: 'button', onclick: () => { S.cur = n.wi; go(n.day === shopDay(S.weeks[n.wi]) ? 'shop' : n.day); } },
    h('span', { class: 'next-l' }, h('small', {}, 'Next cook'), h('b', {}, `${DAYFULL[n.day]}: ${what}`)),
    h('span', { class: 'next-r' }, when, icon(ICON.next, 2)));
}

function renderWeek(w) {
  const out = [];
  const nc = nextCookCard(); if (nc) out.push(nc);
  const mealsOf = d => (w.meals && w.meals[d]) || {};
  if (isRealWeek() || containsToday(w)) {
    const m = mealsOf(dayKey(S.today));
    out.push(h('h2', {}, h('span', {}, `Today, ${DAYFULL[dayKey(S.today)]}`)),
      h('ul', { class: 'group plain' },
        h('li', { class: 'dayrow wide' }, h('span', { class: 'd' }, 'Lunch'), h('span', { class: 'm' }, h('span', { class: m.lunch ? '' : 'free' }, m.lunch || 'Free'))),
        h('li', { class: 'dayrow wide' }, h('span', { class: 'd' }, 'Dinner'), h('span', { class: 'm' }, h('span', { class: m.dinner ? '' : 'free' }, m.dinner || 'Free')))));
  }
  if (w.notes) out.push(h('h2', {}, h('span', {}, 'Notes')), h('div', { class: 'card' }, h('p', {}, w.notes)));
  const rows = DAYS.map(d => {
    const m = mealsOf(d), date = addDays(w.weekStart, DAYS.indexOf(d));
    return h('li', { class: 'dayrow' + (date === S.today ? ' today' : '') },
      h('span', { class: 'd' }, DAY3[d]),
      h('span', { class: 'm' },
        h('span', {}, h('i', {}, 'Lunch'), m.lunch ? m.lunch : h('span', { class: 'free' }, 'Free')),
        h('span', {}, h('i', {}, 'Dinner'), m.dinner ? m.dinner : h('span', { class: 'free' }, 'Free')),
        cookLine(w, d)));
  });
  out.push(h('h2', {}, h('span', {}, 'The week')), h('ul', { class: 'group plain' }, rows));
  if (Array.isArray(w.daily) && w.daily.length) out.push(h('h2', {}, h('span', {}, 'Every day')), h('ul', { class: 'group plain' }, w.daily.map(x => h('li', { class: 'row' }, x))));
  if (Array.isArray(w.treats) && w.treats.length) out.push(h('h2', {}, h('span', {}, 'Sweet treats')), h('ul', { class: 'group plain' }, w.treats.map(x => h('li', { class: 'row' }, x))));
  if (Array.isArray(w.reheat) && w.reheat.length) out.push(h('h2', {}, h('span', {}, 'Reheating')), h('ul', { class: 'group plain' }, w.reheat.map(x => h('li', { class: 'row' }, x))));
  if (Array.isArray(w.reminders) && w.reminders.length) {
    const sorted = [...w.reminders].sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day));
    out.push(h('h2', {}, h('span', {}, 'Reminders')), h('ul', { class: 'group plain' }, sorted.map(r => h('li', { class: 'rem' }, h('span', { class: 'd' }, DAY3[r.day] || r.day), h('span', {}, r.text)))));
  }
  out.push(resetButton(w));
  return out;
}

/* ---------- pinned reminders: due today or tomorrow, from any loaded week ---------- */
function pinned() {
  const tomorrow = addDays(S.today, 1), out = [];
  S.weeks.forEach(w => (w.reminders || []).forEach(r => {
    const i = DAYS.indexOf(r.day); if (i < 0) return;
    const date = addDays(w.weekStart, i);
    if (date === S.today) out.push([0, 'Today', r.text]);
    else if (date === tomorrow) out.push([1, 'Tomorrow', r.text]);
  }));
  out.sort((a, b) => a[0] - b[0]);
  return out.map(([, when, text]) => h('div', { class: 'pin', role: 'note' }, h('small', {}, when), text));
}

/* ---------- shell ---------- */
function renderHead() {
  const w = viewing();
  const head = $('#head');
  head.className = 'head';
  head.replaceChildren(
    h('div', {}, h('h1', {}, w.title), h('div', { class: 'sub' }, `Week of Sun ${fmt(w.weekStart)}`)),
    h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Previous week', disabled: S.cur <= 0, onclick: () => { S.cur--; render(); } }, icon(ICON.prev, 2)),
    h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Next week', disabled: S.cur >= S.weeks.length - 1, onclick: () => { S.cur++; render(); } }, icon(ICON.next, 2)));
}
function renderBanners() {
  const b = $('#banners'); b.replaceChildren();
  const w = viewing(), real = S.weeks[S.real];
  if (!S.covered) {
    b.append(h('div', { class: 'banner warn' }, `No week file covers today (${fmt(S.today)}). Showing the nearest week, ${real.title}.`));
  }
  if (S.cur !== S.real) {
    b.append(h('div', { class: 'banner info' }, `Previewing ${w.title}. Ticks here are saved for this week only.`,
      h('div', {}, h('button', { class: 'btn small', type: 'button', onclick: () => { S.cur = S.real; render(); } }, `Back to ${real.title}`))));
  }
}
function renderTabs() {
  const nav = $('#tabs');
  nav.replaceChildren(...tabsFor(viewing()).map(t => h('button', { type: 'button', 'aria-current': t.id === S.tab ? 'page' : null, onclick: () => go(t.id) },
    icon(t.id === 'week' ? ICON.week : t.id === 'shop' ? ICON.shop : ICON.cook), h('span', {}, t.label))));
}
function go(tab) {
  S.tab = tab;
  try { sessionStorage.setItem('prep-tab', JSON.stringify({ tab, date: S.today })); } catch (e) {}
  render(); window.scrollTo(0, 0);
}
function render() {
  const w = viewing();
  if (!tabsFor(w).some(t => t.id === S.tab)) S.tab = 'week';   // this week does not cook on that day
  renderHead(); renderBanners(); renderTabs();
  $('#pinned').replaceChildren(...pinned());
  const body = S.tab === 'week' ? renderWeek(w) : S.tab === 'shop' ? renderShop(w) : renderCook(w, S.tab);
  $('#view').replaceChildren(...body);
  updateCounts();
  document.title = `Prep, ${w.title}`;
  wantWake(isCookTab(S.tab));
}
const $ = s => document.querySelector(s);

/* ---------- start ---------- */
async function start() {
  try {
    S.weeks = await loadWeeks();
    if (!S.weeks.length) throw new Error('no weeks');
  } catch (e) {
    $('#view').replaceChildren(h('div', { class: 'card' }, h('p', {}, 'Could not load the week files. Open the app once while online.'),
      h('div', { class: 'space' }), h('button', { class: 'btn', type: 'button', onclick: () => location.reload() }, 'Try again')));
    return;
  }
  const r = resolve(S.weeks, S.today);
  S.real = S.cur = r.index; S.covered = r.covered;
  S.tab = launchTab();
  render();
}

/* ---------- service worker and update notice ---------- */
function showVersion() {
  const foot = $('#foot'), c = 'serviceWorker' in navigator && navigator.serviceWorker.controller;
  if (!foot) return;
  if (!c) { foot.textContent = 'Not saved for offline yet. Open once online.'; return; }
  const ch = new MessageChannel();
  ch.port1.onmessage = e => { foot.textContent = `${String(e.data).replace('prepapp-v', 'Version ')} · works offline`; };
  c.postMessage('version', [ch.port2]);
}

function registerSW() {
  if (!('serviceWorker' in navigator) || window.top !== window.self) return;
  const note = $('#update');
  const show = () => { note.hidden = false; };
  let reloading = false, had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) { had = true; showVersion(); return; }   // first install: just note we are now saved offline
    if (reloading) return; reloading = true; location.reload();
  });
  $('#update-btn').addEventListener('click', () => {
    if (swReg && swReg.waiting) swReg.waiting.postMessage('skip'); else location.reload();
  });
  navigator.serviceWorker.register('sw.js').then(reg => {
    swReg = reg;
    if (reg.waiting && navigator.serviceWorker.controller) show();
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing; if (!nw) return;
      nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) show(); });
    });
    reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}

start().then(showVersion);
registerSW();
})();
