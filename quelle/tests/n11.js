// Füllbalken der Knöpfe wird ganz voll, auch bei langsamer Verbindung. Kein Scrollbalken, Scrollen geht. Neue Fassung kommt beim ersten Öffnen.
const {chromium}=require('/opt/node22/lib/node_modules/playwright'),A=require('assert'),fs=require('fs');fs.rmSync('web11',{recursive:true,force:true});fs.cpSync('web','web11',{recursive:true});fs.writeFileSync('web11/index.html',fs.readFileSync('web/index.html','utf8').replaceAll('8130','8136'));
const s=require('./srv').start(8136,'/tmp/t/web11');
(async()=>{const b=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});try{
const dev=async o=>{const x=await b.newContext(o);const p=await x.newPage();p.err=[];p.on('pageerror',e=>p.err.push(e.stack));await p.route('**/rpc/**',async r=>{await new Promise(f=>setTimeout(f,500));await r.continue()});await p.goto('http://localhost:8136/');return p};
/* Grösste sichtbare Füllung eines Knopfs, Bild für Bild gemessen */
const fill=async(p,k,ms,act)=>{await p.evaluate(([k,ms])=>{window.M=new Promise(res=>{const t=performance.now(),l=[];(function f(){const e=document.querySelector(`[data-k="${k}"] .fill`);if(e){const q=e.getBoundingClientRect(),z=e.parentNode.getBoundingClientRect();if(+getComputedStyle(e).opacity>.2)l.push(q.width/z.width)}performance.now()-t<ms?requestAnimationFrame(f):res([Math.max(0,...l),l.length])})()})},[k,ms]);if(act)await act();else await p.locator(`[data-k="${k}"]`).click();const r=await p.evaluate(()=>M);A(r[0]>.98,k+' füllt nur '+r);return k+' '+r[0].toFixed(2)};
const m=await dev({viewport:{width:1100,height:800}}),out=[];
out.push(await fill(m,'import',1500,async()=>{const [c]=await Promise.all([m.waitForEvent('filechooser'),m.locator('[data-k=import]').click()]);await c.setFiles('old.csv')}));A.equal(await m.evaluate(()=>S.tx.length),4);
await m.evaluate(()=>go({tab:'einstellungen'}));out.push(await fill(m,'sich',1200));out.push(await fill(m,'sync-an',2500));const pw=await m.locator('[data-k=pw-show]').innerText();
await m.waitForTimeout(1500);out.push(await fill(m,'sync-jetzt',3000));A(/Abgeglichen/.test(await m.innerText('#app')));
await m.locator('[data-k=cat-neu]').fill('Probe');out.push(await fill(m,'cat-add',1200));A.equal(await m.evaluate(()=>S.cats.filter(c=>c.n=='Probe').length),1);
await m.evaluate(()=>go({tab:'planung',year:'2027'}));out.push(await fill(m,'w-vorlage',1500));A(await m.evaluate(()=>S.plans['2027'].items.length>5));
const i=await dev({viewport:{width:393,height:852},isMobile:true,hasTouch:true});await i.evaluate(()=>go({tab:'einstellungen'}));await i.locator('[data-k=pw-in]').fill(pw);out.push(await fill(i,'sync-join-go',2500));A.equal(await i.evaluate(()=>S.tx.length),4);
console.log(out.join(', '));
for(const p of [m,i]){await p.evaluate(()=>startDemo());await p.waitForTimeout(100);const r=await p.evaluate(()=>[innerWidth-document.documentElement.clientWidth,$k('page').offsetWidth-$k('page').clientWidth]);A.deepEqual(r,[0,0],'Scrollbalken '+r)}
await m.evaluate(()=>go({tab:'monat',scope:'monat'}));await m.mouse.move(500,600);await m.mouse.wheel(0,400);await m.waitForTimeout(400);A(await m.evaluate(()=>scrollY)>300,'Mausrad');await m.keyboard.press('End');await m.waitForTimeout(700);A(await m.evaluate(()=>scrollY+innerHeight>=document.documentElement.scrollHeight-2),'Taste Ende');
const c=await dev({serviceWorkers:'allow'});await c.waitForFunction(()=>navigator.serviceWorker.controller);for(const f of ['index.html','sw.js'])fs.writeFileSync('web11/'+f,fs.readFileSync('web11/'+f,'utf8').replace(f=='sw.js'?/finanzplaner-[0-9a-f]{12}/:'</body>',f=='sw.js'?'finanzplaner-neu':'<i id="neu"></i></body>'));
await c.reload();await c.waitForSelector('#neu',{state:'attached',timeout:8000});
for(const p of [m,i,c])A.deepEqual(p.err,[]);console.log('n11 OK')}finally{await b.close();s.close()}})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
