const {chromium}=require('/opt/node22/lib/node_modules/playwright');const A=require('assert');const srv=require('./srv');
(async()=>{const s=srv.start(8130,'/tmp/t/web');const b=await chromium.launch();try{const dev=async()=>{const x=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});const p=await x.newPage();p.err=[];p.on('pageerror',e=>p.err.push(e.stack));await p.goto('http://localhost:8130/');p.k=k=>p.locator(`[data-k="${k}"]`);p.sync=()=>p.evaluate(async()=>{await syncNow();return syncInfo.err});p.flat=()=>p.evaluate(()=>JSON.stringify([...flatten(S)].sort()));p.x=x;return p};
const file=async(p,k,f)=>{const [c]=await Promise.all([p.waitForEvent('filechooser'),p.k(k).click()]);await c.setFiles(f);await p.waitForTimeout(200)};
const m=await dev(),i=await dev();
await file(m,'import','old.csv');await m.k('take').click();await m.waitForTimeout(100);await m.evaluate(()=>go({tab:'einstellungen'}));await m.screenshot({path:'S-setup.png'});await m.k('sync-an').click();await m.k('pw-show').waitFor({state:'visible'});const pw=await m.k('pw-show').innerText();A(/^([0-9A-Z]{5}-){4}[0-9A-Z]{5}$/.test(pw));await m.waitForTimeout(500);await m.screenshot({path:'S-pw.png'});
// Tippfehler
await i.evaluate(()=>go({tab:'einstellungen'}));await i.k('pw-in').fill(pw.slice(0,-1)+(pw.endsWith('A')?'B':'A'));await i.k('sync-join-go').click();await i.waitForTimeout(100);A(/Tippfehler/.test(await i.innerText('#app')));
const wrong=await i.evaluate(()=>showPassword(newPassword()));await i.k('pw-in').fill(wrong);await i.k('sync-join-go').click();await i.waitForTimeout(600);A(/keine Daten/.test(await i.innerText('#app')));
await i.k('pw-in').fill(pw.toLowerCase());await i.k('sync-join-go').click();await i.waitForTimeout(900);A.equal(await i.flat(),await m.flat());A.equal(await i.evaluate(()=>S.tx.length),4);
// gleichzeitig, verschiedene Einträge: offline beide, dann abgleichen
const mut=(p,f)=>p.evaluate(f);await i.x.setOffline(true);
await mut(i,()=>{S.cats.find(c=>c.id=='wohnen').b=160000;S.tx.find(t=>/Kiosk/.test(t.t)).c='freizeit';S.rules.push({w:'kiosk',c:'freizeit'});save()});A(/Keine Verbindung/.test(await i.sync()));
await mut(m,()=>{S.cats.find(c=>c.id=='verkehr').b=9000;S.plans['2027']={start:5000,goal:0,tax:noTax(),items:[{id:'x1',n:'Miete',c:'wohnen',a:100000,r:1,m:1,e:12}]};save()});A.equal(await m.sync(),'');
// derselbe Auszug offline auf beiden Geräten: keine Doppelten
await m.evaluate(()=>go({tab:'monat'}));await file(m,'import','new.csv');await m.k('take').click();await i.evaluate(()=>go({tab:'monat'}));await file(i,'import','new.csv');await i.k('take').click();await i.waitForTimeout(100);A.equal(await m.sync(),'');
await i.x.setOffline(false);A.equal(await i.sync(),'');A.equal(await m.sync(),'');A.equal(await m.flat(),await i.flat());
A.deepEqual(await m.evaluate(()=>[S.tx.length,S.cats.find(c=>c.id=='wohnen').b,S.cats.find(c=>c.id=='verkehr').b,S.rules.length,S.plans[2027].start,S.tx.filter(t=>t.c=='freizeit').length]),[7,160000,9000,1,5000,1]);
// Löschen gegen Ändern; gebrauchte Kategorie gelöscht
await mut(m,()=>{S.plans['2027'].items.push({id:'x2',n:'Hund',c:'freizeit',a:100,r:1,m:1,e:12});const t=S.tx.find(t=>/Amazon/.test(t.t));t.c='freizeit';save()});await mut(i,()=>{S.cats=S.cats.filter(c=>c.id!='freizeit');S.tx=S.tx.filter(t=>!/Amazon|Bäckerei/.test(t.t));save()});await Promise.all([m.sync(),i.sync()]);await m.sync();await i.sync();await m.sync();A.equal(await m.flat(),await i.flat());A.deepEqual(await m.evaluate(()=>[S.cats.some(c=>c.id=='freizeit'),S.tx.some(t=>/Amazon/.test(t.t)),S.tx.some(t=>/Bäckerei/.test(t.t)),S.plans[2027].items.length]),[true,true,false,2]);
// Zufallstest: beide ändern gleichzeitig, am Ende gleich
for(let r=0;r<12;r++){const f=async p=>{await p.evaluate(r=>{const n=1+Math.floor(Math.random()*4);for(let j=0;j<n;j++){const z=Math.random();if(z<.4)addTx(S.tx,[{d:'2026-1'+(r%3)+'-0'+(1+j),t:'Zufall '+Math.floor(Math.random()*6),a:-100}]);else if(z<.6)S.tx.splice(Math.floor(Math.random()*S.tx.length),1);else if(z<.8)S.cats[Math.floor(Math.random()*S.cats.length)].b=Math.floor(Math.random()*1e5);else S.plans[2027].start=Math.floor(Math.random()*1e5)}save()},r);await p.sync()};await Promise.all([f(m),f(i)])}
await m.sync();await i.sync();await m.sync();A.equal(await m.flat(),await i.flat());await m.reload();await i.reload();await i.waitForTimeout(500);A.equal(await m.flat(),await i.flat());
const v=+srv.sql('select version from finanzplaner.ablage');await m.sync();await i.sync();await m.sync();A.equal(+srv.sql('select version from finanzplaner.ablage'),v);
// Server down
srv.down=true;await mut(m,()=>{S.plans[2027].goal=777;save()});A(/antwortet gerade nicht/.test(await m.sync()));srv.down=false;await m.sync();await i.sync();A.equal(await i.evaluate(()=>S.plans[2027].goal),777);
// Vertraulichkeit: nichts Lesbares am Server, kein Passwort
const all=srv.bodies.join('\n')+srv.sql("select id||data from finanzplaner.ablage");A(!/Migros|Miete|Kiosk/.test(all)&&!all.includes(pw)&&!all.includes(pw.replace(/-/g,'')));
// Fremder: falscher Schlüssel, Direktzugriff
const id=srv.sql('select id from finanzplaner.ablage');A.equal(srv.sql(`set role anon; select public.finanzplaner_get('${id}','${'0'.repeat(64)}',0)`),'');A(/false/.test(srv.sql(`set role anon; select public.finanzplaner_put('${id}','${'0'.repeat(64)}',${srv.sql('select version from finanzplaner.ablage')},'x')`)));for(const q of ['select * from finanzplaner.ablage'])A.throws(()=>srv.sql('set role anon; '+q));
// drittes Gerät mit eigenen Daten
const t=await dev();await file(t,'import','old.csv');await t.k('take').click();await t.waitForTimeout(300);await t.evaluate(()=>{S.cats.find(c=>c.id=='bargeld').b=5;save();go({tab:'einstellungen'})});await t.k('pw-in').fill(pw);await t.k('sync-join-go').click();await t.waitForTimeout(200);await t.k('join-ok').click();await t.waitForTimeout(1200);await t.sync();await m.sync();A.equal(await t.flat(),await m.flat());
// alles lokal löschen lässt andere in Ruhe
const n=await m.evaluate(()=>S.tx.length);await t.evaluate(()=>go({tab:'einstellungen'}));await t.k('weg').click();await t.k('weg-ja').click();await t.waitForTimeout(1500);await m.sync();A.equal(await m.evaluate(()=>S.tx.length),n);A.equal(await t.evaluate(()=>S.tx.length+(syncCfg()?1:0)),0);
// Server löschen
await m.evaluate(()=>go({tab:'einstellungen'}));await m.k('h-sync-weg').click();await m.waitForTimeout(100);await m.k('sync-del').click();await m.k('sync-del-ja').click();await m.waitForTimeout(500);A.equal(srv.sql('select count(*) from finanzplaner.ablage'),'0');A(/wurden gelöscht/.test(await i.sync()));A(await i.evaluate(()=>S.tx.length>0&&!syncCfg()));
// Offline-Start
await m.evaluate(()=>navigator.serviceWorker.ready);await m.waitForTimeout(400);await m.x.setOffline(true);await m.reload();A(/Finanzplaner|Monat/.test(await m.innerText('#app')));
// Breite, grosse Datenmenge
await m.x.setOffline(false);const big=await m.evaluate(async()=>{const l=[];for(let j=0;j<8000;j++)l.push({d:'20'+(20+j%7)+'-0'+(1+j%9)+'-1'+j%9,t:'Einkauf Laden Nummer '+j+' Musterstadt Karte',a:-100-j});addTx(S.tx,l);const ok=save();const a=performance.now();await syncStart();const b=performance.now();render();return [ok,error,Math.round(b-a),Math.round(performance.now()-b),localStorage.getItem(KEY).length+localStorage.getItem(SYNC_KEY).length]});console.log('8000 Buchungen',big);A.equal(big[0],true);
for(const p of [m,i,t])A.deepEqual(p.err,[]);console.log('n4 OK')}finally{await b.close();s.close()}})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
