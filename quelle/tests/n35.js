// Bereich «Plan»: Vergleich von Ausgaben und Sparplan, vergangene Monate, Reiter. Alle Beträge sind erfunden.
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844},deviceScaleFactor:process.env.BILD?2:1,colorScheme:process.env.DUNKEL?'dark':'light'},async T=>{const {p,A,k,w}=T,S=(f,a)=>p.evaluate(f,a),bild=async n=>process.env.BILD&&(await w(300),await p.screenshot({path:process.env.BILD+n+'.png'})),body=async()=>(await T.body()).replaceAll('\u00a0',' ');
const zeit=async d=>{await p.clock.setFixedTime(new Date(d));};await zeit('2026-12-27T12:00:00');await p.reload();
// ohne alles: Reiter und Hinweis
await k('tab-plan').click();await w();A(/Noch kein Sparplan/.test(await body()));await k('bereich-planung').click();await w();A.equal(await S(()=>ui.tab),'planung');A.equal(await k('tab-plan').getAttribute('aria-current'),'page');
const daten=()=>{S=emptyState();S.begin='2027-03';const l=[['Lohn netto','lohn',540000,1,4],['Lohn netto, ab 8. März','lohn',418000,12,3],['Miete','wohnen',140000,1,3],['Umzug und Einrichtung','wohnen',180000,12,3],['Krankenkasse','gesundheit',32000,1,3],['Lebensmittel','lebensmittel',45000,1,3],['Restaurant','restaurant',17000,1,3],['ÖV','oev',13000,1,3],['Freizeit','freizeit',19000,1,3],['Ferien','reisen',150000,12,7]];
S.plans[2027]={start:500000,goal:0,tax:{a:45000,m:3,s:0},items:l.map(([n,c,a,r,m],i)=>({id:'p'+i,n,c:ownCat(S.cats,c)?.id||c,a,r,m,e:12}))};
S.exam={...newExam(S,'2026-12'),have:100000,rate:150000,items:[{id:'a',n:'Wohnen',a:300000,r:1}]};linkPlan(S,true);save()};
await S(daten);await S(()=>go({tab:'plan'}));
const v=await S(()=>{const v=versus(S),b=spendBlocks(v),f=savePlan(S);return {...v,by:0,fix:45000+f.rows.reduce((n,r)=>n+['wohnen','gesundheit'].reduce((z,c)=>z+r.by.get(c),0),0)/f.rows.length,b,avg:f.avg,miss:f.target-f.proj,n:f.rows.length,x:examStatus(S).need}});
A.equal(v.inn,v.spend+v.free+v.move);A.equal(v.b.reduce((n,b)=>n+b.a,0),v.spend);A.deepEqual(v.b.map(b=>b.a),v.b.map(b=>b.a).sort((a,b)=>a-b));A(!v.b.some(b=>b.n==='Steuern'));A(Math.abs(v.b.at(-1).a-v.fix)<1000,'Steuern zählen zu den Fixkosten');A.equal(v.b.at(-1).n,'Fixkosten');A.equal(v.met,v.miss<=0);A.equal(v.gap,Math.max(0,v.want-v.free));A.equal(v.n,14);
let t=await body();A(/Es fehlen pro Monat/.test(t)&&/März 2027 bis April 2028/.test(t)&&/Weniger ausgeben/.test(t)&&/später lernen/.test(t)&&/Sparrate erhöhen/.test(t),t);A(!/Passt das in dein Budget/.test(t));
const hoch=await p.$$eval('.shape',l=>l.map(e=>e.getBoundingClientRect().height));A(Math.abs(hoch[0]/hoch[1]-v.spend/(v.want+v.move))<.02,String(hoch));A(await p.$$eval('.block',l=>l.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().height>=26)));await bild('vergleich');
// später lernen reicht wirklich
A(await S(()=>{const s=JSON.parse(JSON.stringify(S)),l=versus(S).later;setFlow(s.exam,{},l);return versus(s).met}));
await k('vg-aus').click();await w();A.deepEqual(await S(()=>[ui.tab,ui.year,ui.part]),['planung','2027','uebersicht']);await k('bereich-plan').click();await w();await k('vg-seite').click();await w();A.equal(await S(()=>ui.tab),'pruefung');A(!/Passt das/.test(await body()));await k('h-zu-vergleich').click();await w();A.equal(await S(()=>ui.tab),'plan');
// es geht auf, Sparrate zu hoch, viele Kategorien, Umbuchungen, kein Übriges
const fall=f=>S(f=>{const alt=JSON.stringify(S);eval('('+f+')()');save();go({tab:'plan'});const v=versus(S),r={gap:v.gap,want:v.want,need:v.need,free:v.free,met:v.met,move:v.move,sum:spendBlocks(v).reduce((n,b)=>n+b.a,0)-v.spend,t:document.querySelector('#app').innerText.replaceAll('\u00a0',' '),l:spendBlocks(v).length};S=JSON.parse(alt);return r},f.toString());
let r=await fall(()=>{S.exam.items[0].a=100000;S.exam.rate=80000});A(r.met&&!r.gap&&r.sum===0&&/Übrig zum Anlegen/.test(r.t)&&/Es geht auf/.test(r.t),r.t);await bild('geht-auf');
r=await fall(()=>{S.exam.items[0].a=100000;S.exam.rate=300000});A(r.met&&!r.gap&&r.want===r.need&&/Sparrate senken möglich/.test(r.t),r.t);
r=await fall(()=>{S.exam.rate=0;S.plans[2027].items.push({id:'u',n:'3a',c:'umbuchung',a:20000,r:1,m:3,e:12})});A(r.move===20000&&/Eigene Konten/.test(r.t)&&/Sparrate festlegen/.test(r.t),r.t);
r=await fall(()=>{for(let i=0;i<9;i++){S.cats.push({id:'x'+i,n:'Eigene Kategorie '+i,k:'aus',b:0});S.plans[2027].items.push({id:'x'+i,n:'x',c:'x'+i,a:1000+i*1000,r:1,m:3,e:12})}});A(r.l===8&&r.sum===0&&/Übriges/.test(r.t),r.t);
r=await fall(()=>{S.plans[2027].items[2].a=900000});A(r.free<0&&r.gap>r.want&&!/Gedeckt/.test(r.t),r.t);
r=await fall(()=>{S.exam.items=[]});A(/Zuerst der Bedarf/.test(r.t));
A(await S(()=>{const a=JSON.stringify(S);S.plans={};go({tab:'plan'});const t=document.querySelector('#app').innerText;S=JSON.parse(a);return /Zuerst der Lohn/.test(t)}));
// vergangene Monate: Plan und Wirklichkeit
await zeit('2027-05-10T12:00:00');await S(()=>{addTx(S.tx,[['2027-03-25','Lohn',418000,'lohn'],['2027-04-01','Miete',-140000,'wohnen'],['2027-04-02','KK',-32000,'gesundheit'],['2027-04-05','Migros',-54000,'lebensmittel'],['2027-04-07','Rest',-17000,'restaurant'],['2027-04-09','SBB',-13000,'oev'],['2027-04-12','Kino',-33000,'freizeit'],['2027-04-25','Lohn',540000,'lohn'],['2027-04-26','Sparen',-120000,'pruefung'],['2027-05-08','Migros',-1000,'lebensmittel']].map(([d,t,a,c])=>({d,t,a,c})));save();go({tab:'plan'})});
await S(()=>go({tab:'monat',scope:'monat',month:'2027-04'}));await w(200);t=(await body()).replace(/\s+/g,' ');A(/April 2027/.test(t)&&/Mehr als geplant CHF 230/.test(t)&&/Geplant 3'110/.test(t)&&/April 3'340/.test(t)&&/Fixkosten 2'170/.test(t)&&/Geplant 1'500 1'200/.test(t)&&/CHF 450 für Steuern reserviert/.test(t),t);await bild('april');
await k('next').click();await w();t=await body();A(/Mai 2027/.test(t)&&/Noch nicht vollständig/.test(t));
// Steuerzahlung: braucht zuerst die Rückstellung auf und zählt nicht doppelt, auch in der Jahresübersicht nicht
A.deepEqual(await S(()=>{const s=JSON.parse(JSON.stringify(S)),c=id=>s.cats.find(c=>c.id===id),pl=s.plans[2027];pl.items.push({id:'st',n:'Steuerzahlung',c:'steuern',a:400000,r:12,m:9,e:12});addTx(s.tx,[{d:'2027-09-05',t:'Steueramt',a:-420000,c:'steuern'}]);const m=monthVersus(s,'2027-09'),j=planSpend(s,'2027'),o=pl.items.pop();
const vor=planSpend(s,'2027').sum(c('steuern'));pl.items.push({...o,a:100000});pl.tax={a:0,m:3,s:100000};const alt=planSpend(s,'2027');return[m.plan(c('steuern')),m.real(c('steuern')),j.sum(c('steuern')),vor,alt.sum(c('steuern')),alt.items(c('steuern')).length,catTree(x=>x.id==='steuern').map(g=>g.id)]}),[130000,150000,535000,450000,0,2,['g:fix']]);
await zeit('2028-06-10T12:00:00');await S(()=>go({tab:'plan'}));A(/Die Lernzeit läuft/.test(await body()));await zeit('2026-12-27T12:00:00');
for(const width of [320,390,768,1300]){await p.setViewportSize({width,height:900});await S(()=>go({tab:'plan'}));await w();A(await S(()=>document.documentElement.scrollWidth<=innerWidth),width);A(await p.$$eval('.block',l=>l.every(e=>e.scrollWidth<=e.clientWidth+1)),width);await bild('b'+width)}
await S(()=>startDemo());await S(()=>go({tab:'plan'}));await w();await bild('demo');
}).then(()=>console.log('n35 OK'),e=>{console.error(e);process.exit(1)});
