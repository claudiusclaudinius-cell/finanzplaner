/* ---------- Ansichten «Start» und «Rückblick» ---------- */
const shortDay = (d, year) => `${+d.slice(8)}. ${MONTHS[+d.slice(5, 7) - 1]}${year ? ' ' + d.slice(0, 4) : ''}`;
const spanText = (k, e, short) => { const mon = d => { const n = MONTHS[+d.slice(5, 7) - 1]; return short && n.length > 4 ? n.slice(0, 3) + '.' : n; }; return `${+k.slice(8)}. ${k.slice(0, 7) === e.slice(0, 7) ? '' : mon(k) + ' '}bis ${+e.slice(8)}. ${mon(e)}`; };
const weekName = (k, short) => spanText(k, addDays(k, 6), short);
const spanName = r => r.scope === 'woche' ? weekName(r.key) : showMonth(r.key);
/* Die App kennt nur, was importiert ist. Deshalb steht überall dabei, bis wann. */
function dataAge() {
  const till = dataTill(S); if (!till) return null;
  const n = Math.round((Date.parse(today()) - Date.parse(till)) / 864e5);
  return { till, n, text: `Stand ${shortDay(till, till.slice(0, 4) !== today().slice(0, 4))}${n > 1 ? `, vor ${n} Tagen` : ''}` };
}
/* Breite Fenster: zwei Spalten, sonst untereinander */
const split = (left, right) => WIDE.matches ? h('div', { class: 'columns' }, h('div', {}, left), h('div', {}, right)) : null;

/* ---------- Start: das Ziel zuerst, dann der Rückblick. So wenig Text wie möglich, Erklärungen stehen in den Ansichten dahinter. ---------- */
function viewHome() {
  const e = S.exam, x = e && examStatus(S), goal = x && x.target > 0, age = dataAge(), tag = new Map(), month = lastDone(S, 'monat', tag), week = lastDone(S, 'woche', tag), learning = x && (x.phase === 'lernen' || x.phase === 'fertig');
  const head = goal ? { label: learning ? 'Noch vorhanden' : 'Gespart', number: chf(x.total), meter: x.total / x.target, sub: [['Ziel', chf(x.target)], !learning && ['Fehlt noch', chf(Math.max(0, x.target - x.total))], learning ? ['Prüfung', showMonth(nextExam(e))] : ['Lernbeginn', showMonth(e.learn)]] }
    : { number: 'Sparziel', word: true, sub: 'Noch nicht festgelegt' };
  const plan = goal ? homeGoal(e, x, learning) : h('section', { 'data-k': 'ziel' }, plainBtn('ziel-neu', 'Sparziel festlegen', () => go({ tab: 'pruefung', exam: e ? 'bedarf' : 'stand' }), 'btn main'));
  const back = S.tx.length > 0 && homeReview(month, week, x, learning);
  return { key: 'start', ...head, foot: age?.text, body: split([back], [plan]) || [plan, back] };
}
function homeGoal(e, x, learning) {
  const now = thisMonth(), to = { tab: 'pruefung', exam: 'stand' }, card = (title, warn, text) => goCard('ziel', 0, [h('span', { class: 'name' }, title), text && [h('br'), h('span', { class: warn ? 'warn' : 'side' }, text)]], to);
  return h('section', { class: 'list', 'data-k': 'ziel' },
    !e.flow && !learning && goCard('ablauf-neu', 0, [h('span', { class: 'name' }, 'Neuer Ablauf für Zürich'), h('br'), h('span', { class: 'side' }, 'Prüfen und übernehmen')], to),
    learning ? (x.phase === 'fertig' ? card('Lernzeit vorbei') : x.total >= x.soll ? card('Es reicht') : card('Es wird knapp', true, `${chf(x.soll - x.total)} zu wenig`))
      : x.total >= x.target ? card('Ziel erreicht')
      : !e.rate ? card('Sparrate festlegen', false, x.need === null ? null : `Nötig: ${chf(x.need)} pro Monat`)
      : x.short <= 0 ? card('Auf Kurs', false, `${chf(e.rate)} pro Monat`)
      : card('Noch nicht auf Kurs', true, x.need === null ? `${chf(x.short)} zu wenig` : `Nötig: ${chf(x.need)} pro Monat`),
    x.phase === 'sparen' && e.rate > 0 && x.total < x.target && goCard('ziel-monat', 1, [line(MONTHS[+now.slice(5) - 1], `${money(Math.round(x.paid / 100) * 100).slice(0, -3)} von ${chf(e.rate)}`), bar(x.paid / e.rate, false, 'Anteil der Sparrate')], to));
}
/* Kurzes Urteil über einen Zeitraum */
const verdict = r => { const [up, down, even] = !r.usuals ? ['über dem Budget', 'unter dem Budget', 'Wie budgetiert'] : !r.budgets ? ['mehr als üblich', 'weniger als üblich', 'Wie üblich'] : ['über deinem Rahmen', 'unter deinem Rahmen', 'In deinem Rahmen'];
  return !r.comparable ? 'Noch kein Vergleich möglich' : r.diff >= r.min ? `${chf(r.diff)} ${up}` : -r.diff >= r.min ? `${chf(-r.diff)} ${down}` : even; };
const toReview = (r, open = '') => ({ tab: 'monat', scope: r.scope, [r.scope === 'woche' ? 'week' : 'month']: r.key, open });
function homeReview(month, week, x, learning) {
  const total = goCard('seit', 1, line('Seit ' + showMonth(SINCE), chf(spentSince(S, SINCE).out)), { tab: 'monat', scope: 'seit', since: SINCE });
  if (!month && !week) return h('section', { class: 'list', 'data-k': 'zurueck' }, total, goCard('zum-monat', 2, h('span', { class: 'name' }, 'Laufender Monat'), { tab: 'monat', scope: 'monat' }));
  const r = month?.comparable ? month : week?.comparable ? week : null, top = r ? r.worse.slice(0, 3) : [], sum = top.reduce((n, z) => n + z.diff, 0);
  const entry = (z, i, title) => goCard('rb-' + z.scope, i, [line(title, chf(z.spent)), z.frame > 0 && bar(z.spent / z.frame, z.diff >= z.min, 'Anteil des Rahmens'), z.comparable && h('span', { class: z.diff >= z.min ? 'warn' : 'side' }, verdict(z))], toReview(z));
  return [h('section', { 'data-k': 'zurueck' }, h('h2', {}, 'Rückblick'), h('div', { class: 'list' }, month && entry(month, 2, showMonth(month.key)), week && entry(week, 3, weekName(week.key, true)), total)),
    top.length > 0 && h('section', { 'data-k': 'besser' }, h('h2', {}, 'Hier kannst du sparen'), h('div', { class: 'list' }, top.map((z, i) => goCard('sp-' + z.c.id, 4 + i, [line(z.name, h('span', { class: 'warn' }, '+' + chf(z.diff))), h('span', { class: 'side' }, why(z) || compared(z, r))], toReview(r, 'r-' + z.c.id)))),
      r.scope === 'monat' && x && x.target > 0 && !learning && x.total < x.target && h('p', { class: 'side', style: 'margin-top:14px', 'data-k': 'wirkung' }, effect(sum, x)))];
}
/* Was das Verbesserte für das Sparziel bedeutet */
function effect(sum, x) {
  const e = S.exam, miss = e.rate && x.short > 0 && x.need !== null ? x.need - e.rate : 0;
  return `Zusammen ${chf(sum)}${miss > 0 ? `, fürs Ziel fehlen ${chf(miss)}` : ''}`;
}
function why(z) {
  const c = cause(z); if (!c) return '';
  return c.k === 'gross' ? `Eine Buchung mit ${chf(-c.t.a)}` : c.k === 'oft' ? `${c.n} statt ${c.was} Buchungen` : `${chf(c.avg)} statt ${chf(c.was)} pro Buchung`;
}
const compared = (z, r) => z.yard === null ? 'Noch kein Vergleich' : z.set ? `${r.scope === 'woche' ? 'Wochenbudget' : 'Budget'} ${chf(z.yard)}` : `üblich ${chf(z.yard)}`;

/* ---------- Seit Juli 2026: wofür das Geld gebraucht wurde ---------- */
const sinceShort = () => 'Seit ' + (m => m.length > 4 ? m.slice(0, 3) + '.' : m)(MONTHS[+ui.since.slice(5) - 1]);
const SCOPES = () => [['woche', 'Woche'], ['monat', 'Monat'], ['seit', sinceShort()]];
function viewSince() {
  const x = spentSince(S, ui.since), per = a => chf(Math.round(a / Math.max(1, x.months))), sum = (l, f) => l.reduce((n, [c]) => n + f(c), 0), first = [ui.since, SINCE, firstDay(S).slice(0, 7)].sort()[0], last = [ui.since, x.till.slice(0, 7)].sort().at(-1);
  const groups = catGroups(['aus'], c => Math.abs(x.spent(c)) >= 50 || x.tx(c).length > 0).map(g => { const up = g.list.length === 1 && parentOf(S, g.list[0][0]); return up ? { ...g, id: 'g:' + up.id, n: up.n, sub: true } : { ...g, sub: g.list.length > 1 }; }).map(g => ({ ...g, a: sum(g.list, x.spent), est: sum(g.list, x.est) })).sort((p, q) => q.a - p.a), max = Math.max(1, ...groups.map(g => g.a));
  const part = a => x.out > 0 && a > 0 ? `${Math.round(a / x.out * 100) || 'unter 1'} %, ` : '', head = (n, a) => [line(n, chf(a)), bar(a / max, false, 'Anteil im Vergleich zur grössten Kategorie'), h('span', { class: 'side' }, `${part(a)}${per(a)} pro Monat`)];
  const detail = (key, tx, est) => [pairs([...places(tx).slice(0, 8).map(p => [p.n + (p.count > 1 ? `, ${p.count} Mal` : ''), exact(p.sum)]), est > 0 && ['Geschätzt, auf Reisen', exact(est)]]), tx.length > 0 && plainBtn('se-alle-' + key, key === OPEN ? 'Buchungen zuordnen' : 'Alle Buchungen ansehen', () => go({ tab: 'buchungen', cat: key, q: '', span: 'seit' }), 'link')];
  const all = Array.from({ length: gapOf(first, last) + 1 }, (_, i) => shiftMonth(first, i)).map(m => [m, showMonth(m)]);
  return { key: 'seit', top: segments('scope', ui.scope, SCOPES(), v => go({ scope: v })), foot: dataAge()?.text, label: `Ausgegeben seit ${showMonth(ui.since)}`, number: chf(x.out), sub: [['Pro Monat', per(x.out)], ['Einnahmen', chf(x.inn)], x.inv > 0 && ['Zurückgelegt', chf(x.inv)]],
    body: [h('section', { 'data-k': 'wofuer' }, h('h2', {}, 'Wofür'), x.late && x.n > 0 && h('p', { class: 'side' }, `Importiert erst ab ${shortDay(x.from, true)}.`), !groups.length && h('p', {}, 'In dieser Zeit gibt es keine Ausgaben.'),
      h('div', { class: 'list' }, groups.map((g, i) => fold('se-' + g.id, i, head(g.n || catName(g.id), g.a), () => !g.sub ? detail(g.id, x.tx(g.list[0][0]), g.est) : [
        h('div', { class: 'card group' }, [...g.list].sort((p, q) => x.spent(q[0]) - x.spent(p[0])).map(([c, n]) => fold('sk-' + c.id, 0, head(n, x.spent(c)), () => detail(c.id, x.tx(c), x.est(c)), true))),
        plainBtn('se-alle-' + g.id, 'Alle Buchungen ansehen', () => go({ tab: 'buchungen', cat: g.id, q: '', span: 'seit' }), 'link')])))),
      h('section', { 'data-k': 'seit-wahl' }, h('label', { class: 'field' }, h('span', {}, 'Zeitraum beginnt im'), h('span', { class: 'pick' }, h('select', { 'data-k': 'seit-ab', value: ui.since, onchange: e => settle({ since: e.target.value }) }, all.map(([m, n]) => h('option', { value: m, 'data-k': 'o' + m }, n))), icon('down'))))] };
}
/* ---------- Rückblick auf einen Monat oder eine Woche ---------- */
function viewReview() {
  if (ui.scope === 'seit') return viewSince();
  const week = ui.scope === 'woche', r = review(S, ui.scope, week ? ui.week : ui.month), age = dataAge();
  const base = { top: segments('scope', ui.scope, SCOPES(), v => go({ scope: v })), foot: age?.text };
  if (week) return { key: 'woche', ...base, period: [weekName(ui.week, true), n => settle({ week: addDays(ui.week, 7 * n), sure: '', open: '' })], label: 'Im Alltag ausgegeben', number: chf(r.spent), sub: [r.comparable && [!r.usuals ? 'Wochenbudget' : !r.budgets ? 'Üblich' : 'Rahmen', chf(r.frame)], r.fixed > 0 && ['Fixkosten', chf(r.fixed)], r.away > 0 && ['Reisen', chf(r.away)]],
    body: split([reviewParts(r)], [weekRest(r)]) || [reviewParts(r), weekRest(r)] };
  const { x, open, budget, rest } = monthParts(), exam = examMonthCard();
  return { key: 'monat', ...base, period: [showMonth(ui.month), n => settle({ month: shiftMonth(ui.month, n), sure: '', open: '' })], label: 'Ausgegeben', number: chf(x.out), sub: [['Einnahmen', chf(x.inn)], x.inv && (x.inv > 0 ? ['Zurückgelegt', chf(x.inv)] : ['Bezogen', chf(-x.inv)]), ['Übrig', chf(x.rest)]],
    body: split([reviewParts(r), budget], [exam, open, rest]) || [open, reviewParts(r), exam, budget, rest] };
}
const refText = r => r.scope === 'woche' ? `aus ${r.refs} ${r.ref.inside ? 'anderen ' : ''}Wochen von ${monthSpan(r.ref.from.slice(0, 7), addDays(r.ref.to, 6).slice(0, 7))}` : r.ref.from === r.ref.to ? `aus ${showMonth(r.ref.from)}` : `aus ${r.ref.inside ? 'den anderen Monaten von ' : ''}${monthSpan(r.ref.from, r.ref.to)}`;
function reviewParts(r) {
  const week = r.scope === 'woche', name = week ? 'Woche' : 'Monat', running = !r.done && r.till < r.b;
  if (!r.n) return h('section', { 'data-k': 'urteil' }, h('p', {}, r.a > r.till ? `Für diese${week ? '' : 'n'} ${name} ist noch nichts importiert.` : `In diese${week ? 'r' : 'm'} ${name} gibt es keine Buchungen.`));
  const title = running && r.comparable && r.diff < r.min ? `Bisher ${chf(r.spent)} von ${chf(r.frame)}` : verdict(r);
  const away = [...r.trips.map((x, i) => goCard('reise-' + x.t.id, i, tripHead(x), { tab: 'reisen', open: 'u-' + x.t.id })), !r.trips.length && r.loose >= 20000 && goCard('reise-neu', 0, [line('Warst du auf Reisen?', chf(r.loose)), h('span', { class: 'side' }, 'Mehrkosten berechnen')], { tab: 'reisen', newTrip: true })].filter(Boolean);
  return [h('section', { 'data-k': 'urteil' }, h('h2', {}, running ? 'Wie läuft es?' : 'Wie lief es?'), h('div', { class: 'card pad in' }, h('h3', { class: r.comparable && r.diff >= r.min ? 'warn' : '' }, title), r.frame > 0 && bar(r.spent / r.frame, r.diff >= r.min, 'Anteil des Rahmens'),
      running && h('p', { class: 'side' }, `Noch nicht vollständig, importiert bis ${shortDay(r.till)}.`),
      h('p', { class: 'side' }, !r.comparable ? `Trag unter ${week ? '«Monat»' : '«Budget»'} Budgets ein oder importiere frühere Monate, dann kann die App vergleichen.` : `Ohne Fixkosten${r.split ? ' und Reisen' : ''}, verglichen mit ${!r.usuals ? 'deinem Budget' : `${r.budgets ? 'deinem Budget und, wo keines steht, mit ' : ''}deinem Durchschnitt ${r.ref ? refText(r) : r.refs === 1 ? `aus de${week ? 'r Woche' : 'm Monat'} davor` : `aus den ${r.refs} ${week ? 'Wochen' : 'Monaten'} davor`}`}.`), r.ref && r.usuals && refLink('ref-link'))),
    away.length > 0 && h('section', { 'data-k': 'reisen' }, h('h2', {}, 'Reisen'), h('div', { class: 'list' }, away)),
    r.worse.length > 0 && h('section', { 'data-k': 'schlechter' }, h('h2', {}, 'Hier kannst du sparen'), h('div', { class: 'list' }, r.worse.map((z, i) => reviewCard(z, i + 1, r)))),
    r.better.length > 0 && h('section', { 'data-k': 'gut' }, h('h2', {}, 'Das lief gut'), h('div', { class: 'card pad in' }, pairs(r.better.map(z => [z.name, `${chf(-z.diff)} weniger`]))))];
}
function reviewCard(z, i, r) {
  const list = places(z.tx), over = r.worse.includes(z), text = over && why(z), days = r.scope === 'woche' ? 7 : daysIn(r.key.slice(0, 4), +r.key.slice(5));
  return fold('r-' + z.c.id, i, [line(z.name, over ? h('span', { class: 'warn' }, '+' + chf(z.diff)) : chf(z.spent)), h('span', { class: 'side' }, (over ? `${chf(z.spent)}, ${compared(z, r)}` : compared(z, r)) + (z.est ? `, ${chf(z.est)} geschätzt` : '')), text && [h('br'), h('span', { class: 'side' }, text)]], () => [
    pairs([['Ausgegeben', exact(z.spent)], z.est > 0 && ['Davon geschätzt, auf Reisen', exact(z.est)], z.yard !== null && [z.set ? r.scope === 'woche' ? 'Budget für eine Woche' : 'Budget' : 'Üblich', exact(z.yard)], z.yard !== null && [z.diff > 0 ? 'Darüber' : 'Darunter', exact(Math.abs(z.diff)), over ? 'warn' : 'sum']]),
    over && r.scope === 'monat' && z.streak > 0 && h('p', {}, `Das ist der ${z.streak + 1}. Monat in Folge über dem Budget. Vielleicht ist das Budget zu knapp.`),
    list.length > 0 && [h('h3', {}, 'Wofür'), pairs(list.slice(0, 6).map(p => [p.n + (p.count > 1 ? `, ${p.count} Mal` : ''), exact(p.sum)]))],
    over && r.scope === 'monat' && z.yard * 7 / days >= 500 && z.n > 2 && h('p', { class: 'side' }, `Im Rahmen bleibst du mit rund ${chf(Math.floor(z.yard * 7 / days / 500) * 500)} pro Woche.`),
    r.scope === 'monat' && plainBtn('r-alle-' + z.c.id, 'Alle Buchungen ansehen', () => go({ tab: 'buchungen', cat: z.key, q: '', span: 'monat' }), 'link')]);
}
/* Alle Ausgaben der Woche nach Oberkategorie, aufgeklappt nach Unterkategorie und Händler */
function weekRest(r) {
  const list = catGroups(['aus'], c => isDaily(c) && r.spentOf(c) !== 0).map(g => ({ ...g, parts: g.list.map(([c, n]) => ({ n: g.list.length > 1 ? n : c.n, a: r.spentOf(c), est: r.estOf(c), tx: r.txOf(c) })).sort((p, q) => q.a - p.a) })).filter(g => !(r.split && g.list[0][0] === travelCat(S))).map(g => ({ ...g, a: g.parts.reduce((n, z) => n + z.a, 0) })).sort((p, q) => q.a - p.a);
  return list.length > 0 && h('section', { 'data-k': 'uebrige' }, h('h2', {}, 'Alle Ausgaben'), h('div', { class: 'list' }, list.map((g, i) => fold('wo-' + g.id, i + 2, line(g.n, chf(g.a)), () => g.parts.map(z => [g.parts.length > 1 && h('h3', { class: 'split' }, h('span', {}, z.n), h('span', { class: 'num' }, chf(z.a))), pairs([...places(z.tx).slice(0, 6).map(p => [p.n + (p.count > 1 ? `, ${p.count} Mal` : ''), exact(p.sum)]), z.est > 0 && ['Geschätzt, auf Reisen', exact(z.est)]])])))));
}
