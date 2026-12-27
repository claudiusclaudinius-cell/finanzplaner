// «Verlauf» mit zwei Reitern: Alle Monate (Schnitt nur aus ganzen Monaten, künftige Monate als Prognose gemäss Plan) und Ein Monat. Alle Beträge sind erfunden.
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844},deviceScaleFactor:process.env.BILD?2:1,colorScheme:process.env.DUNKEL?'dark':'light'},async T=>{const {p,A,k,w}=T,S=(f,a)=>p.evaluate(f,a),bild=async n=>process.env.BILD&&(await w(300),await p.screenshot({path:process.env.BILD+n+'.png',fullPage:true})),norm=t=>t.replaceAll('\u00a0',' ').replace(/\s+/g,' '),body=async()=>norm(await T.body()),text=async n=>norm(await k(n).innerText());
const zeit=async d=>{await p.clock.setFixedTime(new Date(d))};await zeit('2026-12-27T12:00:00');await p.reload();
const daten=()=>{S=emptyState();S.begin='2027-03';const cat=n=>ownCat(S.cats,n)?.id||n,M={'07':[620,540,300,150,0],'08':[620,560,340,160,900],'09':[620,580,290,170,0],10:[620,610,380,170,240],11:[620,610,340,150,0],12:[620,500,470,120,0]},c=['wohnen','lebensmittel','freizeit','oev','reisen'].map(cat);
for(const [m,l] of Object.entries(M))l.forEach((a,i)=>{if(!a)return;const teile=i===1||i===2?[['03',.25],['10',.25],['17',.5]]:[[i===4?'09':'02',1]];teile.forEach(([d,f])=>addTx(S.tx,[{d:`2026-${m}-${d}`,t:['Miete Beispiel','Laden Muster','Kino Muster','Bahn Muster','Reisebüro Muster'][i],a:-Math.round(a*f*100),c:c[i]}]))});
for(const m of ['07','08','09','10','11'])addTx(S.tx,[{d:`2026-${m}-28`,t:'Lohn Muster',a:300000,c:'lohn'}]);
const it=[['Lohn netto','lohn',540000,1,3],['Miete','wohnen',140000,1,3],['Krankenkasse','gesundheit',32000,1,3],['Lebensmittel','lebensmittel',62000,1,3],['ÖV','oev',23000,1,3],['Freizeit','freizeit',32000,1,3],['Ferien','reisen',150000,12,7]];
S.plans[2027]={start:500000,goal:0,tax:{a:45000,m:3,s:0},items:it.map(([n,c,a,r,m],i)=>({id:'p'+i,n,c:cat(c),a,r,m,e:12}))};
S.exam={...newExam(S,'2026-12'),have:0,rate:150000,items:[{id:'a',n:'Wohnen',a:300000,r:1}]};linkPlan(S,true);save()};
await S(daten);
// Alle Monate: Dezember läuft noch und zählt nicht zum Schnitt, die Prognose auch nicht. (1610+2580+1660+2020+1720)/5
await k('tab-monat').click();await w();let t=await body();A.equal(await k('scope').locator('button').count(),2);A(/Im Schnitt pro Monat ausgegeben CHF 1'918/.test(t)&&/Juli bis November 2026, zusammen CHF 9'590/.test(t),t);
A.equal(await text('jahr-2026'),"2026 1'610 Jul 2'580 Aug 1'660 Sep 2'020 Okt 1'720 Nov 1'710 Dez");await bild('alle');
const o=await S(()=>{const l=[...outlook(S,'2026-12').values()];return{first:l[0].m,last:l.at(-1).m,learn:S.exam.learn,sum:l.every(r=>r.inn===r.spend+r.move+r.free),same:versus(S).spend===francs(l.reduce((n,r)=>n+r.spend,0)/l.length)||Math.abs(versus(S).spend-l.reduce((n,r)=>n+r.spend,0)/l.length)<200}});A.equal(o.first,'2027-03');A.equal(await S(m=>shiftMonth(m,1),o.last),o.learn);A(o.sum&&o.same,JSON.stringify(o));
// Januar und Februar haben keinen Plan: keine Zahl
A.equal(await k('s-2027-01').innerText().then(norm),'Jan');A(/keine Angaben/.test(await k('s-2027-02').getAttribute('aria-label')));A(/Prognose gemäss Plan CHF 3'340/.test(norm(await k('s-2027-04').getAttribute('aria-label'))));A(/Prognose gemäss Plan/.test(await text('monate'))&&/Noch nicht vollständig/.test(await text('monate')));
// alle Säulen im gleichen Massstab
A(await S(()=>{const g=(m)=>[...document.querySelectorAll(`[data-k="s-${m}"] i`)].reduce((n,e)=>n+e.getBoundingClientRect().height,0);return Math.abs(g('2026-08')/g('2027-04')-2580/3340)<.02}));
// Wofür: antippen zeigt Unterkategorien
t=await text('wofuer');A(/Reisen 228/.test(t)&&/Fixkosten 620/.test(t),t);await k('h-se-g:essen').click();await w();t=await text('detail-g:essen');A(/Essen CHF 2'900/.test(t)&&/Lebensmittel/.test(t),t);await k('h-sk-lebensmittel').click();await w();A(/Laden Muster, 15 Mal/.test(await text('detail-g:essen')));await bild('wofuer');await k('h-se-g:essen').click();await w();A.equal(await k('detail-g:essen').count(),0);
// Ein Monat, ganz importiert: Üblich ohne diesen Monat und ohne Reisen
await k('s-2026-11').click();await w();t=await body();A.deepEqual(await S(()=>[ui.scope,ui.month]),['monat','2026-11']);A(/Wie üblich/.test(t)&&/Schnitt aus Juli bis Oktober 2026/.test(t),t);
await S(()=>settle({month:'2026-08'}));t=await body();A(/Ausgegeben CHF 2'580/.test(t)&&/Ohne Reisen von CHF 900/.test(t)&&/Schnitt aus Juli bis November 2026 ohne diesen Monat/.test(t),t);
A(await S(()=>{const h=n=>document.querySelector(`[data-k="${n}"] .shape`).getBoundingClientRect().height,a=n=>+document.querySelector(`[data-k="${n}"] .big`).textContent.replace(/\D/g,'');return Math.abs(h('vm-soll')/h('vm-ist')-a('vm-soll')/a('vm-ist'))<.02}));
// Der angebrochene Monat ist als solcher erkennbar
await S(()=>settle({month:'2026-12'}));t=await body();A(/Bisher ausgegeben CHF 1'710/.test(t)&&/Dezember, bis 17\./.test(t)&&/importiert bis 17\. Dezember/.test(t),t);A(!/weniger als üblich/i.test(t));await bild('monat');
// Wochen ergeben zusammen den Alltag
t=await text('wochen');A(/1\.–6\./.test(t)&&/14\.–20\./.test(t)&&!/28\./.test(t),t);A.deepEqual(await S(()=>[weeksIn(S,'2026-12').reduce((n,z)=>n+z.sum,0),weeksIn(S,'2026-08').reduce((n,z)=>n+z.sum,0),weeksIn(S,'2026-08').map(z=>z.b).join()]),[109000,106000,'2026-08-02,2026-08-09,2026-08-16,2026-08-23,2026-08-30,2026-08-31']);
await k('w-2026-12-14').click();await w();t=await text('woche');A(/14\. bis 20\. Dez\. CHF 485/.test(t)&&/Laden Muster/.test(t),t);await bild('woche');await k('w-2026-12-14').click();await w();A.equal(await k('woche').count(),0);
// Weiter in die Zukunft: ohne Plan keine Zahlen, mit Plan klar als Prognose
await k('next').click();await w();t=await body();A(/Januar 2027/.test(t)&&/Noch kein Verlauf/.test(t)&&/beginnt im März 2027/.test(t)&&!/CHF/.test(t),t);await S(()=>settle({month:'2027-07'}));t=await body();A(/Prognose gemäss Plan CHF 4'840/.test(t)&&/Auf die Seite 560/.test(t)&&!/Es fehlen/.test(t),t);await bild('prognose');
await S(()=>settle({month:'2040-01'}));A(/noch keinen Plan/.test(await body()));
// Ab März 2027: geplant gegen wirklich
await zeit('2027-05-10T12:00:00');await S(()=>{const c=n=>ownCat(S.cats,n)?.id||n;for(const [m,e] of [['03',620],['04',780],['05',200]]){addTx(S.tx,[['01','Miete',-140000,'wohnen'],['02','Krankenkasse',-32000,'gesundheit'],['05','Laden Muster',-e*100,'lebensmittel'],['06','Bahn Muster',-23000,'oev']].map(([d,t,a,k])=>({d:`2027-${m}-${d}`,t,a,c:c(k)})));if(m!=='05')addTx(S.tx,[{d:`2027-${m}-24`,t:'Lohn Muster',a:540000,c:'lohn'},{d:`2027-${m}-29`,t:'Kino Muster',a:-32000,c:c('freizeit')},{d:`2027-${m}-29`,t:'Sparen',a:-150000,c:examCat(S).id}])}save();go({tab:'monat',scope:'monat',month:'2027-04'})});await w();
t=await body();A(/Mehr als geplant CHF 160/.test(t)&&/Geplant 3'340/.test(t)&&/April 3'500/.test(t)&&/Geplant 1'500 1'500/.test(t)&&/450 für Steuern reserviert/.test(t)&&/geplant CHF 620/.test(t),t);await bild('geplant');
await S(()=>settle({month:'2027-03'}));A(/Wie geplant/.test(await body()));await S(()=>settle({month:'2027-05'}));t=await body();A(/Bisher ausgegeben/.test(t)&&/Mai, bis 6\./.test(t),t);
// Der laufende Monat reicht in der Übersicht bis zum Plan, der Schnitt zählt ihn nicht
await S(()=>go({tab:'monat',scope:'alle'}));A(/Prognose gemäss Plan CHF 3'340/.test(norm(await k('s-2027-05').getAttribute('aria-label'))));t=await body();A(/Juli 2026 bis April 2027/.test(t),t);A.equal(await S(()=>spentSince(S,'2027-04','2027-04').out),350000);await bild('mai');
// Der Bereich «Plan» schaut nur noch nach vorn
await S(()=>go({tab:'plan'}));A(!/Bisherige Monate/.test(await body()));
// Ohne Sparplan, ohne Planung, ohne ganzen Monat, nur Eingänge
await S(()=>{S.exam=null;save();go({tab:'monat',scope:'alle'})});A.equal(await S(()=>[...outlook(S,'2027-05').keys()].at(-1)),'2027-12');await S(()=>{S.plans={};save();go({tab:'monat',scope:'alle'})});A(!/Prognose/.test(await body()));
await S(()=>{S=emptyState();addTx(S.tx,[{d:'2027-05-02',t:'Laden Muster',a:-5000,c:'lebensmittel'}]);save();ui.since=SINCE;go({tab:'monat',scope:'alle'})});A(/Noch kein ganzer Monat/.test(await body()));await S(()=>go({tab:'monat',scope:'monat',month:'2027-05'}));A.equal(await k('vm-soll').count(),0);
await S(()=>{S=emptyState();addTx(S.tx,[{d:'2027-05-02',t:'Lohn',a:5000,c:'lohn'}]);save();go({tab:'monat',scope:'alle'});go({tab:'monat',scope:'monat',month:'2027-05'});go({tab:'monat',scope:'monat',month:'2027-04'})});A(/keine Buchungen/.test(await body()));
// Breiten: nichts ragt hinaus, Beträge und Namen passen
await zeit('2026-12-27T12:00:00');await S(daten);
for(const width of [320,390,768,1024,1300]){await p.setViewportSize({width,height:900});for(const o of [{scope:'alle'},{scope:'alle',open:'se-g:essen'},{scope:'monat',month:'2026-08'},{scope:'monat',month:'2026-12'},{scope:'monat',month:'2027-07'}]){await S(o=>go({tab:'monat',...o}),o);await w();const n=width+JSON.stringify(o);A(await S(()=>document.documentElement.scrollWidth<=innerWidth),n);
A.deepEqual(await S(()=>[...document.querySelectorAll('.run button')].filter(b=>{const r=b.getBoundingClientRect(),a=b.querySelector('.amount')?.getBoundingClientRect(),s=b.querySelector('.side');return s.scrollWidth>s.clientWidth+1||a&&(a.width>r.width+1||a.left<r.left-1||a.right>r.right+1)}).map(b=>b.dataset.k)),[],n);A(await p.$$eval('.block .name',(l)=>innerWidth<390||l.every(e=>e.scrollWidth<=e.clientWidth)),n);if(width===1300||width===320)await bild('b'+width+(o.month||'alle')+(o.open?'auf':''))}}
}).then(()=>console.log('n37 OK'),e=>{console.error(e);process.exit(1)});
