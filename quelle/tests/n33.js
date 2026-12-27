// Prognose bis zum Lernbeginn: übrig pro Monat, Fortschreibung ohne Planung im Folgejahr. Alle Beträge sind erfunden.
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844}},async T=>{const {p,A,k,w,body}=T,S=(f,a)=>p.evaluate(f,a),bild=async n=>process.env.BILD&&(await w(300),await p.screenshot({path:process.env.BILD+n+'.png'}));
await p.clock.setFixedTime(new Date('2026-12-26T12:00:00'));await p.reload();
await S(()=>{S=emptyState();S.begin='2027-03';const l=[['Lohn netto','lohn',500000,1,4],['Lohn netto, ab 8. März','lohn',387000,12,3],['Miete','wohnen',120000,1,3],['Umzug und Einrichtung','wohnen',200000,12,3],['Krankenkasse','gesundheit',35000,1,1],['Serafe','wohnen',33500,12,1],['Lebensmittel','lebensmittel',60000,1,3],['Quartal','einkauf',30000,3,3],['Ferien','reisen',150000,12,7],['Kurzabo','abos',9900,1,3,6],['Steuerzahlung','steuern',400000,12,9],['Geld anlegen','anlegen',20000,1,3]];
S.plans[2027]={start:500000,goal:0,tax:{a:60000,m:3,s:0},items:l.map(([n,c,a,r,m,e],i)=>({id:'p'+i,n,c:ownCat(S.cats,c)?.id||c,a,r,m,e:e||12}))};
S.exam={...newExam(S,'2026-12'),have:100000,rate:150000,items:[{id:'a',n:'Wohnen',a:250000,r:1}]};linkPlan(S,true);save()});
const r=await S(()=>{const o={},f=(s,n)=>savePlan(s,n),c=x=>JSON.parse(JSON.stringify(x)),a=f(S,'2026-12');o.free=a.rows.map(r=>[r.m,r.free]);o.guess=a.rows.map(r=>r.guess||'').join();o.proj=a.proj;o.sum=a.rows.reduce((n,r)=>n+r.free,0);o.avg=a.avg;
// ein eigener Plan für 2028 geht vor, wenn er Lohn enthält
let s=c(S);s.plans[2028]={start:0,goal:0,tax:noTax(),items:[]};o.leer=f(s,'2026-12').proj;s.plans[2028].items=[{id:'l',n:'Lohn',c:'lohn',a:300000,r:1,m:1,e:12}];o.eigen=f(s,'2026-12').rows.slice(-4).map(r=>[r.free,r.guess]);
// laufender Monat: schon Überwiesenes zählt nicht doppelt
s=c(S);o.mai=f(s,'2027-05').proj;s.exam.log={'2027-05':100000};o.mai1=f(s,'2027-05').proj;s.exam.log={'2027-05':900000};o.mai2=f(s,'2027-05').proj;
// letzter Sparmonat, Jahr ganz ohne Planung; Lernbeginn später: über zwei Jahre fortgeschrieben
o.april=f(S,'2028-04').rows.map(r=>r.m);s=c(S);s.exam.learn='2029-02';o.lang=f(s,'2026-12').rows.slice(-1).map(r=>[r.m,r.free,r.guess]);
s=c(S);s.exam.from='2026-12';delete s.begin;o.vorher=f(s,'2026-12').rows[0].m;s=c(S);s.plans={};o.ohne=f(s,'2026-12');s=c(S);s.plans[2027].items=s.plans[2027].items.filter(i=>i.c!=='lohn');o.ohneLohn=f(s,'2026-12');o.next=nextItems(S.plans[2027].items).some(i=>/ab 8/.test(i.n));o.da=Object.keys(S.plans);return o});
const f=Object.fromEntries(r.free),n=500000-120000-35000-60000-60000;
A.equal(r.free.length,14);A.equal(f['2027-03'],387000-120000-200000-35000-60000-30000-9900-60000);A.equal(f['2027-04'],n-9900);A.equal(f['2027-06'],n-30000-9900);A.equal(f['2027-07'],n-150000);A.equal(f['2027-08'],n);
A.equal(f['2027-09'],n-30000,'Steuerzahlung kommt ganz aus der Rückstellung');A.equal(f['2028-01'],n-33500);A.equal(f['2028-02'],n);A.equal(f['2028-03'],n-30000);A.equal(f['2028-04'],n);
A.equal(r.guess,',,,,,,,,,,2027,2027,2027,2027');A.equal(r.proj,100000+r.sum);A.equal(r.avg,Math.floor(r.sum/14));A.equal(r.leer,r.proj);A.deepEqual(r.eigen,Array(4).fill([300000,null]).map(()=>[300000,undefined]));
A.equal(r.mai1,r.mai);A.equal(r.mai2,r.mai+900000-f['2027-05']);A.deepEqual(r.april,['2028-04']);A.deepEqual(r.lang,[['2029-01',n-33500,'2027']]);A.equal(r.ohne,null);A.equal(r.vorher,'2027-01');A.equal(r.ohneLohn,null);A.equal(r.next,false);A.deepEqual(r.da,['2027']);
await S(()=>go({tab:'start'}));A(/Prognose Mai 2028/.test(await body()));await bild('start');await k('h-prognose').click();await w(300);let t=(await body()).replaceAll('\u00a0',' ');A(/Prognose für Anfang Mai 2028/.test(t)&&/Übrig pro Monat 2027/.test(t)&&/Noch keine Planung 2028, gerechnet mit den Posten von 2027/.test(t)&&/Es fehlen/i.test(t),t);await bild('prognose');
await k('h-pr-2027-03').click();await w();A(/Umzug und Einrichtung/.test(await k('card-pr-2027-03').innerText()));await bild('maerz');await k('prog-info').scrollIntoViewIfNeeded();await bild('unten');
await S(()=>go({exam:'stand'}));A(/Es bleiben im Schnitt/.test(await k("platz").innerText()));await k('platz').scrollIntoViewIfNeeded();await bild('platz');
await S(()=>{S.plans[2027].items[6].a=0;go({exam:'prognose'})});A(/1 Posten in der Planung 2027 hat noch keinen Betrag/.test(await body()));await k('prog-posten-2027').click();await w();A.equal(await S(()=>ui.part),'posten');
await S(()=>{S.exam.items=[];S.exam.rate=0;go({tab:'pruefung',exam:'prognose'})});await w();A(!/Es fehlen|Ziel/.test(await body()));
await S(()=>{S.plans={};go({exam:'prognose'})});await k('prog-plan').click();await w();A.deepEqual(await S(()=>[ui.tab,ui.year]),['planung','2027']);
await S(()=>startDemo());for(const width of [320,390,768,1300]){await p.setViewportSize({width,height:900});for(const [tab,exam] of [['start','stand'],['pruefung','stand'],['pruefung','prognose']]){await S(o=>go(o),{tab,exam});await w();A(await S(()=>document.documentElement.scrollWidth<=innerWidth),width);await bild(`b${width}${tab}${exam}`)}}
}).then(()=>console.log('n33 OK'),e=>{console.error(e);process.exit(1)});
