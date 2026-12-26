// Sparplan mit Abschnitten (Fassung 11): Rechnung, Umstellung eines alten Plans, Bedienung, Abgleich beim Umstieg. Alle Beträge sind erfunden.
// Braucht v10web.html, die letzte Web-App mit Fassung 10: git show 7bf9ba1:index.html > v10web.html
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),A=require('assert'),fs=require('fs');fs.rmSync('web25',{recursive:true,force:true});fs.cpSync('web','web25',{recursive:true});
const P=8145;fs.writeFileSync('web25/neu.html',fs.readFileSync('web/index.html','utf8').replaceAll('8130',P));fs.writeFileSync('web25/alt.html',fs.readFileSync('v10web.html','utf8').replaceAll('https://xdkgzbzcmtzzcphzokre.supabase.co','http://localhost:'+P));require('./srv').start(P,'/tmp/t/web25');
(async()=>{const b=await chromium.launch(),dev=async(f='alt')=>{const x=await b.newContext({reducedMotion:'reduce',serviceWorkers:'block',viewport:{width:390,height:844}}),p=await x.newPage();p.setDefaultTimeout(6000);p.err=[];p.on('pageerror',e=>p.err.push(e.stack));await p.goto(`http://localhost:${P}/${f}.html`);p.sync=()=>p.evaluate(async()=>{await syncNow();return syncInfo.err});p.neu=()=>p.goto(`http://localhost:${P}/neu.html`);p.flat=()=>p.evaluate(()=>JSON.stringify([...flatten(S)].sort()));return p};
const p=await dev('neu'),k=s=>p.locator(`[data-k="${s}"]`),w=(n=150)=>p.waitForTimeout(n),body=()=>p.innerText('#app'),bild=async n=>process.env.BILD&&(await w(400),await p.screenshot({path:process.env.BILD+n+'.png',fullPage:true}));
// Rechnung
const r=await p.evaluate(()=>{const o={},it=(id,a,r)=>({id,n:id,a,r});S=emptyState();S.exam={...newExam(S,'2027-03'),rate:0,items:[it('a',350000,1),it('b',300000,0)]};const e=S.exam,st=(...f)=>{const x=examStatus(S,...f);return [x.target,x.n]};
o.neu=[e.from,e.learn,writtenExam(e),e.exam,e.back,e.flow];o.fee=newExam(emptyState()).items.find(i=>i.id==='gebuehr').a;o.ziel=st('2027-03');
o.art=examStatus(S,'2027-03').rows.filter(r=>r.m>='2028-05').map(r=>r.work?'w':r.learn?'l':'?').join('');
e.keep=150000;o.rueck=st('2027-03');e.keep=900000;o.tief=st('2027-03');
for(const keep of [0,150000,900000]){e.keep=keep;e.rate=0;e.have=examStatus(S,'2027-03').target;const b=examStatus(S,'2027-03').rows.map(r=>r.bal);(o.min||=[]).push(Math.min(...b.slice(14)))}
e.keep=0;e.have=0;e.pay=400000;o.lohn=st('2027-03');e.pay=0;setFlow(e,{z:2});o.stelle=[...st('2027-03'),e.exam,e.back];setFlow(e,{z:0,w:0,b:0});o.eine=[...st('2027-03'),writtenExam(e),e.exam,e.back];setFlow(e,FLOW);
e.keep=100000;o.soll=['2028-04','2028-05','2028-10','2028-11','2029-01','2029-02','2029-07','2029-08'].map(m=>{const x=examStatus(S,m);return [x.phase,x.work,x.soll]});
e.log={'2028-11':40000};const z=examStatus(S,'2028-11').rows.find(r=>r.m==='2028-11');o.jetzt=z.bal-examStatus(S,'2028-11').rows.find(r=>r.m==='2028-10').bal;o.anlegen=[investMonth(S,'2028-12').exam,investMonth(S,'2029-03').exam];
const ord=x=>JSON.stringify(Object.entries(x).sort());o.rt=ord(checkState(JSON.parse(JSON.stringify(S))).exam)===ord(e)&&JSON.stringify(checkState(unflatten(flatten(S))).exam)===JSON.stringify(checkState(S).exam);
o.bad=[{a:0},{w:-1},{b:1.5},{z:25}].map(f=>{const s=JSON.parse(JSON.stringify(S));Object.assign(s.exam.flow,f);try{checkState(s);return 0}catch{return 1}});return o});
A.deepEqual(r.neu,['2027-03','2028-05','2028-10','2029-07','2029-08',{a:6,w:3,b:6,z:0}]);A.equal(r.fee,300000);A.deepEqual(r.ziel,[4500000,12]);A.equal(r.art,'llllllwwwllllll');A.deepEqual(r.rueck,[4050000,12]);A.deepEqual(r.tief,[2400000,12]);
A.deepEqual(r.min,[0,0,0]);A.deepEqual(r.lohn,[300000,12]);A.deepEqual(r.stelle,[5200000,14,'2029-07','2029-10']);A.deepEqual(r.eine,[2400000,6,'2028-10','2028-10','2028-11']);
A.deepEqual(r.soll,[['sparen',false,0],['lernen',false,3550000],['lernen',false,1800000],['lernen',true,1900000],['lernen',true,2100000],['lernen',false,1750000],['lernen',false,0],['fertig',false,0]]);
A.equal(r.jetzt,100000);A.deepEqual(r.anlegen,[100000,0]);A(r.rt);A.deepEqual(r.bad,[1,1,1,1]);
// Ein alter Plan rechnet weiter wie vorher, bis Elias umstellt
const alt=()=>{const it=(id,n,a,r)=>({id,n,a,r});S=emptyState();addTx(S.tx,[{d:'2026-12-01',t:'Migros',a:-500},{d:'2026-12-02',t:'Sparen Anwaltsprüfung',a:-70000}]);S.plans={2027:{start:0,goal:0,tax:noTax(),items:[{id:'l',n:'Lohn netto',c:'lohn',a:500000,r:1,m:3,e:12}]}};
S.exam={from:'2026-12',learn:'2028-03',exam:'2028-06',back:'2028-08',have:123400,rate:150000,pay:0,own:true,items:[it('leben-wohnen','Wohnen',200000,1),it('x1','Eigenes',30000,1),it('gebuehr','Prüfungsgebühr',0,0),it('kurs','Kurs',250000,0)],log:{'2026-12':5000}};linkPlan(S,true);save()};
const m=await dev(),i=await dev();const pw=await m.evaluate(async a=>{eval('('+a+')()');await syncStart();return syncCfg().pw},alt.toString());await i.evaluate(pw=>syncJoin(pw),pw);A.equal(await i.evaluate(()=>DATA_V),10);
const kurz=()=>{const x=examStatus(S,'2027-01'),{rows,...y}=x;return JSON.stringify([y.target,y.total,y.proj,y.short,y.need,y.later,y.n,['2028-03','2028-05','2028-07'].map(m=>examStatus(S,m).soll),rows.map(r=>[r.m,r.learn,r.plan,r.bal])])};
const vor=await m.evaluate(kurz),raw=await m.evaluate(()=>JSON.stringify(S.exam));await m.neu();A.equal(await m.evaluate(()=>JSON.stringify(S.exam)),raw);A.equal((await m.evaluate(kurz)),vor);
const v=await m.evaluate(()=>syncCfg().version);
// Umstellen auf dem ersten Gerät, gleichzeitig ändert das zweite (noch alte) Sparrate und Kosten
await m.evaluate(()=>go({tab:'start'}));const mk=s=>m.locator(`[data-k="${s}"]`);A(/Neuer Ablauf für Zürich/.test(await m.innerText('#app')));if(process.env.BILD)await m.screenshot({path:process.env.BILD+'start-alt.png'});await mk('h-ablauf-neu').click();await m.waitForTimeout(400);
let t=await m.innerText('#app');A(/Mai bis Oktober 2028/.test(t)&&/November 2028 bis Januar 2029/.test(t)&&/Februar bis Juli 2029/.test(t),t);A(/14'000/.test(t)&&/33'100/.test(t),t);if(process.env.BILD)await m.screenshot({path:process.env.BILD+'angebot.png',fullPage:true});
await mk('ablauf-ok').click();await m.waitForTimeout(800);
const nach=await m.evaluate(()=>[S.exam.have,S.exam.rate,S.exam.log,S.exam.items.map(i=>i.a),S.exam.learn,S.exam.back,examStatus(S).target,S.tx.length,S.plans[2027].items.find(i=>i.id==='pruefung').a,JSON.parse(localStorage.getItem(KEY)).exam.flow.a]);
A.deepEqual(nach,[123400,150000,{'2026-12':5000},[200000,30000,300000,250000],'2028-05','2029-08',12*230000+550000,2,150000,6]);A(!/Neuer Ablauf für Zürich/.test(await m.innerText('#app')));
A.equal(await m.sync(),'');A(/neuere Fassung/.test(await i.sync()));await i.evaluate(()=>{S.exam.rate=160000;S.exam.items[0].a=210000;save()});await i.neu();
for(const x of [m,i,m,i])A.equal(await x.sync(),'');A.equal(await m.flat(),await i.flat());A.deepEqual(await m.evaluate(()=>[S.exam.flow,S.exam.rate,S.exam.items[0].a,S.exam.items.find(i=>i.id==='gebuehr').a]),[{a:6,w:3,b:6,z:0},160000,210000,300000]);
// Verschiedene Änderungen am Ablauf und an der Rücklage finden zusammen, danach Ruhe
await m.evaluate(()=>{setFlow(S.exam,{b:7});save()});await i.evaluate(()=>{S.exam.keep=50000;save()});for(const x of [m,i,m,i])A.equal(await x.sync(),'');A.equal(await m.flat(),await i.flat());A.deepEqual(await i.evaluate(()=>[S.exam.flow.b,S.exam.exam,S.exam.keep]),[7,'2029-08',50000]);
const ruhe=await m.evaluate(()=>syncCfg().version);for(const x of [m,i,m,i])await x.sync();A.equal(await m.evaluate(()=>syncCfg().version),ruhe);A(ruhe>v);
// Umstieg allein lädt nichts hoch
await m.evaluate(()=>{delete S.exam;linkPlan(S);save()});for(const x of [m,i])A.equal(await x.sync(),'');A.equal(await i.evaluate(()=>S.exam===undefined),true);
// Bedienung
await p.evaluate(()=>{S=emptyState();save();go({tab:'pruefung',exam:'stand'})});await k('pruefung-neu').click();await w(700);const jetzt=await p.evaluate(()=>thisMonth());t=await body();A(/Ablauf/.test(t)&&/6 Monate/.test(t)&&/3 Monate/.test(t)&&/Direkt|Keine/.test(t),t);
await k('h-ei-leben-wohnen').click();await w();await k('ea-leben-wohnen').fill('3000');await p.keyboard.press('Tab');await w();if(jetzt<'2028-05')A(/39'000/.test(await k('number').innerText()));
await k('h-ab-a').click();await w();await k('fl-a').selectOption('5');await w();A.equal(await p.evaluate(()=>S.exam.flow.a),5);A(/36'000/.test(await k('number').innerText()));
await k('h-ab-w').click();await w();await k('ex-keep').fill('1000');await p.keyboard.press('Tab');await w();A(/33'000/.test(await k('number').innerText()));A(/In 3 Monate Arbeit|In 3 Monaten Arbeit/.test(await body()));await bild('bedarf');
await k('fl-w').selectOption('0');await w();A(!/zurückgelegt/.test(await k('summe').innerText()));await k('fl-w').selectOption('3');await w();
await k('h-ab-b').click();await w();await k('fl-b').selectOption('0');await w();A(/Keine/.test(await k('card-ab-b').innerText()));await k('fl-b').selectOption('6');await w();
await k('ex-learn').selectOption('2028-09');await w();A.deepEqual(await p.evaluate(()=>[S.exam.exam,S.exam.back]),['2029-10','2029-11']);
await p.evaluate(()=>{S.exam.rate=300000;save();go({exam:'monate'})});await w();t=await body();A(/mit schriftlicher Prüfung/.test(t)&&/mit mündlicher Prüfung/.test(t)&&/Arbeit, CHF 1'000 zurücklegen/.test(t.replaceAll('\u00a0',' ')),t);await bild('monate');
await p.reload();A.deepEqual(await p.evaluate(()=>[S.exam.flow.a,S.exam.keep]),[5,100000]);
// In der Arbeitszeit zwischen den Prüfungen
await p.evaluate(()=>{const n=thisMonth();Object.assign(S.exam,{from:shiftMonth(n,-10),have:4000000});setFlow(S.exam,{},shiftMonth(n,-5));save();go({tab:'pruefung',exam:'stand'})});await w();t=await body();A(/Es reicht/.test(t)&&new RegExp('Zurückgelegt').test(t),t);await k('h-em-'+jetzt).click();await w();await k('eg-'+jetzt).click();await w();A.equal(await p.evaluate(()=>examStatus(S).paid),100000);A(/Erledigt/.test(await k('card-em-'+jetzt).innerText()));
await p.evaluate(()=>startDemo());for(const [tab,exam] of [['start'],['pruefung','stand'],['pruefung','bedarf'],['pruefung','monate']]){await p.evaluate(o=>go(o),{tab,...(exam?{exam}:{})});await w();const breit=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);A(breit<=0);await bild('demo-'+tab+(exam||''))}
A.deepEqual([...p.err,...m.err,...i.err],[]);await b.close()})().then(()=>{console.log('n25 OK');process.exit(0)},e=>{console.error(e);process.exit(1)});
