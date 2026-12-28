/* ---------- TWINT und Überweisungen an Personen ----------
   Läuft nur auf dem Gerät. Was privat aussieht und sonst nirgends hingehört, kommt in «Privat & TWINT». Rückzahlungen werden dort abgezogen. */
/* Kein privater Empfänger, auch wenn ein Name dabeisteht. Solches bleibt offen, damit zum Beispiel Miete oder Vorsorge nicht untergeht. */
const BUSINESS = new RegExp(flat('immobil|verwaltung|treuhand|liegenschaft|versicherung|vorsorge|kasse|bank|kanzlei|advokat|anwalt|anwält|notar|praxis|institut|universit|schule|steuer|konto|sparen|depot|invest|lohn|salär|gehalt|honorar|miete|mietzins|kaution|stipendi|rente|zins|dividend|\\.(ch|com|org|net)(?![a-z])|(^|[^a-z])(amt|3a)(?![a-z])'));
const TWINT = /(^|[^\p{L}])twint(?!\p{L})/iu, STANDING = /(^|[^\p{L}])dauerauftrag(?!\p{L})/iu, PARTICLE = wordSet('de da di do dos du del della la le van von der den ten ter el al');
const PRIVATE_IN = 50000;                                 // grössere Eingänge ohne TWINT bleiben Einnahmen, zum Beispiel Lohn von einer Arbeitgeberin mit Personennamen
const personHits = new Map(), phoneKey = s => /^tel-/i.test(s) ? s.toLowerCase() : '+' + s.replace(/\D/g, '').replace(/^00/, '');
/* { w: Name oder Nummer, wie sie im Text steht, k: Vergleichsform, twint, named: enthält einen bekannten Vornamen, standing } oder null, wenn der Text nicht privat aussieht */
function personOf(text) {
  let p = personHits.get(text); if (p !== undefined) return p;
  if (personHits.size > 30000) personHits.clear();
  personHits.set(text, p = findPerson(text)); return p;
}
/* So nennt Raiffeisen Zahlungen zwischen Personen: «Zahlung TWINT, Name, +41…» und «Gutschrift TWINT Name, +41…». Beim Senden steht der Name aus den eigenen Kontakten, beim Empfangen jener bei der Bank. Gleich ist nur die Nummer, deshalb gilt sie als Kennung und als Text der Regel. In Mails steht statt der Nummer ein Kürzel («Tel-…», siehe mailskript.js). */
const TWINT_PHONE = /(?:^|[^\p{L}])twint\s*,?\s*(.*?)\s*,\s*((?:\+|00)\d[\d ]{7,}\d(?!\d)|tel-[0-9a-f]{12})/iu;
function findPerson(text) {
  const m = TWINT_PHONE.exec(text);
  if (m) { const w = tidy(m[2]), n = tidy(m[1]); return { w, n: n || w, k: phoneKey(w), phone: w, twint: true, standing: false, named: false }; }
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
  const by = new Map(), phones = new Map(), nameKey = n => { const l = tokens(n); return l.length > 1 ? l.sort().join(' ') : ''; };
  /* Voller Name, der zu genau einer Nummer gehört: Buchungen ohne Nummer kommen zur selben Person */
  for (const t of s.tx) { const p = personOf(t.t), k = p?.phone && nameKey(p.n); if (k) phones.set(k, phones.has(k) && phones.get(k) !== p.k ? '' : p.k); }
  for (const t of s.tx) {
    const p = personOf(t.t); if (!p || !p.k) continue;
    const low = t.t.toLowerCase(); if (!p.phone && knownWords(low).some(x => x.c !== 'lohn' || t.a > 0)) continue;
    const key = !p.phone && phones.get(p.k) || p.k, o = by.get(key) || { k: key, n: p.n, rules: new Set(), names: new Set(), called: ['', ''], tx: [], cats: new Set(), inCats: new Set(), sum: 0, gross: 0 };
    o.rules.add(p.w.toLowerCase()); o.tx.push(t); for (const z of partsOf(s, t)) (t.a > 0 ? o.inCats : o.cats).add(catOf(s, z).id); o.sum += t.a; o.gross += Math.abs(t.a); by.set(key, o);
    if (p.phone && p.n !== p.w) { o.called[t.a > 0 ? 1 : 0] = p.n; if (nameKey(p.n)) o.names.add(p.n.toLowerCase()); }
  }
  /* «Mama (Anna Muster)»: zuerst der eigene Kontaktname, dahinter jener bei der Bank */
  for (const o of by.values()) { const [own, bank] = o.called; if (own || bank) o.n = own && bank && nameKey(own) !== nameKey(bank) ? `${own} (${bank})` : own || bank; }
  return [...by.values()].sort((a, b) => b.gross - a.gross || a.k.localeCompare(b.k));
}
/* Auch Regeln, die vor der Nummer mit dem Namen gespeichert wurden */
const isTheirs = (o, r) => o.rules.has(r.w) || o.names.has(r.w);
/* Gilt für alle Buchungen der Person, auch künftige. Zurück auf «Privat & TWINT» heisst: keine Regel mehr. */
function setPerson(s, o, c, l) {
  s.rules = s.rules.filter(r => r.d || !isTheirs(o, r));
  if (l || c !== ownCat(s.cats, 'privat')?.id) for (const w of o.rules) s.rules.push(l ? cleanRule(s.cats, { w, c: '', s: l }) : { w, c });
}
/* Eigene Zuordnung für das, was die Person dir überweist. Ohne c gilt wieder dasselbe wie für Zahlungen an sie. */
function setPersonIn(s, o, c) {
  s.rules = s.rules.filter(r => !r.d || !isTheirs(o, r));
  if (c) for (const w of o.rules) s.rules.push({ w, c, d: 'in' });
}
const IN_KINDS = ['ein', 'aus', 'anlage', 'neutral'];     // bei Eingängen stehen Lohn und übrige Einnahmen zuerst
const personShares = (s, o) => s.rules.find(r => r.s && isTheirs(o, r))?.s;
const shareText = l => [...l].sort((a, b) => b[1] - a[1]).map(([c, n]) => `${n} % ${catName(c)}`).join(', ');
/* Aufteilung in Prozent. ui.mix = { k: Person, l: [[Kategorie, Prozent], ...] } ist der Entwurf bis zum Speichern. Bei zwei Kategorien ergibt sich die zweite Zahl von selbst. */
const mixCats = () => catGroups(['aus'], c => c.id !== OPEN).map(g => ({ n: g.n, list: g.list.map(([c]) => [c.id, c.top && g.list.length > 1 ? c.n + ' allgemein' : c.n]) }));
function mixForm(o) {
  const { l } = ui.mix, k = 'mx-' + o.k, sum = l.reduce((n, x) => n + x[1], 0), old = personShares(S, o), free = () => mixCats().flatMap(g => g.list).find(([c]) => !l.some(x => x[0] === c))?.[0];
  const change = f => { f(); ui.err = null; settle({}); };
  return h('div', { class: 'levels', 'data-k': k }, h('h3', {}, 'Aufteilung'),
    l.map((x, i) => h('div', { class: 'mix', 'data-k': `${k}-${i}` },
      h('span', { class: 'pick' }, h('select', { 'aria-label': `Kategorie ${i + 1}`, 'data-k': `${k}-c${i}`, value: x[0], onchange: e => { const v = e.target.value; change(() => { x[0] = v; }); } }, mixCats().map(g => g.list.length > 1 ? h('optgroup', { label: g.n }, g.list.map(([id, n]) => h('option', { value: id }, n))) : h('option', { value: g.list[0][0] }, g.list[0][1]))), icon('down')),
      h('label', { class: 'percent' }, h('input', { inputmode: 'numeric', autocomplete: 'off', maxlength: 3, 'aria-label': `Prozent ${i + 1}`, 'data-k': `${k}-p${i}`, value: x[1] ? String(x[1]) : '', oninput: e => { const v = Math.min(100, +e.target.value.replace(/\D/g, '') || 0); change(() => { x[1] = v; if (l.length === 2) l[1 - i][1] = 100 - v; }); } }), h('span', {}, '%')),
      l.length > 2 && h('button', { type: 'button', class: 'round', 'aria-label': `Kategorie ${i + 1} entfernen`, 'data-k': `${k}-x${i}`, onclick: () => change(() => { l.splice(i, 1); if (l.length === 2) l[1][1] = Math.max(0, 100 - l[0][1]); }) }, icon('close')))),
    sum !== 100 && h('p', { class: 'warn', 'data-k': k + '-rest' }, sum < 100 ? `Noch ${100 - sum} % verteilen` : `${sum - 100} % zu viel`),
    l.length < 6 && plainBtn(k + '-mehr', 'Weitere Kategorie', () => change(() => { l.push([free(), Math.max(0, 100 - sum)]); }), 'link'),
    h('div', { class: 'row' }, plainBtn(k + '-ok', 'Speichern', () => commit(k + '-ok', () => {
      if (sum !== 100) throw new Fail(k + '-ok', 'Zusammen müssen es 100 % sein');
      if (l.some(x => !x[1])) throw new Fail(k + '-ok', 'Jede Kategorie braucht mindestens 1 %');
      if (new Set(l.map(x => x[0])).size < l.length) throw new Fail(k + '-ok', 'Eine Kategorie steht doppelt');
      setPerson(S, o, '', l); ui.mix = null; ui.shut = ui.open; ui.open = ''; return { k: 'personen', text: `«${o.n}»: ${shareText(personShares(S, o))}` };
    }), 'btn main'), plainBtn(k + '-nein', 'Abbrechen', () => settle({ mix: null })), old && plainBtn(k + '-weg', 'Nicht mehr aufteilen', () => commit(k + '-ok', () => { const c = mainShare(old); setPerson(S, o, c); ui.mix = null; return { k: 'personen', text: `«${o.n}» gehört zu «${catName(c)}»` }; }), 'link'), status(k + '-ok')));
}
const startMix = (o, c) => { const l = personShares(S, o), all = mixCats().flatMap(g => g.list).map(x => x[0]), a = all.includes(c) ? c : all.find(x => x === 'lebensmittel') || all[0], b = all.find(x => x !== a && x === 'freizeit') || all.find(x => x !== a); settle({ mix: { k: o.k, l: l ? l.map(x => [...x]) : [[a, 50], [b, 50]] } }); };
let peopleMax = 20;
/* income: nur Personen, die dir Geld überwiesen haben */
function peopleCard(income) {
  const all = people(S).filter(o => !income || o.inCats.size); if (!all.length) return null;
  return h('section', { 'data-k': 'personen' }, h('h2', {}, 'Personen'), h('p', { class: 'side' }, 'Ordne eine Person einmal zu, dann gilt es für alle ihre Buchungen. Alle Monate.'), h('div', {}, status('personen')),
    h('div', { class: 'list' }, all.slice(0, peopleMax).map((o, i) => fold('pe-' + o.k, i, [line(o.n, exact(o.sum, true)), h('span', { class: 'side' }, `${many(o.tx.length, 'Buchung', 'Buchungen')} · ${personText(o)}`)], () => personBody(o)))),
    all.length > peopleMax && h('div', { class: 'row' }, plainBtn('pe-mehr', 'Mehr Personen', () => { peopleMax += 40; settle({}); })));
}
const catsText = cats => cats.size > 1 ? 'Verschiedene Kategorien' : catName([...cats][0]);
function personText(o) {
  const l = personShares(S, o), out = l ? shareText(l) : o.cats.size ? catsText(o.cats) : '', inn = o.inCats.size ? catsText(o.inCats) : '', alike = l ? [...o.inCats].every(c => l.some(x => x[0] === c)) : inn === out;
  return !out || !inn ? out || inn : alike ? out : `${out}, Eingänge: ${inn}`;
}
function personBody(o) {
  const l = personShares(S, o), only = set => set.size === 1 ? [...set][0] : '', base = S.rules.some(r => !r.d && !r.ki && isTheirs(o, r)), extra = S.rules.some(r => r.d && isTheirs(o, r)), pays = o.cats.size > 0 || base, gets = o.inCats.size > 0 || extra, one = l ? '' : only(o.cats.size ? o.cats : o.inCats);
  const done = text => { ui.shut = ui.open; ui.open = ''; return { k: 'personen', text }; };
  if (ui.mix?.k === o.k) return mixForm(o);
  return [pays && [gets && h('h3', {}, 'Zahlungen an die Person'), catPick('pc-' + o.k, one, ['aus', 'ein', 'anlage', 'neutral'], v => commit('pc-' + o.k, () => { setPerson(S, o, v); return done(`«${o.n}» gehört zu «${catName(v)}»`); })), h('div', {}, status('pc-' + o.k)), h('div', { class: 'row' }, plainBtn('px-' + o.k, l ? 'Aufteilung ändern' : 'Auf mehrere aufteilen', () => startMix(o, one)))],
    gets && [h('h3', {}, 'Eingänge von der Person'), catPick('pi-' + o.k, !extra && l ? '' : only(o.inCats), IN_KINDS, v => commit('pi-' + o.k, () => { setPersonIn(S, o, v); return done(`Eingänge von «${o.n}» gehören zu «${catName(v)}»`); })), h('div', {}, status('pi-' + o.k)),
      extra ? plainBtn('pw-' + o.k, pays ? 'Wieder wie die Zahlungen behandeln' : 'Zuordnung aufheben', () => commit('pi-' + o.k, () => { setPersonIn(S, o); return done(`Eingänge von «${o.n}»: Zuordnung aufgehoben`); }), 'link') : base && h('p', { class: 'side' }, 'Zählen im Moment wie die Zahlungen, als Rückzahlung.')],
    pairs([...o.tx].sort((x, y) => y.d.localeCompare(x.d)).slice(0, 12).map(t => [showDate(t.d), exact(t.a, true)])),
    o.rules.size === 1 && h('div', { class: 'row' }, plainBtn('pb-' + o.k, 'Buchungen ansehen', () => go({ tab: 'buchungen', cat: '', q: [...o.rules][0], span: 'alle' })))];
}
function peopleSetting() {
  const c = ownCat(S.cats, 'privat'); if (!c || !people(S).length) return null;
  return h('section', { 'data-k': 'personen-set' }, h('h2', {}, 'TWINT und Überweisungen'), h('p', {}, `Zahlungen an Personen kommen in «${c.n}». Was sie dir zurückzahlen, wird dort abgezogen. Eingänge kannst du auch anders zuordnen, zum Beispiel als Lohn.`),
    h('div', { class: 'list' }, goCard('personen-hin', 0, h('span', { class: 'name' }, 'Personen zuordnen'), { tab: 'buchungen', cat: c.id, q: '', span: 'alle' })));
}
