/* ---------- Ansicht «Plan», Vergleich: links ausgeben, rechts auf die Seite legen ---------- */
const AREAS = [['plan', 'Vergleich'], ['planung', 'Ausgaben'], ['pruefung', 'Sparplan']];
const navOf = tab => AREAS.some(a => a[0] === tab) ? 'plan' : tab;
/* Oberkategorien mit ihren Beträgen, grösste zuletzt. amount liefert den Betrag einer Kategorie. */
const groupSums = amount => catTree(c => amount(c) !== 0).map(g => ({ n: g.id === OPEN ? 'Übriges' : g.n || catName(g.id), a: g.list.reduce((n, [c]) => n + amount(c), 0) })).sort((p, q) => p.a - q.a);
const MAX_BLOCKS = 8;
const spendBlocks = v => fitBlocks(groupSums(c => v.by.get(c.id) || 0), v.spend);
/* Höchstens acht Teile in ganzen Franken, die zusammen total ergeben, grösster zuletzt */
function fitBlocks(all, total) {
  let list = all.map(b => ({ ...b, a: francs(b.a) })).filter(b => b.a > 0).sort((p, q) => p.a - q.a);
  if (!list.length) return list;
  if (list.length > MAX_BLOCKS) { const small = list.filter(b => b.n !== 'Übriges').slice(0, list.length - MAX_BLOCKS + 1), rest = list.filter(b => !small.includes(b) && b.n !== 'Übriges'); list = [...rest, { n: 'Übriges', a: list.reduce((n, b) => n + b.a, 0) - rest.reduce((n, b) => n + b.a, 0) }].sort((p, q) => p.a - q.a); }
  list.at(-1).a += total - list.reduce((n, b) => n + b.a, 0);      // Rundung auf ganze Franken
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
/* Rechte Säule: was auf die Seite soll, wie viel davon gedeckt ist und was fehlt oder übrig bleibt */
function asideBlocks(v) {
  const covered = Math.min(v.want, Math.max(0, v.free)), left = Math.max(0, v.free - v.want);
  return [left > 0 && { n: 'Übrig', a: left, cls: 'left' }, v.gap > 0 && { n: 'Es fehlen', a: Math.min(v.gap, v.want), v: v.gap, cls: 'miss' }, v.move > 0 && { n: 'Eigene Konten', a: v.move, cls: 'own' }, covered > 0 && { n: v.gap > 0 ? 'Gedeckt' : 'Sparplan', a: covered, cls: 'have' }].filter(Boolean);
}
const twoTowers = (v, spend, aside, plan, saving) => { const sum = l => l.reduce((n, b) => n + b.a, 0), scale = (WIDE.matches ? 330 : 270) / Math.max(1, sum(spend), sum(aside));
  return h('div', { class: 'card towers in' }, tower('vg-aus', 'Ausgeben', v.spend, spend, scale, plan), tower('vg-seite', 'Auf die Seite', v.aside ?? v.want + v.move, aside, scale, saving)); };
/* Monate eines Jahres als eine Form: unten ausgeben, darüber, was auf die Seite kann. Was zum Sparplan fehlt, steht bewusst nicht hier, sondern bei «Dein Ziel». «Vom Ersparten» nur, wenn ein Monat mehr kostet, als hereinkommt. */
function monthSteps(rows) {
  const parts = r => [['miss', 'Vom Ersparten', Math.max(0, -r.free)], ['have', 'Auf die Seite', Math.max(0, r.free) + r.move], ['out', 'Ausgeben', Math.max(0, r.spend + Math.min(0, r.free))]];
  const list = rows.map(r => ({ m: r.m, p: parts(r) })), max = Math.max(1, ...list.map(r => r.p.reduce((n, x) => n + x[2], 0))), used = [2, 1, 0].filter(i => list.some(r => r.p[i][2] >= 100));
  return h('div', { class: 'card pad in' }, h('div', { class: 'keys' }, used.map(i => h('span', { class: 'key ' + list[0].p[i][0] }, list[0].p[i][1]))),
    h('div', { class: 'steps' }, list.map(r => h('div', { 'data-k': 'st-' + r.m, role: 'img', 'aria-label': `${showMonth(r.m)}: ${r.p.filter(x => x[2] >= 100).reverse().map(x => `${x[1]} ${chf(x[2])}`).join(', ')}` }, h('div', { class: 'step' }, r.p.map(([cls, , a]) => a > 0 && h('i', { class: cls, style: `height:${(a / max * 100).toFixed(3)}%` }))), h('span', {}, MON[+r.m.slice(5) - 1][1].slice(0, 3))))));
}
/* Ein Jahr: ausgeben und was auf die Seite kann. Der Abstand zum Sparplan steht einmal unter «Dein Ziel», für die ganze Zeit und pro Monat gerechnet wie im Vergleich pro Monat. */
function viewCompareYear(v, all, top) {
  const at0 = Math.max(0, all.findIndex(x => x.y === ui.vy)), x = all[at0], put = z => z.free + z.move, sum = f => all.reduce((n, z) => n + f(z), 0), need = sum(z => z.want), got = sum(z => z.free), gap = need - got, each = v.first === all[0].first ? Math.abs(v.free - v.want) : francs(Math.abs(gap) / sum(z => z.rows.length));
  const row = (k, name, side, a, b) => h('div', { class: 'year', 'data-k': 'vj-' + k }, h('span', {}, name, side && h('span', { class: 'side' }, side)), h('span', { class: 'num' }, plain(a)), h('span', { class: 'num' }, plain(b)));
  const part = z => z.first.endsWith('-01') ? z.last.endsWith('-12') ? '' : `bis ${MONTHS[+z.last.slice(5) - 1]}` : z.last.endsWith('-12') ? `ab ${MONTHS[+z.first.slice(5) - 1]}` : `${MON[+z.first.slice(5) - 1][1]} bis ${MON[+z.last.slice(5) - 1][1]}`;
  const aside = [x.free < 0 && { n: 'Vom Ersparten', a: -x.free, cls: 'miss' }, x.move > 0 && { n: 'Eigene Konten', a: x.move, cls: 'own' }, x.free > 0 && { n: 'Zurücklegen', a: x.free, cls: 'have' }].filter(Boolean);
  const picture = h('section', { 'data-k': 'zwei' }, twoTowers({ spend: x.spend, aside: put(x) }, spendBlocks(x), aside, { tab: 'planung', year: x.y, part: 'uebersicht' }, { tab: 'pruefung', exam: 'stand' }));
  const goal = h('section', { 'data-k': 'ziel' }, h('h2', {}, 'Dein Ziel'), h('div', { class: 'card pad in rows' }, line(`Nötig bis ${showMonth(S.exam.learn)}`, plain(need)), bar(need ? got / need : 1, false, 'Anteil des Sparplans'),
    h('div', { class: 'line' }, h('span', { class: 'side' }, 'Kommt zusammen'), h('span', { class: 'num' }, plain(got))), h('div', { class: 'line' + (gap > 0 ? ' warn' : '') }, h('span', {}, gap > 0 ? 'Es fehlen' : 'Übrig'), h('span', { class: 'num' }, plain(Math.abs(gap)))), h('div', { class: 'line' + (gap > 0 ? ' warn' : '') }, h('span', {}, 'Pro Monat gerechnet'), h('span', { class: 'num' }, plain(each)))));
  const steps = h('section', { 'data-k': 'schritte' }, h('h2', {}, 'Monat für Monat'), monthSteps(x.rows)), years = h('section', { 'data-k': 'jahre' }, h('h2', {}, all.length > 1 ? 'Alle Jahre' : 'Das Jahr'), h('div', { class: 'card pad in' }, h('div', { class: 'year side' }, h('span'), h('span', { class: 'num' }, 'Ausgeben'), h('span', { class: 'num' }, 'Auf die Seite')),
    all.map(z => row(z.y, z.y, part(z), z.spend, put(z))), all.length > 1 && row('alle', 'Zusammen', '', sum(z => z.spend), sum(put))));
  return { key: 'vergleich-jahr', top, period: [x.y, n => { const to = all[at0 + n]; if (to) settle({ vy: to.y }); }], label: put(x) < 0 ? 'Brauchst du vom Ersparten' : 'Kannst du auf die Seite legen', number: chf(Math.abs(put(x))), sub: `Einnahmen ${chf(x.inn)}, ${monthSpan(x.first, x.last)}`, body: split([picture, goal], [steps, years]) || [picture, steps, years, goal] };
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
  const years = yearVersus(S, v.want), top = segments('vy', ui.vy ? 'jahr' : 'monat', [['monat', 'Pro Monat'], ['jahr', 'Pro Jahr']], z => go({ vy: z === 'jahr' ? (years.find(q => q.y === thisMonth().slice(0, 4)) || years[0]).y : '' }));
  if (ui.vy && years.length) return viewCompareYear(v, years, top);
  const spend = spendBlocks(v), aside = asideBlocks(v), left = Math.max(0, v.free - v.want), year = v.first.slice(0, 4), plan = { tab: 'planung', year, part: 'uebersicht' }, saving = { tab: 'pruefung', exam: 'stand' };
  const ways = v.gap > 0 ? [goCard('vg-weniger', 1, twoLines('Weniger ausgeben', `${chf(v.gap)} pro Monat`), plan), v.met ? goCard('vg-senken', 2, twoLines('Oder Sparrate senken', `auf ${chf(v.need)}`), saving) : v.later && goCard('vg-spaeter', 2, twoLines('Oder später lernen', `etwa ab ${showMonth(v.later)}`), { tab: 'pruefung', exam: 'bedarf' })]
    : [left > 0 && goCard('vg-anlegen', 1, twoLines('Übrig zum Anlegen', `${chf(left)} pro Monat`), saving)];
  if (e.rate < v.want) ways.push(goCard('vg-rate', 3, twoLines(e.rate ? 'Sparrate erhöhen' : 'Sparrate festlegen', `auf ${chf(v.want)}${e.rate ? `, heute ${chf(e.rate)}` : ''}`), saving));
  return { key: 'vergleich', top, label: v.gap > 0 ? 'Es fehlen pro Monat' : 'Übrig pro Monat', number: chf(v.gap > 0 ? v.gap : left), sub: `Einnahmen im Schnitt ${chf(v.inn)}, ${monthSpan(v.first, v.last)}`, body: [
    h('section', { 'data-k': 'zwei' }, twoTowers(v, spend, aside, plan, saving),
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
      !whole && h('p', { class: 'side', style: 'margin:14px 0 0' }, 'Der Monat ist noch nicht ganz importiert.'), x.reserve > 0 && h('p', { class: 'side', style: 'margin:14px 0 0' }, `In den Fixkosten sind ${chf(x.reserve)} für Steuern reserviert.`)),
    list.length > 0 && h('section', { 'data-k': 'vm-wo' }, h('h2', {}, 'Wo es herkommt'), h('div', { class: 'card pad in rows' }, list.map(r => h('div', { 'data-k': 'vr-' + r.n }, line(r.n, [plain(r.a), h('span', { class: 'side' }, ` von ${plain(r.p)}`)]), bar(r.p ? r.a / r.p : r.a > 0 ? 1 : 0, r.a > r.p, 'Anteil des Plans'))))),
    h('div', { class: 'row', style: 'margin-top:24px' }, plainBtn('vm-zurueck', 'Zum ganzen Plan', () => go({ vm: '' })))] };
}
