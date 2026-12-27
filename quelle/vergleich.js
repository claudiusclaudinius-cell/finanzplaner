/* ---------- Ansicht «Plan», Vergleich: links ausgeben, rechts auf die Seite legen ---------- */
const AREAS = [['plan', 'Vergleich'], ['planung', 'Ausgaben'], ['pruefung', 'Sparplan']];
const navOf = tab => AREAS.some(a => a[0] === tab) ? 'plan' : tab;
/* Oberkategorien mit ihren Beträgen, grösste zuletzt. amount liefert den Betrag einer Kategorie. */
const groupSums = amount => catTree(c => amount(c) !== 0).map(g => ({ n: g.id === OPEN ? 'Übriges' : g.n || catName(g.id), a: g.list.reduce((n, [c]) => n + amount(c), 0) })).sort((p, q) => p.a - q.a);
const MAX_BLOCKS = 8;
function spendBlocks(v) {
  const tax = c => c.id === 'steuern' ? 0 : v.by.get(c.id) || 0;
  let list = [...groupSums(tax), { n: 'Steuern', a: v.tax }].map(b => ({ ...b, a: francs(b.a) })).filter(b => b.a > 0).sort((p, q) => p.a - q.a);
  if (!list.length) return list;
  if (list.length > MAX_BLOCKS) { const small = list.filter(b => b.n !== 'Übriges').slice(0, list.length - MAX_BLOCKS + 1), rest = list.filter(b => !small.includes(b) && b.n !== 'Übriges'); list = [...rest, { n: 'Übriges', a: list.reduce((n, b) => n + b.a, 0) - rest.reduce((n, b) => n + b.a, 0) }].sort((p, q) => p.a - q.a); }
  list.at(-1).a += v.spend - list.reduce((n, b) => n + b.a, 0);      // Rundung auf ganze Franken
  return list;
}
/* Eine Säule als zusammenhängende Form. Kleine Teile bekommen eine Mindesthöhe für den Text, dafür gibt der grösste etwas ab: So bleibt die Gesamthöhe im Massstab. */
const BLOCK_MIN = 27;
function blockHeights(list, scale) {
  const hs = list.map(b => Math.max(BLOCK_MIN, b.a * scale)), over = hs.reduce((n, x) => n + x, 0) - list.reduce((n, b) => n + b.a, 0) * scale, top = hs.indexOf(Math.max(...hs));
  hs[top] = Math.max(BLOCK_MIN, hs[top] - over); return hs;
}
const TONES = [[211, 230, 228], [148, 188, 190]];
const tone = p => `rgb(${TONES[0].map((c, i) => Math.round(c + (TONES[1][i] - c) * p)).join()})`;
const plain = a => chf(a).slice(4);
function tower(k, title, total, list, scale, to) {
  const hs = blockHeights(list, scale);
  return h('button', { type: 'button', class: 'tower', 'data-k': k, 'aria-label': `${title} ${chf(total)}: ${list.map(b => `${b.n} ${chf(b.v ?? b.a)}`).join(', ')}`, onclick: () => go(to) },
    h('span', { class: 'side' }, title), h('span', { class: 'big' }, plain(total)),
    h('span', { class: 'stack' }, h('span', { class: 'shape' }, list.map((b, i) => h('span', { class: 'block' + (b.cls ? ' ' + b.cls : ''), style: `height:${hs[i].toFixed(1)}px${b.cls ? '' : ';background:' + tone(list.length > 1 ? i / (list.length - 1) : 1)}` }, h('span', { class: 'name' }, b.n), h('span', {}, plain(b.v ?? b.a)))))));
}
const monthWhole = m => isWhole(firstDay(S), dataTill(S), spanOf('monat', m));
function viewCompare() {
  const e = S.exam, base = { key: 'vergleich', number: 'Vergleich', word: true }, now = thisMonth(), months = plannedMonths(S);
  if (ui.vm && months.includes(ui.vm)) return viewCompareMonth(ui.vm, months);
  const past = months.length > 0 && h('section', { 'data-k': 'bisherige' }, h('h2', {}, 'Bisherige Monate'), h('div', { class: 'card group' }, months.slice(-12).reverse().map((m, i) => {
    const x = monthVersus(S, m), whole = monthWhole(m), bad = x.spent > x.planned || (whole && x.aside < x.want);
    return goCard('vm-' + m, i, [line(showMonth(m), chf(x.spent)), h('span', { class: bad ? 'warn' : 'side' }, x.spent > x.planned ? `${chf(x.spent - x.planned)} zu viel ausgegeben` : !whole ? 'Noch nicht ganz importiert' : x.aside < x.want ? `${chf(x.want - x.aside)} zu wenig zurückgelegt` : 'Im Plan')], { vm: m }); })));
  const first = (title, text, k, label, to) => ({ ...base, sub: 'Ausgeben und auf die Seite legen', body: [h('section', {}, h('h2', {}, title), h('p', {}, text), h('div', { class: 'row' }, plainBtn(k, label, () => go(to), 'btn main'))), past] });
  if (!e) return first('Noch kein Sparplan', 'Für den Vergleich braucht es deinen Sparplan.', 'vg-sparplan', 'Sparplan erstellen', { tab: 'pruefung', exam: 'stand' });
  if (now >= e.learn) return first(now < e.back ? 'Die Lernzeit läuft' : 'Die Lernzeit ist vorbei', 'Der Vergleich galt bis zum Lernbeginn.', 'vg-sparplan', 'Zum Sparplan', { tab: 'pruefung', exam: 'stand' });
  const v = versus(S);
  if (!v) { const y = [now, e.from, S.begin || ''].sort().at(-1).slice(0, 4); return first('Zuerst der Lohn', `Für den Vergleich braucht es Lohn und Ausgaben in der Planung ${y}.`, 'vg-planung', `Zur Planung ${y}`, { tab: 'planung', year: y }); }
  if (!v.target) return first('Zuerst der Bedarf', 'Trag ein, was die Lernzeit kostet. Daraus ergibt sich, wie viel du zurücklegen musst.', 'vg-bedarf', 'Bedarf eintragen', { tab: 'pruefung', exam: 'bedarf' });
  const spend = spendBlocks(v), covered = Math.min(v.want, Math.max(0, v.free)), left = Math.max(0, v.free - v.want), year = v.first.slice(0, 4);
  const aside = [left > 0 && { n: 'Übrig', a: left, cls: 'left' }, v.gap > 0 && { n: 'Es fehlen', a: Math.min(v.gap, v.want), v: v.gap, cls: 'miss' }, v.move > 0 && { n: 'Eigene Konten', a: v.move, cls: 'own' }, covered > 0 && { n: v.gap > 0 ? 'Gedeckt' : 'Sparplan', a: covered, cls: 'have' }].filter(Boolean);
  const sum = l => l.reduce((n, b) => n + b.a, 0), scale = (WIDE.matches ? 330 : 270) / Math.max(1, sum(spend), sum(aside)), plan = { tab: 'planung', year, part: 'uebersicht' }, saving = { tab: 'pruefung', exam: 'stand' };
  const ways = v.gap > 0 ? [goCard('vg-weniger', 1, twoLines('Weniger ausgeben', `${chf(v.gap)} pro Monat`), plan), v.met ? goCard('vg-senken', 2, twoLines('Oder Sparrate senken', `auf ${chf(v.need)}`), saving) : v.later && goCard('vg-spaeter', 2, twoLines('Oder später lernen', `etwa ab ${showMonth(v.later)}`), { tab: 'pruefung', exam: 'bedarf' })]
    : [left > 0 && goCard('vg-anlegen', 1, twoLines('Übrig zum Anlegen', `${chf(left)} pro Monat`), saving)];
  if (e.rate < v.want) ways.push(goCard('vg-rate', 3, twoLines(e.rate ? 'Sparrate erhöhen' : 'Sparrate festlegen', `auf ${chf(v.want)}${e.rate ? `, heute ${chf(e.rate)}` : ''}`), saving));
  return { key: 'vergleich', label: v.gap > 0 ? 'Es fehlen pro Monat' : 'Übrig pro Monat', number: chf(v.gap > 0 ? v.gap : left), sub: `Einnahmen im Schnitt ${chf(v.inn)}, ${monthSpan(v.first, v.last)}`, body: [
    h('section', { 'data-k': 'zwei' }, h('div', { class: 'card towers in' }, tower('vg-aus', 'Ausgeben', v.spend, spend, scale, plan), tower('vg-seite', 'Auf die Seite', v.want + v.move, aside, scale, saving)),
      v.open.map(([y, n]) => h('p', { class: 'warn', style: 'margin:14px 0 0' }, `${many(n, 'Posten', 'Posten')} ${y} ohne Betrag. `, plainBtn('vg-offen-' + y, 'Ergänzen', () => go({ tab: 'planung', year: y, part: 'posten' }), 'link')))),
    ways.some(Boolean) && h('section', { 'data-k': 'wege' }, h('h2', {}, v.gap > 0 ? 'So geht es auf' : 'Es geht auf'), h('div', { class: 'card group' }, ways)), past] };
}
/* Ein vergangener Monat: was geplant war und was wirklich gebucht ist */
function viewCompareMonth(m, months) {
  const x = monthVersus(S, m), at0 = months.indexOf(m), over = x.spent - x.planned, short = x.want - x.aside, whole = monthWhole(m);
  const side = (k, title, a, plan, bad, text) => h('div', { class: 'card pad in', 'data-k': k }, h('span', { class: 'side' }, title), h('span', { class: 'big' }, plain(a)), h('span', { class: 'side' }, `Plan ${plain(plan)}`), bad > 0 && h('span', { class: 'warn' }, `${plain(bad)} ${text}`));
  const rows = groupSums(c => Math.max(Math.abs(x.plan(c)), Math.abs(x.real(c)))).map(g => g.n), real = new Map(groupSums(x.real).map(g => [g.n, g.a])), plan = new Map(groupSums(x.plan).map(g => [g.n, g.a]));
  const list = rows.map(n => ({ n, a: real.get(n) || 0, p: plan.get(n) || 0 })).filter(r => r.a || r.p).sort((p, q) => (q.a - q.p) - (p.a - p.p));
  return { key: 'vergleich-' + m, period: [showMonth(m), n => { const to = months[at0 + n]; if (to) go({ vm: to }); }], ...(short > 0 ? { label: whole ? 'Zu wenig zurückgelegt' : 'Noch zurückzulegen', number: chf(short) } : over > 0 ? { label: 'Zu viel ausgegeben', number: chf(over) } : { number: 'Im Plan', word: true }), sub: `Einnahmen ${chf(x.inn)}`, body: [
    h('section', {}, h('div', { class: 'both' }, side('vm-aus', 'Ausgegeben', x.spent, x.planned, over, 'zu viel'), side('vm-seite', 'Auf die Seite', x.aside, x.want, short, whole ? 'zu wenig' : 'offen')),
      !whole && h('p', { class: 'side', style: 'margin:14px 0 0' }, 'Der Monat ist noch nicht ganz importiert.'), x.reserve > 0 && h('p', { class: 'side', style: 'margin:14px 0 0' }, `Dazu für Steuern reservieren: ${chf(x.reserve)}`)),
    list.length > 0 && h('section', { 'data-k': 'vm-wo' }, h('h2', {}, 'Wo es herkommt'), h('div', { class: 'card pad in rows' }, list.map(r => h('div', { 'data-k': 'vr-' + r.n }, line(r.n, [plain(r.a), h('span', { class: 'side' }, ` von ${plain(r.p)}`)]), bar(r.p ? r.a / r.p : r.a > 0 ? 1 : 0, r.a > r.p, 'Anteil des Plans'))))),
    h('div', { class: 'row', style: 'margin-top:24px' }, plainBtn('vm-zurueck', 'Zum ganzen Plan', () => go({ vm: '' })))] };
}
