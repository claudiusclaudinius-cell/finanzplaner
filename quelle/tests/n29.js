// Lebenskosten der Lernzeit: Mittagessen zählt mit, statt des Arbeitswegs ein ZVV-Abo für 3 Zonen. Alle Beträge sind erfunden, bis auf den Tarif.
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844}},async T=>{const {p,A,k,w,body}=T,S=(f,a)=>p.evaluate(f,a);
const r=await S(()=>{const o={},it=(n,c,a,r=1,m=3)=>({id:uid(),n,c,a,r,m,e:12}),leben=(...items)=>{S.plans={2027:{start:0,goal:0,tax:noTax(),items}};return Object.fromEntries(livingCosts(S,'2027').map(i=>[i.id.slice(6),i.a]))};S=emptyState();
o.mittag=leben(it('Mittagessen bei der Arbeit','mittag',25000),it('Restaurant','restaurant',10000));o.name=livingCosts(S,'2027').map(i=>i.n);
o.abo=[['ZVV-Abo','oev',161600,12],['Jahresabo 4 Zonen','verkehr',161600,12],['ÖV','oev',161600,12],['Abo Küsnacht','arbeitsweg',13500,1],['Arbeitsweg','verkehr',13500,1],['NetzPass','oev',17500,1]].map(x=>leben(it(...x),it('Miete','wohnen',100000)));
o.bleibt=[['Halbtax','oev',17500,12],['Halbtax-Abo','verkehr',17500,12],['ÖV','oev',3000,1],['ZVV Tickets','oev',3000,1],['Sport Abo','freizeit',12000,1],['Fitness-Abo','abos',8000,1]].map(x=>Object.keys(leben(it(...x))));
o.halbtax=leben(it('Halbtax','oev',17500,12),it('ZVV-Abo','oev',161600,12));
return o});
A.deepEqual(r.mittag,{restaurant:10000,mittag:25000,zvv:10500});A.deepEqual(r.name,['Restaurant','Mittagessen','ZVV-Abo, 3 Zonen']);
for(const x of r.abo)A.deepEqual(x,{wohnen:100000,zvv:10500});A.deepEqual(r.bleibt,[['oev','zvv'],['verkehr','zvv'],['oev','zvv'],['oev','zvv'],['freizeit','zvv'],['abos','zvv']]);A.deepEqual(r.halbtax,{oev:1500,zvv:10500});
// Schon übernommene Beträge ändern sich erst beim erneuten Übernehmen, ein angepasster Abopreis bleibt
await S(()=>{const it=(id,n,c,a,r=1)=>({id,n,c,a,r,m:3,e:12});S=emptyState();S.plans={2027:{start:0,goal:0,tax:noTax(),items:[it('m','Miete','wohnen',150000),it('e','Mittagessen bei der Arbeit','mittag',25000),it('z','ZVV-Abo','oev',161600,12),it('h','Halbtax','oev',17500,12)]}};
S.exam=newExam(S);S.exam.items=[{id:'leben-wohnen',n:'Wohnen',a:150000,r:1},{id:'leben-oev',n:'ÖV',a:15000,r:1},{id:'eigen',n:'Eigener Posten',a:7000,r:1}];save();go({tab:'pruefung',exam:'bedarf'})});
const items=()=>S(()=>S.exam.items.map(i=>[i.id,i.a])),neu=async()=>{await k('leben').click();await w();const t=await body();await p.getByRole('button',{name:'Übernehmen',exact:true}).click();await w(400);return t};
A.equal((await items()).length,3);A(/3 Zonen \(110 und 121\)/.test(await neu()));
A.deepEqual(await items(),[['leben-wohnen',150000],['leben-mittag',25000],['leben-oev',1500],['leben-zvv',10500],['eigen',7000]]);
await k('h-ei-leben-zvv').click();await w();if(process.env.BILD)await p.screenshot({path:process.env.BILD+'.png',fullPage:true});await k('ea-leben-zvv').fill('76');await p.keyboard.press('Tab');await w();await neu();A.deepEqual((await items())[3],['leben-zvv',7600]);
await p.reload();A.deepEqual((await items())[3],['leben-zvv',7600]);
// Bisherige Fahrkosten werden nicht zusätzlich zum Abo vorgeschlagen
A.deepEqual(await S(()=>{addTx(S.tx,['07','08','09','10','11'].flatMap(m=>[{d:`2026-${m}-03`,t:'SBB',a:-20000},{d:`2026-${m}-04`,t:'Migros',a:-40000}]));S.exam.items.push({id:'leben-lebensmittel',n:'Lebensmittel',a:0,r:1});return examGaps(S).map(g=>g.id)}),['leben-lebensmittel']);
}).then(()=>console.log('n29 OK'),e=>{console.error(e);process.exit(1)});
