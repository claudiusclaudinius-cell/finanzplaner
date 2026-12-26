/* ---------- Händler im Buchungstext erkennen ----------
   Alles hier läuft nur auf dem Gerät. DIRECTORY ist ein öffentliches Verzeichnis von Geschäften im Raum Zürich aus Overture Maps, Foursquare und AllThePlaces (Lizenzen: https://github.com/claudiusclaudinius-cell/finanzplaner/tree/main/quelle/verzeichnis/LIZENZ.md), je Kategorie eine Zeile. */
const wordSet = s => new Set(s.split(' ').flatMap(w => [w, flat(w)]));
/* Steht vor dem Namen und gehört nicht dazu */
const LEAD = wordSet('einkauf online-einkauf onlineeinkauf kauf kartenzahlung kartenkauf zahlung bezahlung zahlungsauftrag debitkarte kreditkarte karte e-banking ebanking auftrag dauerauftrag gutschrift belastung lastschrift basislastschrift abbuchung vergütung überweisung twint maestro visa mastercard debit credit v-pay pos kontaktlos zu zugunsten gunsten an bei von vom am der die das nr chf eur usd mobile ebill online dienstleistung dienstleistungen kst kostenstelle paypal sumup zettle sq stripe inland ausland');
/* Beendet den Namen */
const STOP = wordSet('karte karten-nr kartennr kartennummer kartenzahlung datum uhr vom am mitteilung mitteilungen referenz ref referenznummer rechnung rechnungsnummer konto iban valuta chf eur usd betrag kurs zahlungszweck grund');
const COMPANY = wordSet('ag gmbh sa sàrl sarl sagl kg kig ltd inc llc co genossenschaft stiftung verein verband verlag hochschule universität schule gemeinde stadt kanton amt restaurant café cafe bar bistro kiosk shop store laden markt garage praxis coiffeur salon studio atelier hotel pizzeria bäckerei apotheke drogerie blumen buchhandlung reinigung kino theater museum club center zentrum service services');
const CARD = /(^|[^\p{L}])(einkauf|online-einkauf|kauf|kartenzahlung|kartenkauf|debitkarte|kreditkarte|maestro|visa|mastercard|v-pay|kartennr|karten-nr)(?!\p{L})/iu;
const BILL = /(^|[^\p{L}])(ebill|lastschrift|basislastschrift)(?!\p{L})/iu;
const TRANSFER = /(^|[^\p{L}])(twint|vergütung|dauerauftrag|überweisung|zahlung|zahlungsauftrag|auftrag|gutschrift|e-banking|ebanking|zugunsten|gunsten)(?!\p{L})/iu;
const PHONE = /(\+|00)\d{2}[\s\d]{8,}|(^|\D)07\d[\s/.]?\d{3}[\s.]?\d{2}[\s.]?\d{2}(?!\d)|\S@\S/;
const NAMES = wordSet('adrian agnes albert alessandro alessia alex alexander alexandra alfred alice alina amélie amelie ana andrea andreas andrin angela angelo anita anja anna annina anne annemarie anton antonio ariane armin arthur astrid aurora barbara bastian beat beatrice beatrix ben benjamin bernadette bernhard bettina bianca björn bruno brigitte carina carla carlo carlos carmen carolina caroline cécile céline celine chantal charlotte chiara christa christian christina christine christoph christopher clara claudia claudio claudius corina corinne cornelia cyril damian damiano daniel daniela daniele dario david deborah denis denise diana diego dieter dominic dominik dominique doris edith eduard elena eliane elias elif elin elisa elisabeth ella emil emilia emily emma eric erich erik erika ernst esther eva evelyn evelyne fabian fabienne fabio fabrizio felix fiona flavia flavio florian francesca francesco francisco franco frank franz franziska frieda fritz gabriel gabriela gabriele georg gerhard gian gianluca gina giorgio giovanni giulia giuseppe gregor guido hannah hanna hans hansjörg hanspeter heidi heinz helen helena helene helga henri herbert hermann hugo ines irene iris isabel isabella isabelle ivan ivana ivo jacqueline jakob jan jana janine jannik jean jennifer jens jessica joël joel johanna johannes john jonas jonathan jörg jorge josef josé jose joshua judith julia julian julie jürg jürgen karin karl katharina kathrin katja katrin kevin kilian klara klaus kurt lara lars laura laurent lea leandro lena leo leon leonie levin lia liam lily lina linda linus lisa livia livio lorena lorenzo louis louisa luana luca lucas lucia luciano luis luisa lukas luna lynn magdalena maja malin manfred manuel manuela marc marcel marcela marcella marco marcus margrit maria marianne marie marina mario marion markus marlene martin martina matteo matthias maurice mauro max maya melanie melissa mia micha michael michaela michel michèle michelle miguel mila milena milan mirco miriam mirjam mohamed mohammed monica monika moritz nadia nadine nadja natalie nathalie nelson nico nicola nicolas nicole nils nina noah noel noemi noémie nora norbert olivia oliver olivier oscar otto pablo pascal patricia patrick patrik paul paula paulo pedro peter petra philipp philippe pia pierre pirmin rahel ralf ralph ramon raphael rebecca rebekka regina regula reinhard remo renata renate rené rene reto ricardo richard rita robert roberto robin roger roland rolf roman romana romina rosa rosmarie ruben rudolf ruth sabine sabrina salome samira samuel sandra sandro sara sarah sascha sebastian selina severin sibylle silas silvan silvia silvio simon simona simone sina sofia sonja sophia sophie stefan stefania stefanie stefano stephan stephanie susanna susanne sven sylvia tamara tanja tatjana teresa theo theresa thomas tim timo tina tobias tom ueli ulrich urs ursina ursula valentin valentina valeria valérie vanessa vera verena veronika victor viktor viktoria vincent vivienne walter werner wolfgang xaver yanick yannick yves yvonne zoe zoé');
const bare = w => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

/* Zusammenhängender Name aus dem Buchungstext, höchstens vier Wörter und nie mit einer Ziffer. Er kommt genau so im Text vor, damit er auch als Regel taugt. */
function merchantName(text) {
  const out = [];
  for (const raw of text.replace(/[*|]/g, ' ').split(/\s+/)) {
    const b = bare(raw), code = /^(\p{L}[\p{L}&'’.]{2,})[-_#/]\d+[,;]?$/u.exec(raw), clean = code ? code[1] : raw.replace(/[,;:.)]+$/, '');
    if (!out.length && (!b || LEAD.has(b) || STOP.has(b) || /^x+$/.test(b) || (/\d/.test(raw) && !code) || !/\p{L}/u.test(raw) || /@/.test(raw))) continue;
    if (out.length && ((!b && !/^[&+]$/.test(raw)) || STOP.has(b) || /^x{3,}$/.test(b) || /@/.test(raw) || (/\d/.test(raw) && !code) || /^[(\[]/.test(raw) || !(/\p{L}/u.test(raw) || /^[&+]$/.test(raw)))) break;
    out.push(out.length ? clean : clean.replace(/^[^\p{L}]+/u, ''));
    if (code || /[,;:)]$/.test(raw) || out.length === 4) break;
  }
  while (out.length && !/\p{L}/u.test(out.at(-1))) out.pop();
  const n = out.join(' ').slice(0, 60).trim();
  return n.length >= 3 && hasWord(text.toLowerCase(), n.toLowerCase()) ? n : '';
}
/* send: darf hinaus. known: Die Zahlungsart ist eindeutig, sonst sendet die App nicht von selbst. */
function judge(text, name) {
  const parts = name.split(/[\s\-/]+/).map(bare), firm = parts.some(w => COMPANY.has(w)), person = parts.some(w => NAMES.has(w)), twint = hasWord(text.toLowerCase(), 'twint');
  if (PHONE.test(text)) return { send: false, known: true };
  if (firm) return { send: true, known: true };
  if (CARD.test(text)) return { send: !(twint && person), known: true };
  if (BILL.test(text)) return { send: !person, known: true };
  return TRANSFER.test(text) ? { send: false, known: true } : { send: !person, known: false };
}
/* ---------- Verzeichnis ---------- */
const DIRECTORY = `/*VERZEICHNIS*/`;
const FORMS = wordSet('ag gmbh sa sàrl sarl sagl kg kig ltd inc llc co cie');
/* Allgemeine Wörter allein bezeichnen kein Geschäft */
const COMMON = wordSet('restaurant ristorante restaurants café cafe caffè bar bistro lounge pub club grill take away takeaway pizzeria pizza kebab kebap imbiss hotel gasthof gasthaus shop store laden markt market boutique mode coiffeur coiffure hair hairstyling beauty kosmetik nails nail studio salon atelier garage auto autos carrosserie praxis zentrum center centre haus house home swiss schweiz switzerland suisse zürich zurich zuerich zh ch the and und der die das zum zur am im in by la le il el casa team service services group stadt bahnhof post online einkauf sport sports fitness gym yoga spa massage physiotherapie bäckerei metzgerei apotheke drogerie kiosk food foods kitchen küche garten blumen kino theater museum galerie gallery parkhaus parking taxi reisen travel');
const tokens = s => flat(s.toLowerCase()).replace(/['’`]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
const lead = l => { let i = 0; while (i < l.length - 1 && LEAD.has(l[i])) i++; return l.slice(i); };
/* Betrieb nach dem Namen, zum Beispiel «Seeapotheke» oder «Quartierrestaurant». Nur als Wortende, das eigenständige Wort steht schon bei den bekannten Namen. */
const ENDINGS = [['lebensmittel', 'baeckerei|baeckereien|metzgerei|konditorei|confiserie|kaeserei|molkerei|hofladen|dorfladen|quartierladen'], ['restaurant', 'restaurant|pizzeria|kebab|beiz|kafi|kaffee|stuebli|braeu|grill|imbiss|gelateria'], ['gesundheit', 'apotheke|drogerie|optik|optiker|zahnarzt|zahnaerzte|zahnarztpraxis|arztpraxis|praxis|klinik|spital|physiotherapie|physio'],
  ['auto', 'garage|parkhaus|parking|carrosserie|tankstelle'], ['einkauf', 'buchhandlung|papeterie|blumen|moebel|schuhe|mode|boutique|velos|baumarkt|warenhaus|gaertnerei'], ['freizeit', 'kino|hallenbad|freibad|strandbad|seebad|museum|theater|kletterhalle'], ['person', 'coiffeur|coiffure|kosmetik|haarstudio|nagelstudio'], ['reisen', 'hotel|hostel']]
  .map(([c, l]) => [c, new RegExp(`^[a-z]{3,}(${flat(l)})$`)]);
let dirMap = null, dirKeys = null;
function directory() {
  if (!dirMap) { dirMap = new Map(); for (const l of DIRECTORY.split('\n')) { const [c, list] = l.split('|'); if (list) for (const k of list.split(',')) dirMap.set(k, c); } dirKeys = [...dirMap.keys()].sort(); }
  return dirMap;
}
/* Abgeschnittene Namen: gilt nur, wenn alles, was so beginnt, in dieselbe Kategorie gehört */
function dirPrefix(p) {
  let a = 0, b = dirKeys.length; while (a < b) { const m = (a + b) >> 1; if (dirKeys[m] < p) a = m + 1; else b = m; }
  let c = ''; for (; a < dirKeys.length && dirKeys[a].startsWith(p); a++) { const k = dirMap.get(dirKeys[a]); if (c && c !== k) return ''; c = k; }
  return c;
}
const dirHits = new Map();
/* Kategorie laut Verzeichnis. Zahlungen, die an eine Person gehen könnten, brauchen mindestens zwei passende Wörter und dürfen keinen Vornamen enthalten. */
function dirCat(text) {
  let hit = dirHits.get(text); if (hit !== undefined) return hit;
  if (dirHits.size > 30000) dirHits.clear();
  dirHits.set(text, hit = findDir(text)); return hit;
}
function findDir(text) {
  if (PHONE.test(text)) return '';
  const cut = text.replace(/\b\d{1,2}\.\d{1,2}\.\d{2,4}.*$/, ' ').replace(/["«„(].*$/, ' ');
  const l = lead(tokens(cut.trim() ? cut : text)).slice(0, 6); if (!l.length) return '';
  const person = l.slice(0, 4).some(w => NAMES.has(w)), card = CARD.test(text), open = card || BILL.test(text) || !TRANSFER.test(text), dir = directory();
  for (let n = Math.min(5, l.length); n > 0; n--) {
    if (n === 1 && (!open || (person && !card))) break;
    const c = dir.get(l.slice(0, n).join(' ')); if (c && (!person || card || n > 2)) return c;
  }
  if (!open || (person && !card)) return '';
  for (let n = Math.min(5, l.length); n > 0; n--) { const p = l.slice(0, n).join(' '); if (p.length >= 11) { const c = dirPrefix(p); if (c) return c; } }
  for (const w of l) for (const [c, re] of ENDINGS) if (re.test(w)) return c;
  return '';
}
