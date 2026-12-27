/* ---------- Ansichten «Start» und «Verlauf» ---------- */
const shortDay = (d, year) => `${+d.slice(8)}. ${MONTHS[+d.slice(5, 7) - 1]}${year ? ' ' + d.slice(0, 4) : ''}`;
const spanText = (k, e, short) => { const mon = d => { const n = MONTHS[+d.slice(5, 7) - 1]; return short && n.length > 4 ? n.slice(0, 3) + '.' : n; }; return `${+k.slice(8)}. ${k.slice(0, 7) === e.slice(0, 7) ? '' : mon(k) + ' '}bis ${+e.slice(8)}. ${mon(e)}`; };
/* Die App kennt nur, was importiert ist. Deshalb steht überall dabei, bis wann. */
function dataAge() {
  const till = dataTill(S); if (!till) return null;
  const n = Math.round((Date.parse(today()) - Date.parse(till)) / 864e5);
  return { till, n, text: `Stand ${shortDay(till, till.slice(0, 4) !== today().slice(0, 4))}${n > 1 ? `, vor ${n} Tagen` : ''}` };
}
/* Breite Fenster: zwei Spalten, sonst untereinander */
const split = (left, right) => WIDE.matches ? h('div', { class: 'columns' }, h('div', {}, left), h('div', {}, right)) : null;

/* ---------- Start: Sparziel, was zu tun ist und die nächsten grossen Zahlungen. Der Rückblick steht im «Verlauf». So wenig Text wie möglich, Erklärungen stehen in den Ansichten dahinter. ---------- */
function viewHome() {
  const e = S.exam, x = e && examView(S), goal = x && x.target > 0, age = dataAge(), learning = x && (x.phase === 'lernen' || x.phase === 'fertig');
  const head = goal ? { label: learning ? 'Noch vorhanden' : 'Gespart', number: chf(x.total), meter: x.total / x.target, sub: [['Ziel', chf(x.target)], !learning && ['Fehlt noch', chf(Math.max(0, x.target - x.total))], learning ? ['Prüfung', showMonth(nextExam(e))] : ['Lernbeginn', showMonth(e.learn)]] }
    : { number: 'Sparziel', word: true, sub: 'Noch nicht festgelegt' };
  const plan = goal ? homeGoal(e, x, learning) : h('section', { 'data-k': 'ziel' }, plainBtn('ziel-neu', 'Sparziel festlegen', () => go({ tab: 'pruefung', exam: e ? 'bedarf' : 'stand' }), 'btn main'));
  const todo = homeTodos(x), bills = homeBills();
  return { key: 'start', ...head, foot: age?.text, body: (bills && split([plan, todo], [bills])) || [plan, todo, bills] };
}
const twoLines = (name, text) => [h('span', { class: 'name' }, name), h('br'), h('span', { class: 'side' }, text)];
const ago = n => n < 60 ? `${Math.floor(n / 7)} Wochen` : `${Math.floor(n / 30)} Monaten`;
function homeTodos(x) {
  const list = todos(S, x), row = { rate: t => goCard('todo-rate', 1, twoLines(`Sparrate für ${MONTHS[+thisMonth().slice(5) - 1]} überweisen`, (t.part ? 'noch ' : '') + chf(t.a)), { tab: 'pruefung', exam: 'stand', open: 'em-' + thisMonth() }),
    offen: t => goCard('todo-offen', 1, h('span', { class: 'name' }, `${many(t.n, 'Buchung', 'Buchungen')} zuordnen`), { tab: 'buchungen', cat: OPEN, q: '', span: 'seit', since: SINCE }),
    import: t => goCard('todo-import', 1, twoLines('Kontoauszug importieren', `Letzter Import vor ${ago(t.n)}`), () => $k('import').click()) };
  return list.length > 0 && h('section', { 'data-k': 'todo' }, h('h2', {}, 'Zu erledigen'), h('div', { class: 'card group' }, list.map(t => row[t.k](t))));
}
function homeBills() {
  const list = nextBills(S);
  return list.length > 0 && h('section', { 'data-k': 'zahlungen' }, h('h2', {}, 'Nächste grosse Zahlungen'), h('div', { class: 'card group' }, list.map(({ i, y, m, a }) =>
    goCard(`zahlung-${i.id}-${m}`, 2, [line(i.n || S.cats.find(c => c.id === i.c).n, chf(a)), h('span', { class: 'side' }, showMonth(m))], { tab: 'planung', year: y, part: 'posten', open: 'i-' + i.id }))));
}
function homeGoal(e, x, learning) {
  const f = learning ? null : savePlan(S);
  const to = { tab: 'pruefung', exam: 'stand' }, card = (title, warn, text) => goCard('ziel', 0, [h('span', { class: 'name' }, title), text && [h('br'), h('span', { class: warn ? 'warn' : 'side' }, text)]], to);
  return h('section', { class: 'list', 'data-k': 'ziel' },
    !e.flow && !learning && goCard('ablauf-neu', 0, [h('span', { class: 'name' }, 'Neuer Ablauf für Zürich'), h('br'), h('span', { class: 'side' }, 'Prüfen und übernehmen')], to),
    learning ? (x.phase === 'fertig' ? card('Lernzeit vorbei') : x.total >= x.soll ? card('Es reicht') : card('Es wird knapp', true, `${chf(x.soll - x.total)} zu wenig`))
      : x.total >= x.target && x.short <= 0 ? card('Ziel erreicht')
      : !e.rate ? card('Sparrate festlegen', false, x.need === null ? null : `Nötig: ${chf(x.need)} pro Monat`)
      : x.phase === 'vorher' ? card(`Beginnt ${inMonth(e.from)}`, false, x.short > 0 && x.need !== null ? `Nötig: ${chf(x.need)} pro Monat` : `${chf(e.rate)} pro Monat`)
      : x.short <= 0 ? card('Auf Kurs', false, x.tight ? `Nötig: ${chf(x.need)} pro Monat` : `${chf(e.rate)} pro Monat`)
      : card('Noch nicht auf Kurs', true, x.need === null ? `${chf(x.short)} zu wenig` : `Nötig: ${chf(x.need)} pro Monat`), f && forecastCard(e, f, 1));
}
/* Was das Verbesserte für das Sparziel bedeutet */
function effect(sum, x) {
  const e = S.exam, miss = e.rate ? x.gap : 0;
  return `Zusammen ${chf(sum)}${miss > 0 ? `, fürs Ziel fehlen ${chf(miss)}` : ''}`;
}
function why(z) {
  const c = cause(z); if (!c) return '';
  return c.k === 'gross' ? `Eine Buchung mit ${chf(-c.t.a)}` : c.k === 'oft' ? `${c.n} statt ${c.was} Buchungen` : `${chf(c.avg)} statt ${chf(c.was)} pro Buchung`;
}
const compared = (z, r) => z.yard === null ? 'Noch kein Vergleich' : z.set ? `${planBudget(S, r.key) ? 'geplant' : 'Budget'} ${chf(z.yard)}` : `üblich ${chf(z.yard)}`;

/* ---------- Verlauf: was war (Buchungen) und, wo es noch keine gibt, was gemäss Plan kommt ---------- */
const sinceShort = () => 'Seit ' + (m => m.length > 4 ? m.slice(0, 3) + '.' : m)(MONTHS[+ui.since.slice(5) - 1]);
const scopeTabs = () => segments('scope', ui.scope, [['alle', 'Alle Monate'], ['monat', 'Ein Monat']], v => go({ scope: v }));
const viewReview = () => ui.scope === 'alle' ? viewMonths() : viewMonth();
const count = (n, a) => n + (a ? `, ${a} Mal` : '');
const placePairs = (tx, max, est) => pairs([...places(tx).slice(0, max).map(p => [count(p.n, p.count > 1 && p.count), exact(p.sum)]), est > 0 && ['Geschätzt, auf Reisen', exact(est)]]);

/* Alle Monate: der Schnitt zählt nur ganz importierte Monate, nie den laufenden und nie die Prognose */
function viewMonths() {
  const whole = wholeMonths(S, ui.since), x = whole.length ? spentSince(S, whole[0], whole.at(-1)) : spentSince(S, ui.since), n = whole.length || Math.max(1, x.months), per = a => Math.round(a / n);
  const first = [ui.since, SINCE, firstDay(S).slice(0, 7)].sort()[0], last = [ui.since, dataTill(S).slice(0, 7), thisMonth()].sort().at(-1), all = Array.from({ length: gapOf(first, last) + 1 }, (_, i) => shiftMonth(first, i)).map(m => [m, showMonth(m)]);
  const choice = h('section', { 'data-k': 'seit-wahl' }, h('label', { class: 'field' }, h('span', {}, 'Zeitraum beginnt im'), h('span', { class: 'pick' }, h('select', { 'data-k': 'seit-ab', value: ui.since, onchange: e => settle({ since: e.target.value }) }, all.map(([m, n]) => h('option', { value: m, 'data-k': 'o' + m }, n))), icon('down'))));
  const usage = usageCard(x, per), months = monthCharts(new Set(whole));
  return { key: 'alle', top: scopeTabs(), foot: dataAge()?.text, label: 'Im Schnitt pro Monat ausgegeben', number: chf(per(x.out)), sub: `${whole.length ? monthSpan(whole[0], whole.at(-1)) : 'Noch kein ganzer Monat'}, zusammen ${chf(x.out)}`,
    body: split([usage, choice], months) || [months, usage, choice] };
}
/* Wofür: eine Säule mit den Oberkategorien, jede mindestens so hoch, dass man sie gut trifft. Antippen zeigt darunter Unterkategorien und Händler. */
function usageCard(x, per) {
  const sum = (l, f) => l.reduce((n, [c]) => n + f(c), 0), groups = catTree(c => Math.abs(x.spent(c)) >= 50 || x.tx(c).length > 0).map(g => ({ ...g, n: g.id === OPEN ? 'Nicht zugeordnet' : g.n || catName(g.id), a: sum(g.list, x.spent) })).filter(g => per(g.a) >= 100).sort((p, q) => p.a - q.a);
  if (!groups.length) return h('section', { 'data-k': 'wofuer' }, h('h2', {}, 'Wofür, pro Monat'), h('p', {}, 'In dieser Zeit gibt es keine Ausgaben.'));
  const all = groups.reduce((n, g) => n + g.a, 0), hs = groups.map(g => 44 + 170 * g.a / all), on = groups.find(g => 'se-' + g.id === ui.open);
  const more = (key, tx) => tx.length > 0 && plainBtn('se-alle-' + key, key === OPEN ? 'Buchungen zuordnen' : 'Alle Buchungen ansehen', () => go({ tab: 'buchungen', cat: key, q: '', span: 'seit' }), 'link');
  const detail = g => h('div', { class: 'detail', 'data-k': 'detail-' + g.id }, line(g.n, chf(g.a)), h('p', { class: 'side' }, `Zusammen in dieser Zeit, ${Math.round(g.a / x.out * 100) || 'unter 1'} % aller Ausgaben`),
    g.sub ? h('div', { class: 'card group' }, [...g.list].sort((p, q) => x.spent(q[0]) - x.spent(p[0])).map(([c, n]) => fold('sk-' + c.id, 0, line(n, chf(x.spent(c))), () => [placePairs(x.tx(c), 8, x.est(c)), more(c.id, x.tx(c))], true))) : placePairs(x.tx(g.list[0][0]), 8, x.est(g.list[0][0])),
    more(g.id, g.list.flatMap(([c]) => x.tx(c))));
  return h('section', { 'data-k': 'wofuer' }, h('h2', {}, 'Wofür, pro Monat'), h('div', { class: 'card pad in' }, h('div', { class: 'shape' }, groups.map((g, i) => h('button', { type: 'button', class: 'block pickable', 'data-k': 'h-se-' + g.id, 'aria-expanded': String(g === on), style: `height:${hs[i].toFixed(1)}px;background:${tone(groups.length > 1 ? i / (groups.length - 1) : 1)}`, onclick: () => settle({ open: g === on ? '' : 'se-' + g.id, sub: '', subShut: '' }) },
    h('span', { class: 'name' }, g.n), h('span', { class: 'num' }, plain(per(g.a))), icon('down')))), on && detail(on)));
}
/* Eine zusammenhängende Form. list: { k, name, side, parts: [[Klasse, Betrag]], text, title, on, act }, height in px, max = Betrag bei voller Höhe */
function stepChart(list, max, height) {
  const long = Math.max(0, ...list.map(z => z.text.length)) * 7.6, dense = list.length * long > (WIDE.matches ? 420 : Math.min(innerWidth, 760) - 74);      // Beträge stehen senkrecht, wenn sie quer nicht passen
  return h('div', { class: 'run' + (dense ? ' dense' : '') }, list.map(z => { const px = z.parts.reduce((n, p) => n + Math.max(0, p[1]), 0) / max * height, out = px < (dense ? long + 8 : 26);
    return h('button', { type: 'button', 'data-k': z.k, 'aria-label': z.title, 'aria-pressed': z.on === undefined ? undefined : String(z.on), onclick: z.act },
      h('span', { class: 'col', style: `height:${height + (dense ? 0 : 4)}px` }, out && z.text && h('span', { class: 'amount out' }, z.text), z.parts.map(([cls, a], i) => a > 0 && h('i', { class: cls, style: `height:${(a / max * height).toFixed(1)}px` }, !out && z.parts.findIndex(p => p[1] > 0) === i && h('span', { class: 'amount' }, z.text)))),
      h('span', { class: 'side' }, z.name)); }));
}
/* Ein Bild pro Jahr, alle im gleichen Massstab */
function monthCharts(whole) {
  const till = dataTill(S), now = till.slice(0, 7), trips = tripInfo(S), plan = outlook(S, whole.has(now) ? shiftMonth(now, 1) : now), last = [now, ...plan.keys()].sort().at(-1), list = [];
  for (let m = [ui.since, now].sort()[0]; m <= last; m = shiftMonth(m, 1)) {
    const x = m <= now ? sums(S, m, trips) : null, real = x ? Math.max(0, x.out + x.shift + taxShift(S, m)) : 0, p = plan.get(m), part = !!x && !whole.has(m) && real > 0;
    list.push({ m, real, part, rest: p ? Math.max(0, p.spend - real) : 0, none: !real && !p });
  }
  const size = l => Math.max(1, ...l.map(z => z.real + z.rest)), max = size(list), years = [...new Set(list.map(z => z.m.slice(0, 4)))], cut = list.filter(z => z.part), has = [['real', 'Ausgegeben', list.some(z => z.real && !z.part)], ['part', 'Noch nicht vollständig', cut.some(z => z.real)], ['plan', 'Prognose gemäss Plan', list.some(z => z.rest)]].filter(z => z[2]);
  const name = z => `${showMonth(z.m)}: ${[z.real > 0 && `ausgegeben ${chf(z.real)}${z.part ? ', noch nicht vollständig' : ''}`, z.rest > 0 && `Prognose gemäss Plan ${chf(z.real + z.rest)}`].filter(Boolean).join(', ') || 'keine Angaben'}`;
  return h('section', { 'data-k': 'monate' }, h('h2', {}, 'Monat für Monat'), h('div', { class: 'keys' }, has.map(([k, n]) => h('span', { class: 'key ' + k }, n))),
    h('div', { class: 'list' }, years.map((y, i) => { const l = list.filter(z => z.m.startsWith(y)); if (l.every(z => z.none)) return null;
      return h('div', { class: 'card pad in', style: at(i), 'data-k': 'jahr-' + y }, h('h3', {}, y, l.some(z => z.rest) && !l.some(z => z.real) && h('span', { class: 'side' }, ', Prognose gemäss Plan')), stepChart(l.map(z => ({ k: 's-' + z.m, name: MONTHS[+z.m.slice(5) - 1].slice(0, 3), parts: [['plan', z.rest], [z.part ? 'part' : 'real', z.real]], text: z.none ? '' : plain(z.real + z.rest), title: name(z), act: () => go({ tab: 'monat', scope: 'monat', month: z.m }) })), size(l), Math.max(60, (WIDE.matches ? 210 : 180) * size(l) / max))); })));
}

/* Ein Monat: links, was üblich oder geplant ist, rechts, was war. Ohne Buchungen steht die Prognose gemäss Plan. */
function viewMonth() {
  const m = ui.month, till = dataTill(S), base = { top: scopeTabs(), foot: dataAge()?.text, period: [showMonth(m), n => settle({ month: shiftMonth(m, n), sure: '', open: '', week: '' })] };
  if (m > till.slice(0, 7)) return viewAhead(m, base);
  const { x, open, budget, rest, fromTax } = monthParts(), whole = monthWhole(m), pb = !!planBudget(S, m), v = pb ? monthVersus(S, m) : null, use = pb ? null : usualMonth(S, m), travel = travelCat(S), away = pb || !travel ? 0 : -x.by.get(travel.id) || 0;
  const real = new Map(S.cats.filter(c => c.k === 'aus' && (pb || c !== travel)).map(c => [c.id, pb ? v.real(c) : -x.by.get(c.id) || 0])), left = pb ? new Map(S.cats.filter(c => c.k === 'aus').map(c => [c.id, v.plan(c)])) : use?.by;
  const total = by => francs([...by.values()].reduce((n, a) => n + a, 0)), spent = total(real), goal = !left ? 0 : pb ? total(left) : groupSums(c => left.get(c.id) || 0).reduce((n, g) => n + francs(g.a), 0), diff = spent - goal, r = review(S, 'monat', m), daily = z => z.set || z.c !== travel, word = pb ? 'geplant' : 'üblich', close = Math.abs(diff) < (pb ? 2000 : Math.max(2000, goal * 0.05));
  const top = !left || (!whole && (close || diff < 0)) ? { label: whole ? 'Ausgegeben' : 'Bisher ausgegeben', number: chf(spent + away) } : close ? { number: pb ? 'Wie geplant' : 'Wie üblich', word: true } : { label: `${whole ? '' : 'Schon '}${diff > 0 ? 'mehr' : 'weniger'} als ${word}`.replace(/^./, c => c.toUpperCase()), number: chf(Math.abs(diff)) };
  const plan = { tab: 'planung', year: m.slice(0, 4), part: 'uebersicht' }, tx = { tab: 'buchungen', cat: '', q: '', span: 'monat' }, until = whole ? '' : till.startsWith(m) && till < spanOf('monat', m)[1] ? `, bis ${+till.slice(8)}.` : ', unvollständig';
  const [a, b] = pairBlocks(left || new Map(), goal, real, spent), scale = (WIDE.matches ? 330 : 270) / Math.max(1, goal, spent, ...[a, b].map(l => l.reduce((n, z) => n + z.a, 0)));
  const picture = h('section', { 'data-k': 'zwei' }, !r.n && !x.n ? h('p', {}, 'In diesem Monat gibt es keine Buchungen.') : h('div', { class: 'card towers in' + (left ? '' : ' one') }, left && tower('vm-soll', pb ? 'Geplant' : 'Üblich', goal, a, scale, pb ? plan : { tab: 'einstellungen', open: 'ref' }), tower('vm-ist', MONTHS[+m.slice(5) - 1] + until, spent, b, scale, tx)),
    !whole && h('p', { class: 'side under-card', 'data-k': 'unvollstaendig' }, till.startsWith(m) ? `Noch nicht vollständig, importiert bis ${shortDay(till)}.` : 'Noch nicht vollständig importiert.'),
    use && h('p', { class: 'side under-card', 'data-k': 'ueblich' }, `Üblich ist der Schnitt aus ${monthSpan(use.months[0], use.months.at(-1))}${use.months[0] < m && m < use.months.at(-1) ? ' ohne diesen Monat' : ''}.`),
    Math.abs(away) >= 100 && h('p', { class: 'side under-card', 'data-k': 'ohne-reisen' }, `Ohne Reisen von ${chf(away)}.`),
    v?.reserve > 0 && h('p', { class: 'side under-card' }, `In den Fixkosten sind ${chf(v.reserve)} für Steuern reserviert.`));
  const aside = v && (v.want > 0 || v.aside > 0) ? h('section', { 'data-k': 'seite' }, h('h2', {}, 'Auf die Seite gelegt'), h('div', { class: 'list' }, goCard('seite', 0, [line(v.want > 0 ? `Geplant ${plain(v.want)}` : 'Ohne Plan', plain(v.aside)), v.want > 0 && bar(v.aside / v.want, false, 'Anteil des Plans')], { tab: 'pruefung', exam: 'stand' }))) : examMonthCard();
  const parts = reviewParts({ ...r, worse: r.worse.filter(daily), better: r.better.filter(daily) }), weeks = weekCard(m), big = bigCard(m);
  return { key: 'monat', ...base, ...top, sub: [top.number !== chf(spent + away) && ['Ausgegeben', chf(spent + away)], ['Einnahmen', chf(x.inn)], x.inv && (x.inv > 0 ? ['Zurückgelegt', chf(x.inv)] : ['Bezogen', chf(-x.inv)]), fromTax > 0 && ['Aus Steuerrückstellung', chf(fromTax)]],
    body: split([picture, open, budget], [big, aside, parts, weeks, rest]) || [picture, big, open, aside, parts, weeks, budget, rest] };
}
/* Grosse Beträge, die nicht jeden Monat kommen: in vergangenen Monaten gebucht, in künftigen geplant */
function bigCard(m) {
  const { inn, out } = bigAmounts(S, m), y = m.slice(0, 4); if (!inn.length && !out.length) return null;
  const note = f => [f.t ? shortDay(f.t.d) : m > dataTill(S).slice(0, 7) ? '' : monthWhole(m) ? 'Geplant, keine passende Buchung' : 'Geplant, noch nicht gebucht', f.t && f.t.a > 0 && f.c.k === 'aus' ? `Rückzahlung, ${f.c.n}` : f.n === f.c.n ? '' : f.c.n, f.t && f.own && francs(f.own) !== francs(f.a) && `geplant ${chf(f.own)}`, f.tax && 'aus der Steuerrückstellung'].filter(Boolean).join(', ');
  const to = f => f.t ? { tab: 'buchungen', cat: f.c.id, q: '', span: 'monat', month: m, open: 't-' + f.t.id } : { tab: 'planung', year: y, part: f.i ? 'posten' : 'uebersicht', open: f.i && S.plans[y]?.items.some(i => i.id === f.i.id) ? 'i-' + f.i.id : f.i ? '' : 'p-tax' };
  const block = (title, l, sign) => l.length > 0 && [h('h3', {}, title), h('div', { class: 'card group' }, l.map((f, i) => goCard(`gross-${sign ? 'e' : 'a'}${i}`, i, [line(f.n, sign + chf(f.a)), h('span', { class: 'side' }, note(f))], to(f))))];
  return h('section', { 'data-k': 'gross' }, h('h2', {}, 'Grosse Beträge'), block('Einnahmen', inn, '+'), block('Ausgaben', out, ''));
}
/* Beide Säulen in derselben Reihenfolge und mit denselben Farben */
function pairBlocks(a, sa, b, sb) {
  const make = (by, sum) => fitBlocks(groupSums(c => by.get(c.id) || 0), sum), l = make(a, sa), r = make(b, sb), size = new Map();
  for (const z of [...l, ...r]) size.set(z.n, Math.max(size.get(z.n) || 0, z.a));
  const names = [...size].sort((p, q) => p[1] - q[1]).map(z => z[0]), sort = list => list.map(z => ({ ...z, t: names.length > 1 ? names.indexOf(z.n) / (names.length - 1) : 1 })).sort((p, q) => p.t - q.t);
  return [sort(l), sort(r)];
}
/* Ein Monat, für den noch nichts importiert ist */
function viewAhead(m, base) {
  const p = outlook(S, m).get(m), key = 'voraus', year = m.slice(0, 4), future = m > thisMonth(), plan = { tab: 'planung', year, part: 'uebersicht' };
  if (!p) return { key, ...base, number: future ? 'Noch kein Verlauf' : 'Nichts importiert', word: true, body: h('section', { 'data-k': 'leer' }, S.begin && m < S.begin ? h('p', {}, `${future ? 'Dieser Monat liegt noch vor dir. ' : ''}Deine Planung beginnt im ${showMonth(S.begin)}.`) : h('p', {}, 'Für diesen Monat gibt es noch keinen Plan.'),
    h('div', { class: 'row' }, !(S.begin && m < S.begin) && plainBtn('voraus-plan', 'Zum Plan', () => go({ tab: 'plan' }), 'btn main'))) };
  const spend = francs(p.spend), aside = francs(p.free + p.move), have = Math.max(0, aside), blocks = fitBlocks(groupSums(c => p.by.get(c.id) || 0), spend), scale = (WIDE.matches ? 330 : 270) / Math.max(1, spend, have);
  const picture = h('section', { 'data-k': 'zwei' }, h('div', { class: 'card towers in' }, tower('va-aus', 'Ausgeben', spend, blocks, scale, plan), tower('va-seite', aside < 0 ? 'Vom Ersparten' : 'Auf die Seite', Math.abs(aside), aside < 0 ? [{ n: 'Entnahme', a: -aside, cls: 'miss' }] : have ? [{ n: 'Möglich', a: have, cls: 'have' }] : [], scale, { tab: 'pruefung', exam: 'stand' })),
    h('p', { class: 'side under-card' }, 'Noch keine Buchungen in diesem Monat.'));
  const big = bigCard(m), change = h('section', { class: 'list' }, goCard('voraus-plan', 1, h('span', { class: 'name' }, 'Plan anpassen'), plan));
  return { key, ...base, label: 'Prognose gemäss Plan', number: chf(spend), sub: [['Einnahmen', chf(p.inn)]], body: (big && split([picture, change], [big])) || [picture, big, change] };
}
/* Alltag nach Wochen, eine Woche antippen zeigt, wofür */
function weekCard(m) {
  const list = weeksIn(S, m); if (list.length < 2 || !list.some(w => w.sum > 0)) return null;
  const on = list.find(w => w.a === ui.week), days = w => w.a === w.b ? `${+w.a.slice(8)}.` : `${+w.a.slice(8)}.–${+w.b.slice(8)}.`, parts = on && groupSums(c => on.by.get(c.id) || 0).reverse();
  return h('section', { 'data-k': 'wochen' }, h('h2', {}, 'Alltag pro Woche'), h('div', { class: 'card pad in' }, stepChart(list.map(w => ({ k: 'w-' + w.a, name: days(w), parts: [[w === on ? 'on' : w.b > dataTill(S) ? 'part' : 'real', w.sum]], text: w.sum ? plain(w.sum) : '', on: w === on, title: `${spanText(w.a, w.b)}: ${chf(w.sum)}`, act: () => settle({ week: w === on ? '' : w.a }) })), Math.max(1, ...list.map(w => w.sum)), 130),
    on && h('div', { class: 'detail', 'data-k': 'woche' }, line(spanText(on.a, on.b, true), chf(on.sum)), pairs(parts.map(g => [g.n, chf(g.a)])), on.tx.length > 0 && [h('h3', {}, 'Am meisten'), placePairs(on.tx, 5)])));
}
/* Woran es im Alltag lag: Reisen, was über und was unter dem Rahmen liegt */
function reviewParts(r) {
  const ex = S.exam && examView(S), goal = ex && ex.target > 0 && ['vorher', 'sparen'].includes(ex.phase) && ex.total < ex.target ? ex : null;
  const away = [...r.trips.map((x, i) => goCard('reise-' + x.t.id, i, tripHead(x), { tab: 'reisen', open: 'u-' + x.t.id })), !r.trips.length && r.loose >= 20000 && goCard('reise-neu', 0, [line('Warst du auf Reisen?', chf(r.loose)), h('span', { class: 'side' }, 'Mehrkosten berechnen')], { tab: 'reisen', newTrip: true })].filter(Boolean);
  return [r.worse.length > 0 && h('section', { 'data-k': 'schlechter' }, h('h2', {}, 'Hier kannst du sparen'), h('div', { class: 'list' }, r.worse.map((z, i) => reviewCard(z, i + 1, r))),
      goal && h('p', { class: 'side', style: 'margin-top:14px', 'data-k': 'wirkung' }, effect(r.worse.reduce((n, z) => n + z.diff, 0), goal))),
    r.better.length > 0 && h('section', { 'data-k': 'gut' }, h('h2', {}, 'Das lief gut'), h('div', { class: 'card pad in' }, pairs(r.better.map(z => [z.name, `${chf(-z.diff)} weniger`])))),
    away.length > 0 && h('section', { 'data-k': 'reisen' }, h('h2', {}, 'Reisen'), h('div', { class: 'list' }, away))];
}
function reviewCard(z, i, r) {
  const list = places(z.tx), over = r.worse.includes(z), text = over && why(z), days = daysIn(r.key.slice(0, 4), +r.key.slice(5));
  return fold('r-' + z.c.id, i, [line(z.name, over ? h('span', { class: 'warn' }, '+' + chf(z.diff)) : chf(z.spent)), h('span', { class: 'side' }, (over ? `${chf(z.spent)}, ${compared(z, r)}` : compared(z, r)) + (z.est ? `, ${chf(z.est)} geschätzt` : '')), text && [h('br'), h('span', { class: 'side' }, text)]], () => [
    pairs([['Ausgegeben', exact(z.spent)], z.est > 0 && ['Davon geschätzt, auf Reisen', exact(z.est)], z.yard !== null && [z.set ? planBudget(S, r.key) ? 'Geplant' : 'Budget' : 'Üblich', exact(z.yard)], z.yard !== null && [z.diff > 0 ? 'Darüber' : 'Darunter', exact(Math.abs(z.diff)), over ? 'warn' : 'sum']]),
    over && z.streak > 0 && h('p', {}, `Das ist der ${z.streak + 1}. Monat in Folge über dem Budget. Vielleicht ist das Budget zu knapp.`),
    list.length > 0 && [h('h3', {}, 'Wofür'), pairs(list.slice(0, 6).map(p => [p.n + (p.count > 1 ? `, ${p.count} Mal` : ''), exact(p.sum)]))],
    over && z.yard * 7 / days >= 500 && z.n > 2 && h('p', { class: 'side' }, `Im Rahmen bleibst du mit rund ${chf(Math.floor(z.yard * 7 / days / 500) * 500)} pro Woche.`),
    plainBtn('r-alle-' + z.c.id, 'Alle Buchungen ansehen', () => go({ tab: 'buchungen', cat: z.key, q: '', span: 'monat' }), 'link')]);
}
