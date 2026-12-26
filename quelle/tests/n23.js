// Zuordnungen von Hand überstehen das Verbinden zweier Geräte. Alle Buchungen sind erfunden.
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),A=require('assert');const P=8143;require('./srv').start(P,'/tmp/t/web');
(async()=>{const b=await chromium.launch(),p=await b.newPage(),err=[];p.on('pageerror',e=>err.push(e.stack));await p.goto(`http://localhost:${P}/`);
const r=await p.evaluate(()=>{const mk=()=>{const s=emptyState();addTx(s.tx,Array.from({length:6},(_,i)=>({d:'2027-01-05',t:'Einkauf Qwertz'+i+' Musterort',a:-100-i})));return checkState(JSON.parse(JSON.stringify(s)))};
const dort=mk(),hier=mk();hier.cats.push({id:'eigene',n:'Eigene',k:'aus',b:0});hier.tx[0].c='einkauf';hier.tx[1].c='eigene';hier.tx[2].c='einkauf';dort.tx[2].c='freizeit';dort.tx[3].c='reisen';
const s=checkState(unflatten(merge({},flatten(hier),flatten(dort),true)));return[hier.tx.map(t=>catOf(s,s.tx.find(z=>z.id===t.id)).id),s.tx.length]});
A.deepEqual(r,[['einkauf','eigene','freizeit','reisen','offen','offen'],6]);A.deepEqual(err,[]);await b.close();console.log('n23 OK');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
