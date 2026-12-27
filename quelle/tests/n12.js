// Bereich «Anwaltsprüfung»: Rechnung, Umsetzung, Planung, Speicherung, Arbeitsbeginn mitten im Monat
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844}},async T=>{const {p,A,k,w,body,nav}=T,S=(f,a)=>p.evaluate(f,a);
const r=await S(()=>{const o={};S=emptyState();const it=(id,a,r)=>({id,n:id,a,r});
S.exam={from:'2027-03',learn:'2028-03',exam:'2028-06',back:'2028-09',have:100000,rate:100000,pay:50000,own:true,items:[it('a',250000,1),it('b',300000,0)],log:{}};
const st=m=>{const x=examStatus(S,m);return [x.phase,x.target,x.total,x.proj,x.short,x.need,x.later]};
o.vor=st('2026-12');o.jetzt=st('2027-03');
addTx(S.tx,[{d:'2027-02-28',t:'Sparen Anwaltsprüfung',a:-1},{d:'2027-03-26',t:'Dauerauftrag Sparen Anwaltsprüfung',a:-120000}]);S.exam.log={'2027-03':999,'2027-04':50000};
o.buchung=st('2027-03');o.april=st('2027-04');o.mai=st('2027-05');
o.rows=examStatus(S,'2027-04').rows.map(r=>r.bal);
S.exam.rate=140000;o.reicht=st('2027-03').slice(3);
const rate=S.exam.rate;S.exam.rate=examStatus(S,'2027-05').need;o.noetig=examStatus(S,'2027-05').short<=0;S.exam.rate-=2000;o.knapp=examStatus(S,'2027-05').short>0;S.exam.rate=rate;
addTx(S.tx,[{d:'2028-03-05',t:'Sparen Anwaltsprüfung zurück',a:500000}]);o.lernen=[st('2028-03').slice(0,3),examStatus(S,'2028-03').soll];
S.exam.learn='2027-03';let bad=0;try{checkState(S)}catch{bad++}S.exam.learn='2028-03';S.exam.items[0].a=-1;try{checkState(S)}catch{bad++}S.exam.items[0].a=250000;o.bad=bad;
const z=JSON.parse(JSON.stringify(checkState(JSON.parse(JSON.stringify(S)))));o.rt=JSON.stringify(z.exam)===JSON.stringify(S.exam);
o.fl=typeof flatten!=='function'||JSON.stringify([...flatten(unflatten(flatten(S)))].sort())===JSON.stringify([...flatten(S)].sort());
// Planung: Rate folgt, Jahreswechsel, Übrig ohne Sparrate
const P=(items,tax)=>({start:0,goal:0,tax:tax||noTax(),items});S.plans={2027:P([{id:'l',n:'Lohn netto',c:'lohn',a:500000,r:1,m:3,e:12},{id:'m',n:'Miete',c:'wohnen',a:150000,r:1,m:1,e:12},{id:'j',n:'Arbeitsweg',c:'verkehr',a:9000,r:1,m:3,e:12},{id:'v',n:'Hausrat',c:'versicherung',a:36000,r:12,m:1,e:12},{id:'u',n:'Mietkaution',c:'wohnen',a:300000,r:12,m:1,e:12}],{a:50000,m:3,s:0}),2028:P([])};
o.leben=livingCosts(S,'2027').map(i=>[i.id,i.a]);o.raum=examRoom(S,'2026-12');linkPlan(S);o.nicht=S.plans[2027].items.length;linkPlan(S);const q=y=>S.plans[y].items.filter(i=>i.id==='pruefung').map(i=>[i.a,i.m,i.e]);
o.plan=[q(2027),q(2028)];o.raum2=examRoom(S,'2026-12').per;S.exam.rate=7700;S.exam.learn='2027-12';linkPlan(S);o.plan2=[q(2027),q(2028)];o.next=nextItems(S.plans[2027].items).some(i=>/Anwalt/.test(i.n));
o.job=[newJob(310000,3,false,'2027',8),newJob(310000,3,true,'2027'),newJob(310000,12,false,'2027',8)].map(l=>l.map(i=>[i.a,i.r,i.m]));
const v5=emptyState();v5.v=5;v5.cats=v5.cats.filter(c=>c.id!='pruefung');addTx(v5.tx,[{d:'2026-12-01',t:'Migros',a:-500,c:'einkauf'}]);v5.plans={2027:P([])};const u=checkState(JSON.parse(JSON.stringify(v5)));o.alt=[u.exam===undefined,JSON.stringify(u.tx)===JSON.stringify(v5.tx),JSON.stringify(u.plans)===JSON.stringify(v5.plans),u.cats.length-v5.cats.length];
const n=newExam({...emptyState(),plans:S.plans},'2026-12');o.neu=[n.from,n.learn,n.items.some(i=>i.id==='leben-alltag')];

S=emptyState();S.exam={...newExam(S,'2027-03'),rate:100000};S.plans={2027:P([{id:'l',n:'L',c:'lohn',a:500000,r:1,m:3,e:12},{id:'m',n:'M',c:'wohnen',a:200000,r:1,m:3,e:12},{id:'v',n:'V',c:'versicherung',a:120000,r:12,m:5,e:12},{id:'g',n:'G',c:'anlegen',a:7000,r:1,m:3,e:12}],{a:50000,m:3,s:0})};
addTx(S.tx,[{d:'2027-04-25',t:'Lohn',a:500000},{d:'2027-04-02',t:'Miete',a:-200000},{d:'2027-04-27',t:'Sparen Anwaltsprüfung',a:-60000},{d:'2027-04-28',t:'Swissquote',a:-30000},{d:'2027-05-25',t:'Lohn',a:500000},{d:'2027-05-26',t:'Mobiliar',a:-120000}]);S.exam.log={'2027-05':100000};
o.frei=[investMonth(S,'2027-04'),investMonth(S,'2027-05')].map(z=>[z.tax,z.later,z.exam,z.done,z.free]);const rm=examRoom(S,'2026-12');o.rm=rm.per;planInvest(S,rm,rm.per-100000);o.rm2=[examRoom(S,'2026-12').per,S.plans[2027].items.filter(i=>isInvest(S,i.c)).map(i=>[i.a,i.m,i.e]),planMonths(S,'2027')[11].free<=100000*10];
S=emptyState();return o});
const need=t=>Math.ceil(t/1000)*1000;
A.deepEqual(r.vor,['vorher',1500000,100000,1300000,200000,need(1400000/12),2]);A.deepEqual(r.jetzt,['sparen',1500000,100000,1300000,200000,need(1400000/12),2]);
A.deepEqual(r.buchung,['sparen',1500000,220000,1320000,180000,need(1400000/12),2]);A.deepEqual(r.april,['sparen',1500000,270000,1320000,180000,need(1280000/11),2]);A.deepEqual(r.mai,['sparen',1500000,270000,1270000,230000,need(1230000/10),3]);
A.deepEqual(r.rows.slice(0,3),[220000,320000,420000]);A.equal(r.rows[11],1320000);A.equal(r.rows.at(-1),-180000);A.equal(r.reicht[1]<=0,true);A(r.noetig&&r.knapp);A.deepEqual(r.lernen,[['lernen',1500000,-230000],1000000]);
A.equal(r.bad,2);A(r.rt&&r.fl);A.deepEqual(r.leben,[['leben-wohnen',150000],['leben-versicherung',3000],['leben-zvv',10500]]);A.deepEqual(r.raum,{y:'2027',a:3,b:12,per:291000});A.equal(r.nicht,6);A.deepEqual(r.plan,[[[140000,3,12]],[[140000,1,2]]]);A.equal(r.raum2,291000);A.deepEqual(r.plan2,[[[7700,3,11]],[]]);A.equal(r.next,false);
A.deepEqual(r.job,[[[240000,12,3],[310000,1,4]],[[310000,1,3],[258333,12,12]],[[240000,12,12]]]);A.deepEqual(r.alt,[true,true,true,1]);A.deepEqual(r.neu,['2027-03','2028-05',false]);
A.deepEqual(r.frei,[[50000,10000,100000,30000,110000],[50000,0,100000,0,230000]]);A.equal(r.rm,238000);A.deepEqual(r.rm2,[238000,[[138000,3,12]],true]);
// Bedienung
const fill=async(key,v)=>{await k(key).fill(v);await p.keyboard.press('Tab');await w()};
await S(()=>go({tab:'planung',year:'2027'}));await k('w-vorlage').click();await w(700);await k('job-net').fill('6200');await k('job-day').selectOption('31');await k('job-from').selectOption('4');await k('job-ok').click();await w(700);A(/April hat nur 30 Tage/.test(await body()));
await k('job-day').selectOption('8');await k('job-from').selectOption('3');await k('job-ok').click();await w(700);A(/Lohn netto, ab 8. März/.test(await body()));A.deepEqual(await S(()=>[S.plans[2027].tax.m,...S.plans[2027].items.filter(i=>i.a).map(i=>i.a)]),[3,480000,620000]);
await nav('pruefung');A(/Sparplan erstellen/.test(await body()));A(/Noch keiner/.test(await S(()=>{go({tab:'planung',year:'2027',part:'uebersicht'});const t=document.querySelector('#app').innerText;go({tab:'pruefung'});return t})));await k('pruefung-neu').click();await w(700);A(/nur eine Annahme/.test(await body()));
await k('ex-learn').selectOption('2028-09');await w();A.deepEqual(await S(()=>[S.exam.exam,S.exam.back]),['2029-11','2029-12']);
await S(()=>{delete S.exam.flow;delete S.exam.keep;Object.assign(S.exam,{exam:'2028-12',back:'2029-02'});S.exam.items.find(i=>i.id==='gebuehr').a=0;save();render()});await k('ex-back').selectOption('2028-10');await w();A(/liegt vor der Prüfung/.test(await body()));A.equal(await k('ex-back').inputValue(),'2029-02');
await k('ex-pensum-50').click();await w();A.equal(await S(()=>S.exam.pay),310000);await k('ex-pensum-0').click();await w();A.equal(await S(()=>S.exam.pay),0);
await k('h-ei-leben-wohnen').click();await w();await fill('ea-leben-wohnen','2000');await k('h-ei-kurs').click();await w();await fill('ea-kurs','2500');A(/12'500/.test(await k('number').innerText()));
await k('eadd-0').click();await w();A(/^en-/.test(await S(()=>document.activeElement.dataset.k)));
await k('exam-stand').click();await w();A(/Vorgeschlagene Sparrate/.test(await body()));await k('rate-neu').click();await w();A(/Auf Kurs/.test(await body()));A(!/Neben deinen Ausgaben|In die Planung 20.*übernehmen/.test(await body().then(t=>t.split('2. Rest anlegen')[0])));A(await S(()=>S.plans[2027].items.filter(i=>i.id==='pruefung').length===1));A(/2. Rest anlegen/.test(await body()));await k('anlegen-plan').click();await w(700);A(/Der Betrag steht in deiner Planung 2027/.test(await body()));
await k('h-ex-rate').click();await w();await fill('ex-rate-in','500');A(/nötig sind CHF/.test(await body())&&await k('rate-mehr').count()===1);A.equal(await S(()=>S.plans[2027].items.find(i=>i.id==='pruefung').a),50000);
await k('h-ex-start').click();await w();await k('ex-from').selectOption(await S(()=>thisMonth()));await w();await k('exam-monate').click();await w();A(/Bisher/.test(await body()));
await S(()=>go({exam:'stand'}));const m=await S(()=>thisMonth());await k('h-em-'+m).click();await w();await k('eg-'+m).click();await w();A.equal(await S(()=>examStatus(S).total),50000);A.equal(await S(()=>JSON.parse(localStorage.getItem(KEY)).exam.log[thisMonth()]),50000);
await p.reload();A.equal(await S(()=>S.exam.log[thisMonth()]),50000);await S(()=>go({tab:'vermoegen'}));A(/Für die Anwaltsprüfung gespart/.test(await body()));
await S(()=>go({tab:'pruefung',exam:'stand'}));await k('pruefung-weg').click();await w();await k('pruefung-weg-ja').click();await w();A.deepEqual(await S(()=>[S.exam===undefined,S.plans[2027].items.some(i=>i.id==='pruefung')]),[true,false]);
await S(()=>startDemo());for(const [t,o] of [['start',{}],['monat',{}],['planung',{part:'uebersicht',exam:'plan'}],['pruefung',{exam:'stand'}],['pruefung',{exam:'bedarf'}],['pruefung',{exam:'monate'}]]){await S(([t,o])=>go({tab:t,...o}),[t,o]);await w(300);await p.screenshot({path:`/tmp/t/x-${t}-${o.exam||''}.png`,fullPage:true})}
}).then(()=>console.log('n12 OK'),e=>{console.error(e);process.exit(1)});
