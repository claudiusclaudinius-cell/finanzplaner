// Statischer Server + Nachbildung der Supabase-Schnittstelle vor echtem Postgres mit server.sql
const http=require('http'),fs=require('fs'),{execFileSync}=require('child_process');
const sql=q=>execFileSync('su',['postgres','-c','psql -qAt -v ON_ERROR_STOP=1 -d fp'],{input:q,maxBuffer:1e8}).toString().trim();
const lit=v=>typeof v==='object'?`$q$${JSON.stringify(v)}$q$::jsonb`:typeof v==='string'?`$q$${v}$q$`:String(v);
exports.sql=sql;exports.down=false;exports.bodies=[];
exports.start=(port,root)=>http.createServer(async(q,r)=>{
 r.setHeader('access-control-allow-origin','*');r.setHeader('access-control-allow-headers','*');if(q.method==='OPTIONS')return r.end();
 const m=/rpc\/(finanzplaner_\w+)/.exec(q.url);
 if(m){let b='';for await(const c of q)b+=c;if(exports.down){r.statusCode=503;return r.end()}exports.bodies.push(b);const a=JSON.parse(b);try{const o=sql(`set role anon; select public.${m[1]}(${Object.entries(a).map(([k,v])=>`${k} => ${lit(v)}`).join(',')});`);r.end(o||'null')}catch(e){r.statusCode=400;r.end(String(e.stderr))}return}
 const f=root+(q.url==='/'?'/index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.statusCode=404;return r.end()}
 r.setHeader('content-type',{html:'text/html',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json'}[f.split('.').pop()]);r.end(fs.readFileSync(f));
}).listen(port);
