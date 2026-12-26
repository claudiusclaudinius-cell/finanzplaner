/* ---------- TWINT und Überweisungen an Personen ----------
   Läuft nur auf dem Gerät. Was privat aussieht und sonst nirgends hingehört, kommt in «Privat & TWINT». Rückzahlungen werden dort abgezogen. */
/* Kein privater Empfänger, auch wenn ein Name dabeisteht. Solches bleibt offen, damit zum Beispiel Miete oder Vorsorge nicht untergeht. */
const BUSINESS = new RegExp(flat('immobil|verwaltung|treuhand|liegenschaft|versicherung|vorsorge|kasse|bank|kanzlei|advokat|anwalt|anwält|notar|praxis|institut|universit|schule|steuer|konto|sparen|depot|invest|lohn|salär|gehalt|honorar|miete|mietzins|kaution|stipendi|rente|zins|dividend|\\.(ch|com|org|net)(?![a-z])|(^|[^a-z])(amt|3a)(?![a-z])'));
const TWINT = /(^|[^\p{L}])twint(?!\p{L})/iu, STANDING = /(^|[^\p{L}])dauerauftrag(?!\p{L})/iu, PARTICLE = wordSet('de da di do dos du del della la le van von der den ten ter el al');
const PRIVATE_IN = 50000;                                 // grössere Eingänge ohne TWINT bleiben Einnahmen, zum Beispiel Lohn von einer Arbeitgeberin mit Personennamen
const personHits = new Map();
/* { w: Name oder Nummer, wie sie im Text steht, k: Vergleichsform, twint, named: enthält einen bekannten Vornamen, standing } oder null, wenn der Text nicht privat aussieht */
function personOf(text) {
  let p = personHits.get(text); if (p !== undefined) return p;
  if (personHits.size > 30000) personHits.clear();
  personHits.set(text, p = findPerson(text)); return p;
}
function findPerson(text) {
  const twint = TWINT.test(text), low = flat(text.toLowerCase()), full = merchantName(text);
  if (BILL.test(text) || BUSINESS.test(low) || (CARD.test(text) && !twint)) return null;
  const j = judge(text, full), phone = /(?:\+|00)\d{2}[\s\d]{8,}\d|(?<!\d)07\d[\s/.]?\d{3}[\s.]?\d{2}[\s.]?\d{2}(?!\d)/.exec(text)?.[0] || '';
  if (full && full.split(/[\s\-/]+/).some(w => COMPANY.has(bare(w)))) return null;
  if (j.send || (!full && !phone && !twint)) return null;
  const l = full.split(' ').filter(Boolean); let n = Math.min(2, l.length); while (n < l.length && PARTICLE.has(bare(l[n - 1]))) n++;
  let w = l.slice(0, n).join(' ');
  if (l.length === 1) {                                   // «Muster, Anna»: Der Vorname steht nach dem Komma. Ein Nachname allein gilt nur zusammen mit dem Wort davor, sonst träfe die Regel auch Geschäfte.
    const at = text.indexOf(w), after = /^,\s*(\p{L}[\p{L}'’-]+)/u.exec(text.slice(at + w.length)), before = /(\S+)\s+$/.exec(text.slice(0, at));
    if (after && !STOP.has(bare(after[1])) && !LEAD.has(bare(after[1]))) w += after[0]; else if (before && !NAMES.has(bare(w))) w = before[0] + w;
  }
  if (!w) w = phone;
  w = tidy(w); if (w && !hasWord(text.toLowerCase(), w.toLowerCase())) w = '';
  const label = tidy(l.length === 1 && !w.includes(',') ? l[0] : w), parts = tokens(label);
  return { w, n: label, k: parts.sort().join(' '), twint, standing: STANDING.test(text), named: parts.some(z => NAMES.has(z)) };
}
/* Eingänge nur, wenn es nach Rückzahlung aussieht. Im Zweifel bleibt es eine Einnahme. */
function isPrivate(t) {
  const p = personOf(t.t); if (!p) return false;
  return t.a < 0 || p.twint || (p.named && !p.standing && t.a < PRIVATE_IN);
}
/* Alle Personen mit ihren Buchungen, grösste Beträge zuerst. rules = Texte, die eine Regel braucht, damit sie alle Schreibweisen trifft */
function people(s) {
  const by = new Map();
  for (const t of s.tx) {
    const p = personOf(t.t); if (!p || !p.k) continue;
    if (!isPrivate(t) && !p.named) continue;
    const low = t.t.toLowerCase(); if (knownWords(low).some(x => x.c !== 'lohn' || t.a > 0)) continue;
    const o = by.get(p.k) || { k: p.k, n: p.n, rules: new Set(), tx: [], cats: new Set(), sum: 0, gross: 0 };
    o.rules.add(p.w.toLowerCase()); o.tx.push(t); o.cats.add(catOf(s, t).id); o.sum += t.a; o.gross += Math.abs(t.a); by.set(p.k, o);
  }
  return [...by.values()].sort((a, b) => b.gross - a.gross || a.k.localeCompare(b.k));
}
/* Gilt für alle Buchungen der Person, auch künftige. Zurück auf «Privat & TWINT» heisst: keine Regel mehr. */
function setPerson(s, o, c) {
  s.rules = s.rules.filter(r => !o.rules.has(r.w));
  if (c !== ownCat(s.cats, 'privat')?.id) for (const w of o.rules) s.rules.push({ w, c });
}
let peopleMax = 20;
function peopleCard() {
  const all = people(S); if (!all.length) return null;
  return h('section', { 'data-k': 'personen' }, h('h2', {}, 'Personen'), h('p', { class: 'side' }, 'Ordne eine Person einmal zu, dann gilt es für alle ihre Buchungen. Alle Monate.'), h('div', {}, status('personen')),
    h('div', { class: 'list' }, all.slice(0, peopleMax).map((o, i) => { const cats = [...o.cats];
      return fold('pe-' + o.k, i, [line(o.n, exact(o.sum, true)), h('span', { class: 'side' }, `${many(o.tx.length, 'Buchung', 'Buchungen')} · ${cats.length > 1 ? 'Verschiedene Kategorien' : catName(cats[0])}`)], () => [
        catPick('pc-' + o.k, cats.length > 1 ? '' : cats[0], ['aus', 'ein', 'anlage', 'neutral'], v => commit('pc-' + o.k, () => { setPerson(S, o, v); ui.shut = ui.open; ui.open = ''; return { k: 'personen', text: `«${o.n}» gehört zu «${catName(v)}»` }; })), h('div', {}, status('pc-' + o.k)),
        pairs([...o.tx].sort((x, y) => y.d.localeCompare(x.d)).slice(0, 12).map(t => [showDate(t.d), exact(t.a, true)])),
        o.rules.size === 1 && h('div', { class: 'row' }, plainBtn('pb-' + o.k, 'Buchungen ansehen', () => go({ tab: 'buchungen', cat: '', q: [...o.rules][0], span: 'alle' })))]); })),
    all.length > peopleMax && h('div', { class: 'row' }, plainBtn('pe-mehr', 'Mehr Personen', () => { peopleMax += 40; settle({}); })));
}
function peopleSetting() {
  const c = ownCat(S.cats, 'privat'); if (!c || !people(S).length) return null;
  return h('section', { 'data-k': 'personen-set' }, h('h2', {}, 'TWINT und Überweisungen'), h('p', {}, `Zahlungen an Personen kommen in «${c.n}». Was sie dir zurückzahlen, wird dort abgezogen.`),
    h('div', { class: 'list' }, goCard('personen-hin', 0, h('span', { class: 'name' }, 'Personen zuordnen'), { tab: 'buchungen', cat: c.id, q: '', span: 'alle' })));
}
