// Startseite und Rückblick: Vergleich mit Budget und Durchschnitt, unvollständige Zeiträume, Ursachen, Wirkung auf das Sparziel
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844}},async T=>{const {p,A,k,w,body}=T,S=(f,a)=>p.evaluate(f,a);
await p.clock.setFixedTime(new Date('2026-12-16T12:00:00'));await p.reload();
const r=await S(()=>{const o={},R=x=>({done:x.done,spent:x.spent,frame:x.frame,refs:x.refs,worse:x.worse.map(z=>[z.c.id,z.diff,z.set]),better:x.better.map(z=>[z.c.id,z.diff])});S=emptyState();
const add=l=>addTx(S.tx,l.map(([d,t,a])=>({d,t,a:-a*100})));
o.leer=dataTill(S);
add([['2026-09-01','Miete',1500],['2026-09-05','Restaurant A',50],['2026-09-20','Restaurant A',50],['2026-09-29','Coop',200]]);
o.erster=R(review(S,'monat','2026-09'));o.v=review(S,'monat','2026-09').comparable;
add([['2026-10-01','Miete',1500],['2026-10-05','Restaurant A',50],['2026-10-20','Restaurant A',50],['2026-10-28','Coop',200]]);
add([['2026-11-01','Miete',1900],['2026-11-05','Restaurant A',50],['2026-11-07','Restaurant B',50],['2026-11-12','Restaurant A',50],['2026-11-20','Restaurant A',50],['2026-11-25','Coop',100],['2026-11-29','Zalando',300],['2026-12-13','Coop',10],['2026-12-31','Coop',999]]);
const n=review(S,'monat','2026-11');o.nov=R(n);o.fix=n.fixed;o.c=n.worse.map(z=>cause(z)?.k||null);o.till=dataTill(S);o.pl=places(n.worse.find(z=>z.c.id==='restaurant').tx).map(z=>[z.n,z.count,z.sum]);
o.dez=R(review(S,'monat','2026-12'));
S.cats.find(c=>c.id==='restaurant').b=9000;const b=review(S,'monat','2026-11');o.bud=R(b);o.streak=b.worse.find(z=>z.c.id==='restaurant').streak;
S.plans={2026:{start:0,goal:0,tax:noTax(),items:[{id:'a',n:'R',c:'restaurant',a:30000,r:1,m:1,e:12},{id:'f',n:'F',c:'reisen',a:150000,r:12,m:11,e:12}]}};
o.plan=review(S,'monat','2026-11').worse.map(z=>z.c.id);const wk=review(S,'woche','2026-11-02');o.woche=[wk.rows.find(z=>z.c.id==='restaurant').yard,wk.rows.some(z=>z.c.id==='reisen'),wk.spent];
o.wo=[weekOf('2026-12-14'),weekOf('2026-12-20'),weekOf('2027-01-01'),addDays('2027-03-28',1),weekName('2026-12-28'),weekName('2026-12-14')];return o});
A.equal(r.leer,'');A.deepEqual(r.erster,{done:true,spent:30000,frame:0,refs:0,worse:[],better:[]});A.equal(r.v,false);
A.deepEqual(r.nov,{done:true,spent:60000,frame:30000,refs:2,worse:[['einkauf',30000,false],['restaurant',10000,false]],better:[['lebensmittel',-10000]]});A.equal(r.fix,190000);A.deepEqual(r.c,[null,'oft']);A.equal(r.till,'2026-12-13');A.deepEqual(r.pl,[['Restaurant A',3,15000],['Restaurant B',1,5000]]);
A.equal(r.dez.done,false);A.deepEqual(r.dez.better,[]);A.deepEqual(r.bud.worse[1],['restaurant',11000,true]);A.equal(r.streak,2);
A.deepEqual(r.plan,['einkauf']);A.deepEqual(r.woche,[7000,false,10000]);A.deepEqual(r.wo,['2026-12-14','2026-12-14','2026-12-28','2027-03-29','28. Dezember bis 3. Januar','14. bis 20. Dezember']);
// Ansichten
await S(()=>{S.plans={};S.cats.find(c=>c.id==='restaurant').b=0;save();go({tab:'start'})});await w();let t=await body();A(/Sparziel festlegen/.test(t));A(/Stand 13. Dezember, vor 3 Tagen/.test(t));A(!/Rückblick|üblich|Seit Juli|Hier kannst/.test(t),t);
await S(()=>go({tab:'monat',scope:'monat',month:'2026-11'}));t=await body();A(/CHF\s300 mehr als üblich/.test(t),t);A(/4 statt 2 Buchungen/.test(t));A(!/Zusammen/.test(t));await k('h-r-restaurant').click();await w();t=await body();A(/Restaurant A, 3 Mal/.test(t));A(/Das lief gut/.test(t));
await k('scope-woche').click();await w();await S(()=>settle({week:'2026-12-07'}));A(/7\. bis 13\. Dez\./.test(await body()));await k('next').click();await w();A(/noch nichts importiert/.test(await body()));
await S(()=>go({tab:'monat',scope:'monat',month:'2026-12'}));A(/Bisher CHF\s10 von/.test(await body()));A(/Noch nicht vollständig, importiert bis 13. Dezember/.test(await body()));
// Sparziel
await S(()=>{S.exam={...newExam(emptyState(),'2026-12'),rate:50000,items:[{id:'a',n:'a',a:1200000,r:0}]};setFlow(S.exam,{},'2027-12');go({tab:'start'})});t=await body();A(/Noch nicht auf Kurs/.test(t));A(/Nötig: CHF\s1'000 pro Monat/.test(t),t);await S(()=>go({tab:'monat',scope:'monat',month:'2026-11'}));t=await body();A(/Zusammen CHF\s400, fürs Ziel fehlen CHF\s500/.test(t),t);await S(()=>go({tab:'start'}));
await S(()=>{S.exam.rate=100000;render()});A(/Auf Kurs/.test(await body()));await S(()=>go({tab:'monat'}));A(!/fürs Ziel fehlen/.test(await body()));
await S(()=>{S.tx=[];go({tab:'start'})});A(/Gespart/.test(await body()));await S(()=>{delete S.exam;go({tab:'start'})});A(/Willkommen/.test(await body()));
// Schmales iPhone als App: nichts bricht im Wort um, Kopfzeile liegt unter dem unscharfen Bereich, Band deckt oben
const c=await p.context().newCDPSession(p);await c.send('Emulation.setTouchEmulationEnabled',{enabled:true});await p.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));await p.reload();A(await S(()=>document.documentElement.classList.contains('app')));
for(const width of [320,375,430]){await p.setViewportSize({width,height:800});for(const [tab,exam] of [['start',0],['pruefung',0],['start',1]]){await S(([tab,exam])=>{S=emptyState();if(exam)S.exam={...newExam(S),items:[{id:'a',n:'a',a:12345600,r:0}]};addTx(S.tx,[{d:'2026-12-13',t:'Coop',a:-1000}]);go({tab,exam:'stand'})},[tab,exam]);
const m=await S(()=>{const n=$k('number'),r=n.getBoundingClientRect();return [r.height/parseFloat(getComputedStyle(n).lineHeight),n.scrollWidth-n.clientWidth,document.querySelector('header h1').getBoundingClientRect().top,matchMedia('(any-pointer: coarse)').matches,getComputedStyle(document.querySelector('.band')).display]});A(m[0]<1.5&&m[1]<=0,`${width} ${tab} ${m}`);A(m[3]&&m[2]>=112&&m[4]==='block',`${width} ${tab} ${m}`)}}
const u=await S(()=>{const g=(q,k)=>getComputedStyle(document.querySelector(q))[k],t=document.querySelector('.tabs').getBoundingClientRect(),R=document.documentElement;return {hoch:R.getBoundingClientRect().height===innerHeight&&t.bottom===innerHeight,farbe:[g('html','backgroundColor'),g('body','backgroundColor'),g('.tabs','backgroundColor')],seite:g('.page','backgroundColor'),fest:R.scrollHeight<=innerHeight,streifen:[screen.height-innerHeight,stripBelow(0)]}});
A(u.hoch&&u.fest&&new Set(u.farbe).size===1&&u.seite!==u.farbe[0]&&u.streifen[1]===false,JSON.stringify(u));
await p.setViewportSize({width:1100,height:800});A(await S(()=>getComputedStyle(document.body).backgroundColor===getComputedStyle(document.querySelector('.page')).backgroundColor));
}).then(()=>console.log('n14 OK'),e=>{console.error(e);process.exit(1)});
