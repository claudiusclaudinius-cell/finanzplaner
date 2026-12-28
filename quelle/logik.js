/* ---------- Grunddaten ---------- */
const KEY = 'finanzplaner-daten-v1';
const OPEN = 'offen';
/* Kennung, Name, Art, Oberkategorie (true = ist selbst eine). «Mobilität» hiess bis Fassung 8 «Verkehr» und behält diese Kennung: Buchungen, Regeln, Budget und Planposten von früher gelten so für die ganze Oberkategorie. */
const START_CATS = [
  ['lohn', 'Lohn', 'ein'], ['ein', 'Übrige Einnahmen', 'ein'],
  ['fix', 'Fixkosten', 'aus', true], ['wohnen', 'Wohnen', 'aus', 'fix'], ['versicherung', 'Versicherungen', 'aus', 'fix'], ['gesundheit', 'Gesundheit', 'aus', 'fix'], ['telekom', 'Telefon und Internet', 'aus', 'fix'], ['steuern', 'Steuern', 'aus', 'fix'], ['gebuehren', 'Bankgebühren', 'aus', 'fix'],
  ['essen', 'Essen', 'aus', true], ['lebensmittel', 'Lebensmittel', 'aus', 'essen'], ['restaurant', 'Restaurant', 'aus', 'essen'], ['mittag', 'Mittagessen bei der Arbeit', 'aus', 'essen'],
  ['verkehr', 'Mobilität', 'aus', true], ['oev', 'ÖV', 'aus', 'verkehr'], ['auto', 'Auto und Taxi', 'aus', 'verkehr'], ['arbeitsweg', 'Arbeitsweg', 'aus', 'verkehr'],
  ['person', 'Persönliches', 'aus', true], ['einkauf', 'Einkäufe', 'aus', 'person'], ['freizeit', 'Freizeit', 'aus', 'person'], ['abos', 'Abonnements', 'aus', 'person'], ['bargeld', 'Bargeld', 'aus', 'person'], ['privat', 'Privat & TWINT', 'aus', 'person'],
  ['reisen', 'Reisen', 'aus', true],
  [OPEN, 'Nicht zugeordnet', 'aus'], ['anlegen', 'Geld anlegen', 'anlage'], ['pruefung', 'Sparen für die Anwaltsprüfung', 'anlage'], ['umbuchung', 'Eigene Umbuchung', 'neutral'],
];
const START_WORDS = {
  lohn: 'lohn,lohnzahlung,salär,gehalt,salaire',
  wohnen: 'miete,mietzins,hypothek,hypothekarzins,nebenkosten,ewz,ekz,bkw,serafe,elektrizitätswerk,energie wasser bern,iwb,ckw,groupe e,romande energie,energie 360,stadtwerke,gemeindewerke,swisscaution,firstcaution,wincasa,livit,immobilien',
  lebensmittel: 'avec,markthalle im viadukt,bäckerei kleiner,vohdin,st. jakob beck,st. jakob kafi,bridge zürich,kkiosk,k kiosk,k-kiosk,migros,coop,denner,aldi,lidl,volg,spar,bäckerei,metzgerei,alnatura,migrolino,farmy,topcc,prodega,aligro,reformhaus,käserei,molkerei,hofladen,boulangerie,panetteria,boucherie,macelleria,konditorei,confiserie,sprüngli,läderach,backwerk',
  restaurant: 'uzh,mensa uzh,kaufleuten,frau gerolds garten,not guilty,chop-stick,chop stick,samigo,fogo zürich,nude zürich,miro coffee,miró,restaurant,mcdonald,burger king,starbucks,café,cafe,pizzeria,takeaway,just eat,uber eats,migros restaurant,coop restaurant,ristorante,trattoria,osteria,brasserie,bistro,gasthof,gasthaus,imbiss,tea room,tea-room,tearoom,steakhouse,pizza,pizzakurier,kebab,kebap,döner,sushi,coffee,caffè,caffe,caffetteria,spettacolo,segafredo,kfc,subway,domino\'s,dominos,dieci,vapiano,tibits,hiltl,holy cow,five guys,brezelkönig,nordsee,negishi,yooji\'s,nooch,rice up,dean & david,eat.ch,smood,too good to go,selecta,autogrill',
  mittag: 'kantine,personalrestaurant,betriebsrestaurant',
  oev: 'sbb,zvv,bls,postauto,vbz,vbl,tnw,bvb,blt,tpg,bernmobil,ostwind,a-welle,rhb,rhätische bahn,zentralbahn,südostbahn,thurbo,fairtiq,swisspass,swiss pass,halbtax,generalabonnement,publibike',
  auto: 'mobility,uber,taxi,parking,parkhaus,tankstelle,shell,avia,socar,tamoil,migrol,agrola,coop pronto,strassenverkehrsamt,esso,bp,eni,ruedi rüssel,miniprix,tankomat,easypark,parkingpay,parkuhr,parkplatz,tiefgarage,vignette,autobahnvignette,garage,amag,pneu,touring club',
  /* Gilt nur, falls jemand «ÖV» oder «Auto und Taxi» entfernt. Bei gleicher Länge zählt der frühere Eintrag. */
  verkehr: 'sbb,zvv,bls,postauto,mobility,uber,taxi,parking,parkhaus,tankstelle,shell,avia,socar,tamoil,migrol,agrola,coop pronto,strassenverkehrsamt',
  gesundheit: 'apotheke,arzt,arztpraxis,zahnarzt,spital,amavita,sunstore,krankenkasse,css,helsana,swica,sanitas,concordia,visana,kpt,assura,sympany,groupe mutuel,toppharm,coop vitality,benu,medbase,drogerie,dropa,pharmacie,farmacia,bahnhofapotheke,physio,physiotherapie,dentalhygiene,augenarzt,hausarzt,ärztekasse,praxis,klinik,kantonsspital,universitätsspital,inselspital,permanence,viollier,unilabs,optiker,fielmann,visilab,mcoptic,kochoptik,atupri,ökk,egk',
  versicherung: 'versicherung,versicherungen,mobiliar,axa,allianz,helvetia,generali,baloise,vaudoise,smile.direct,smile direct,elvia,zurich insurance,rechtsschutz,protekta,gebäudeversicherung,suva',
  telekom: 'swisscom,sunrise,salt mobile,wingo,yallo,init7,galaxus mobile,digitec connect,m-budget mobile,migros mobile,coop mobile,aldi mobile,lidl connect,lebara,lycamobile,quickline,upc,iway,green.ch,spusu,talktalk,digital republic',
  steuern: 'steuer,steuern,steueramt,steuerverwaltung,bundessteuer,quellensteuer,kantonssteuer,staatssteuer,gemeindesteuer',
  /* Netflix und Ähnliches stehen auch bei Freizeit, falls jemand «Abonnements» entfernt. Bei gleicher Länge gilt der frühere Eintrag. */
  abos: 'hbomax,hbo max,help.hbomax.com,netflix,spotify,disney,fitness,activ fitness,basefit,kieser training,apple.com/bill,itunes,icloud,google one,youtube premium,google youtube,amazon prime,prime video,paramount+,sky switzerland,dazn,crunchyroll,deezer,tidal,audible,playstation plus,game pass,patreon,dropbox,microsoft,adobe,canva,openai,chatgpt,anthropic,claude.ai,1password,nordvpn,strava,duolingo,nzz,neue zürcher zeitung,tages-anzeiger,tagesanzeiger,tamedia,republik ag,apple services,google storage,linkedin,github,notion,figma,zattoo,teleboy,blue tv,new york times,babbel,headspace,komoot,update fitness,puregym,clever fit,non-stop gym,nonstop gym,let\'s go fitness,holmes place,indigo fitness,urban sports,classpass,gymondo',
  freizeit: 'kunsthaus zürich,landesmuseum,riffraff,schweizerisches nationalmuseum,netflix,spotify,disney,kino,theater,fitness,museum,steam,pathé,pathe,kitag,blue cinema,arena cinemas,cineplexx,ticketcorner,starticket,eventfrog,eventbrite,see tickets,seetickets,petzi,konzert,opernhaus,schauspielhaus,hallenbad,freibad,schwimmbad,thermalbad,alpamare,wellness,seilbahn,bergbahn,skilift,zoo,tierpark,bowling,minigolf,kletterhalle,kletterzentrum,boulder,europa-park,europapark,playstation,nintendo,epic games,blizzard,swisslos,loterie romande,bibliothek',
  reisen: 'revolut,hotel,hostel,jugendherberge,camping,airbnb,booking.com,expedia,ebookers,agoda,trivago,hotelplan,kuoni,tui,interrail,eurostar,flixbus,swiss international,swiss air lines,swiss.com,edelweiss air,helvetic airways,easyjet,ryanair,lufthansa,eurowings,wizz air,klm,air france,british airways,austrian airlines,motel,ibis hotel,novotel,hilton,marriott,radisson,b&b hotel,ferienwohnung,reisebüro,globetrotter,getyourguide,tripadvisor,trip.com,trainline,omio,blablacar,sncf,deutsche bahn,db vertrieb,db fernverkehr,trenitalia,renfe,öbb,oebb,eurail,vueling,iberia,turkish airlines,emirates,qatar airways,duty free,dufry,rentalcars,europcar,sixt,hertz rent,avis rent',
  einkauf: 'digitec,galaxus,amazon,zalando,ikea,manor,h&m,jumbo,interdiscount,media markt,brack,decathlon,ochsner,zara,coop city,globus,jelmoli,loeb ag,otto\'s,ottos,landi,coop bau,bauhaus,hornbach,obi,do it + garden,bau+hobby,micasa,melectronics,sportxx,interio,möbel pfister,pfister ag,conforama,xxxlutz,möbel,livique,lipo,jysk,maisons du monde,flying tiger,muji,uniqlo,c&a,pkz,we fashion,tally weijl,mango,bershka,pull & bear,pull&bear,stradivarius,massimo dutti,new yorker,snipes,foot locker,dosenbach,bata,intersport,sport 2000,transa,bächli bergsport,mammut,nike,adidas,import parfumerie,parfümerie,marionnaud,sephora,the body shop,lush,rituals,orell füssli,orell fuessli,ex libris,exlibris,weltbild,franz carl weber,smyths,lego,apple store,microspot,conrad electronic,steg electronics,fust,nettoshop,ricardo.ch,tutti.ch,anibis,aliexpress,temu,shein,ebay,etsy,asos,about you,aboutyou,bestsecret,best secret,vinted,blumen,fleurop,papeterie,office world,zooplus,qualipet,fressnapf,brockenhaus,brockenstube,swarovski,nespresso,la redoute,die post,post ch,postfiliale',
  bargeld: 'bancomat,bargeldbezug,barbezug,geldautomat',
  gebuehren: 'kontoführung,kontoführungsgebühr,gebühr,gebühren,kartengebühr,jahresgebühr,depotgebühr,sollzins',
  person: 'coiffeur,coiffure,friseur,barbershop,barber shop,hairstyling,kosmetikstudio,nagelstudio,gidor,textilreinigung',
  anlegen: 'anlagekonto,kontoübertrag anlagekonto,anlagesparplan,fondssparplan,fondskauf,wertschriftenkauf,raiffeisen rio,swissquote,saxo bank,true wealth,truewealth,selma finance,findependent,inyova,degiro,interactive brokers',
  pruefung: 'sparen anwaltsprüfung,sparen für die anwaltsprüfung,sparplan anwaltsprüfung,sparkonto anwaltsprüfung',
  umbuchung: 'kontoübertrag,eigenübertrag,übertrag eigenes konto',
};
const WORDS = Object.entries(START_WORDS).flatMap(([c, l]) => l.split(',').map(w => ({ w, c })));
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

const DATA_V = 16;                                        // 7: Reisen, 8: Referenzzeitraum, 9: Oberkategorien, 10: Privat & TWINT, 11: Sparplan mit Abschnitten, 12: Regeln mit Aufteilung, 13: Regeln nur für Eingänge, 14: Beginn der Planung, 15: Planung folgt dem Vorjahr, 16: Buchungen aus Bankmails
const uid = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join('');
/* Kurze Prüfsumme eines Textes */
function textHash(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
/* Die Kennung einer Buchung folgt aus ihrem Inhalt: Derselbe Auszug auf zwei Geräten ergibt dieselben Buchungen. */
function addTx(list, incoming) {
  const ids = new Set(list.map(t => t.id));
  for (const t of incoming) {
    const base = `${t.d}|${t.a}|${textHash(t.t.toLowerCase())}|`; let n = 0;
    while (ids.has(base + n)) n++;
    ids.add(base + n); list.push({ id: base + n, d: t.d, t: t.t, a: t.a, ...(t.c ? { c: t.c } : {}), i: t.i || '' });
  }
  return list;
}
/* «Reisen» und «Geld anlegen» kamen mit Fassung 4 dazu, «Abonnements» mit Fassung 5, «Sparen für die Anwaltsprüfung» mit Fassung 6, die Oberkategorien und die Unterkategorien von «Mobilität» mit Fassung 9, «Privat & TWINT» mit Fassung 10. Wer schon eine eigene Kategorie mit diesem Namen hat, behält sie. */
const TOPS = ['fix', 'essen', 'verkehr', 'person'], SUBS = ['mittag', 'oev', 'auto', 'arbeitsweg', 'privat'];
const NEW_CATS = ['reisen', 'anlegen', 'abos', 'pruefung', ...TOPS, ...SUBS].map(id => { const [, n, k] = START_CATS.find(c => c[0] === id); return { id, n, k, b: 0 }; });
const ALIAS = { abos: ['abos', 'abo', 'abonnemente'], oev: ['oev', 'öffentlicher verkehr'], auto: ['auto', 'taxi'], mittag: ['mittagessen'] };
function ownCat(cats, id) {
  const d = NEW_CATS.find(c => c.id === id), same = cats.find(c => c.id === id);
  if (same || !d || TOPS.includes(id)) return same;
  return cats.find(c => (SUBS.includes(id) ? c.k === 'aus' && !c.top : c.k !== 'ein') && [d.n.toLowerCase(), ...(ALIAS[id] || [])].includes(c.n.trim().toLowerCase()));
}
function withNewCats(cats, v) { const all = withOldCats(cats, v); return v < 9 ? withTops(all) : v < 10 ? withPrivat(all) : all; }
function withPrivat(cats) {
  if (ownCat(cats, 'privat')) return cats;
  const out = [...cats]; out.splice(out.findIndex(c => c.id === OPEN), 0, { ...NEW_CATS.find(c => c.id === 'privat'), ...(cats.some(c => c.id === 'person' && c.top) ? { p: 'person' } : {}) });
  return out;
}
/* Umstieg auf Fassung 9: Die Startkategorien erhalten ihre Oberkategorie, eigene bleiben ohne, bis man sie selbst einordnet. */
function withTops(cats) {
  const out = cats.map(c => c.id === 'verkehr' && c.n === 'Verkehr' ? { ...c, n: 'Mobilität' } : { ...c });
  for (const id of [...TOPS, ...SUBS]) if (!ownCat(out, id)) out.splice(out.findIndex(c => c.id === OPEN), 0, { ...NEW_CATS.find(c => c.id === id) });
  for (const [id, , , p] of START_CATS) { const c = p && ownCat(out, id); if (!c || c.k !== 'aus') continue; if (p === true) c.top = true; else c.p = p; }
  return out;
}
function withOldCats(cats, v) {
  const out = [...cats], put = (id, at) => { if (!ownCat(cats, id)) out.splice(at < 0 ? out.length : at, 0, { ...NEW_CATS.find(c => c.id === id) }); };
  const open = out.findIndex(c => c.id === OPEN), tel = out.findIndex(c => c.id === 'telekom');
  if (v < 5) put('abos', tel < 0 ? open : tel + 1);
  if (v < 6) { const a = out.findIndex(c => c.id === 'anlegen'); put('pruefung', a < 0 ? out.findIndex(c => c.id === 'umbuchung') : a + 1); }
  if (v >= 4) return out;
  const i = out.findIndex(c => c.id === 'freizeit');
  put('reisen', i < 0 ? out.findIndex(c => c.id === OPEN) : i + 1); put('anlegen', out.findIndex(c => c.id === 'umbuchung'));
  const own = ownCat(cats, 'anlegen');                    // selbst angelegtes «Geld anlegen» zählt ab jetzt auch nicht mehr als Ausgabe
  return out.map(c => c === own ? { ...c, k: 'anlage' } : c);
}
function emptyState() {
  return { v: DATA_V, tx: [], rules: [], imports: [], plans: {}, worth: {}, trips: [], home: {}, cats: START_CATS.map(([id, n, k, p]) => ({ id, n, k, b: 0, ...(p === true ? { top: true } : p ? { p } : {}) })) };
}

/* ---------- Ober- und Unterkategorien ----------
   Eine Ausgabenkategorie mit top ist eine Oberkategorie, p nennt die Oberkategorie einer Unterkategorie. Ohne beides ist sie noch nicht eingeordnet.
   Direkt auf eine Oberkategorie gebucht wird nur, was in keine Unterkategorie passt («allgemein»). «Reisen» hat keine Unterkategorien, weil die Reisen damit rechnen. */
const rankOf = c => { const at = id => START_CATS.findIndex(z => z[0] === id), i = at(c.id); return i >= 0 ? i : at('reisen') - 0.5; };
const byRank = list => [...list].sort((a, b) => rankOf(a) - rankOf(b));
const topsOf = s => byRank(s.cats.filter(c => c.top));
const kidsOf = (s, c) => c.top ? byRank(s.cats.filter(z => z.p === c.id)) : [];
const looseOf = s => s.cats.filter(c => c.k === 'aus' && !c.top && !c.p && c.id !== OPEN);
const parentOf = (s, c) => c.p && s.cats.find(z => z.id === c.p);
const canHold = (s, c) => c.top && c !== travelCat(s);    // kann Unterkategorien haben
/* Ungültige Zuordnungen fallen weg, zum Beispiel wenn die Oberkategorie auf einem anderen Gerät entfernt wurde */
function cleanTops(cats) {
  for (const c of cats) if (c.k !== 'aus' || c.id === OPEN) delete c.top;
  const trip = ownCat(cats, 'reisen');
  for (const c of cats) if (c.p !== undefined && (c.k !== 'aus' || c.id === OPEN || c.top || c === trip || !cats.some(z => z.id === c.p && z.top && z !== trip))) delete c.p;
  return cats;
}
/* Budgets auf beiden Ebenen, ohne doppelt zu zählen. get(c) = Betrag, der bei der Kategorie selbst steht.
   Monatsbudget: Der Betrag der Oberkategorie gilt für alles zusammen, mindestens aber die Summe der Unterkategorien.
   Planung (add): Jeder Posten zählt für sich, ein Posten auf der Oberkategorie kommt also zu denen der Unterkategorien dazu.
   rest = was bei der Oberkategorie für alles ohne eigenes Budget bleibt */
function limits(s, get, add) {
  const kids = c => kidsOf(s, c).reduce((n, z) => n + get(z), 0);
  return { get, kids, rest: c => add ? get(c) : c.top ? Math.max(0, get(c) - kids(c)) : get(c), total: c => add ? get(c) + kids(c) : Math.max(get(c), kids(c)) };
}

/* ---------- Zahlen und Daten (Beträge immer in ganzen Rappen) ---------- */
function money(r, plus) {
  const s = String(Math.abs(r)).padStart(3, '0');
  return (r < 0 ? '−' : plus && r > 0 ? '+' : '') + s.slice(0, -2).replace(/\B(?=(\d{3})+$)/g, "'") + '.' + s.slice(-2);
}
function parseAmount(raw) {
  let s = String(raw ?? '').replace(/[\s\u00a0\u202f'’‘`´]/g, '').replace(/[−–]/g, '-').replace(/CHF|EUR|USD|Fr\.?/gi, '');
  if (!s) return null;
  let sign = 1;
  if (/^[+-]/.test(s)) { if (s[0] === '-') sign = -1; s = s.slice(1); }
  else if (/[+-]$/.test(s)) { if (s.endsWith('-')) sign = -1; s = s.slice(0, -1); }
  const lastDot = s.lastIndexOf('.'), lastComma = s.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    const [dec, tho] = lastDot > lastComma ? ['.', ','] : [',', '.'];
    s = s.split(tho).join('').replace(dec, '.');
  } else s = s.replace(',', '.');
  const m = /^(\d+)(?:\.(\d{0,2})0*)?$/.exec(s);          // drei echte Nachkommastellen wären mehrdeutig
  if (!m) return null;
  return sign * (Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0'))) || 0;
}
function parseDate(raw) {
  const s = String(raw ?? '').trim();
  let y, m, d, x;
  if ((x = /^(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/.exec(s))) [, y, m, d] = x;
  else if ((x = /^(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})(?!\d)/.exec(s))) { [, d, m, y] = x; if (y.length === 2) y = '20' + y; }
  else return null;
  const t = new Date(Date.UTC(+y, m - 1, +d));
  if (t.getUTCMonth() !== m - 1 || t.getUTCDate() !== +d) return null;
  return t.toISOString().slice(0, 10);
}
const showDate = d => d.slice(8) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4);
const showMonth = m => MONTHS[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
function shiftMonth(m, n) {
  const i = +m.slice(0, 4) * 12 + +m.slice(5) - 1 + n;
  return String(Math.floor(i / 12)).padStart(4, '0') + '-' + String(i % 12 + 1).padStart(2, '0');
}
const thisMonth = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0'); };

/* ---------- Kontoauszug lesen ---------- */
function decode(buf) {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); }
  catch { return new TextDecoder('windows-1252').decode(b); }
}
function splitCsv(text, sep) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c !== '"') f += c;
      else if (text[i + 1] === '"') { f += '"'; i++; }
      else q = false;
    } else if (c === '"' && f === '') q = true;
    else if (c === sep) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
const COLS = {
  date: ['datum', 'booked at', 'buchungsdatum', 'buchung', 'date', 'data', 'valuta', 'valuta date', 'valutadatum'],
  text: ['details', 'text', 'buchungstext', 'beschreibung', 'mitteilung', 'avisierungstext', 'détails', 'texte', 'dettagli', 'testo'],
  amount: ['betrag in chf', 'credit/debit amount', 'betrag chf', 'betrag', 'amount', 'montant en chf', 'montant', 'importo in chf', 'importo'],
  debit: ['belastung', 'belastung chf', 'belastung in chf', 'lastschrift', 'lastschrift in chf', 'soll', 'debit'],
  credit: ['gutschrift', 'gutschrift chf', 'gutschrift in chf', 'haben', 'credit'],
};
function findCols(cells) {
  const names = cells.map(c => c.replace(/^\ufeff/, '').trim().toLowerCase().replace(/\s+/g, ' '));
  const map = {};
  for (const [k, list] of Object.entries(COLS)) {
    const hit = list.find(a => names.includes(a));
    map[k] = hit ? names.indexOf(hit) : -1;
  }
  if (map.amount >= 0) map.debit = map.credit = -1;
  map.ok = map.date >= 0 && map.text >= 0 && (map.amount >= 0 || (map.debit >= 0 && map.credit >= 0));
  return map;
}
function openCsv(text) {
  text = text.replace(/^\ufeff/, '').replace(/^sep=.\r?\n/i, '');
  let best = null;
  for (const sep of [';', ',', '\t', '|']) {
    const rows = splitCsv(text, sep);
    for (let i = 0; i < Math.min(rows.length, 30); i++) {
      const map = findCols(rows[i]);
      if (map.ok) return { rows, head: i, map };
    }
    const width = Math.max(0, ...rows.slice(0, 50).map(r => r.length));
    if (!best || width > best.width) best = { width, rows };
  }
  if (!best || best.width < 2) throw new Error('In dieser Datei wurde keine Tabelle gefunden.');
  const head = best.rows.findIndex(r => r.length === best.width);
  return { rows: best.rows, head, map: findCols(best.rows[head]) };
}
const many = (n, one, more) => n + ' ' + (n === 1 ? one : more);
const tidy = s => String(s ?? '').replace(/\s+/g, ' ').trim();
function readCsv({ rows, head, map }) {
  const out = [], bad = []; let zero = 0;
  const names = rows[head].map(c => tidy(c).toLowerCase());
  const cur = names.findIndex(n => ['währung', 'waehrung', 'currency', 'monnaie', 'valuta/währung'].includes(n));
  const inChf = map.amount >= 0 && /chf/.test(names[map.amount]);
  const plain = names.findIndex(n => n === 'betrag');
  let last = null;
  for (let i = head + 1; i < rows.length; i++) {
    const r = rows[i], at = k => map[k] >= 0 ? r[map[k]] ?? '' : '';
    const d = parseDate(at('date')), t = tidy(at('text'));
    if (!tidy(at('date'))) { if (last && t) last.t += ' ' + t; continue; }   // Zusatzzeile zur Buchung darüber
    let a;
    if (map.amount >= 0) {
      a = parseAmount(at('amount'));
      const isChf = cur < 0 || /^(chf)?$/i.test(tidy(r[cur]));
      if (inChf && a === null && !tidy(at('amount')) && isChf && plain >= 0) a = parseAmount(r[plain]);
      if (!inChf && !isChf) a = null;                                          // Fremdwährung ohne CHF-Betrag
    } else {
      const de = tidy(at('debit')) ? parseAmount(at('debit')) : 0, cr = tidy(at('credit')) ? parseAmount(at('credit')) : 0;
      a = de === null || cr === null || (!tidy(at('debit')) && !tidy(at('credit'))) ? null : Math.abs(cr) - Math.abs(de);
    }
    last = { d, t, a };
    if (!d || a === null) bad.push({ line: i + 1, cells: r.join(' | ') });
    else if (a === 0) zero++;
    else out.push(last);
  }
  return { tx: out, bad, zero };
}
function readCamt(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Die XML-Datei ist beschädigt oder unvollständig.');
  const all = (n, name) => [...n.getElementsByTagNameNS('*', name)];
  const kid = (n, name) => n && [...n.children].find(c => c.localName === name);
  if (all(doc, 'BkToCstmrDbtCdtNtfctn').length) throw new Error('Das ist eine CAMT.054-Datei (nur einzelne Anzeigen). Bitte CAMT.053 (Kontoauszug) herunterladen.');
  if (!all(doc, 'BkToCstmrStmt').length && !all(doc, 'BkToCstmrAcctRpt').length) throw new Error('Diese XML-Datei ist kein Kontoauszug im Format CAMT.053.');
  const out = [], bad = []; let zero = 0, pending = 0;
  all(doc, 'Ntry').forEach((n, i) => {
    const sts = kid(n, 'Sts');
    if (sts && tidy(sts.textContent) === 'PDNG') { pending++; return; }
    const amt = kid(n, 'Amt'), dir = tidy(kid(n, 'CdtDbtInd')?.textContent);
    const day = kid(n, 'BookgDt') || kid(n, 'ValDt');
    const d = parseDate(tidy(day?.textContent)), raw = parseAmount(amt?.textContent);
    const ccy = amt?.getAttribute('Ccy') || 'CHF';
    const parts = [tidy(kid(n, 'AddtlNtryInf')?.textContent)];
    const det = all(n, 'TxDtls');
    for (const x of det.slice(0, 5)) {
      const side = all(x, dir === 'DBIT' ? 'Cdtr' : 'Dbtr')[0];
      parts.push(tidy(side && all(side, 'Nm')[0]?.textContent), ...all(x, 'Ustrd').map(u => tidy(u.textContent)), tidy(kid(x, 'AddtlTxInf')?.textContent));
    }
    const t = [...new Set(parts.filter(Boolean))].join(' ');
    if (!d || raw === null || ccy !== 'CHF' || !['CRDT', 'DBIT'].includes(dir)) bad.push({ line: i + 1, cells: [tidy(day?.textContent), ccy, tidy(amt?.textContent), t].join(' | ') });
    else if (raw === 0) zero++;
    else out.push({ d, t, a: dir === 'DBIT' ? -raw : raw });
  });
  /* Kontrolle: Anfangssaldo + Buchungen = Schlusssaldo */
  let balance = null;
  for (const st of [...all(doc, 'Stmt'), ...all(doc, 'Rpt')]) {
    const bal = code => {
      const b = all(st, 'Bal').find(x => tidy(all(x, 'Cd')[0]?.textContent) === code), a = b && parseAmount(kid(b, 'Amt')?.textContent);
      return b && a !== null ? a * (tidy(kid(b, 'CdtDbtInd')?.textContent) === 'DBIT' ? -1 : 1) : null;
    };
    const from = bal('OPBD') ?? bal('PRCD'), to = bal('CLBD');
    if (from === null || to === null) continue;
    const sum = all(st, 'Ntry').reduce((n, e) => tidy(kid(e, 'Sts')?.textContent) === 'PDNG' ? n : n + (parseAmount(kid(e, 'Amt')?.textContent) || 0) * (tidy(kid(e, 'CdtDbtInd')?.textContent) === 'DBIT' ? -1 : 1), 0);
    balance = balance !== false && from + sum === to;
  }
  return { tx: out, bad, zero, pending, balance };
}
const txKey = t => t.d + '|' + t.a + '|' + t.t.toLowerCase();
const words = t => new Set(t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2));
function likeness(a, b) { const x = words(a), y = words(b); let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.max(1, Math.min(x.size, y.size)); }
/* Zu jeder Buchung aus b höchstens eine aus a mit gleichem Datum und Betrag, die ähnlichsten Texte zuerst */
function pairUp(a, b) {
  const by = new Map(), out = [], used = new Set();
  for (const t of a) { const k = t.d + '|' + t.a; if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
  const all = b.flatMap(neu => (by.get(neu.d + '|' + neu.a) || []).map(old => ({ old, neu, like: likeness(old.t, neu.t) }))).sort((x, y) => y.like - x.like);
  for (const { old, neu } of all) if (!used.has(old) && !used.has(neu)) { used.add(old).add(neu); out.push({ old, neu }); }
  return out;
}
/* Neu ist, was im Auszug öfter vorkommt als schon gespeichert. So bleiben zwei echte, gleiche Käufe am selben Tag erhalten.
   doubt: gleiches Datum und gleicher Betrag, aber anderer Text, zum Beispiel derselbe Zeitraum einmal als XML und einmal als CSV. */
function onlyNew(existing, incoming) {
  existing = existing.filter(t => !fromMail(t));           // Buchungen aus Mails gleicht danach settleMail ab
  const have = new Map(), rest = []; let known = 0;
  for (const t of existing) { const k = txKey(t); if (!have.has(k)) have.set(k, []); have.get(k).push(t); }
  for (const t of incoming) if (have.get(txKey(t))?.pop()) known++; else rest.push(t);
  const doubt = pairUp([...have.values()].flat(), rest), out = new Set(doubt.map(p => p.neu));
  return { fresh: rest.filter(t => !out.has(t)), known, doubt };
}
/* Derselbe Zeitraum auf zwei Geräten in verschiedenen Formaten importiert: Das zeigt sich erst nach dem Abgleich.
   Ein Auszug, der mitten im Tag endet, betrifft nur einen Tag. Deshalb zählt es erst ab zwei Tagen als doppelt. */
function findDoubles(s, okay = []) {
  const by = new Map(), sets = new Map();
  for (const t of s.tx) if (!fromMail(t)) { const k = t.d + '|' + t.a; if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
  for (const g of by.values()) {
    const ids = [...new Set(g.map(t => t.i))].sort();
    for (let x = 0; x < ids.length; x++) for (let y = x + 1; y < ids.length; y++) {
      const k = ids[x] + ' ' + ids[y], texts = i => g.filter(t => t.i === ids[i]), a = texts(x), b = texts(y);
      if (okay.includes(k)) continue;
      const pairs = pairUp(a.filter(t => !b.some(z => txKey(z) === txKey(t))), b.filter(t => !a.some(z => txKey(z) === txKey(t))));
      if (pairs.length) sets.set(k, [...sets.get(k) || [], ...pairs]);
    }
  }
  return [...sets].filter(([, p]) => new Set(p.map(z => z.old.d)).size > 1).map(([k, pairs]) => ({ k, pairs }));
}
/* Kategorie von Hand, Reise und Mail gehen auf die behaltene Buchung über */
function handOver(s, drop, keep) {
  if (drop.c && !keep.c) keep.c = drop.c;
  if (drop.m && !keep.m) keep.m = drop.m;
  for (const t of s.trips) if (drop.id in t.tx) { t.tx[keep.id] ??= t.tx[drop.id]; delete t.tx[drop.id]; }
}
/* Behalten wird der grössere Import. Eine von Hand gewählte Kategorie geht auf die behaltene Buchung über. */
function dropDoubles(s, sets) {
  const n = new Map(), gone = new Set(); for (const t of s.tx) n.set(t.i, (n.get(t.i) || 0) + 1);
  for (const { pairs } of sets) for (const { old, neu } of pairs) {
    if (gone.has(old) || gone.has(neu)) continue;
    const [keep, drop] = n.get(neu.i) > n.get(old.i) ? [neu, old] : [old, neu];
    handOver(s, drop, keep); gone.add(drop);
  }
  s.tx = s.tx.filter(t => !gone.has(t)); return gone.size;
}

/* ---------- Buchungen aus Bankmails ----------
   m = Kennung der Mail, i = 'mail': bisher nur aus der Mail bekannt, 'mail-ok': fehlt im Auszug und wurde bewusst behalten.
   Der Kontoauszug geht vor: Steht die Buchung darin, übernimmt sie die Kennung, und die Buchung aus der Mail fällt weg. So zählt jede Mail genau einmal, egal was zuerst da ist. */
const fromMail = t => t.i === 'mail' || t.i === 'mail-ok';
const mailTx = ({ d, t, a, m }) => ({ id: 'mail|' + m, d, t, a, i: 'mail', m });
/* Nur der bekannte Aufbau wird gelesen. Alles andere ergibt null und wird als «nicht erkannt» gezeigt statt geraten. */
function readMail(text) {
  const lines = String(text).replace(/[*\r]/g, '').split('\n').map(tidy), all = lines.join('\n');
  const one = re => { const l = [...all.matchAll(re)]; return l.length === 1 ? l[0][1] : null; };
  const flow = all.replace(/\n/g, ' '), out = /wurde am [\d.]+ eine Belastung ausgelöst/.test(flow), inn = /ist am [\d.]+ eine Gutschrift eingetroffen/.test(flow);
  if (out === inn) return null;
  const d = parseDate(one(/^Buchungsdatum: *(\S+)$/gm)), a = parseAmount(one(/^Betrag: *([\d.,'’]+) CHF$/gm)), from = lines.indexOf('Buchung:');
  if (!d || !a || a < 0 || from < 0) return null;
  const end = lines.findIndex((l, i) => i > from && /^Freundliche Grüsse/.test(l)), body = lines.slice(from + 1, end < 0 ? undefined : end).filter(Boolean);
  if (body.at(-1) === 'Keine') body.pop();                 // leere Mitteilung
  const t = tidy(body.filter(l => !/^-[\s,]*$/.test(l)).join(' ')).replace(/ ,/g, ',');      // «- ,»: Gegenpartei ohne Name und Ort
  return t ? { d, t, a: out ? -a : a } : null;
}
/* Zeitpunkt des Einkaufs, wie ihn Kartenzahlungen im Text nennen */
function stampOf(t) { const x = /(?<!\d)(\d\d?)\.(\d\d?)\.(\d{4}),? *(\d\d?):(\d\d)/.exec(t); return x && x.slice(1).map(Number).join('.'); }
/* Wie gut eine Buchung aus dem Auszug zu einer Mail passt, 0 = gar nicht */
function mailFit(mail, t) {
  const gap = Math.abs(dayGap(mail.d, t.d)); if (mail.a !== t.a || gap > 7) return 0;
  const p = stampOf(mail.t), q = stampOf(t.t), like = likeness(mail.t, t.t);
  if (p && q) return p === q ? 4 + like : 0;
  return gap === 0 ? 2 + like : gap <= 4 && like >= 0.75 ? 1 + like - gap / 10 : 0;
}
/* Buchungen aus Mails mit denen aus dem Auszug zusammenführen. Ergibt, wie viele der Auszug bestätigt hat. */
function settleMail(s) {
  if (!s.tx.some(t => t.m)) return 0;
  const gone = new Set(), owner = new Map(); let n = 0;
  for (const t of [...s.tx].sort((x, y) => fromMail(x) - fromMail(y))) {       // dieselbe Mail auf zwei Geräten verarbeitet
    if (!t.m) continue;
    const o = owner.get(t.m); if (!o) { owner.set(t.m, t); continue; }
    if (fromMail(t)) { handOver(s, t, o); gone.add(t); } else delete t.m;
  }
  const by = new Map(); for (const t of s.tx) if (fromMail(t) && !gone.has(t)) by.set(t.a, [...by.get(t.a) || [], t]);
  const all = s.tx.flatMap(t => fromMail(t) || t.m ? [] : (by.get(t.a) || []).map(mail => ({ mail, t, fit: mailFit(mail, t) }))).filter(x => x.fit)
    .sort((x, y) => y.fit - x.fit || (x.mail.id < y.mail.id ? -1 : x.mail.id > y.mail.id ? 1 : x.t.id < y.t.id ? -1 : 1));
  for (const { mail, t } of all) if (!gone.has(mail) && !t.m) { handOver(s, mail, t); gone.add(mail); n++; }
  if (gone.size) s.tx = s.tx.filter(t => !gone.has(t));
  return n;
}
/* Aus einer Mail, aber nicht im Auszug, obwohl er diesen Tag abdeckt. Buchungen am Rand eines Auszugs können später noch kommen. */
function unconfirmed(s) {
  const list = s.tx.filter(t => t.i === 'mail'); if (!list.length) return [];
  const span = new Map(); for (const t of s.tx) if (!fromMail(t)) { const x = span.get(t.i) || [t.d, t.d]; span.set(t.i, [t.d < x[0] ? t.d : x[0], t.d > x[1] ? t.d : x[1]]); }
  return list.filter(t => [...span.values()].some(([a, b]) => a <= t.d && dayGap(t.d, b) > 4));
}
/* Import rückgängig: Was auch aus einer Mail bekannt ist, bleibt als Buchung aus der Mail. */
function undoImport(s, id) {
  const back = [];
  for (const t of s.tx) if (t.i === id && t.m) { const b = mailTx(t); handOver(s, t, b); back.push(b); }
  const n = s.tx.filter(t => t.i === id).length - back.length;
  s.tx = [...s.tx.filter(t => t.i !== id), ...back]; s.imports = s.imports.filter(z => z.id !== id); return n;
}

/* ---------- Kategorien ---------- */
const reCache = new Map();
/* «Bäckerei», «BAECKEREI» und «Backerei» sollen gleich gelten: Kartentexte kommen oft ohne Umlaute und Akzente. Beide Seiten werden gleich vereinfacht. */
const flats = new Map();
function flat(s) {
  let f = flats.get(s);
  if (f === undefined) { if (flats.size > 60000) flats.clear(); flats.set(s, f = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/([aou])e/g, '$1')); }
  return f;
}
function hasWord(text, w) {
  let re = reCache.get(w);
  if (!re) {
    const e = flat(w.toLowerCase()).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    re = new RegExp('(^|[^\\p{L}\\p{N}])' + e + (w.length <= 5 ? '(?![\\p{L}\\p{N}])' : ''), 'u');
    reCache.set(w, re);
  }
  return re.test(flat(text));
}
/* Welche bekannten Namen in einem Text stehen, ändert sich nie. Gemerkt, weil jede Ansicht alle Buchungen durchgeht. */
const wordHits = new Map();
/* Bekannte Namen nach ihren ersten zwei Zeichen: Geprüft wird nur, was an einem Wortanfang im Text überhaupt passen kann. */
let wordHeads = null;
function wordsIn(low) {
  if (!wordHeads) { wordHeads = new Map(); WORDS.forEach((x, i) => { const h = flat(x.w).slice(0, 2); wordHeads.get(h)?.push(i) || wordHeads.set(h, [i]); }); }
  const f = flat(low), heads = new Set();
  for (let i = 0; i < f.length; i++) if (!i || !/[\p{L}\p{N}]/u.test(f[i - 1])) heads.add(f.slice(i, i + 2));
  return [...heads].flatMap(h => wordHeads.get(h) || []).sort((a, b) => a - b).map(i => WORDS[i]).filter(x => hasWord(low, x.w));
}
function knownWords(low) {
  let l = wordHits.get(low);
  if (!l) { if (wordHits.size > 30000) wordHits.clear(); wordHits.set(low, l = wordsIn(low)); }
  return l;
}
/* Eine Regel mit d = 'in' gilt nur für Eingänge und geht dort einer gleich langen Regel für alles vor. So kann dieselbe Person Lohn zahlen und Geld für das Essen bekommen. */
const ruleKey = r => r.w + (r.d ? '|' + r.d : '');
/* Reihenfolge: von Hand gewählt, eigene Regeln, bekannte Namen, Regeln von Claude (ki), dann das Verzeichnis und zuletzt, ob die Zahlung privat aussieht. Was weiter hinten steht, füllt nur Lücken und überschreibt nie etwas. */
function ruleOf(s, t, get) {
  const low = t.t.toLowerCase(), best = list => list.filter(r => get(r.c)).sort((a, b) => b.w.length - a.w.length || (b.d ? 1 : 0) - (a.d ? 1 : 0))[0], own = ki => best(s.rules.filter(r => !!r.ki === ki && (!r.d || t.a > 0) && hasWord(low, r.w)));
  if (personOf(t.t)?.phone) return own(false);             // mit Telefonnummer ist es eine Person, auch wenn sie wie ein Laden heisst
  const known = knownWords(low);
  return own(false) || (t.a > 0 && best(known.filter(x => x.c === 'lohn'))) || best(t.a > 0 ? known : known.filter(x => x.c !== 'lohn')) || own(true) || (t.a < 0 && best([{ w: '', c: dirCat(t.t) }]));
}
const catGet = s => id => s.cats.find(c => c.id === id) || ownCat(s.cats, id);
function catOf(s, t) {
  const get = catGet(s);
  if (t.c && get(t.c)) return get(t.c);
  const r = ruleOf(s, t, get);
  return (r && get(r.c)) || (isPrivate(t) && get('privat')) || (t.a > 0 && get('ein')) || get(OPEN);
}
/* ---------- Aufteilung auf mehrere Kategorien ----------
   Eine Regel mit s = [[Kategorie, Prozent], ...] teilt jede passende Buchung auf, auch Rückzahlungen. c ist die Kategorie mit dem grössten Anteil. Eine von Hand gewählte Kategorie geht vor.
   Die Buchungen selbst bleiben ganz. Gerechnet wird mit booked(s): Dort stehen statt einer aufgeteilten Buchung ihre Teile, je mit eigener Kategorie und Verweis (of) auf das Original. */
const mainShare = l => l.reduce((a, b) => b[1] > a[1] ? b : a)[0];
/* Fehlt eine Kategorie, geht ihr Anteil an «Privat & TWINT». Bleibt nur eine übrig, ist es eine gewöhnliche Regel. */
function cleanRule(cats, r) {
  if (!r.s) return r;
  const spare = (ownCat(cats, 'privat') || cats.find(c => c.id === OPEN)).id, by = new Map();
  for (const [c, n] of r.s) { const id = cats.some(z => z.id === c && z.k === 'aus') ? c : spare; by.set(id, (by.get(id) || 0) + n); }
  const l = [...by]; return { w: r.w, c: mainShare(l), ...(r.ki ? { ki: true } : {}), ...(l.length > 1 ? { s: l } : {}) };
}
const readShares = l => Array.isArray(l) && l.length > 1 && l.every(x => Array.isArray(x) && typeof x[0] === 'string' && Number.isInteger(x[1]) && x[1] > 0) && l.reduce((n, x) => n + x[1], 0) === 100 ? l.map(([c, n]) => [c, n]) : null;
function sharesOf(s, t) {
  if (!s.rules.some(r => r.s)) return null;
  const get = catGet(s); return t.c && get(t.c) ? null : ruleOf(s, t, get)?.s || null;
}
/* Auf den Rappen genau: Die Teile ergeben zusammen immer den ganzen Betrag, eine Rückzahlung hebt eine gleich hohe Zahlung in jeder Kategorie auf. */
function splitAmount(a, l) {
  const all = Math.abs(a), to = n => Math.round(all * n / 100); let run = 0;
  return l.map(([c, n]) => { const from = to(run); run += n; return [c, Math.sign(a) * (to(run) - from)]; });
}
const partMemo = new WeakMap();                           // gleiche Teile bei jedem Aufruf, weil Reisen und Rückblick sich Buchungen merken
function partsOf(s, t) {
  const l = sharesOf(s, t); if (!l) return [t];
  const key = JSON.stringify(l), old = partMemo.get(t); if (old?.key === key) return old.parts;
  const parts = splitAmount(t.a, l).filter(x => x[1]).map(([c, a]) => ({ id: t.id, d: t.d, t: t.t, a, c, i: t.i, of: t }));
  partMemo.set(t, { key, parts }); return parts;
}
const booked = s => s.rules.some(r => r.s) ? s.tx.flatMap(t => partsOf(s, t)) : s.tx;
const byClaude = (s, t) => { if (!s.rules.some(r => r.ki)) return false; const get = catGet(s); return !(t.c && get(t.c)) && !!ruleOf(s, t, get)?.ki; };
/* inn, out, inv und rest folgen genau den Buchungen. by enthält zusätzlich, was die Reisen zwischen den Kategorien verschieben:
   est = geschätzter Alltag je Kategorie, minus = so viel weniger zählt bei «Reisen», shift = Unterschied zu out, wenn eine Reise in einem anderen Monat bezahlt wurde */
function sums(s, month, trips = tripInfo(s)) {
  const by = new Map(s.cats.map(c => [c.id, 0])); let inn = 0, out = 0, inv = 0, open = 0, n = 0;
  for (const t of booked(s)) if (t.d.startsWith(month)) {
    const c = catOf(s, t); n++;
    by.set(c.id, by.get(c.id) + t.a);
    if (c.k === 'ein') inn += t.a; else if (c.k === 'aus') out -= t.a; else if (c.k === 'anlage') inv -= t.a;
    if (c.id === OPEN) open++;
  }
  const est = new Map(); let minus = 0, shift = 0;
  for (const m of trips?.moves || []) if (m.d.startsWith(month)) { by.set(m.c, by.get(m.c) + m.a); shift -= m.a; if (m.c === trips.cat.id) minus += m.a; else est.set(m.c, (est.get(m.c) || 0) - m.a); }
  return { by, inn, out, inv, open, n, rest: inn - out - inv, est, minus, shift };
}
const FILLER = /^(einkauf|kartenzahlung|zahlung|debitkarte|kreditkarte|karte|e-banking|auftrag|dauerauftrag|gutschrift|belastung|lastschrift|vergütung|twint|maestro|visa|mastercard|debit|zu|gunsten|an|von|vom|nr\.?|chf|mobile|ebill|online|ag|gmbh|sa)$/i;
function guessWord(text) {
  const who = personOf(text)?.w; if (who) return who;
  const name = merchantName(text).split(' ').slice(0, 2).join(' '); if (name) return name;
  const words = [];
  for (const w of text.split(/[\s,;]+/)) {
    if (/\d/.test(w) || FILLER.test(w) || !/\p{L}/u.test(w)) { if (words.length) break; continue; }
    words.push(w); if (words.length === 2) break;
  }
  return words.join(' ');
}

/* ---------- Vermögen: von Hand eingetragene Stände, seither mit den Buchungen fortgeschrieben ---------- */
const today = () => thisMonth() + '-' + String(new Date().getDate()).padStart(2, '0');
function worthNow(s) {
  const kind = t => catOf(s, t).k, one = (w, f) => { if (!w) return null; const since = s.tx.filter(t => t.d > w.d).reduce((n, t) => n + f(t), 0); return { ...w, since, now: w.a + since }; };
  return { bank: one(s.worth.bank, t => t.a), inv: one(s.worth.inv, t => kind(t) === 'anlage' && catOf(s, t) !== examCat(s) ? -t.a : 0) };
}
const hasData = s => s.tx.length > 0 || Object.keys(s.plans).length > 0 || Object.keys(s.worth).length > 0 || !!s.exam || s.trips.length > 0;

/* ---------- Jahresplanung ---------- */
const noTax = () => ({ a: 0, m: 1, s: 0 });   // Steuerrückstellung: pro Monat, ab Monat, schon zurückgelegt
const RHYTHM = [[1, 'jeden Monat'], [2, 'alle 2 Monate'], [3, 'alle 3 Monate'], [6, 'alle 6 Monate'], [12, 'einmal im Jahr']];
/* Betrag eines Postens im Monat m (1 bis 12). i.m = erster Monat, i.e = letzter Monat */
function due(i, m) {
  if (i.r === 12) return m === i.m ? i.a : 0;
  return m >= i.m && m <= i.e && (m - i.m) % i.r === 0 ? i.a : 0;
}
const yearSum = (i, from = 1, to = 12) => { let n = 0; for (let m = from; m <= to; m++) n += due(i, m); return n; };
/* Beginn der Planung: s.begin = erster geplanter Monat, fehlt er, zählt jedes Jahr ganz. Davor gibt es kein Budget, keine Rückstellung und keinen Sparplan.
   Kontostand und Rückstellung am Anfang (start, tax.s) gelten im ersten Jahr für den Beginn statt für den 1. Januar.
   planFrom = erster geplanter Monat eines Jahres, 13 = das ganze Jahr liegt davor. */
const BEGIN = '2027-03';                                  // kommt beim Umstieg auf Fassung 14 in bestehende Daten
const planFrom = (s, y) => !s.begin || y > s.begin.slice(0, 4) ? 1 : y < s.begin.slice(0, 4) ? 13 : +s.begin.slice(5);
/* Der Sparstart geht mit: Er liegt nie vor dem Beginn, und wer am Beginn zu sparen anfängt, bleibt dabei. */
function setBegin(s, m) {
  const e = s.exam, old = s.begin; if (m) s.begin = m; else delete s.begin;
  if (m && e && m < e.learn && (e.from < m || e.from === old)) e.from = m;
}
/* Posten, die nur vor dem Beginn fällig wären und deshalb nicht zählen */
/* Erster Monat ab from, in dem ein Posten fällig ist, auch wenn der Betrag noch fehlt */
const firstDue = (i, from) => { for (let m = from; m <= 12; m++) if (due({ ...i, a: 1 }, m)) return m; return 0; };
const planSkipped = (s, y) => s.plans[y].items.filter(i => i.id !== 'pruefung' && yearSum(i) > 0 && !yearSum(i, planFrom(s, y)));
const hasPlan = (s, y) => !!s.plans[y]?.items.some(i => i.a > 0);
/* Ein Jahr Monat für Monat ohne das Sparen für die Anwaltsprüfung. rate = Sparrate, die in diesem Monat vorgesehen ist */
function planBare(s, y) {
  const p = s.plans[y], first = planFrom(s, y), kind = new Map(s.cats.map(c => [c.id, c.k])); let bal = p.start, tax = p.tax.s;
  return MONTHS.map((_, x) => {
    const sum = { ein: 0, aus: 0, anlage: 0, neutral: 0 };
    let paid = 0, rate = 0; if (x + 1 < first) return { m: x + 1, off: true, ...sum, rate, bal, tax, free: bal - tax };
    for (const i of p.items) { if (i.id === 'pruefung') { rate = due(i, x + 1); continue; } sum[kind.get(i.c)] += due(i, x + 1); if (i.c === 'steuern') paid += due(i, x + 1); }
    bal += sum.ein - sum.aus - sum.anlage - sum.neutral;
    tax = Math.max(0, tax + (x + 1 >= p.tax.m ? p.tax.a : 0) - paid);   // Steuerzahlungen brauchen zuerst die Rückstellung auf
    return { m: x + 1, ...sum, rate, bal, tax, free: bal - tax };
  });
}
/* Dazu das Sparen für die Anwaltsprüfung: höchstens so viel, wie frei ist und in den Monaten danach nicht gebraucht wird. Was an der Sparrate fehlt, holen spätere Monate nach.
   So fehlt nur dann Geld (free unter null), wenn es auch ohne das Sparen nicht reicht. exam = in diesem Monat zurückgelegt, owed = noch nachzuholen. Ein Folgejahr, das den Kontostand übernimmt, zählt mit. */
function planMonths(s, y) {
  const follow = n => s.plans[n]?.base?.s && s.plans[prevYear(n)], rows = planBare(s, y), next = String(+y + 1);
  let keep = 0; for (let n = next, sum = 0; follow(n); n = String(+n + 1)) { const l = planBare(s, n), zero = s.plans[n].start - s.plans[n].tax.s; keep = Math.max(keep, ...l.map(r => zero - sum - r.free)); sum += l[11].free - zero; }
  /* Was schon vor dem Beginn auf dem Konto lag, bleibt dort */
  const spare = [], last = rows.findLastIndex(r => r.rate), zero = s.plans[y].start - s.plans[y].tax.s; for (let x = 11, low = rows[11].free - keep; x >= 0; x--) spare[x] = low = Math.min(low, rows[x].free, x === last ? rows[x].free - zero : low);
  let put = 0, owed = follow(y) ? planMonths(s, prevYear(y))[11].owed : 0;
  return rows.map(({ rate, ...r }, x) => {
    owed += rate; const exam = rate ? Math.max(0, Math.min(owed, spare[x] - put)) : 0; put += exam; owed -= exam;
    return { ...r, anlage: r.anlage + exam, exam, owed, bal: r.bal - put, free: r.free - put };
  });
}
/* Kategorie, unter der die Steuerrückstellung zählt: «Steuern», sie gehört zu den Fixkosten */
const taxCat = s => s.cats.find(c => c.id === 'steuern' && c.k === 'aus') || s.cats.find(c => c.id === 'fix' && c.k === 'aus');
/* Stand der Steuerrückstellung nach den Buchungen: Monat für Monat ab dem Beginn der Planung, bis und mit till.
   old = Stand davor, set = neu zurückgelegt, paid = an die Steuern gezahlt, used = davon aus der Rückstellung, bal = Stand danach. Einen Anfangsstand, der im Folgejahr von Hand geändert wurde, übernimmt es. */
function taxAccount(s, till = thisMonth()) {
  const out = new Map(), start = Object.keys(s.plans).sort().find(y => planFrom(s, y) <= 12); if (!start) return out;
  const pay = new Map(); for (const t of booked(s)) if (catOf(s, t).id === 'steuern') pay.set(t.d.slice(0, 7), (pay.get(t.d.slice(0, 7)) || 0) - t.a);
  let p = s.plans[start], bal = p.tax.s;
  for (let m = start + '-' + String(planFrom(s, start)).padStart(2, '0'); m <= till; m = shiftMonth(m, 1)) {
    const y = m.slice(0, 4), n = +m.slice(5), own = s.plans[y];
    if (n === 1 && own && y !== start) { const prev = s.plans[prevYear(y)]; if (own.tax.s && !own.base?.t && !(prev && planMonths(s, prevYear(y))[11].tax === own.tax.s)) bal = own.tax.s; }
    if (own) p = own;
    const set = own && n < p.tax.m ? 0 : p.tax.a, paid = Math.max(0, pay.get(m) || 0), old = bal; bal = Math.max(0, old + set - paid);
    out.set(m, { old, set, paid, used: Math.min(paid, old + set), bal });
  }
  return out;
}
/* Die nächste Steuerrechnung: geplanter Posten unter «Steuern», sonst im April nach dem ersten Lohnjahr. Was in den zwei Monaten davor schon bezahlt wurde, zählt für diese Rechnung.
   bal = jetzt zurückgelegt, per = pro Monat, m = fällig im, a = Betrag (ohne Posten: was bis dann zurückliegt), then = bis dann zurückgelegt, last = Zahlung in diesem oder im letzten Monat. null ohne Rückstellung. */
const TAX_MONTH = 4;
function taxNext(s, now = thisMonth()) {
  const years = Object.keys(s.plans).sort(), start = years.find(y => planFrom(s, y) <= 12); if (!start) return null;
  const acc = taxAccount(s, now), first = start + '-' + String(planFrom(s, start)).padStart(2, '0'), bal = acc.size ? [...acc.values()].at(-1).bal : s.plans[start].tax.s;
  const planOf = m => s.plans[m.slice(0, 4)] || s.plans[years.filter(y => y < m.slice(0, 4)).at(-1)], per = m => { const p = planOf(m); return !p || m < first || (s.plans[m.slice(0, 4)] && +m.slice(5) < p.tax.m) ? 0 : p.tax.a; };
  const bills = m => planOf(m)?.items.filter(i => i.c === 'steuern').reduce((n, i) => n + due(i, +m.slice(5)), 0) || 0, from = now > first ? now : first, span = Array.from({ length: 25 }, (_, i) => shiftMonth(from, i));
  if (!bal && !span.some(per)) return null;
  const planned = span.some(bills), guess = m => +m.slice(5) === TAX_MONTH && (m.slice(0, 4) > start || s.plans[start].tax.s > 0);
  let then = bal, found = null;
  for (const m of span) {
    if (m > now) then += per(m);
    const a = planned ? bills(m) : guess(m) ? then : 0; if (!a) continue;
    const early = planned && bills(shiftMonth(m, -1)) ? [m] : [shiftMonth(m, -2), shiftMonth(m, -1), m], paid = early.reduce((n, x) => n + (acc.get(x)?.paid || 0), 0);
    if (paid > 0 && (!planned || paid >= a / 2)) continue;
    found = { m, a: Math.max(0, a - (planned ? paid : 0)), then }; break;
  }
  const last = [now, shiftMonth(now, -1)].map(m => ({ m, a: acc.get(m)?.paid || 0 })).find(x => x.a) || null;
  return { bal, per: per(now) || per(from), last, ...(found || { m: '', a: 0, then: bal }), planned };
}
/* Geplante Ausgaben eines Jahres je Kategorie, mit den Posten dazu. Die Steuerrückstellung zählt mit: set = was davon Ende Jahr mehr reserviert ist als am Anfang, bei einer Zahlung aus alter Rückstellung negativ. open = Posten ohne Betrag. Monate vor dem Beginn der Planung zählen nicht, mit to auch die danach nicht. */
function planSpend(s, y, to = 12) {
  const kind = new Map(s.cats.map(c => [c.id, c.k])), by = new Map(), from = planFrom(s, y), open = []; let out = 0;
  for (const i of s.plans[y].items) {
    if (kind.get(i.c) !== 'aus') continue;
    const a = yearSum(i, from, to); if (!i.a && firstDue(i, from) && firstDue(i, from) <= to) open.push(i); if (!a) continue;
    const o = by.get(i.c) || { a: 0, items: [] }; o.a += a; o.items.push({ i, a }); by.set(i.c, o); out += a;
  }
  const p = s.plans[y], set = from > 12 ? 0 : planMonths(s, y)[to - 1].tax - p.tax.s, t = taxCat(s);
  if (set && t) { const o = by.get(t.id) || { a: 0, items: [] }; o.a += set; o.items.push({ set: true, a: set }); by.set(t.id, o); out += set; }
  for (const o of by.values()) o.items.sort((p, q) => q.a - p.a);
  return { out, open, months: Math.max(1, to + 1 - from), sum: c => by.get(c.id)?.a || 0, items: c => by.get(c.id)?.items || [] };
}
/* Die ganze Zeit vom Beginn der Planung bis zum Lernbeginn, wenn sie über ein Jahr hinausgeht, sonst null. Jahre ohne Planung müssen dem Vorjahr folgen können. */
function wholeSpan(s) {
  const e = s.exam; if (!e) return null;
  const first = s.begin || e.from, last = shiftMonth(e.learn, -1), years = []; for (let y = +first.slice(0, 4); y <= +last.slice(0, 4); y++) years.push(String(y));
  return years.length > 1 && hasPlan(s, years[0]) && years.every(y => !s.plans[y] || hasPlan(s, y)) ? { first, last, years } : null;
}
/* Die Planungen dieser Zeit zusammen: rows = Monate, tax = Veränderung der Rückstellung, spend wie planSpend. Posten, die das Folgejahr übernimmt, zählen als einer, parts = Betrag je Jahr. */
function wholePlan(s, { first, last, years }) {
  const rows = [], by = new Map(), root = new Map(), open = []; let out = 0;
  for (const y of years) {
    const from = y === years[0] ? +first.slice(5) : 1, to = y === last.slice(0, 4) ? +last.slice(5) : 12, all = planMonths(s, y), x = planSpend(s, y, to);
    rows.push(...all.slice(from - 1, to).map(r => ({ ...r, y, tax0: r.m > 1 ? all[r.m - 2].tax : s.plans[y].tax.s })));
    for (const i of s.plans[y].items) root.set(y + i.id, i.f && root.get(prevYear(y) + i.f) || y + i.id);
    out += x.out; open.push(...x.open.filter(i => !follows(i)));
    for (const c of s.cats) for (const z of x.items(c)) {
      const o = by.get(c.id) || { a: 0, items: new Map() }, k = z.set ? 'set' : root.get(y + z.i.id), p = o.items.get(k) || { ...z, a: 0, parts: [] };
      p.a += z.a; p.parts.push([y, z.a]); o.items.set(k, p); o.a += z.a; by.set(c.id, o);
    }
  }
  const sum = f => rows.reduce((n, r) => n + f(r), 0), items = c => [...(by.get(c.id)?.items.values() || [])].sort((p, q) => q.a - p.a);
  return { rows, inn: sum(r => r.ein), spent: sum(r => r.aus + r.tax - r.tax0), inv: sum(r => r.anlage), spend: { out, open, months: rows.length, sum: c => by.get(c.id)?.a || 0, items } };
}
/* Geplanter Betrag je Kategorie für einen Monat, oder null, wenn es für das Jahr keinen Plan gibt */
function planBudget(s, month) {
  const y = month.slice(0, 4); if (!hasPlan(s, y) || +month.slice(5) < planFrom(s, y)) return null;
  const by = new Map();
  for (const i of s.plans[y].items) by.set(i.c, (by.get(i.c) || 0) + due(i, +month.slice(5)));
  return by;
}
function basisMonths(s) {
  const ms = [...new Set(s.tx.map(t => t.d.slice(0, 7)))].sort();
  if (!ms.length) return [];
  const all = []; for (let m = ms[0]; m <= ms.at(-1); m = shiftMonth(m, 1)) all.push(m);
  return (all.length > 2 ? all.slice(1, -1) : all).slice(-12);      // erster und letzter Monat sind oft unvollständig
}
/* ---------- Referenzzeitraum: Diese Monate zeigen, was im Alltag üblich ist ----------
   s.ref = { from, to } steht nur in den Daten, wenn er von der Voreinstellung abweicht. Es zählen nur vollständig importierte Monate.
   Gibt es davon noch keine, rechnet die App wie ohne Referenz mit den Monaten davor. */
const REF = { from: '2026-07', to: '2026-12' }, REF_MAX = 36;
const refOf = s => s.ref || REF;
const refDays = s => { const { from, to } = refOf(s); return [from + '-01', spanOf('monat', to)[1]]; };
const firstDay = s => s.tx.reduce((m, t) => t.d < m ? t.d : m, '9999');
/* Am Anfang und am Ende eines Zeitraums gibt es oft ein paar Tage keine Buchung, er gilt trotzdem als vollständig */
const isWhole = (first, till, [a, b], week) => first <= (week ? a : addDays(a, 4)) && today() > b && till >= addDays(b, week ? -2 : -3);
function refMonths(s) {
  const { from, to } = refOf(s), first = firstDay(s), till = dataTill(s), have = new Set(s.tx.map(t => t.d.slice(0, 7))), out = [];
  for (let m = from; m <= to; m = shiftMonth(m, 1)) if (have.has(m) && isWhole(first, till, spanOf('monat', m))) out.push(m);
  return out;
}
const refCat = c => isDaily(c) || c.id === OPEN;
function setRef(s, from, to) { if (from === REF.from && to === REF.to) delete s.ref; else s.ref = { from, to }; }
/* Üblicher Betrag pro Monat je Alltagskategorie, gerundet auf 5 Franken. Reisen gehören nicht dazu. */
function refDaily(s) {
  const months = refMonths(s), trips = tripInfo(s), per = months.map(m => sums(s, m, trips)), rows = [];
  if (months.length) for (const c of s.cats) if (refCat(c) && c !== travelCat(s)) { const a = Math.round(per.reduce((n, x) => n - x.by.get(c.id), 0) / months.length / 500) * 500; if (a > 0) rows.push({ c, a }); }
  return { months, rows };
}
/* Wo weichen schon eingetragene Beträge vom Referenzzeitraum ab? put trägt den neuen Betrag ein, fehlt es, sind es mehrere Posten. */
const refFar = (now, a) => Math.abs(now - a) >= 2000 && Math.abs(now - a) >= now * 0.1;
function planGaps(s, y) {
  const p = s.plans[y], first = planFrom(s, y); if (first > 12 || y + '-12' <= refOf(s).to) return [];
  /* Steht der Betrag bei der Oberkategorie, wird er mit allem verglichen, was darunter keinen eigenen Posten hat */
  const has = c => p.items.some(i => i.c === c.id && i.a > 0 && !JOB_ITEMS.includes(i.n)), sum = new Map();
  for (const { c, a } of refDaily(s).rows) { const up = parentOf(s, c), to = up && !has(c) && has(up) ? up : c; sum.set(to, (sum.get(to) || 0) + a); }
  return [...sum].map(([c, a]) => {
    const own = p.items.filter(i => i.c === c.id && !JOB_ITEMS.includes(i.n)), used = own.filter(i => i.a > 0), i = used[0] || own[0], monthly = used.length === 1 && i.r === 1;
    const now = monthly ? i.a : Math.round(used.reduce((n, z) => n + yearSum(z, first), 0) / (13 - first));
    return { id: c.id, n: c.id === OPEN ? 'Übriges' : c.n, now, a, put: used.length > 1 ? null : () => { if (!i) p.items.push({ id: uid(), n: c.id === OPEN ? 'Übriges' : c.n, c: c.id, a, r: 1, m: 1, e: 12 }); else Object.assign(i, monthly ? { a } : { a, r: 1, m: 1, e: 12 }); } };
  }).filter(g => refFar(g.now, g.a));
}
/* Schnitt pro Monat aus dem Referenzzeitraum als Vorschlag für die Beträge der Planung: { months, by: Posten → Betrag }. Er wird nie von selbst eingetragen.
   Dabei sind der Alltag und laufende Fixkosten. Wohnen und Steuern fehlen, weil sie mit Stelle und eigener Wohnung anders werden, Reisen wegen der wenigen Monate.
   Je Kategorie gibt es höchstens einen Vorschlag: für den einzigen Posten mit Betrag, sonst für den ersten leeren. */
const NO_HINT = ['fix', 'wohnen', 'steuern'];
function planHints(s, y) {
  const p = s.plans[y], months = refMonths(s), by = new Map(), sum = new Map(); if (!months.length || y + '-12' <= refOf(s).to) return { months: [], by };
  const own = c => p.items.filter(i => i.c === c.id && !JOB_ITEMS.includes(i.n)), used = c => own(c).filter(i => i.a > 0), trips = tripInfo(s), per = months.map(m => sums(s, m, trips));
  for (const c of s.cats) {
    if (c.k !== 'aus' || c === travelCat(s) || NO_HINT.includes(c.id)) continue;
    const a = per.reduce((n, x) => n - x.by.get(c.id), 0) / months.length, up = parentOf(s, c), to = up && !NO_HINT.includes(up.id) && !used(c).length && (used(up).length || (!own(c).length && own(up).length)) ? up : c;
    sum.set(to, (sum.get(to) || 0) + a);
  }
  for (const [c, a] of sum) {
    const l = used(c), i = l.length ? (l.length === 1 ? l[0] : null) : own(c).find(z => z.r === 1) || own(c)[0], v = Math.round(a / 500) * 500;
    if (i && v > 0 && (i.r === 1 || !isFixed(c))) by.set(i.id, v * i.r);
  }
  return { months, by };
}
function examGaps(s) {
  const by = new Map(), pass = s.exam.items.some(i => i.id === LEARN_PASS.id);
  for (const { c, a } of refDaily(s).rows) { if (pass && isMobility(s, c.id)) continue;      // das Abo ersetzt die bisherigen Fahrkosten
    const find = id => s.exam.items.find(i => i.r === 1 && i.id === id), i = find('leben-' + c.id) || (c.p && find('leben-' + c.p)) || find('leben-alltag'); if (i) by.set(i, (by.get(i) || 0) + a); }
  return [...by].map(([i, a]) => ({ id: i.id, n: i.n, now: i.a, a, put: () => { i.a = a; } })).filter(g => refFar(g.now, g.a));
}
/* Vorschlag für die Planung: Alltag aus dem Referenzzeitraum, Einnahmen und Fixkosten aus den letzten zwölf Monaten, damit Jahresrechnungen nicht fehlen */
function suggest(s) {
  const recent = basisMonths(s), ref = refMonths(s), out = [];
  if (!recent.length) return out;
  const trips = tripInfo(s), memo = new Map(), round = v => Math.round(v / 500) * 500;
  const month = m => { if (!memo.has(m)) memo.set(m, sums(s, m, trips)); return memo.get(m); };
  const add = (name, c, a, r, m) => { if (round(a) > 0) out.push({ n: name, c, a: round(a), r, m, e: 12 }); };
  for (const c of s.cats) {
    if (c.k === 'neutral' || (s.exam && c === examCat(s))) continue;      // die Sparrate kommt aus dem Sparplan
    const fromRef = ref.length > 0 && refCat(c), months = fromRef ? ref : recent, n = months.length;
    const v = months.map(m => Math.max(0, month(m).by.get(c.id) * (c.k === 'ein' ? 1 : -1))), used = v.filter(x => x > 0).length;
    const name = c.id === OPEN ? 'Übriges' : c.n;
    if (fromRef && n < 12 && c !== travelCat(s)) { add(name, c.id, months.reduce((z, m) => z - month(m).by.get(c.id), 0) / n, 1, 1); continue; }      // ein echter Durchschnitt, auch wenn etwas selten vorkam
    if (n >= (fromRef ? 3 : 6) && used * 3 <= n) { v.forEach((x, i) => add(name, c.id, x, 12, +months[i].slice(5))); continue; }
    const mid = [...v].sort((a, b) => a - b)[n >> 1], top = Math.max(...v);
    if (c.k === 'ein' && n >= 6 && mid > 0 && top > 1.6 * mid) { add(name, c.id, mid, 1, 1); add(name + ', Sonderzahlung', c.id, top - mid, 12, +months[v.indexOf(top)].slice(5)); }
    else add(name, c.id, v.reduce((a, b) => a + b, 0) / n, 1, 1);
  }
  return out;
}
/* Name, Kategorie, Rhythmus, Monat, Art: 'job' = beginnt mit der Stelle, 'neu' = immer zum Ausfüllen anbieten */
const TEMPLATE = [['Lohn netto', 'lohn', 1, 1], ['Miete', 'wohnen', 1, 1], ['Mietkaution', 'wohnen', 12, 1, 'neu'], ['Umzug und Einrichtung', 'wohnen', 12, 1, 'neu'], ['Strom und Nebenkosten', 'wohnen', 1, 1], ['Serafe', 'wohnen', 12, 1],
  ['Lebensmittel', 'lebensmittel', 1, 1], ['Restaurant', 'restaurant', 1, 1], ['Mittagessen bei der Arbeit', 'mittag', 1, 1, 'job'], ['ÖV', 'oev', 1, 1], ['Arbeitsweg', 'arbeitsweg', 1, 1, 'job'],
  ['Krankenkasse', 'gesundheit', 1, 1], ['Franchise und Selbstbehalt', 'gesundheit', 12, 6], ['Hausrat und Haftpflicht', 'versicherung', 12, 1], ['Telefon und Internet', 'telekom', 1, 1], ['Bankgebühren', 'gebuehren', 1, 1],
  ['Steuerzahlung', 'steuern', 12, TAX_MONTH], ['Freizeit', 'freizeit', 1, 1], ['Abonnements', 'abos', 1, 1], ['Ferien', 'reisen', 12, 7, 'neu'], ['Einkäufe', 'einkauf', 1, 1], ['Säule 3a oder Sparkonto', 'umbuchung', 1, 1], ['Geld anlegen', 'anlegen', 1, 1]];
const INSTEAD = { reisen: 'freizeit', mittag: 'restaurant', oev: 'verkehr', arbeitsweg: 'verkehr' };   // falls jemand die Kategorie entfernt hat
const templateFor = s => TEMPLATE.map(([n, c, ...r]) => [n, ownCat(s.cats, c)?.id || INSTEAD[c] || c, ...r]);
const JOB_ITEMS = TEMPLATE.filter(x => x[4] === 'job').map(x => x[0]);
/* Laufende Posten ins nächste Jahr mitnehmen: beendete und der anteilige erste Lohn fallen weg, unterjährig begonnene laufen ab Januar */
const ONCE_ITEMS = ['Mietkaution', 'Umzug und Einrichtung'], isFirstPay = i => i.r === 12 && i.c === 'lohn' && /^Lohn netto, ab \d/.test(i.n);
const carries = i => i.id !== 'pruefung' && !ONCE_ITEMS.includes(i.n) && !isFirstPay(i) && (i.r === 12 || i.e === 12);
const inNextYear = ({ n, c, a, r, m, e }) => ({ n, c, a, r, m: r === 12 ? m : (m - 1) % r + 1, e });
const nextItems = items => items.filter(carries).map(inNextYear);

/* ---------- Planung, die dem Vorjahr folgt ----------
   p.base = { s, t }: Dieses Jahr übernimmt die Planung des Vorjahres, s und t: auch Kontostand und Steuerrückstellung. p.gone = Posten des Vorjahres, die hier entfernt wurden.
   Posten: f = Kennung des Postens im Vorjahr. Ohne own folgt er jeder Änderung dort, mit own wurde er für dieses Jahr angepasst und bleibt.
   Was folgt, wird bei jedem Laden und Speichern neu berechnet. FOLLOWED merkt sich den letzten berechneten Stand und erkennt daran, was seither von Hand geändert wurde. */
const FOLLOWED = new WeakMap(), sameAs = x => JSON.stringify(x), itemKey = ({ n, c, a, r, m, e }) => sameAs([n, c, a, r, m, e]);
const follows = i => !!i.f && !i.own;
const prevYear = y => String(y - 1);
const canFollow = (s, y) => !s.plans[y] && hasPlan(s, prevYear(y)) && planFrom(s, y) <= 12;
function startFollow(s, y) {
  s.plans[y] = { start: 0, goal: 0, tax: noTax(), items: [], base: { s: true, t: true }, gone: [] };
  followPlans(s); if (s.exam) linkPlan(s);
}
function followPlans(s) {
  for (const y of Object.keys(s.plans).sort()) {
    const p = s.plans[y], prev = s.plans[prevYear(y)], was = FOLLOWED.get(p); if (!p.base) continue;
    if (was) {
      if (p.start !== was.start) p.base.s = false;
      if (sameAs(p.tax) !== was.tax) p.base.t = false;
      for (const i of p.items) if (follows(i) && FOLLOWED.has(i) && FOLLOWED.get(i) !== itemKey(i)) i.own = true;
    }
    if (!prev) {      // Das Vorjahr wurde gelöscht: Unverändertes geht mit, Angepasstes bleibt als eigene Planung
      if (p.base.s && p.base.t && !p.gone.length && p.items.every(i => follows(i) || i.id === 'pruefung')) delete s.plans[y];
      else { delete p.base; delete p.gone; for (const i of p.items) { delete i.f; delete i.own; } }
      continue;
    }
    const src = new Map(prev.items.map(i => [i.id, i])), have = new Set(p.items.map(i => i.f).filter(Boolean));
    p.gone = [...new Set([...p.gone, ...(was ? was.ids.filter(id => !have.has(id)) : [])])].filter(id => src.has(id) && carries(src.get(id)) && !have.has(id));
    p.items = p.items.filter(i => {
      if (!i.f) return true;
      const o = src.get(i.f);
      if (!o) { if (!i.own) return false; delete i.f; delete i.own; return true; }
      const want = inNextYear(o);
      if (!i.own) { if (!carries(o)) return false; Object.assign(i, want); } else if (carries(o) && itemKey(want) === itemKey(i)) delete i.own;
      return true;
    });
    for (const o of prev.items) if (carries(o) && !have.has(o.id) && !p.gone.includes(o.id)) p.items.push({ id: o.id + '-' + y, ...inNextYear(o), f: o.id });
    const end = planMonths(s, prevYear(y))[11], tax = { a: prev.tax.a, m: 1, s: end.tax };
    if (p.base.s) p.start = end.bal; else if (p.start === end.bal) p.base.s = true;
    if (p.base.t) p.tax = tax; else if (sameAs(p.tax) === sameAs(tax)) p.base.t = true;
    for (const i of p.items) if (i.f) FOLLOWED.set(i, itemKey(i));
    FOLLOWED.set(p, { start: p.start, tax: sameAs(p.tax), ids: p.items.map(i => i.f).filter(Boolean) });
  }
}
/* Posten des Vorjahres, die in diesem Jahr nicht vorkommen: einmalige, beendete und hier entfernte */
const notCarried = (s, y) => { const p = s.plans[y], have = new Set(p.items.map(i => i.f)); return p.base ? s.plans[prevYear(y)].items.filter(i => i.id !== 'pruefung' && !isFirstPay(i) && !have.has(i.id) && (i.a > 0 || p.gone.includes(i.id))) : []; };
function carryOver(s, y, i) {
  const p = s.plans[y]; p.gone = p.gone.filter(id => id !== i.id);
  p.items.push({ id: i.id + '-' + y, ...(carries(i) ? inNextYear(i) : { n: i.n, c: i.c, a: i.a, r: i.r, m: i.m, e: i.e }), f: i.id, own: true });
}

/* Alltag aus den Buchungen, Einnahmen und Fixkosten als leere Posten zum Ausfüllen */
const FIXED = ['wohnen', 'gesundheit', 'versicherung', 'telekom', 'steuern', 'gebuehren'];      // gilt, solange sie keine Oberkategorie haben
const isFixed = c => c.id === 'fix' || c.p === 'fix' || (!c.p && !c.top && FIXED.includes(c.id));
function suggestDaily(s) {
  const kind = new Map(s.cats.map(c => [c.id, c.k])), all = suggest(s).filter(i => kind.get(i.c) === 'aus'), daily = all.filter(i => !isFixed(s.cats.find(c => c.id === i.c))), have = new Set(daily.map(i => i.c));
  const blank = templateFor(s).filter(([, c, , , k]) => kind.has(c) && (!have.has(c) || k)).map(([n, c, r, m]) => ({ n, c, a: 0, r, m, e: 12 }));
  for (const i of all) if (!daily.includes(i) && !blank.some(z => z.c === i.c)) blank.push({ ...i, a: 0 });      // eigene Fixkosten
  return [...blank, ...daily];
}
/* Neue Stelle: Monatslohn ab Startmonat, 13. Monatslohn anteilig nach gearbeiteten Monaten.
   Beginnt sie mitten im Monat, kommt der erste Lohn anteilig nach Kalendertagen als eigener Posten. */
const daysIn = (y, m) => new Date(Date.UTC(+y, m, 0)).getUTCDate();
const firstPay = (net, y, m, day) => ({ n: `Lohn netto, ab ${day}. ${MONTHS[m - 1]}`, c: 'lohn', a: Math.round(net * (daysIn(y, m) - day + 1) / daysIn(y, m)), r: 12, m, e: 12 });
const newJob = (net, from, extra, y, day = 1) => [...(day > 1 ? [firstPay(net, y, from, day)] : []), ...(day > 1 && from === 12 ? [] : [{ n: 'Lohn netto', c: 'lohn', a: net, r: 1, m: day > 1 ? from + 1 : from, e: 12 }]),
  ...(extra ? [{ n: from > 1 || day > 1 ? '13. Monatslohn, anteilig' : '13. Monatslohn', c: 'lohn', a: Math.round(net * (12 - from + (day > 1 ? (daysIn(y, from) - day + 1) / daysIn(y, from) : 1)) / 12), r: 12, m: 12, e: 12 }] : [])];

/* ---------- Anwaltsprüfung: Bedarf für die Lernzeit, Sparplan bis dahin, Umsetzung Monat für Monat ----------
   s.exam: from = erster Sparmonat, learn = erster Lernmonat, exam = Prüfungsmonat, back = erster Monat mit vollem Lohn, have = am Anfang von «from» schon gespart,
   rate = Sparrate pro Monat, pay = Nettolohn pro Monat in der Lernzeit, own = liegt auf eigenem Konto, items = Kosten (r 1: jeden Lernmonat, 0: einmal), log = von Hand eingetragene Beträge je Monat
   flow = Ablauf in Abschnitten, je in Monaten: a = lernen bis zur schriftlichen Prüfung, w = arbeiten bis zum Resultat, b = lernen bis zur mündlichen Prüfung, z = danach bis zum ersten Lohn.
   Mit flow ergeben sich exam (mündliche Prüfung) und back daraus. keep = was in der Arbeitszeit w pro Monat zurückgelegt wird, die Lebenskosten deckt dann der Lohn.
   Sparpläne aus Fassung 10 haben kein flow und rechnen wie bisher mit einer einzigen Lernzeit. */
const FLOW = { a: 6, w: 3, b: 6, z: 0 }, FLOW_MAX = 24, FLOW_START = '2028-05', EXAM_FEE = 300000;
const flowDates = (learn, f) => ({ exam: shiftMonth(learn, f.a + f.w + f.b - 1), back: shiftMonth(learn, f.a + f.w + f.b + f.z) });
const writtenExam = e => shiftMonth(e.learn, e.flow.a - 1);
const isWork = (e, m) => !!e.flow && m > writtenExam(e) && m <= shiftMonth(e.learn, e.flow.a + e.flow.w - 1);
const setFlow = (e, f, learn = e.learn) => Object.assign(e, { learn, flow: { ...e.flow, ...f } }, flowDates(learn, { ...e.flow, ...f }));
/* Bestehenden Sparplan auf den Ablauf in Zürich umstellen. Kosten, Sparrate, Anfangsbetrag und Einträge bleiben. */
function useFlow(e) {
  setFlow(e, FLOW, e.from < FLOW_START ? FLOW_START : e.learn); e.keep ??= 0;
  const fee = e.items.find(i => i.id === 'gebuehr'); if (fee && !fee.a) fee.a = EXAM_FEE;
}
const examCat = s => ownCat(s.cats, 'pruefung');
const monthNo = m => +m.slice(0, 4) * 12 + +m.slice(5), gapOf = (a, b) => monthNo(b) - monthNo(a);
const EXAM_COSTS = [['leben-wohnen', 'Wohnen', 1], ['leben-lebensmittel', 'Lebensmittel', 1], ['leben-gesundheit', 'Krankenkasse und Gesundheit', 1], ['leben-alltag', 'Übriger Alltag', 1], ['unfall', 'Unfalldeckung der Krankenkasse', 1],
  ['gebuehr', 'Prüfungsgebühr', 0], ['kurs', 'Vorbereitungskurs', 0], ['buecher', 'Bücher und Skripte', 0], ['ahv', 'AHV-Beitrag ohne Anstellung', 0], ['reserve', 'Reserve', 0]];
const latestPlan = s => Object.keys(s.plans).filter(y => s.plans[y].items.some(i => i.a > 0 && s.cats.some(c => c.id === i.c && c.k === 'aus'))).sort().at(-1);
/* ZVV-Abo der Lernzeit: Zonen 110 (zählt doppelt) und 121, also 3 Zonen, 2. Klasse, Erwachsene, CHF 1237 im Jahr (Tarif ab 13.12.2026) */
const LEARN_PASS = { id: 'leben-zvv', n: 'ZVV-Abo, 3 Zonen', a: 10500, r: 1 };
const isMobility = (s, id) => [id, s.cats.find(c => c.id === id)?.p].some(x => ['verkehr', 'oev', 'arbeitsweg'].includes(x));
/* Fahrkosten der Arbeitszeit: alles unter Arbeitsweg und jedes ÖV-Abo, auch ein grosser Jahresbetrag unter «ÖV». Halbtax, Billette und Abos anderer Art bleiben. */
const isCommute = (s, i) => i.n === 'Arbeitsweg' || (isMobility(s, i.c) && !/halbtax|billet|ticket|mobility|velo|bike|parkplatz/i.test(i.n) && (i.c === 'arbeitsweg' || (i.c === 'oev' && i.r === 12 && i.a >= 50000) || /zvv|netzpass|zonen|abo(?!ut)|\bga\b/i.test(i.n)));
/* Monatliche Lebenskosten aus der Jahresplanung: ohne Steuern, Umzug und Mittagessen bei der Arbeit (steckt schon in Lebensmittel und Restaurant). Statt des Arbeitswegs zählt LEARN_PASS.
   Ein dort schon angepasster Betrag bleibt. */
function livingCosts(s, y) {
  const by = new Map(), skip = [...JOB_ITEMS, 'Mietkaution', 'Umzug und Einrichtung'], pass = s.exam?.items.find(i => i.id === LEARN_PASS.id);
  for (const i of s.plans[y].items) if (i.a > 0 && i.c !== 'steuern' && !skip.includes(i.n) && !isCommute(s, i) && s.cats.find(c => c.id === i.c).k === 'aus' && (i.r === 12 || i.e === 12)) by.set(i.c, (by.get(i.c) || 0) + i.a / i.r);
  return [...s.cats.filter(c => by.has(c.id)).map(c => ({ id: 'leben-' + c.id, n: c.id === OPEN ? 'Übriges' : c.n, a: Math.ceil(by.get(c.id) / 500) * 500, r: 1 })), { ...(pass || LEARN_PASS) }];
}
function newExam(s, now = thisMonth()) {
  const jobs = Object.entries(s.plans).flatMap(([y, p]) => p.items.filter(i => i.c === 'lohn' && i.a > 0).map(i => y + '-' + String(i.m).padStart(2, '0'))).filter(m => m >= now).sort();
  const from = [jobs[0] || now, s.begin || ''].sort().at(-1), learn = from < FLOW_START ? FLOW_START : shiftMonth(from, 12), y = latestPlan(s), living = y ? livingCosts(s, y) : [];
  return { from, learn, ...flowDates(learn, FLOW), flow: { ...FLOW }, keep: 0, have: 0, rate: 0, pay: 0, own: true, log: {},
    items: [...living, ...EXAM_COSTS.filter(([id]) => !living.length || !id.startsWith('leben-')).map(([id, n, r]) => ({ id, n, a: id === 'gebuehr' ? EXAM_FEE : 0, r }))] };
}
/* In einem Monat zurückgelegt. Buchungen gehen vor, sonst gilt der Eintrag von Hand. */
function examPaid(s) {
  const c = examCat(s), by = new Map(Object.entries(s.exam.log).map(([m, a]) => [m, { a, hand: true }]));
  const tx = new Map(); if (c) for (const t of s.tx) if (catOf(s, t) === c) tx.set(t.d.slice(0, 7), (tx.get(t.d.slice(0, 7)) || 0) - t.a);
  for (const [m, a] of tx) by.set(m, { a, hand: false });
  return by;
}
function examStatus(s, now = thisMonth()) {
  const e = s.exam, cost = r => e.items.filter(i => i.r === r).reduce((n, i) => n + i.a, 0), mon = cost(1), once = cost(0), gap = Math.max(0, mon - e.pay), w = e.flow ? e.flow.w : 0, n = gapOf(e.learn, e.back) - w, keep = w ? e.keep : 0;
  /* Zielbetrag = tiefster Punkt des Verlaufs: rückwärts gerechnet, was am Ende jedes Monats noch da sein muss, damit es bis zum nächsten Lohn reicht. */
  const planOf = m => isWork(e, m) ? keep : -(gap + (m === e.learn ? once : 0)), hold = new Map(); let target = 0;
  for (let m = shiftMonth(e.back, -1); m >= e.learn; m = shiftMonth(m, -1)) { hold.set(m, target); target = Math.max(0, target - planOf(m)); }
  const by = examPaid(s), total = [...by].reduce((x, [m, p]) => m >= e.from && m <= now ? x + p.a : x, e.have), paid = by.get(now)?.a || 0;
  const phase = now < e.from ? 'vorher' : now < e.learn ? 'sparen' : now < e.back ? 'lernen' : 'fertig', cur = phase === 'sparen';
  const future = Math.max(0, gapOf(phase === 'vorher' ? e.from : shiftMonth(now, 1), e.learn)), open = cur ? Math.max(0, e.rate - paid) : 0;
  const proj = total + open + e.rate * future, short = target - proj, miss = target - total;
  /* Nötige Sparrate: Was diesen Monat schon überwiesen ist, zählt zur Rate dieses Monats. */
  let need = 0;
  if (miss > 0) { need = cur ? (miss + paid) / (future + 1) : future ? miss / future : null; if (cur && need < paid) need = future ? miss / future : null; if (need !== null) need = Math.ceil(need / 1000) * 1000; }
  const later = short > 0 && e.rate > 0 ? Math.ceil(short / e.rate) : 0, rows = [];
  let bal = e.have;
  for (let m = e.from; m < e.back; m = shiftMonth(m, 1)) {
    const work = isWork(e, m), learn = m >= e.learn && !work, plan = m >= e.learn ? planOf(m) : e.rate, p = by.get(m), past = m <= now;
    if (past) bal += p?.a || 0; if (m === now) bal += learn ? 0 : work ? Math.max(0, keep - paid) : open; if (!past) bal += plan;
    rows.push({ m, learn, work, plan, past, paid: p?.a || 0, hand: !!p?.hand, booked: !!p && !p.hand, bal });
  }
  const soll = hold.get(now) || 0;       // in der Lernzeit: was Ende dieses Monats noch da sein sollte
  return { mon, once, gap, n, w, keep, work: isWork(e, now), target, total, paid, phase, future, open, proj, short, need, later, rows, soll };
}
/* Was die Jahresplanung in den Sparmonaten im Schnitt übrig lässt: nach Steuerrückstellung, vor Sparrate und Anlegen */
function examRoom(s, now = thisMonth()) {
  const e = s.exam, first = [now, e.from, s.begin || ''].sort().at(-1), c = examCat(s);
  for (const y of Object.keys(s.plans).sort()) {
    const a = first.slice(0, 4) === y ? +first.slice(5) : first.slice(0, 4) < y ? 1 : 13, last = shiftMonth(e.learn, -1), b = last.slice(0, 4) === y ? +last.slice(5) : last.slice(0, 4) > y ? 12 : 0, p = s.plans[y];
    if (a > b || !p.items.some(i => i.c === 'lohn' && i.a > 0)) continue;
    const rows = planMonths(s, y); let free = rows[b - 1].free - (a > 1 ? rows[a - 2].free : p.start - p.tax.s);
    for (const i of p.items) if (c && i.c === c.id || isInvest(s, i.c)) for (let m = a; m <= b; m++) free += i.id === 'pruefung' ? rows[m - 1].exam : due(i, m);
    return { y, a, b, per: Math.floor(free / (b - a + 1)) };
  }
  return null;
}
/* Prognose: Was bleibt in jedem Monat bis zum Lernbeginn übrig, und wie viel kommt zusammen, wenn alles davon zurückgelegt wird?
   Übrig = Einnahmen minus Ausgaben, Umbuchungen und Steuerrückstellung, vor Sparrate und Anlegen. Der Kontostand zählt nicht mit.
   Jahre ohne eigene Planung mit Lohn führen das Jahr davor fort, ohne einmalige Posten (guess = Vorlage). null, solange kein Lohn geplant ist. */
/* Posten, die in diesem Monat fällig sind, aber nicht jeden Monat */
const rareItems = (s, p, n) => p.items.filter(i => i.r !== 1 && i.a > 0 && due(i, n) && ['ein', 'aus'].includes(s.cats.find(c => c.id === i.c)?.k));
/* Ein Monat aus der Jahresplanung. tax = Veränderung der Steuerrückstellung, free = was auf die Seite kann */
function planRow(s, m) {
  const y = m.slice(0, 4), n = +m.slice(5), p = s.plans[y], all = planMonths(s, y), r = all[n - 1], tax = r.tax - (n > 1 ? all[n - 2].tax : p.tax.s);
  return { m, inn: r.ein, out: r.aus, move: r.neutral, tax, free: r.ein - r.aus - r.neutral - tax, by: new Map(s.cats.filter(c => c.k === 'aus').map(c => [c.id, p.items.reduce((z, i) => i.c === c.id ? z + due(i, n) : z, 0)])), rare: rareItems(s, p, n) };
}
function savePlan(s, now = thisMonth()) {
  const e = s.exam; let first = [now, e.from, s.begin || ''].sort().at(-1); const wage = p => p.items.some(i => i.c === 'lohn' && i.a > 0), plans = { ...s.plans }, z = { ...s, plans }, from = new Map(), rows = [];
  let base = Object.keys(plans).filter(y => y < first.slice(0, 4) && wage(plans[y])).sort().at(-1);
  if (!base) { const y = Object.keys(plans).filter(y => y >= first.slice(0, 4) && wage(plans[y])).sort()[0]; if (!y) return null; if (y > first.slice(0, 4)) first = y + '-01'; }      // Monate vor dem ersten geplanten Jahr bleiben weg
  if (base) for (let y = +base + 1; y < +first.slice(0, 4); y++) extend(String(y));
  function extend(y) {
    const prev = String(y - 1), o = plans[prev], end = planMonths(z, prev)[11];
    plans[y] = { start: end.bal, goal: 0, tax: { a: o.tax.a, m: 1, s: end.tax }, items: nextItems(o.items).map((i, n) => ({ id: 'f' + n, ...i })) }; from.set(y, from.get(prev) || prev);
  }
  for (let m = first; m < e.learn; m = shiftMonth(m, 1)) {
    const y = m.slice(0, 4);
    if (!from.has(y) && !(plans[y] && wage(plans[y]))) extend(y);
    rows.push({ ...planRow(z, m), guess: from.get(y) });
  }
  if (!rows.length) return null;
  /* Was diesen Monat schon überwiesen ist, steckt im bisher Gesparten */
  const x = examStatus(s, now), sum = rows.reduce((n, r) => n + r.free, 0), paid = rows[0].m === now ? x.paid : 0, used = [...new Set(rows.map(r => r.guess || r.m.slice(0, 4)))];
  return { rows, avg: Math.floor(sum / rows.length), total: x.total, proj: x.total + sum - Math.min(paid, Math.max(0, rows[0].free)), target: x.target, open: used.map(y => [y, planSpend(s, y).open.filter(i => !follows(i)).length]).filter(o => o[1]), guess: rows.find(r => r.guess) };
}
/* Plan und Sparplan nebeneinander, im Schnitt pro Monat bis zum Lernbeginn und in ganzen Franken. Grundlage ist überall savePlan: Was fehlt, ist in Vergleich, Sparplan, Prognose und Startseite derselbe Betrag (miss für die ganze Zeit).
   spend = Ausgaben samt Steuerrückstellung, move = Umbuchungen auf eigene Konten, free = was davon übrig bleibt, want = was das Ziel pro Monat braucht, damit jede Änderung am Bedarf durchschlägt; die eigene Sparrate zählt hier nicht, gap = was fehlt.
   met = das Übrige reicht für den Zielbetrag. later = Lernbeginn, bei dem es mit dem Übrigen reichen würde. */
const francs = a => Math.round(a / 100) * 100;
function versus(s, now = thisMonth()) {
  const f = savePlan(s, now); if (!f) return null;
  const e = s.exam, n = f.rows.length, avg = g => f.rows.reduce((z, r) => z + g(r), 0) / n, by = new Map(s.cats.filter(c => c.k === 'aus').map(c => [c.id, avg(r => r.by.get(c.id))]));
  const free = francs(f.avg), t = taxCat(s), inn = francs(avg(r => r.inn)), move = francs(avg(r => r.move)), miss = f.target - f.proj, met = miss <= 0;
  const per = f.rows.reduce((z, r) => z + r.free, 0) / n + miss / n, need = francs(Math.max(0, per)), want = need, k = !met && f.avg > 0 ? Math.ceil(miss / f.avg) : 0;
  if (t) by.set(t.id, by.get(t.id) + avg(r => r.tax));      // Die Rückstellung gehört zu den Steuern und damit zu den Fixkosten
  return { first: f.rows[0].m, last: f.rows.at(-1).m, inn, move, free, spend: inn - move - free, by, target: f.target, met, miss, need, want, gap: Math.max(0, want - free), later: k && k <= 36 ? shiftMonth(e.learn, k) : '', open: f.open };
}
/* Dasselbe je Jahr, vom Beginn der Planung bis zum Lernbeginn, damit das Jahr auch später ganz bleibt. v = versus. Vergangene Monate sind abgerechnet und fordern nichts mehr, so ergibt die Summe genau, was noch fehlt. */
function yearVersus(s, v) {
  const f = savePlan(s, s.begin || s.exam.from); if (!f) return [];
  const t = taxCat(s), sum = (l, g) => l.reduce((n, r) => n + g(r), 0);
  const out = [...new Set(f.rows.map(r => r.m.slice(0, 4)))].map(y => {
    const l = f.rows.filter(r => r.m.startsWith(y)), by = new Map(s.cats.filter(c => c.k === 'aus').map(c => [c.id, sum(l, r => r.by.get(c.id) + (c.id === t?.id ? r.tax : 0))]));
    const inn = francs(sum(l, r => r.inn)), move = francs(sum(l, r => r.move)), free = francs(sum(l, r => r.free)), want = r => r.m < v.first ? r.free : v.want, all = francs(sum(l, want));
    return { y, first: l[0].m, last: l.at(-1).m, inn, move, free, spend: inn - move - free, by, want: all, gap: Math.max(0, all - free), rows: l.map(r => ({ m: r.m, inn: r.inn, spend: r.inn - r.move - r.free, move: r.move, free: r.free, want: want(r) })) };
  });
  /* Rundung auf ganze Franken: der Rest kommt ins letzte Jahr */
  const z = out.at(-1); if (v.want > 0) { z.want += francs(v.miss) - out.reduce((n, o) => n + o.want - o.free, 0); z.gap = Math.max(0, z.want - z.free); }
  return out;
}
/* Stand des Sparplans mit der Aussicht bis zum Lernbeginn. Mit geplantem Lohn zählt, was laut Planung übrig bleibt, denn mehr lässt sich nicht zurücklegen, sonst die eigene Sparrate.
   avg = im Schnitt übrig pro Monat, null ohne Planung. tight = die Sparrate ist höher als das. gap = was pro Monat fehlt. byRate = Betrag mit der eigenen Sparrate.
   suggest = vorgeschlagene Sparrate, derselbe Betrag wie im Vergleich: die nötige, höchstens aber, was im Schnitt übrig bleibt, in ganzen Franken. null, wenn die eigene genau so hoch ist. Ist die eigene höher als nötig, kommt der Vorschlag ebenfalls, sonst stünden in Sparplan und Vergleich zwei verschiedene Beträge. */
function examView(s, now = thisMonth()) {
  const x = examStatus(s, now), v = x.phase === 'lernen' || x.phase === 'fertig' ? null : versus(s, now), e = s.exam; if (!v) return { ...x, avg: null, tight: false, suggest: null, gap: Math.max(0, x.short > 0 && x.need !== null ? x.need - e.rate : 0), byRate: x.proj };
  const f = savePlan(s, now), left = new Map(f.rows.map(r => [r.m, r.free])); let bal = 0, own = false;
  const rows = x.rows.map(r => {
    if (r.m < now) { bal = r.bal; own = true; return r; } if (!own) { bal = e.have; own = true; }
    if (r.m >= e.learn) { bal += r.plan; return { ...r, bal }; }
    const plan = left.get(r.m) || 0; bal += r.m === now ? r.paid + plan - Math.min(r.paid, Math.max(0, plan)) : plan; return { ...r, plan, bal };
  });
  const fit = Math.max(0, Math.min(v.need, v.free)), tight = e.rate > Math.max(0, v.free), suggest = fit > 0 && fit !== e.rate ? fit : null;
  return { ...x, proj: f.proj, short: v.miss, need: v.need, later: v.later ? gapOf(e.learn, v.later) : 0, rows, span: f.rows.length, avg: v.free, tight, suggest, gap: v.gap, byRate: x.proj };
}
/* Ein Monat mit Planung und Buchungen, geplant und wirklich. Die Steuerrückstellung zählt zu den Steuern. Sie bleibt auf dem Konto und hat keine Buchung, deshalb gilt sie als zurückgelegt wie geplant. Eine Steuerzahlung braucht zuerst die Rückstellung auf, wirklich gebuchte den wirklichen Stand (taxAccount). */
function monthVersus(s, m) {
  const x = sums(s, m), pb = planBudget(s, m), e = s.exam, p = s.plans[m.slice(0, 4)], n = +m.slice(5), of = f => s.cats.filter(f).map(c => c.id), aus = of(c => c.k === 'aus'), inv = of(c => isInvest(s, c.id)), sum = (l, g) => l.reduce((z, id) => z + g(id), 0);
  const t = taxCat(s)?.id, old = n > 1 ? planMonths(s, m.slice(0, 4))[n - 2].tax : p.tax.s, reserve = n >= p.tax.m ? p.tax.a : 0, put = paid => Math.max(0, old + reserve - Math.max(0, paid)) - old, acc = taxAccount(s, m).get(m);
  const due0 = id => pb.get(id) || 0, real0 = id => -(x.by.get(id) || 0), plan = id => due0(id) + (id === t ? put(due0('steuern')) : 0), real = id => real0(id) + (id === t && acc ? acc.bal - acc.old : 0), rate = !e ? 0 : m >= e.from && m < e.learn ? e.rate : isWork(e, m) ? e.keep : 0;
  return { inn: x.inn, spent: sum(aus, real), planned: sum(aus, plan), aside: sum(inv, real) + (e ? examPaid(s).get(m)?.a || 0 : 0), want: sum(inv, plan) + rate, reserve: t ? reserve : 0, plan: c => plan(c.id), real: c => real(c.id) };
}
/* Prognose gemäss Plan für die Monate ab from, für die es noch keinen ganzen Verlauf gibt: Monat -> geplante Ausgaben (samt Steuerrückstellung), Umbuchungen und was auf die Seite kann.
   Mit Sparplan bis zum Lernbeginn wie in «Plan», ohne bis zum Ende der letzten Planung. Monate ohne Planung fehlen, statt dass etwas erfunden wird. */
function outlook(s, from) {
  const e = s.exam, t = taxCat(s), out = new Map(), years = Object.keys(s.plans).filter(y => hasPlan(s, y)).sort(), far = years.length ? years.at(-1) + '-12' : '', end = !e || from >= e.back ? far : shiftMonth(e.learn, -1);
  const saved = new Map((e && from < e.learn && savePlan(s, from)?.rows || []).map(r => [r.m, r]));
  for (let m = from; m <= end; m = shiftMonth(m, 1)) {
    const r = saved.get(m) || (planBudget(s, m) && planRow(s, m)); if (!r) continue;
    const by = new Map(r.by); if (t) by.set(t.id, by.get(t.id) + r.tax);
    out.set(m, { m, inn: r.inn, spend: r.out + r.tax, move: r.move, free: r.free, by, rare: r.rare });
  }
  return out;
}
/* Grosse Beträge eines Monats, die nicht jeden Monat vorkommen, getrennt nach Einnahmen und Ausgaben, grösste zuerst.
   Geplant: Posten mit anderem Rhythmus als monatlich und die nächste Steuerrechnung. Gebucht: jede Buchung ab BIG_TX, die aus dem Rahmen der anderen Monate fällt.
   Eintrag: { n, a, t = Buchung, i = geplanter Posten, tax = kommt aus der Steuerrückstellung }. Mit t und i: gebucht wie geplant. */
const BIG_PLAN = 10000, BIG_TX = 20000;
function bigAmounts(s, m) {
  const y = m.slice(0, 4), row = outlook(s, m).get(m), own = planBudget(s, m) ? s.plans[y] : null, n = +m.slice(5), cat = id => s.cats.find(c => c.id === id), near = (a, b) => Math.abs(a - b) <= b * 0.3;
  const steady = own ? own.items.filter(i => i.r === 1 && due(i, n)) : [], rare = own ? rareItems(s, own, n) : row?.rare || [], paid = steady.some(i => i.c === 'lohn');
  /* Ein einmaliger Lohn ohne regelmässigen daneben ist der Lohn dieses Monats, zum Beispiel der anteilige erste */
  const wage = i => i.c === 'lohn' && (isFirstPay(i) || own && !paid), reserve = own ? taxAccount(s, m).get(m)?.used > 0 || own.tax.a > 0 || own.tax.s > 0 : true;
  const plan = rare.filter(i => i.a >= BIG_PLAN && !wage(i)).map(i => ({ n: i.n || cat(i.c).n, a: i.a, i, c: cat(i.c), tax: i.c === 'steuern' && reserve })), bill = taxNext(s);
  if (row && bill && !bill.planned && bill.m === m && bill.a >= BIG_PLAN && taxCat(s)) plan.push({ n: 'Steuerrechnung', a: bill.a, c: taxCat(s), tax: true });
  /* Die übrigen ganzen Monate, höchstens ein halbes Jahr entfernt */
  const list = booked(s).filter(t => t.d.startsWith(m)), others = wholeMonths(s, shiftMonth(m, -6)).filter(x => x !== m && x <= shiftMonth(m, 6)), by = new Map(others.map(x => [x, []])), kind = new Map();
  if (list.length) for (const t of booked(s)) by.get(t.d.slice(0, 7))?.push([catOf(s, t), t.a]);
  const mid = l => l.sort((a, b) => a - b)[Math.floor((l.length - 1) / 2)] || 0, per = f => mid([...by.values()].map(f)), monthly = steady.concat(own ? own.items.filter(i => wage(i) && due(i, n)) : []);
  const odd = t => {
    const c = catOf(s, t), a = Math.abs(t.a); if (a < BIG_TX || !['ein', 'aus'].includes(c.k)) return false;
    if (c.k === 'aus' && t.a > 0 || c.id === 'steuern') return true;   // Rückzahlung oder Steuerrechnung
    /* Alltag: deutlich mehr, als sonst im ganzen Monat für diese Kategorie anfällt */
    if (c.k === 'aus' && !isFixed(c)) return (others.length > 0 || own) && a >= 1.5 * Math.max(per(l => l.reduce((z, [k, v]) => k === c ? z - v : z, 0)), monthly.reduce((z, i) => i.c === c.id ? z + i.a : z, 0));
    /* Lohn und Fixkosten: üblich ist, was in ähnlicher Höhe auch sonst jeden Monat gebucht oder jeden Monat geplant ist */
    if (!others.length && !own) return false;
    const seen = kind.get(c.id) || [], same = v => Math.sign(v) === Math.sign(t.a) && near(Math.abs(v), a), usual = Math.max(per(l => l.filter(([k, v]) => k === c && same(v)).length), monthly.filter(i => i.c === c.id && near(a, i.a)).length);
    kind.set(c.id, [...seen, t.a]); return seen.filter(same).length >= usual;
  };
  const found = list.filter(odd).map(t => ({ n: guessWord(t.t) || t.t || 'Ohne Text', a: Math.abs(t.a), t, c: catOf(s, t), plus: t.a > 0 })), rest = list.filter(t => !found.some(f => f.t === t));
  for (const p of plan) {
    const fits = t => catOf(s, t) === p.c && Math.sign(t.a) === (p.c.k === 'ein' ? 1 : -1) && near(Math.abs(t.a), p.a), hit = found.filter(f => !f.i && !f.own && fits(f.t)).sort((q, r) => Math.abs(q.a - p.a) - Math.abs(r.a - p.a))[0];
    if (hit) { Object.assign(hit, { n: p.n, i: p.i, own: p.a, tax: p.tax }); continue; }
    const t = rest.find(fits); if (t) { rest.splice(rest.indexOf(t), 1); found.push({ ...p, a: Math.abs(t.a), own: p.a, t }); } else found.push(p);
  }
  for (const f of found) if (f.t && f.c.id === 'steuern' && f.t.a < 0 && taxAccount(s, m).get(m)?.used > 0) f.tax = true;
  const sort = l => l.sort((p, q) => q.a - p.a), inn = f => f.t ? f.t.a > 0 : f.c.k === 'ein';
  return { inn: sort(found.filter(inn)), out: sort(found.filter(f => !inn(f))) };
}
/* Zweiter Teil des Sparplans: Was nach der Anwaltsprüfung übrig bleibt, wird angelegt */
const isInvest = (s, id) => s.cats.find(c => c.id === id)?.k === 'anlage' && id !== examCat(s)?.id;
function investMonth(s, m) {
  const x = sums(s, m, null), e = s.exam, y = m.slice(0, 4), n = +m.slice(5), p = hasPlan(s, y) && n >= planFrom(s, y) ? s.plans[y] : null, paid = examPaid(s).get(m), booked = paid && !paid.hand ? paid.a : 0;
  const exam = Math.max(paid?.a || 0, m >= e.from && m < e.learn ? e.rate : isWork(e, m) ? e.keep : 0), acc = p && taxAccount(s, m).get(m), tax = acc ? acc.bal - acc.old : 0;      // negativ, wenn eine Steuerzahlung aus der Rückstellung kommt
  /* Rücklage für Rechnungen, die nicht jeden Monat kommen. Ist diesen Monat eine fällig, steckt sie schon in den Ausgaben. */
  const rare = p ? p.items.filter(i => i.r !== 1 && s.cats.find(c => c.id === i.c).k === 'aus' && !(i.c === 'steuern' && (p.tax.a || p.tax.s))) : [];
  const later = Math.max(0, Math.ceil(rare.reduce((z, i) => z + yearSum(i, planFrom(s, y)), 0) / (13 - planFrom(s, y))) - rare.reduce((z, i) => z + due(i, n), 0)), done = x.inv - booked;
  return { inn: x.inn, out: x.out, tax, later, exam, done, free: x.inn - x.out - tax - later - exam - done };
}
/* Den Rest als Posten «Geld anlegen» in die Jahresplanung */
function planInvest(s, { y, a, b }, amount) {
  const p = s.plans[y]; let c = ownCat(s.cats, 'anlegen');
  if (!c) s.cats.push(c = { ...NEW_CATS.find(z => z.id === 'anlegen') });
  p.items = p.items.filter(i => !isInvest(s, i.c));
  p.items.push({ id: uid(), n: 'Geld anlegen', c: c.id, a: amount, r: 1, m: a, e: b });
}
const examYears = s => Object.keys(s.plans).filter(y => y >= s.exam.from.slice(0, 4) && y <= shiftMonth(s.exam.learn, -1).slice(0, 4)).sort();
/* Die Sparrate steht immer als Posten in jeder Jahresplanung bis zum Lernbeginn und folgt dem Sparplan, bei jedem Laden und Speichern. Andere Posten derselben Kategorie fallen dabei weg, sonst zählte sie doppelt. */
function linkPlan(s) {
  const e = s.exam, on = !!e && e.rate > 0;
  if (on && !examCat(s)) s.cats.push({ ...NEW_CATS.find(c => c.id === 'pruefung') });
  const c = examCat(s)?.id, years = on ? examYears(s) : [], last = e && shiftMonth(e.learn, -1);
  for (const [y, p] of Object.entries(s.plans)) {
    const has = years.includes(y), old = p.items.find(i => i.id === 'pruefung');
    p.items = p.items.filter(i => i === old ? has : !(has && i.c === c));
    if (!has) continue;
    const item = { id: 'pruefung', n: 'Sparen für die Anwaltsprüfung', c, a: e.rate, r: 1, m: e.from.slice(0, 4) === y ? +e.from.slice(5) : 1, e: last.slice(0, 4) === y ? +last.slice(5) : 12 };
    if (old) Object.assign(old, item); else p.items.push(item);
  }
}
function readExam(x) {
  if (x === undefined || x === null) return undefined;
  const mon = m => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m), sum = a => Number.isSafeInteger(a) && a >= 0, log = x.log ?? {}, seen = new Set();
  const len = (n, min) => Number.isInteger(n) && n >= min && n <= FLOW_MAX, f = x.flow, flow = f ? { a: f.a, w: f.w, b: f.b, z: f.z } : null;
  if (![x.from, x.learn, x.exam, x.back].every(mon) || !(x.from < x.learn && x.learn <= x.exam && x.learn < x.back && x.exam <= x.back) || ![x.have, x.rate, x.pay].every(sum) || !Array.isArray(x.items) ||
    !x.items.every(i => i && typeof i.id === 'string' && !seen.has(i.id) && seen.add(i.id) && typeof i.n === 'string' && sum(i.a) && (i.r === 0 || i.r === 1)) || (flow && !(len(f.a, 1) && len(f.w, 0) && len(f.b, 0) && len(f.z, 0) && sum(x.keep ?? 0))) || typeof log !== 'object' || Array.isArray(log) || !Object.entries(log).every(([m, a]) => mon(m) && Number.isSafeInteger(a)))
    throw new Error('Die Datei ist keine gültige Sicherung des Finanzplaners.');
  return { from: x.from, learn: x.learn, ...(flow ? { ...flowDates(x.learn, flow), flow, keep: x.keep ?? 0 } : { exam: x.exam, back: x.back }), have: x.have, rate: x.rate, pay: x.pay, own: x.own !== false, items: x.items.map(i => ({ id: i.id, n: i.n, a: i.a, r: i.r })), log: { ...log } };
}

/* ---------- Reisen: üblicher Alltag und Mehrkosten ----------
   s.trips: from bis to = Reisetage, left = Restguthaben nach der Reise, tx = von Hand zugeordnete (true) oder ausgeschlossene (false) Buchungen.
   Kosten = Buchungen der Kategorie «Reisen» in dieser Zeit und bis 7 Tage davor, plus Rest der letzten Reise, minus Restguthaben.
   Üblicher Alltag = Tagesdurchschnitt der Tage zuhause im Referenzzeitraum × Reisetage, minus was in dieser Zeit ohnehin für den Alltag gebucht wurde. Der Rest der Kosten sind Mehrkosten.
   moves sind reine Rechengrössen: Sie verschieben den üblichen Alltag von «Reisen» in die Alltagskategorien. Die Buchungen bleiben, wie sie sind. */
const HOME = ['essen', 'lebensmittel', 'restaurant', 'verkehr', 'freizeit', 'bargeld'];
const travelCat = s => { const c = ownCat(s.cats, 'reisen'); return c?.k === 'aus' ? c : null; };
const homeCats = s => s.cats.filter(c => isDaily(c) && c !== travelCat(s));        // stehen als Alltag zur Wahl
/* Ohne eigene Wahl gilt für eine Unterkategorie, was für ihre Oberkategorie gilt */
const isHome = (s, c) => s.home[c.id] ?? s.home[c.p] ?? (HOME.includes(c.id) || HOME.includes(c.p));
function setHome(s, c, on) { const old = kidsOf(s, c).map(z => [z, isHome(s, z)]); delete s.home[c.id]; if (isHome(s, c) !== on) s.home[c.id] = on; for (const [z, was] of old) if (isHome(s, z) !== was) s.home[z.id] = was; }
const dayGap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const tripClash = (s, from, to, but) => s.trips.find(t => t !== but && t.from <= to && t.to >= from);
/* Betrag ohne Rundungsverlust auf n Teile verteilen */
const share = (a, n) => Array.from({ length: n }, (_, i) => Math.round(a * (i + 1) / n) - Math.round(a * i / n));
function tripInfo(s, tag = new Map()) {
  const cat = travelCat(s); if (!s.trips.length || !cat) return null;
  if (tag.has('reisen')) return tag.get('reisen');
  const kind = t => { if (!tag.has(t)) tag.set(t, catOf(s, t)); return tag.get(t); }, now = today(), till = dataTill(s), home = homeCats(s).filter(c => isHome(s, c)), owner = new Map(), dayOf = new Map(), moves = [];
  const list = [...s.trips].sort((p, q) => p.from.localeCompare(q.from) || (p.id < q.id ? -1 : 1)).map(t => ({ t, days: [], tx: [] }));
  for (const x of list) for (let d = x.t.from; d <= x.t.to; d = addDays(d, 1)) if (!dayOf.has(d)) { dayOf.set(d, x); x.days.push(d); }
  /* Tage zuhause: nur aus Monaten, die importiert sind */
  const spent = new Map(), months = new Set(); let first = '9999';
  for (const t of booked(s)) {
    const c = kind(t); if (t.d < first) first = t.d; months.add(t.d.slice(0, 7));
    if (home.includes(c)) { if (!spent.has(t.d)) spent.set(t.d, new Map()); const m = spent.get(t.d); m.set(c.id, (m.get(c.id) || 0) - t.a); }
    if (c !== cat) continue;
    const own = list.find(x => x.t.tx[t.id] === true) || [dayOf.get(t.d), list.find(x => x.t.from > t.d && x.t.from <= addDays(t.d, 7))].find(x => x && x.t.tx[t.id] !== false);
    if (own) { owner.set(t, own.t); own.tx.push(t); }
  }
  const average = (from, to) => {
    const by = new Map(home.map(c => [c.id, 0])); let n = 0;
    for (let d = from < first ? first : from; d <= to && d <= till; d = addDays(d, 1)) if (!dayOf.has(d) && months.has(d.slice(0, 7))) { n++; for (const [k, a] of spent.get(d) || []) by.set(k, by.get(k) + a); }
    return { n, by: new Map([...by].map(([k, a]) => [k, Math.max(0, a / Math.max(1, n))])) };
  };
  /* Zuerst gilt der Referenzzeitraum. Fehlen dort Buchungen: ein halbes Jahr vor der Reise. Gibt es davor kaum Buchungen, zählt auch die Zeit danach. */
  const norm = average(...refDays(s)), byRef = norm.n >= 14;
  const usual = (from, to) => { if (byRef) return norm.by; const y = from <= till ? addDays(from, -1) : till, x = addDays(y, -179), a = average(x, y), b = a.n >= 28 ? a : average(x, addDays(to, 180)); return b.n >= 14 ? b.by : null; };
  let carry = 0;
  for (const x of list) {
    const { t } = x, past = x.days.filter(d => d <= now), by = past.length ? usual(t.from, t.to) : null;
    x.carry = carry; x.gross = x.tx.reduce((n, z) => n - z.a, carry); x.left = Math.min(t.left, Math.max(0, x.gross)); x.cost = x.gross - x.left; x.past = past.length;
    const real = new Map(home.map(c => [c.id, past.reduce((n, d) => n + (spent.get(d)?.get(c.id) || 0), 0)])), sum = m => [...m.values()].reduce((n, a) => n + a, 0);
    x.usual = by && Math.round(sum(by) * past.length); x.real = Math.max(0, sum(real)); x.est = by && Math.min(Math.max(0, x.usual - x.real), Math.max(0, x.cost)); x.extra = x.cost - (x.est || 0);
    if (carry) moves.push({ d: t.from, c: cat.id, a: -carry });
    if (x.est) {
      const miss = home.map(c => [c.id, Math.max(0, by.get(c.id) * past.length - real.get(c.id))]), total = miss.reduce((n, m) => n + m[1], 0); let run = 0, done = 0;
      for (const [c, m] of miss) { run += m; const upto = Math.round(x.est * run / total); share(upto - done, past.length).forEach((a, i) => { if (a) moves.push({ d: past[i], c, a: -a }); }); done = upto; }
    }
    /* Abgezogen wird zuerst von der spätesten Zahlung, meist der Überweisung vor der Abreise */
    let cut = (x.est || 0) + x.left;
    for (const p of [...x.tx.filter(z => z.a < 0).map(z => ({ d: z.d, v: -z.a })), { d: t.from, v: carry }].sort((p, q) => q.d.localeCompare(p.d))) { const v = Math.min(cut, p.v); if (v) moves.push({ d: p.d, c: cat.id, a: v }); cut -= v; }
    carry = x.left;
  }
  const info = { cat, list, moves, owner, byRef, perDay: usual(addDays(till, 1), till) };
  tag.set('reisen', info); return info;
}
function readTrips(list) {
  if (list === undefined || list === null) return [];
  const day = d => typeof d === 'string' && parseDate(d) === d, seen = new Set();
  if (!Array.isArray(list) || !list.every(t => t && typeof t.id === 'string' && /^[^:]+$/.test(t.id) && !seen.has(t.id) && seen.add(t.id) && typeof t.n === 'string' && day(t.from) && day(t.to) && t.from <= t.to && dayGap(t.from, t.to) <= 366 &&
    Number.isSafeInteger(t.left) && t.left >= 0 && t.tx && typeof t.tx === 'object' && Object.values(t.tx).every(v => typeof v === 'boolean'))) throw new Error('Die Datei ist keine gültige Sicherung des Finanzplaners.');
  return list.map(t => ({ id: t.id, n: t.n, from: t.from, to: t.to, left: t.left, tx: { ...t.tx } }));
}

/* ---------- Rückblick: ein Monat oder eine Woche, verglichen mit dem Rahmen ----------
   Rahmen einer Kategorie = Budget. Wo keines steht, der eigene Durchschnitt im Referenzzeitraum, ohne den betrachteten Monat oder die Woche selbst.
   Verglichen wird nur der Alltag. Fixkosten lassen sich von Monat zu Monat kaum beeinflussen. */
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const weekOf = d => addDays(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));      // Montag dieser Woche
const isDaily = c => c.k === 'aus' && c.id !== OPEN && !isFixed(c);
const dataTill = s => { const now = today(); return s.tx.reduce((m, t) => t.d > m && t.d <= now ? t.d : m, ''); };
const spanOf = (scope, key) => scope === 'woche' ? [key, addDays(key, 6)] : [key + '-01', key + '-' + String(daysIn(key.slice(0, 4), +key.slice(5))).padStart(2, '0')];
const shiftSpan = (scope, key, n) => scope === 'woche' ? addDays(key, 7 * n) : shiftMonth(key, n);
/* tag merkt sich Kategorien und Reisen über mehrere Aufrufe während desselben Zeichnens. Sobald Reisen erfasst sind, stehen sie getrennt vom Alltag. */
function review(s, scope, key, tag = new Map()) {
  const week = scope === 'woche', [a, b] = spanOf(scope, key), till = dataTill(s), first = firstDay(s), kind = t => { if (!tag.has(t)) tag.set(t, catOf(s, t)); return tag.get(t); }, trips = tripInfo(s, tag), travel = travelCat(s), list = booked(s);
  /* Am Ende eines Zeitraums gibt es oft ein paar Tage keine Buchung, er gilt trotzdem als vollständig */
  const done = today() > b && till >= addDays(b, week ? -2 : -3);
  const part = ([x, y]) => { const by = new Map(), est = new Map(); let n = 0, fixed = 0, away = 0, loose = 0; for (const t of list) if (t.d >= x && t.d <= y && t.d <= till) { const c = kind(t); n++; if (c === travel && !trips?.owner.has(t)) loose -= t.a; if (c === travel && trips) away -= t.a; else if (isDaily(c)) by.set(c.id, [...(by.get(c.id) || []), t]); else if (c.k === 'aus' && c.id !== OPEN) fixed -= t.a; }
    for (const m of trips?.moves || []) if (m.d >= x && m.d <= y && m.d <= till) { if (m.c === trips.cat.id) away -= m.a; else { n++; est.set(m.c, (est.get(m.c) || 0) - m.a); } }
    return { by, est, n, fixed, away, loose }; };
  const now = part([a, b]), sum = l => (l || []).reduce((n, t) => n - t.a, 0), all = (p, l) => l.reduce((n, c) => n + sum(p.by.get(c.id)) + (p.est.get(c.id) || 0), 0), prior = [], fixed = [], [ra, rb] = refDays(s);
  for (let i = 1; i <= (week ? 8 : 6); i++) { const k = shiftSpan(scope, key, -i), [x, y] = spanOf(scope, k); if (first > (week ? x : addDays(x, 4))) break; const p = part([x, y]); if (p.n) prior.push(p); }
  for (let k = week ? weekOf(addDays(ra, 6)) : ra.slice(0, 7); spanOf(scope, k)[1] <= rb; k = shiftSpan(scope, k, 1)) { if (k === key || !isWhole(first, till, spanOf(scope, k), week)) continue; const p = part(spanOf(scope, k)); if (p.n) fixed.push({ ...p, k }); }
  const byRef = fixed.length >= (week ? 2 : 1), refs = byRef ? fixed : prior;
  const known = refs.length >= (week ? 2 : 1), m = a.slice(0, 7), pb = planBudget(s, m), items = pb ? s.plans[m.slice(0, 4)].items : [], days = daysIn(m.slice(0, 4), +m.slice(5));
  /* Für eine Woche zählt vom Budget nur, was jeden Monat anfällt */
  const lim = limits(s, c => !pb ? c.b : week ? items.filter(i => i.c === c.id && i.r === 1).reduce((n, i) => n + due(i, +m.slice(5)), 0) : pb.get(c.id) || 0, !!pb), scale = v => week ? Math.round(v * 7 / days) : v;
  const mean = f => refs.reduce((n, r) => n + f(r), 0) / refs.length, min = week ? 1000 : 2000, rows = [], heads = new Map();
  /* Hat nur die Oberkategorie ein Budget, werden ihre Unterkategorien ohne eigenes zusammen damit verglichen. So zählt jedes Budget und jede Ausgabe genau einmal. */
  for (const c of s.cats.filter(c => isDaily(c) && !(trips && c === travel))) { const up = parentOf(s, c), to = up && !lim.get(c) && lim.rest(up) > 0 ? up : c; heads.set(to, [...heads.get(to) || [], c]); }
  for (const [c, l] of heads) {
    const tx = l.flatMap(z => now.by.get(z.id) || []).sort((p, q) => p.a - q.a), est = l.reduce((n, z) => n + (now.est.get(z.id) || 0), 0), spent = sum(tx) + est, set = scale(lim.rest(c)), usual = known ? Math.max(0, Math.round(mean(r => all(r, l)))) : null, full = refs.filter(r => !l.some(z => r.est.get(z.id))), yard = set || usual;
    if (!tx.length && !est && !yard) continue;
    let streak = 0; if (set) for (const r of prior) { if (all(r, l) > set * 1.1) streak++; else break; }
    const kids = kidsOf(s, c).length, name = !kids || l.length > kids ? c.n : l.length > 1 ? c.n + ', Rest' : c.n + ' allgemein';
    rows.push({ c, name, key: l.length > 1 ? 'g:' + c.id : c.id, tx, est, spent, yard, set: set > 0, diff: yard === null ? 0 : spent - yard, streak, n: tx.length, usualN: known && full.length ? full.reduce((n, r) => n + l.reduce((x, z) => x + (r.by.get(z.id) || []).length, 0), 0) / full.length : 0, usual });
  }
  const over = r => r.yard !== null && r.diff >= min && r.diff >= r.yard * 0.1, spent = rows.reduce((n, r) => n + r.spent, 0), comparable = rows.some(r => r.yard !== null), frame = rows.reduce((n, r) => n + (r.yard || 0), 0);
  const worse = rows.filter(over).sort((p, q) => q.diff - p.diff), better = done ? rows.filter(r => r.yard && -r.diff >= min && -r.diff >= r.yard * 0.1).sort((p, q) => p.diff - q.diff) : [];
  return { scope, key, a, b, done, till, min, rows, spentOf: c => all(now, [c]), estOf: c => now.est.get(c.id) || 0, txOf: c => now.by.get(c.id) || [], worse, better, spent, frame, comparable, diff: spent - frame, fixed: now.fixed, n: now.n, away: now.away, loose: now.loose, split: !!trips,
    trips: (trips?.list || []).filter(x => (x.t.from <= b && x.t.to >= a) || x.tx.some(t => t.d >= a && t.d <= b)), refs: refs.length, ref: byRef ? { from: fixed[0].k, to: fixed.at(-1).k, inside: fixed[0].k < key && key < fixed.at(-1).k } : null, budgets: rows.some(r => r.set), usuals: rows.some(r => !r.set && r.yard !== null) };
}
/* Woran lag es? Eine grosse Buchung, öfter als sonst oder teurer als sonst */
function cause(r) {
  if (r.est) return null;                                 // mit geschätztem Anteil sagt die Anzahl Buchungen nichts aus
  const top = -(r.tx[0]?.a || 0), avg = r.spent / Math.max(1, r.n), was = r.usualN ? r.usual / r.usualN : 0;
  if (r.n > 1 && top >= r.diff && top >= r.spent * 0.5) return { k: 'gross', t: r.tx[0] };
  if (r.usualN && r.n - r.usualN >= 1 && r.n >= r.usualN * 1.25) return { k: 'oft', n: r.n, was: Math.round(r.usualN) };
  if (was && r.n > 1 && avg >= was * 1.15) return { k: 'teuer', avg, was };
  return null;
}
/* Buchungen nach Händler zusammengefasst, grösste Summe zuerst */
function places(tx) {
  const by = new Map();
  for (const t of tx) { const n = guessWord(t.t) || t.t.slice(0, 40) || 'Ohne Text', k = n.toLowerCase(), o = by.get(k) || { n, count: 0, sum: 0 }; o.count++; o.sum -= t.a; by.set(k, o); }
  return [...by.values()].sort((p, q) => q.sum - p.sum);
}

/* ---------- Übersicht seit einem Monat: wofür das Geld gebraucht wurde ----------
   Zusammengezählt aus den einzelnen Monaten, damit dieselben Zahlen wie im Rückblick herauskommen, auch mit Reisen. */
const SINCE = '2026-07';
/* Ganze Monate ab from, für die alle Buchungen da sind. Nur sie zählen für einen Schnitt. Ein Monat ohne jede Buchung ist eine Lücke im Import. */
function wholeMonths(s, from) {
  const till = dataTill(s), first = firstDay(s), has = new Set(s.tx.map(t => t.d.slice(0, 7))), out = [];
  for (let m = from; m <= till.slice(0, 7); m = shiftMonth(m, 1)) if (has.has(m) && isWhole(first, till, spanOf('monat', m))) out.push(m);
  return out;
}
/* Was in einem Monat üblich ist, je Kategorie: Schnitt der ganzen Monate im Referenzzeitraum ohne den Monat selbst, sonst der sechs Monate davor.
   Reisen bleiben weg, sie fallen nicht jeden Monat an. null, solange es keinen solchen Monat gibt. */
function usualMonth(s, key) {
  const { from, to } = refOf(s), pick = (a, b) => wholeMonths(s, a).filter(m => m <= b && m !== key); let ms = pick(from, to);
  if (!ms.length) ms = pick(shiftMonth(key, -6), shiftMonth(key, -1));
  if (!ms.length) return null;
  const trips = tripInfo(s), per = ms.map(m => sums(s, m, trips)), travel = travelCat(s);
  return { months: ms, by: new Map(s.cats.filter(c => c.k === 'aus' && c !== travel).map(c => [c.id, per.reduce((n, x) => n - x.by.get(c.id), 0) / ms.length])) };
}
/* Alltag eines Monats nach Wochen, Montag bis Sonntag, am Rand des Monats kürzer. Ohne Fixkosten und Reisen, wie im Rückblick. by = Kategorie -> Betrag, tx = Buchungen */
function weeksIn(s, m) {
  const [a, b] = spanOf('monat', m), till = dataTill(s), trips = tripInfo(s), travel = travelCat(s), out = [], day = t => isDaily(t) && t !== travel;
  const list = booked(s).filter(t => t.d >= a && t.d <= b && t.d <= till && day(catOf(s, t))), moves = (trips?.moves || []).filter(z => z.d >= a && z.d <= b && z.d <= till && z.c !== travel?.id);
  for (let x = a; x <= b && x <= till; ) {
    const y = [addDays(weekOf(x), 6), b].sort()[0], inside = z => z.d >= x && z.d <= y, tx = list.filter(inside), by = new Map();
    for (const t of tx) { const c = catOf(s, t).id; by.set(c, (by.get(c) || 0) - t.a); }
    for (const z of moves.filter(inside)) by.set(z.c, (by.get(z.c) || 0) - z.a);
    out.push({ a: x, b: y, sum: [...by.values()].reduce((n, v) => n + v, 0), by, tx }); x = addDays(y, 1);
  }
  return out;
}
/* Was ein Monat mit Planung zur Steuerrückstellung beiträgt. Sie zählt zu den Ausgaben, auch ohne Buchung, und eine Steuerzahlung daraus zählt nicht nochmals. */
const taxShift = (s, m) => { const a = planBudget(s, m) && taxCat(s) && taxAccount(s, m).get(m); return a ? a.bal - a.old : 0; };
/* to = letzter Monat, der zählt. Ohne to bis zur letzten Buchung, auch mit einem angebrochenen Monat. */
function spentSince(s, from, to) {
  const trips = tripInfo(s), till = to ? spanOf('monat', to)[1] : dataTill(s), first = firstDay(s), by = new Map(), est = new Map(), tx = new Map(); let inn = 0, out = 0, inv = 0;
  for (let m = from; m <= till.slice(0, 7); m = shiftMonth(m, 1)) {
    const x = sums(s, m, trips), tax = taxShift(s, m); inn += x.inn; out += x.out + x.shift + tax; inv += x.inv;
    for (const [c, a] of x.by) by.set(c, (by.get(c) || 0) - a);
    if (tax) by.set(taxCat(s).id, by.get(taxCat(s).id) + tax);
    for (const [c, a] of x.est) est.set(c, (est.get(c) || 0) + a);
  }
  const a = first > from + '-01' ? first : from + '-01', late = first > addDays(from + '-01', 4);
  for (const t of booked(s)) if (t.d >= from + '-01' && t.d.slice(0, 7) <= till.slice(0, 7)) { const c = catOf(s, t).id; tx.set(c, [...tx.get(c) || [], t]); }
  /* Dauer in Monaten: angebrochene Monate nach Tagen, damit der Durchschnitt stimmt */
  let months = 0; for (let m = a.slice(0, 7); m <= till.slice(0, 7); m = shiftMonth(m, 1)) { const [x, y] = spanOf('monat', m), lo = late && x < a ? a : x, hi = y > till ? till : y; months += (dayGap(lo, hi) + 1) / (dayGap(x, y) + 1); }
  return { from: late ? a : from + '-01', late, till, months, inn, out, inv, spent: c => by.get(c.id) || 0, est: c => est.get(c.id) || 0, tx: c => tx.get(c.id) || [], n: [...tx.values()].reduce((n, l) => n + l.length, 0) };
}

/* ---------- Startseite: was zu tun ist und was als Nächstes bezahlt werden muss ---------- */
const STALE = 14;                                         // so viele Tage nach dem letzten Import erinnert die Startseite daran
/* Höchstens drei Aufgaben: Sparrate des laufenden Monats, Buchungen ohne Kategorie, alter Import */
function todos(s, x = s.exam && examStatus(s)) {
  const out = [], till = dataTill(s), rate = !x ? 0 : x.phase === 'sparen' && x.total < x.target ? s.exam.rate : x.work ? x.keep : 0;
  if (rate > 0 && x.paid < rate) out.push({ k: 'rate', a: rate - x.paid, part: x.paid > 0 });
  const n = s.tx.filter(t => t.d >= SINCE + '-01' && partsOf(s, t).some(z => catOf(s, z).id === OPEN)).length;
  if (n) out.push({ k: 'offen', n });
  /* Kommen Buchungen aus Mails, dient der Auszug nur noch der Kontrolle: einmal im Monat genügt. */
  const mails = s.tx.some(t => t.m), base = mails ? s.tx.reduce((m, t) => !fromMail(t) && t.d > m && t.d <= today() ? t.d : m, '') : till;
  const last = s.imports.reduce((m, i) => i.at > m && i.at <= today() ? i.at : m, base), old = last ? dayGap(last, today()) : 0;
  if (old >= (mails ? 31 : STALE)) out.push({ k: 'import', n: old });
  return out;
}
/* Die nächsten Rechnungen, die nur ein- oder zweimal im Jahr kommen. Was diesen Monat schon gebucht ist, fällt weg. */
function nextBills(s, max = 3, now = thisMonth()) {
  const out = [], done = i => s.tx.some(t => t.d.startsWith(now) && catOf(s, t).id === i.c && Math.abs(-t.a - i.a) <= i.a * 0.1);
  for (const [y, p] of Object.entries(s.plans)) for (const i of p.items) if (i.r >= 6 && s.cats.find(c => c.id === i.c)?.k === 'aus') for (let n = planFrom(s, y); n <= 12; n++) {
    const m = y + '-' + String(n).padStart(2, '0'), a = due(i, n);
    if (a > 0 && m >= now && !(m === now && done(i))) out.push({ i, y, m, a });
  }
  return out.sort((p, q) => p.m.localeCompare(q.m) || q.a - p.a).slice(0, max);
}

/* ---------- Speicher: nur dieser Browser auf diesem Gerät ---------- */
function checkState(o) {
  const str = x => typeof x === 'string', ok = o && Number.isInteger(o.v) && o.v >= 1 && o.v <= DATA_V && Array.isArray(o.tx) && Array.isArray(o.cats) && Array.isArray(o.rules) &&
    o.tx.every(t => t && /^\d{4}-(0[1-9]|1[0-2])-\d\d$/.test(t.d) && str(t.t) && Number.isSafeInteger(t.a)) &&
    o.cats.every(c => c && str(c.id) && str(c.n) && ['ein', 'aus', 'anlage', 'neutral'].includes(c.k) && Number.isSafeInteger(c.b)) &&
    o.rules.every(r => r && str(r.w) && r.w.trim() && str(r.c)) && o.cats.some(c => c.id === OPEN);
  const plans = ok ? o.plans ?? {} : null, month = x => Number.isInteger(x) && x >= 1 && x <= 12, whole = Number.isSafeInteger;
  const plansOk = ok && typeof plans === 'object' && !Array.isArray(plans) && Object.entries(plans).every(([y, q]) => /^\d{4}$/.test(y) && q && whole(q.start) && whole(q.goal) && q.goal >= 0 && Array.isArray(q.items) &&
    q.items.every(i => i && str(i.n) && o.cats.some(c => c.id === i.c) && whole(i.a) && i.a >= 0 && RHYTHM.some(([v]) => v === i.r) && month(i.m) && month(i.e)) &&
    (q.tax === undefined || (q.tax && whole(q.tax.a) && q.tax.a >= 0 && month(q.tax.m) && whole(q.tax.s) && q.tax.s >= 0)));
  const worth = ok && o.worth || {}, worthOk = ['bank', 'inv'].every(k => worth[k] === undefined || (worth[k] && whole(worth[k].a) && /^\d{4}-(0[1-9]|1[0-2])-\d\d$/.test(worth[k].d)));
  if (!plansOk || !worthOk) throw new Error('Die Datei ist keine gültige Sicherung des Finanzplaners.');
  const exam = readExam(o.exam), trips = readTrips(o.trips), home = Object.fromEntries(Object.entries(o.home || {}).filter(([, on]) => typeof on === 'boolean'));
  const isMonth = m => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m), r = o.ref, span = r && isMonth(r.from) && isMonth(r.to) && r.from <= r.to && gapOf(r.from, r.to) < REF_MAX && (r.from !== REF.from || r.to !== REF.to) ? { from: r.from, to: r.to } : null;
  const seen = new Set(), known = o.v >= 3 && o.tx.every(t => str(t.id) && !seen.has(t.id) && seen.add(t.id)), ref = t => t.i ? String(t.i) : '';
  const tx = known ? o.tx.map(t => ({ id: t.id, d: t.d, t: t.t, a: t.a, ...(str(t.c) ? { c: t.c } : {}), i: ref(t), ...(/^[0-9a-f]{32}$/.test(t.m) ? { m: t.m } : {}) })) : addTx([], o.tx.map(t => ({ ...t, c: str(t.c) ? t.c : '', i: ref(t) })));
  const imports = (Array.isArray(o.imports) ? o.imports : []).map(x => ({ id: String(x.id), n: String(x.n), at: String(x.at) }));
  const cats = cleanTops(withNewCats(o.cats.map(c => ({ id: c.id, n: c.n, k: c.k, b: c.b, ...(o.v < 9 ? {} : c.top === true ? { top: true } : str(c.p) ? { p: c.p } : {}) })), o.v));
  const start = { exam }; setBegin(start, o.v < 14 ? BEGIN : isMonth(o.begin) ? o.begin : ''); if (o.v >= 14 && exam) exam.from = o.exam.from;      // nur beim Umstieg geht der Sparstart mit
  const state = { v: DATA_V, tx, trips, home, ...(start.begin ? { begin: start.begin } : {}), ...(span ? { ref: span } : {}), ...(exam ? { exam } : {}), worth: Object.fromEntries(['bank', 'inv'].filter(k => worth[k]).map(k => [k, { a: worth[k].a, d: worth[k].d }])),
    plans: Object.fromEntries(Object.entries(plans).map(([y, q]) => [y, { start: q.start, goal: q.goal, tax: q.tax ? { a: q.tax.a, m: q.tax.m, s: q.tax.s } : noTax(), items: q.items.map((i, n) => ({ id: o.v >= 3 && str(i.id) ? i.id : 'alt' + n, n: i.n, c: i.c, a: i.a, r: i.r, m: i.m, e: i.e, ...(q.base && str(i.f) ? { f: i.f, ...(i.own === true ? { own: true } : {}) } : {}) })),
      ...(q.base ? { base: { s: q.base.s === true, t: q.base.t === true }, gone: (Array.isArray(q.gone) ? q.gone : []).filter(str) } : {}) }])), rules: o.rules.map(r => { const l = readShares(r.s); return cleanRule(cats, { w: r.w, c: r.c, ...(r.ki === true ? { ki: true } : {}), ...(r.d === 'in' ? { d: 'in' } : {}), ...(l && r.d !== 'in' ? { s: l } : {}) }); }), imports, cats };
  if (state.exam) linkPlan(state);
  followPlans(state); return state;
}
let afterImport = null;                                   // Zuordnen mit Claude, nur in der Web-App
let afterSave = null;                                     // Abgleich, nur in der Web-App
let S = emptyState(), demo = false, broken = false, error = '';
let lastRaw = null;                                       // zuletzt gelesener oder geschriebener Stand, um Änderungen aus anderen Fenstern zu erkennen
const OPEN_KEY = 'finanzplaner-import-v1';                // geprüfter, aber noch nicht übernommener Auszug, damit er das Schliessen übersteht
function load() {
  try { const raw = lastRaw = localStorage.getItem(KEY); if (raw) S = checkState(JSON.parse(raw)); }
  catch { broken = true; error = 'Die gespeicherten Daten konnten nicht gelesen werden. Es wird nichts überschrieben. Lade unter «Einstellungen» eine Sicherung.'; }
  jump();
}
/* Ein eingefrorenes Fenster verpasst, was ein anderes gespeichert hat. Ohne das würde es mit seinem alten Stand neue Buchungen überschreiben. */
function refresh() {
  if (demo || broken) return false;
  try { const raw = localStorage.getItem(KEY); if (raw === lastRaw) return false; S = raw ? checkState(JSON.parse(raw)) : emptyState(); lastRaw = raw; return true; }
  catch { return false; }
}
function keepOpen(pre) { try { if (pre) localStorage.setItem(OPEN_KEY, JSON.stringify(pre)); else localStorage.removeItem(OPEN_KEY); } catch { /* zu gross zum Merken, dann bleibt er nur bis zum Schliessen */ } }
const OKAY_KEY = 'finanzplaner-nicht-doppelt-v1';         // Importpaare, die laut Nutzer nicht doppelt sind
function readOkay() { try { const x = JSON.parse(localStorage.getItem(OKAY_KEY)); return Array.isArray(x) ? x : []; } catch { return []; } }
let doubleMemo = {};
function okayPairs(list) { try { localStorage.setItem(OKAY_KEY, JSON.stringify([...new Set([...readOkay(), ...list])])); } catch { /* fragt dann nochmals */ } doubleMemo = {}; }
function doubles() {
  if (demo) return [];
  if (doubleMemo.tx !== S.tx || doubleMemo.n !== S.tx.length) doubleMemo = { tx: S.tx, n: S.tx.length, sets: findDoubles(S, readOkay()) };
  return doubleMemo.sets;
}
function readOpen() { try { const p = JSON.parse(localStorage.getItem(OPEN_KEY)); return p && typeof p.name === 'string' && (p.camt || p.csv) ? p : null; } catch { return null; } }
function jump() {
  const last = S.tx.reduce((m, t) => t.d > m ? t.d : m, '');
  ui.month = last ? last.slice(0, 7) : thisMonth();
}
function save() {
  if (S.exam) linkPlan(S);
  followPlans(S);
  if (demo || broken) return demo;
  try { const raw = JSON.stringify(S); localStorage.setItem(KEY, raw); if (localStorage.getItem(KEY) !== raw) throw new Error(); lastRaw = raw; error = ''; afterSave?.(); return true; }
  catch { error = 'Achtung: Der Browser konnte die letzte Änderung nicht speichern. Bitte jetzt unter «Einstellungen» eine Sicherung speichern.'; return false; }
}
