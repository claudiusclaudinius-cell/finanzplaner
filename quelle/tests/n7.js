require('./lib')({reducedMotion:'reduce',viewport:{width:390,height:844}},async T=>{const {A,w,body,p}=T;const P=p,S=(f,a)=>p.evaluate(f,a);
const r=await S(()=>{const o={};S=emptyState();
addTx(S.tx,[{d:'2026-11-25',t:'Lohn',a:500000},{d:'2026-11-26',t:'Miete',a:-150000},{d:'2026-11-27',t:'Kontoübertrag Anlagekonto',a:-50000},{d:'2026-12-02',t:'Swissquote',a:20000},{d:'2026-12-03',t:'Eigenübertrag',a:-1000}]);
let x=sums(S,'2026-11');o.nov=[x.inn,x.out,x.inv,x.rest];x=sums(S,'2026-12');o.dez=[x.inn,x.out,x.inv,x.rest];
S.worth={bank:{a:100000,d:'2026-11-26'},inv:{a:70000,d:'2026-11-26'}};const n=worthNow(S);o.w=[n.bank.now,n.inv.now];
S.plans['2027']={start:0,goal:100000,tax:noTax(),items:[{id:'a',n:'L',c:'lohn',a:10000,r:1,m:1,e:12},{id:'b',n:'G',c:'anlegen',a:3000,r:1,m:1,e:12}]};
const m=planMonths(S,'2027');o.p=[m[11].bal,m[11].anlage];const z=JSON.stringify(checkState(JSON.parse(JSON.stringify(S))));o.rt=z===JSON.stringify(checkState(JSON.parse(z)))&&JSON.parse(z).worth.inv.a===70000;
if(typeof flatten==='function')o.fl=JSON.stringify([...flatten(unflatten(flatten(S)))])===JSON.stringify([...flatten(S)]);
const v3=emptyState();v3.v=3;delete v3.worth;v3.cats=v3.cats.filter(c=>c.id!='anlegen');v3.cats.push({id:'kg',n:'Geld anlegen',k:'aus',b:0});const c=checkState(v3);o.own=c.cats.filter(c=>c.n=='Geld anlegen').map(c=>[c.id,c.k]);
let bad=0;for(const q of [{bank:{a:1.5,d:'2026-01-01'}},{inv:{a:1,d:'x'}},{inv:null}])try{checkState({...emptyState(),worth:q})}catch{bad++}o.bad=bad;go({tab:'planung',year:'2027'});return o});
A.deepEqual(r,{nov:[500000,150000,50000,300000],dez:[0,0,-20000,20000],w:[69000,100000],p:[84000,3000],rt:true,...(r.fl===undefined?{}:{fl:true}),own:[['kg','anlage']],bad:3});
await w();let b=await body();A(/CHF.840/.test(b)&&/Zurücklegen\s+CHF.360/.test(b)&&/mitgezählt/.test(b),b);
await S(()=>go({tab:'vermoegen'}));await w();b=await body();A(/CHF.1'690/.test(b),b);
await S(()=>settle({open:'w-inv'}));await w();const io=async v=>{await S(v=>{const e=$k('wert-inv');e.focus();e.value=v;e.onchange({target:e})},v);await w()};
await io('abc');A(/Bitte einen Betrag/.test(await body()));await io("1'234.50");A.deepEqual(await S(()=>[S.worth.inv.a,S.worth.inv.d===today(),worthNow(S).inv.now]),[123450,true,123450]);await io('');A.equal(await S(()=>S.worth.inv),undefined);
for(const [t,re] of [['monat',/Bezogen/],['verlauf',/Monat für Monat/],['einstellungen',/Sparen und anlegen/],['buchungen',/Swissquote/]]){await S(t=>go({tab:t==='verlauf'?'monat':t,scope:t==='verlauf'?'alle':'monat'}),t);await w();A(re.test(await body()),t)}
if(P?.screenshot){await S(()=>{startDemo()});for(const t of ['monat','planung','verlauf','vermoegen']){await S(t=>go({tab:t==='verlauf'?'monat':t,scope:t==='verlauf'?'alle':'monat',open:t=='vermoegen'?'w-inv':''}),t);await w();await P.screenshot({path:`/tmp/t/s-${t}.png`,fullPage:true});A.equal(await S(()=>document.documentElement.scrollWidth<=innerWidth),true)}}
}).then(()=>console.log('n7 OK'),e=>{console.error(e);process.exit(1)});
