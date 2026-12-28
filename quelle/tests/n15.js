// Reisen: üblicher Alltag und Mehrkosten, Restguthaben, Zuordnung, Rückblick, Speicherung und Abgleich
require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844}},async T=>{const {p,A,k,w,body}=T,S=(f,a)=>p.evaluate(f,a);
await p.clock.setFixedTime(new Date('2026-12-25T12:00:00'));await p.reload();
await S(()=>{window.base=()=>{S=emptyState();const l=[];
// zuhause jeden Tag 20 Lebensmittel und 10 Restaurant, September bis 24. Dezember; Reise 1. bis 14. November
for(let d='2026-09-01';d<='2026-12-24';d=addDays(d,1))if(d<'2026-11-01'||d>'2026-11-14')l.push({d,t:'Migros',a:-2000},{d,t:'Restaurant A',a:-1000});
l.push({d:'2026-09-20',t:'EasyJet',a:-30000},{d:'2026-10-31',t:'Revolut Bank',a:-150000},{d:'2026-11-01',t:'Miete',a:-150000});addTx(S.tx,l);S.rules.push({w:'revolut',c:'reisen'})};
window.trip=(id,from,to,o)=>S.trips.push({id,n:id,from,to,left:0,tx:{},...o});window.one=i=>{const x=tripInfo(S).list[i];return [x.gross,x.cost,x.usual,x.real,x.est,x.extra]};
/* Was verschoben wird, muss sich mit Restguthaben genau aufheben */
window.null0=()=>tripInfo(S).moves.reduce((n,m)=>n+m.a,0)-tripInfo(S).list.at(-1).left});
const r=await S(()=>{const o={};base();const vor=JSON.stringify(S.tx);trip('a','2026-11-01','2026-11-14');
o.a=one(0);const oct=sums(S,'2026-10'),nov=sums(S,'2026-11');o.oct=[oct.by.get('reisen'),oct.shift,oct.minus,oct.out];o.nov=[nov.by.get('lebensmittel'),nov.by.get('restaurant'),nov.by.get('reisen'),nov.shift,nov.est.get('lebensmittel'),nov.out];o.null=[null0()];
const v=review(S,'monat','2026-11'),wk=review(S,'woche','2026-11-02');o.rev=[v.spent,v.worse.length,v.away,v.rows.some(z=>z.c.id==='reisen'),v.trips.length,v.done];o.wk=[wk.spent,wk.rows[0].est,wk.trips.length,wk.done];o.okt=[review(S,'monat','2026-10').away,review(S,'monat','2026-12').frame];
// früher bezahlter Flug, Alltag über das Konto, Restguthaben
const fl=S.tx.find(t=>t.t==='EasyJet').id;S.trips[0].tx[fl]=true;o.flug=one(0);addTx(S.tx,[{d:'2026-11-05',t:'Coop',a:-10000}]);o.konto=one(0);o.null.push(null0());S.trips[0].left=20000;o.rest=one(0);o.null.push(null0());
const n2=sums(S,'2026-11');o.sum=n2.by.get('lebensmittel')+n2.by.get('restaurant');
// Rest geht in die nächste Reise über
trip('b','2026-12-10','2026-12-12');addTx(S.tx,[{d:'2026-12-09',t:'Revolut Bank',a:-10000}]);o.b=[tripInfo(S).list[1].carry,...one(1)];o.null.push(null0());
// viel Alltag über das Konto: nie weniger als null, Kosten kleiner als Alltag: Mehrkosten null
addTx(S.tx,[{d:'2026-11-06',t:'Coop',a:-90000}]);o.viel=one(0).slice(4);
base();S.tx=S.tx.filter(t=>t.t!=='Revolut Bank');addTx(S.tx,[{d:'2026-11-02',t:'Hotel',a:-5000}]);trip('a','2026-11-01','2026-11-14');o.klein=one(0);o.null.push(null0());
// ausschliessen, andere Reise nimmt sie nicht doppelt
base();trip('a','2026-11-01','2026-11-14');S.trips[0].tx[S.tx.find(t=>/Revolut/.test(t.t)).id]=false;o.aus=one(0);
// geplante und laufende Reise
base();trip('z','2027-02-01','2027-02-10',{tx:{[S.tx.find(t=>t.t==='EasyJet').id]:true}});let x=tripInfo(S).list[0];o.plan=[x.past,x.cost,x.est,x.extra];
base();trip('l','2026-12-24','2027-01-05');x=tripInfo(S).list[0];o.lauf=[x.past,x.usual];
// zu wenig Daten
S=emptyState();addTx(S.tx,[{d:'2026-12-01',t:'Hotel',a:-5000}]);trip('a','2026-12-01','2026-12-20');o.wenig=[tripInfo(S).list[0].est,tripInfo(S).list[0].extra];
// eigene Auswahl der Kategorien, Kategorie gelöscht
base();trip('a','2026-11-01','2026-11-14');S.home={restaurant:false};o.wahl=one(0);S.cats=S.cats.filter(c=>c.id!=='reisen');o.ohne=tripInfo(S);o.ohne2=sums(S,'2026-11').shift;
// Speichern, Fassung 6, ungültige Reisen, Doppelte
base();trip('a','2026-11-01','2026-11-14',{left:5,tx:{'2026-10-31|x:y|0':true}});S.home={restaurant:false};const j=x=>JSON.stringify(x);o.rt=j(checkState(JSON.parse(j(S))))===j(checkState(JSON.parse(j(checkState(JSON.parse(j(S)))))))&&j(checkState(JSON.parse(j(S))).trips)===j(S.trips);
const v6=JSON.parse(j(S));v6.v=6;delete v6.trips;delete v6.home;const c6=checkState(v6);o.v6=[c6.v,c6.trips.length,j(c6.tx)===j(S.tx),j(c6.rules)===j(S.rules),j(c6.cats)===j(S.cats)];
o.bad=0;for(const q of [{from:'2026-11-20'},{from:'x'},{left:-1},{tx:null},{id:'a:b'},{to:'2028-01-01'}])try{checkState({...JSON.parse(j(S)),trips:[{...S.trips[0],...q}]})}catch{o.bad++}
o.tx=vor===JSON.stringify((base(),S.tx));return o});
A.deepEqual(r.a,[150000,150000,42000,0,42000,108000]);
A.deepEqual(r.oct,[-108000,-42000,42000,150000+31*3000]);A.deepEqual(r.nov,[-60000,-30000,0,42000,28000,150000+16*3000]);
A.deepEqual(r.rev,[90000,0,0,false,1,true]);A.deepEqual(r.wk,[21000,14000,1,true]);A.deepEqual(r.okt,[108000,91000]);
A.deepEqual(r.flug,[180000,180000,42000,0,42000,138000]);A.deepEqual(r.konto,[180000,180000,42000,10000,32000,148000]);A.deepEqual(r.rest,[180000,160000,42000,10000,32000,128000]);A.equal(r.sum,-(16*3000+42000));
A.deepEqual(r.b,[20000,30000,30000,9000,9000,0,30000].map((v,i)=>i===3?r.b[3]:i>3?r.b[i]:v));A.deepEqual(r.viel[0],0);A.deepEqual(r.klein,[5000,5000,42000,0,5000,0]);A.deepEqual(r.null,r.null.map(()=>0));
A.deepEqual(r.aus,[0,0,42000,0,0,0]);A.deepEqual(r.plan,[0,30000,null,30000]);A.deepEqual(r.lauf,[2,5263]);A.deepEqual(r.wenig,[null,5000]);A.deepEqual(r.wahl.slice(2),[28000,0,28000,122000]);A.deepEqual([r.ohne,r.ohne2],[null,0]);
A(r.rt&&r.tx);A.deepEqual(r.v6,[16,0,true,true,true]);A.equal(r.bad,6);
// Bedienung
await S(()=>{base();save();go({tab:'monat',scope:'monat',month:'2026-10'})});A(/Warst du auf Reisen/.test(await body()));await k('h-reise-neu').click();await w(50);A(/Neue Reise/.test(await body()));
await k('reise-ok').click();await w(60);A(/Bitte ein Datum/.test(await body()));await k('reise-n').fill('Lissabon');await k('reise-von').fill('2026-11-14');await k('reise-bis').fill('2026-11-01');await k('reise-ok').click();await w(60);A(/liegt vor dem ersten/.test(await body()));
await k('reise-von').fill('2026-11-01');await k('reise-bis').fill('2026-11-14');await k('reise-ok').click();await w(100);let t=await body();A(/CHF\s1'080/.test(t)&&/1\. bis 14\. Nov\., Mehrkosten/.test(t)&&/Üblicher Alltag, geschätzt/.test(t),t);
const id=await S(()=>S.trips[0].id),fl=await S(()=>S.tx.find(t=>t.t==='EasyJet').id),rv=await S(()=>S.tx.find(t=>/Revolut/.test(t.t)).id);
A.equal(await k(`ut-${id}-${rv}`).getAttribute('aria-checked'),'true');await k(`ut-${id}-${fl}`).click();await w();A(/CHF\s1'380/.test(await k('number').innerText()));
await k('ul-'+id).fill('5000');await p.keyboard.press('Tab');await w();A(/Höchstens CHF\s1'800.00/.test(await body()));await k('ul-'+id).fill('200');await p.keyboard.press('Tab');await w();A(/1'180/.test(await k('number').innerText()));
await k('uv-'+id).fill('2026-11-20');await p.keyboard.press('Tab');await w();A.deepEqual(await S(()=>[S.trips[0].from,S.trips[0].to]),['2026-11-20','2026-12-03']);await k('uv-'+id).fill('2026-11-01');await p.keyboard.press('Tab');await w();await k('ub-'+id).fill('2026-11-14');await p.keyboard.press('Tab');await w();A.deepEqual(await S(()=>JSON.parse(localStorage.getItem(KEY)).trips.map(t=>[t.from,t.to,t.left])),[['2026-11-01','2026-11-14',20000]]);
await k('reise-add').click();await w();await k('reise-von').fill('2026-11-10');await k('reise-bis').fill('2026-11-11');await k('reise-ok').click();await w(60);A(/Überschneidet sich mit «Lissabon»/.test(await body()));await k('reise-nein').click();
await S(()=>go({tab:'monat',scope:'monat',month:'2026-11'}));t=await body();A(/davon CHF\s420 geschätzt/.test(t)&&/Üblich ist der Schnitt aus September bis Oktober 2026/.test(t)&&/in einem anderen Monat bezahlt/.test(t),t);
await k('h-u-alltag').count();await S(()=>go({tab:'reisen'}));await k('h-u-alltag').click();await w();await k('uh-restaurant').click();await w();A.deepEqual(await S(()=>S.home),{restaurant:false});await k('uh-restaurant').click();await w();A.deepEqual(await S(()=>S.home),{});
await k('h-u-'+id).click();await w();await k('uw-'+id).click();await w();await k('uw-'+id+'-ja').click();await w();A.deepEqual(await S(()=>[S.trips.length,S.tx.length>200]),[0,true]);
}).then(()=>console.log('n15 OK'),e=>{console.error(e);process.exit(1)});
