/* ---------- Ansicht «Reisen»: Zeitraum eingeben, Mehrkosten sehen ---------- */
const tripName = t => t.n || 'Reise';
const tripSpan = t => spanText(t.from, t.to, true) + (t.to.slice(0, 4) !== today().slice(0, 4) ? ' ' + t.to.slice(0, 4) : '');
const ahead = x => !x.past;                                // noch nicht abgereist: nur, was schon bezahlt ist
const running = x => x.past > 0 && x.t.to > today();
function tripHead(x) {
  const word = ahead(x) ? 'schon bezahlt' : x.est === null ? 'bezahlt' : running(x) ? 'Mehrkosten bisher' : 'Mehrkosten';
  return [line(tripName(x.t), chf(x.extra)), h('span', { class: 'side' }, `${tripSpan(x.t)}, ${word}`)];
}
function checkTrip(k, from, to, but) {
  if (dayGap(from, to) > 366) throw new Fail(k, 'Eine Reise kann höchstens ein Jahr dauern');
  const c = tripClash(S, from, to, but); if (c) throw new Fail(k, `Überschneidet sich mit «${tripName(c)}»`);
}
function viewTrips() {
  const info = tripInfo(S);
  if (!travelCat(S)) return { key: 'reisen', number: 'Reisen', word: true, body: h('section', {}, h('p', {}, 'Dafür braucht es eine Ausgabenkategorie «Reisen». Du kannst sie unter «Einstellungen» anlegen.')) };
  const list = info ? [...info.list].reverse() : [], begun = list.filter(x => !ahead(x)), y = begun[0]?.t.from.slice(0, 4), year = begun.filter(x => x.t.from.startsWith(y)), add = ui.newTrip || !list.length;
  const head = y ? { label: `Mehrkosten ${y}`, number: chf(year.reduce((n, x) => n + x.extra, 0)), sub: [['Reisen', String(year.length)], ['Tage', String(year.reduce((n, x) => n + x.past, 0))]] } : { number: 'Reisen', word: true, sub: list.length ? 'Noch keine begonnen' : 'Was kosten sie zusätzlich zum Alltag?' };
  return { key: 'reisen', ...head, body: [
    h('section', { 'data-k': 'reise-form' }, add ? tripForm(list.length > 0) : h('div', { class: 'row' }, plainBtn('reise-add', 'Reise hinzufügen', () => settle({ newTrip: true, open: '' }), 'btn main'))),
    list.length > 0 && h('section', { 'data-k': 'reisen' }, h('h2', {}, 'Deine Reisen'), h('div', { class: 'list' }, list.map((x, i) => fold('u-' + x.t.id, i, tripHead(x), () => tripBody(x, info))))),
    info && h('section', { 'data-k': 'alltag' }, h('h2', {}, 'Üblicher Alltag'), h('div', { class: 'list' }, usualCard(info, list.length)))] };
}
function dateInput(k, label) {
  const bad = ui.err?.k === k;
  return h('label', { class: 'field' }, h('span', {}, label), h('input', { type: 'date', 'data-k': k, class: bad ? 'shake' + (ui.err.n % 2 + 1) : '', 'aria-invalid': bad ? 'true' : undefined }), status(k));
}
function tripForm(more) {
  return [h('h2', {}, 'Neue Reise'), h('div', { class: 'card pad in' }, h('div', { class: 'fields' }, h('label', { class: 'field' }, h('span', {}, 'Name'), h('input', { 'data-k': 'reise-n', autocomplete: 'off' })), dateInput('reise-von', 'Erster Tag'), dateInput('reise-bis', 'Letzter Tag')),
    h('div', { class: 'row' }, action('reise-ok', 'Speichern', async step => {
      const from = parseDate($k('reise-von').value), to = parseDate($k('reise-bis').value), n = tidy($k('reise-n').value);
      if (!from) throw new Fail('reise-von', 'Bitte ein Datum wählen');
      if (!to) throw new Fail('reise-bis', 'Bitte ein Datum wählen');
      if (to < from) throw new Fail('reise-bis', 'Der letzte Tag liegt vor dem ersten');
      checkTrip('reise-bis', from, to);
      await step(1);
      const id = uid(); S.trips.push({ id, n, from, to, left: 0, tx: {} }); save(); go({ open: 'u-' + id });
    }, true, broken), more && plainBtn('reise-nein', 'Abbrechen', () => settle({ newTrip: false }))))];
}
function tripBody(x, info) {
  const { t } = x, id = t.id, part = x.est !== null && !ahead(x), day = (k, label, f) => field(k + id, label, t[f], v => {
    const d = parseDate(v); if (!d) throw new Fail(k + id, 'Bitte ein Datum wählen');
    /* Verschiebt sich ein Ende über das andere hinaus, wandert die ganze Reise mit */
    const len = dayGap(t.from, t.to), from = f === 'from' ? d : d < t.from ? addDays(d, -len) : t.from, to = f === 'to' ? d : d > t.to ? addDays(d, len) : t.to;
    checkTrip(k + id, from, to, t); Object.assign(t, { from, to });
  }, { type: 'date' });
  const paid = x.gross - x.carry;
  return [pairs([['Bezahlt', exact(paid)], x.carry > 0 && ['Rest der letzten Reise', exact(x.carry)], x.left > 0 && ['Restguthaben', exact(-x.left)], part && ['Üblicher Alltag, geschätzt', exact(-x.est)], part && ['Mehrkosten', exact(x.extra), 'sum'], part && x.past > 1 && ['Pro Reisetag', exact(Math.round(x.extra / x.past))]]),
    !ahead(x) && x.est === null && h('p', { class: 'side' }, 'Für eine Schätzung braucht es Buchungen von mindestens zwei Wochen zuhause.'),
    part && x.real > 0 && h('p', { class: 'side' }, `Üblich wären ${chf(x.usual)}. ${chf(x.real)} davon hast du über dein Konto bezahlt, sie zählen schon als Alltag.`),
    h('div', { class: 'fields' }, amountField('ul-' + id, 'Restguthaben nach der Reise', t.left, n => { if (n > Math.max(0, x.gross)) throw new Fail('ul-' + id, `Höchstens ${exact(Math.max(0, x.gross))}, so viel ist bezahlt`); t.left = n; }),
      field('un-' + id, 'Name', t.n, v => { t.n = tidy(v); }), day('uv-', 'Erster Tag', 'from'), day('ub-', 'Letzter Tag', 'to')),
    tripTx(x, info),
    sure('uw-' + id, 'Reise löschen', 'Reise löschen? Deine Buchungen bleiben erhalten.', 'Löschen', () => { S.trips = S.trips.filter(z => z !== t); save(); settle({ open: '' }); })];
}
/* Zur Wahl stehen Buchungen aus «Reisen» vom Jahr davor bis zwei Monate danach, die nicht zu einer anderen Reise gehören */
function tripTx({ t }, info) {
  const lo = addDays(t.from, -365), hi = addDays(t.to, 60), own = z => info.owner.get(z) === t, k = 'ut-' + t.id;
  const all = booked(S).filter(z => own(z) || (z.d >= lo && z.d <= hi && !info.owner.has(z) && catOf(S, z) === info.cat)).sort((p, q) => q.d.localeCompare(p.d));
  let spare = ui.allTx === t.id ? Infinity : 5; const show = all.filter(z => own(z) || spare-- > 0);
  return h('div', { class: 'picks', 'data-k': k }, h('h3', {}, 'Gehört dazu'), !all.length && h('p', { class: 'side' }, 'Noch keine Buchung in der Kategorie «Reisen».'),
    show.map(z => toggle(`${k}-${z.id}`, [guessWord(z.t) || z.t.slice(0, 40) || 'Ohne Text', h('br'), h('span', { class: 'side' }, `${exact(-z.a)}, ${shortDay(z.d, true)}`)], own(z), v => commit(k + '-st', () => { t.tx[z.id] = v; }))),
    show.length < all.length && plainBtn(k + '-mehr', `${all.length - show.length} weitere anzeigen`, () => settle({ allTx: t.id }), 'link'), h('div', {}, status(k + '-st')));
}
/* Welche Kategorien fallen zuhause laufend an? */
function usualCard(info, i) {
  const by = info.perDay, sum = by && [...by.values()].reduce((n, a) => n + a, 0);
  return fold('u-alltag', i, [line('Pro Tag', by ? chf(sum) : 'Noch offen'), h('span', { class: 'side' }, 'Durchschnitt zuhause')], () => [h('p', { class: 'side' }, info.byRef ? `${monthSpan(refOf(S).from, refOf(S).to)}, ohne Reisetage. Diese Kategorien zählen:` : 'Letztes halbes Jahr ohne Reisetage. Diese Kategorien zählen:'), info.byRef && refLink('ref-link'),
    h('div', {}, homeCats(S).filter(c => !kidsOf(S, c).length || by?.get(c.id) > 0).sort((p, q) => rankOf(p.p ? parentOf(S, p) : p) - rankOf(q.p ? parentOf(S, q) : q)).map(c => { const n = kidsOf(S, c).length ? c.n + ' allgemein' : c.n; return toggle('uh-' + c.id, by?.has(c.id) ? `${n}, ${exact(Math.round(by.get(c.id)))}` : n, isHome(S, c), v => commit('uh-st', () => setHome(S, c, v))); })), h('div', {}, status('uh-st'))]);
}
