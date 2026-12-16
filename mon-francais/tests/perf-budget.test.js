const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// Presupuesto de rendimiento (F1_PLAN §5.7): carga hasta la primera vista útil ≤ 1 s, reproducible.
// Condiciones fijas: Chromium sin caché, CPU ralentizada ×4 (CDP), ventana 390×900, archivo local (sin red), progreso «máximo» ficticio.
// Mide la mediana de 5 cargas de: primer pintado con contenido (FCP) y app lista (#view con contenido + window.__mf).
// Ejecuta: node tests/perf-budget.test.js   (MF_FILE para otra versión)
const path=require('path'),fs=require('fs');const {chromium}=require('playwright');
const FILE=process.env.MF_FILE||path.join(__dirname,'..','index.html'),RUNS=5,LIMIT=1000,RATE=4;
const S=JSON.parse(fs.readFileSync(path.join(__dirname,'..','samples','backup-sample-anon-v1.2.0.json'),'utf8')).data;
const big=JSON.parse(JSON.stringify(S));for(let i=0;i<150;i++)big.hist.push({d:1795000000000-i*60000,m:'conj',q:'Frase ficticia '+i,ok:i%2>0});big.hist=big.hist.slice(0,150);
const S1=JSON.parse(fs.readFileSync(path.join(__dirname,'..','samples','backup-sample-anon-v1.1.2.json'),'utf8')).data;
const big1=JSON.parse(JSON.stringify(S1));for(let i=0;i<150;i++)big1.hist.push({d:1795000000000-i*60000,m:'conj',q:'Frase ficticia '+i,ok:i%2>0});big1.hist=big1.hist.slice(0,150);
const med=a=>{const b=[...a].sort((x,y)=>x-y);return b[b.length>>1]};
(async()=>{const b=await chromium.launch();const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
 for(const [name,seed] of [['sin progreso',null],['con progreso (formato 2, 150 entradas de historial)',['monfrancais-v2',JSON.stringify(big)]],['primera apertura tras la 1.1.2 (migración completa a v2)',['monfrancais-v1',JSON.stringify(big1)]]]){const fcp=[],ready=[];let migOK=true;
  for(let i=0;i<RUNS;i++){const ctx=await b.newContext({viewport:{width:390,height:900}});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
   if(seed)await ctx.addInitScript(([k,s])=>{localStorage.setItem(k,s)},seed);
   const p=await ctx.newPage();const cdp=await ctx.newCDPSession(p);await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});
   await p.goto(fileUrl(FILE)+'#inicio');
   await p.waitForFunction(()=>window.__mf&&document.querySelector('#view')&&document.querySelector('#view').children.length>0,null,{timeout:10000});
   if(seed&&seed[0]==='monfrancais-v1'&&!(await p.evaluate(()=>!!localStorage.getItem('monfrancais-v2'))))migOK=false;
   const t=await p.evaluate(()=>({fcp:(performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime||NaN,ready:performance.now()}));
   fcp.push(t.fcp);ready.push(t.ready);await ctx.close()}
  const mF=med(fcp),mR=med(ready);
  ok('PF '+name,mR<=LIMIT&&mF<=LIMIT&&migOK,`mediana de ${RUNS} cargas con CPU ×${RATE}: primer pintado ${mF.toFixed(0)} ms, app lista ${mR.toFixed(0)} ms (límite ${LIMIT} ms) · todas: ${ready.map(x=>x.toFixed(0)).join(', ')} ms`)}
 await b.close();console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);if(fails)process.exitCode=1})();
