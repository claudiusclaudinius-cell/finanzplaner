// Startseite: «Zu erledigen» und «Nächste grosse Zahlungen». Alle Beträge sind erfunden.
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844}},async T=>{const {p,A,k,w,body}=T,S=(f,a)=>p.evaluate(f,a),bild=async n=>process.env.BILD&&(await w(300),await p.screenshot({path:process.env.BILD+n+'.png',fullPage:true}));
const todo=()=>S(()=>todos(S)),bills=()=>S(()=>nextBills(S).map(b=>[b.i.n,b.m,b.a]));
await p.clock.setFixedTime(new Date('2027-04-10T12:00:00'));await p.reload();
await S(()=>{S=emptyState();addTx(S.tx,[['2026-05-02','Unbekannt Alt',-900],['2027-04-02','Migros',-9000]].map(([d,t,a])=>({d,t,a})));S.imports=[{id:'x',n:'a.xml',at:'2027-04-08'}];
S.exam={...newExam(emptyState(),'2027-03'),rate:80000,items:[{id:'a',n:'a',a:3000000,r:0}]};
const i=(id,n,c,a,r,m,e=12)=>({id,n,c,a,r,m,e});
S.plans={2027:{start:0,goal:0,tax:noTax(),items:[i('miete','Miete','wohnen',150000,1,1),i('zvv','ZVV-Abo','oev',80000,12,3),i('halb','Halbtax','oev',17000,12,7),i('haus','Hausrat','versicherung',30000,12,4),i('halbj','Halbjahresrechnung','gesundheit',20000,6,6),i('leer','Ferien','reisen',0,12,5),i('spar','Anlegen','anlegen',90000,12,5)]},2028:{start:0,goal:0,tax:noTax(),items:[i('serafe','Serafe','wohnen',33500,12,1)]}};save();go({tab:'start'})});
// Alte Buchungen ohne Kategorie (vor Juli 2026) sind keine Aufgabe, monatliche und leere Posten keine grosse Zahlung
A.deepEqual(await todo(),[{k:'rate',a:80000,part:false}]);
A.deepEqual(await bills(),[['Hausrat','2027-04',30000],['Halbjahresrechnung','2027-06',20000],['Halbtax','2027-07',17000]]);
let t=await body();A(/Zu erledigen\s+Sparrate für April überweisen\s+CHF\s800/.test(t)&&/Nächste grosse Zahlungen/.test(t),t);
// Schon bezahlt: Rechnung fällt weg, Teil der Sparrate zählt
await S(()=>{addTx(S.tx,[{d:'2027-04-05',t:'Praemie',a:-30500,c:'versicherung'}]);S.exam.log['2027-04']=30000;save();render()});
A.deepEqual((await bills()).map(b=>b[0]),['Halbjahresrechnung','Halbtax','Halbjahresrechnung']);A(/noch CHF\s500/.test(await body()));
await S(()=>{S.exam.log['2027-04']=80000;save();render()});A.deepEqual(await todo(),[]);A.equal(await k('todo').count(),0);
// Offene Buchungen, alter Import
await S(()=>{addTx(S.tx,[['2027-04-03','Xqz Vrrt',-1000],['2027-04-04','Wqy Trrb',-2000]].map(([d,t,a])=>({d,t,a})));S.imports=[{id:'x',n:'a.xml',at:'2027-03-20'}];S.tx=S.tx.filter(t=>t.d<'2027-04-06');S.tx.forEach(t=>t.d=t.d.replace('2027-04','2027-03'));S.exam.log={};save();render()});
A.deepEqual(await todo(),[{k:'rate',a:80000,part:false},{k:'offen',n:2},{k:'import',n:21}]);await bild('start');
t=await body();A(/2 Buchungen zuordnen/.test(t)&&/Letzter Import vor 3 Wochen/.test(t),t);
const [c]=await Promise.all([p.waitForEvent('filechooser'),k('h-todo-import').click()]);A(c);
await k('h-todo-offen').click();await w();A.deepEqual(await S(()=>[ui.tab,ui.cat===OPEN,ui.span]),['buchungen',true,'seit']);A(/2 Buchungen/.test(await body()));
await k('tab-start').click();await w();await k('h-todo-rate').click();await w();await k('eg-2027-04').click();await w();await k('tab-start').click();await w();A.equal((await todo()).length,2);
await k('h-zahlung-halb-2027-07').click();await w();A.deepEqual(await S(()=>[ui.tab,ui.year,ui.part,ui.open]),['planung','2027','posten','i-halb']);A.equal(await k('pa-halb').inputValue(),'170.00');
// Vor dem Sparstart wird keine Sparrate verlangt. Ohne Sparziel und ohne Planung bleibt die Seite leer.
await p.clock.setFixedTime(new Date('2026-12-28T12:00:00'));await S(()=>{S.exam.from='2027-03';S.exam.log={};S.imports=[];S.tx=S.tx.slice(0,1);S.tx[0].d='2026-12-20';S.tx[0].c='lebensmittel';save();go({tab:'start'})});A.deepEqual(await todo(),[]);
// Nur Zahlungen ab dem Beginn der Planung
A.equal(await S(()=>{S.plans[2027].items[1].m=2;return nextBills(S)[0].i.id}),'zvv');A.equal(await S(()=>{S.begin='2027-03';return nextBills(S)[0].i.id}),'haus');
await S(()=>{delete S.exam;S.plans={};save();render()});t=await body();A(!/Zu erledigen|Zahlungen/.test(t)&&/Sparziel festlegen/.test(t),t);
await S(()=>startDemo());for(const width of [320,390,1300]){await p.setViewportSize({width,height:844});await w();A(await S(()=>document.documentElement.scrollWidth<=innerWidth));await bild('demo-'+width)}
}).then(()=>console.log('n32 OK'),e=>{console.error(e);process.exit(1)});
