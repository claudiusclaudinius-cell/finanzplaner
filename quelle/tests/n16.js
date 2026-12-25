// Reisen im Abgleich: gleichzeitige Änderungen auf zwei Geräten, Löschen, Beitritt
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),A=require('assert');require('./srv').start(8130,'/tmp/t/web');
(async()=>{const b=await chromium.launch(),dev=async()=>{const x=await b.newContext({reducedMotion:'reduce'}),p=await x.newPage();p.err=[];p.on('pageerror',e=>p.err.push(e.stack));await p.goto('http://localhost:8130/');p.sync=()=>p.evaluate(async()=>{await syncNow();return syncInfo.err});p.x=x;return p};
const m=await dev(),i=await dev(),trips=p=>p.evaluate(()=>JSON.stringify([[...S.trips].sort((a,b)=>a.id<b.id?-1:1).map(t=>[t.id,t.n,t.from,t.to,t.left,Object.entries(t.tx).sort()]),Object.entries(S.home).sort()]));
const pw=await m.evaluate(async()=>{addTx(S.tx,[{d:'2026-10-31',t:'Hotel A',a:-5000},{d:'2026-09-30',t:'EasyJet',a:-7000}]);S.rules.push({w:'revolut',c:'reisen'});S.trips.push({id:'a',n:'A',from:'2026-11-01',to:'2026-11-05',left:0,tx:{}});save();await syncStart();return syncCfg().pw});
await i.evaluate(pw=>syncJoin(pw),pw);A.equal(await trips(i),await trips(m));
// beide ändern etwas anderes
await m.evaluate(()=>{S.trips[0].left=100;S.home.einkauf=true;S.trips.push({id:'b',n:'B',from:'2026-12-01',to:'2026-12-02',left:0,tx:{}});save()});
await i.evaluate(()=>{S.trips[0].tx[S.tx[0].id]=false;S.trips[0].tx[S.tx[1].id]=true;S.home.bargeld=false;save()});
for(const p of [m,i,m,i])A.equal(await p.sync(),'');A.equal(await trips(i),await trips(m));const o=JSON.parse(await trips(i));A.equal(o[0].length,2);A.equal(o[0][0][4],100);A.equal(o[0][0][5].length,2);A.deepEqual(o[1],[['bargeld',false],['einkauf',true]]);
A.deepEqual(await i.evaluate(()=>[S.tx.length,S.rules.length]),[2,1]);
// ein Gerät löscht die Reise, das andere ordnet gleichzeitig noch etwas zu: Sie bleibt gelöscht, nichts bleibt hängen
await m.evaluate(()=>{S.trips=S.trips.filter(t=>t.id!=='a');save()});await i.evaluate(()=>{S.trips.find(t=>t.id==='a').tx[S.tx[0].id]=true;save()});
for(const p of [m,i,m,i])A.equal(await p.sync(),'');A.equal(await trips(i),await trips(m));A.equal(JSON.parse(await trips(m))[0].length,1);
const v=await m.evaluate(()=>syncCfg().version);for(const p of [m,i,m,i])await p.sync();A.equal(await m.evaluate(()=>syncCfg().version),v,'Ruhe');
await i.reload();A.equal(await trips(i),await trips(m));A.deepEqual([...m.err,...i.err],[]);await b.close()})().then(()=>{console.log('n16 OK');process.exit(0)},e=>{console.error(e);process.exit(1)});
