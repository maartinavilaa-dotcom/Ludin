// B-12 · auditoría del borrador local del ejercicio mostrado (auditoría preliminar de 1.3.0-e, punto 2).
// Solo verifica; no cambia la app. Ejecuta: node tests/b12-draft.test.js  → tests/results/b12-draft-auditoria.json
// Contraste con otra versión: MF_APP=/ruta/index.html node tests/b12-draft.test.js → tests/results/b12-draft-auditoria-contraste.json
// (1.3.0-f: regresión de los hallazgos D-04…D-08 y V-03 de 1.3.0-e; D-10, D-11 y V-05 añadidos)
// Pregunta: ¿el borrador (monfrancais-v2-draft) puede devolver un ejercicio ANTERIOR tras reiniciar, restaurar, cambiar de
// cuenta o pasar por cuarentena? ¿Qué pasa si el almacenamiento falla o el visor se cierra con almacenamiento volátil?
// ¿Promete la interfaz una persistencia que no está confirmada? Cada caso informa lo observado; un FAIL es un hallazgo.
const {fileUrl}=require('./lib-http');
const path=require('path'),fs=require('fs');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),APP=fileUrl(process.env.MF_APP||path.join(ROOT,'index.html'));
const {toV2}=require('./lib-v2');
const KEY='monfrancais-v2',DKEY='monfrancais-v2-draft';
const S=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.1.json'),'utf8'));
const clone=o=>JSON.parse(JSON.stringify(o));
const USER=toV2(clone(S.data));USER.status={t01:'dom',t02:'est',t08:'est'};USER.savedAt=1795000000000;delete (USER.prefs||{}).runs;
const R=[],OUT={};let fails=0;const ok=(id,c,m,obs)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(process.env.MF_TRACE)console.error(R[R.length-1],JSON.stringify(obs));OUT[id]={pass:!!c,m,obs};if(!c)fails++};
const cur=p=>p.evaluate(()=>JSON.stringify(window.__mf.run.pracCur()));
const draft=p=>p.evaluate(K=>localStorage.getItem(K),DKEY);
const VIEWER=`window.claude={use:async n=>{if(n==='user')return{id:async()=>window.__uid()};
  if(n==='db')return{doc:p=>({get:async()=>{const v=await window.__dbGet(p);return{exists:v!==null,metadata:{fromCache:false,hasPendingWrites:false},data:()=>v===null?undefined:JSON.parse(v)}},set:async v=>{await window.__dbSet(p,JSON.stringify(v))}})};return null}}`;

(async()=>{
const b=await chromium.launch();
async function ctxNew(viewer){const ctx=await b.newContext({viewport:{width:390,height:900}});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  if(viewer){await ctx.exposeBinding('__dbGet',async(_,p)=>p in viewer.store?viewer.store[p]:null);await ctx.exposeBinding('__dbSet',async(_,p,v)=>{viewer.store[p]=v});
    await ctx.exposeBinding('__uid',async()=>viewer.uid);await ctx.addInitScript(VIEWER)}return ctx}
async function page(ctx,seed){const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  if(seed!==undefined){await p.goto(APP);await p.evaluate(([K,s])=>{localStorage.clear();if(s)localStorage.setItem(K,s)},[KEY,seed&&JSON.stringify(seed)]);await p.goto('about:blank')}
  return{p,errs}}
const toPrac=async p=>{await p.goto(APP+'#practica');await p.waitForSelector('#pbox .ex')};
const synced=p=>p.waitForFunction(()=>/sincronizado/i.test(document.getElementById('sync').textContent),null,{timeout:15000}).then(()=>true,()=>false);

// D-01 · reinicio de estadísticas sin sesión de práctica previa (huella del borrador = «sin sesión», la misma antes y después)
{const ctx=await ctxNew();const {p,errs}=await page(ctx,USER);await toPrac(p);const c0=await cur(p),d0=await draft(p);
  await p.goto(APP+'#progreso');if(!(await p.isVisible('#rsask')))await p.click('summary:has-text("Copia de seguridad")');await p.click('#rsask');await p.click('#rsyes');
  await p.waitForFunction(()=>document.querySelector('#toast').textContent.length>0);const d1=await draft(p);await p.reload();await toPrac(p);const c1=await cur(p);
  ok('D-01',d0!==null&&d1===null&&c1!==c0&&errs.length===0,'reinicio: el borrador se borra y la práctica muestra otro ejercicio (sin sesión previa)',{borradorAntes:!!d0,borradorDespues:!!d1,mismoEjercicio:c1===c0});await ctx.close()}

// D-02 · restaurar una copia (sin sesión de práctica en la copia)
{const ctx=await ctxNew();const {p,errs}=await page(ctx,USER);await toPrac(p);const c0=await cur(p);
  await p.goto(APP+'#progreso');const bk=await p.evaluate(()=>JSON.stringify(window.__mf.makeBackup()));
  if(!(await p.isVisible('#bkin')))await p.click('summary:has-text("Copia de seguridad")');await p.evaluate(x=>{document.querySelector('#bkin').value=x},bk);await p.click('#bkload');
  await p.waitForFunction(()=>/restaurado/i.test(document.querySelector('#toast').textContent));const d1=await draft(p);await p.reload();await toPrac(p);const c1=await cur(p);
  ok('D-02',d1===null&&c1!==c0&&errs.length===0,'restaurar una copia: el borrador se borra y no vuelve el ejercicio anterior',{borradorDespues:!!d1,mismoEjercicio:c1===c0});
  // «Deshacer» tras restaurar
  await p.goto(APP+'#progreso');if(!(await p.isVisible('#bkundo')))await p.click('summary:has-text("Copia de seguridad")');await p.click('#bkundo');
  await p.waitForFunction(()=>/deshizo|Deshecho|restaur/i.test(document.querySelector('#toast').textContent));await toPrac(p);const c2=await cur(p);
  ok('D-03',c2!==c0&&errs.length===0,'«Deshacer»: tampoco devuelve el ejercicio mostrado antes (el borrador no forma parte de la copia)',{mismoEjercicio:c2===c0});await ctx.close()}

// D-04 · visor: se adopta una versión de la cuenta distinta (otro dispositivo guardó después), ninguna con sesión de práctica
{const viewer={uid:'u-ficticio',store:{}};const ctx=await ctxNew(viewer);
  const acct=clone(USER);acct.savedAt=USER.savedAt+1000;acct.stats.n+=5;viewer.store['data/users/u-ficticio/progress-v2']=JSON.stringify({state:acct});
  const {p,errs}=await page(ctx,USER);await p.goto(APP+'#temario');await synced(p);await toPrac(p);const c0=await cur(p);
  acct.savedAt=Date.now()+60000;acct.stats.n+=7;viewer.store['data/users/u-ficticio/progress-v2']=JSON.stringify({state:acct});
  await p.goto('about:blank');await p.goto(APP+'#practica');const sy=await synced(p);await p.waitForSelector('#pbox .ex');const c1=await cur(p);const s=await p.evaluate(()=>window.__mf.getState().stats.n);
  ok('D-04',sy&&s===acct.stats.n&&c1!==c0&&errs.length===0,'visor: al adoptar otra versión de la cuenta no vuelve el ejercicio mostrado sobre la versión anterior',{adoptada:s===acct.stats.n,mismoEjercicio:c1===c0,sincronizado:sy,errores:errs.slice(0,2)});await ctx.close()}

// D-05 · visor: cambio de cuenta en el mismo navegador (otra persona, otro documento)
{const viewer={uid:'u-ficticio',store:{}};const ctx=await ctxNew(viewer);viewer.store['data/users/u-ficticio/progress-v2']=JSON.stringify({state:USER});
  const {p,errs}=await page(ctx,USER);await p.goto(APP+'#temario');await synced(p);await toPrac(p);const c0=await cur(p);
  const other=clone(USER);other.savedAt=Date.now()+60000;other.status={t01:'apr'};viewer.uid='u-otra';viewer.store['data/users/u-otra/progress-v2']=JSON.stringify({state:other});
  await p.goto('about:blank');await p.goto(APP+'#practica');const sy=await synced(p);await p.waitForSelector('#pbox .ex');const c1=await cur(p);
  ok('D-05',sy&&c1!==c0&&errs.length===0,'visor: con otra cuenta en el mismo navegador no aparece el ejercicio mostrado a la cuenta anterior',{sincronizado:sy,mismoEjercicio:c1===c0,errores:errs.slice(0,2)});await ctx.close()}

// D-06 · cuarentena al abrir (secuencia dañada) con un borrador existente
{const ctx=await ctxNew();const {p,errs}=await page(ctx,USER);await toPrac(p);const c0=await cur(p);
  const bad=clone(USER);bad.prefs.runs={'tema:t08':{v:1,n:3,i:7,done:[],att:{},pass:[],rev:null}};await p.evaluate(([K,s])=>localStorage.setItem(K,s),[KEY,JSON.stringify(bad)]);
  await p.goto('about:blank');await p.goto(APP+'#practica');await p.waitForSelector('#pbox .ex');const q=await p.evaluate(()=>!!(window.__mf.quarantine&&window.__mf.quarantine()));const c1=await cur(p);
  ok('D-06',q&&c1!==c0&&errs.length===0,'cuarentena: con el progreso en cuarentena no se recupera el ejercicio mostrado antes',{cuarentena:q,mismoEjercicio:c1===c0});await ctx.close()}

// D-07 · fallo de almacenamiento al guardar el borrador: sin errores; no se conserva (no se promete)
{const ctx=await ctxNew();await ctx.addInitScript(`{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===${JSON.stringify(DKEY)})throw new DOMException('cuota','QuotaExceededError');return o.call(this,k,v)}}`);
  const {p,errs}=await page(ctx,USER);await toPrac(p);const c0=await cur(p),d0=await draft(p),txt=await p.textContent('#view');await p.reload();await p.waitForSelector('#pbox .ex');const c1=await cur(p);
  ok('D-07',d0===null&&errs.length===0&&!/se conserva|se guard/i.test(txt),'borrador sin espacio: sin errores de página; el ejercicio no se conserva y la vista no promete conservarlo',{mismoEjercicioTrasRecargar:c1===c0,promesa:/se conserva|se guard/i.test(txt)});await ctx.close()}

// D-08 · fallo del guardado principal tras un error: ¿la explicación promete «Tu avance se conserva» sin confirmación?
{const ctx=await ctxNew();const {p,errs}=await page(ctx,USER);await p.goto(APP+'#tema-t08');await p.waitForSelector('#tquiz .runpos');
  await p.evaluate(K=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===K)throw new DOMException('cuota','QuotaExceededError');return o.call(this,k,v)}},KEY);
  if(await p.$('#tquiz #exin'))await p.fill('#tquiz #exin','zzz');else await p.click('#tquiz [data-o="0"]').catch(()=>{});
  await p.click('#tquiz [data-x=check]');await p.waitForSelector('#tquiz .fb:not(.hide)');const fb=await p.textContent('#tquiz .fb'),t=await p.textContent('body');
  const promete=/Tu avance se conserva|Tu avance está guardado/.test(fb),veraz=/No se pudo guardar tu avance/.test(fb),aviso=/no se pudo guardar|no se guard|sin guardar|almacenamiento/i.test(t);
  ok('D-08',!promete&&veraz,'con el guardado local fallido la explicación no debe afirmar «Tu avance se conserva»',{promete,veraz,avisoDeFallo:aviso,errores:errs.length});await ctx.close()}

// D-09 · visor con almacenamiento volátil: cerrar el visor (se pierde el almacenamiento local) y volver a abrir
{const viewer={uid:'u-ficticio',store:{}};viewer.store['data/users/u-ficticio/progress-v2']=JSON.stringify({state:USER});
  const c1x=await ctxNew(viewer);const a=await page(c1x,null);await a.p.goto(APP+'#temario');await synced(a.p);await toPrac(a.p);const c0=await cur(a.p),txt=await a.p.textContent('#view');await c1x.close();
  const c2x=await ctxNew(viewer);const bb=await page(c2x);await bb.p.goto(APP+'#practica');await synced(bb.p);await bb.p.waitForSelector('#pbox .ex');const c1=await cur(bb.p);
  ok('D-09',a.errs.length===0&&bb.errs.length===0&&!/se conserva|se guard/i.test(txt),'visor volátil: al reabrir sin almacenamiento local el ejercicio mostrado no se conserva (el borrador no se sincroniza) y la vista no lo promete',{mismoEjercicio:c1===c0,promesa:/se conserva|se guard/i.test(txt)});await c2x.close()}

// V-01…V-04 · secuencias de una versión futura (punto 4): original preservado, sin escrituras incompatibles, sin reparaciones destructivas
{const fut=clone(USER);fut.prefs.runs={'tema:t08':{v:2,n:3,i:2,extra:'futuro'},'lec:fppc':{v:1,t:1,n:2,i:0,done:[],att:{},pass:[],rev:null}};const F0=JSON.stringify(fut.prefs.runs['tema:t08']);
  const ctx=await ctxNew();const {p,errs}=await page(ctx,fut);await p.goto(APP+'#tema-t08');await p.waitForSelector('#tquiz .runpos');
  await p.click('#tquiz [data-x=pass]').catch(()=>{});await p.goto(APP+'#practica');await p.waitForSelector('#pbox .ex');
  const raw=JSON.parse(await p.evaluate(K=>localStorage.getItem(K),KEY));
  ok('V-01',JSON.stringify(raw.prefs.runs['tema:t08'])===F0&&errs.length===0,'versión futura: tras usarla y guardar otras cosas, el original queda byte a byte en el almacenamiento',{igual:JSON.stringify(raw.prefs.runs['tema:t08'])===F0});
  const v=await p.evaluate(F0=>{const M=window.__mf,f=JSON.parse(F0);const st=r=>Object.assign(M.getState(),{prefs:{slow:false,runs:r}});
    const r1=M.repairMin(st({'tema:t08':f,'tema:t09':{v:1,n:3,i:9,done:[],att:{},pass:[],rev:null}}),'');
    const big={'tema:t08':Object.assign({},f,{extra:'x'.repeat(70000)}),'lec:fppc':{v:1,t:1,n:2,i:0,done:[],att:{},pass:[],rev:null}};
    const r2=M.repairMin(st(big),'');const bad3={'tema:t08':Object.assign({},f,{v:2.5})};
    return{keep:!!(r1.state.prefs.runs||{})['tema:t08']&&JSON.stringify(r1.state.prefs.runs['tema:t08'])===F0,drop9:!(r1.state.prefs.runs||{})['tema:t09'],
      bigErr:M.run.runsErrors(big).length>0,bigKeptFixed:!!((r2.state.prefs.runs||{})['lec:fppc']),bigKeptFut:!!((r2.state.prefs.runs||{})['tema:t08']),badV:M.run.runsErrors(bad3).length>0}},F0);
  ok('V-02',v.keep&&v.drop9,'cuarentena: la reparación conserva intacta la secuencia futura y descarta solo la dañada',v);
  ok('V-03',v.bigKeptFixed&&v.bigKeptFut,'más de 64 KB en total por una secuencia futura: no arrastra al descarte a las válidas y la futura no se elimina ni se modifica',v);
  ok('V-04',v.badV,'una versión no entera (v=2.5) se rechaza: no se trata como futura',v);await ctx.close()}

// D-10 · visor, cambio de cuenta: las posiciones de secuencias de la cuenta anterior (más recientes que la versión de la nueva) no pasan a la nueva
{const viewer={uid:'u-ficticio',store:{}};const ctx=await ctxNew(viewer);viewer.store['data/users/u-ficticio/progress-v2']=JSON.stringify({state:USER});
  const {p,errs}=await page(ctx,USER);await p.goto(APP+'#temario');await synced(p);await p.goto(APP+'#tema-t08');await p.waitForSelector('#tquiz .runpos');
  await p.click('#tquiz [data-x=pass]');await p.waitForFunction(()=>/Pregunta 2 de/.test(document.querySelector('#tquiz .runh').textContent));
  const other=clone(USER);other.savedAt=Date.now()-3600e3;delete (other.prefs||{}).runs;other.status={t01:'apr'};/* cuenta válida, más antigua que el progreso local */viewer.uid='u-otra';viewer.store['data/users/u-otra/progress-v2']=JSON.stringify({state:other});
  await p.goto('about:blank');await p.goto(APP+'#tema-t08');const sy=await synced(p);await p.waitForSelector('#tquiz .runpos');
  const s=await p.evaluate(()=>window.__mf.getState()),h=await p.textContent('#tquiz .runh');
  ok('D-10',sy&&s.status.t01==='apr'&&!((s.prefs.runs||{})['tema:t08'])&&/Pregunta 1 de/.test(h)&&errs.length===0,'visor: la cuenta nueva no hereda la posición de una secuencia de la cuenta anterior',{adoptada:s.status.t01==='apr',secuencia:!!((s.prefs.runs||{})['tema:t08']),cabecera:h.slice(0,40)});await ctx.close()}

// D-12 · visor, cambio de cuenta con la copia de la cuenta nueva dañada: el progreso de la cuenta anterior nunca se envía a la nueva
{const viewer={uid:'u-ficticio',store:{}};const ctx=await ctxNew(viewer);viewer.store['data/users/u-ficticio/progress-v2']=JSON.stringify({state:USER});
  const {p,errs}=await page(ctx,USER);await p.goto(APP+'#temario');await synced(p);
  viewer.uid='u-otra';const BAD=JSON.stringify({state:{stats:'dañado'}});viewer.store['data/users/u-otra/progress-v2']=BAD;
  await p.goto('about:blank');await p.goto(APP+'#temario');await p.waitForFunction(()=>window.__mf&&!window.__mf.acct().deciding&&window.__mf.acct().acct!==null,null,{timeout:15000}).catch(()=>{});await p.waitForTimeout(2500);
  const sent=viewer.store['data/users/u-otra/progress-v2'],leaked=sent!==BAD&&/"t08":"est"/.test(sent||'')&&JSON.parse(sent).state&&JSON.parse(sent).state.savedAt===USER.savedAt;
  const copies=Object.keys(viewer.store).filter(k=>k.startsWith('data/users/u-otra/quarantine-')).length;
  ok('D-12',!leaked&&copies>0&&errs.length===0,'cuenta nueva con copia dañada: no recibe el progreso de la cuenta anterior (la dañada va a cuarentena; el progreso anterior queda en copia verificada)',{enviado:leaked,copiasEnCuarentena:copies});await ctx.close()}

// D-11 · lectura lenta de la cuenta: lo mostrado y practicado antes de leerla no sobrevive en la sesión nueva al adoptar otra versión
{const viewer={uid:'u-ficticio',store:{}},gate={open:null};const acct=clone(USER);acct.savedAt=Date.now()+3600e3;acct.stats.n+=9;viewer.store['data/users/u-ficticio/progress-v2']=JSON.stringify({state:acct});
  const ctx=await b.newContext({viewport:{width:390,height:900}});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await ctx.exposeBinding('__dbGet',async(_,q)=>{if(!gate.passed)await new Promise(r=>{gate.open=()=>{gate.passed=true;r()}});return q in viewer.store?viewer.store[q]:null});await ctx.exposeBinding('__dbSet',async(_,q,v)=>{viewer.store[q]=v});
  await ctx.exposeBinding('__uid',async()=>viewer.uid);await ctx.addInitScript(VIEWER);
  const {p,errs}=await page(ctx,USER);await p.goto(APP+'#practica');await p.waitForSelector('#pbox .ex');const c0=await cur(p);
  await p.waitForFunction(()=>true);for(let i=0;i<50&&!gate.open;i++)await p.waitForTimeout(20);
  const dBefore=await draft(p);gate.open&&gate.open();const sy=await synced(p);await p.waitForSelector('#pbox .ex');const c1=await cur(p),d1=await draft(p);
  const s=await p.evaluate(()=>window.__mf.getState().stats.n),d1o=d1?JSON.parse(d1):null;
  ok('D-11',sy&&s===acct.stats.n&&c1!==c0&&(d1o===null||JSON.stringify(d1o.it)===c1)&&errs.length===0,'lectura lenta: tras adoptar la versión de la cuenta, el ejercicio mostrado antes no sigue en pantalla ni en el borrador',{adoptada:s===acct.stats.n,mismoEjercicio:c1===c0,borradorAntes:!!dBefore,borradorDespuesEsElNuevo:d1o?JSON.stringify(d1o.it)===c1:null});await ctx.close()}

// V-05 · secuencias de una versión futura que esta versión no puede conservar íntegras (más de 1 MB): sin reparación que las descarte; el original no se toca
{const huge=clone(USER);huge.prefs.runs={'tema:t08':{v:2,blob:'x'.repeat(1100000)},'lec:fppc':{v:1,t:1,n:2,i:0,done:[],att:{},pass:[],rev:null}};
  const ctx=await ctxNew();const {p,errs}=await page(ctx,huge);await p.goto(APP+'#temario');await p.waitForSelector('#view');
  const raw=await p.evaluate(K=>localStorage.getItem(K),KEY),q=await p.evaluate(()=>{const Q=window.__mf.quarantine&&window.__mf.quarantine();return Q?{lock:!!Q.lock,repaired:!!(Q.lock&&Q.lock.repaired),changes:JSON.stringify((Q.lock&&Q.lock.changes)||[])}:null});
  const keepRaw=raw!==null&&JSON.parse(raw).prefs.runs['tema:t08'].blob.length===1100000;
  ok('V-05',q&&q.lock&&!q.repaired&&keepRaw&&errs.length===0,'más de 1 MB de secuencias futuras: cuarentena sin reparación automática (no se descartan en silencio); el original queda intacto y no se escribe',{cuarentena:q&&q.lock,reparacionPropuesta:q&&q.repaired,originalIntacto:keepRaw,cambios:q&&q.changes.slice(0,160)});await ctx.close()}

await b.close();
fs.mkdirSync(path.join(ROOT,'tests','results'),{recursive:true});
fs.writeFileSync(path.join(ROOT,'tests','results',process.env.MF_APP?'b12-draft-auditoria-contraste.json':'b12-draft-auditoria.json'),JSON.stringify({fecha:new Date().toISOString().slice(0,10),app:process.env.MF_APP?path.basename(path.dirname(process.env.MF_APP))+'/'+path.basename(process.env.MF_APP):'index.html',casos:OUT},null,1)+'\n');
console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(2)});
