// Geplante Ausgaben nach Ober- und Unterkategorien in der Planung. Alle Beträge sind erfunden.
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844}},async T=>{const {p,A,k,w,body}=T,S=(f,a)=>p.evaluate(f,a),bild=async n=>process.env.BILD&&(await w(300),await p.screenshot({path:process.env.BILD+n+'.png'}));
await p.clock.setFixedTime(new Date('2026-12-26T12:00:00'));await p.reload();
await S(()=>{S=emptyState();const l=[['Lohn netto','lohn',500000,1,4],['Lohn netto, ab 8. März','lohn',387000,12,3],['Miete','wohnen',120000,1,3],['Umzug und Einrichtung','wohnen',200000,12,3],['Krankenkasse','gesundheit',35000,1,3],['Hausrat und Haftpflicht','versicherung',24000,12,4],['Lebensmittel','lebensmittel',40000,1,3],['Mittagessen bei der Arbeit','mittag',22000,1,3],['Essen, Diverses','essen',5000,1,3],['Arbeitsweg','arbeitsweg',9000,1,3],['Kleider','einkauf',20000,3,3],['Freizeit','freizeit',0,1,3],['Ferien','reisen',150000,12,7],['Geld anlegen','anlegen',20000,1,3]];
S.plans[2027]={start:500000,goal:0,tax:{a:60000,m:3,s:0},items:l.map(([n,c,a,r,m],i)=>({id:'p'+i,n,c:ownCat(S.cats,c)?.id||c,a,r,m,e:12}))};save();go({tab:'planung',year:'2027',part:'uebersicht'})});
const x=await S(()=>{const x=planSpend(S,'2027');return{out:x.out,open:x.open.length,months:x.months,aus:planMonths(S,'2027').reduce((n,r)=>n+r.aus,0),cats:S.cats.filter(c=>c.k==='aus').reduce((n,c)=>n+x.sum(c),0)}});
A.equal(x.out,x.aus);A.equal(x.out,x.cats);A.equal(x.open,1);A.equal(x.months,12);
// Beginn im März: Januar und Februar zählen weder in den Summen noch im Schnitt, Posten davor fehlen
A.deepEqual(await S(()=>{const it=(id,c,a,r=1,m=1)=>({id,n:id,c,a,r,m,e:12}),s={...S,begin:'2027-03',plans:{2027:{start:0,goal:0,tax:noTax(),items:[it('miete','wohnen',100000),it('serafe','wohnen',33500,12,1),it('quartal','wohnen',30000,3),it('leer','freizeit',0),it('leerAlt','freizeit',0,12,2)]}}},x=planSpend(s,'2027'),w=s.cats.find(c=>c.id==='wohnen');return[x.out,x.months,x.items(w).map(z=>z.i.id),x.open.map(i=>i.id),x.out===planMonths(s,'2027').filter(r=>!r.off).reduce((n,r)=>n+r.aus,0),rhythmText(s.plans[2027].items[2],3)]}),[1090000,10,['miete','quartal'],['leer'],true,'alle 3 Monate, April bis Dezember']);
await S(()=>{S.begin='2027-03';save();go({})});A(/März bis Dezember/.test(await k('geplant').innerText()));
let t=await k('geplant').innerText();A(/Fixkosten[\s\S]*Essen[\s\S]*Reisen/.test(t)&&/1 Posten noch ohne Betrag/.test(t)&&!/Lohn|anlegen/.test(t),t);await bild('geplant');
await k('h-ps-g:essen').click();await w();t=await k('card-ps-g:essen').innerText();A(/Lebensmittel[\s\S]*Allgemein/.test(t),t);await bild('essen');
await k('h-ps-g:fix').click();await w();await k('h-pk-wohnen').click();await w();t=await k('card-pk-wohnen').innerText();A(/Miete/.test(t)&&/einmal, im März/.test(t),t);await bild('wohnen');
await k('ps-edit-wohnen').click();await w();A.deepEqual(await S(()=>[ui.part,ui.open]),['posten','i-p2']);const b=await k('h-i-p2').boundingBox();A(b.y>=0&&b.y<844,JSON.stringify(b));
await S(()=>go({part:'uebersicht'}));await k('ps-offen').click();await w();A.equal(await S(()=>ui.open),'i-p11');
await S(()=>{for(const i of S.plans[2027].items)i.a=0;go({part:'uebersicht'})});A(/Noch keine Beträge/.test(await k('geplant').innerText()));
await S(()=>{S.plans[2027].items[2].a=123456700;S.plans[2027].items[6].a=100;go({part:'uebersicht',open:'ps-g:fix',sub:'pk-wohnen'})});
for(const width of [320,768,1300]){await p.setViewportSize({width,height:900});await w();A(await S(()=>document.documentElement.scrollWidth<=innerWidth),width);await bild('b'+width)}
}).then(()=>console.log('n31 OK'),e=>{console.error(e);process.exit(1)});
