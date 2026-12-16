// R-08 · diagnóstico reproducible de las lecturas vacías de localStorage (no usa la app: página mínima).
// Ejecuta: node tests/r08-diagnosis.js [recargas por caso, def. 40]   → tests/results/r08-diagnostico.json
// Matriz: transporte (file:// · HTTP 127.0.0.1) × perfil (incógnito · persistente en disco) × carga (0 · 6 procesos ocupados).
// En cada documento se registra: origen (location.origin, self.origin), clave de almacenamiento (CDP Storage.getStorageKeyForFrame),
// lo que ve la página al arrancar y 300 ms después (vacío real frente a transitorio), lo que ve el NAVEGADOR para esa clave
// (CDP DOMStorage.getDOMStorageItems), eventos «storage», escrituras de la página, y controles: sessionStorage e IndexedDB.
// No hay reintentos: cada recarga es una observación. La página solo escribe una vez, en la preparación.
const {fileUrl}=require('./lib-http');
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),os=require('os'),cp=require('child_process');
const N=+process.argv[2]||40,OUT=path.join(__dirname,'results','r08-diagnostico.json');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mf-r08-diag-')),page=path.join(dir,'p.html');
fs.writeFileSync(page,`<!doctype html><meta charset="utf-8"><title>r08</title><script>
window.__d={boot:localStorage.length,v:localStorage.getItem('k'),ss:sessionStorage.getItem('k'),ev:0,w:0,origin:location.origin,self:String(self.origin)};
addEventListener('storage',()=>__d.ev++);
const s0=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage)__d.w++;return s0.call(this,k,v)};
__d.idb=new Promise(r=>{try{const o=indexedDB.open('r08',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onerror=()=>r('error');
  o.onsuccess=()=>{const db=o.result;const q=db.transaction('s').objectStore('s').get('k');q.onsuccess=()=>{db.close();r(q.result===undefined?null:q.result)};q.onerror=()=>{db.close();r('error')}}}catch(e){r('sin IDB')}});
setTimeout(()=>{__d.later=localStorage.length;__d.vLater=localStorage.getItem('k')},300);
</script>`);
function load(n){const ps=[];for(let i=0;i<n;i++)ps.push(cp.spawn(process.execPath,['-e','for(;;){}'],{stdio:'ignore'}));return()=>ps.forEach(p=>p.kill('SIGKILL'))}
(async()=>{
const b=await chromium.launch(),version=b.version();const cases=[],samples=[];
for(const transport of ['file','http'])for(const profile of ['incognito','persistent'])for(const busy of [0,6]){
  const url=transport==='file'?'file://'+page:fileUrl(page);const stop=load(busy);
  let ctx,pdir=null;
  if(profile==='persistent'){pdir=fs.mkdtempSync(path.join(os.tmpdir(),'mf-r08-prof-'));ctx=await chromium.launchPersistentContext(pdir,{})}else ctx=await b.newContext();
  const p=ctx.pages()[0]||await ctx.newPage(),cdp=await ctx.newCDPSession(p);
  const key=async()=>{try{const t=await cdp.send('Page.getFrameTree');return (await cdp.send('Storage.getStorageKeyForFrame',{frameId:t.frameTree.frame.id})).storageKey}catch(e){return 'ERR '+e.message.slice(0,60)}};
  await p.goto(url);
  await p.evaluate(()=>new Promise(r=>{localStorage.clear();localStorage.setItem('k','v');sessionStorage.setItem('k','v');const o=indexedDB.open('r08',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onsuccess=()=>{const db=o.result,tx=db.transaction('s','readwrite');tx.objectStore('s').put('v','k');tx.oncomplete=()=>{db.close();r()}}}));
  const k0=await key();
  const c={transport,profile,busy,reloads:N,ok:0,vacio:0,transitorio:0,vuelve:0,sigueVacio:0,browserVacio:0,eventos:0,escrituras:0,ssPerdido:0,idbPerdido:0,claves:{},origenes:{}};let prevBad=false;
  for(let i=0;i<N;i++){await p.reload();await p.waitForFunction(()=>'later' in window.__d);
    const d=await p.evaluate(async()=>Object.assign({},window.__d,{idb:await window.__d.idb}));const k=await key();
    let items=null;try{items=(await cdp.send('DOMStorage.getDOMStorageItems',{storageId:{storageKey:k,isLocalStorage:true}})).entries.length}catch(e){items='ERR'}
    c.claves[k]=(c.claves[k]||0)+1;const og=d.origin+' | self.origin='+d.self;c.origenes[og]=(c.origenes[og]||0)+1;
    c.eventos+=d.ev;c.escrituras+=d.w;if(d.ss!=='v')c.ssPerdido++;if(d.idb!=='v')c.idbPerdido++;
    const bad=d.v!=='v';
    if(!bad){c.ok++;if(prevBad)c.vuelve++}
    else{if(d.vLater==='v')c.transitorio++;else c.vacio++;if(prevBad)c.sigueVacio++;if(items===0)c.browserVacio++;
      if(samples.length<12)samples.push({transport,profile,busy,recarga:i,claveInicial:k0,clave:k,pagina:{alArrancar:d.boot,a300ms:d.later},navegador:items,eventos:d.ev,origen:d.origin,selfOrigin:d.self,sessionStorage:d.ss,indexedDB:d.idb})}
    prevBad=bad}
  c.perdidas=c.vacio+c.transitorio;cases.push(c);
  await ctx.close();stop();if(pdir)fs.rmSync(pdir,{recursive:true,force:true});
  console.log(`${transport.padEnd(4)} ${profile.padEnd(10)} carga ${busy}: ${c.perdidas}/${N} lecturas vacías (transitorias ${c.transitorio}, el navegador también ve 0 elementos: ${c.browserVacio}) · sessionStorage perdido ${c.ssPerdido} · IndexedDB perdido ${c.idbPerdido} · eventos ${c.eventos}`)}
await b.close();fs.rmSync(dir,{recursive:true,force:true});
const http=cases.filter(c=>c.transport==='http'),file=cases.filter(c=>c.transport==='file');
const res={generado:new Date().toISOString(),chromium:version,recargasPorCaso:N,
  conclusion:{httpPerdidas:http.reduce((a,c)=>a+c.perdidas,0),filePerdidas:file.reduce((a,c)=>a+c.perdidas,0),
    transitorias:cases.reduce((a,c)=>a+c.transitorio,0),navegadorTambienVacio:cases.reduce((a,c)=>a+c.browserVacio,0),
    controlesPerdidos:{sessionStorage:cases.reduce((a,c)=>a+c.ssPerdido,0),indexedDB:cases.reduce((a,c)=>a+c.idbPerdido,0)}},
  casos:cases,muestras:samples};
fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify(res,null,1)+'\n');
console.log(`\nHTTP: ${res.conclusion.httpPerdidas} lecturas vacías · file://: ${res.conclusion.filePerdidas} · transitorias (se recuperan en el mismo documento): ${res.conclusion.transitorias} · controles perdidos: sessionStorage ${res.conclusion.controlesPerdidos.sessionStorage}, IndexedDB ${res.conclusion.controlesPerdidos.indexedDB}`);
console.log('→ '+path.relative(process.cwd(),OUT));
if(res.conclusion.httpPerdidas)process.exitCode=1;
})();
