/* ---------- Ansicht «Sparplan» für die Anwaltsprüfung ---------- */
const inMonth = m => 'im ' + showMonth(m), months = n => many(n, 'Monat', 'Monate');
/* Jede Änderung am Sparplan zieht den Posten in der Jahresplanung nach */
const examEdit = fn => v => { fn(v); linkPlan(S); };
const examPick = (k, label, v, from, n, fn) => pick(k, label, v, Array.from({ length: n + 1 }, (_, i) => shiftMonth(from, i)).concat(v > shiftMonth(from, n) ? [v] : []).map(m => [m, showMonth(m)]), examEdit(fn));

/* Die nächste Prüfung: zuerst die schriftliche, danach die mündliche */
const nextExam = (e, now = thisMonth()) => e.flow && e.flow.b && now <= writtenExam(e) ? writtenExam(e) : e.exam;
const partSpan = (from, n) => n === 1 ? showMonth(from) : `${from.slice(0, 4) === shiftMonth(from, n - 1).slice(0, 4) ? MONTHS[+from.slice(5) - 1] : showMonth(from)} bis ${showMonth(shiftMonth(from, n - 1))}`;

function viewExam() {
  const e = S.exam;
  if (!e) return viewExamStart();
  const x = examView(S), when = `${e.flow?.b ? 'mündliche ' : ''}Prüfung ${inMonth(e.exam)}`;
  const part = { stand: examNow, prognose: examForecast, bedarf: examNeed, monate: examMonths }[ui.exam];
  const f = ui.exam === 'prognose' && x.phase !== 'lernen' && x.phase !== 'fertig' ? savePlan(S) : null, gap = f && f.target - f.proj;
  return { key: 'pruefung-' + ui.exam, ...(f ? { label: `Prognose für Anfang ${showMonth(e.learn)}`, number: chf(f.proj), meter: f.target ? f.proj / f.target : undefined, sub: [['Im Schnitt pro Monat', chf(f.avg)], f.target > 0 && ['Ziel', chf(f.target)], f.target > 0 && [gap > 0 ? 'Es fehlen' : 'Mehr als nötig', chf(Math.abs(gap))]] }
    : ui.exam === 'bedarf' ? { label: 'Zielbetrag bis zum Lernbeginn', number: chf(x.target), sub: `${months(x.n)} Lernzeit ab ${showMonth(e.learn)}, ${when}` }
    : { label: x.phase === 'lernen' || x.phase === 'fertig' ? 'Für die Anwaltsprüfung noch vorhanden' : 'Für die Anwaltsprüfung gespart', number: chf(x.total), sub: `${x.target ? `Ziel ${chf(x.target)} bis Ende ${showMonth(shiftMonth(e.learn, -1))}, ${when}` : when[0].toUpperCase() + when.slice(1)}` }),
    top: segments('exam', ui.exam, [['stand', 'Übersicht'], ['prognose', 'Prognose'], ['bedarf', 'Bedarf'], ['monate', 'Monate']], v => go({ exam: v })), body: part(e, x) };
}
function viewExamStart() {
  const y = latestPlan(S);
  return { key: 'pruefung-neu', number: 'Sparplan', word: true, sub: 'Für die Anwaltsprüfung', body: h('section', {}, h('h2', {}, 'Noch kein Sparplan'),
    h('p', {}, `Du trägst ein, was die Lernzeit kostet und wann sie beginnt. Die App rechnet aus, wie viel du pro Monat zurücklegen musst, und zeigt dir danach, ob du auf Kurs bist.${y ? ` Die Lebenskosten übernimmt sie als Vorschlag aus deiner Planung ${y}.` : ''}`),
    h('div', { class: 'row' }, action('pruefung-neu', 'Sparplan erstellen', async step => { await step(1); S.exam = newExam(S); save(); go({ exam: 'bedarf', note: 'Der Ablauf ist nur eine Annahme, passe ihn zuerst an. Trag danach die Kosten ein und wechsle zu «Übersicht».' }); }, true, broken))) };
}

/* Links, was die Lernzeit kostet, rechts, was bis zum Lernbeginn zusammenkommt. Was in den Arbeitsmonaten zwischen den Prüfungen zurückgelegt wird (work) und ein Lohn während des Lernens (pay) decken einen Teil der Kosten und stehen deshalb rechts. */
function examTowers(e, x) {
  const per = x.avg !== null && x.need > 0 && x.mon > 0, top = per && segments('xm', ui.xm ? 'monat' : 'alles', [['alles', 'Insgesamt'], ['monat', 'Pro Monat']], v => go({ xm: v === 'monat' })), size = WIDE.matches ? 350 : 262;
  const need = fitBlocks(e.items.map(i => ({ n: i.n || 'Neuer Posten', a: i.r ? i.a * x.n : i.a })), x.mon * x.n + x.once), cost = need.reduce((n, b) => n + b.a, 0), wage = Math.max(0, cost - x.target), pay = Math.min(wage, Math.min(e.pay, x.mon) * x.n), work = wage - pay, have = Math.max(0, Math.min(x.total, x.proj)), more = Math.max(0, x.proj - have), miss = Math.max(0, x.target - have - more);
  const got = [miss > 0 && { n: 'Es fehlen', a: miss, cls: 'miss' }, more > 0 && { n: 'Kommt dazu', a: more, cls: 'own' }, work > 0 && { n: 'Aus Arbeitszeit', a: work, cls: 'left' }, pay > 0 && { n: 'Lohn', a: pay, cls: 'left' }, have > 0 && { n: 'Gespart', a: have, cls: 'have' }].filter(Boolean);
  if (per && ui.xm) {
    /* Links ein Lernmonat mit denselben Beträgen wie im Bedarf (Wunsch: nicht auf die Sparmonate umgerechnet, ohne die Arbeit zwischen den Prüfungen). Rechts dieselben Beträge wie im Vergleich pro Monat, dort zählt alles mit. */
    const costs = fitBlocks(e.items.filter(i => i.r).map(i => ({ n: i.n || 'Neuer Posten', a: i.a })), francs(x.mon)), can = asideBlocks({ want: x.need, free: x.avg, gap: x.gap, move: 0 }), scale = size / Math.max(1, x.mon, can.reduce((n, b) => n + b.a, 0));
    const less = [x.total > 0 && 'das Gesparte', work > 0 && 'der Betrag aus der Arbeitszeit', pay > 0 && 'dein Lohn beim Lernen'].filter(Boolean).join(' und ');
    return h('section', { 'data-k': 'bild' }, h('div', { class: 'card towers in' }, top, tower('ex-braucht', 'Ein Lernmonat', x.mon, costs, scale, { exam: 'bedarf' }), tower('ex-kommt', 'Auf die Seite nötig', x.need, can, scale, { tab: 'plan', vy: '' }),
      h('p', { class: 'side' }, `Du sparst ${months(x.span)} lang für ${months(x.n)} Lernzeit${x.once ? ` und einmalig ${chf(x.once)}` : ''}.${less ? ` Abgezogen ist ${less}.` : ''}`)));
  }
  const scale = size / Math.max(1, cost, got.reduce((n, b) => n + b.a, 0));
  return h('section', { 'data-k': 'bild' }, h('div', { class: 'card towers in' }, top, tower('ex-braucht', 'Das brauchst du', cost, need, scale, { exam: 'bedarf' }), tower('ex-kommt', `Bis ${showMonth(e.learn)}`, have + more + wage, got, scale, { exam: 'monate' })));
}
/* Steuerrückstellung: eigenes Geld neben dem Sparziel. Eine gebuchte Steuerzahlung geht davon weg. */
function taxCard() {
  const t = taxNext(S), y = t && (S.plans[t.m.slice(0, 4)] ? t.m.slice(0, 4) : latestPlan(S)), short = t ? t.a - t.then : 0; if (!t) return null;
  const when = t.m && `Fällig im ${t.m.slice(0, 4) === thisMonth().slice(0, 4) ? MONTHS[+t.m.slice(5) - 1] : showMonth(t.m)}`;
  return h('section', { 'data-k': 'steuern' }, h('div', { class: 'list' }, goCard('zu-steuern', 1, [line('Steuern', t.a > 0 ? `${plain(t.bal)} von ${plain(t.a)}` : plain(t.bal)), t.a > 0 && bar(t.bal / t.a, false, 'Anteil der Steuerrechnung, der zurückgelegt ist'),
    h('span', { class: 'line side' }, h('span', {}, `${plain(t.per)} pro Monat`), h('span', {}, when)), short > 0 && h('span', { class: 'warn block-line' }, `Bis dann fehlen ${chf(short)}`), t.last && h('span', { class: 'side block-line' }, `${chf(t.last.a)} im ${MONTHS[+t.last.m.slice(5) - 1]} bezahlt`)], { tab: 'planung', year: y, part: 'uebersicht', open: 'p-tax' })));
}

/* Kurs nach der Planung: dieselbe Aussage wie im Vergleich */
function planCourse(e, x, end) {
  const bad = x.short > 0;
  return [h('h3', {}, bad ? 'Noch nicht auf Kurs' : 'Auf Kurs'),
    bad ? h('p', { class: 'warn' }, `Nach deiner Planung fehlen ${end} ${chf(x.short)}.`) : h('p', {}, `Nach deiner Planung hast du ${end} ${chf(x.proj)}${x.short < 0 ? `, das sind ${chf(-x.short)} mehr als nötig` : ''}.`),
    h('p', {}, `Im Schnitt bleiben ${chf(x.avg)} pro Monat, nötig sind ${chf(x.need)}.`),
    bad && h('div', { class: 'row' }, plainBtn('zum-vergleich', 'So geht es auf', () => go({ tab: 'plan' }), 'btn'))];
}
/* Passt die eigene Sparrate nicht mehr zur Planung, schlägt die App eine neue vor. Übernommen wird sie nur auf Tippen. */
function rateCard(e, x, setRate) {
  if (!x.suggest) return null;
  return h('section', { 'data-k': 'vorschlag' }, h('div', { class: 'card pad in rows' }, line('Vorgeschlagene Sparrate', plain(x.suggest)), h('p', { class: 'side' }, `${x.short > 0 ? 'Mehr lässt deine Planung nicht zu' : 'Das reicht für dein Ziel'}${e.rate ? `, bisher ${plain(e.rate)}` : ''}`), h('div', { class: 'row' }, setRate(e.rate ? 'rate-mehr' : 'rate-neu', x.suggest))));
}

/* Teil 1: Wo stehe ich, was ist diesen Monat zu tun? */
function examNow(e, x) {
  const learning = x.phase === 'lernen' || x.phase === 'fertig', end = `Ende ${showMonth(shiftMonth(e.learn, -1))}`, now = thisMonth();
  if (!x.target) return h('section', {}, h('h2', {}, 'Zuerst der Bedarf'), h('p', {}, 'Trag ein, was die Lernzeit kostet. Daraus ergibt sich dein Sparziel.'), h('div', { class: 'row' }, plainBtn('zum-bedarf', 'Bedarf eintragen', () => go({ exam: 'bedarf' }), 'btn main')));
  const setRate = (k, r) => plainBtn(k, x.suggest ? `${plain(r)} übernehmen` : `Sparrate auf ${chf(r)} setzen`, () => commit('pruefung-kurs', () => { e.rate = r; linkPlan(S); }), 'btn main');
  const course = learning ? [h('h3', {}, x.phase === 'fertig' ? 'Die Lernzeit ist vorbei' : x.total >= x.soll ? 'Es reicht' : 'Es wird knapp'),
      x.phase === 'lernen' && (x.total >= x.soll ? h('p', {}, `Für Ende ${showMonth(now)} sind noch ${chf(x.soll)} vorgesehen.`) : h('p', { class: 'warn' }, `Für Ende ${showMonth(now)} sind noch ${chf(x.soll)} vorgesehen, dir fehlen ${chf(x.soll - x.total)}.`)),
      h('p', { class: 'side' }, 'Überweist du Geld vom Sparkonto zurück, gib der Buchung die Kategorie «Sparen für die Anwaltsprüfung». Dann stimmt der Stand.')]
    : x.avg !== null && (x.total < x.target || x.short > 0) ? planCourse(e, x, end)
    : x.total >= x.target ? [h('h3', {}, 'Ziel erreicht'), h('p', {}, `Du hast ${chf(x.total - x.target)} mehr als nötig.`)]
    : !e.rate ? [h('h3', {}, 'Nötige Sparrate'), x.need === null ? h('p', { class: 'warn' }, 'Bis zum Lernbeginn bleibt kein Monat mehr zum Sparen. Verschiebe die Termine oder senke den Bedarf.') : [h('p', {}, `Mit ${chf(x.need)} pro Monat hast du ${end} genug.`), h('div', { class: 'row' }, setRate('rate-neu', x.need))]]
    : x.short <= 0 ? [h('h3', {}, 'Auf Kurs'), h('p', {}, `Mit ${chf(e.rate)} pro Monat hast du ${end} ${chf(x.proj)}${x.short < 0 ? `, das sind ${chf(-x.short)} mehr als nötig` : ''}.`)]
    : [h('h3', {}, 'Noch nicht auf Kurs'), h('p', { class: 'warn' }, `Mit ${chf(e.rate)} pro Monat fehlen ${end} ${chf(x.short)}.`),
      h('p', {}, [x.need !== null ? `Es reicht mit ${chf(x.need)} pro Monat` : 'Mehr sparen reicht bis dahin nicht', x.later ? `, oder wenn du ${months(x.later)} später mit Lernen beginnst` : '', '.']), x.need !== null && h('div', { class: 'row' }, setRate('rate-mehr', x.need))];
  const room = learning ? null : examRoom(S), ry = room?.y || (e.from > now ? e.from : now).slice(0, 4), early = e.have ? 0 : [...examPaid(S)].reduce((n, [m, p]) => m < e.from ? n + p.a : n, 0);
  const picture = !learning && examTowers(e, x), tax = taxCard();
  const status0 = h('section', { 'data-k': 'kurs' }, h('h2', {}, learning ? 'Anwaltsprüfung' : '1. Anwaltsprüfung'), h('div', { class: 'card pad in' }, learning && bar(x.total / x.target, learning && x.phase === 'lernen' && x.total < x.soll, 'Anteil des Zielbetrags'), course, h('div', {}, status('pruefung-kurs'))));
  const side = [!learning && rateCard(e, x, setRate), tax, status0,
    x.phase === 'vorher' && h('section', {}, h('p', {}, `Der Sparplan beginnt ${inMonth(e.from)}.`)),
    (x.phase === 'sparen' || x.work && x.keep > 0) && h('section', { 'data-k': 'jetzt' }, h('h2', {}, showMonth(now)), examMonth(x.rows.find(r => r.m === now), 0, 'Zurückgelegt')),
    !learning && h('section', { 'data-k': 'plan' }, h('h2', {}, 'Sparrate und Start'), h('div', { class: 'list' },
      fold('ex-rate', 1, line('Sparrate pro Monat', e.rate ? chf(e.rate) : 'Noch keine'), () => [amountField('ex-rate-in', 'Sparrate pro Monat', e.rate, examEdit(n => { e.rate = n; }))]),
      fold('ex-start', 2, [line('Sparstart', showMonth(e.from)), h('span', { class: 'side' }, `davor schon gespart: ${chf(e.have)}`)], () => [h('div', { class: 'fields' }, examPick('ex-from', 'Erster Sparmonat', e.from, shiftMonth(e.from < now ? e.from : now, -12), 72, v => { if (v >= e.learn) throw new Fail('ex-from', 'Der Sparstart muss vor dem Lernbeginn liegen'); e.from = v; }),
        amountField('ex-have', `Schon gespart am 1. ${showMonth(e.from)}`, e.have, n => { e.have = n; })), h('p', { class: 'side' }, 'Einzahlungen vor dem Sparstart zählt die App nicht aus den Buchungen. Rechne sie hier dazu.'),
        early > 0 && h('div', { class: 'row' }, plainBtn('ex-early', `${chf(early)} von vorher dazurechnen`, () => commit('ex-have', () => { e.have = early; }), 'link')),
        toggle('ex-own', 'Liegt auf einem eigenen Sparkonto', e.own, v => commit('ex-own', () => { e.own = v; })), h('p', { class: 'side' }, 'Nur dann erscheint das Ersparte unter «Vermögen» zusätzlich zum Bankkonto.'), h('div', {}, status('ex-own'))])))];
  return [flowOffer(e, x), split(picture, side) || [picture, side],
    !learning && !savePlan(S) && h('section', { 'data-k': 'platz' }, h('div', { class: 'list' }, goCard('ex-planung', 3, [h('span', { class: 'name' }, `Lohn und Kosten ${ry} planen`), h('br'), h('span', { class: 'side' }, 'Danach siehst du hier, ob die Sparrate aufgeht')], { tab: 'planung', year: ry }))),
    !learning && investPart(e, x, room),
    !learning && h('section', { 'data-k': 'tipp' }, h('h2', {}, 'So läuft es von selbst'), h('p', {}, 'Richte im E-Banking einen Dauerauftrag auf ein eigenes Sparkonto ein, am besten kurz nach dem Lohn, mit der Mitteilung «Sparen Anwaltsprüfung». Importierst du deinen Kontoauszug, erkennt die App die Überweisung daran und führt deinen Stand nach. Den Rest legst du erst an, wenn der Monat vorbei und importiert ist.')),
    h('section', { 'data-k': 'ex-weg' }, sure('pruefung-weg', 'Sparplan löschen', 'Bedarf, Termine und von Hand eingetragene Beträge löschen? Deine Buchungen bleiben erhalten.', 'Löschen', () => { delete S.exam; linkPlan(S); save(); go({}); }))];
}

/* Prognose: was jeden Monat übrig bleibt und was bis zum Lernbeginn zusammenkommt */
const forecastCard = (e, f, i = 0) => goCard('prognose', i, [line(`Prognose ${showMonth(e.learn)}`, chf(f.proj)), h('span', { class: 'side' }, `Im Schnitt ${chf(f.avg)} pro Monat`)], { tab: 'pruefung', exam: 'prognose' });
function examForecast(e, x) {
  if (x.phase === 'lernen' || x.phase === 'fertig') return h('section', {}, h('p', {}, 'Die Prognose galt bis zum Lernbeginn.'));
  const f = savePlan(S), first = [thisMonth(), e.from, S.begin || ''].sort().at(-1).slice(0, 4);
  if (!f) return h('section', {}, h('h2', {}, 'Zuerst der Lohn'), h('p', {}, `Für die Prognose braucht es Lohn und Ausgaben in der Planung ${first}.`), h('div', { class: 'row' }, plainBtn('prog-plan', `Zur Planung ${first}`, () => go({ tab: 'planung', year: first }), 'btn main')));
  const max = Math.max(1, ...f.rows.map(r => r.free)), years = [...new Set(f.rows.map(r => r.m.slice(0, 4)))], low = e.rate > 0 && f.rows.some(r => r.free > 0 && r.free < e.rate);
  return [h('section', { 'data-k': 'prog' }, h('p', {}, `So viel kommt zusammen, wenn du alles zurücklegst, was übrig bleibt.${e.rate ? ` ${x.tight ? `Deine Sparrate von ${chf(e.rate)} ist höher als das.` : `Mit deiner Sparrate von ${chf(e.rate)} allein sind es ${chf(x.byRate)}.`}` : ''}`),
      f.open.map(([y, n]) => h('div', { 'data-k': 'prog-offen-' + y }, h('p', { class: 'warn' }, `${many(n, 'Posten', 'Posten')} in der Planung ${y} ${n === 1 ? 'hat' : 'haben'} noch keinen Betrag. Die Prognose ist deshalb eher zu hoch.`), plainBtn('prog-posten-' + y, 'Beträge eintragen', () => go({ tab: 'planung', year: y, part: 'posten' }), 'link')))),
    years.map(y => { const rows = f.rows.filter(r => r.m.startsWith(y)), guess = rows[0].guess;
      return h('section', { 'data-k': 'prog-' + y }, h('h2', {}, `Übrig pro Monat ${y}`), guess && h('p', { class: 'side' }, `Noch keine Planung ${y}, gerechnet mit den Posten von ${guess}.`), plainBtn('prog-planung-' + y, `Planung ${y} ${guess ? 'anpassen' : 'öffnen'}`, () => go({ tab: 'planung', year: y, part: 'posten' }), 'link'),
        h('div', { class: 'card group' }, rows.map((r, i) => fold('pr-' + r.m, i, [line(MONTHS[+r.m.slice(5) - 1], h('span', { class: r.free < 0 ? 'warn' : '' }, chf(r.free))), bar(r.free / max, r.free < e.rate, 'Übrig')], () => [
          pairs([['Einnahmen', exact(r.inn)], ['Ausgaben', exact(-r.out - r.tax)], r.move > 0 && ['Umbuchungen', exact(-r.move)], ['Übrig', exact(r.free), 'sum']]),
          r.rare.length > 0 && h('p', { class: 'side' }, `Nicht jeden Monat: ${r.rare.map(i => `${i.n || 'Neuer Posten'} ${chf(i.a)}`).join(', ')}`)])))); }),
    h('section', { 'data-k': 'prog-info' }, h('p', { class: 'side' }, `${low ? 'Gelbe Balken: weniger als deine Sparrate. ' : ''}Steuerrückstellung abgezogen, Kontostand nicht eingerechnet.`))];
}

/* Ältere Sparpläne kennen nur eine einzige Lernzeit. Umgestellt wird erst auf Knopfdruck, mit beiden Zielbeträgen zum Vergleich. */
function flowOffer(e, x) {
  if (e.flow || x.phase === 'lernen' || x.phase === 'fertig') return null;
  const s = { ...S, exam: { ...e, items: e.items.map(i => ({ ...i })) } }; useFlow(s.exam);
  const n = s.exam, z = examStatus(s);
  return h('section', { 'data-k': 'ablauf-neu' }, h('h2', {}, 'Neuer Ablauf für Zürich'), h('div', { class: 'card pad in' },
    [['Lernen bis zur schriftlichen Prüfung', n.learn, n.flow.a], ['Arbeiten, bis das Resultat da ist', shiftMonth(n.learn, n.flow.a), n.flow.w], ['Lernen bis zur mündlichen Prüfung', shiftMonth(n.learn, n.flow.a + n.flow.w), n.flow.b]].map(([title, from, k]) => h('p', {}, title, h('br'), h('span', { class: 'side' }, partSpan(from, k)))),
    pairs([['Zielbetrag bisher', chf(x.target)], ['Zielbetrag neu', chf(z.target), 'sum']]),
    h('p', { class: 'side' }, `Deine Kosten, die Sparrate und alles schon Gesparte bleiben.${z.once > x.once ? ` Neu dazu kommt die Prüfungsgebühr von ${chf(EXAM_FEE)}.` : ''} Die Dauern kannst du danach anpassen.`),
    h('div', { class: 'row' }, action('ablauf-ok', 'Ablauf übernehmen', async step => { await step(1); useFlow(e); linkPlan(S); save(); go({ exam: 'bedarf', note: 'Übernommen. Prüfe jetzt die Abschnitte und die Kosten.' }); }, true, broken))));
}
/* Der Ablauf in Abschnitten, jede Dauer einzeln änderbar */
function flowPart(e, low) {
  const f = e.flow, start = n => shiftMonth(e.learn, n), dur = (k, label, min, none) => pick('fl-' + k, label, f[k], Array.from({ length: FLOW_MAX + 1 - min }, (_, i) => [i + min, i + min ? months(i + min) : none]), examEdit(v => setFlow(e, { [k]: +v })));
  const part = (k, i, title, from, text, body) => fold('ab-' + k, i, [line(title, f[k] ? months(f[k]) : 'Keine'), f[k] > 0 && h('span', { class: 'side' }, partSpan(from, f[k]) + text)], () => body);
  return h('section', { 'data-k': 'ablauf' }, h('h2', {}, 'Ablauf'), h('p', { class: 'side' }, 'Geplant ist, dass du beide Prüfungen beim ersten Mal bestehst und dazwischen an deine bisherige Stelle zurückkannst. Die Dauern sind Annahmen.'),
    h('div', { class: 'card pad in', style: 'margin-bottom:14px' }, examPick('ex-learn', 'Lernzeit beginnt im', e.learn, shiftMonth(low, 1), 96, v => { if (v <= e.from) throw new Fail('ex-learn', 'Die Lernzeit muss nach dem Sparstart beginnen'); setFlow(e, {}, v); })),
    h('div', { class: 'list' },
      part('a', 0, 'Lernen, schriftlich', e.learn, ', ohne vollen Lohn', [dur('a', 'Dauer', 1)]),
      part('w', 1, 'Arbeit bis zum Resultat', start(f.a), f.w && e.keep ? `, ${chf(e.keep)} pro Monat zurücklegen` : ', der Lohn deckt die Kosten', [dur('w', 'Dauer', 0, 'Keine Arbeit dazwischen'),
        f.w > 0 && [amountField('ex-keep', 'Davon pro Monat zurücklegen', e.keep, n => { e.keep = n; }), h('p', { class: 'side' }, 'Leer ist am vorsichtigsten. Was du hier einträgst, senkt den Zielbetrag, du musst es dann aber auch wirklich zurücklegen.')]]),
      part('b', 2, 'Lernen, mündlich', start(f.a + f.w), ', ohne vollen Lohn', [dur('b', 'Dauer', 0, 'Keine zweite Lernzeit')]),
      part('z', 3, 'Bis zum ersten Lohn', start(f.a + f.w + f.b), ', ohne vollen Lohn', [dur('z', 'Dauer', 0, 'Direkt wieder Lohn'), h('p', { class: 'side' }, 'Für die Stellensuche nach der mündlichen Prüfung.')])));
}

/* Zweiter Teil: anlegen, was nach der Anwaltsprüfung übrig bleibt */
function investPart(e, x, room) {
  const last = S.tx.reduce((m, t) => t.d > m && t.d <= today() ? t.d : m, ''), m = last.slice(0, 7), soon = S.begin && m < S.begin, z = m && !soon ? investMonth(S, m) : null, year = thisMonth().slice(0, 4);
  const avg = room && e.rate ? Math.floor((room.per - e.rate) / 1000) * 1000 : 0, planned = room ? S.plans[room.y].items.filter(i => isInvest(S, i.c) && i.r === 1 && i.a > 0) : [], fits = planned.length === 1 && planned[0].a === avg && planned[0].m === room.a && planned[0].e === room.b;
  const total = S.tx.filter(t => t.d.startsWith(year) && isInvest(S, catOf(S, t).id)).reduce((n, t) => n - t.a, 0);
  return h('section', { 'data-k': 'anlegen' }, h('h2', {}, '2. Rest anlegen'),
    !e.rate ? h('p', {}, 'Lege zuerst die Sparrate für die Anwaltsprüfung fest. Was danach übrig bleibt, kannst du anlegen.') : [
      x.short > 0 && h('p', { class: 'warn' }, 'Die Anwaltsprüfung geht vor. Solange die Sparrate dafür nicht reicht, lege besser nichts an.'),
      room && (avg > 0 ? h('p', {}, `Nach deiner Planung ${room.y} bleiben neben der Anwaltsprüfung im Schnitt ${chf(avg)} pro Monat zum Anlegen.`) : h('p', {}, `Nach deiner Planung ${room.y} bleibt neben der Anwaltsprüfung nichts zum Anlegen.`)),
      avg > 0 && x.short <= 0 && (fits ? h('p', { class: 'side' }, `Der Betrag steht in deiner Planung ${room.y}.`) : h('div', { class: 'row', style: 'margin:0 0 14px' }, action('anlegen-plan', `${chf(avg)} in die Planung ${room.y} übernehmen`, async step => { await step(1); planInvest(S, room, avg); return save() ? 'Übernommen' : null; }))),
      h('div', { class: 'list' }, z ? fold('anlegen-monat', 4, [line(`Frei im ${showMonth(m)}`, chf(Math.max(0, z.free))), h('span', { class: z.free < 0 ? 'warn' : 'side' }, z.free < 0 ? `${chf(-z.free)} zu wenig für den ganzen Plan` : `nach deinen Buchungen bis ${showDate(last)}`)], () => [
          pairs([['Einnahmen', exact(z.inn)], ['Ausgaben', exact(-z.out)], z.tax !== 0 && [z.tax > 0 ? 'Für Steuern' : 'Aus der Steuerrückstellung', exact(-z.tax)], z.later > 0 && ['Für seltene Rechnungen', exact(-z.later)], ['Für die Anwaltsprüfung', exact(-z.exam)], z.done !== 0 && ['Schon angelegt', exact(-z.done)], ['Noch frei zum Anlegen', exact(z.free), 'sum']]),
          h('p', { class: 'side' }, 'Der Betrag stimmt erst, wenn alle Buchungen des Monats importiert sind.')])
        : h('div', { class: 'card pad in' }, h('p', { class: 'side' }, soon && m ? `Ab ${showMonth(S.begin)} siehst du hier, wie viel im Monat zum Anlegen übrig ist.` : 'Sobald du Buchungen importierst, siehst du hier, wie viel im Monat zum Anlegen übrig ist.')),
        total !== 0 && goCard('zu-anlagen', 5, [line(`Angelegt ${year}`, chf(total)), h('span', { class: 'side' }, 'Stand der Anlagen unter «Vermögen»')], { tab: 'vermoegen' }))]);
}

/* Was die Jahresplanung für den Sparplan vorsieht */
const planSum = (p, f, from) => p.items.filter(i => f(i.c)).reduce((n, i) => n + yearSum(i, from), 0);

/* Ein Monat des Sparplans, mit Eintrag von Hand, solange keine Buchung da ist */
function examMonth(r, i, title) {
  const e = S.exam, rate = r.work ? r.plan : e.rate, state = r.paid >= rate && rate ? 'Erledigt' : r.m === thisMonth() ? `noch ${chf(Math.max(0, rate - r.paid))}` : `es fehlten ${chf(rate - r.paid)}`;
  return fold('em-' + r.m, i, [line(title || showMonth(r.m), chf(r.paid)), !r.learn && rate > 0 && [bar(r.paid / rate, false, 'Anteil der Sparrate'), h('span', { class: 'side' }, state)]], () => [
    r.booked ? h('p', {}, 'Der Betrag kommt aus deinen Buchungen mit der Kategorie «Sparen für die Anwaltsprüfung».') : [
      h('p', { class: 'side' }, 'Sobald eine passende Buchung importiert ist, gilt sie statt des Eintrags hier.'),
      field('el-' + r.m, r.learn ? 'Saldo der Überweisungen, Bezüge mit Minus' : 'Zurückgelegt', r.paid ? money(r.paid) : '', v => {
        if (!v.trim()) { delete e.log[r.m]; return; }
        const a = parseAmount(v); if (a === null) throw new Fail('el-' + r.m, 'Bitte einen Betrag eingeben, zum Beispiel 800', v);
        if (a) e.log[r.m] = a; else delete e.log[r.m];
      }, { inputmode: r.learn ? 'text' : 'decimal', placeholder: '0.00', autocomplete: 'off' }),
      !r.learn && rate > 0 && r.paid !== rate && h('div', { class: 'row' }, plainBtn('eg-' + r.m, `${chf(rate)} überwiesen`, () => commit('el-' + r.m, () => { e.log[r.m] = rate; }), 'btn main'))],
    pairs([['Geplant', exact(r.learn ? r.plan : rate)], ['Stand Ende Monat', exact(r.bal), 'sum']])]);
}

/* Teil 2: Was kostet die Lernzeit? */
function examNeed(e, x) {
  const y = latestPlan(S), wage = z => S.plans[z].items.filter(i => i.c === 'lohn' && i.r === 1 && i.e === 12).reduce((n, i) => n + i.a, 0), wy = Object.keys(S.plans).filter(z => wage(z) > 0).sort().at(-1), wages = wy ? wage(wy) : 0, now = thisMonth(), low = e.from < now ? e.from : now, gaps = examGaps(S);
  const group = (r, title, text) => h('section', { 'data-k': 'eg-' + r }, h('h2', {}, title), h('p', { class: 'side' }, text), h('div', { class: 'list' }, e.items.filter(i => i.r === r).map((i, n) => fold('ei-' + i.id, n, line(i.n || 'Neuer Posten', i.a ? chf(i.a) : 'Betrag fehlt'), () => [
    h('div', { class: 'fields' }, field('en-' + i.id, 'Bezeichnung', i.n, v => { i.n = tidy(v); }), amountField('ea-' + i.id, r ? 'Betrag pro Monat' : 'Betrag', i.a, v => { i.a = v; })),
    plainBtn('ed-' + i.id, 'Posten entfernen', () => { e.items = e.items.filter(z => z !== i); if (save()) ok('eg-' + r, 'Entfernt'); settle({ open: '' }); }, 'link')]))),
    h('div', { class: 'row' }, plainBtn('eadd-' + r, 'Posten hinzufügen', () => { const id = uid(); e.items.push({ id, n: '', a: 0, r }); save(); settle({ open: 'ei-' + id, shut: ui.open }); $k('en-' + id)?.focus(); }), status('eg-' + r)));
  return [flowOffer(e, x), e.flow ? flowPart(e, low) : h('section', { 'data-k': 'termine' }, h('h2', {}, 'Termine'), h('div', { class: 'card pad in' }, h('div', { class: 'fields' },
      examPick('ex-learn', 'Lernzeit beginnt im', e.learn, shiftMonth(low, 1), 96, v => { if (v <= e.from) throw new Fail('ex-learn', 'Die Lernzeit muss nach dem Sparstart beginnen'); const d = gapOf(e.learn, v); e.learn = v; e.exam = shiftMonth(e.exam, d); e.back = shiftMonth(e.back, d); }),
      examPick('ex-exam', 'Prüfung im', e.exam, e.learn, 36, v => { e.exam = v; if (e.back < v) e.back = shiftMonth(v, 1); }),
      examPick('ex-back', 'Wieder voller Lohn ab', e.back, shiftMonth(e.learn, 1), 48, v => { if (v < e.exam) throw new Fail('ex-back', 'Das liegt vor der Prüfung'); e.back = v; })),
      h('p', { class: 'side' }, 'Rechne bis zum ersten vollen Lohn auch die Zeit für das Resultat und die Stellensuche mit. Verschiebst du den Lernbeginn, verschieben sich die anderen Termine mit.'))),
    h('section', { 'data-k': 'lohn' }, h('h2', {}, 'Lohn in der Lernzeit'), h('div', { class: 'card pad in' }, amountField('ex-pay', 'Nettolohn pro Monat, leer ohne Arbeit', e.pay, n => { e.pay = n; }),
      wages > 0 && [h('p', { class: 'side' }, `Oder nach Pensum, berechnet aus dem Lohn in deiner Planung ${wy}:`), chips('ex-pensum', String([0, 20, 40, 50, 60, 80].find(q => Math.round(wages * q / 100) === e.pay) ?? ''), [0, 20, 40, 50, 60, 80].map(q => [String(q), q ? q + ' %' : 'Gar nicht']), q => commit('ex-pay', () => { e.pay = Math.round(wages * q / 100); }))])),
    group(1, 'Jeden Monat', `Was du in der Lernzeit zum Leben brauchst.${y ? '' : ' Hast du eine Jahresplanung, kann die App die Beträge daraus übernehmen.'}`),
    y && h('section', { 'data-k': 'aus-plan', style: 'margin-top:14px' }, sure('leben', `Lebenskosten aus Planung ${y} übernehmen`, `Die Lebenskosten durch die Beträge aus der Planung ${y} ersetzen? Ohne Steuern, Umzug und Mittagessen bei der Arbeit. Statt Arbeitsweg und ÖV-Abo zählt ein ZVV-Abo für 3 Zonen (110 und 121). Eigene Posten bleiben.`, 'Übernehmen', () => {
      e.items = [...livingCosts(S, y), ...e.items.filter(i => !i.id.startsWith('leben-'))]; if (save()) ok('leben', 'Übernommen'); settle({ open: '' }); })),
    gaps.length > 0 && h('section', { 'data-k': 'aus-ref', style: 'margin-top:14px' }, h('div', { class: 'list' }, refCard('e-ref', 0, gaps))), h('div', {}, status('ref-done')),
    group(0, 'Einmalig', 'Rund um die Prüfung. Die Steuerrechnung für dein letztes Arbeitsjahr kommt oft erst in der Lernzeit. Trag sie hier ein, falls deine Rückstellung nicht reicht.'),
    h('section', { 'data-k': 'summe' }, h('h2', {}, 'Zielbetrag'), h('div', { class: 'card pad in' }, pairs([['Lebenskosten pro Monat', exact(x.mon)], e.pay > 0 && ['Lohn pro Monat', exact(-e.pay)], [`Fehlt pro Monat, während ${x.n === 1 ? 'eines Monats' : x.n + ' Monaten'}`, exact(x.gap)], ['Für die ganze Lernzeit', exact(x.gap * x.n)], ['Einmalige Kosten', exact(x.once)], x.keep > 0 && [`In ${months(x.w)} Arbeit zurückgelegt`, exact(x.target - x.gap * x.n - x.once)], ['Zielbetrag', exact(x.target), 'sum']]),
      x.keep > 0 && x.target > x.gap * x.n + x.once - x.keep * x.w && h('p', { class: 'side' }, 'Mehr lässt sich nicht abziehen: So viel brauchst du schon bis zur schriftlichen Prüfung.')),
      h('div', { class: 'row' }, plainBtn('zum-sparplan', 'Zur Übersicht', () => go({ exam: 'stand' }), 'btn main')))];
}

const examIn = (e, m) => !e.flow || !e.flow.b ? m === e.exam ? ' mit Prüfung' : '' : m === writtenExam(e) ? ' mit schriftlicher Prüfung' : m === e.exam ? ' mit mündlicher Prüfung' : '';

/* Teil 3: Verlauf und Vorschau über die Jahre hinweg */
function examMonths(e, x) {
  const now = thisMonth(), top = Math.max(1, ...x.rows.map(r => r.bal));
  const past = x.rows.filter(r => r.past).reverse(), next = x.rows.filter(r => !r.past);
  return [past.length > 0 && h('section', { 'data-k': 'bisher' }, h('h2', {}, 'Bisher'), h('div', { class: 'list' }, past.map((r, i) => examMonth(r, i)))),
    next.length > 0 && h('section', { 'data-k': 'vorschau' }, h('h2', {}, 'Vorschau'), h('p', {}, 'Dein Erspartes am Monatsende. Einmalige Kosten zählen zum ersten Lernmonat.'), h('div', { class: 'list' }, next.map((r, i) => h('div', { class: 'card pad in', style: at(i), 'data-k': 'ev-' + r.m },
      h('div', { class: 'head', style: 'padding:0;min-height:0' }, h('span', { class: 'grow' }, line(showMonth(r.m), h('span', { class: r.bal < 0 ? 'warn' : '' }, chf(r.bal))), r.bal < 0 ? h('span', { class: 'warn' }, `Es fehlen ${chf(-r.bal)}`) : bar(r.bal / top, false, 'Erspartes'), r.bal < 0 && h('br'), h('span', { class: 'side' }, r.learn ? `Lernzeit${examIn(e, r.m)}, ${chf(-r.plan)} gebraucht` : r.work ? `Arbeit, ${r.plan ? chf(r.plan) + ' zurücklegen' : 'der Lohn deckt die Kosten'}` : `${chf(r.plan)} zurücklegen`))))))),
    !next.length && !past.length && h('p', {}, 'Noch keine Monate.')];
}

/* Hinweis im Rückblick auf einen Monat */
function examMonthCard() {
  if (!S.exam) return null;
  const e = S.exam, by = examPaid(S), m = ui.month, paid = by.get(m)?.a || 0;
  if (m < e.from || m >= e.learn || !e.rate) return null;
  return h('section', { class: 'list', 'data-k': 'pruefung' }, goCard('zu-pruefung', 0, [line('Für die Anwaltsprüfung', chf(paid)), bar(paid / e.rate, false, 'Anteil der Sparrate'), h('span', { class: 'side' }, paid >= e.rate ? `Sparrate von ${chf(e.rate)} erreicht` : `noch ${chf(e.rate - paid)} von ${chf(e.rate)}`)], { tab: 'pruefung', exam: 'stand' }));
}
