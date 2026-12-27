// Planung 2028 folgt der Planung 2027 (Fassung 15): Übernahme, Änderungen, Prognose, Bedienung und Abgleich. Alle Beträge sind erfunden.
// Braucht v14web.html, die letzte Web-App mit Fassung 14: git show 790cc3d:index.html > v14web.html
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),A=require('assert'),fs=require('fs');fs.rmSync('web34',{recursive:true,force:true});fs.cpSync('web','web34',{recursive:true});
const P=8154;fs.writeFileSync('web34/neu.html',fs.readFileSync('web/index.html','utf8').replaceAll('8130',P));fs.writeFileSync('web34/alt.html',fs.readFileSync('v14web.html','utf8').replaceAll('https://xdkgzbzcmtzzcphzokre.supabase.co','http://localhost:'+P));require('./srv').start(P,'/tmp/t/web34');
(async()=>{const b=await chromium.launch(),dev=async()=>{const x=await b.newContext({reducedMotion:'reduce',serviceWorkers:'block',viewport:{width:390,height:844},deviceScaleFactor:process.env.BILD?2:1}),p=await x.newPage();await p.clock.setFixedTime(new Date('2026-12-27T12:00:00Z'));p.setDefaultTimeout(6000);p.err=[];p.on('pageerror',e=>p.err.push(e.stack));await p.goto(`http://localhost:${P}/alt.html`);p.sync=()=>p.evaluate(async()=>{await syncNow();return syncInfo.err});p.neu=()=>p.goto(`http://localhost:${P}/neu.html`);p.flat=()=>p.evaluate(()=>JSON.stringify([...flatten(S)].sort()));return p};
const alt=()=>{const it=(id,n,c,a,r=1,m=1,e=12)=>({id,n,c,a,r,m,e});S=emptyState();S.begin='2027-03';addTx(S.tx,[{d:'2026-12-01',t:'Migros',a:-500}]);
S.plans={2027:{start:500000,goal:0,tax:{a:50000,m:3,s:0},items:[it('l1','Lohn netto, ab 8. März','lohn',387100,12,3),it('l','Lohn netto','lohn',500000,1,4),it('w','Miete','wohnen',150000,1,3),it('k','Mietkaution','wohnen',300000,12,3),it('s','Serafe','wohnen',33500,12,1),it('q','Quartal','wohnen',30000,3,3),it('f','Ferien','reisen',100000,12,7),it('z','Kurzabo','abos',9900,1,3,6),it('o','Arzt','gesundheit',0,12,9)]}};
S.exam={...newExam(S,'2026-12'),rate:100000,items:[{id:'leben-wohnen',n:'Wohnen',a:200000,r:1}]};linkPlan(S);save()};
const m=await dev(),i=await dev();const pw=await m.evaluate(async a=>{eval('('+a+')()');await syncStart();return syncCfg().pw},alt.toString());await i.evaluate(pw=>syncJoin(pw),pw);A.equal(await i.evaluate(()=>DATA_V),14);
await m.neu();const p=m,k=s=>p.locator(`[data-k="${s}"]`),w=(n=150)=>p.waitForTimeout(n),body=async()=>(await p.innerText('#app')).replaceAll('\u00a0',' '),bild=async n=>process.env.BILD&&(await w(400),await p.screenshot({path:process.env.BILD+n+'.png',fullPage:true}));
const X=(f,a)=>p.evaluate(f,a),plan=(y=2028)=>X(y=>Object.fromEntries(S.plans[y].items.map(i=>[i.f||i.id,[i.a,i.r,i.m,i.e,!!i.own]])),y),ids=async y=>Object.keys(await plan(y)).sort().join();
const setzen=async(k0,v)=>{await k(k0).fill(v);await p.keyboard.press('Tab');await w()};
const vorher=await X(()=>savePlan(S).proj);
// 2028 öffnen genügt. Einmaliges, Beendetes und der anteilige erste Lohn fehlen, unterjährig Begonnenes läuft ab Januar.
await X(()=>go({tab:'planung',year:'2027',part:'posten'}));await k('next').click();await w();A.equal(await X(()=>ui.year),'2028');
A.equal(await ids(),'f,l,o,pruefung,q,s,w');let r=await plan();A.deepEqual(r.q,[30000,3,3,12,false]);A.deepEqual(r.w,[150000,1,1,12,false]);A.deepEqual(r.pruefung.slice(0,4),[100000,1,1,4]);
A.deepEqual(await X(()=>[S.plans[2028].start,S.plans[2028].tax]),await X(()=>{const e=planMonths(S,'2027')[11];return [e.bal,{a:50000,m:1,s:e.tax}]}));A.equal(await X(()=>savePlan(S).proj),vorher,'Prognose bleibt ohne Änderung gleich');
let t=await body();A(/Übernommen aus der Planung 2027/.test(t)&&/Aus 2027 nicht übernommen\s+2 Posten/.test(t),t);await bild('posten');
// Änderung an 2027 wirkt weiter, Änderung an 2028 lässt 2027 stehen
await X(()=>{const q=S.plans[2027].items;q.find(i=>i.id==='w').a=160000;q.push({id:'neu',n:'Fitness',c:'freizeit',a:8000,r:1,m:5,e:12});save();render()});r=await plan();A.equal(r.w[0],160000);A.deepEqual(r.neu,[8000,1,1,12,false]);
await k('h-i-w-2028').click();await w();await setzen('pa-w-2028','1700');A.deepEqual((await plan()).w,[170000,1,1,12,true]);A.equal((await plan(2027)).w[0],160000);A(/für 2028 geändert/.test(await body()));await bild('geaendert');
A.equal(await X(()=>savePlan(S).rows.find(r=>r.m==='2028-02').out),170000+8000,'Prognose rechnet mit 2028');A.equal(await X(()=>savePlan(S).guess),undefined);
await X(()=>{S.plans[2027].items.find(i=>i.id==='w').a=165000;save();render()});A.equal((await plan()).w[0],170000);await k('pw-w-2028').click();await w();A.deepEqual((await plan()).w,[165000,1,1,12,false]);
// Entfernen gilt nur für 2028 und lässt sich zurücknehmen, Einmaliges lässt sich doch einplanen
await k('h-i-f-2028').click();await w();await k('del-f-2028').click();await w();A(!(await ids()).includes('f,'));A((await ids(2027)).includes('f'));await X(()=>save());await p.reload();await X(()=>go({tab:'planung',year:'2028',part:'posten'}));A(!/f,/.test(await ids()));
await k('h-p-fehlt').click();await w();await bild('fehlt');await k('pfa-f').click();await w();await k('pfa-k').click();await w();r=await plan();A.deepEqual(r.f,[100000,12,7,12,false]);A.deepEqual(r.k,[300000,12,3,12,true]);
// Eigener Posten nur für 2028
await k('add-aus').click();await w();const neu=await X(()=>S.plans[2028].items.at(-1).id);await setzen('pn-'+neu,'Neues Velo');await setzen('pa-'+neu,'900');A(/nur 2028/.test(await body()));A(!(await X(()=>S.plans[2027].items.some(i=>i.n==='Neues Velo'))));
// Kontostand und Steuern: eigener Wert und zurück
await X(()=>go({part:'uebersicht'}));await w();t=await body();A(/Ab Mai ist laut Sparplan Lernzeit/.test(t)&&/Übrig Januar bis April/.test(t)&&/aus der Vorschau 2027/.test(t),t);await bild('uebersicht');
await k('h-p-start').click();await w();await setzen('pstart','1000');await X(()=>{S.plans[2027].start+=5000;save()});A.equal(await X(()=>S.plans[2028].start),100000);await k('pstart-zurueck').click();await w();A(await X(()=>S.plans[2028].base.s&&S.plans[2028].start===planMonths(S,'2027')[11].bal));
await k('h-p-tax').click();await w();await setzen('ptax','600');A.deepEqual(await X(()=>[S.plans[2027].tax.a,S.plans[2028].tax.a]),[50000,60000]);await k('ptax-zurueck').click();await w();A(await X(()=>S.plans[2028].base.t&&S.plans[2028].tax.a===50000));
// Speichern, laden, Sicherung
A(await X(()=>{const x=JSON.stringify(S);return JSON.stringify(checkState(JSON.parse(x)))===JSON.stringify(checkState(checkState(JSON.parse(x))))&&JSON.stringify(checkState(JSON.parse(x)).plans)===JSON.stringify(S.plans)}));
// Hinweis zur Lernzeit fällt weg, wenn der Lohn angepasst ist
await X(()=>{const l=S.plans[2028].items.find(i=>i.f==='l');l.e=4;save();go({})});A.equal(await k('lernzeit').count(),0);
// 2029 übernimmt auf Knopfdruck
await X(()=>go({year:'2029'}));await w();A.equal(await X(()=>!!S.plans[2029]),false);await bild('2029');await k('w-vorjahr').click();await w(500);A((await ids(2029)).includes(neu));A.equal(await X(()=>S.plans[2029].start===planMonths(S,'2028')[11].bal),true);await X(()=>{delete S.plans[2029];save()});
// Prognose führt zur Planung 2028
await X(()=>go({tab:'pruefung',exam:'prognose'}));await w();A(!/Noch keine Planung 2028/.test(await body()));await k('prog-planung-2028').click();await w();A.deepEqual(await X(()=>[ui.tab,ui.year,ui.part]),['planung','2028','posten']);
// Abgleich: zweites Gerät zuerst mit alter Fassung, danach gleicher Stand auf beiden
A.equal(await m.sync(),'');A(/neuere Fassung/.test(await i.sync()));await i.neu();for(const x of [i,m,i,m])A.equal(await x.sync(),'');A.equal(await m.flat(),await i.flat());const pl=x=>x.evaluate(()=>JSON.stringify(Object.entries(S.plans).map(([y,p])=>[y,p.start,p.tax,p.items.map(i=>[i.id,i.n,i.a,i.m,i.e,!!i.own]).sort()])));A.equal(await pl(m),await pl(i));
// Gleichzeitig: hier ändert sich 2027, dort derselbe Posten in 2028. Beides bleibt, egal wer zuerst abgleicht.
for(const [x,y,a] of [[m,i,140000],[i,m,130000]]){await x.evaluate(a=>{S.plans[2027].items.find(i=>i.id==='w').a=a;S.plans[2027].items.find(i=>i.id==='s').a=a/2;save()},a);await y.evaluate(a=>{S.plans[2028].items.find(i=>i.f==='w').a=a+1;save()},a);for(const z of [y,x,y,x])A.equal(await z.sync(),'');A.equal(await pl(m),await pl(i));A.deepEqual(await m.evaluate(()=>['w','s'].map(f=>S.plans[2028].items.find(i=>i.f===f).a)),[a+1,a/2])}
await i.evaluate(()=>{S.plans[2028].items=S.plans[2028].items.filter(z=>z.f!=='q');save()});for(const z of [i,m])A.equal(await z.sync(),'');A(!(await ids()).includes(',q'));
const ruhe=await m.evaluate(()=>syncCfg().version);for(const x of [m,i,m,i])await x.sync();A.equal(await m.evaluate(()=>syncCfg().version),ruhe,'kein endloses Hin und Her');
// Zurücksetzen, und was beim Löschen von 2027 geschieht
await X(()=>go({tab:'planung',year:'2028',part:'uebersicht'}));await w();await k('plan-weg').click();await w();await k('plan-weg-ja').click();await w();A.equal(await ids(),'f,l,neu,o,pruefung,q,s,w');A(Object.values(await plan()).every(x=>!x[4]));for(const z of [m,i])A.equal(await z.sync(),'');A.equal(await pl(m),await pl(i));
A.deepEqual(await X(()=>{const c=()=>checkState(JSON.parse(JSON.stringify(S))),a=c(),b=c();delete a.plans[2027];followPlans(a);b.plans[2028].items[0].a++;followPlans(b);delete b.plans[2027];followPlans(b);return [Object.keys(a.plans),Object.keys(b.plans),b.plans[2028].base??null,b.plans[2028].items.some(i=>i.f)]}),[[],['2028'],null,false]);
// Bestehende eigene Planung 2028 bleibt unberührt, davor und ohne Vorjahr entsteht nichts
A.deepEqual(await X(()=>{S.plans[2028]={start:7,goal:0,tax:noTax(),items:[{id:'e',n:'Eigen',c:'wohnen',a:1,r:1,m:1,e:12}]};save();go({});return [S.plans[2028].start,S.plans[2028].items.filter(i=>i.id!=='pruefung').length,!!S.plans[2028].base]}),[7,1,false]);
await X(()=>startDemo());for(const width of [320,390,768,1300]){await p.setViewportSize({width,height:900});for(const part of ['uebersicht','posten','vergleich']){await X(part=>go({tab:'planung',year:String(+thisMonth().slice(0,4)+1),part}),part);await w();A(await X(()=>document.documentElement.scrollWidth<=innerWidth),width)}}
A.deepEqual([...m.err,...i.err],[]);await b.close()})().then(()=>{console.log('n34 OK');process.exit(0)},e=>{console.error(e);process.exit(1)});
