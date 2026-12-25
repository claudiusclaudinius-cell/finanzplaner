// Importierte Buchungen überstehen das Schliessen des Browsers, auf jedem Weg
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),A=require('assert'),fs=require('fs');fs.rmSync('web10',{recursive:true,force:true});fs.cpSync('web','web10',{recursive:true});fs.writeFileSync('web10/index.html',fs.readFileSync('web/index.html','utf8').replaceAll('8130','8135'));const srv=require('./srv').start(8135,'/tmp/t/web10');const U='http://localhost:8135/';
const open=async(dir,phone)=>{const x=await chromium.launchPersistentContext(dir,phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{});const p=await x.newPage();p.err=[];p.on('pageerror',e=>p.err.push(e.stack));await p.goto(U);await p.waitForTimeout(500);return[x,p]};
const imp=async(p,f)=>{const [c]=await Promise.all([p.waitForEvent('filechooser'),p.locator('[data-k=import]').first().click()]);await c.setFiles(f);await p.waitForTimeout(900)};
const st=p=>p.evaluate(()=>[S.tx.length,(JSON.parse(localStorage.getItem(KEY)||'null')?.tx||[]).length,demo,!!ui.pre]);
const big='/tmp/t/gross.csv';fs.writeFileSync(big,'Datum;Text;Betrag\n'+Array.from({length:6000},(_,i)=>`${String(i%28+1).padStart(2,'0')}.${String(i%12+1).padStart(2,'0')}.2026;Kartenzahlung Laden Nummer ${i} Musterstadt mit etwas längerem Buchungstext;-${i%300+1}.05`).join('\n'));
const cases={normal:['old.csv',4],xml:['a2009.xml',null],gross:[big,6000],beispiel:['old.csv',4],handy:['old.csv',4],unklar:['new.csv',3]};
Promise.all(Object.entries(cases).map(async([n,[f,num]])=>{const dir='/tmp/prof-'+n+Date.now();let [x,p]=await open(dir,n==='handy');
if(n==='beispiel'){await p.locator('[data-k=demo-an]').click();await p.waitForTimeout(300)}
await imp(p,f);
if(n==='unklar'){A.deepEqual(await st(p),[0,0,false,true]);A(/noch nicht gespeichert/.test(await p.innerText('#app')));await x.close();[x,p]=await open(dir);A.equal((await st(p))[3],true,'Vorschau nach Schliessen');
 await p.evaluate(()=>go({tab:'planung'}));await p.locator('[data-k=spaeter-ja]').click();await p.waitForTimeout(100);await p.locator('[data-k=take]').click();await p.waitForTimeout(900);A.equal(await p.evaluate(()=>localStorage.getItem(OPEN_KEY)),null)}
const a=await st(p);A(a[0]>0&&a[0]===a[1]&&!a[2]&&!a[3],n+a);if(num)A.equal(a[0],num,n);A(/Gespeichert: /.test(await p.innerText('#app')),n);await x.close();
let q;[x,q]=await open(dir,n==='handy');const b=await st(q);A.deepEqual(b,a,n+' nach dem Schliessen');A(!/Willkommen/.test(await q.innerText('#app')));
await imp(q,f);if(n!=='unklar')A(/Nichts Neues/.test(await q.innerText('#app')),n);A.equal((await st(q))[0],a[0]);
if(n==='normal'){ // veraltetes Fenster darf nichts löschen
 await q.evaluate(()=>{go({});return syncStart()});await q.evaluate(()=>{const m=lastRaw;S=emptyState();lastRaw='alt';return syncNow()});A.deepEqual((await st(q)).slice(0,2),[4,4],'altes Fenster');
 await q.evaluate(()=>{S=emptyState();lastRaw='alt';window.dispatchEvent(new Event('focus'))});A.equal((await st(q))[0],4);
 // voller Speicher: kein falscher Erfolg
 const r=await q.evaluate(async()=>{setCfg(null);const o=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw Error('voll')};let e='';try{await startImport(new File(['Datum;Text;Betrag\n09.12.2026;Neu;-5.00'],'x.csv'),async()=>{})}catch(z){e=z.message}Storage.prototype.setItem=o;return[e,S.tx.length,S.imports.length]});A(/nicht speichern/.test(r[0])&&r[1]===4&&r[2]===1,String(r))}
A.deepEqual([...p.err,...q.err],[]);await x.close()})).then(()=>{console.log('n10 OK');process.exit(0)},e=>{console.error(e);process.exit(1)});
