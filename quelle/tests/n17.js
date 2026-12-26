// Referenzzeitraum: Rückblick, Planung, Sparplan und Reisen, unvollständiger letzter Monat, Einstellung, Übernahme, Speicherung
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844}},async T=>{const {p,A,k,w,body}=T,S=(f,a)=>p.evaluate(f,a);
await p.clock.setFixedTime(new Date('2026-12-25T12:00:00'));await p.reload();
await S(()=>{window.base=()=>{S=emptyState();const l=[];
// Januar bis Juni sparsam: 10 pro Tag. Juli bis 24. Dezember: 30 pro Tag. Miete und Lohn immer, Steuern im März, ein Kauf im September
for(let d='2026-01-01';d<='2026-12-24';d=addDays(d,1)){l.push({d,t:'Migros',a:d<'2026-07'?-1000:-3000});if(d.endsWith('-01'))l.push({d,t:'Miete',a:-150000},{d,t:'Lohn',a:400000})}
l.push({d:'2026-03-10',t:'Steueramt',a:-90000},{d:'2026-09-10',t:'Ikea',a:-50000});addTx(S.tx,l)}});
const r=await S(()=>{const o={},item=(n,c)=>suggest(S).find(i=>i.c===c&&(!n||i.n===n)),rf=x=>[x.rows.find(z=>z.c.id==='lebensmittel').usual,x.refs,x.ref&&[x.ref.from,x.ref.to,x.ref.inside]];base();
o.monate=refMonths(S);const e=item(0,'lebensmittel'),i=item(0,'einkauf'),st=item(0,'steuern'),w=item(0,'wohnen');o.vor=[e.a,e.r,i.a,i.r,st.a,st.r,st.m,w.a];
o.nov=rf(review(S,'monat','2026-11'));o.sep=rf(review(S,'monat','2026-09'));o.mrz=rf(review(S,'monat','2026-03'));o.dez=rf(review(S,'monat','2026-12'));o.wo=rf(review(S,'woche','2026-11-02'));
const l=review(S,'monat','2026-08');o.gleich=[l.diff,l.done];
S.trips.push({id:'a',n:'a',from:'2026-07-05',to:'2026-07-08',left:0,tx:{}});const t=tripInfo(S);o.reise=[t.byRef,Math.round(t.perDay.get('lebensmittel')),t.list[0].usual];
// Reisetage im Referenzzeitraum: nichts bezahlt, der Tagesschnitt bleibt gleich
S.tx=S.tx.filter(x=>x.d<'2026-07-05'||x.d>'2026-07-08');o.reise2=Math.round(tripInfo(S).perDay.get('lebensmittel'));
// anderer Zeitraum, noch ohne Buchungen, und einzelner Monat
base();setRef(S,'2027-01','2027-06');o.leer=[refMonths(S),rf(review(S,'monat','2026-11')),item(0,'lebensmittel').r,tripInfo(S)];
setRef(S,'2026-08','2026-08');o.aug=rf(review(S,'monat','2026-11'));o.augSelbst=rf(review(S,'monat','2026-08'));setRef(S,'2026-08','2026-12');o.ab=refMonths(S)[0];
// speichern: Fassung 7 ohne Angabe, abweichender Zeitraum, ungültige Angabe, Voreinstellung steht nicht in den Daten
const c=x=>checkState(JSON.parse(JSON.stringify(x)));o.rt=c(S).ref;o.v7=[c({...S,v:7,ref:undefined}).v,c({...S,v:7,ref:undefined}).ref];o.bad=[{from:'2026-12',to:'2026-01'},{from:'x',to:'2026-12'},5,{from:'2020-01',to:'2026-01'}].map(q=>c({...S,ref:q}).ref);setRef(S,'2026-07','2026-12');o.std='ref' in S;return o}).catch(e=>{throw e});
const nov5=['2026-07','2026-08','2026-09','2026-10','2026-11'];
A.deepEqual(r.monate,nov5);A.deepEqual(r.vor,[92000,1,10000,1,90000,12,3,150000]);
A.deepEqual(r.nov,[Math.round((31+31+30+31)*3000/4),4,['2026-07','2026-10',false]]);A.deepEqual(r.sep,[Math.round((31+31+31+30)*3000/4),4,['2026-07','2026-11',true]]);
A.deepEqual(r.mrz,[91800,5,['2026-07','2026-11',false]]);A.deepEqual(r.dez.slice(0,2),[91800,5]);A.equal(r.wo[0],21000);A.equal(r.wo[1],23);A.deepEqual(r.gleich[1],true);
A.deepEqual(r.reise,[true,3000,12000]);A.equal(r.reise2,3000);
A.deepEqual(r.leer[0],[]);A.deepEqual(r.leer[1].slice(1),[6,null]);A.equal(r.leer[2],1);A.deepEqual(r.aug,[93000,1,['2026-08','2026-08',false]]);A.equal(r.augSelbst[2],null);A.equal(r.ab,'2026-08');
A.deepEqual(r.rt,{from:'2026-08',to:'2026-12'});A.deepEqual(r.v7,[10,undefined]);A.deepEqual(r.bad,[undefined,undefined,undefined,undefined].map(()=>r.bad[0]));A.equal(r.bad[0]??null,null);A.equal(r.std,false);
// Januar: Dezember zählt erst, wenn er ganz importiert ist
await p.clock.setFixedTime(new Date('2027-01-05T12:00:00'));A.equal((await S(()=>{base();return refMonths(S)})).length,5);
A.equal((await S(()=>{addTx(S.tx,['25','26','27','28','29','30','31'].map(x=>({d:'2026-12-'+x,t:'Migros',a:-3000})));return refMonths(S)})).length,6);
await p.clock.setFixedTime(new Date('2026-12-25T12:00:00'));
// Einstellung
await S(()=>{base();save();go({tab:'monat',scope:'monat',month:'2026-11'})});let t=await body();A(/Durchschnitt aus Juli bis Oktober 2026/.test(t),t);await S(()=>go({tab:'monat',scope:'monat',month:'2026-09'}));A(/aus den anderen Monaten von Juli bis November 2026/.test(await body()));
await S(()=>go({tab:'monat',scope:'woche',week:'2026-11-02'}));A(/aus 23 anderen Wochen von Juli bis Dezember 2026/.test(await body()),await body());
await k('ref-link').click();await w();t=await body();A(/Referenzzeitraum/.test(t)&&/Berechnet aus 5 Monaten, Juli bis November 2026\. Dezember 2026 zählt mit/.test(t)&&/CHF\s920/.test(t),t);
await k('ref-from').selectOption('2026-08');await w();A.deepEqual(await S(()=>JSON.parse(localStorage.getItem(KEY)).ref),{from:'2026-08',to:'2026-12'});A(/4 Monaten, August bis/.test(await body()));
await k('ref-to').selectOption('2026-07');await w(60);A(/liegt nach dem letzten/.test(await body()));A.equal(await S(()=>S.ref.to),'2026-12');await k('ref-from').selectOption('2026-07');await w();A.equal(await S(()=>S.ref),undefined);
// Planung: eingetragene Beträge bleiben, bis man sie übernimmt
const plan=()=>S(()=>S.plans[2027].items.map(i=>[i.id,i.a,i.r]));
await S(()=>{S.plans={2027:{start:0,goal:0,tax:noTax(),items:[{id:'l',n:'Lebensmittel',c:'lebensmittel',a:30000,r:1,m:3,e:12},{id:'m',n:'Miete',c:'wohnen',a:100000,r:1,m:1,e:12},{id:'j',n:'Mittagessen bei der Arbeit',c:'restaurant',a:20000,r:1,m:3,e:12}]}};S.exam=newExam(S);save();go({tab:'planung',year:'2027'})});
const vor=await plan();await k('h-p-ref').click();await w();t=await body();A(/2 Beträge weichen von Juli bis Dezember 2026 ab/.test(t)&&/CHF\s300, üblich CHF\s920/.test(t)&&/CHF\s0, üblich CHF\s100/.test(t),t);A.deepEqual(await plan(),vor);
await k('p-ref-einkauf').click();await w();await k('p-ref-ok').click();await w(150);A.deepEqual(await plan(),[['l',92000,1],['m',100000,1],['j',20000,1]]);A.equal(await S(()=>S.plans[2027].items[0].m),3);A(/1 Betrag weicht/.test(await body()));
await S(()=>{S.plans[2027].items.push({id:'x',n:'a',c:'einkauf',a:1000,r:1,m:1,e:12},{id:'y',n:'b',c:'einkauf',a:1000,r:1,m:1,e:12});go({tab:'planung',open:'p-ref'})});A(/bitte selbst anpassen/.test(await body()));A.equal(await k('p-ref-ok').count(),0);
A.deepEqual(await S(()=>{S.plans[2026]=S.plans[2027];const n=planGaps(S,'2026').length;delete S.plans[2026];return n}),0);
// Sparplan
A.equal(await S(()=>S.exam.items.find(i=>i.id==='leben-lebensmittel').a),30000);await S(()=>go({tab:'pruefung',exam:'bedarf'}));await k('h-e-ref').click();await w();await k('e-ref-ok').click();await w(150);A.deepEqual(await S(()=>S.exam.items.filter(i=>/lebensmittel|wohnen/.test(i.id)).map(i=>i.a)),[100000,92000]);
A.equal(await S(()=>{S.exam={...newExam(emptyState())};return examGaps(S).map(g=>g.id+g.a).join()}),'leben-lebensmittel92000,leben-alltag10000');
// Planung neu beginnen, Reisen
await S(()=>{delete S.exam;S.plans={};go({tab:'planung'})});t=await body();A(/Durchschnitt \(Juli bis November 2026\)/.test(t)&&/wie bisher \(Februar bis November 2026\)/.test(t),t);
await S(()=>{S.trips.push({id:'a',n:'a',from:'2026-07-05',to:'2026-07-08',left:0,tx:{}});go({tab:'reisen',open:'u-alltag'})});A(/Juli bis Dezember 2026, ohne Reisetage/.test(await body()));
// ohne Buchungen
await S(()=>{S=emptyState();go({tab:'einstellungen',open:'ref'})});A(/noch kein ganzer Monat importiert/.test(await body()));
}).then(()=>console.log('n17 OK'),e=>{console.error(e);process.exit(1)});
