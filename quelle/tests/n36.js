// Sparplan-Übersicht mit Grafik, Steuerrückstellung samt Zahlung, Vergleich pro Jahr. Alle Beträge sind erfunden.
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844},deviceScaleFactor:process.env.BILD?2:1,colorScheme:process.env.DUNKEL?'dark':'light'},async T=>{const {p,A,k,w}=T,S=(f,a)=>p.evaluate(f,a),bild=async n=>process.env.BILD&&(await w(300),await p.screenshot({path:process.env.BILD+n+'.png',fullPage:false})),body=async()=>(await T.body()).replaceAll('\u00a0',' '),text=async n=>(await k(n).innerText()).replaceAll('\u00a0',' ').replace(/\s+/g,' ');
const zeit=async d=>{await p.clock.setFixedTime(new Date(d));};await zeit('2026-12-27T12:00:00');await p.reload();
const daten=()=>{S=emptyState();S.begin='2027-03';const l=[['Lohn netto','lohn',540000,1,4],['Lohn netto, ab 8. März','lohn',418000,12,3],['Miete','wohnen',140000,1,3],['Umzug und Einrichtung','wohnen',180000,12,3],['Krankenkasse','gesundheit',32000,1,3],['Lebensmittel','lebensmittel',45000,1,3],['Restaurant','restaurant',17000,1,3],['ÖV','oev',13000,1,3],['Freizeit','freizeit',19000,1,3],['Ferien','reisen',150000,12,7]];
S.plans[2027]={start:500000,goal:0,tax:{a:45000,m:3,s:0},items:l.map(([n,c,a,r,m],i)=>({id:'p'+i,n,c:ownCat(S.cats,c)?.id||c,a,r,m,e:12}))};
S.exam={...newExam(S,'2026-12'),have:100000,rate:150000,items:[{id:'a',n:'Wohnen',a:300000,r:1}]};linkPlan(S,true);save()};
await S(daten);await S(()=>{S.exam.items=[['Wohnen',110000,1],['Lebensmittel',50000,1],['Gesundheit',35000,1],['Alltag',20000,1],['Prüfung',300000,0]].map(([n,a,r],i)=>({id:'e'+i,n,a,r}));linkPlan(S);save()});
const stand=()=>S(()=>go({tab:'pruefung',exam:'stand'}));
// vor dem Beginn: noch nichts zurückgelegt, fällig im ersten April nach dem Lohnjahr
await stand();let t=await text('steuern');A.equal(t,"Steuern 0 von 6'300 450 pro Monat Fällig im April 2028");
const g=await S(()=>{const x=examStatus(S),l=[...document.querySelectorAll('.shape')].map(e=>e.getBoundingClientRect().height);return{l,target:x.target,proj:x.proj,cost:x.mon*x.n+x.once,n:document.querySelectorAll('.block').length}});A.equal(g.cost,g.target);A(Math.abs(g.l[0]-262)<2||Math.abs(g.l[1]-262)<2,String(g.l));A(Math.abs(g.l[0]/g.l[1]-g.target/Math.max(g.target,g.proj))<.02);await bild('spar');
await k('ex-braucht').click();await w();A.equal(await S(()=>ui.exam),'bedarf');await stand();await k('h-zu-steuern').click();await w(300);A.deepEqual(await S(()=>[ui.tab,ui.year,ui.open]),['planung','2027','p-tax']);

// Monat für Monat zurückgelegt
await zeit('2027-05-10T12:00:00');await stand();A.equal(await text('steuern'),"Steuern 1'350 von 6'300 450 pro Monat Fällig im April 2028");await bild('mai');
// bezahlt im April 2028: geht von der Rückstellung weg, danach zählt der nächste April
await zeit('2028-04-20T12:00:00');A.equal(await S(()=>taxNext(S).bal),630000);
await S(()=>{addTx(S.tx,[{d:'2028-04-12',t:'Steueramt',a:-500000,c:'steuern'},{d:'2028-04-25',t:'Lohn',a:540000,c:'lohn'},{d:'2028-04-02',t:'Miete',a:-140000,c:'wohnen'}]);save()});await stand();t=await text('steuern');A(/^Steuern 1'300 von 6'700 450 pro Monat Fällig im April 2029 CHF 5'000 im April bezahlt$/.test(t),t);await k('steuern').scrollIntoViewIfNeeded();await bild('bezahlt');
await S(()=>go({tab:'monat',scope:'monat',month:'2028-04'}));t=await body();A(/Aus Steuerrückstellung/.test(t),t);await bild('verlauf');
// der Zahlungsmonat zählt die Steuern nicht doppelt
A.deepEqual(await S(()=>{const s=JSON.parse(JSON.stringify(S));s.plans[2028]={start:0,goal:0,tax:{a:45000,m:1,s:planMonths(s,'2027')[11].tax},items:nextItems(s.plans[2027].items).map((i,n)=>({id:'n'+n,...i}))};const m=monthVersus(s,'2028-04'),i=investMonth(s,'2028-04');return[m.spent,i.tax,i.out]}),[185000,45000-500000,640000]);
// mehr bezahlt als zurückgelegt, Zahlung im März, Zahlung im Mai, Rückerstattung
const mit=(l,now,vor)=>S(([l,now,vor])=>{const s=JSON.parse(JSON.stringify(S));s.tx=s.tx.filter(t=>catOf(s,t).id!=='steuern');addTx(s.tx,l.map(([d,a])=>({d,t:'Steueramt '+d,a,c:'steuern'})));if(vor)s.plans[2027].items.push({id:'st',n:'Steuerzahlung',c:'steuern',r:12,e:12,...vor});const n=taxNext(s,now);return[n.bal,n.m,n.a,n.then]},[l,now,vor]);
A.deepEqual(await mit([['2028-04-05',-900000]],'2028-04'),[0,'2029-04',540000,540000]);
A.deepEqual(await mit([['2028-03-05',-500000]],'2028-03'),[85000,'2029-04',670000,670000]);
A.deepEqual(await mit([['2028-03-05',-500000]],'2028-04'),[130000,'2029-04',670000,670000]);
A.deepEqual(await mit([['2028-05-05',-500000]],'2028-05'),[175000,'2029-04',670000,670000]);
A.deepEqual(await mit([['2028-05-05',20000]],'2028-05'),[675000,'2029-04',1170000,1170000]);
// eigener Posten geht vor, eine Teilzahlung senkt den Rest
A.deepEqual(await mit([],'2027-05',{a:300000,m:9}),[135000,'2027-09',300000,315000]);
A.deepEqual(await mit([['2027-08-05',-100000]],'2027-08',{a:300000,m:9}),[170000,'2027-09',200000,215000]);
// ohne Rückstellung keine Karte, mit eigenem Lohn in der Lernzeit und mit Überschuss stimmt die Grafik
await zeit('2026-12-27T12:00:00');await S(()=>{S.tx=[];S.exam.pay=100000;S.exam.rate=250000;S.plans[2027].tax={a:0,m:3,s:0};linkPlan(S);save()});await stand();A.equal(await k('steuern').count(),0);t=await text('bild');A(/Lohn/.test(t)&&!/Es fehlen/.test(t),t);await bild('lohn');
await S(()=>{S.exam.items=[];save()});await stand();A.equal(await k('bild').count(),0);await S(daten);
// Zurücklegen zwischen den Prüfungen senkt den Zielbetrag. Der Vergleich folgt, auch wenn die eigene Sparrate höher ist.
await S(daten);for(const rate of [100000,250000,300000]){const l=[];for(const keep of [0,150000,300000]){await S(([r,k])=>{S.exam.rate=r;S.exam.keep=k;linkPlan(S);save();go({tab:'plan',vy:''})},[rate,keep]);const z=await S(()=>{const v=versus(S);return{want:v.want,gap:v.gap,miss:v.miss,jahr:yearVersus(S,v).reduce((n,z)=>n+z.want-z.free,0),rate:S.exam.rate}});A(Math.abs(z.jahr-z.miss)<=50,z.jahr+' '+z.miss);A((await text('zwei')).includes(await S(()=>plain(versus(S).want))));l.push(z)}A(l[0].want>l[1].want&&l[1].want>l[2].want&&l[0].gap>l[1].gap&&l[1].gap>l[2].gap,JSON.stringify(l))}
await S(daten);
// Überall dieselbe Aussage: Übersicht, Vergleich, Prognose, Monate und Startseite, bei jeder Sparrate, auch wenn sie sich nicht bezahlen lässt, vor dem Beginn und mittendrin
const zahl=async(n,re)=>+((await text(n)).match(re)||[])[1]?.replace(/'/g,'');
for(const [tag,buch] of [['2026-12-27',0],['2027-05-10',1],['2027-11-20',1]])for(const rate of [0,100000,300000])for(const faktor of [1,.7,.4]){const fallName=[tag,rate,faktor].join(' ');await zeit(tag+'T12:00:00');await S(daten);
await S(([r,f,b])=>{S.exam.rate=r;S.exam.items[0].a=Math.round(300000*f);if(b)addTx(S.tx,[{d:'2027-04-26',t:'Sparen Anwaltsprüfung',a:-170000,c:'pruefung'},{d:thisMonth()+'-02',t:'Sparen Anwaltsprüfung',a:-50000,c:'pruefung'}]);linkPlan(S);save();go({tab:'pruefung',exam:'stand'})},[rate,faktor,buch]);await w();
const z=await S(()=>{const x=examView(S),v=versus(S),f=savePlan(S),y=yearVersus(S,v);return{fehlt:Math.round((f.target-f.proj)/100),x:Math.round(x.short/100),jahr:y.reduce((n,z)=>n+z.want-z.free,0)/100,gap:v.gap/100,n:f.rows.length,ende:x.rows.filter(r=>r.m<S.exam.learn).at(-1).bal-f.proj,need:v.need,tight:x.tight,avg:f.avg}});
A.equal(z.x,z.fehlt,fallName);A(Math.abs(z.ende)<100,fallName+' '+z.ende);if(z.need)A(Math.abs(z.jahr-z.fehlt)<=1,fallName+JSON.stringify(z));if(z.fehlt>0){A(z.gap>0&&Math.abs(z.gap*z.n-z.fehlt)<=z.n,fallName+JSON.stringify(z));A.equal(await zahl('bild',/Es fehlen ([\d']+)/),z.fehlt,fallName);A(/Noch nicht auf Kurs/.test(await text('kurs')))}else{A(!/Es fehlen/.test(await text('bild'))&&/Auf Kurs/.test(await text('kurs')),fallName);A.equal(z.gap,0)}

const vor=await S(()=>examView(S).suggest);A.equal(await k('vorschlag').count(),vor?1:0,fallName);A(!vor||vor<=Math.max(z.avg,0),fallName);if(z.avg>0&&rate>z.avg)A(vor,fallName);
if(rate===300000&&faktor===1&&!buch){await bild('kurs');await p.setViewportSize({width:1300,height:900});await bild('kursw');await p.setViewportSize({width:390,height:844})}
await S(()=>go({tab:'plan',vy:''}));A.equal(/Es fehlen/.test(await body()),z.fehlt>0,fallName);await S(()=>go({tab:'pruefung',exam:'prognose'}));A.equal(/Es fehlen/.test(await body()),z.fehlt>0,fallName);await S(()=>go({tab:'start'}));t=await body();A(z.fehlt>0?!/Auf Kurs/.test(t):!/Noch nicht auf Kurs/.test(t),fallName);
// Vorschlag übernehmen: danach passt die Sparrate, der Vorschlag ist weg, die Aussage bleibt gleich
if(vor){await stand();await k(rate?'rate-mehr':'rate-neu').click();await w();A.deepEqual(await S(()=>[S.exam.rate,examView(S).suggest,Math.round(examView(S).short/100)]),[vor,null,z.fehlt],fallName);A.equal(await k('vorschlag').count(),0)}}
await zeit('2026-12-27T12:00:00');await S(daten);
// Vergleich pro Jahr: ergibt zusammen dasselbe wie die einzelnen Monate, bleibt auch im Mai ganz
await S(()=>go({tab:'plan'}));await k('vy-jahr').click();await w();t=await body();A(/Einnahmen CHF 52'780, März bis Dezember 2027/.test(t)&&/So geht es auf/.test(t)&&/Es fehlen/.test(await text('zwei'))&&/Es fehlen in diesem Jahr/.test(t)&&!/Zu wenig Lohn|Differenz/.test(t),t);await bild('jahr');
const j=()=>S(()=>{const v=versus(S),l=yearVersus(S,v);return l.map(z=>({y:z.y,n:z.rows.length,ok:z.inn===z.spend+z.move+z.free&&z.gap===Math.max(0,z.want-z.free),b:spendBlocks(z).reduce((n,b)=>n+b.a,0)-z.spend,d:Math.abs(z.rows.reduce((n,r)=>n+r.want-r.free,0)-(z.want-z.free))<100,want:Math.abs(z.want-v.want*z.rows.length)<=1000,free:z.free}))});
let l=await j();A.deepEqual(l.map(({free,...z})=>z),[{y:'2027',n:10,ok:true,b:0,d:true,want:true},{y:'2028',n:4,ok:true,b:0,d:true,want:true}]);
// «Monat für Monat» zeigt nur, was auf die Seite kann. Was zum Sparplan fehlt, steht oben und bei «Alle Jahre», auch pro Monat gerechnet wie im Vergleich pro Monat
t=await text('schritte');A(/Ausgeben Auf die Seite Vom Ersparten/.test(t)&&!/Es fehlen|Übrig/.test(t),t);t=await text('jahre');const gap=await S(()=>plain(versus(S).gap));A(t.includes('Zum Sparplan fehlen CHF '+gap+' pro Monat')&&/Zusammen .* Es fehlen/.test(t),t);await k('schritte').scrollIntoViewIfNeeded();await bild('fehlt');
await S(()=>{S.exam.items.forEach(i=>{i.a=Math.round(i.a*.5)});S.exam.rate=100000;linkPlan(S);save();go({tab:'plan',vy:'2027'})});await w();t=await text('schritte');A(!/Übrig|Es fehlen/.test(t),t);A(/Übrig sind CHF .* pro Monat/.test(await text('jahre')));await k('schritte').scrollIntoViewIfNeeded();await bild('schritte');await S(daten);await S(()=>go({tab:'plan',vy:'2027'}));await w();await k('jahre').scrollIntoViewIfNeeded();await bild('jahre');
await k('next').click();await w();A(/Januar bis April/.test(await body()));await k('next').click();await w();A.equal(await S(()=>ui.vy),'2028');await k('prev').click();await w();A.equal(await S(()=>ui.vy),'2027');
await zeit('2027-05-10T12:00:00');A.deepEqual((await j()).map(z=>[z.n,z.free]),l.map(z=>[z.n,z.free]));await zeit('2026-12-27T12:00:00');
for(const width of [320,390,768,820,1024,1180,1300]){await p.setViewportSize({width,height:900});for(const f of ['2027','2028','spar']){await S(f=>f==='spar'?go({tab:'pruefung',exam:'stand'}):go({tab:'plan',vy:f}),f);await w();A(await S(()=>document.documentElement.scrollWidth<=innerWidth),width+f);A(await p.$$eval('.year .num,.steps span,.block',l=>l.every(e=>e.scrollWidth<=e.clientWidth+2&&(!e.matches('.block')||[...e.children].every(c=>c.scrollWidth<=c.clientWidth+1&&c.offsetHeight<25)||innerWidth<390))),width+f);if(f==='2027'){A(await p.$$eval('[data-k="jahre"] .year > :first-child',l=>l.every(e=>e.scrollWidth<=e.clientWidth&&(e.children.length||e.offsetHeight<30))),'Zeile '+width);A(width<390||await p.$$eval('.block .name',l=>l.every(e=>e.scrollWidth<=e.clientWidth)),'gekürzt '+width)}await bild('w'+width+f)}}
await k('bereich-plan').click();await w();await k('vy-monat').click();await w();A(/pro Monat/.test(await body()));
// Umschalten und Blättern: die Seite bleibt, wo sie ist, der gedrückte Knopf bleibt an seiner Stelle. Ein Wechsel über das Menü beginnt oben.
for(const width of [390,1300]){await p.setViewportSize({width,height:500});await S(()=>go({tab:'plan',vy:''}));await w();
const roll=n=>S(n=>{const e=document.querySelector('[data-k="page"]');e.scrollTop=n;scrollTo(0,n)},n),oben=()=>S(()=>Math.max(scrollY,document.querySelector('[data-k="page"]').scrollTop)),top=n=>k(n).evaluate(e=>e.getBoundingClientRect().top),druck=async n=>{const a=await top(n);await k(n).evaluate(e=>e.click());await w(150);A(Math.abs(await top(n)-a)<2,width+n+a+' '+await top(n));A(await oben()>50,width+n)};
await roll(150);for(const n of ['vy-jahr','next','prev','vy-monat','bereich-pruefung','exam-prognose','exam-monate','exam-bedarf','exam-stand','bereich-planung','part-posten','part-uebersicht','bereich-plan'])await druck(n);
await S(()=>go({tab:'monat',scope:'monat'}));A.equal(await oben(),0)}
await p.setViewportSize({width:390,height:844});await S(()=>startDemo());for(const f of ['2027','spar']){await S(f=>f==='spar'?go({tab:'pruefung',exam:'stand'}):go({tab:'plan',vy:f}),f);await w();await bild('demo'+f)}
}).then(()=>console.log('n36 OK'),e=>{console.error(e);process.exit(1)});
