// Überschneidende Auszüge: nichts doppelt, nichts übersprungen. Läuft auf einem Gerät, auf zweien und mit gemischten Formaten.
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),A=require('assert'),fs=require('fs');fs.rmSync('web13',{recursive:true,force:true});fs.cpSync('web','web13',{recursive:true});fs.writeFileSync('web13/index.html',fs.readFileSync('web/index.html','utf8').replaceAll('8130','8138'));require('./srv').start(8138,'/tmp/t/web13');
(async()=>{const b=await chromium.launch(),dev=async()=>{const p=await(await b.newContext({reducedMotion:'reduce'})).newPage();p.err=[];p.on('pageerror',e=>p.err.push(e.stack));await p.goto('http://localhost:8138/');return p};
const p=await dev();
const r=await p.evaluate(()=>{let seed=7;const R=n=>(seed=(seed*1103515245+12345)%2147483648)%n;const key=(l,f=t=>t.d+t.a+t.t)=>l.map(f).sort().join('\n'),shops=['Coop','Migros','Kiosk','SBB'];let runs=0,mixed=0,sync=0;
const ledger=()=>{const l=[];for(let d=1;d<=20;d++)for(let i=R(6);i>0;i--)l.push({d:'2026-11-'+String(d).padStart(2,'0'),t:'Kauf '+shops[R(4)]+' Zürich',a:-[420,420,500,990][R(4)]});return l};
// Auszug: beginnt am Tagesanfang, endet irgendwo, auch mitten am Tag
const cut=l=>{const from=1+R(15),i=l.findIndex(t=>+t.d.slice(8)>=from),n=1+R(30);return l.slice(Math.max(0,i),Math.max(0,i)+n)};
const imp=(s,list)=>{const i=uid(),o=onlyNew(s.tx,list);addTx(s.tx,o.fresh.map(t=>({...t,i})));s.imports.push({id:i,n:'x',at:'2026-12-01'});return o};
const want=(files,f)=>{const m=new Map();for(const x of files){const c=new Map();for(const t of x){const k=f(t);c.set(k,(c.get(k)||0)+1)}for(const[k,n]of c)m.set(k,Math.max(n,m.get(k)||0))}return[...m].flatMap(([k,n])=>Array(n).fill(k)).sort().join('\n')};
for(let n=0;n<1500;n++){const l=ledger();const files=[l.slice(),...Array.from({length:1+R(5)},()=>cut(l))].slice(R(2)).filter(x=>x.length);for(let i=files.length-1;i>0;i--){const j=R(i+1);[files[i],files[j]]=[files[j],files[i]]}if(!files.length)continue;
 const s=emptyState();for(const x of files)imp(s,x);if(key(s.tx)!==want(files,t=>t.d+t.a+t.t))return'Ein Gerät, Fall '+n;for(const x of files)if(imp(s,x).fresh.length)return'Wiederholung '+n;runs++;
 // zwei Geräte teilen sich die Auszüge, danach Abgleich in beide Richtungen
 const g=[emptyState(),emptyState()];files.forEach((x,i)=>imp(g[i%2],x));const srv=flatten(g[0]);const m1=merge({},flatten(g[1]),srv,true),m0=merge(marks(srv),flatten(g[0]),m1);if(key(unflatten(m0).tx)!==want(files,t=>t.d+t.a+t.t)||JSON.stringify([...m0].sort())!==JSON.stringify([...m1].sort()))return'Zwei Geräte, Fall '+n;sync++;
 // jeder Auszug zufällig in XML- oder CSV-Schreibweise, vollständiger Auszug zuerst
 const other=x=>x.map(t=>({...t,t:t.t.replace('Kauf ','Kartenzahlung Debit ')+' Karte 1234'})),q=emptyState();imp(q,l);for(const x of files)imp(q,R(2)?other(x):x);if(key(q.tx,t=>t.d+t.a)!==key(l,t=>t.d+t.a))return'Gemischt, Fall '+n;mixed++}
// halber Tag, anderes Format: der richtige Kauf wird als vorhanden erkannt
let s=emptyState();imp(s,[{d:'2026-11-05',t:'Einkauf Coop City',a:-500}]);let o=onlyNew(s.tx,[{d:'2026-11-05',t:'TWINT Migros Bern',a:-500},{d:'2026-11-05',t:'Karte Coop City Bern',a:-500}]);if(o.fresh.length!==1||!/Migros/.test(o.fresh[0].t))return'Falsche Zuordnung';
// halber Tag, gleiches Format, gleicher Betrag in anderem Laden: keine Nachfrage
s=emptyState();imp(s,[{d:'2026-11-05',t:'Coop',a:-500}]);o=onlyNew(s.tx,[{d:'2026-11-05',t:'Coop',a:-500},{d:'2026-11-05',t:'Migros',a:-500}]);if(o.doubt.length||o.fresh.length!==1||o.known!==1)return'Unnötige Nachfrage';addTx(s.tx,o.fresh.map(t=>({...t,i:'zz'})));if(findDoubles(s).length)return'Falscher Alarm';
return[runs,sync,mixed].join(' ')});
A(/^\d+ \d+ \d+$/.test(r),r);console.log('Fälle',r);
// Oberfläche mit Dateien
const xml=l=>`<Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.08"><BkToCstmrStmt><Stmt>${l.map(([d,t,a])=>`<Ntry><Amt Ccy="CHF">${Math.abs(a).toFixed(2)}</Amt><CdtDbtInd>${a<0?'DBIT':'CRDT'}</CdtDbtInd><Sts><Cd>BOOK</Cd></Sts><BookgDt><Dt>${d}</Dt></BookgDt><AddtlNtryInf>${t}</AddtlNtryInf></Ntry>`).join('')}</Stmt></BkToCstmrStmt></Document>`,csv=l=>'Datum;Text;Betrag\n'+l.map(([d,t,a])=>[d,t,a.toFixed(2)].join(';')).join('\n');
const L=[['2026-11-02','Coop',-5],['2026-11-02','Coop',-5],['2026-11-03','Lohn',4000],['2026-11-04','Migros',-20],['2026-11-05','SBB',-8]],Z=[...L,['2026-11-05','SBB',-8],['2026-11-09','Kino',-19]],V=l=>l.map(([d,t,a])=>[d,'Karte '+t+' Zürich',a]);
const file=(p,n,t)=>p.evaluate(([n,t])=>startImport(new File([t],n),async()=>{}).then(()=>[S.tx.length,!!ui.pre]),[n,t]);
A.deepEqual(await file(p,'a.xml',xml(L)),[5,false]);A.deepEqual(await file(p,'b.xml',xml(Z)),[7,false]);A(/2 neue Buchungen, 5 waren schon da/.test(await p.innerText('#app')));
A.deepEqual(await file(p,'c.csv',csv(V(Z))),[7,true]);let t=await p.innerText('#app');A(/7 Buchungen haben dasselbe Datum/.test(t)&&/Nichts Neues/.test(t),t);A.equal(await p.locator('[data-k=take]').isDisabled(),true);await p.locator('[data-k=both]').click();A(/7 Buchungen speichern/.test(await p.innerText('#app')));await p.locator('[data-k=both]').click();
A.deepEqual(await file(p,'d.csv',csv([...V(Z),['2026-11-10','Buch',-30]])),[7,true]);await p.locator('[data-k=take]').click();await p.waitForTimeout(400);A.equal(await p.evaluate(()=>S.tx.length),8);t=await p.innerText('#app');A(/1 neue Buchung, 7 waren schon da/.test(t)&&!/wahrscheinlich doppelt/.test(t),t);
// bewusst trotzdem speichern: danach keine Nachfrage mehr
const u=await dev();await file(u,'a.xml',xml(L));await file(u,'a.csv',csv(V(L)));await u.locator('[data-k=both]').click();await u.locator('[data-k=take]').click();await u.waitForTimeout(400);A.equal(await u.evaluate(()=>S.tx.length),10);A(!/wahrscheinlich doppelt/.test(await u.innerText('#app')));
// zwei Geräte, eines XML, eines CSV, dann echter Abgleich
const m=await dev(),i=await dev();await file(m,'a.xml',xml(Z));await file(i,'a.csv',csv(V(L)));await i.evaluate(()=>{const t=S.tx.find(t=>/Migros/.test(t.t));t.c='restaurant';save()});const pw=await m.evaluate(async()=>{await syncStart();return syncCfg().pw});await i.evaluate(pw=>syncJoin(pw).then(()=>syncNow()),pw);await m.evaluate(()=>syncNow());
A.equal(await m.evaluate(()=>S.tx.length),12);await m.evaluate(()=>go({}));A(/5 Buchungen sind wahrscheinlich doppelt/.test(await m.innerText('#app')));await m.locator('[data-k=doppelte-zeigen]').click();await m.locator('[data-k=doppelte-weg]').click();await m.evaluate(()=>syncNow());await i.evaluate(()=>syncNow());
for(const x of [m,i]){A.equal(await x.evaluate(()=>S.tx.length),7);A(!/wahrscheinlich doppelt/.test(await x.innerText('#app')));A.equal(await x.evaluate(()=>catOf(S,S.tx.find(t=>/Migros/.test(t.t))).id),'restaurant')}
A.deepEqual([p,u,m,i].flatMap(x=>x.err),[]);console.log('n13 OK')})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
