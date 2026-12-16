const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// AI-01 · incidencia de persistencia (2026-12-15). Se reproduce el síntoma del iPhone y se separan sus causas posibles:
// almacenamiento del visor, capacidades del artifact o código compilado. Solo datos ficticios (estado vacío + respuestas de prueba).
// Se compara la 1.1.2 congelada (git 5de0ba8) con el index.html compilado (D1).
// Ejecuta: node tests/ai01-persistence.test.js
const path=require('path'),fs=require('fs'),os=require('os'),cp=require('child_process');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const OLD=path.join(os.tmpdir(),'mf-ai01-v1.1.2.html');
fs.writeFileSync(OLD,cp.execFileSync('git',['show','5de0ba8:mon-francais/index.html'],{cwd:ROOT,maxBuffer:1<<26}));
const NEW=path.join(ROOT,'index.html');
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
// Sustituto de las capacidades del visor: db y user con un almacén que vive en Node (equivale a la copia de la cuenta, que sobrevive al navegador).
// caps=false → claude.use() resuelve null para todo (artifact sin capacidades declaradas, como el de prueba D1).
const stub=caps=>`window.claude={use:async n=>{await new Promise(r=>setTimeout(r,20));if(!${caps})return null;
  if(n==='user')return{id:async()=>'u-ficticio'};
  if(n==='db')return{doc:p=>({get:async()=>{const v=await window.__dbGet(p);return{exists:v!==null,metadata:{fromCache:false,hasPendingWrites:false},data:()=>v===null?undefined:JSON.parse(v)}},
    set:async v=>{await window.__dbSet(p,JSON.stringify(v))}})};return null}};`;
(async()=>{
const b=await chromium.launch();
const remote={};   // un almacén remoto por versión
async function open(file,{caps,ls}){   // ls: contenido inicial de localStorage (null = vacío, como un visor que no lo conserva)
  const ctx=await b.newContext({viewport:{width:390,height:900}});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  const store=remote[file]||(remote[file]={});
  await ctx.exposeBinding('__dbGet',(_,p)=>p in store?store[p]:null);await ctx.exposeBinding('__dbSet',(_,p,v)=>{store[p]=v});
  await ctx.addInitScript(stub(caps));await ctx.addInitScript(`(()=>{let a=12345;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})()`);
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(fileUrl(file));await p.evaluate(s=>{localStorage.clear();if(s)for(const[k,v]of Object.entries(s))localStorage.setItem(k,v)},ls);
  await p.reload();await p.waitForTimeout(caps?400:150);return{ctx,p,errs}}
async function practice(p,k){   // k respuestas de prueba en el primer modo de práctica
  await p.goto(p.url().split('#')[0]+'#practica');await p.waitForTimeout(80);
  await p.click('#view button[data-mode="conj"]',{timeout:2000});await p.waitForTimeout(60);
  for(let i=0;i<k;i++){const inp=await p.$('#exin');
    if(inp)await inp.fill('je parle');else{const o=(await p.$$('#view .ex button, #view .opts button'))[0];if(o)await o.click({timeout:1000}).catch(()=>{})}
    await p.click('#view button[data-x="check"]',{timeout:2000});await p.waitForTimeout(30);
    const nx=await p.$('#view button:has-text("Siguiente"), #view .fb button[data-x="pass"]');if(nx)await nx.click({timeout:1000}).catch(()=>{});await p.waitForTimeout(30)}}
const n=p=>p.evaluate(()=>window.__mf.getState().stats.n);
const dump=p=>p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});
const res={};
for(const [tag,file] of [['1.1.2',OLD],['D1',NEW]]){
  const r=res[tag]={};
  // A · localStorage persistente, sin capacidades: lo que la app hace por sí sola
  {let s=await open(file,{caps:false,ls:null});await practice(s.p,6);r.A1=await n(s.p);const ls=await dump(s.p);r.errA=s.errs.length;await s.ctx.close();
   s=await open(file,{caps:false,ls});r.A2=await n(s.p);await s.ctx.close()}
  // B · el visor no conserva localStorage entre aperturas, sin capacidades (= artifact de prueba D1 en el iPhone)
  {let s=await open(file,{caps:false,ls:null});await practice(s.p,6);r.B1=await n(s.p);await s.ctx.close();
   s=await open(file,{caps:false,ls:null});r.B2=await n(s.p);await s.ctx.close()}
  // C · el visor no conserva localStorage, con db+user (= artifact principal)
  {let s=await open(file,{caps:true,ls:null});await practice(s.p,6);await s.p.waitForTimeout(2600);   // pushRemote espera 2 s
   r.C1=await n(s.p);r.sync1=await s.p.$eval('#sync',e=>e.textContent).catch(()=>'');await s.ctx.close();
   s=await open(file,{caps:true,ls:null});await s.p.waitForTimeout(300);r.C2=await n(s.p);r.errC=s.errs.length;await s.ctx.close()}
}
for(const t of ['1.1.2','D1']){const r=res[t];
  ok(`AP-A-${t}`,r.A1>0&&r.A2===r.A1&&r.errA===0,`localStorage persistente: ${r.A1} ejercicios → tras reabrir ${r.A2}`);
  ok(`AP-B-${t}`,r.B1>0&&r.B2===0,`visor sin localStorage persistente y sin capacidades: ${r.B1} → ${r.B2} (reproduce el síntoma del iPhone)`);
  ok(`AP-C-${t}`,r.C1>0&&r.C2===r.C1&&r.errC===0,`visor sin localStorage persistente, con db+user: ${r.C1} → ${r.C2} («${r.sync1}»)`)}
ok('AP-EQ',JSON.stringify(res['1.1.2'])===JSON.stringify(res.D1),'la 1.1.2 y D1 se comportan igual en los tres escenarios: '+JSON.stringify(res.D1));
ok('AP-ISO',Object.keys(remote[OLD]).every(k=>k.startsWith('data/users/')),'la app solo escribe en data/users/<id>/progress del db de su propio artifact');
await b.close();console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);process.exit(fails?1:0)})();
