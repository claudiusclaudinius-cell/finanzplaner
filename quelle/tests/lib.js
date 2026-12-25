const {chromium}=require('/opt/node22/lib/node_modules/playwright');const A=require('assert');
const U='file:///mnt/project-files/finanzplaner/Finanzplaner.html';
module.exports=async(o,fn)=>{const b=await chromium.launch();try{const x=await b.newContext({viewport:{width:900,height:1000},acceptDownloads:true,...o});const p=await x.newPage();p.setDefaultTimeout(6000);const err=[],req=[];p.on('pageerror',e=>err.push(e.stack));p.on('console',m=>m.type()=='error'&&err.push(m.text()));p.on('dialog',d=>{err.push('dialog');d.dismiss()});x.on('request',r=>/^(file|blob|data):/.test(r.url())||r.url().includes('127.0.0.1')||req.push(r.url()));
const T={p,A,U,err,w:(n=80)=>p.waitForTimeout(n),k:k=>p.locator(`[data-k="${k}"]`),body:()=>p.innerText('#app'),S:f=>p.evaluate(f),
file:async(k,f)=>{const [c]=await Promise.all([p.waitForEvent('filechooser'),T.k(k).click()]);await c.setFiles(f);await p.waitForTimeout(200)},nav:async t=>{await T.k('tab-mehr').click();await p.waitForTimeout(500);await T.k('nav-'+t).click();await p.waitForTimeout(100)}};
await p.goto(U);await fn(T);A.deepEqual(err,[]);A.deepEqual(req,[])}finally{await b.close()}};
