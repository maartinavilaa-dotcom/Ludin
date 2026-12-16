const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// AI-01b · reapertura con el documento REAL devuelto por el servidor del artifact de prueba (datos ficticios, 5 ejercicios).
// tests/fixtures/ai01b-servidor.json = data de data/users/<id>/progress leída con db_get tras escribirla (versión 1).
// D5: la versión nueva (etiqueta D1 en los ids, por continuidad) lee ese documento v1, lo migra en memoria y escribe progress-v2.
// Cada apertura usa un contexto nuevo con localStorage vacío (como el iPhone de I-01); db/user se sustituyen por un almacén
// que sirve ese documento y guarda lo que la app escriba. Se prueba la 1.1.2 congelada y D1.
// Ejecuta: node tests/ai01b-reopen.test.js
const path=require('path'),fs=require('fs'),os=require('os'),cp=require('child_process');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const OLD=path.join(os.tmpdir(),'mf-ai01b-v1.1.2.html');
fs.writeFileSync(OLD,cp.execFileSync('git',['show','5de0ba8:mon-francais/index.html'],{cwd:ROOT,maxBuffer:1<<26}));
const NEW=path.join(ROOT,'index.html');
const DOC=fs.readFileSync(path.join(__dirname,'fixtures','ai01b-servidor.json'),'utf8');const N0=JSON.parse(DOC).state.stats.n;
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const stub=`window.claude={use:async n=>{await new Promise(r=>setTimeout(r,20));
  if(n==='user')return{id:async()=>'u-ficticio'};
  if(n==='db')return{doc:p=>({get:async()=>{const v=await window.__dbGet(p);return{exists:v!==null,metadata:{fromCache:false,hasPendingWrites:false},data:()=>v===null?undefined:JSON.parse(v)}},
    set:async v=>{await window.__dbSet(p,JSON.stringify(v))}})};return null}};`;
(async()=>{const b=await chromium.launch();
async function open(file,store){const ctx=await b.newContext({viewport:{width:390,height:900}});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await ctx.exposeBinding('__dbGet',(_,p)=>p in store?store[p]:null);await ctx.exposeBinding('__dbSet',(_,p,v)=>{store[p]=v});await ctx.addInitScript(stub);
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(fileUrl(file)+'#progreso');
  await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(500);return{ctx,p,errs}}
for(const [tag,file] of [['1.1.2',OLD],['D1',NEW]]){
  const P='data/users/u-ficticio/progress',store={[P]:DOC};
  let s=await open(file,store);const n1=await s.p.evaluate(()=>window.__mf.getState().stats.n);const sync=await s.p.$eval('#sync',e=>e.textContent).catch(()=>'');
  const view=await s.p.$eval('#view',e=>e.innerText);const e1=s.errs.length;
  // practicar 1 ejercicio ficticio más y cerrar tras el envío diferido (2 s)
  await s.p.goto(s.p.url().split('#')[0]+'#practica');await s.p.waitForTimeout(80);await s.p.click('#view button[data-mode="conj"]');await s.p.waitForTimeout(50);
  await s.p.fill('#exin','ficticio');await s.p.click('#view button[data-x="check"]');await s.p.waitForTimeout(2600);const n2=await s.p.evaluate(()=>window.__mf.getState().stats.n);await s.ctx.close();
  s=await open(file,store);const n3=await s.p.evaluate(()=>window.__mf.getState().stats.n);const e3=s.errs.length;await s.ctx.close();
  ok(`RB-01-${tag}`,n1===N0&&e1===0,`reabrir con localStorage vacío recupera el documento del servidor: ${n1}/${N0} ejercicios`);
  ok(`RB-02-${tag}`,/sincronizado/i.test(sync),`aviso de sincronización visible («${sync}»)`);
  ok(`RB-03-${tag}`,new RegExp('\\b'+N0+'\\b').test(view),'la vista Progreso muestra el recuento recuperado');
  ok(`RB-04-${tag}`,n2===N0+1&&n3===n2&&e3===0,`practicar, cerrar y reabrir de nuevo: ${n2} → ${n3}`);
  if(tag==='1.1.2')ok(`RB-05-${tag}`,Object.keys(store).length===1&&JSON.parse(store[P]).state.stats.n===n2,'la app escribe solo su documento data/users/<id>/progress, con el recuento nuevo');
  else ok(`RB-05-${tag}`,Object.keys(store).sort().join()===[P,P+'-v2'].join()&&store[P]===DOC&&JSON.parse(store[P+'-v2']).state.stats.n===n2&&JSON.parse(store[P+'-v2']).state.meta.schemaVersion===2,'D5: lee el documento v1 real (sin tocarlo, byte a byte) y escribe solo su documento data/users/<id>/progress-v2, con el recuento nuevo')}
await b.close();console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);process.exit(fails?1:0)})();
