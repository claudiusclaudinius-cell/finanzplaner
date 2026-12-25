/* ---------- Ansichten «Start» und «Rückblick» ---------- */
const shortDay = (d, year) => `${+d.slice(8)}. ${MONTHS[+d.slice(5, 7) - 1]}${year ? ' ' + d.slice(0, 4) : ''}`;
const weekName = (k, short) => { const e = addDays(k, 6), mon = d => { const n = MONTHS[+d.slice(5, 7) - 1]; return short && n.length > 4 ? n.slice(0, 3) + '.' : n; }; return `${+k.slice(8)}. ${k.slice(5, 7) === e.slice(5, 7) ? '' : mon(k) + ' '}bis ${+e.slice(8)}. ${mon(e)}`; };
const spanName = r => r.scope === 'woche' ? weekName(r.key) : showMonth(r.key);
/* Die App kennt nur, was importiert ist. Deshalb steht überall dabei, bis wann. */
function dataAge() {
  const till = dataTill(S); if (!till) return null;
  const n = Math.round((Date.parse(today()) - Date.parse(till)) / 864e5);
  return { till, n, text: `Importiert bis ${shortDay(till, true)}${n ? n === 1 ? ', gestern' : `, vor ${n} Tagen` : ', heute'}` };
}
/* Breite Fenster: zwei Spalten, sonst untereinander */
const split = (left, right) => WIDE.matches ? h('div', { class: 'columns' }, h('div', {}, left), h('div', {}, right)) : null;

/* ---------- Start: das Ziel zuerst, dann was der letzte Monat dazu beiträgt ---------- */
function viewHome() {
  const e = S.exam, x = e && examStatus(S), goal = x && x.target > 0, age = dataAge(), tag = new Map(), month = lastDone(S, 'monat', tag), week = lastDone(S, 'woche', tag), learning = x && (x.phase === 'lernen' || x.phase === 'fertig');
  const head = goal ? { label: learning ? 'Für die Anwaltsprüfung noch vorhanden' : 'Für die Anwaltsprüfung gespart', number: chf(x.total), meter: x.total / x.target, sub: [['Ziel', chf(x.target)], !learning && ['Fehlt noch', chf(Math.max(0, x.target - x.total))], learning ? ['Prüfung', showMonth(e.exam)] : ['Lernbeginn', showMonth(e.learn)]] }
    : { label: 'Sparen für die', number: 'Anwaltsprüfung', word: true, sub: e ? 'Dein Zielbetrag fehlt noch.' : 'Du hast noch keinen Sparplan.' };
  const plan = goal ? homeGoal(e, x, learning) : h('section', { 'data-k': 'ziel' }, h('h2', {}, 'Dein Ziel'), h('p', {}, 'Trag ein, was die Lernzeit kostet und wann sie beginnt. Danach zeigt dir diese Seite, wie weit du bist.'), h('div', { class: 'row' }, plainBtn('ziel-neu', e ? 'Bedarf eintragen' : 'Sparplan erstellen', () => go({ tab: 'pruefung', exam: e ? 'bedarf' : 'stand' }), 'btn main')));
  const old = (!age || age.n > 9) && !demo && h('section', { 'data-k': 'alt' }, h('div', { class: 'card pad in' }, h('p', {}, age ? `Dein letzter Auszug reicht bis ${shortDay(age.till, true)}. Für einen aktuellen Rückblick importiere einen neuen.` : 'Importiere deinen Kontoauszug, dann siehst du hier auch, wo du mehr sparen kannst.'), !WIDE.matches && h('div', { class: 'row' }, importButton(true)[0])));
  const back = S.tx.length > 0 && homeReview(month, week, x, learning);
  return { key: 'start', ...head, foot: age?.text, imports: !!old, body: split([back], [plan, old]) || [plan, old, back] };
}
function homeGoal(e, x, learning) {
  const now = thisMonth(), end = `Ende ${showMonth(shiftMonth(e.learn, -1))}`, to = { tab: 'pruefung', exam: 'stand' }, card = (title, warn, text) => goCard('ziel', 0, [h('span', { class: 'name' }, title), h('br'), h('span', { class: warn ? 'warn' : 'side' }, text)], to);
  return h('section', { 'data-k': 'ziel' }, h('h2', {}, 'Dein Ziel'), h('div', { class: 'list' },
    learning ? (x.phase === 'fertig' ? card('Die Lernzeit ist vorbei', false, 'Zum Sparplan') : x.total >= x.soll ? card('Es reicht', false, `Für Ende ${showMonth(now)} sind noch ${chf(x.soll)} vorgesehen`) : card('Es wird knapp', true, `Für Ende ${showMonth(now)} fehlen ${chf(x.soll - x.total)}`))
      : x.total >= x.target ? card('Ziel erreicht', false, `${chf(x.total - x.target)} mehr als nötig`)
      : !e.rate ? card('Sparrate festlegen', false, x.need === null ? 'Bis zum Lernbeginn bleibt kein Monat mehr zum Sparen' : `Nötig sind ${chf(x.need)} pro Monat`)
      : x.short <= 0 ? card('Auf Kurs', false, `Mit ${chf(e.rate)} pro Monat reicht es bis ${end}`)
      : card('Noch nicht auf Kurs', true, x.need === null ? `Bis ${end} fehlen ${chf(x.short)}` : `Es braucht ${chf(x.need)} pro Monat statt ${chf(e.rate)}`),
    x.phase === 'sparen' && e.rate > 0 && x.total < x.target && goCard('ziel-monat', 1, [line(`Zurückgelegt im ${MONTHS[+now.slice(5) - 1]}`, chf(x.paid)), bar(x.paid / e.rate, false, 'Anteil der Sparrate'), h('span', { class: 'side' }, x.paid >= e.rate ? 'Sparrate erreicht' : `noch ${chf(e.rate - x.paid)} von ${chf(e.rate)}`)], to)));
}
/* Kurzes Urteil über einen Zeitraum */
const verdict = r => { const [up, down, even] = !r.usuals ? ['über dem Budget', 'unter dem Budget', 'Wie budgetiert'] : !r.budgets ? ['mehr als üblich', 'weniger als üblich', 'Wie üblich'] : ['über deinem Rahmen', 'unter deinem Rahmen', 'In deinem Rahmen'];
  return !r.comparable ? 'Noch kein Vergleich möglich' : r.diff >= r.min ? `${chf(r.diff)} ${up}` : -r.diff >= r.min ? `${chf(-r.diff)} ${down}` : even; };
const toReview = (r, open = '') => ({ tab: 'monat', scope: r.scope, [r.scope === 'woche' ? 'week' : 'month']: r.key, open });
function homeReview(month, week, x, learning) {
  if (!month && !week) return h('section', { 'data-k': 'zurueck' }, h('h2', {}, 'Rückblick'), h('p', {}, 'Sobald eine ganze Woche oder ein ganzer Monat importiert ist, siehst du hier, wie es lief und wo du sparen kannst.'), h('div', { class: 'row' }, plainBtn('zum-monat', 'Laufenden Monat ansehen', () => go({ tab: 'monat', scope: 'monat' }))));
  const r = month?.comparable ? month : week?.comparable ? week : null, top = r ? r.worse.slice(0, 3) : [], sum = top.reduce((n, z) => n + z.diff, 0);
  const entry = (z, i, title) => goCard('rb-' + z.scope, i, [line(title, chf(z.spent)), z.frame > 0 && bar(z.spent / z.frame, z.diff >= z.min, 'Anteil des Rahmens'), h('span', { class: z.comparable && z.diff >= z.min ? 'warn' : 'side' }, verdict(z))], toReview(z));
  return [h('section', { 'data-k': 'zurueck' }, h('h2', {}, 'Rückblick'), h('p', { class: 'side' }, 'Deine Alltagsausgaben, ohne Miete und andere Fixkosten.'), h('div', { class: 'list' }, month && entry(month, 2, showMonth(month.key)), week && entry(week, 3, 'Woche ' + weekName(week.key)))),
    r && h('section', { 'data-k': 'besser' }, h('h2', {}, 'Hier kannst du sparen'), !top.length ? h('p', {}, `${r.scope === 'woche' ? 'In der Woche' : 'Im ' + showMonth(r.key)} hast du in keiner Kategorie deutlich mehr ausgegeben als vorgesehen oder üblich.`)
      : [h('p', { class: 'side' }, r.scope === 'woche' ? 'Gemessen an der letzten vollständigen Woche.' : `Gemessen am ${showMonth(r.key)}.`), h('div', { class: 'list' }, top.map((z, i) => goCard('sp-' + z.c.id, 4 + i, [line(z.c.n, h('span', { class: 'warn' }, '+' + chf(z.diff))), h('span', { class: 'side' }, why(z) || compared(z, r))], toReview(r, 'r-' + z.c.id)))),
        r.scope === 'monat' && x && x.target > 0 && !learning && x.total < x.target && h('p', { style: 'margin-top:14px', 'data-k': 'wirkung' }, effect(sum, x))])];
}
/* Was das Verbesserte für das Sparziel bedeutet */
function effect(sum, x) {
  const e = S.exam, miss = e.rate && x.short > 0 && x.need !== null ? x.need - e.rate : 0;
  if (miss > 0) return sum >= miss ? `Zusammen sind das ${chf(sum)}. Damit könntest du die ${chf(miss)} decken, die dir pro Monat für die Anwaltsprüfung fehlen.` : `Zusammen sind das ${chf(sum)}. Für die Anwaltsprüfung fehlen dir pro Monat ${chf(miss)}, das wäre ein Teil davon.`;
  return x.future > 1 ? `Zusammen sind das ${chf(sum)}. Sparst du das jeden Monat, hast du bis zum Lernbeginn ${chf(sum * x.future)} mehr.` : `Zusammen sind das ${chf(sum)}.`;
}
function why(z) {
  const c = cause(z); if (!c) return '';
  return c.k === 'gross' ? `Vor allem eine Buchung von ${chf(-c.t.a)}` : c.k === 'oft' ? `${c.n} Buchungen statt üblich ${c.was}` : `Pro Buchung ${chf(c.avg)} statt üblich ${chf(c.was)}`;
}
const compared = (z, r) => z.yard === null ? 'Noch kein Vergleich' : z.set ? `${r.scope === 'woche' ? 'Wochenbudget' : 'Budget'} ${chf(z.yard)}` : `üblich ${chf(z.yard)}`;

/* ---------- Rückblick auf einen Monat oder eine Woche ---------- */
function viewReview() {
  const week = ui.scope === 'woche', r = review(S, ui.scope, week ? ui.week : ui.month), age = dataAge();
  const base = { top: segments('scope', ui.scope, [['woche', 'Woche'], ['monat', 'Monat']], v => go({ scope: v })), foot: age?.text };
  if (week) return { key: 'woche', ...base, period: [weekName(ui.week, true), n => settle({ week: addDays(ui.week, 7 * n), sure: '', open: '' })], label: 'Im Alltag ausgegeben', number: chf(r.spent), sub: [r.comparable && [!r.usuals ? 'Wochenbudget' : !r.budgets ? 'Üblich' : 'Rahmen', chf(r.frame)], r.fixed > 0 && ['Fixkosten', chf(r.fixed)]],
    body: split([reviewParts(r)], [weekRest(r)]) || [reviewParts(r), weekRest(r)] };
  const { x, open, budget, rest } = monthParts(), exam = examMonthCard();
  return { key: 'monat', ...base, period: [showMonth(ui.month), n => settle({ month: shiftMonth(ui.month, n), sure: '', open: '' })], label: 'Ausgegeben', number: chf(x.out), sub: [['Einnahmen', chf(x.inn)], x.inv && (x.inv > 0 ? ['Zurückgelegt', chf(x.inv)] : ['Bezogen', chf(-x.inv)]), ['Übrig', chf(x.rest)]],
    body: split([reviewParts(r), budget], [exam, open, rest]) || [open, reviewParts(r), exam, budget, rest] };
}
function reviewParts(r) {
  const week = r.scope === 'woche', name = week ? 'Woche' : 'Monat', running = !r.done && r.till < r.b;
  if (!r.n) return h('section', { 'data-k': 'urteil' }, h('p', {}, r.a > r.till ? `Für diese${week ? '' : 'n'} ${name} ist noch nichts importiert.` : `In diese${week ? 'r' : 'm'} ${name} gibt es keine Buchungen.`));
  const title = running && r.comparable && r.diff < r.min ? `Bisher ${chf(r.spent)} von ${chf(r.frame)}` : verdict(r);
  return [h('section', { 'data-k': 'urteil' }, h('h2', {}, running ? 'Wie läuft es?' : 'Wie lief es?'), h('div', { class: 'card pad in' }, h('h3', { class: r.comparable && r.diff >= r.min ? 'warn' : '' }, title), r.frame > 0 && bar(r.spent / r.frame, r.diff >= r.min, 'Anteil des Rahmens'),
      running && h('p', { class: 'side' }, `Noch nicht vollständig, importiert bis ${shortDay(r.till)}.`),
      h('p', { class: 'side' }, !r.comparable ? `Trag unter ${week ? '«Monat»' : '«Budget»'} Budgets ein oder importiere frühere Monate, dann kann die App vergleichen.` : `Alltagsausgaben ohne Fixkosten, verglichen mit ${!r.usuals ? 'deinem Budget' : `${r.budgets ? 'deinem Budget und, wo keines steht, mit ' : ''}deinem Durchschnitt aus ${r.refs === 1 ? `de${week ? 'r Woche' : 'm Monat'} davor` : `den ${r.refs} ${week ? 'Wochen' : 'Monaten'} davor`}`}.`))),
    r.worse.length > 0 && h('section', { 'data-k': 'schlechter' }, h('h2', {}, 'Hier kannst du sparen'), h('div', { class: 'list' }, r.worse.map((z, i) => reviewCard(z, i + 1, r)))),
    r.better.length > 0 && h('section', { 'data-k': 'gut' }, h('h2', {}, 'Das lief gut'), h('div', { class: 'card pad in' }, pairs(r.better.map(z => [z.c.n, `${chf(-z.diff)} weniger`]))))];
}
function reviewCard(z, i, r) {
  const list = places(z.tx), over = r.worse.includes(z), text = over && why(z), days = r.scope === 'woche' ? 7 : daysIn(r.key.slice(0, 4), +r.key.slice(5));
  return fold('r-' + z.c.id, i, [line(z.c.n, over ? h('span', { class: 'warn' }, '+' + chf(z.diff)) : chf(z.spent)), h('span', { class: 'side' }, over ? `${chf(z.spent)}, ${compared(z, r)}` : compared(z, r)), text && [h('br'), h('span', { class: 'side' }, text)]], () => [
    pairs([['Ausgegeben', exact(z.spent)], z.yard !== null && [z.set ? r.scope === 'woche' ? 'Budget für eine Woche' : 'Budget' : 'Üblich', exact(z.yard)], z.yard !== null && [z.diff > 0 ? 'Darüber' : 'Darunter', exact(Math.abs(z.diff)), over ? 'warn' : 'sum']]),
    over && r.scope === 'monat' && z.streak > 0 && h('p', {}, `Das ist der ${z.streak + 1}. Monat in Folge über dem Budget. Vielleicht ist das Budget zu knapp.`),
    list.length > 0 && [h('h3', {}, 'Wofür'), pairs(list.slice(0, 6).map(p => [p.n + (p.count > 1 ? `, ${p.count} Mal` : ''), exact(p.sum)]))],
    over && r.scope === 'monat' && z.yard * 7 / days >= 500 && z.n > 2 && h('p', { class: 'side' }, `Im Rahmen bleibst du mit rund ${chf(Math.floor(z.yard * 7 / days / 500) * 500)} pro Woche.`),
    r.scope === 'monat' && plainBtn('r-alle-' + z.c.id, 'Alle Buchungen ansehen', () => go({ tab: 'buchungen', cat: z.c.id, q: '', span: 'monat' }), 'link')]);
}
function weekRest(r) {
  const list = r.rows.filter(z => z.tx.length && !r.worse.includes(z)).sort((p, q) => q.spent - p.spent);
  return list.length > 0 && h('section', { 'data-k': 'uebrige' }, h('h2', {}, r.worse.length ? 'Übrige Ausgaben' : 'Ausgaben'), h('div', { class: 'list' }, list.map((z, i) => reviewCard(z, i + 2, r))));
}
