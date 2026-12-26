/* Macht aus orte.json (siehe holen.py) das Verzeichnis zuerich.txt: je Kategorie eine Zeile «kategorie|name,name,…».
   Namen werden mit denselben Regeln vereinfacht wie Buchungstexte. Einträge, die nach einer Privatperson aussehen, und heikle Berufe kommen nicht hinein. */
const fs = require('fs'), vm = require('vm'), dir = __dirname + '/', lies = f => fs.readFileSync(dir + f, 'utf8');
const cx = { crypto: require('crypto').webcrypto, console }; vm.createContext(cx);
const { flat, tokens, lead, LEAD, NAMES, COMMON, FORMS, COMPANY } = vm.runInContext(lies('../logik.js') + lies('../haendler.js') + ';({flat,tokens,lead,LEAD,NAMES,COMMON,FORMS,COMPANY})', cx);
function kategorie(a) {
  const hat = (...l) => l.some(x => a.includes(x));
  switch (a[0]) {
    case 'shopping': return hat('food_and_beverage_store', 'convenience_store', 'kiosk', 'superstore') ? 'lebensmittel' : hat('pharmacy_and_drug_store', 'eyewear_store', 'medical_supply_store') ? 'gesundheit' : hat('vehicle_dealer', 'vehicle_parts_store') ? 'auto' : hat('adult_store') ? '' : 'einkauf';
    case 'food_and_drink': return hat('bakery', 'candy_store', 'delicatessen') ? 'lebensmittel' : 'restaurant';
    case 'travel_and_transportation': return hat('taxi_or_ride_share_service', 'vehicle_service', 'fueling_station', 'parking') ? 'auto' : hat('passport_and_visa_service') ? '' : hat('travel_service', 'airline') ? 'reisen' : '';   // Anlegestellen heissen wie Orte, deshalb nicht
    case 'lifestyle_services': return hat('life_coach', 'health_coaching', 'nutrition_service', 'pet_breeder') ? '' : hat('food_service') ? 'restaurant' : hat('spa', 'sauna') ? 'freizeit' : hat('personal_or_beauty_service', 'massage_therapy', 'pet_care_service', 'veterinary_care', 'animal_or_pet_service') ? 'person' : '';
    case 'arts_and_entertainment': return hat('adult_entertainment_venue', 'spiritual_advising', 'social_club', 'artist_studio', 'sculpture_statue') || a.length < 2 ? '' : 'freizeit';
    case 'sports_and_recreation': return hat('gym', 'fitness_studio') ? 'abos' : hat('sport_or_fitness_facility', 'recreational_equipment_rental') ? 'freizeit' : '';
    case 'health_care': return hat('behavioral_or_mental_health_clinic', 'reproductive_perinatal_and_womens_care', 'reiki', 'home_health_care') ? '' : 'gesundheit';
    case 'lodging': return 'reisen';
    case 'education': return hat('library') ? 'freizeit' : '';
    case 'services_and_business': return hat('laundry_service') ? 'person' : hat('telecommunications_service') ? 'telekom' : '';
  }
  return '';
}
const orte = JSON.parse(lies('orte.json')), gemeinden = new Set(orte.flatMap(o => [o[3]]).filter(Boolean).map(g => tokens(g).join(' '))), ortsWort = new Set([...gemeinden].filter(g => !g.includes(' ')));
for (const w of ['zuerich', 'zurich', 'zh', 'ch', 'schweiz', 'switzerland', 'suisse', 'hb']) ortsWort.add(flat(w));
const alle = new Map(), kopf = new Map(), zahl = new Map(), plus = (m, k, c, n) => { if (!m.has(k)) m.set(k, {}); const o = m.get(k); o[c] = (o[c] || 0) + n; };
const fest = w => COMMON.has(w) || COMPANY.has(w) || FORMS.has(w) || ortsWort.has(w) || LEAD.has(w);
const BERUF = new RegExp(flat('apothek|drogerie|pharm|optik|optic|visilab|brillen|vision|lens|praxis|klinik|clinic|spital|zahn|dent|physio|therap|medi|labor|zentrum|center|centre|akustik|hoer|gesundheit|health|vital|chiro|ergo|institut|versand'));
const TITEL = /^(dr|med|dent|dipl|lic|phil|prof|frau|herr|familie)$/;
for (const [name, art, roh] of orte) {
  const c = kategorie(art), sicher = roh ** 3, lokal = art[0] === 'food_and_drink' && roh >= 0.9; if (!c) continue;   // unsichere Einträge zählen kaum
  let l = lead(tokens(name.split(/\s[|–—]\s|\s-\s|[(,]/)[0])); while (l.length > 1 && (FORMS.has(l.at(-1)) || ortsWort.has(l.at(-1)))) l.pop();
  if (!l.length || l.length > 5 || l.every(fest) || (!lokal && l.some(w => TITEL.test(w)))) continue;
  if (l.some(w => /^(inh|inhaber|inhaberin)$|psych|sucht|abtreib/.test(w))) continue;
  const vorname = l.some(w => NAMES.has(w)), betrieb = l.some(w => COMMON.has(w) || (COMPANY.has(w) && !FORMS.has(w)));
  if (vorname && (c === 'gesundheit' || !(betrieb || lokal))) continue;
  if (c === 'gesundheit' && !BERUF.test(l.join(' '))) continue;                // ohne Berufswort steht dort oft der Name einer Fachperson
  const formen = new Set([l.join(' ')]);
  if (!vorname) { let k = [...l]; while (k.length > 1 && COMMON.has(k[0])) k.shift(); if (k.join('').length >= 5) formen.add(k.join(' ')); k = [...k]; while (k.length > 1 && COMMON.has(k.at(-1))) k.pop(); if (k.join('').length >= 5) formen.add(k.join(' ')); }
  for (const f of formen) if (f.length >= 3 && !/^[\d ]+$/.test(f) && !f.split(' ').every(fest)) { plus(alle, f, c, sicher); if (!NAMES.has(f)) { const k = f.split(' ')[0]; plus(kopf, k, c, sicher); if (roh >= 0.9) zahl.set(k + c, (zahl.get(k + c) || 0) + 1); } }
}
const klar = (o, teil) => { const [c, n] = Object.entries(o).sort((a, b) => b[1] - a[1])[0]; return n / Object.values(o).reduce((a, b) => a + b, 0) >= teil ? c : ''; }, out = {};
let n = 0, weg = 0; const drin = new Set();
for (const [k, o] of alle) {
  const c = klar(o, 0.6); if (!c) { weg++; continue; }
  /* Ein einzelnes Wort steht für alles, was so beginnt */
  if (!k.includes(' ') && (o[c] < (k.length < 4 ? 2 : 0.42) || klar(kopf.get(k) || o, 0.5) !== c || NAMES.has(k))) { weg++; continue; }
  (out[c] ||= []).push(k); drin.add(k); n++;
}
/* Mehrere sichere Betriebe beginnen gleich und gehören fast alle in dieselbe Kategorie: Dann reicht das erste Wort */
for (const [k, o] of kopf) { const c = klar(o, 0.8); if (c && k.length >= 4 && !fest(k) && !NAMES.has(k) && zahl.get(k + c) >= 2 && !drin.has(k)) { (out[c] ||= []).push(k); n++; } }
/* Unnötig ist, was schon ein kürzerer Eintrag derselben Kategorie abdeckt. Einzelne Wörter zählen dabei nicht, weil sie bei TWINT und Überweisungen nicht gelten */
const m = new Map(Object.entries(out).flatMap(([c, l]) => l.map(k => [k, c]))); let kurz = 0;
for (const [k, c] of m) { const w = k.split(' '); for (let i = w.length - 1; i > 1; i--) { const v = m.get(w.slice(0, i).join(' ')); if (v) { if (v === c) { m.delete(k); kurz++; } break; } } }
const zeilen = {}; for (const [k, c] of m) (zeilen[c] ||= []).push(k);
fs.writeFileSync(dir + 'zuerich.txt', Object.keys(zeilen).sort().map(c => c + '|' + zeilen[c].sort().join(',')).join('\n') + '\n');
console.log({ orte: orte.length, namen: m.size, unklar: weg, kurz }, Object.fromEntries(Object.entries(zeilen).map(([c, l]) => [c, l.length])), fs.statSync(dir + 'zuerich.txt').size);
