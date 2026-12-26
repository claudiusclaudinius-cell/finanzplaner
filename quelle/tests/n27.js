// Verlauf als eine Ansicht, Startseite ohne Rückblick, Schnitt ab Juli als Vorschlag in der Planung. Alle Beträge sind erfunden.
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844}},async T=>{const {p,A,k,w,body}=T,S=(f,a)=>p.evaluate(f,a),bild=async n=>process.env.BILD&&(await w(300),await p.screenshot({path:process.env.BILD+n+'.png',fullPage:true}));
await p.clock.setFixedTime(new Date('2026-12-26T12:00:00'));await p.reload();
await S(()=>{S=emptyState();const l=[['2026-03-02','Migros',-90000]];for(const m of ['07','08','09','10','11'])l.push([`2026-${m}-01`,'Lohn Muster AG',300000],[`2026-${m}-02`,'Miete',-100000],[`2026-${m}-03`,'Helsana',-30000],[`2026-${m}-05`,'Migros',-40000],[`2026-${m}-09`,'Restaurant A',-20300],[`2026-${m}-28`,'Kino',-1000]);l.push(['2026-10-10','Ryanair',-50000],['2026-12-20','Migros',-77700]);addTx(S.tx,l.map(([d,t,a])=>({d,t,a})));save();go({tab:'start'})});
let t=await body();A(!/Rückblick|Seit Juli/.test(t),t);
A.deepEqual(await S(()=>TABS.map(t=>t[1])),['Start','Verlauf','Sparplan','Planung','Buchungen','Reisen','Vermögen','Einstellungen']);
await k('tab-monat').click();await w();A.equal(await p.locator('[data-k=scope] button').count(),4);await k('scope-alle').click();await w();t=await body();A(/Im Schnitt pro Monat übrig/.test(t)&&/12 Monate/.test(t),t);await bild('verlauf');await k('s-2026-11').click();await w();A.deepEqual(await S(()=>[ui.tab,ui.scope,ui.month]),['monat','monat','2026-11']);
// Vorlage ausfüllen: nichts ist eingetragen, Vorschläge stehen im Feld
await S(()=>go({tab:'planung',year:'2027'}));await k('w-vorlage').click();await w(500);
const v=()=>S(()=>{const h=planHints(S,'2027');return[h.months.length,Object.fromEntries([...h.by].map(([id,a])=>[S.plans[2027].items.find(i=>i.id===id).n,a]))]});
A.deepEqual(await v(),[5,{Lebensmittel:40000,Restaurant:20500,Krankenkasse:30000,Freizeit:1000}]);A.equal(await S(()=>S.plans[2027].items.reduce((n,i)=>n+i.a,0)),0);
const id=n=>S(n=>S.plans[2027].items.find(i=>i.n===n).id,n),leb=await id('Lebensmittel'),fr=await id('Freizeit');t=await body();A(/4 Vorschläge aus deinen Buchungen/.test(t)&&/Vorschlag CHF\s400/.test(t)&&/Juli bis November 2026/.test(t),t);
await k('h-i-'+leb).click();await w();A.equal(await k('pa-'+leb).getAttribute('placeholder'),'400.00');A.equal(await k('pa-'+leb).inputValue(),'');await bild('planung');
await k('pv-'+leb).click();await w();A.equal(await k('pa-'+leb).inputValue(),'400.00');A.equal(await k('ph-'+leb).count(),0);
// Eigener Betrag bleibt, auch wenn alle übernommen werden
await k('h-i-'+fr).click();await w();await k('pa-'+fr).fill('55');await k('pa-'+fr).blur();await w();A(/Schnitt Juli bis November 2026: CHF\s10 pro Monat/.test(await k('ph-'+fr).innerText()));
await k('pv-alle').click();await w(500);A.deepEqual(await S(()=>JSON.parse(localStorage.getItem(KEY)).plans[2027].items.filter(i=>i.a).map(i=>[i.n,i.a])),[['Lebensmittel',40000],['Restaurant',20500],['Krankenkasse',30000],['Freizeit',5500]]);A.equal(await k('vorschlag').count(),0);
// Oberkategorie, mehrere Posten, anderer Rhythmus, vergangenes Jahr, ohne ganze Monate
const pl=l=>S(l=>{const s={...S,plans:{2027:{start:0,goal:0,tax:noTax(),items:l.map(([c,a,r=1],i)=>({id:c+i,n:c,c,a,r,m:1,e:12}))}}};return Object.fromEntries(planHints(s,'2027').by)},l);
A.deepEqual(await pl([['essen',0]]),{essen0:60500});A.deepEqual(await pl([['essen',0],['restaurant',0]]),{essen0:40000,restaurant1:20500});A.deepEqual(await pl([['essen',70000],['restaurant',0]]),{essen0:60500});
A.deepEqual(await pl([['lebensmittel',100],['lebensmittel',200]]),{});A.deepEqual(await pl([['lebensmittel',100],['lebensmittel',0]]),{lebensmittel0:40000});A.deepEqual(await pl([['lebensmittel',0,12],['gesundheit',0,12],['wohnen',0],['lohn',0],['reisen',0]]),{lebensmittel0:480000});
A.deepEqual(await S(()=>[planHints({...S,plans:{2026:S.plans[2027]}},'2026').by.size,planHints({...S,tx:S.tx.slice(-1)},'2027').by.size]),[0,0]);
for(const width of [320,1300]){await p.setViewportSize({width,height:800});for(const o of [{tab:'start'},{tab:'planung',part:'posten'},...['woche','monat','seit','alle'].map(scope=>({tab:'monat',scope}))]){await S(o=>go(o),o);A(await S(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.seg button')].every(b=>b.scrollWidth<=b.clientWidth+1)),JSON.stringify(o)+width)}}
}).then(()=>console.log('n27 OK'),e=>{console.error(e);process.exit(1)});
