/* ---------- Zeichnen: neue Ansicht berechnen und nur Unterschiede übernehmen, damit Bewegungen weich laufen ---------- */
const EVENTS = ['onclick', 'onchange', 'oninput', 'onkeydown'];
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (EVENTS.includes(k)) el[k] = v;
    else if (k === 'value') continue;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false && x !== '').map(x => x instanceof Node ? x : String(x)));
  if (props && 'value' in props) el.value = el.want = props.value;
  return el;
}
const ICONS = {
  menu: 'M4 7h16M4 12h16M4 17h16', close: 'M6 6l12 12M18 6L6 18', down: 'M6 9l6 6 6-6', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', check: 'M5 12.5l4.5 4.5L19 7.5',
  start: 'M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6', plan: 'M12 4v16M8 20h8M5 7h14M5 7l-2.5 6a2.7 2.7 0 0 0 5 0zM19 7l-2.5 6a2.7 2.7 0 0 0 5 0z', monat: 'M4 17l5-5 4 3 7-8', buchungen: 'M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01',
  reisen: 'M4 8h16v11H4zM9 8V5h6v3M8.5 8v11M15.5 8v11', vermoegen: 'M4 7h14v12H4zM4 7l10-3v3M14 13h6M20 11v4', einstellungen: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4', mehr: 'M4.2 12a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0M11.2 12a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0M18.2 12a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0', sort: 'M8 5v14M8 19l-3-3M8 19l3-3M16 19V5M16 5l-3 3M16 5l3 3',
};
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icon'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', ICONS[name]); s.append(p);
  return s;
}
const keyOf = n => n.nodeType === 1 ? n.dataset.k : undefined;
function morph(a, b) {
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const e of EVENTS) if (a[e] !== b[e]) a[e] = b[e];
  const old = [...a.childNodes], keyed = new Map(old.filter(keyOf).map(n => [keyOf(n), n])), loose = old.filter(n => !keyOf(n));
  const next = [...b.childNodes].map(n => {
    const k = keyOf(n), i = k ? -1 : loose.findIndex(o => o.nodeName === n.nodeName), o = k ? keyed.get(k) : i >= 0 ? loose.splice(0, i + 1).pop() : null;
    if (!o || o.nodeName !== n.nodeName) return [n, null];
    keyed.delete(k); return [o, n];
  });
  const keep = new Set(next.map(x => x[0]));
  for (const o of old) if (!keep.has(o)) o.remove();
  next.forEach(([n, from], i) => { if (from) morph(n, from); if (a.childNodes[i] !== n) a.insertBefore(n, a.childNodes[i] || null); });
  if (b.want !== undefined && (a.want !== b.want || document.activeElement !== a || a.nodeName === 'SELECT')) { a.want = b.want; if (a.value !== b.want) a.value = b.want; }
}

/* ---------- Zustand der Ansicht ---------- */
const TABS = [['start', 'Start'], ['plan', 'Plan'], ['monat', 'Verlauf'], ['buchungen', 'Buchungen'], ['reisen', 'Reisen'], ['vermoegen', 'Vermögen'], ['einstellungen', 'Einstellungen']];
let ui = { tab: 'start', month: thisMonth(), scope: 'alle', year: String(new Date().getFullYear() + (new Date().getMonth() >= 8 ? 1 : 0)), part: 'uebersicht', exam: 'stand', vy: '', xm: false, whole: false, span: 'monat', sort: 'neu', q: '', cat: '', limit: 100,
  pre: null, ask: null, open: '', shut: '', sub: '', subShut: '', grp: null, menu: false, pop: '', opening: true, busy: null, done: null, err: null, sure: '', note: '', job13: false, newTrip: false, mix: null, since: SINCE, skip: [], newKind: 'aus', newTop: '' };
let doneTimer, openTimer;
class Fail extends Error { constructor(k, text, raw) { super(text); this.k = k; this.raw = raw; } }
const $k = k => [...document.querySelectorAll('[data-k]')].find(e => e.dataset.k === k);
const set = o => { Object.assign(ui, o); render(); };
/* Ab dieser Breite steht das Hauptmenü fest links, darunter als Leiste am unteren Rand */
const WIDE = matchMedia('(min-width: 1000px)');
WIDE.addEventListener('change', () => render());
/* Im Kopfbereich ist wenig Platz: gleicher Knopf, kurzes Wort */
function shortImport() { const b = importButton()[0]; b.className = 'btn last'; b.setAttribute('aria-label', 'Import: Kontoauszug importieren'); b.querySelector('b').textContent = 'Import'; return b; }
const QUICK = ['start', 'plan', 'monat', 'buchungen'];
const TOUCH = matchMedia('(any-pointer: coarse)').matches;
/* Vom Home-Bildschirm geöffnet */
if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) document.documentElement.classList.add('app');
/* Liegt unter der App ein Streifen des Systems (siehe stil.css), ist der Home-Balken schon dort: Dann braucht die Leiste keinen eigenen Abstand mehr. Beginnt die Seite erst unter der Statusleiste (Abstand oben 0), fehlt unten nichts. */
function stripBelow(top) { const miss = screen.height - innerHeight; return innerHeight > innerWidth && top >= 20 && Math.abs(miss - top) <= 4; }
function fitBottom() {
  const root = document.documentElement, p = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top)'; root.append(p);
  const top = parseFloat(getComputedStyle(p).paddingTop) || 0; p.remove();
  if (stripBelow(top)) root.style.setProperty('--under', '0px'); else root.style.removeProperty('--under');
}
if (TOUCH && document.documentElement.classList.contains('app')) { fitBottom(); window.addEventListener('resize', fitBottom); }
const tick = () => new Promise(r => setTimeout(r));
/* Umschalter und Pfeile lassen die Seite dort, wo sie ist: Der gedrückte Knopf k bleibt an seiner Stelle, auch wenn sich darüber etwas ändert. */
let staying = false;
function stay(k, fn) {
  const at = () => $k(k)?.getBoundingClientRect().top, was = at(); staying = true;
  try { fn(); } finally { staying = false; }
  const by = at() - was; if (by) { window.scrollBy(0, by); $k('page').scrollTop += by; }
}
function go(o) {
  const back = ui.menu;
  Object.assign(ui, { open: '', shut: '', sub: '', subShut: '', grp: null, menu: false, pop: '', busy: null, done: null, err: null, sure: '', note: '', ask: null, pre: null, limit: 100, empty: false, newTrip: false, mix: null, skip: [], opening: true }, 'year' in o ? { whole: false } : null, o);
  clearTimeout(openTimer); openTimer = setTimeout(() => set({ opening: false }), 1800);
  render(); if (!staying) { window.scrollTo(0, 0); $k('page').scrollTop = 0; }
  if (back || o.tab) document.querySelector('main').focus({ preventScroll: true });
}
const settle = o => { ui.opening = false; set(o); };                       // Änderung innerhalb der Ansicht: Listen nicht nochmals einblenden
function ok(k, text) { ui.done = { k, text }; ui.err = null; clearTimeout(doneTimer); doneTimer = setTimeout(() => set({ done: null }), 3000); }
function fail(e, k) {
  const at = e.k || k; ui.done = null; ui.err = { k: at, text: e.message, raw: e.raw, n: (ui.err?.n || 0) + 1 };
  render(); setTimeout(() => $k(at)?.focus());
}
/* Eingabe übernehmen und direkt daneben bestätigen */
function commit(k, fn) {
  ui.opening = false;
  try { const say = fn(); if (save() || demo) ok(say?.k || k, say?.text ? say.text : demo ? 'Übernommen, Beispiel wird nicht gespeichert' : 'Gespeichert'); render(); } catch (e) { fail(e, k); }
}
/* Knopf mit Füllbalken: Der Balken rückt vor, solange gearbeitet wird, und füllt sich ganz, sobald es geschafft ist. Ein zweiter Klick löst nichts aus.
   Arbeiten, nach denen der Knopf verschwindet, rufen vorher selbst step(1) auf, damit der volle Balken noch zu sehen ist. */
const FULL = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300;
async function run(k, fn) {
  if (ui.busy) return;
  const me = ui.busy = { k, p: 0.1 }; ui.done = ui.err = null; render(); await tick();
  const creep = setInterval(() => { if (me.p >= 0.9) return; me.p += (0.9 - me.p) * 0.15; $k(k)?.querySelector('.fill')?.style.setProperty('--p', me.p); }, 160);
  const step = async p => { if (ui.busy !== me || me.p === 1) return; me.p = Math.max(me.p, p); render(); await (p === 1 ? new Promise(r => setTimeout(r, FULL)) : tick()); };
  try { const text = await fn(step); if (text) await step(1); ui.busy = null; if (text) ok(k, text); render(); }
  catch (e) { ui.busy = null; fail(e, k); }
  finally { clearInterval(creep); }
}
window.addEventListener('storage', e => { if (e.key !== KEY || demo) return; try { S = e.newValue ? checkState(JSON.parse(e.newValue)) : emptyState(); lastRaw = e.newValue; render(); } catch { load(); render(); } });
for (const [on, ev] of [[document, 'visibilitychange'], [window, 'pageshow'], [window, 'focus']]) on.addEventListener(ev, () => { if (document.visibilityState === 'visible' && !ui.busy && refresh()) render(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && (ui.menu || ui.pop)) { const k = ui.menu ? 'tab-mehr' : ui.pop; settle({ menu: false, pop: '' }); $k(k)?.focus(); } });
document.addEventListener('click', e => { if (ui.pop && !e.target.closest('.pop')) settle({ pop: '' }); });

/* Bildschirmtastatur: unten so viel Platz lassen, dass sich jedes Feld über die Tastatur schieben lässt */
if (TOUCH && window.visualViewport) visualViewport.addEventListener('resize', () => {
  const kb = Math.max(0, Math.round(innerHeight - visualViewport.height * visualViewport.scale)), open = kb > 100;
  document.documentElement.style.setProperty('--kb', (open ? kb : 0) + 'px');
  const f = document.activeElement;
  if (open && f?.matches('.page input, .page select')) { const under = f.getBoundingClientRect().bottom + 24 - visualViewport.offsetTop - visualViewport.height; if (under > 0) $k('page').scrollTop += under; }
  if (!open) window.scrollTo(0, 0);
});

/* ---------- Bausteine ---------- */
const chf = r => 'CHF\u00a0' + money(Math.round(r / 100) * 100).slice(0, -3);      // Übersicht: ganze Franken
const exact = (r, plus) => 'CHF\u00a0' + money(r, plus);                          // Details: mit Rappen
const status = k => h('span', { class: 'status' + (ui.err?.k === k ? ' fail' : ' side'), role: 'status', 'data-k': 'st-' + k }, ui.err?.k === k ? ui.err.text : ui.done?.k === k ? ui.done.text : null);
const plainBtn = (k, label, onclick, cls = 'btn', more) => h('button', { type: 'button', class: cls, 'data-k': k, onclick, ...more }, label);
function action(k, label, fn, main, off) {
  const b = ui.busy?.k === k;
  return [h('button', { type: 'button', class: 'btn' + (main ? ' main' : ''), 'data-k': k, disabled: off, 'aria-busy': b ? 'true' : undefined, onclick: () => run(k, fn) }, h('span', { class: 'fill', style: `--p:${b ? ui.busy.p : 0}` }), h('b', {}, label)), status(k)];
}
function filePick(k, label, accept, fn, main) {
  const parts = action(k, label, null, main);
  parts[0].onclick = () => {
    if (ui.busy) return;
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.hidden = true; document.body.append(i);
    i.oncancel = () => i.remove();
    i.onchange = () => { const f = i.files[0]; i.remove(); if (f) run(k, step => fn(f, step)); };
    i.click();
  };
  return parts;
}
/* Heikles bestätigen, ohne Pop-up */
function sure(k, label, question, yes, fn) {
  return ui.sure === k ? h('div', { 'data-k': 'sure-' + k }, h('p', { style: 'margin-bottom:10px' }, question), h('div', { class: 'row' }, plainBtn(k + '-ja', yes, () => { ui.sure = ''; fn(); }, 'btn main'), plainBtn(k + '-nein', 'Abbrechen', () => settle({ sure: '' }))))
    : h('div', { class: 'row', 'data-k': 'ask-' + k }, plainBtn(k, label, () => settle({ sure: k })), status(k));
}
function field(k, label, value, onsave, more) {
  const e = ui.err?.k === k;
  return h('label', { class: 'field', 'data-k': 'f-' + k }, h('span', {}, label), h('input', { 'data-k': k, class: e ? 'shake' + (ui.err.n % 2 + 1) : '', 'aria-invalid': e ? 'true' : undefined, value: e && ui.err.raw !== undefined ? ui.err.raw : value,
    onchange: ev => { const v = ev.target.value; commit(k, () => onsave(v)); }, ...more }), status(k));
}
const amountField = (k, label, r, fn, neg, hint = 0) => field(k, label, r ? money(r) : '', v => {
  const n = v.trim() ? parseAmount(v) : 0;
  if (n === null) throw new Fail(k, 'Bitte einen Betrag eingeben, zum Beispiel 1\'065.50', v);
  if (n < 0 && !neg) throw new Fail(k, 'Bitte einen Betrag ohne Minus eingeben', v);
  fn(n);
}, { inputmode: 'decimal', placeholder: hint ? money(hint) : '0.00', autocomplete: 'off' });
const pick = (k, label, v, opts, fn) => h('label', { class: 'field', 'data-k': 'f-' + k }, h('span', {}, label), h('span', { class: 'pick' }, h('select', { 'data-k': k, onchange: e => { const x = e.target.value; commit(k, () => fn(x)); } , value: String(v) },
  opts.map(([id, n]) => h('option', { value: String(id), 'data-k': 'o' + id }, n))), icon('down')), status(k));
const chips = (k, cur, opts, fn) => h('div', { class: 'chips', role: 'group' }, opts.map(([id, n]) => plainBtn(k + '-' + id, n, () => fn(id), 'chip', { 'aria-pressed': String(cur === id) })));
const segments = (k, cur, opts, fn) => h('div', { class: 'seg', role: 'group', 'data-k': k, style: `--n:${opts.length};--at:${Math.max(0, opts.findIndex(o => o[0] === cur))}` }, h('i', {}), opts.map(([id, n]) => plainBtn(k + '-' + id, n, () => stay(k + '-' + id, () => fn(id)), '', { 'aria-pressed': String(cur === id) })));
const toggle = (k, label, on, fn) => h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-checked': String(on), 'data-k': k, onclick: () => fn(!on) }, h('i', {}), h('span', {}, label));
const bar = (part, over, text) => h('span', { class: 'track' + (over ? ' over' : ''), role: 'img', 'aria-label': text }, h('i', { style: `--v:${Math.max(0, Math.min(1, part || 0)).toFixed(4)}` }));
const at = i => `--i:${Math.min(i, 9)}`;
/* Karte, die aufklappt. Der Inhalt bleibt beim Zuklappen stehen, bis die Bewegung fertig ist. inner: Karte in einer aufgeklappten Karte */
function fold(k, i, head, body, inner) {
  const [on, off] = inner ? ['sub', 'subShut'] : ['open', 'shut'], open = ui[on] === k;
  return h('div', { class: 'card in', style: at(i), 'data-k': 'card-' + k },
    h('button', { type: 'button', class: 'head', 'aria-expanded': String(open), 'data-k': 'h-' + k, onclick: () => settle({ [on]: open ? '' : k, [off]: ui[on], sure: '', ...(inner ? {} : { sub: '', subShut: '' }) }) }, h('span', { class: 'grow' }, head), icon('down')),
    h('div', { class: 'fold' + (open ? ' open' : ''), inert: !open }, h('div', {}, (open || ui[off] === k) && h('div', { class: 'inner' }, body()))));
}
/* Karte, die eine andere Seite öffnet: hebt sich zuerst kurz ab. Ist to eine Funktion, läuft sie sofort, denn die Dateiauswahl geht nur direkt beim Tippen auf. */
function goCard(k, i, head, to) {
  return h('div', { class: 'card go in' + (ui.lift === k ? ' lift' : ''), style: at(i), 'data-k': 'card-' + k },
    h('button', { type: 'button', class: 'head', 'data-k': 'h-' + k, onclick: () => { if (typeof to === 'function') return to(); settle({ lift: k }); setTimeout(() => { ui.lift = ''; go(to); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160); } }, h('span', { class: 'grow' }, head), icon('right')));
}
const line = (name, amount) => h('span', { class: 'line' }, h('span', { class: 'name' }, name), h('span', { class: 'num' }, amount));
const pairs = list => h('dl', { class: 'pairs' }, list.filter(Boolean).map(([n, v, cls]) => [h('dt', { class: cls }, n), h('dd', { class: 'num ' + (cls || '') }, v)]));
const noteCard = (k, ...kids) => h('div', { class: 'card pad in', 'data-k': 'note-' + k }, kids);
/* Grosser Betrag: die Währung kleiner, damit die Zahl trägt */
const bigNum = t => /^CHF\u00a0/.test(t) ? [h('small', {}, 'CHF\u00a0'), t.slice(4)] : t;
/* Kennzahlen im Kopfbereich */
const figures = list => h('dl', { class: 'figures' }, list.filter(Boolean).map(([n, v]) => h('div', {}, h('dt', {}, n), h('dd', {}, v))));
const catList = kinds => S.cats.filter(c => kinds.includes(c.k)).map(c => [c.id, c.n]);
/* Kategorien nach Oberkategorie: [Kennung, Name, Mitglieder]. Eine Gruppe mit nur einem Mitglied steht für sich. */
const KINDS = { ein: 'Einnahmen', anlage: 'Sparen', neutral: 'Zählt nicht mit' };
function catGroups(kinds, use = () => true) {
  const out = [], put = (id, n, list) => { const l = list.filter(([c]) => use(c)); if (l.length) out.push(l.length === 1 ? { id: l[0][0].id, n: l[0][0].n, list: l } : { id, n, list: l }); }, one = c => [c, c.n];
  if (kinds.includes('aus')) {
    for (const c of topsOf(S)) put('g:' + c.id, c.n, [...kidsOf(S, c).map(one), [c, kidsOf(S, c).length ? 'Allgemein' : c.n]]);
    for (const c of looseOf(S)) put(c.id, c.n, [one(c)]);
    put(OPEN, '', S.cats.filter(c => c.id === OPEN).map(one));
  }
  for (const k of ['ein', 'anlage', 'neutral']) if (kinds.includes(k)) { const l = S.cats.filter(c => c.k === k).map(one); if (kinds.length > 1) put('k:' + k, KINDS[k], l); else for (const x of l) put(x[0].id, x[0].n, [x]); }
  return out;
}
/* Ausgaben als Karten: immer unter der Oberkategorie, auch wenn nur eine Unterkategorie vorkommt. sub = hat Unterkategorien zum Aufklappen */
const catTree = use => catGroups(['aus'], use).map(g => { const up = g.list.length === 1 && parentOf(S, g.list[0][0]); return up ? { ...g, id: 'g:' + up.id, n: up.n, sub: true } : { ...g, sub: g.list.length > 1 }; });
const inCat = (key, c) => key.startsWith('g:') ? c.id === key.slice(2) || c.p === key.slice(2) : key.startsWith('k:') ? c.k === key.slice(2) : c.id === key;
const catName = key => key.startsWith('k:') ? KINDS[key.slice(2)] : S.cats.find(c => c.id === key.replace(/^g:/, ''))?.n;
/* Zuerst die Oberkategorie antippen, dann die Unterkategorie */
function catPick(k, cur, kinds, fn) {
  const first = g => g.list[0][0].k === 'ein' ? 1 : 0;
  const groups = catGroups(kinds); if (kinds[0] === 'ein') groups.sort((a, b) => first(b) - first(a));
  const mine = groups.find(g => g.list.some(([c]) => c.id === cur)), on = ui.grp?.k === k && groups.find(g => g.id === ui.grp.id) || mine, take = id => { ui.grp = null; fn(id); };
  return h('div', { class: 'levels' }, chips(k, on?.id, groups.map(g => [g.id, g.n]), id => { const g = groups.find(z => z.id === id); if (g.list.length > 1) settle({ grp: { k, id } }); else take(id); }),
    on?.list.length > 1 && h('div', { class: 'under', 'data-k': 'under-' + k }, chips(k, cur, on.list.map(([c, n]) => [c.id, n]), take)));
}
const importButton = main => filePick('import', 'Kontoauszug importieren', '.csv,.txt,.xml,text/csv,text/xml,application/xml,text/plain', startImport, main);

const monthSpan = (a, b) => a === b ? showMonth(a) : `${a.slice(0, 4) === b.slice(0, 4) ? MONTHS[+a.slice(5) - 1] : showMonth(a)} bis ${showMonth(b)}`;
/* Referenzzeitraum: Einstellung, Verweis darauf und Karte, die schon eingetragene Beträge anpasst */
const refLink = k => plainBtn(k, 'Referenzzeitraum ändern', () => go({ tab: 'einstellungen', open: 'ref' }), 'link');
function refSetting() {
  const { from, to } = refOf(S), { months, rows } = refDaily(S), first = firstDay(S).slice(0, 7), low = [REF.from, from, ...(S.tx.length ? [first] : [])].sort()[0], now = thisMonth(), high = [now, to, REF.to].sort().at(-1);
  const all = Array.from({ length: gapOf(low, high) + 1 }, (_, i) => shiftMonth(low, i)).map(m => [m, showMonth(m)]), late = months.length ? months.at(-1) < to : false;
  const change = (k, a, b) => { if (a > b) throw new Fail(k, 'Der erste Monat liegt nach dem letzten'); if (gapOf(a, b) >= REF_MAX) throw new Fail(k, `Höchstens ${REF_MAX} Monate`); setRef(S, a, b); };
  return h('section', { 'data-k': 'referenz' }, h('h2', {}, 'Übliche Ausgaben'), h('div', { class: 'list' }, fold('ref', 0, [h('span', { class: 'name' }, 'Referenzzeitraum'), h('br'), h('span', { class: 'side' }, monthSpan(from, to))], () => [
    h('p', {}, 'Diese Monate zeigen, was für dich üblich ist. Sie gelten für Verlauf, Planung, Sparplan und Reisen.'),
    h('div', { class: 'fields' }, pick('ref-from', 'Erster Monat', from, all, v => change('ref-from', v, to)), pick('ref-to', 'Letzter Monat', to, all, v => change('ref-to', from, v))),
    h('p', { class: 'side' }, !months.length ? 'Aus diesem Zeitraum ist noch kein ganzer Monat importiert. Bis dahin zählen die Monate davor.' : `Berechnet aus ${many(months.length, 'Monat', 'Monaten')}, ${monthSpan(months[0], months.at(-1))}.${late ? ` ${showMonth(shiftMonth(months.at(-1), 1))} zählt mit, sobald der Monat vorbei und ganz importiert ist.` : ''}`),
    rows.length > 0 && [h('h3', {}, 'Pro Monat'), pairs([...catGroups(['aus']).map(g => [g.id === OPEN ? 'Übriges' : g.n, rows.filter(z => g.list.some(([c]) => c === z.c)).reduce((n, z) => n + z.a, 0)]).filter(x => x[1]).map(([n, a]) => [n, chf(a)]), ['Alltag zusammen', chf(rows.reduce((n, z) => n + z.a, 0)), 'sum']])]])));
}
function refCard(k, i, gaps) {
  if (!gaps.length) return null;
  const on = g => g.put && !ui.skip.includes(g.id), some = gaps.filter(on), { from, to } = refOf(S);
  return fold(k, i, [h('span', { class: 'name' }, 'An übliche Ausgaben anpassen'), h('br'), h('span', { class: 'side' }, `${many(gaps.length, 'Betrag weicht', 'Beträge weichen')} von ${monthSpan(from, to)} ab`)], () => [
    gaps.map(g => g.put ? toggle(`${k}-${g.id}`, [g.n, h('br'), h('span', { class: 'side' }, `${chf(g.now)}, üblich ${chf(g.a)}`)], on(g), v => settle({ skip: v ? ui.skip.filter(z => z !== g.id) : [...ui.skip, g.id] }))
      : h('p', { class: 'side' }, `${g.n}: ${chf(g.now)}, üblich ${chf(g.a)}. Verteilt auf mehrere Posten, bitte selbst anpassen.`)),
    gaps.some(g => g.put) && h('div', { class: 'row' }, action(k + '-ok', 'Übernehmen', async step => { await step(1); for (const g of some) g.put(); save(); ok('ref-done', 'Angepasst'); settle({ skip: [], open: '' }); return null; }, true, !some.length || broken)), refLink(k + '-link')]);
}

/* ---------- Seite ---------- */
function render() {
  const need = !S.tx.length && !ui.pre && !['einstellungen', 'planung', 'vermoegen', 'pruefung', 'plan'].includes(ui.tab) && !(ui.tab === 'start' && S.exam);
  const v = ui.pre ? viewPreview() : need ? viewStart() : { start: viewHome, monat: viewReview, plan: viewCompare, pruefung: viewExam, planung: viewPlan, buchungen: viewTx, reisen: viewTrips, vermoegen: viewWorth, einstellungen: viewSettings }[ui.tab]();
  const off = ui.menu, tab = navOf(ui.tab), name = ui.pre ? 'Import prüfen' : TABS.find(t => t[0] === tab)[1];
  const wide = WIDE.matches, title = need || (ui.tab === 'start' && !ui.pre) ? 'Finanzplaner' : name, fetchable = ['start', 'monat', 'buchungen'].includes(ui.tab) && !need && !ui.pre;
  const item = id => h('button', { type: 'button', class: 'item', 'data-k': 'nav-' + id, 'aria-current': tab === id && !ui.pre ? 'page' : undefined, onclick: () => go({ tab: id, cat: '', q: '' }) }, icon(id), TABS.find(t => t[0] === id)[1]);
  const quick = (id, label, symbol, on, onclick, more) => h('button', { type: 'button', 'data-k': 'tab-' + id, 'aria-current': on ? 'page' : undefined, onclick, ...more }, h('i', {}, icon(symbol)), label);
  const step = (n, label, k) => h('button', { type: 'button', class: 'round', 'aria-label': label, 'data-k': k, onclick: () => stay(k, () => v.period[1](n)) }, icon(n < 0 ? 'left' : 'right'));
  const next = h('div', { id: 'app', class: wide ? 'wide' : '' }, h('div', { class: 'band', 'aria-hidden': 'true' }),
    h('div', { class: 'page', 'data-k': 'page' }, h('header', { inert: off }, h('div', { class: 'wrap' },
      h('div', { class: 'bar' + (v.period ? ' period' : '') }, v.period ? [step(-1, 'Zurück', 'prev'), h('h1', { 'aria-label': title + ', ' + v.period[0] }, v.period[0]), step(1, 'Weiter', 'next')] : h('h1', {}, title),
        !wide && fetchable && shortImport()),
      v.label && h('p', { class: 'label', 'data-k': 'label' }, v.label), h('p', { class: 'main-num' + (v.word ? ' word' : ''), 'data-k': 'number' }, bigNum(v.number)), v.sub && (Array.isArray(v.sub) ? figures(v.sub) : h('p', { 'data-k': 'sub' }, v.sub)), v.meter !== undefined && bar(v.meter, false, 'Anteil des Zielbetrags'), v.foot && h('p', { class: 'foot', 'data-k': 'foot' }, v.foot))),
    h('main', { inert: off, tabindex: '-1', class: ui.opening ? 'opening' : '' }, h('div', { class: 'wrap' },
      error && h('div', { class: 'card pad', role: 'alert', 'data-k': 'error', style: 'margin-bottom:24px' }, h('p', { class: 'fail' }, error)),
      demo && h('div', { class: 'card pad', 'data-k': 'demo', style: 'margin-bottom:24px' }, h('div', { class: 'row' }, h('span', {}, 'Das sind erfundene Beispieldaten. Hier wird nichts gespeichert. Importierst du deinen Kontoauszug, endet das Beispiel.'), plainBtn('demo-aus', 'Beispiel beenden', () => { endDemo(); go({ tab: 'start' }); }))),
      ui.note && h('div', { class: 'card pad', role: 'status', 'data-k': 'note', style: 'margin-bottom:24px' }, h('p', {}, ui.note), plainBtn('note-zu', 'Verstanden', () => settle({ note: '' }), 'link')),
      doubleCard(), mailCard(), typeof postHint === 'function' && postHint(),
      !ui.pre && ui.later && !demo && h('div', { class: 'card pad', 'data-k': 'spaeter', style: 'margin-bottom:24px' }, h('p', {}, `Dein Auszug «${ui.later.name}» ist noch nicht gespeichert.`), h('div', { class: 'row' }, plainBtn('spaeter-ja', 'Prüfen und speichern', () => go({ pre: ui.later }), 'btn main'), plainBtn('spaeter-nein', 'Verwerfen', () => { dropOpen(); render(); }))),
      !need && !ui.pre && (ui.err?.k === 'import' || ui.done?.k === 'import') && h('div', { 'data-k': 'import-st', style: 'margin-bottom:24px' }, status('import')),
      tab === 'plan' && !need && !ui.pre && segments('bereich', ui.tab, AREAS, id => go({ tab: id })), v.top, h('div', { 'data-k': 'view-' + v.key }, v.body)))),
    wide ? h('nav', { class: 'rail', 'aria-label': 'Hauptmenü', 'data-k': 'rail' }, h('h2', {}, 'Finanzplaner'), TABS.map(t => item(t[0])), !need && !ui.pre && h('div', { class: 'foot' }, importButton(true)[0]))
      : h('nav', { class: 'tabs', 'aria-label': 'Ansichten', 'data-k': 'tabs', inert: off }, QUICK.map(id => quick(id, TABS.find(t => t[0] === id)[1], id, tab === id && !ui.pre, () => go({ tab: id, cat: '', q: '' }))),
        quick('mehr', 'Mehr', 'mehr', !QUICK.includes(tab), () => { settle({ menu: true }); setTimeout(() => $k('nav-' + tab)?.focus({ preventScroll: true }), 60); }, { 'aria-expanded': String(ui.menu) })),
    h('div', { class: 'shade' + (ui.menu ? ' open' : ''), onclick: () => settle({ menu: false }) }),
    !wide && h('div', { class: 'layer', 'data-k': 'layer' }, h('nav', { class: 'drawer' + (ui.menu ? ' open' : ''), 'aria-label': 'Hauptmenü', inert: !ui.menu }, h('div', { class: 'bar' }, h('h2', {}, 'Finanzplaner'), h('button', { type: 'button', class: 'round', 'aria-label': 'Menü schliessen', 'data-k': 'menu-zu', onclick: () => { settle({ menu: false }); $k('tab-mehr').focus(); } }, icon('close'))),
      TABS.map(t => item(t[0])))));
  morph(document.getElementById('app'), next);
}

/* ---------- Start und Import ---------- */
function endDemo() { demo = false; S = emptyState(); load(); }
function dropOpen() { ui.later = null; keepOpen(null); }
function viewStart() {
  return { key: 'start', label: 'Willkommen', number: 'Dein Geld im Blick', word: true, sub: 'Alles bleibt auf diesem Gerät.', body: [
    h('section', {}, h('h2', {}, 'Mit deinem Kontoauszug beginnen'), h('p', {}, 'Importiere die Datei aus dem E-Banking als XML (ISO) oder Excel CSV. Sie wird nur auf diesem Gerät gelesen und nirgends hingeschickt.'),
      typeof syncCfg === 'function' && !demo && h('p', { class: 'side' }, 'Schon auf einem anderen Gerät oder in einem anderen Browser importiert? Jeder speichert für sich, auch die App auf dem Home-Bildschirm und Safari. Richte dort unter «Einstellungen» den Abgleich ein und verbinde dann dieses Gerät.'),
      h('div', { class: 'row' }, importButton(true), !demo && !broken && plainBtn('demo-an', 'Beispiel ansehen', startDemo))),
    h('section', {}, h('h2', {}, 'So kommst du bei Raiffeisen zur Datei'), h('p', {}, 'Im E-Banking am Computer: Zahlungen, dann Datentransfer, dann «Download Kontodaten». Konto und Zeitraum wählen, als Format «XML (ISO)» in der Version 2019 nehmen und herunterladen. «Excel CSV» geht auch.')),
    h('section', { class: 'list' }, goCard('zu-pruefung', 0, h('span', { class: 'name' }, 'Sparplan erstellen'), { tab: 'pruefung' }), goCard('zu-plan', 1, h('span', { class: 'name' }, 'Ohne Auszug direkt planen'), { tab: 'planung' }), goCard('zu-sich', 2, h('span', { class: 'name' }, typeof syncCfg === 'function' ? 'Mit anderem Gerät verbinden oder Sicherung laden' : 'Sicherung laden'), { tab: 'einstellungen' }))] };
}
async function startImport(file, step) {
  if (/\.zip$/i.test(file.name)) throw new Fail('import', 'Bitte die ZIP-Datei zuerst per Doppelklick entpacken und die XML-Datei daraus wählen.');
  if (/\.(pdf|xlsx?)$/i.test(file.name)) throw new Fail('import', 'Dieses Format geht nicht. Bitte im E-Banking «XML (ISO)» oder «Excel CSV» herunterladen.');
  const buf = await file.arrayBuffer(); await step(0.5);
  if (demo) endDemo(); else refresh();                    // im Beispiel würde sonst nichts gespeichert
  const text = decode(buf);
  if (text.includes('\0')) throw new Fail('import', 'Diese Datei ist kein Kontoauszug. Bitte «XML (ISO)» oder «Excel CSV» wählen.');
  const pre = /^\ufeff?\s*</.test(text) ? { name: file.name, camt: readCamt(text) } : { name: file.name, csv: openCsv(text) };
  await step(1);
  /* Alles eindeutig: gleich speichern. Sonst zuerst zeigen, was unklar ist. */
  const r = readPre(pre);
  if (!broken && r.fresh.length && !r.res.bad.length && !r.doubt.length && r.res.balance !== false) return takeImport(pre, r);
  if (r.fresh.length || !r.ready) { ui.later = pre; keepOpen(pre); } else dropOpen();
  go({ pre });
}
function readPre(p) {
  const c = p.csv, ready = !c || (c.map.date >= 0 && c.map.text >= 0 && (c.map.amount >= 0 || (c.map.debit >= 0 && c.map.credit >= 0)));
  const res = p.camt || (ready ? readCsv(c) : { tx: [], bad: [], zero: 0 });
  const { fresh, known, doubt } = onlyNew(S.tx, res.tx);
  return { c, ready, res, known, doubt, fresh: p.both ? [...fresh, ...doubt.map(z => z.neu)] : fresh, dates: res.tx.map(t => t.d).sort() };
}
/* Buchungen speichern. Erst wenn sie sicher im Speicher liegen, meldet die App Erfolg. */
function takeImport(p, { res, fresh, known, doubt, dates }) {
  const id = uid(), before = S.tx.length, sum = f => exact(res.tx.reduce((s, t) => s + f(t.a), 0));
  addTx(S.tx, fresh.map(t => ({ ...t, i: id }))); const all = S.tx.slice(0, before);
  S.imports.push({ id, n: p.name, at: today() });
  const keep = JSON.stringify([all, S.trips]), checked = settleMail(S);
  if (!save()) { [S.tx, S.trips] = JSON.parse(keep); S.imports.pop(); throw new Error('Der Browser konnte den Auszug nicht speichern. Er ist nicht übernommen.'); }
  navigator.storage?.persist?.().catch(() => {});
  if (p.both) okayPairs(doubt.map(z => [z.old.i, id].sort().join(' ')));       // bewusst gespeichert, also nicht nochmals nachfragen
  dropOpen(); jump();
  go({ tab: 'start', note: `Gespeichert: ${many(fresh.length, 'neue Buchung', 'neue Buchungen')}${known + (p.both ? 0 : doubt.length) ? `, ${known + (p.both ? 0 : doubt.length)} waren schon da` : ''}.${checked ? ` ${checked === 1 ? 'Eine war' : checked + ' waren'} schon aus einer Mail erfasst und geprüft.` : ''}${res.balance ? ' Der Schlusssaldo stimmt.' : ` ${showDate(dates[0])} bis ${showDate(dates.at(-1))}, Eingänge ${sum(a => Math.max(a, 0))}, Ausgänge ${sum(a => Math.max(-a, 0))}.`}${res.pending ? ` Noch nicht verbucht und ausgelassen: ${res.pending}.` : ''}` });
  afterImport?.();
  return null;
}
const pairList = list => [h('div', { class: 'list' }, list.slice(0, 10).map(({ old, neu }) => h('div', { class: 'card pad' }, h('p', {}, `${showDate(neu.d)}, ${exact(neu.a, true)}`), h('p', { class: 'side any' }, 'Vorhanden: ' + (old.t || 'Ohne Text')), h('p', { class: 'side any' }, 'Im Auszug: ' + (neu.t || 'Ohne Text'))))),
  list.length > 10 && h('p', { class: 'side', style: 'margin-top:10px' }, `und ${list.length - 10} weitere`)];
/* Hinweis nach dem Abgleich, wenn zwei Geräte denselben Zeitraum in verschiedenen Formaten importiert haben */
function doubleCard() {
  const sets = ui.pre ? [] : doubles(), list = sets.flatMap(x => x.pairs); if (!list.length) return null;
  return h('div', { class: 'card pad', 'data-k': 'doppelte', style: 'margin-bottom:24px' }, h('p', {}, `${list.length} Buchungen sind wahrscheinlich doppelt: gleiches Datum und gleicher Betrag, aber aus zwei verschiedenen Auszügen.`),
    ui.showDoubles && h('div', { 'data-k': 'doppelte-liste' }, h('div', { class: 'list' }, list.slice(0, 10).map(({ old, neu }) => h('div', { class: 'card pad' }, h('p', {}, `${showDate(old.d)}, ${exact(old.a, true)}`), h('p', { class: 'side any' }, old.t || 'Ohne Text'), h('p', { class: 'side any' }, neu.t || 'Ohne Text')))), list.length > 10 && h('p', { class: 'side', style: 'margin-top:10px' }, `und ${list.length - 10} weitere`)),
    h('div', { class: 'row' }, plainBtn('doppelte-weg', 'Doppelte entfernen', () => { const n = dropDoubles(S, sets); if (save()) ui.note = `${many(n, 'doppelte Buchung', 'doppelte Buchungen')} entfernt.`; settle({ showDoubles: false }); }, 'btn main'),
      !ui.showDoubles && plainBtn('doppelte-zeigen', 'Ansehen', () => settle({ showDoubles: true })), plainBtn('doppelte-nein', 'Sind nicht doppelt', () => { okayPairs(sets.map(x => x.k)); settle({ showDoubles: false }); })));
}
/* Kontrolle: Buchungen aus Mails, die der Auszug nicht kennt */
function mailCard() {
  const list = ui.pre || demo ? [] : unconfirmed(S); if (!list.length) return null;
  const end = f => { f(); if (save()) ui.note = ''; settle({}); };
  return h('div', { class: 'card pad', 'data-k': 'mail-offen', style: 'margin-bottom:24px' }, h('p', {}, list.length === 1 ? 'Eine Buchung aus einer Bankmail steht nicht im Kontoauszug.' : `${list.length} Buchungen aus Bankmails stehen nicht im Kontoauszug.`),
    h('div', { class: 'list' }, list.slice(0, 10).map(t => h('div', { class: 'card pad' }, h('p', {}, `${showDate(t.d)}, ${exact(t.a, true)}`), h('p', { class: 'side any' }, t.t)))), list.length > 10 && h('p', { class: 'side', style: 'margin-top:10px' }, `und ${list.length - 10} weitere`),
    h('div', { class: 'row' }, plainBtn('mail-behalten', 'Behalten', () => end(() => { for (const t of list) t.i = 'mail-ok'; }), 'btn main'), plainBtn('mail-weg', 'Entfernen', () => end(() => { S.tx = S.tx.filter(t => !list.includes(t)); }))));
}
function viewPreview() {
  const p = ui.pre, { c, ready, res, fresh, known, doubt, dates } = readPre(p);
  const names = c && [[-1, 'keine'], ...c.rows[c.head].map((n, i) => [i, tidy(n) || 'Spalte ' + (i + 1)])];
  const col = (k, label) => h('label', { class: 'field' }, h('span', {}, label), h('span', { class: 'pick' }, h('select', { 'data-k': 'col-' + k, value: String(c.map[k]), onchange: e => { c.map[k] = +e.target.value; keepOpen(ui.pre); settle({}); } }, names.map(([v, n]) => h('option', { value: String(v) }, n))), icon('down')));
  return { key: 'pre', label: p.name, number: String(fresh.length), sub: (fresh.length === 1 ? 'neue Buchung' : 'neue Buchungen') + (fresh.length ? ', noch nicht gespeichert' : ''), body: [
    h('section', {},
      dates.length > 0 && [h('p', {}, `${showDate(dates[0])} bis ${showDate(dates.at(-1))}. Vergleiche die Summen kurz mit deinem Auszug.`),
        h('div', { class: 'card pad in' }, pairs([['Buchungen in der Datei', String(res.tx.length)], ['Eingänge', exact(res.tx.reduce((s, t) => s + Math.max(t.a, 0), 0))], ['Ausgänge', exact(res.tx.reduce((s, t) => s - Math.min(t.a, 0), 0))],
          known > 0 && ['Schon vorhanden, übersprungen', String(known)], res.zero > 0 && ['Ohne Betrag, ausgelassen', String(res.zero)], res.pending > 0 && ['Noch nicht verbucht, ausgelassen', String(res.pending)]]))],
      res.balance === true && h('p', { style: 'margin-top:14px' }, 'Saldokontrolle: Anfangssaldo und Buchungen ergeben genau den Schlusssaldo.'),
      res.balance === false && h('p', { class: 'warn', style: 'margin-top:14px' }, 'Saldokontrolle: Anfangssaldo und Buchungen ergeben nicht den Schlusssaldo. Es könnten Buchungen fehlen.'),
      doubt.length > 0 && [h('p', { style: 'margin-top:14px' }, `${doubt.length === 1 ? 'Eine Buchung hat' : doubt.length + ' Buchungen haben'} dasselbe Datum und denselben Betrag wie eine vorhandene, aber einen anderen Text. Das passiert, wenn du denselben Zeitraum einmal als XML und einmal als CSV importierst. Die App lässt sie weg, damit nichts doppelt zählt.`),
        toggle('both', 'Trotzdem speichern', !!p.both, v => { p.both = v; ui.later = p; keepOpen(p); settle({}); })],
      h('div', { class: 'row' }, action('take', fresh.length ? `${many(fresh.length, 'Buchung', 'Buchungen')} speichern` : 'Nichts Neues zu speichern', async step => { await step(1); return takeImport(p, readPre(p)); }, true, !fresh.length || broken), plainBtn('pre-aus', 'Abbrechen', () => { dropOpen(); go({}); }))),
    doubt.length > 0 && h('section', { 'data-k': 'doppelt' }, h('h2', {}, 'Wahrscheinlich schon vorhanden'), pairList(doubt)),
    res.bad.length > 0 && h('section', {}, h('h2', {}, 'Nicht lesbare Zeilen'), h('p', { class: 'fail' }, `Diese Zeilen fehlen im Import: ${res.bad.length}`), h('div', { class: 'list' }, res.bad.slice(0, 10).map(b => h('div', { class: 'card pad any side' }, `Zeile ${b.line}: ${b.cells}`)))),
    c && h('section', {}, h('h2', {}, 'Spalten'), h('p', {}, ready ? 'So hat die App die Datei gelesen. Falls etwas nicht stimmt, ändere es hier.' : 'Die Spalten wurden nicht automatisch erkannt. Bitte ordne sie zu.'),
      h('div', { class: 'fields' }, col('date', 'Datum'), col('text', 'Text'), col('amount', 'Betrag'), c.map.amount < 0 && [col('debit', 'Belastung'), col('credit', 'Gutschrift')])),
    fresh.length > 0 && h('section', {}, h('h2', {}, 'Vorschau'), h('div', { class: 'list' }, fresh.slice(0, 8).map((t, i) => h('div', { class: 'card pad in', style: at(i) }, h('div', { class: 'head', style: 'padding:0;min-height:0' }, h('span', { class: 'grow' }, line(t.t || 'Ohne Text', exact(t.a, true)), h('span', { class: 'side' }, showDate(t.d) + ' · ' + catOf(S, t).n)))))),
      fresh.length > 8 && h('p', { class: 'side', style: 'margin-top:10px' }, `und ${fresh.length - 8} weitere`))] };
}

/* ---------- Budget eines Monats, Teil der Ansicht «Verlauf» ---------- */
function budgetLine(spent, limit, word) {
  return !limit ? null : spent > limit ? h('span', { class: 'warn' }, `${chf(spent - limit)} über ${word}`) : h('span', { class: 'side' }, `noch ${chf(limit - spent)} von ${chf(limit)}`);
}
function monthParts() {
  const x = sums(S, ui.month), all = x.out + x.shift, pb = planBudget(S, ui.month), year = ui.month.slice(0, 4), fromTax = taxAccount(S, ui.month).get(ui.month)?.used || 0, spent = c => -x.by.get(c.id) || 0, lim = limits(S, c => pb ? pb.get(c.id) || 0 : c.b, !!pb), budget = lim.get;
  if (pb && fromTax) pb.set('steuern', Math.max(pb.get('steuern') || 0, fromTax));      // aus der Rückstellung bezahlt, also nicht über dem Budget
  const open = S.cats.find(c => c.id === OPEN), tax = pb && S.plans[year].tax, units = [...topsOf(S), ...looseOf(S), ...(spent(open) || budget(open) ? [open] : [])].map(c => { const kids = kidsOf(S, c); return { c, kids, s: kids.reduce((n, z) => n + spent(z), spent(c)), b: lim.total(c) }; }), total = units.reduce((n, u) => n + u.b, 0);
  const inn = S.cats.filter(c => c.k === 'ein' && x.by.get(c.id)), inv = S.cats.filter(c => c.k === 'anlage' && !(S.exam && c === examCat(S)) && (x.by.get(c.id) || pb?.get(c.id)));
  const tooMuch = c => budget(c) > 0 && spent(c) > budget(c), idle = u => !u.s && !u.b && !u.kids.some(spent), byOver = (list, over) => [...list.filter(over), ...list.filter(z => !over(z))];
  /* Überschrittene Budgets zuerst, Kategorien ohne Ausgabe und ohne Budget erst auf Wunsch */
  const shown = byOver(units.filter(u => ui.empty || !idle(u)), u => u.b > 0 && u.s > u.b), hidden = units.filter(idle).length, guess = (est, b) => est > 0 && [b > 0 && h('br'), h('span', { class: 'side' }, `davon ${chf(est)} geschätzt`)];
  const latest = (key, tx) => tx.length > 0 && [h('h3', {}, tx.length > 5 ? 'Grösste Buchungen' : 'Buchungen'), pairs(tx.slice(0, 5).map(t => [showDate(t.d).slice(0, 6) + ' ' + t.t.slice(0, 60), exact(-t.a)])), plainBtn('alle-' + key, 'Alle ansehen', () => go({ tab: 'buchungen', cat: key, q: '', span: 'monat' }), 'link')];
  /* Eine Kategorie für sich oder innerhalb ihrer Oberkategorie. general: direkt auf die Oberkategorie gebucht */
  const single = (c, i, inner, general) => {
    const s = spent(c), b = general && !pb ? 0 : budget(c), est = x.est.get(c.id) || 0, less = c === travelCat(S) ? x.minus : 0;
    return fold((general ? 'ma-' : 'm-') + c.id, i, [line(general ? 'Allgemein' : c.n, chf(s)), b > 0 && bar(s / b, s > b, `${c.n}: ${Math.round(s / b * 100)} Prozent des Budgets`), budgetLine(s, b, 'Budget'), guess(est, b)], () => [
      pairs([less !== 0 && ['Gebucht', exact(s + less)], less !== 0 && ['Alltag und Restguthaben', exact(-less)], ['Ausgegeben', exact(s)], est > 0 && ['Davon geschätzt, auf Reisen', exact(est)], b > 0 && ['Budget', exact(b)], b > 0 && [s > b ? 'Über Budget' : 'Noch frei', exact(Math.abs(b - s)), s > b ? 'warn' : '']]),
      c.id !== OPEN && !general && !pb && amountField('b-' + c.id, 'Budget pro Monat', c.b, n => { c.b = n; }),
      latest(c.id, booked(S).filter(t => t.d.startsWith(ui.month) && catOf(S, t) === c).sort((p, q) => p.a - q.a))], inner);
  };
  const group = ({ c, kids, s, b }, i) => {
    const over = kids.filter(tooMuch), est = [c, ...kids].reduce((n, z) => n + (x.est.get(z.id) || 0), 0), sum = lim.kids(c), direct = spent(c) || (pb && budget(c));
    return fold('m-' + c.id, i, [line(c.n, chf(s)), b > 0 && bar(s / b, s > b, `${c.n}: ${Math.round(s / b * 100)} Prozent des Budgets`), budgetLine(s, b, 'Budget'), over.length > 0 && s <= b && [h('br'), h('span', { class: 'warn' }, over.length === 1 ? `${over[0].n} über Budget` : `${over.length} Unterkategorien über Budget`)], guess(est, b)], () => [
      h('div', { class: 'card group' }, byOver([...kids].sort((p, q) => (spent(q) || budget(q) ? 1 : 0) - (spent(p) || budget(p) ? 1 : 0)), tooMuch).map(z => single(z, 0, true)), direct ? single(c, 0, true, true) : null),
      !pb && [amountField('b-' + c.id, `Budget für «${c.n}» zusammen`, c.b, n => { if (n && n < sum) throw new Fail('b-' + c.id, `Mindestens ${exact(sum)}, so viel haben die Unterkategorien`); c.b = n; }), sum > 0 && sum > c.b && h('p', { class: 'side' }, `Es gilt die Summe der Unterkategorien, ${chf(sum)}.`)]]);
  };
  return { x, fromTax,
    open: x.open > 0 && h('section', { class: 'list', 'data-k': 'offen' }, goCard('offen', 0, [h('span', { class: 'name' }, 'Buchungen zuordnen'), h('br'), h('span', { class: 'side' }, x.open === 1 ? '1 Buchung hat noch keine Kategorie' : `${x.open} Buchungen haben noch keine Kategorie`)], { tab: 'buchungen', cat: OPEN, q: '', span: 'monat' })),
    budget: h('section', { 'data-k': 'budget' }, h('h2', {}, 'Budget'),
      !pb && total > 0 && h('div', { class: 'card pad in', style: 'margin-bottom:10px', 'data-k': 'total' }, h('div', { class: 'head', style: 'padding:0;min-height:0' }, h('span', { class: 'grow' }, line('Alle Ausgaben', chf(all)), bar(all / total, all > total, 'Anteil des Budgets'), budgetLine(all, total, 'Budget')))),
      Math.abs(x.shift) >= 100 && h('p', { class: 'side', 'data-k': 'verschoben' }, x.shift > 0 ? `${chf(x.shift)} davon hast du in einem anderen Monat bezahlt (Reise).` : `${chf(-x.shift)} aus diesem Monat zählen hier nicht (Reise).`),
      tax && tax.a > 0 && +ui.month.slice(5) >= tax.m && h('p', {}, `Diesen Monat für Steuern zurücklegen: ${chf(tax.a)}`),
      fromTax > 0 && h('p', { 'data-k': 'aus-steuern' }, `Aus der Steuerrückstellung bezahlt: ${chf(fromTax)}`),
      h('div', { class: 'list' }, shown.map((u, i) => u.kids.length ? group(u, i) : single(u.c, i))),
      hidden > 0 && !ui.empty && plainBtn('leere', `${many(hidden, 'weitere Kategorie', 'weitere Kategorien')} ohne Ausgaben anzeigen`, () => settle({ empty: true }), 'link'),
      h('p', { class: 'side', style: 'margin-top:14px' }, pb ? `Die Budgets kommen aus deiner Planung ${year}.` : 'Klappe eine Kategorie auf, um ihr Budget einzutragen. Es gilt für alle Monate, ausser in Monaten mit einer Planung.')),
    rest: [inv.length > 0 && h('section', { 'data-k': 'anlage' }, h('h2', {}, 'Zurückgelegt'), h('p', { class: 'side' }, 'Zählt nicht als Ausgabe, ist aber nicht mehr auf dem Bankkonto.'), h('div', { class: 'list' }, inv.map((c, i) => { const v = -x.by.get(c.id) || 0, plan = pb?.get(c.id) || 0;
      return goCard('a-' + c.id, i, [line(c.n, chf(v)), plan > 0 && [bar(v / plan, false, 'Anteil des Plans'), h('span', { class: 'side' }, `geplant ${chf(plan)}`)]], { tab: 'buchungen', cat: c.id, q: '', span: 'monat' }); }))),
    inn.length > 0 && h('section', { 'data-k': 'ein' }, h('h2', {}, 'Einnahmen'), h('div', { class: 'list' }, inn.map((c, i) => goCard('e-' + c.id, i, line(c.n, chf(x.by.get(c.id))), { tab: 'buchungen', cat: c.id, q: '', span: 'monat' }))))] };
}

/* ---------- Buchungen ---------- */
const SORTS = [['neu', 'Neueste zuerst'], ['alt', 'Älteste zuerst'], ['gross', 'Grösster Betrag']];
function viewTx() {
  const q = ui.q.trim().toLowerCase(), pre = ui.span === 'monat' ? ui.month : ui.span === 'jahr' ? ui.month.slice(0, 4) : '', when = t => ui.span === 'seit' ? t.d >= ui.since : t.d.startsWith(pre);
  /* Von einer aufgeteilten Buchung zählt nur, was zur gewählten Kategorie gehört */
  const mine = t => ui.cat ? partsOf(S, t).filter(z => inCat(ui.cat, catOf(S, z))) : [t], worth = t => { const l = mine(t); return l.length ? l.reduce((n, z) => n + z.a, 0) : t.a; };
  const list = S.tx.filter(t => when(t) && (!q || t.t.toLowerCase().includes(q) || money(t.a).includes(q)) && (mine(t).length || ui.ask?.id === t.id))
    .sort((a, b) => ui.sort === 'gross' ? Math.abs(worth(b)) - Math.abs(worth(a)) : (ui.sort === 'alt' ? 1 : -1) * a.d.localeCompare(b.d));
  const seen = new Set(booked(S).filter(when).map(t => catOf(S, t).id)), used = catGroups(['aus', 'ein', 'anlage', 'neutral'], c => c.id === ui.cat || seen.has(c.id)), now = ui.cat ? used.find(g => g.id === ui.cat) || used.find(g => g.list.some(([c]) => inCat(ui.cat, c))) : null, filter = v => settle({ cat: v, ask: null, limit: 100 });
  return { key: 'tx-' + ui.span, period: ['alle', 'seit'].includes(ui.span) ? null : [ui.span === 'monat' ? showMonth(ui.month) : ui.month.slice(0, 4), n => settle({ month: shiftMonth(ui.month, ui.span === 'monat' ? n : n * 12), ask: null, limit: 100 })],
    label: ui.cat ? `Summe ${catName(ui.cat)}` : 'Summe', number: chf(list.reduce((n, t) => n + worth(t), 0)), sub: many(list.length, 'Buchung', 'Buchungen'),
    top: segments('span', ui.span, [['monat', 'Monat'], ['jahr', 'Jahr'], ['seit', sinceShort()], ['alle', 'Alle']], v => go({ span: v })),
    body: [h('section', {}, h('div', { class: 'row', style: 'flex-wrap:nowrap;margin-top:0' }, h('input', { type: 'search', placeholder: 'Suchen', 'aria-label': 'Buchungen durchsuchen', 'data-k': 'q', value: ui.q, oninput: e => settle({ q: e.target.value, limit: 100 }) }),
      h('div', { class: 'pop' }, h('button', { type: 'button', class: 'btn', 'aria-label': 'Sortierung', 'aria-expanded': String(ui.pop === 'sort'), 'data-k': 'sort', style: 'padding:9px 12px;display:grid', onclick: () => settle({ pop: ui.pop ? '' : 'sort' }) }, icon('sort')),
        h('div', { class: ui.pop === 'sort' ? 'open' : '', inert: ui.pop !== 'sort' }, SORTS.map(([id, n]) => h('button', { type: 'button', 'data-k': 'sort-' + id, 'aria-pressed': String(ui.sort === id), onclick: () => settle({ sort: id, pop: '' }) }, n, ui.sort === id && icon('check')))))),
      used.length > 1 && h('div', { class: 'swipe', style: 'margin-top:14px' }, chips('fc', now ? now.id : ui.cat, [['', 'Alle'], ...used.map(g => [g.id, g.n])], filter)),
      now?.list.length > 1 && h('div', { class: 'swipe', style: 'margin-top:8px', 'data-k': 'fc-unter' }, chips('fu', ui.cat, [[now.id, 'Alles'], ...now.list.map(([c, n]) => [c.id, n])], filter))),
    ['privat', ownCat(S.cats, 'privat')?.id].includes(ui.cat) ? peopleCard() : ['ein', 'k:ein'].includes(ui.cat) && peopleCard(true),
    ui.cat === OPEN && typeof claudeCard === 'function' && claudeCard(),
    h('section', { style: 'margin-top:24px' }, h('div', {}, status('list')), !list.length && h('p', {}, 'Keine Buchungen gefunden.'),
      ui.sort === 'gross' ? h('div', { class: 'card group' }, list.slice(0, ui.limit).map((t, i) => txCard(t, i, true, worth(t)))) : days(list.slice(0, ui.limit), worth),
      list.length > ui.limit && h('div', { class: 'row' }, plainBtn('mehr', 'Mehr anzeigen', () => settle({ limit: ui.limit + 100 }))))] };
}
/* Buchungen nach Tagen, damit das Datum nicht in jeder Zeile steht */
const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const dayName = d => `${WEEKDAYS[new Date(d + 'T12:00:00Z').getUTCDay()]}, ${+d.slice(8)}. ${MONTHS[+d.slice(5, 7) - 1]}${ui.span === 'monat' ? '' : ' ' + d.slice(0, 4)}`;
function days(list, worth) {
  const by = new Map(); list.forEach((t, i) => by.set(t.d, [...(by.get(t.d) || []), [t, i]]));
  return h('div', { class: 'days' }, [...by].map(([d, l]) => h('div', { 'data-k': 'tag-' + d }, h('h3', { class: 'side' }, dayName(d)), h('div', { class: 'card group' }, l.map(([t, i]) => txCard(t, i, false, worth(t)))))));
}
function txCard(t, i, date, a = t.a) {
  const c = catOf(S, t), shares = sharesOf(S, t), auto = t.c && sharesOf(S, { ...t, c: '' });
  return fold('t-' + t.id, i, [line(t.t || 'Ohne Text', exact(a, true)), h('span', { class: 'side' }, (date ? showDate(t.d) + ' · ' : '') + (shares ? shareText(shares) : c.n) + (a !== t.a ? ` · Teil von ${exact(t.a, true)}` : '') + (byClaude(S, t) ? ' · von Claude' : '') + (fromMail(t) ? ' · aus Mail' : ''))], () => {
    const only = t.a > 0 && (c.k === 'ein' || !!personOf(t.t)), ask = ui.ask?.id === t.id, w = ask ? tidy(ui.ask.w) : '', hits = w ? S.tx.filter(x => x !== t && (!only || x.a > 0) && hasWord(x.t.toLowerCase(), w)).length : 0;
    return [h('p', { class: 'any' }, t.t || 'Ohne Text'), shares && pairs(partsOf(S, t).map(z => [catOf(S, z).n, exact(z.a, true)])), h('h3', {}, shares ? 'Nur diese Buchung ändern' : 'Kategorie'), catPick('tc-' + t.id, shares ? '' : c.id, t.a > 0 ? IN_KINDS : ['aus', 'ein', 'anlage', 'neutral'], v => { ui.ask = { id: t.id, w: guessWord(t.t) }; commit('tc-' + t.id, () => { t.c = v; }); }), h('div', {}, status('tc-' + t.id)), auto && !ask && plainBtn('ta-' + t.id, `Wieder aufteilen: ${shareText(auto)}`, () => commit('tc-' + t.id, () => { delete t.c; }), 'link'),
      ask && h('div', { 'data-k': 'rule' }, h('h3', {}, `Künftig immer «${c.n}»?`), h('p', { class: 'side', style: 'margin:4px 0 10px' }, `Gilt für alle ${only ? 'Eingänge' : 'Buchungen'}, in denen dieser Text vorkommt. ${hits === 1 ? 'Eine weitere passt' : hits + ' weitere passen'} schon jetzt.`),
        h('label', { class: 'field' }, h('span', {}, 'Text'), h('input', { 'data-k': 'askw', class: ui.err?.k === 'askw' ? 'shake' + (ui.err.n % 2 + 1) : '', 'aria-invalid': ui.err?.k === 'askw' ? 'true' : undefined, value: ui.ask.w, oninput: e => { ui.ask.w = e.target.value; ui.err = null; render(); } }), status('askw')),
        h('div', { class: 'row', style: 'margin-top:10px' }, action('regel', 'Regel speichern', async step => {
          const r = tidy(ui.ask.w).toLowerCase(); if (r.length < 2) throw new Fail('askw', 'Der Text braucht mindestens zwei Zeichen');
          await step(1);
          const rule = { w: r, c: t.c, ...(only ? { d: 'in' } : {}) }; S.rules = S.rules.filter(z => ruleKey(z) !== ruleKey(rule)); S.rules.push(rule);
          const saved = save(); ui.ask = null; ui.shut = ui.open; ui.open = ''; if (saved) ok('list', `Regel gespeichert: «${r}» gehört zu «${c.n}»`);
        }, true), plainBtn('nur', 'Nur diese Buchung', () => settle({ ask: null, open: '', shut: ui.open }))))];
  });
}

/* ---------- Planung ---------- */
const MON = MONTHS.map((n, i) => [i + 1, n]), DAYS = Array.from({ length: 31 }, (_, i) => [i + 1, i + 1 + '.']);
function viewPlan() {
  const y = ui.year, p = S.plans[y], period = [y, n => { go({ year: String(+y + n) }); }], from = planFrom(S, y), some = from > 1;
  if (from > 12) return { key: 'plan-vor-' + y, period, label: 'Deine Planung beginnt', number: showMonth(S.begin), word: true, sub: 'Vorher zählt nichts', body: h('section', {}, h('div', { class: 'list' }, beginCard()), h('div', { class: 'row' }, plainBtn('zum-beginn', `Zur Planung ${S.begin.slice(0, 4)}`, () => go({ year: S.begin.slice(0, 4) }), 'btn main'))) };
  if (!p && !broken && !S.plans[prevYear(y)]?.base && canFollow(S, y)) { startFollow(S, y); save(); return viewPlan(); }      // Das nächste Jahr übernimmt die Planung von selbst
  if (!p) return viewPlanStart(y, period);
  const span = ui.part === 'uebersicht' ? wholeSpan(S) : null, parts = segments('part', ui.part, [['uebersicht', 'Übersicht'], ['posten', 'Posten'], ['vergleich', 'Bisher']], v => go({ part: v }));
  const times = span && segments('zeit', ui.whole ? 'alles' : y, [...(span.years.includes(y) || ui.whole ? [] : [[y, y]]), ...span.years.map(z => [z, z]), ['alles', 'Ganze Zeit']], z => { if (z !== 'alles') return go({ year: z }); fillYears(span); go({ whole: true }); });
  if (span && ui.whole) { fillYears(span); return viewWhole(span, [parts, times]); }
  const cat = id => S.cats.find(c => c.id === id), rows = planMonths(S, y), tot = k => rows.reduce((n, r) => n + r[k], 0), inn = tot('ein'), out = tot('aus'), inv = tot('anlage'), T = p.tax, taxes = T.a > 0 || T.s > 0, rest = inn - out - (rows[11].tax - T.s);
  const part = { uebersicht: planOverview, posten: planItems, vergleich: planCompare }[ui.part];
  return { key: 'plan-' + y + ui.part, period, label: (some ? `Übrig ${restOf(from)}` : 'Übrig im Jahr') + (taxes ? ', nach Steuerrückstellung' : ''), number: chf(rest - inv), sub: [['Einnahmen', chf(inn)], ['Ausgaben', chf(inn - rest)], inv > 0 && ['Zurücklegen', chf(inv)]],
    top: [parts, times], body: part({ y, p, from, rows, T, taxes, rest, inv, cat }) };
}
/* Fehlende Folgejahre übernehmen die Planung des Vorjahres, wie beim Blättern */
function fillYears(span) { let n = 0; for (const y of span.years) if (!S.plans[y] && canFollow(S, y)) { startFollow(S, y); n++; } if (n) save(); }
/* Alle Planungen vom Beginn bis zum Lernbeginn zusammen. Geändert werden die Posten in den einzelnen Jahren. */
function viewWhole(span, top) {
  const w = wholePlan(S, span), text = monthSpan(span.first, span.last), left = w.inn - w.spent - w.inv, taxes = w.rows.some(r => r.tax > 0 || r.tax0 > 0), low = w.rows.reduce((a, b) => b.free < a.free ? b : a);
  return { key: 'plan-alles', top, label: `Übrig ${text}${taxes ? ', nach Steuerrückstellung' : ''}`, number: chf(left), sub: [['Einnahmen', chf(w.inn)], ['Ausgaben', chf(w.spent)], w.inv > 0 && ['Zurücklegen', chf(w.inv)]], body: [
    low.free < 0 && h('section', { 'data-k': 'low' }, noteCard('low', h('p', { class: 'warn' }, `Ende ${showMonth(low.y + '-' + String(low.m).padStart(2, '0'))} fehlen ${chf(-low.free)}${taxes ? ', nach Abzug der Steuerrückstellung' : ''}.`))),
    planSpendCards(span.years[0], +span.first.slice(5), null, { x: w.spend, text }), previewCards(w.rows, taxes)] };
}
const upper = t => t[0].toUpperCase() + t.slice(1);
const restOf = from => from === 12 ? 'im Dezember' : `${MONTHS[from - 1]} bis Dezember`;
function beginCard() {
  const now = thisMonth(), low = [now, S.begin || now].sort()[0].slice(0, 4) + '-01', list = Array.from({ length: 48 }, (_, i) => shiftMonth(low, i));
  return fold('p-begin', 0, line('Beginn der Planung', S.begin ? showMonth(S.begin) : 'Nicht festgelegt'), () => [
    pick('pbegin', 'Erster geplanter Monat', S.begin || '', [['', 'Nicht festgelegt'], ...list.map(m => [m, showMonth(m)])], m => { setBegin(S, m); if (S.exam) linkPlan(S); }), h('p', { class: 'side' }, 'Vorher zählt nichts, auch nicht für Steuern und Sparplan.')]);
}
/* Was vor dem Beginn fällig wäre, fällt nicht stillschweigend weg */
function skippedCard(y, from) {
  const l = planSkipped(S, y); if (!l.length) return null;
  return fold('p-vorher', 1, [line('Vor dem Beginn fällig', many(l.length, 'Posten', 'Posten')), h('span', { class: 'side' }, 'zählt in dieser Planung nicht')], () => l.map(i => h('div', { 'data-k': 'pv-' + i.id }, pairs([[`${i.n || 'Neuer Posten'}, ${MONTHS[i.m - 1]}`, exact(yearSum(i))]]),
    i.r === 12 && plainBtn('pvm-' + i.id, `In den ${MONTHS[from - 1]} verschieben`, () => commit('p-vorher', () => { i.m = from; }), 'link'))));
}
function viewPlanStart(y, period) {
  const from = planFrom(S, y);
  const cat = id => S.cats.some(c => c.id === id), base = basisMonths(S), ref = refMonths(S), daily = ref.length ? ref : base, own = limits(S, c => c.b), budgets = S.cats.filter(c => c.k === 'aus' && own.rest(c) > 0);
  const create = (items, note, more) => async step => { await step(1); S.plans[y] = { start: 0, goal: 0, tax: noTax(), ...more, items: items.map(i => ({ id: uid(), ...i, ...(!i.a && i.r === 12 && i.m < from ? { m: from } : {}) })) }; if (S.exam) linkPlan(S); save(); go({ part: 'posten', note }); };
  const way = (k, title, text, fn, main) => h('div', { class: 'card pad in', 'data-k': 'way-' + k }, h('h3', {}, title), h('p', { class: 'side' }, text), h('div', { class: 'row' }, action(k, 'Damit beginnen', fn, main)));
  return { key: 'plan-neu-' + y, period, label: 'Noch keine Planung für', number: y, sub: 'Wähle einen Ausgangspunkt. Alles lässt sich danach ändern.', body: h('section', { class: 'list' },
    canFollow(S, y) && way('w-vorjahr', `Planung ${prevYear(y)} übernehmen`, `Alles gilt auch für ${y}, bis du etwas änderst.`, async step => { await step(1); startFollow(S, y); save(); go({ part: 'posten' }); }, true),
    base.length > 0 && [way('w-alltag', 'Alltagsausgaben aus meinen Buchungen', `Lebensmittel, Freizeit und Ähnliches kommen als Durchschnitt (${monthSpan(daily[0], daily.at(-1))}). Lohn und Fixkosten planst du neu. Passt, wenn sich dein Einkommen oder deine Wohnsituation ändert.`, step => create(suggestDaily(S), 'Die Alltagsausgaben sind Durchschnitte, gerundet auf 5 Franken. Trag jetzt Lohn und Fixkosten ein und entferne, was du nicht brauchst.')(step), !canFollow(S, y)),
      way('w-alles', 'Alles aus meinen Buchungen', `Auch Einnahmen und Fixkosten bleiben wie bisher (${monthSpan(base[0], base.at(-1))}).` + (base.length < 12 ? ' Es ist weniger als ein Jahr vorhanden, Jahresrechnungen können also fehlen.' : ''), step => create(suggest(S), 'Der Vorschlag beruht auf Durchschnitten, gerundet auf 5 Franken. Prüfe jeden Posten und ergänze, was noch fehlt.')(step))],
    way('w-vorlage', 'Vorlage mit üblichen Posten', 'Eine Liste zum Ausfüllen, von Miete bis Ferien.', step => create(templateFor(S).filter(([, c]) => cat(c)).map(([n, c, r, m]) => ({ n, c, a: 0, r, m, e: 12 })), 'Trag jetzt die Beträge ein und entferne, was du nicht brauchst.')(step), !base.length && !canFollow(S, y)),
    budgets.length > 0 && way('w-budget', 'Meine Monatsbudgets', 'Übernimmt die Beträge aus der Ansicht «Verlauf».', step => create(budgets.map(c => ({ n: c.n, c: c.id, a: own.rest(c), r: 1, m: 1, e: 12 })), 'Ergänze noch Einnahmen und Jahresrechnungen.')(step)),
    way('w-leer', 'Leer beginnen', 'Du trägst alles selbst ein.', step => create([], '')(step))) };
}
/* Diese Planung folgt dem Vorjahr: was das heisst und was nicht übernommen wurde */
const followText = (p, y) => !p.base ? null : h('p', { class: 'side', 'data-k': 'folgt' }, `Übernommen aus der Planung ${prevYear(y)}. Was du hier änderst, gilt nur für ${y}. Alles andere folgt weiterhin ${prevYear(y)}.`);
function notCarriedCard(y) {
  const l = notCarried(S, y); if (!l.length) return null;
  return h('section', { 'data-k': 'fehlt' }, h('div', { class: 'list' }, fold('p-fehlt', 0, [line(`Aus ${prevYear(y)} nicht übernommen`, many(l.length, 'Posten', 'Posten')), h('span', { class: 'side' }, 'einmalig, beendet oder hier entfernt')], () => l.map(i => h('div', { 'data-k': 'pf-' + i.id },
    pairs([[i.n || 'Neuer Posten', exact(i.a)]]), plainBtn('pfa-' + i.id, `Auch ${y} einplanen`, () => commit('p-fehlt', () => carryOver(S, y, i)), 'link'))))), h('div', {}, status('p-fehlt')));
}
/* Laut Sparplan beginnt in diesem Jahr die Lernzeit, der Lohn läuft in der Planung aber weiter */
function learnNote(y, p, rows, T) {
  const e = S.exam; if (!e) return null;
  const learn = m => { const x = y + '-' + String(m).padStart(2, '0'); return x >= e.learn && x < e.back && !isWork(e, x); }, wage = m => p.items.some(i => i.c === 'lohn' && due(i, m) > 0);
  if (!rows.some(r => learn(r.m) && wage(r.m))) return null;
  const before = rows.filter(r => y + '-' + String(r.m).padStart(2, '0') < e.learn), n = before.length;
  return h('section', { 'data-k': 'lernzeit' }, noteCard('lernzeit', h('p', {}, n ? `Ab ${MONTHS[+e.learn.slice(5) - 1]} ist laut Sparplan Lernzeit. Diese Planung rechnet auch dann mit vollem Lohn.` : 'In diesem Jahr ist laut Sparplan Lernzeit. Diese Planung rechnet auch dann mit vollem Lohn.'),
    n > 0 && pairs([[`Übrig ${n === 1 ? 'im' : MONTHS[before[0].m - 1] + ' bis'} ${MONTHS[before.at(-1).m - 1]}`, chf(before.reduce((z, r) => z + r.ein - r.aus - r.anlage, 0) - (before.at(-1).tax - T.s)), 'sum']]),
    h('p', { class: 'side' }, 'Die Kosten der Lernzeit stehen im Sparplan unter «Bedarf».'), h('div', { class: 'row' }, plainBtn('lern-bedarf', 'Bedarf ansehen', () => go({ tab: 'pruefung', exam: 'bedarf' }), 'link'))));
}
function jobCard(p, T, cat, y) {
  if (!cat('lohn') || p.items.some(i => i.c === 'lohn' && i.a > 0)) return null;
  const bad = ui.err?.k === 'job-net';
  return h('section', { 'data-k': 'job' }, h('h2', {}, 'Neue Stelle'), h('div', { class: 'card pad in' }, h('p', {}, 'Arbeitsweg, Mittagessen und Steuerrückstellung beginnen im selben Monat wie der Lohn.'),
    h('div', { class: 'fields' }, h('label', { class: 'field' }, h('span', {}, 'Nettolohn pro Monat'), h('input', { inputmode: 'decimal', placeholder: '0.00', autocomplete: 'off', 'data-k': 'job-net', class: bad ? 'shake' + (ui.err.n % 2 + 1) : '', 'aria-invalid': bad ? 'true' : undefined }), status('job-net')),
      h('label', { class: 'field' }, h('span', {}, 'Erster Arbeitstag'), h('span', { class: 'pick' }, h('select', { 'data-k': 'job-day' }, DAYS.map(([v, n]) => h('option', { value: String(v) }, n))), icon('down')), status('job-day')),
      h('label', { class: 'field' }, h('span', {}, 'Erster Arbeitsmonat'), h('span', { class: 'pick' }, h('select', { 'data-k': 'job-from' }, MON.map(([v, n]) => h('option', { value: String(v) }, n))), icon('down')))),
    h('p', { class: 'side' }, 'Beginnst du mitten im Monat, rechnet die App den ersten Lohn nach Kalendertagen aus. Dein Arbeitgeber rechnet vielleicht etwas anders, den Betrag kannst du anpassen.'),
    toggle('job-13', '13. Monatslohn, anteilig im Dezember', ui.job13, v => settle({ job13: v })),
    h('div', { class: 'row' }, action('job-ok', 'Lohn eintragen', async step => {
      const a = parseAmount($k('job-net').value), from = +$k('job-from').value, day = +$k('job-day').value;
      if (!a || a < 0) throw new Fail('job-net', 'Bitte den Nettolohn eintragen, zum Beispiel 5\'000');
      if (day > daysIn(y, from)) throw new Fail('job-day', `Der ${MONTHS[from - 1]} hat nur ${daysIn(y, from)} Tage`);
      await step(1);
      for (const i of p.items) if (JOB_ITEMS.includes(i.n) && i.r === 1) i.m = from;
      T.m = from; p.items = [...newJob(a, from, ui.job13, y, day).map(i => ({ id: uid(), ...i })), ...p.items.filter(i => i.c !== 'lohn')];
      if (save()) ok('plan', 'Lohn gespeichert');
    }, true))));
}
function planOverview({ y, p, from, rows: all, T, taxes, rest, inv, cat }) {
  const rows = all.filter(r => !r.off), start = `1. ${MONTHS[from - 1]}`, low = rows.reduce((a, b) => b.free < a.free ? b : a), irregular = p.items.filter(i => cat(i.c).k === 'aus' && i.r !== 1 && !(taxes && i.c === 'steuern')).reduce((n, i) => n + yearSum(i, from), 0);
  return [low.free < 0 && h('section', { 'data-k': 'low' }, noteCard('low', h('p', { class: 'warn' }, `Ende ${MONTHS[low.m - 1]} fehlen ${chf(-low.free)}${taxes ? ', nach Abzug der Steuerrückstellung' : ''}.`), h('p', { class: 'side' }, from > 1 ? `Das ist der tiefste Stand ${restOf(from)}.` : 'Das ist der tiefste Stand im Jahr.'))),
    p.base && h('section', {}, followText(p, y)), learnNote(y, p, rows, T), jobCard(p, T, cat, y), h('div', {}, status('plan')), planSpendCards(y, from, T),
    h('section', { 'data-k': 'basis' }, h('h2', {}, 'Grundlagen'), h('div', { class: 'list' },
      beginCard(), skippedCard(y, from),
      fold('p-start', 0, [line(`Kontostand am ${start}`, chf(p.start)), p.base && h('span', { class: 'side' }, p.base.s ? `aus der Vorschau ${prevYear(y)}` : `für ${y} geändert`)], () => [amountField('pstart', `Kontostand am ${start} ${y}`, p.start, n => { p.start = n; }, true),
        p.base && !p.base.s && plainBtn('pstart-zurueck', `Wieder aus der Vorschau ${prevYear(y)}`, () => commit('pstart', () => { p.start = planMonths(S, prevYear(y))[11].bal; }), 'link')]),
      !p.goal ? goCard('p-sparplan', 1, [line('Sparplan', S.exam?.rate ? chf(S.exam.rate) : 'Noch keiner'), h('span', { class: 'side' }, S.exam?.rate && !planSum(p, id => id === examCat(S)?.id, from) ? 'pro Monat, noch nicht in dieser Planung' : S.exam?.rate ? `Anwaltsprüfung ${chf(rows.reduce((n, r) => n + r.exam, 0))}, anlegen ${chf(planSum(p, id => isInvest(S, id), from))} in diesem Jahr` : 'für die Anwaltsprüfung')], { tab: 'pruefung', exam: 'stand' }) : fold('p-goal', 1, [line('Sparziel', p.goal ? chf(p.goal) : 'Noch keines'), p.goal > 0 && [bar(rest / p.goal, false, 'Anteil des Sparziels'), rest >= p.goal ? h('span', { class: 'side' }, `Geht auf, ${chf(rest - p.goal)} mehr als nötig`) : h('span', { class: 'warn' }, `Es fehlen ${chf(p.goal - rest)}, das sind ${chf(Math.ceil((p.goal - rest) / rows.length))} pro Monat`), inv > 0 && [h('br'), h('span', { class: 'side' }, `${chf(inv)} zum Zurücklegen sind mitgezählt`)]]], () => [amountField('pgoal', `Sparziel für ${y}`, p.goal, n => { p.goal = n; })]),
      fold('p-tax', 2, [line('Rückstellung für Steuern', T.a ? chf(T.a) : 'Noch keine'), T.a > 0 && h('span', { class: 'side' }, `pro Monat ab ${MONTHS[Math.max(T.m, from) - 1]}, Ende Jahr ${chf(all[11].tax)} reserviert`)], () => [h('p', {}, 'Dieses Geld bleibt auf deinem Konto, gilt aber als reserviert. Bezahlst du die Steuern, geht der Betrag nach dem Import von hier weg und zählt nicht doppelt. Ohne eigene Steuerzahlung unter «Posten» rechnet die App mit dem April.'),
        h('div', { class: 'fields' }, amountField('ptax', 'Pro Monat', T.a, n => { T.a = n; }), pick('ptaxm', 'Ab', Math.max(T.m, from), MON.slice(from - 1), v => { T.m = +v; }), amountField('ptaxs', `Schon zurückgelegt am ${start}`, T.s, n => { T.s = n; })),
        p.base && !p.base.t && plainBtn('ptax-zurueck', `Wieder wie ${prevYear(y)}`, () => commit('ptax', () => { p.tax = { a: S.plans[prevYear(y)].tax.a, m: 1, s: planMonths(S, prevYear(y))[11].tax }; }), 'link')]),
      refCard('p-ref', 3, planGaps(S, y))), h('div', {}, status('ref-done')),
      irregular > 0 && h('p', { class: 'side', style: 'margin-top:14px' }, `Für Rechnungen, die nicht jeden Monat kommen, brauchst du im Schnitt ${chf(Math.ceil(irregular / rows.length))} pro Monat, ${chf(irregular)} ${from > 1 ? restOf(from) : 'im Jahr'}.`)),
    previewCards(rows.map(r => ({ ...r, y })), taxes),
    h('section', { 'data-k': 'weg' }, p.base ? sure('plan-weg', `Planung ${y} zurücksetzen`, `Alle Änderungen für ${y} verwerfen und wieder die Planung ${prevYear(y)} übernehmen?`, 'Zurücksetzen', () => { startFollow(S, y); save(); go({}); }) : sure('plan-weg', `Planung ${y} löschen`, `Planung ${y} mit allen Posten löschen? Deine Buchungen bleiben erhalten.`, 'Löschen', () => { delete S.plans[y]; save(); go({}); }))];
}
/* Vorschau Monat für Monat, bei mehreren Jahren mit dem Jahr als Titel */
function previewCards(rows, taxes) {
  const max = Math.max(1, ...rows.map(r => r.free)), cat = id => S.cats.find(c => c.id === id), years = [...new Set(rows.map(r => r.y))], multi = years.length > 1;
  const month = (r, i) => fold('pm-' + (multi ? r.y + '-' : '') + r.m, i, [line(MONTHS[r.m - 1], h('span', { class: r.free < 0 ? 'warn' : '' }, chf(r.free))), r.free < 0 ? h('span', { class: 'warn' }, `Es fehlen ${chf(-r.free)}`) : bar(r.free / max, false, 'Frei verfügbar')], () => [
    pairs([['Einnahmen', exact(r.ein)], ['Ausgaben', exact(-r.aus)], r.anlage > 0 && ['Zurücklegen', exact(-r.anlage)], r.neutral > 0 && ['Umbuchungen', exact(-r.neutral)], ['Kontostand Ende Monat', exact(r.bal), 'sum'], taxes && ['Für Steuern reserviert', exact(r.tax)], taxes && ['Frei verfügbar', exact(r.free), 'sum']]),
    pairs(S.plans[r.y].items.map(i => [i, i.id === 'pruefung' ? r.exam : due(i, r.m)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([i, a]) => [i.n || cat(i.c).n, exact(cat(i.c).k === 'ein' ? a : -a)]))]);
  return h('section', { 'data-k': 'vorschau' }, h('h2', {}, 'Vorschau pro Monat'), h('p', {}, taxes ? 'Frei verfügbar am Monatsende, ohne das Geld für die Steuern.' : 'Kontostand am Monatsende.'), rows.some(r => r.owed > 0) && h('p', { class: 'side' }, 'Reicht ein Monat nicht für die ganze Sparrate, legst du dort weniger zurück und holst es später nach.'),
    years.map(y => [multi && h('h3', {}, y), h('div', { class: 'list', 'data-k': 'pv-' + y }, rows.filter(r => r.y === y).map(month))]));
}
/* Wofür wie viel geplant ist: Oberkategorie, darin Unterkategorien, darin die Posten */
const rhythmText = (i, from) => { const a = firstDue(i, from) || i.m; return i.r === 12 ? `einmal, im ${MONTHS[i.m - 1]}` : RHYTHM.find(r => r[0] === i.r)[1] + (a > 1 || i.e < 12 ? `, ${MONTHS[a - 1]} bis ${MONTHS[i.e - 1]}` : ''); };
function planSpendCards(y, from, T, whole) {
  const x = whole ? whole.x : planSpend(S, y), per = a => chf(Math.round(a / x.months)), sum = l => l.reduce((n, [c]) => n + x.sum(c), 0), toItems = id => { go({ part: 'posten', open: id ? 'i-' + id : '' }); $k(id ? 'h-i-' + id : 'g-aus')?.scrollIntoView({ block: 'center' }); };
  const groups = catTree(c => x.sum(c) > 0).map(g => ({ ...g, a: sum(g.list) })).sort((p, q) => q.a - p.a), max = Math.max(1, ...groups.map(g => g.a));
  const head = (n, a) => [line(n, per(a)), bar(a / max, false, 'Anteil im Vergleich zur grössten Kategorie'), h('span', { class: 'side' }, `${Math.round(a / x.out * 100) || 'unter 1'} %, insgesamt ${chf(a)}`)];
  const shares = p => p.length > 1 ? p.map(([z, a]) => `${z}: ${chf(a)}`).join(', ') : `nur ${p[0][0]}`;
  const detail = c => { if (whole) return pairs(x.items(c).map(({ i, a, parts }) => [[i ? i.n || c.n : 'Rückstellung', h('br'), h('span', { class: 'side' }, shares(parts))], chf(a)])); const own = x.items(c).find(z => z.i); return [pairs(x.items(c).map(({ i, a, set }) => set ? [[a > 0 ? 'Rückstellung' : 'Aus früherer Rückstellung', h('br'), h('span', { class: 'side' }, a > 0 ? 'bleibt Ende Jahr reserviert' : 'schon zurückgelegt')], chf(a)] : [[i.n || c.n, h('br'), h('span', { class: 'side' }, rhythmText(i, from))], i.r === 1 || i.r === 12 ? chf(i.a) : [chf(i.a), h('br'), h('span', { class: 'side' }, `insgesamt ${chf(a)}`)]])), own && plainBtn('ps-edit-' + c.id, 'Posten bearbeiten', () => toItems(own.i.id), 'link'),
    x.items(c).some(z => z.set) && plainBtn('ps-tax', 'Rückstellung bearbeiten', () => { settle({ open: 'p-tax', shut: ui.open, sub: '' }); $k('h-p-tax')?.scrollIntoView({ block: 'center' }); }, 'link')]; };
  return h('section', { 'data-k': 'geplant' }, h('h2', {}, 'Geplante Ausgaben'), !groups.length ? h('p', {}, 'Noch keine Beträge eingetragen.') : [
      h('div', { class: 'card pad in' }, pairs([['Im Schnitt pro Monat', per(x.out), 'sum'], [whole ? whole.text : from > 1 ? upper(restOf(from)) : 'Im Jahr', chf(x.out)]]), whole && h('p', { class: 'side' }, 'Ändern kannst du die Posten in den einzelnen Jahren.')),
      h('div', { class: 'list', style: 'margin-top:10px' }, groups.map((g, i) => fold('ps-' + g.id, i + 1, head(g.id === OPEN ? 'Übriges' : g.n || catName(g.id), g.a), () => !g.sub ? detail(g.list[0][0])
        : h('div', { class: 'card group' }, [...g.list].sort((p, q) => x.sum(q[0]) - x.sum(p[0])).map(([c, n]) => fold('pk-' + c.id, 0, head(n, x.sum(c)), () => detail(c), true))))))],
    x.open.length > 0 && h('p', { class: 'side', style: 'margin-top:14px' }, `${many(x.open.length, 'Posten', 'Posten')} noch ohne Betrag. `, !whole && plainBtn('ps-offen', 'Ergänzen', () => toItems(x.open[0].id), 'link')));
}
function planItems({ y, p, from, T, cat }) {
  const { months, by: hints } = planHints(S, y), open = p.items.filter(i => !i.a && !follows(i) && hints.has(i.id)), span = months.length ? monthSpan(months[0], months.at(-1)) : '', srcOf = i => S.plans[prevYear(y)].items.find(o => o.id === i.f);
  const group = (k, title, first, text) => {
    const list = p.items.filter(i => cat(i.c).k === k), cats = catList([k]), sorted = k !== 'aus' ? [{ n: '', list }] : catGroups(['aus']).map(g => ({ n: g.list.length > 1 || g.list[0][0].top || g.id === OPEN ? g.n : 'Ohne Oberkategorie', list: list.filter(i => g.list.some(([c]) => c.id === i.c)) })).filter(g => g.list.length);
    if (!cats.length) return null;
    return h('section', { 'data-k': 'g-' + k }, h('h2', {}, title), text && h('p', { class: 'side' }, text), sorted.map(({ n: head, list }) => [head && h('h3', {}, head), h('div', { class: 'list', 'data-k': `pl-${k}-${head}` }, list.map((i, n) => {
      const off = from > 1 && !firstDue(i, from), id = 'i-' + i.id, when = rhythmText(i, from);
      if (i.id === 'pruefung') return goCard('zu-sparrate', n, [line(i.n, chf(i.a)), h('span', { class: 'side' }, when + ', aus dem Sparplan')], { tab: 'pruefung', exam: 'stand', open: 'ex-rate' });
      return fold(id, n, [line(i.n || 'Neuer Posten', i.a ? chf(i.a) : hints.has(i.id) ? h('span', { class: 'side' }, 'Vorschlag ' + chf(hints.get(i.id))) : 'Betrag fehlt'), h('span', { class: 'side' }, when + (off ? ', zählt nicht: vor dem Beginn' : '') + (!p.base || follows(i) || i.id === 'pruefung' ? '' : i.f ? `, für ${y} geändert` : `, nur ${y}`))], () => [
        h('div', { class: 'fields' }, field('pn-' + i.id, 'Bezeichnung', i.n, v => { i.n = tidy(v); }), amountField('pa-' + i.id, 'Betrag', i.a, v => { i.a = v; }, false, hints.get(i.id)),
          pick('pr-' + i.id, 'Wie oft', i.r, RHYTHM, v => { i.r = +v; if (i.e < i.m) i.e = 12; }), pick('pm-' + i.id, i.r === 12 ? 'Fällig im' : 'Ab', i.m, MON, v => { i.m = +v; if (i.e < i.m) i.e = 12; }), i.r !== 12 && pick('pe-' + i.id, 'Bis', i.e, MON.slice(i.m - 1), v => { i.e = +v; }),
          i.c === 'lohn' && i.r === 1 && i.a > 0 && !p.items.some(z => z.c === 'lohn' && /, ab \d+\. /.test(z.n)) && pick('pd-' + i.id, `Erster Arbeitstag im ${MONTHS[i.m - 1]}`, 1, DAYS.slice(0, daysIn(y, i.m)), v => {
            if (+v === 1) return; p.items.unshift({ id: uid(), ...firstPay(i.a, y, i.m, +v) }); if (i.m === 12) p.items = p.items.filter(z => z !== i); else i.m++; ok('plan', 'Erster Lohn anteilig eingetragen');
          })),
        hints.has(i.id) && hints.get(i.id) !== i.a && h('div', { 'data-k': 'ph-' + i.id }, h('p', { class: 'side' }, `Schnitt ${span}: ${chf(hints.get(i.id))}${i.r === 1 ? ' pro Monat' : ''}`), plainBtn('pv-' + i.id, i.a ? 'Schnitt übernehmen' : 'Vorschlag übernehmen', () => commit('pa-' + i.id, () => { i.a = hints.get(i.id); }), 'link')),
        cats.length > 1 && [h('h3', {}, 'Kategorie'), catPick('pc-' + i.id, i.c, [k], v => commit('pc-' + i.id, () => { i.c = v; })), h('div', {}, status('pc-' + i.id))],
        pairs([[from > 1 ? upper(restOf(from)) : 'Im ganzen Jahr', exact(yearSum(i, from)), 'sum']]),
        i.own && carries(srcOf(i)) && plainBtn('pw-' + i.id, `Wieder wie ${prevYear(y)}: ${chf(srcOf(i).a)}`, () => commit('pa-' + i.id, () => { Object.assign(i, inNextYear(srcOf(i))); }), 'link'),
        plainBtn('del-' + i.id, p.base && i.f ? `Für ${y} entfernen` : 'Posten entfernen', () => { p.items = p.items.filter(z => z !== i); if (save()) ok('g-' + k, 'Entfernt'); settle({ open: '' }); }, 'link')]);
    }))]), h('div', { class: 'row' }, plainBtn('add-' + k, 'Posten hinzufügen', () => { const id = uid(); p.items.push({ id, n: '', c: (cats.find(c => c[0] === first) || cats[0])[0], a: 0, r: k === 'aus' ? 12 : 1, m: from, e: 12 }); save(); settle({ open: 'i-' + id, shut: ui.open }); $k('pn-' + id)?.focus(); }), status('g-' + k)));
  };
  const offer = open.length > 0 && h('section', { 'data-k': 'vorschlag' }, h('div', { class: 'card pad in' }, h('h3', {}, many(open.length, 'Vorschlag', 'Vorschläge') + ' aus deinen Buchungen'), h('p', { class: 'side' }, `Schnitt ${span}. Zählt erst, wenn du ihn übernimmst.`),
    h('div', { class: 'row' }, action('pv-alle', open.length > 1 ? 'Alle übernehmen' : 'Übernehmen', async step => { await step(1); for (const i of open) i.a = hints.get(i.id); if (save() || demo) ok('plan', `${many(open.length, 'Betrag', 'Beträge')} übernommen`); return null; }, true, broken))));
  return [p.base && h('section', {}, followText(p, y)), jobCard(p, T, cat, y), h('div', {}, status('plan')), offer, group('ein', 'Einnahmen', 'lohn'), group('aus', 'Ausgaben', OPEN), group('anlage', 'Sparen und anlegen', 'anlegen', 'Das Geld verlässt dein Bankkonto, zählt aber nicht als Ausgabe.'), group('neutral', 'Umbuchungen auf eigene Konten', 'umbuchung', 'Zum Beispiel in die Säule 3a. Sie senken den Kontostand, zählen aber nicht als Ausgabe.'), notCarriedCard(y)];
}
function planCompare({ y, p, from }) {
  const last = S.tx.filter(t => t.d.startsWith(y)).reduce((m, t) => t.d > m ? t.d : m, ''), upto = +last.slice(5, 7);
  if (!last) return h('section', {}, h('h2', {}, 'Noch nichts zu vergleichen'), h('p', {}, `Sobald du Buchungen aus ${y} importierst, siehst du hier, wie gut dein Plan aufgeht.`), h('div', { class: 'row' }, importButton(true)));
  if (upto < from) return h('section', {}, h('h2', {}, 'Noch nichts zu vergleichen'), h('p', {}, `Der Vergleich beginnt mit den Buchungen vom ${MONTHS[from - 1]}.`));
  const real = new Map(S.cats.map(c => [c.id, 0])), plan = new Map(real), est = new Map(), trips = tripInfo(S);
  for (let m = from; m <= upto; m++) {
    const x = sums(S, y + '-' + String(m).padStart(2, '0'), trips);
    for (const [id, v] of x.by) real.set(id, real.get(id) + v);
    for (const [id, v] of x.est) est.set(id, (est.get(id) || 0) + v);
    for (const i of p.items) plan.set(i.c, plan.get(i.c) + due(i, m));
  }
  const group = (k, title) => {
    const real1 = c => (k === 'ein' ? 1 : -1) * real.get(c.id) || 0, put = (id, n, list) => ({ id, n, a: list.reduce((z, [c]) => z + plan.get(c.id), 0), b: list.reduce((z, [c]) => z + real1(c), 0), est: list.reduce((z, [c]) => z + (est.get(c.id) || 0), 0), parts: list.length > 1 ? list.filter(([c]) => plan.get(c.id) || real1(c)) : [] });
    const list = (k === 'aus' ? catGroups(['aus']) : S.cats.filter(c => c.k === k).map(c => ({ id: c.id, n: c.n, list: [[c, c.n]] }))).map(g => put(g.id.replace(/^g:/, ''), g.n, g.list)).filter(g => g.a || g.b || g.parts.length);
    return list.length > 0 && h('section', { 'data-k': 'v-' + k }, h('h2', {}, title), h('div', { class: 'list' }, list.map(({ id, n, a, b, est, parts }, i) => fold('c-' + id, i, [line(n, chf(b)), a > 0 && bar(b / a, k === 'aus' && b > a, 'Anteil des Plans'),
      !a ? h('span', { class: k === 'aus' ? 'warn' : 'side' }, 'Nicht geplant') : k === 'aus' ? budgetLine(b, a, 'Plan') : h('span', { class: 'side' }, `geplant ${chf(a)}`)], () => [
      parts.length > 0 && pairs(parts.map(([c, name]) => [[name, plan.get(c.id) ? [h('br'), h('span', { class: 'side' }, `geplant ${chf(plan.get(c.id))}`)] : null], chf(real1(c))])),
      pairs([['Geplant', exact(a)], ['Tatsächlich', exact(b)], est > 0 && ['Davon geschätzt, auf Reisen', exact(est)], ['Abweichung', exact(b - a, true), 'sum']])]))));
  };
  return [h('section', {}, h('p', {}, `${upto === from ? MONTHS[from - 1] : MONTHS[from - 1] + ' bis ' + MONTHS[upto - 1]}, nach deinen importierten Buchungen. Der letzte Monat ist vielleicht noch nicht vollständig.`)), group('aus', 'Ausgaben'), group('anlage', 'Sparen und anlegen'), group('ein', 'Einnahmen')];
}

/* ---------- Vermögen ---------- */
function viewWorth() {
  const w = worthNow(S), ex = S.exam?.own ? examStatus(S).total : 0, both = w.bank && w.inv, any = w.bank || w.inv, sum = (w.bank?.now || 0) + (w.inv?.now || 0) + ex, years = new Map();
  for (const t of S.tx) if (catOf(S, t).k === 'anlage' && catOf(S, t) !== examCat(S)) years.set(t.d.slice(0, 4), (years.get(t.d.slice(0, 4)) || 0) - t.a);
  const card = (k, i, title, label, text, since) => { const x = w[k];
    return fold('w-' + k, i, [line(title, x ? chf(x.now) : 'Noch nicht erfasst'), x && h('span', { class: 'side' }, `eingetragen am ${showDate(x.d)}${x.since ? `, seither ${exact(x.since, true)} ${since}` : ''}`)], () => [h('p', {}, text),
      field('wert-' + k, label, x ? money(x.now) : '', v => {
        if (!v.trim()) { delete S.worth[k]; return; }
        const a = parseAmount(v); if (a === null) throw new Fail('wert-' + k, 'Bitte einen Betrag eingeben, zum Beispiel 12\'500', v);
        S.worth[k] = { a, d: today() };
      }, { inputmode: 'decimal', placeholder: '0.00', autocomplete: 'off' })]); };
  return { key: 'vermoegen', label: S.exam?.own ? 'Bankkonto, Anlagen und Erspartes' : 'Bankkonto und Anlagen', number: any ? chf(sum) : 'Noch nicht erfasst', word: !any, sub: both ? [['Bankkonto', chf(w.bank.now)], ['Anlagen', chf(w.inv.now)], ex > 0 && ['Anwaltsprüfung', chf(ex)]] : any ? `Der Stand ${w.bank ? 'des Anlagekontos' : 'des Bankkontos'} fehlt noch.` : 'Trag unten beide Stände ein.', body: [
    h('section', {}, h('h2', {}, 'Aktuelle Stände'), h('div', { class: 'list' },
      card('bank', 0, 'Bankkonto', 'Kontostand heute', 'Trag den Stand aus dem E-Banking ein. Spätere Buchungen aus deinen Importen rechnet die App dazu.', 'aus Buchungen'),
      card('inv', 1, 'Anlagekonto', 'Wert heute', 'Trag den aktuellen Wert ein, wann immer du ihn nachschaust. Spätere Einzahlungen rechnet die App dazu, Kursgewinne und Verluste kennt sie nicht.', 'eingezahlt'),
      S.exam?.own && goCard('w-pruefung', 2, [line('Für die Anwaltsprüfung gespart', chf(ex)), h('span', { class: 'side' }, 'aus deinem Sparplan')], { tab: 'pruefung' }))),
    h('section', { 'data-k': 'jahre' }, h('h2', {}, 'Angelegt pro Jahr'), years.size ? [h('p', { class: 'side' }, 'Einzahlungen minus Rückzahlungen, nach deinen Buchungen.'), h('div', { class: 'card pad in', style: at(2) }, pairs([...years].sort().reverse().map(([y, v]) => [y, exact(v)])))]
      : h('p', {}, 'Noch nichts. Gib einer Überweisung auf dein Anlagekonto unter «Buchungen» die Kategorie «Geld anlegen». Die App fragt dann, ob das künftig immer gelten soll.'))] };
}

/* ---------- Einstellungen ---------- */
const topOptions = () => [['', 'Keine'], ...topsOf(S).filter(c => canHold(S, c)).map(c => [c.id, c.n])];
const newTop = () => ui.newTop === '*' || topOptions().some(o => o[0] === ui.newTop) ? ui.newTop : '';
function dropCat(c) {
  const y = Object.keys(S.plans).find(k => S.plans[k].items.some(z => z.c === c.id));
  if (y) return fail(new Fail('cd-' + c.id, `Wird in der Planung ${y} verwendet. Gib den Posten dort zuerst eine andere Kategorie.`));
  for (const z of kidsOf(S, c)) delete z.p;
  S.cats = S.cats.filter(z => z !== c); S.rules = S.rules.filter(r => r.s || r.c !== c.id).map(r => cleanRule(S.cats, r)); for (const t of S.tx) if (t.c === c.id) delete t.c; delete S.home[c.id];
  if (save()) ok('kat', `«${c.n}» entfernt`); settle({ open: '', sub: '' });
}
function catSettings() {
  const edit = c => [field('cn-' + c.id, 'Name', c.n, v => { if (!tidy(v)) throw new Fail('cn-' + c.id, 'Bitte einen Namen eingeben', v); c.n = tidy(v); }),
    c.k === 'aus' && !c.top && c.id !== OPEN && pick('cp-' + c.id, 'Oberkategorie', c.p || '', topOptions(), v => { if (v) c.p = v; else delete c.p; ui.open = ui.sub = ''; return { k: 'kat', text: `«${c.n}» ${v ? `gehört zu «${catName(v)}»` : 'hat keine Oberkategorie'}` }; })];
  const drop = c => [OPEN, 'ein'].includes(c.id) ? h('p', { class: 'side' }, 'Diese Kategorie braucht die App, sie lässt sich nur umbenennen.')
    : sure('cd-' + c.id, c.top ? 'Oberkategorie entfernen' : 'Kategorie entfernen', kidsOf(S, c).length ? `«${c.n}» entfernen? Die Unterkategorien und ihre Buchungen bleiben.` : `«${c.n}» entfernen? Ihre Buchungen bleiben erhalten und werden neu zugeordnet.`, 'Entfernen', () => dropCat(c));
  const one = (c, i, inner) => fold('k-' + c.id, i, h('span', { class: 'name' }, c.n), () => [edit(c), drop(c)], inner), set = (k, i, n, list, own) => fold(k, i, [h('span', { class: 'name' }, n), h('br'), h('span', { class: 'side' }, list.length === 1 && !own ? list[0].n : many(list.length, own ? 'Unterkategorie' : 'Kategorie', own ? 'Unterkategorien' : 'Kategorien'))], () => [own && edit(own), list.length > 0 && h('div', { class: 'card group' }, list.map(c => one(c, 0, true))), own && drop(own)]);
  const loose = looseOf(S), kind = k => S.cats.filter(c => c.k === k);
  return [loose.length > 0 && h('section', { 'data-k': 'kat-lose' }, h('h2', {}, 'Ohne Oberkategorie'), h('p', { class: 'side' }, 'Klappe eine Kategorie auf und wähle, wohin sie gehört.'), h('div', { class: 'list' }, loose.map((c, i) => one(c, i)))),
    h('section', { 'data-k': 'kat-liste' }, h('h2', {}, 'Kategorien'), h('div', {}, status('kat')), h('div', { class: 'list' }, topsOf(S).map((c, i) => set('k-' + c.id, i, c.n, kidsOf(S, c), c)), ['ein', 'anlage'].map((k, i) => kind(k).length > 0 && set('kg-' + k, 6 + i, KINDS[k], kind(k))), set('kg-aussen', 8, 'Ausserhalb', [...S.cats.filter(c => c.id === OPEN), ...kind('neutral')])))];
}
function viewSettings() {
  const kinds = { ein: 'Einnahme', aus: 'Ausgabe', anlage: 'Sparen und anlegen', neutral: 'Zählt nicht mit' }, bad = ui.err?.k === 'cat-neu';
  return { key: 'set', label: 'Gespeicherte Buchungen', number: String(S.tx.length).replace(/\B(?=(\d{3})+$)/g, "'"), sub: typeof syncCfg === 'function' && syncCfg() ? 'Auf diesem Gerät, verschlüsselt abgeglichen' : 'Nur auf diesem Gerät', body: [
    refSetting(),
    h('section', {}, h('h2', {}, 'Sicherung'), h('p', {}, 'Löschst du im Browser die Websitedaten, sind auch deine Buchungen weg. Speichere deshalb nach jedem Import eine Sicherung. Sie ist nicht verschlüsselt, also behandle sie wie deinen Kontoauszug.'),
      h('div', { class: 'row' }, action('sich', 'Sicherung speichern', async () => {
        const name = `Finanzplaner-Sicherung-${thisMonth()}-${String(new Date().getDate()).padStart(2, '0')}.json`, file = new File([JSON.stringify(S)], name, { type: 'application/json' });
        if (TOUCH && navigator.canShare?.({ files: [file] })) {                  // iPhone und iPad: Teilen-Menü, dort «In Dateien sichern»
          try { await navigator.share({ files: [file] }); return 'Sicherung weitergegeben'; }
          catch (e) { if (e.name === 'AbortError') return null; }                // abgebrochen; bei anderen Fehlern normal herunterladen
        }
        const url = URL.createObjectURL(file), a = h('a', { href: url, download: name });
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
        return 'In den Downloads gespeichert';
      }, true, demo || broken)),
      !demo && h('div', { class: 'row' }, ui.restore ? sureRestore() : filePick('laden', 'Sicherung laden', '.json,application/json', async (f, step) => {
        let n; try { n = checkState(JSON.parse(await f.text())); } catch { throw new Fail('laden', 'Die Datei ist keine gültige Sicherung des Finanzplaners.'); }
        await step(1);
        if (hasData(S) || broken) { ui.restore = n; return null; }
        return restore(n);
      }))),
    typeof syncCard === 'function' && syncCard(),
    typeof postCard === 'function' && postCard(),
    peopleSetting(),
    typeof claudeSetting === 'function' && claudeSetting(),
    h('section', {}, h('h2', {}, 'Importe'), !S.imports.length && h('p', { class: 'side' }, 'Noch keine.'), h('div', { class: 'list' }, S.imports.map((x, i) => {
      const n = S.tx.filter(t => t.i === x.id).length;
      return fold('im-' + x.id, i, [line(x.n, String(n)), h('span', { class: 'side' }, 'importiert am ' + showDate(x.at))], () => [h('p', { class: 'any' }, x.n), sure('undo-' + x.id, 'Import rückgängig machen', `${many(n, 'Buchung', 'Buchungen')} aus diesem Import entfernen? Buchungen, die auch in einem anderen Auszug stehen, fehlen danach. Importiere jenen Auszug in dem Fall nochmals.`, 'Entfernen', () => { const n = undoImport(S, x.id); if (save()) ok('importe', `${many(n, 'Buchung', 'Buchungen')} entfernt`); settle({ open: '' }); })]);
    })), h('div', {}, status('importe'))),
    catSettings(),
    h('section', { 'data-k': 'kat-neu' }, h('h2', {}, 'Neue Kategorie'), h('div', { class: 'card pad' }, h('label', { class: 'field' }, h('span', {}, 'Name'), h('input', { 'data-k': 'cat-neu', class: bad ? 'shake' + (ui.err.n % 2 + 1) : '', 'aria-invalid': bad ? 'true' : undefined }), status('cat-neu')), chips('nk', ui.newKind, Object.entries(kinds), v => settle({ newKind: v })),
        ui.newKind === 'aus' && h('label', { class: 'field' }, h('span', {}, 'Oberkategorie'), h('span', { class: 'pick' }, h('select', { 'data-k': 'nk-top', value: newTop(), onchange: e => settle({ newTop: e.target.value }) }, [...topOptions(), ['*', 'Ist selbst eine Oberkategorie']].map(([v, n]) => h('option', { value: v, 'data-k': 'o' + v }, n))), icon('down'))),
        h('div', { class: 'row' }, action('cat-add', 'Hinzufügen', async () => {
          const f = $k('cat-neu'), n = tidy(f.value), to = ui.newKind === 'aus' ? newTop() : ''; if (!n) throw new Fail('cat-neu', 'Bitte einen Namen eingeben');
          S.cats.push({ id: 'k' + uid(), n, k: ui.newKind, b: 0, ...(to === '*' ? { top: true } : to ? { p: to } : {}) }); f.value = ''; return save() || demo ? 'Hinzugefügt' : null;
        }, true)))),
    h('section', {}, h('h2', {}, 'Regeln'), !S.rules.length && h('p', { class: 'side' }, 'Noch keine. Eine Regel entsteht, wenn du bei einer Buchung die Kategorie änderst. Bekannte Namen wie Migros, SBB oder Swisscom ordnet die App selbst zu.'),
      h('div', { class: 'list' }, S.rules.map((r, i) => fold('r-' + ruleKey(r), i, [h('span', { class: 'name' }, r.w), h('br'), h('span', { class: 'side' }, (r.s ? shareText(r.s) : S.cats.find(c => c.id === r.c)?.n || '') + (r.d ? ' · nur Eingänge' : '') + (r.ki ? ' · von Claude' : ''))], () => [h('p', { class: 'any' }, `Gilt für ${r.d ? 'Eingänge' : 'Buchungen'} mit dem Text «${r.w}».`), plainBtn('rd-' + ruleKey(r), 'Regel entfernen', () => { S.rules = S.rules.filter(z => z !== r); if (save()) ok('regeln', 'Regel entfernt'); settle({ open: '' }); })]))), h('div', {}, status('regeln'))),
    !demo && h('section', {}, h('h2', {}, 'Alles löschen'), sure('weg', 'Alle Daten auf diesem Gerät löschen', typeof syncCfg === 'function' && syncCfg() ? 'Alles auf diesem Gerät löschen und den Abgleich hier beenden? Auf den anderen Geräten und verschlüsselt auf dem Server bleiben die Daten.' : 'Alle Buchungen, Budgets, Planungen und Regeln endgültig löschen? Das geht nur mit einer Sicherung wieder zurück.', 'Endgültig löschen', () => {
      try { localStorage.removeItem(KEY); } catch { /* ohne Speicher gibt es nichts zu löschen */ }
      if (typeof setCfg === 'function') setCfg(null);
      if (typeof setClaude === 'function') setClaude(null);
      dropOpen(); lastRaw = null;
      S = emptyState(); broken = false; error = ''; jump(); go({ tab: 'start' });
    }))] };
}
function restore(n) {
  S = n; broken = false; error = ''; const saved = save(); jump(); ui.restore = null; ui.opening = false;
  return saved ? `Geladen: ${many(n.tx.length, 'Buchung', 'Buchungen')}` : null;
}
function sureRestore() {
  const n = ui.restore;
  return h('div', { 'data-k': 'restore' }, h('p', { style: 'margin-bottom:10px' }, `Die Sicherung enthält ${many(n.tx.length, 'Buchung', 'Buchungen')} und ${many(Object.keys(n.plans).length, 'Jahresplanung', 'Jahresplanungen')}. Sie ersetzt alles, was jetzt in der App ist.`),
    h('div', { class: 'row' }, plainBtn('laden-ja', 'Ersetzen', () => { const t = restore(n); if (t) ok('laden', t); render(); }, 'btn main'), plainBtn('laden-nein', 'Abbrechen', () => settle({ restore: null }))));
}

/*ABGLEICH*/
/* ---------- Beispiel mit erfundenen Daten ---------- */
function startDemo() {
  demo = true; S = emptyState();
  const plan = { wohnen: 1600, lebensmittel: 550, restaurant: 200, verkehr: 150, gesundheit: 420, telekom: 80, person: 400, abos: 40, freizeit: 120, einkauf: 200 };
  for (const c of S.cats) c.b = (plan[c.id] || 0) * 100;
  const now = thisMonth();
  for (let i = 5; i >= 0; i--) {
    const m = shiftMonth(now, -i), v = (n, k) => Math.round(n * 100 * (1 + ((i * 7 + k * 3) % 9 - 4) / 25));
    [[25, 'Gutschrift Lohn Muster AG', 540000], [1, 'Dauerauftrag Miete Beispiel Immobilien', -155000], [3, 'Krankenkasse Beispiel', -38500], [4, 'Einkauf Migros Musterstadt', -v(86, 1)],
      [8, 'Einkauf Coop Musterstadt', -v(64, 2)], [11, 'SBB Mobile Ticket', -v(48, 3)], [12, 'Restaurant Sonne', -v(78, 4)], [14, 'Swisscom Rechnung', -6900], [15, 'Einkauf Migros Musterstadt', -v(142, 5)],
      [17, 'Digitec Galaxus Bestellung', -v(235, 6)], [19, 'Pizzeria Beispiel', -v(145, 7)], [21, 'Zahlung Verein Musterstadt', -4000], [22, 'Einkauf Denner Musterstadt', -v(175, 8)], [23, 'Netflix', -1990], [24, 'Kino Beispiel', -v(38, 2)], [26, 'Dauerauftrag Anlagekonto', -30000]]
      .forEach(([d, t, a]) => addTx(S.tx, [{ d: m + '-' + String(d).padStart(2, '0'), t, a }]));
  }
  for (let i = 5; i >= 0; i--) addTx(S.tx, [{ d: shiftMonth(now, -i) + '-27', t: 'Dauerauftrag Sparen Anwaltsprüfung', a: -50000 }]);
  /* Ein Monat, der nicht so gut lief, damit der Rückblick etwas zu zeigen hat */
  const last = shiftMonth(now, -1);
  addTx(S.tx, [['06', 'Café Beispiel', -1840], ['07', 'Restaurant Sonne', -6250], ['13', 'Pizzeria Beispiel', -4480], ['20', 'Restaurant Sonne', -7120], ['14', 'Zalando Bestellung', -18990], ['21', 'Theater Beispiel', -6800]].map(([d, t, a]) => ({ d: last + '-' + d, t, a })));
  /* Zehn Tage Ferien: zuhause fällt in dieser Zeit nichts an, bezahlt wird mit einer anderen Karte */
  const away = shiftMonth(now, -2), on = [away + '-10', away + '-19'];
  S.tx = S.tx.filter(t => t.d < on[0] || t.d > on[1] || !isHome(S, catOf(S, t)));
  addTx(S.tx, [{ d: away + '-09', t: 'Überweisung Reisekarte Beispiel', a: -120000, c: 'reisen' }, { d: shiftMonth(away, -1) + '-18', t: 'EasyJet Beispielflug', a: -18600 }]);
  S.trips = [{ id: uid(), n: 'Lissabon', from: on[0], to: on[1], left: 8000, tx: { [S.tx.at(-1).id]: true } }];
  S.tx = S.tx.filter(t => t.d <= addDays(today(), -3));            // ein Auszug ist nie ganz aktuell
  const amounts = [5400, 1450, 4000, 2500, 110, 335, 520, 120, 180, 40, 95, 385, 500, 320, 69, 0, 0, 100, 40, 1500, 200, 200, 300];
  S.worth = { bank: { a: 1240000, d: today() }, inv: { a: 685000, d: today() } };
  S.plans[ui.year] = { start: 900000, goal: 0, tax: { a: 65000, m: 1, s: 0 }, items: TEMPLATE.map(([n, c, r, m], i) => ({ id: uid(), n, c, a: amounts[i] * 100, r, m, e: 12 })).filter(i => i.a) };
  const cost = [1550, 480, 400, 300, 30, 3000, 2400, 350, 550, 3000];
  S.exam = { ...newExam(emptyState(), shiftMonth(now, -5)), have: 2000000, rate: 120000, learn: shiftMonth(now, 13), ...flowDates(shiftMonth(now, 13), FLOW), items: EXAM_COSTS.map(([id, n, r], i) => ({ id, n, a: cost[i] * 100, r })) };
  jump(); go({ tab: 'start' });
}

load();
ui.later = readOpen();
go({ pre: ui.later });
navigator.storage?.persist?.().catch(() => {});       // Browser bitten, die Daten nicht von selbst zu löschen
/*INSTALLIERT*/
