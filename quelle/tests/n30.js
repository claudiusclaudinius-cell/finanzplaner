// Beginn der Planung (Fassung 14): Rechnung, Umstieg, Bedienung und Abgleich. Alle Beträge sind erfunden.
// Braucht v13web.html, die letzte Web-App mit Fassung 13: git show 5a6cad9:index.html > v13web.html
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),A=require('assert'),fs=require('fs');fs.rmSync('web30',{recursive:true,force:true});fs.cpSync('web','web30',{recursive:true});
const P=8150;fs.writeFileSync('web30/neu.html',fs.readFileSync('web/index.html','utf8').replaceAll('8130',P));fs.writeFileSync('web30/alt.html',fs.readFileSync('v13web.html','utf8').replaceAll('https://xdkgzbzcmtzzcphzokre.supabase.co','http://localhost:'+P));require('./srv').start(P,'/tmp/t/web30');
(async()=>{const b=await chromium.launch(),dev=async(f='alt')=>{const x=await b.newContext({reducedMotion:'reduce',serviceWorkers:'block',viewport:{width:390,height:844}}),p=await x.newPage();await p.clock.setFixedTime(new Date('2026-12-26T12:00:00Z'));p.setDefaultTimeout(6000);p.err=[];p.on('pageerror',e=>p.err.push(e.stack));await p.goto(`http://localhost:${P}/${f}.html`);p.sync=()=>p.evaluate(async()=>{await syncNow();return syncInfo.err});p.neu=()=>p.goto(`http://localhost:${P}/neu.html`);p.flat=()=>p.evaluate(()=>JSON.stringify([...flatten(S)].sort()));return p};
const alt=()=>{const it=(id,n,c,a,r=1,m=1)=>({id,n,c,a,r,m,e:12});S=emptyState();addTx(S.tx,[{d:'2026-12-01',t:'Migros',a:-500}]);
S.plans={2027:{start:1000000,goal:0,tax:{a:50000,m:1,s:0},items:[it('l1','Lohn netto, ab 8. März','lohn',387100,12,3),it('l','Lohn netto','lohn',500000,1,4),it('w','Miete','wohnen',150000),it('s','Serafe','wohnen',33500,12,1),it('q','Quartal','wohnen',30000,3,1),it('f','Ferien','reisen',100000,12,7)]}};
S.exam={...newExam(S,'2026-12'),from:'2026-12',rate:100000,items:[{id:'leben-wohnen',n:'Wohnen',a:200000,r:1}]};linkPlan(S,true);save()};
const m=await dev(),i=await dev();const pw=await m.evaluate(async a=>{eval('('+a+')()');await syncStart();return syncCfg().pw},alt.toString());await i.evaluate(pw=>syncJoin(pw),pw);A.equal(await i.evaluate(()=>DATA_V),13);
// Umstieg: Beginn März 2027, Sparstart geht mit, der Rest bleibt
await m.neu();const r=await m.evaluate(()=>{const o={},r=planMonths(S,'2027');o.b=[S.begin,S.exam.from,S.plans[2027].start,S.plans[2027].items.length];
o.off=r.map(z=>+!!z.off).join('');o.bal=[r[0].bal,r[1].free,r[2].bal,r[2].tax,r[3].bal,r[11].tax];
o.bud=['2026-12','2027-02','2027-03'].map(x=>planBudget(S,x)?.get('wohnen')??null);o.weg=planSkipped(S,'2027').map(z=>z.id);
o.ex=[examStatus(S,'2026-12').phase,examStatus(S,'2026-12').rows[0].m,examStatus(S,'2027-02').open,examStatus(S,'2027-03').phase];o.room=examRoom(S,'2026-12');
o.inv=[investMonth(S,'2027-02').tax,investMonth(S,'2027-03').tax,investMonth(S,'2027-03').later];
const x=JSON.stringify(checkState(JSON.parse(JSON.stringify(S))));o.rt=x===JSON.stringify(checkState(JSON.parse(x)))&&JSON.parse(x).begin==='2027-03';
const e=emptyState();o.leer=[e.begin??null,planFrom(e,'2026'),planFrom(S,'2026'),planFrom(S,'2028')];
const c=checkState(JSON.parse(x));setBegin(c,'2027-05');o.set=[c.exam.from];setBegin(c,'2027-02');o.set.push(c.exam.from);setBegin(c,'');o.set.push(c.exam.from,c.begin??null,!!planMonths(c,'2027')[0].off);
c.begin='2027-03';c.exam.from='2027-01';o.frei=checkState(JSON.parse(JSON.stringify(c))).exam.from;return o});
A.deepEqual(r.b,['2027-03','2027-03',1000000,7]);A.equal(r.off,'110000000000');
A.deepEqual(r.bal,[1000000,1000000,1000000+387100-150000-100000,50000,1137100+500000-150000-30000-100000,500000]);
A.deepEqual(r.bud,[null,null,150000]);A.deepEqual(r.weg,['s']);A.deepEqual(r.ex,['vorher','2027-03',0,'sparen']);
A.deepEqual([r.room.a,r.room.b,r.room.per],[3,12,Math.floor((387100+9*500000-1500000-90000-100000-500000)/10)]);A.deepEqual(r.inv,[0,50000,19000]);A(r.rt);A.deepEqual(r.leer,[null,1,13,1]);A.deepEqual(r.set,['2027-05','2027-02','2027-02',null,false]);A.equal(r.frei,'2027-01');
// Das neue Gerät ändert Beginn und Lernbeginn, das andere steigt erst danach um: Seine alten Angaben überschreiben nichts
A.equal(await m.sync(),'');A(/neuere Fassung/.test(await i.sync()));await m.evaluate(()=>{setBegin(S,'2027-04');setFlow(S.exam,{},'2028-07');linkPlan(S);save()});A.equal(await m.sync(),'');
await i.evaluate(()=>{S.exam.rate=110000;save()});await i.neu();for(const x of [i,m,i,m])A.equal(await x.sync(),'');A.equal(await m.flat(),await i.flat());A.deepEqual(await i.evaluate(()=>[S.begin,S.exam.from,S.exam.learn,S.exam.rate]),['2027-04','2027-04','2028-07',110000]);
const ruhe=await m.evaluate(()=>syncCfg().version);for(const x of [m,i])await x.sync();A.equal(await m.evaluate(()=>syncCfg().version),ruhe);
// Bedienung
const p=m,k=s=>p.locator(`[data-k="${s}"]`),w=(n=150)=>p.waitForTimeout(n),body=async()=>(await p.innerText('#app')).replaceAll('\u00a0',' '),bild=async n=>process.env.BILD&&(await w(400),await p.screenshot({path:process.env.BILD+n+'.png',fullPage:true}));
await p.evaluate(()=>{setBegin(S,'2027-03');linkPlan(S);save();go({tab:'start'})});await w();let t=await body();A(/Beginnt im März 2027/.test(t)&&!/Noch nicht auf Kurs/.test(t)&&!/Dezember\s+0/.test(t),t);await bild('start');
await p.evaluate(()=>go({tab:'planung',year:'2027',part:'uebersicht'}));await w();t=await body();A(/März bis Dezember/.test(t)&&/Kontostand am 1\. März/.test(t)&&/Beginn der Planung/.test(t)&&/Vor dem Beginn fällig/.test(t),t);A(!/Kontostand am 1\. Januar/.test(t));A.equal(await k('card-pm-2').count(),0);A.equal(await k('card-pm-3').count(),1);await bild('uebersicht');
await k('h-p-vorher').click();await w();await bild('vorher');await k('pvm-s').click();await w();A.equal(await p.evaluate(()=>S.plans[2027].items.find(z=>z.id==='s').m),3);A.equal(await k('card-p-vorher').count(),0);
await k('h-p-begin').click();await w();await k('pbegin').selectOption('');await w();A.deepEqual(await p.evaluate(()=>[S.begin??null,!!planMonths(S,'2027')[0].off]),[null,false]);A(/Kontostand am 1\. Januar/.test(await body()));await k('pbegin').selectOption('2027-03');await w();
await p.reload();A.equal(await p.evaluate(()=>S.begin),'2027-03');
await p.evaluate(()=>go({tab:'planung',year:'2027',part:'posten'}));await w();t=await body();A(/jeden Monat, März bis Dezember/.test(t)&&/alle 3 Monate, April bis Dezember/.test(t),t);await bild('posten');
await p.evaluate(()=>{addTx(S.tx,[{d:'2027-02-03',t:'Migros',a:-5000}]);go({part:'vergleich'})});await w();A(/beginnt mit den Buchungen vom März/.test(await body()));
await p.evaluate(()=>go({year:'2026',part:'uebersicht'}));await w();A(/Deine Planung beginnt/.test(await body()));await bild('2026');await k('zum-beginn').click();await w();A.equal(await p.evaluate(()=>ui.year),'2027');
await p.evaluate(()=>go({tab:'pruefung',exam:'stand'}));await w();t=await body();A(/Der Sparplan beginnt im März 2027/.test(t)&&/Ab März 2027 siehst du hier/.test(t)&&!/zu wenig für den ganzen Plan/.test(t),t);await bild('sparplan');
await p.evaluate(()=>{S.exam.log={'2026-12':20000};save();go({})});await w();await k('h-ex-start').click();await w();await k('ex-early').click();await w();A.equal(await p.evaluate(()=>S.exam.have),20000);A.equal(await k('ex-early').count(),0);
A.deepEqual([...m.err,...i.err],[]);await b.close()})().then(()=>{console.log('n30 OK');process.exit(0)},e=>{console.error(e);process.exit(1)});
