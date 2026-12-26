// Verzeichnis der Händler im Raum Zürich, Schreibweisen ohne Umlaute, Personen bleiben offen. Alle Buchungen sind erfunden.
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),A=require('assert');const P=8142;require('./srv').start(P,'/tmp/t/web');
(async()=>{const b=await chromium.launch(),p=await b.newPage(),err=[],net=[];p.on('pageerror',e=>err.push(e.stack));await p.goto(`http://localhost:${P}/`);p.on('request',r=>net.push(r.url()));
const kat=l=>p.evaluate(l=>l.map(t=>catOf(S,{t,a:-500,d:'2027-01-02'}).id),l),ende=' 02.01.2027, 12:00, "Kartenname"-Nr. xxxx';
// Aufbau wie bei Raiffeisen, mit und ohne Umlaute, zusammengesetzte Wörter
const ja=[['Einkauf kkiosk','lebensmittel'],['Einkauf Coop-1234 Musterort','lebensmittel'],['Einkauf k kiosk Musterort','lebensmittel'],['Einkauf 123.45 avec Musterort','lebensmittel'],['Online Einkauf hbomax.com','abos'],['Einkauf KST 123 UZH Musterort','restaurant'],['Belastung, Revolut**0000*','reisen'],['Einkauf Baeckerei Muster','lebensmittel'],['Einkauf BACKEREI MUSTER','lebensmittel'],['Einkauf Stadtbäckerei-3 Musterort','lebensmittel'],['Einkauf Seeapotheke','gesundheit'],['Einkauf Quartierrestaurant','restaurant'],['Einkauf Hiltl-12 Zurich','restaurant'],['Einkauf JELMOLI ZUERICH','einkauf']];
A.deepEqual(await kat(ja.map(x=>x[0]+ende)),ja.map(x=>x[1]));
// Personen und Unbekanntes
A.deepEqual([...new Set(await kat(['TWINT Zahlung an Max Muster','TWINT Zahlung an Keller Yvonne','TWINT Zahlung Huber','Vergütung Keller']))],['privat']);A.deepEqual(await kat(['Einkauf Qwertz-1234 Musterort'+ende]),['offen']);
// Eigene Regel geht vor, Eingänge betrifft das Verzeichnis nicht
A.deepEqual(await p.evaluate(()=>{S.rules.push({w:'jelmoli',c:'freizeit'});const r=[catOf(S,{t:'Einkauf Jelmoli',a:-1}).id,catOf(S,{t:'Einkauf '+[...directory().keys()].find(k=>directory().get(k)==='restaurant'&&k.split(' ').length>1&&!knownWords(k).length),a:100}).id];S.rules.pop();return r}),['freizeit','ein']);
// Vorschlag für eine Regel ist der Händler, nicht der Ort
A.equal(await p.evaluate(e=>guessWord('Einkauf Coop-1234 Musterort'+e),ende),'Coop');
A.equal(await p.evaluate(()=>merchantName('Einkauf KST 123 Beispielmensa Musterort 02.01.2027')),'Beispielmensa Musterort');
// Aufbau des Verzeichnisses und Tempo
const d=await p.evaluate(()=>{const m=directory(),t=performance.now();for(let i=0;i<3000;i++)catOf(S,{t:'Einkauf Laden Nummer '+i+' Musterort',a:-1});return{n:m.size,fremd:[...new Set(m.values())].filter(c=>!START_CATS.some(z=>z[0]===c)),ms:performance.now()-t}});
A(d.n>30000,d.n);A.deepEqual(d.fremd,[]);A(d.ms<2000,d.ms);
A.deepEqual(net,[]);A.deepEqual(err,[]);await b.close();console.log('n22 ok',Math.round(d.ms)+' ms');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
