// Referenzzeitraum im Abgleich: gleichzeitige Änderungen auf zwei Geräten, zurück auf die Voreinstellung, Beitritt
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),A=require('assert');require('./srv').start(8130,'/tmp/t/web');
(async()=>{const b=await chromium.launch(),dev=async()=>{const x=await b.newContext({reducedMotion:'reduce'}),p=await x.newPage();p.err=[];p.on('pageerror',e=>p.err.push(e.stack));await p.goto('http://localhost:8130/');p.sync=()=>p.evaluate(async()=>{await syncNow();return syncInfo.err});return p};
const m=await dev(),i=await dev(),get=p=>p.evaluate(()=>[S.ref??null,S.cats.find(c=>c.id==='einkauf').b,S.tx.length,S.plans[2027]?.items[0].a]),both=async(want,t)=>{for(const p of [m,i,m,i])A.equal(await p.sync(),'');for(const p of [m,i])A.deepEqual(await get(p),want,t)};
const pw=await m.evaluate(async()=>{addTx(S.tx,[{d:'2026-10-31',t:'Migros',a:-5000}]);S.plans={2027:{start:0,goal:0,tax:noTax(),items:[{id:'l',n:'L',c:'lebensmittel',a:12345,r:1,m:1,e:12}]}};setRef(S,'2026-08','2026-12');save();await syncStart();return syncCfg().pw});
await i.evaluate(pw=>syncJoin(pw),pw);await both([{from:'2026-08',to:'2026-12'},0,1,12345],'Beitritt');
await m.evaluate(()=>{setRef(S,'2026-09','2026-12');save()});await i.evaluate(()=>{S.cats.find(c=>c.id==='einkauf').b=777;save()});await both([{from:'2026-09',to:'2026-12'},777,1,12345],'gleichzeitig');
await i.evaluate(()=>{setRef(S,'2026-07','2026-12');save()});await both([null,777,1,12345],'Voreinstellung');
const v=await m.evaluate(()=>syncCfg().version);for(const p of [m,i,m,i])await p.sync();A.equal(await m.evaluate(()=>syncCfg().version),v,'Ruhe');
await i.reload();A.deepEqual(await get(i),await get(m));A.deepEqual([...m.err,...i.err],[]);await b.close()})().then(()=>{console.log('n18 OK');process.exit(0)},e=>{console.error(e);process.exit(1)});
