require('./lib')({reducedMotion:'reduce'},async T=>{const {A,S}=T;
const r=await S(()=>{const o={};const v4=emptyState();v4.v=4;v4.cats=v4.cats.filter(c=>!['abos','pruefung'].includes(c.id));v4.cats.find(c=>c.id=='freizeit').b=5000;v4.rules=[{w:'spotify',c:'einkauf'}];
addTx(v4.tx,['Netflix','Spotify AB','Activ Fitness Zürich','Swisscom Abo','SBB Halbtax Abo','Kino Rex','Apple.com/bill','Amazon Prime','Amazon Bestellung','Disney Plus','NZZ Abo'].map((t,i)=>({d:'2026-12-01',t,a:-100-i,...(t=='Disney Plus'?{c:'freizeit'}:{})})));
const cp=x=>JSON.parse(JSON.stringify(x)),a=checkState(cp(v4));o.n=a.cats.length-v4.cats.length;o.fb=a.cats.find(c=>c.id=='freizeit').b;o.cat=a.tx.map(t=>catOf(a,t).id);o.tx=JSON.stringify(a.tx)==JSON.stringify(v4.tx);
const own=cp(v4);own.cats.push({id:'kx',n:'Abos',k:'aus',b:7});const b=checkState(own);o.own=[b.cats.length-own.cats.length,catOf(b,b.tx[0]).id];
const del=cp(v4);del.cats=del.cats.filter(c=>!['reisen','anlegen'].includes(c.id));const d=checkState(del);o.del=['reisen','anlegen','abos'].map(i=>d.cats.some(c=>c.id==i));
const no=cp(a);no.cats=no.cats.filter(c=>!['abos','pruefung'].includes(c.id));const e=checkState(no);o.no=[e.cats.some(c=>c.id=='abos'),catOf(e,e.tx[0]).id];return o});
A.deepEqual(r,{n:2,fb:5000,cat:['abos','einkauf','abos','telekom','verkehr','freizeit','abos','abos','einkauf','freizeit','abos'],tx:true,own:[1,'kx'],del:[false,false,true],no:[false,'freizeit']});
}).then(()=>console.log('n8 OK'),e=>{console.error(e);process.exit(1)});
