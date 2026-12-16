const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// D2 (1.2.0-b) · capa de persistencia: A-02 (errores visibles, reintentos limitados, exportación de emergencia) e I-01 (durabilidad).
// Escenarios con localStorage y db simulados (solo datos ficticios) y reloj acelerado de Playwright.
// Ejecuta: node tests/d2-persistence.test.js
const path=require('path'),fs=require('fs');const {chromium}=require('playwright');
const FILE=process.env.MF_FILE||path.resolve(__dirname,'..','index.html');   // MF_FILE: ejecutar contra otra compilación (p. ej. la rev1, para mostrar que las regresiones la detectan)
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const KEY='monfrancais-v2',SYNC='monfrancais-v2-sync',T0=new Date('2026-12-15T10:00:00-05:00');
const SYNCED=/sincronizado/i;
// cfg: viewer (window.claude), db (copia de cuenta), downloads, ls: ok|quota|lie|throw, seed {clave: valor} en localStorage antes de cargar
function init(cfg){return `(()=>{const C=${JSON.stringify(cfg)};
  if(C.seed)for(const[k,v]of Object.entries(C.seed))localStorage.setItem(k,v);
  const set0=Storage.prototype.setItem;
  if(C.ls==='quota')Storage.prototype.setItem=function(k,v){if(k==='monfrancais-v2'&&!window.__lsFixed)throw new DOMException('lleno','QuotaExceededError');return set0.call(this,k,v)};
  if(C.ls==='lie')Storage.prototype.setItem=function(k,v){if(k==='monfrancais-v2'&&!window.__lsFixed)return;return set0.call(this,k,v)};
  if(C.ls==='markfail')Storage.prototype.setItem=function(k,v){if(k==='monfrancais-v2-sync')throw new DOMException('lleno','QuotaExceededError');return set0.call(this,k,v)};
  if(C.ls==='badfail')Storage.prototype.setItem=function(k,v){if(k==='monfrancais-v1-damaged'&&!window.__lsFixed)throw new DOMException('lleno','QuotaExceededError');return set0.call(this,k,v)};
  if(C.ls==='prefail')Storage.prototype.setItem=function(k,v){if(k.startsWith('monfrancais-v2-prerestore')&&!window.__lsFixed)throw new DOMException('lleno','QuotaExceededError');return set0.call(this,k,v)};
  if(C.ls==='throw')Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denegado','SecurityError')}});
  window.__syncLog=[];new MutationObserver(()=>{const s=document.getElementById('sync');if(s)window.__syncLog.push(s.textContent)}).observe(document,{subtree:true,childList:true,characterData:true});
  if(!C.viewer)return;
  window.claude={use:async n=>{
    if(n==='user')return C.db?{id:async()=>'u-ficticio'}:null;
    if(n==='db')return C.db?{doc:p=>({get:async()=>{const v=await window.__dbGet(p);return{exists:v!==null,metadata:{fromCache:false,hasPendingWrites:false},data:()=>v===null?undefined:JSON.parse(v)}},set:async v=>{await window.__dbSet(p,JSON.stringify(v))}})}:null;
    if(n==='downloads')return C.downloads?{save:async o=>{await window.__dl(o.filename,o.data)}}:null;
    return null}}})()`}
const b0=chromium.launch();
async function open(cfg,ctrl){   // ctrl: estado del servidor simulado (compartido entre aperturas)
  const b=await b0;const ctx=await b.newContext({viewport:{width:390,height:900},acceptDownloads:true});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await ctx.clock.install({time:T0});
  ctrl=ctrl||{};ctrl.store=ctrl.store||{};ctrl.setCalls=ctrl.setCalls||0;ctrl.dl=ctrl.dl||[];
  // getGate: retiene la lectura inicial · gates: una puerta por escritura (antes de guardar) · postGate: retiene la respuesta después de guardar
  // tamper: el servidor guarda otro contenido con la MISMA savedAt · reorder: el servidor devuelve las claves en otro orden
  await ctx.exposeBinding('__dbGet',async(_,p)=>{if(ctrl.getGate)await ctrl.getGate;return p in ctrl.store?ctrl.store[p]:null});
  // D3: los documentos de cuarentena (…/quarantine-<huella>) se cuentan aparte (qCalls) y pueden fallar con failQ; setCalls cuenta solo el progreso
  await ctx.exposeBinding('__dbSet',async(_,p,v)=>{if(p.includes('/quarantine-')){ctrl.qCalls=(ctrl.qCalls||0)+1;if(ctrl.failQ)throw new Error('fallo simulado (cuarentena)');ctrl.store[p]=v;return}
    ctrl.setCalls++;if(ctrl.failSet>0){ctrl.failSet--;throw new Error('fallo simulado del servidor')}if(ctrl.mismatch)return;
    if(ctrl.gates&&ctrl.gates.length)await ctrl.gates.shift();
    if(ctrl.tamper){const o=JSON.parse(v);o.state.stats.n+=100;v=JSON.stringify(o)}
    if(ctrl.reorder){const o=JSON.parse(v),r={};for(const k of Object.keys(o.state).reverse())r[k]=o.state[k];v=JSON.stringify({state:r})}
    ctrl.store[p]=v;if(ctrl.postGate)await ctrl.postGate});
  await ctx.exposeBinding('__dl',(_,f,d)=>{ctrl.dl.push({f,d})});
  await ctx.addInitScript(init(cfg));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(fileUrl(FILE)+'#practica');await settle(p,50);return{ctx,p,errs,ctrl}}
async function settle(p,ms){   // avanza el reloj por tramos y deja terminar las escrituras asíncronas entre tramos
  do{const k=Math.min(250,ms);await p.clock.runFor(k);ms-=k;for(let i=0;i<4;i++)await new Promise(r=>setTimeout(r,8))}while(ms>0)}
async function answer(p,k=1){for(let i=0;i<k;i++){if(!await p.$('#exin')){await p.click('#view button[data-mode="conj"]');await settle(p,10)}
  await p.fill('#exin','ficticio');await p.click('#view button[data-x="check"]');await settle(p,10);const nx=await p.$('#view button[data-x="next"],#view .fb button[data-x="pass"]');   /* B-12: tras un error, «Passer» */if(nx){await nx.click();await settle(p,10)}}}
const gate=()=>{let r;const g=new Promise(x=>{r=x});g.open=r;return g};
const DOC='data/users/u-ficticio/progress-v2',T=T0.getTime();
const mkSt=(n,t,ok=0)=>JSON.stringify({status:{},future:{},stats:{topics:{},verbs:{},tags:{},conf:{},ok,n},hist:[],cards:{},prefs:{slow:false},savedAt:t,meta:{schemaVersion:2,migrations:[]}});
const storeN=c=>c.store[DOC]?JSON.parse(c.store[DOC]).state.stats.n:null;
const PRE=p=>p.evaluate(()=>window.__mf.preList().map(x=>({ok:x.ok,note:x.note,n:x.sum&&x.sum.exercises})));
const S=p=>p.evaluate(()=>window.__mf.persist());
const N=p=>p.evaluate(()=>window.__mf.getState().stats.n);
const banner=p=>p.$eval('#persist',e=>({cls:e.className,txt:e.innerText})).catch(()=>null);
const log=p=>p.evaluate(()=>window.__syncLog.slice());
(async()=>{
// P-01 · navegador normal (sin visor): mismo texto que la 1.1.2 y ningún aviso
{const s=await open({});await answer(s.p,2);const st=await S(s.p);
 ok('P-01',st.local==='ok'&&st.remote==='off'&&st.text==='Progreso guardado en este navegador.'&&!(await banner(s.p))&&s.errs.length===0,'navegador normal: «Progreso guardado en este navegador.», sin aviso');await s.ctx.close()}
// P-02 · I-01: visor sin copia de cuenta
{const s=await open({viewer:true,db:false});await answer(s.p,1);const st=await S(s.p),bn=await banner(s.p);
 ok('P-02',st.remote==='off'&&/puede perderse/.test(st.text)&&bn&&/warn/.test(bn.cls)&&/Exportar copia de emergencia/.test(bn.txt)&&!(await log(s.p)).some(t=>SYNCED.test(t)),'visor sin db (I-01): aviso visible de almacenamiento no duradero con exportación; nunca «sincronizado»');await s.ctx.close()}
// P-03 · visor con db: pendiente → confirmado solo tras escribir y releer
{const s=await open({viewer:true,db:true});const t0=(await S(s.p)).text;await answer(s.p,1);const a=await S(s.p);
 await settle(s.p,2100);const c=await S(s.p),L=await log(s.p),n=await N(s.p);
 const firstSynced=L.findIndex(t=>SYNCED.test(t)),firstPending=L.findIndex(t=>/enviando/.test(t));
 ok('P-03a',/Conectado con tu cuenta/.test(t0),'al conectar sin nada guardado no se afirma «sincronizado» («'+t0+'»)');
 ok('P-03b',a.remote==='pending'&&/enviando a tu cuenta/.test(a.text),'tras practicar: «enviando a tu cuenta…» (pendiente)');
 ok('P-03c',c.remote==='confirmed'&&SYNCED.test(c.text)&&c.mark.confirmed===c.mark.pending&&firstPending>=0&&firstSynced>firstPending&&JSON.parse(s.ctrl.store['data/users/u-ficticio/progress-v2']).state.stats.n===n,'confirmado solo después de escribir y releer; la cuenta guarda el mismo recuento');await s.ctx.close()}
// P-04 · la escritura «responde» pero la relectura no coincide: nunca «sincronizado»
{const ctrl={mismatch:true};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,1);await settle(s.p,2100+2000+4000+8000+500);const st=await S(s.p),bn=await banner(s.p),L=await log(s.p);
 ok('P-04',st.remote==='failed'&&ctrl.setCalls===4&&!L.some(t=>SYNCED.test(t))&&bn&&/bad/.test(bn.cls)&&/Reintentar/.test(bn.txt),`escritura no confirmada al releer: ${ctrl.setCalls} intentos (1 + 3 reintentos), estado fallido visible, ningún «sincronizado»`);await s.ctx.close()}
// P-05 · servidor caído: reintentos limitados con espera creciente; «Reintentar» manual recupera
{const ctrl={failSet:Infinity};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,1);
 const calls=[];for(const ms of [2500,1000,1500,2000,2000,6000,2000,23000]){await settle(s.p,ms);calls.push(ctrl.setCalls)}   // mediciones a 2,5 · 3,5 · 5 · 7 · 9 · 15 · 17 · 40 s; intentos a ≈2, 4, 8 y 16 s
 const st=await S(s.p);ok('P-05a',JSON.stringify(calls)==='[1,1,2,2,3,3,4,4]'&&st.remote==='failed'&&/Se intentó 4 veces/.test((await banner(s.p)).txt),'reintentos a 2 s, 4 s y 8 s; se detiene tras 4 intentos y lo dice: '+JSON.stringify(calls));
 await settle(s.p,60000);ok('P-05b',ctrl.setCalls===4,'no hay más intentos automáticos tras agotar los reintentos (1 min después: '+ctrl.setCalls+')');
 ctrl.failSet=0;await s.p.click('#persist [data-p="retry"]');await settle(s.p,50);const st2=await S(s.p);
 ok('P-05c',st2.remote==='confirmed'&&!(await banner(s.p))&&SYNCED.test(st2.text),'«Reintentar» con el servidor recuperado: confirmado y el aviso desaparece');await s.ctx.close()}
// P-06 · fallo transitorio: 2 fallos y después éxito
{const ctrl={failSet:2};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,1);await settle(s.p,2100+2000+4000+300);const st=await S(s.p);
 ok('P-06',st.remote==='confirmed'&&ctrl.setCalls===3&&!(await banner(s.p)),'fallo transitorio: confirmado al tercer intento, sin aviso residual');await s.ctx.close()}
// P-07 · almacenamiento local lleno (sin visor): aviso, reintentos locales limitados, progreso en memoria
{const s=await open({ls:'quota'});await answer(s.p,2);const st=await S(s.p),bn=await banner(s.p),n=await N(s.p);
 await settle(s.p,2000+4000+8000+500);const st2=await S(s.p);
 ok('P-07a',st.local==='fail'&&/No se pudo guardar tu progreso en este navegador/.test(st.text)&&bn&&/bad/.test(bn.cls)&&/almacenamiento lleno/.test(bn.txt)&&n===2,'cuota llena: aviso con el motivo, el progreso sigue en memoria ('+n+' ejercicios)');
 ok('P-07b',st2.lTries===3&&st2.local==='fail','reintentos locales limitados: '+st2.lTries+' y se detiene');
 await s.p.evaluate(()=>{window.__lsFixed=true});await s.p.click('#persist [data-p="retry"]');await settle(s.p,50);const st3=await S(s.p);
 const saved=await s.p.evaluate(()=>JSON.parse(localStorage.getItem('monfrancais-v2')).stats.n);
 ok('P-07c',st3.local==='ok'&&saved===2&&!(await banner(s.p)),'liberado el espacio, «Reintentar» guarda el progreso completo y retira el aviso');await s.ctx.close()}
// P-08 · escritura local que no se puede verificar
{const s=await open({ls:'lie'});await answer(s.p,1);const st=await S(s.p);
 ok('P-08',st.local==='fail'&&/verificar/.test(st.why)&&!!(await banner(s.p)),'escritura local no verificable: se trata como fallo visible («'+st.why+'»)');await s.ctx.close()}
// P-09 · fallo simultáneo local y remoto
{const ctrl={failSet:Infinity};const s=await open({viewer:true,db:true,ls:'quota'},ctrl);await answer(s.p,1);await settle(s.p,2100+2000+4000+8000+500);const st=await S(s.p),bn=await banner(s.p);
 ok('P-09',st.local==='fail'&&st.remote==='failed'&&/ni en este navegador ni en tu cuenta/.test(bn.txt)&&/Exportar copia de emergencia/.test(bn.txt)&&!(await log(s.p)).some(t=>SYNCED.test(t)),'fallo simultáneo: aviso «ni en este navegador ni en tu cuenta» con exportación de emergencia');await s.ctx.close()}
// P-10 · local falla pero la cuenta confirma: el progreso está a salvo y se dice la verdad
{const s=await open({viewer:true,db:true,ls:'quota'});await answer(s.p,1);await settle(s.p,2100);const st=await S(s.p);
 const bn10=await banner(s.p);ok('P-10',st.local==='fail'&&st.remote==='confirmed'&&SYNCED.test(st.text)&&/no se pudo guardar en este navegador/.test(st.text)&&!/guardado en este navegador/.test(st.text)&&bn10&&/warn/.test(bn10.cls)&&/pero no en este navegador/.test(bn10.txt),'local lleno y cuenta confirmada: «sincronizado» y además dice que no se guardó en este navegador, con aviso («'+st.text+'»)');await s.ctx.close()}
// P-11 · localStorage inaccesible y sin cuenta
{const s=await open({ls:'throw'});await answer(s.p,1);const st=await S(s.p).catch(()=>null),bn=await banner(s.p);
 ok('P-11',st&&st.local==='none'&&/no se puede guardar/.test(st.text)&&bn&&/bad/.test(bn.cls)&&s.errs.length===0,'navegador sin almacenamiento: la app funciona, avisa y ofrece exportar; sin errores');await s.ctx.close()}
// P-12 · exportación de emergencia: descarga válida; sin descarga posible, texto + Copiar
{const s=await open({ls:'quota'});await answer(s.p,2);const [d]=await Promise.all([s.p.waitForEvent('download'),s.p.click('#persist [data-p="export"]')]);
 const txt=fs.readFileSync(await d.path(),'utf8');const pv=await s.p.evaluate(t=>{const r=window.__mf.parseBackup(t);return{ok:!r.errors,n:r.data&&r.data.stats.n}},txt);
 ok('P-12a',pv.ok&&pv.n===2&&/^mon-francais-emergencia-\d{4}-\d{2}-\d{2}\.json$/.test(d.suggestedFilename()),'navegador: descarga '+d.suggestedFilename()+' válida (parseBackup) con los 2 ejercicios');await s.ctx.close()}
{const ctrl={};const s=await open({viewer:true,db:false,downloads:true},ctrl);await answer(s.p,1);await s.p.click('#persist [data-p="export"]');await settle(s.p,50);
 const pv=ctrl.dl[0]&&await s.p.evaluate(t=>!window.__mf.parseBackup(t).errors,ctrl.dl[0].d);
 ok('P-12b',!!pv,'visor con capacidad de descarga: guarda una copia válida ('+(ctrl.dl[0]&&ctrl.dl[0].f)+')');await s.ctx.close()}
{const s=await open({viewer:true,db:false,downloads:false});await answer(s.p,1);await s.p.click('#persist [data-p="export"]');await settle(s.p,50);
 const v=await s.p.$eval('#persist .ptxt',e=>e.value).catch(()=>'');const pv=v&&await s.p.evaluate(t=>!window.__mf.parseBackup(t).errors,v);
 ok('P-12c',!!pv&&!!(await s.p.$('#persist [data-p="copy"]')),'visor sin descarga: texto seleccionable válido y botón Copiar');await s.ctx.close()}
// P-13 · cierre o cambio de app con cambios pendientes: se envía de inmediato, sin esperar los 2 s
{const ctrl={};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,1);const before=ctrl.setCalls;
 await s.p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await settle(s.p,0);
 const st=await S(s.p);ok('P-13a',before===0&&ctrl.setCalls===1&&st.remote==='confirmed','al ocultarse la app, los cambios pendientes se envían en el acto y se confirman');
 await answer(s.p,1);await s.p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await settle(s.p,0);
 ok('P-13b',ctrl.setCalls===2,'al cerrar (pagehide) también se envían sin esperar');await s.ctx.close()}
// P-14 · desconexión: queda pendiente, se recupera al volver la red; y si se cierra antes, se envía al reabrir
{const ctrl={};const s=await open({viewer:true,db:true},ctrl);await s.ctx.setOffline(true);await answer(s.p,1);await settle(s.p,2100);const a=await S(s.p);
 await s.ctx.setOffline(false);await s.p.evaluate(()=>window.dispatchEvent(new Event('online')));await settle(s.p,50);const b=await S(s.p);
 await settle(s.p,30000);ok('P-14a',a.remote==='pending'&&/sin conexión/.test(a.why)&&a.rTries===0&&ctrl.setCalls===1&&b.remote==='confirmed','sin conexión: pendiente sin gastar intentos ni escribir; al volver la red se envía una vez y confirma'+` (${JSON.stringify({a:[a.remote,a.why,a.rTries],calls:ctrl.setCalls,b:[b.remote,b.why]})})`);
 await s.ctx.setOffline(true);await answer(s.p,1);await settle(s.p,2100);const n=await N(s.p);const ls=await s.p.evaluate(k=>({[k[0]]:localStorage.getItem(k[0]),[k[1]]:localStorage.getItem(k[1])}),[KEY,SYNC]);await s.ctx.close();
 const mk=JSON.parse(ls[SYNC]);ok('P-14b',typeof mk.pending==='string'&&mk.pending!==''&&mk.pending!==mk.confirmed,'cerrada sin conexión: la marca de pendiente queda guardada');
 const s2=await open({viewer:true,db:true,seed:ls},ctrl);await settle(s2.p,50);const c=await S(s2.p);
 ok('P-14c',c.remote==='confirmed'&&JSON.parse(ctrl.store['data/users/u-ficticio/progress-v2']).state.stats.n===n,'al reabrir, los cambios pendientes se envían y confirman ('+n+' ejercicios en la cuenta)');await s2.ctx.close()}
// P-15 · reabrir con cambios locales sin sincronizar y una versión más nueva en la cuenta: copia recuperable, nunca se descartan
{const mk=(n,t)=>JSON.stringify({status:{},future:{},stats:{topics:{},verbs:{},tags:{},conf:{},ok:0,n},hist:[],cards:{},prefs:{slow:false},savedAt:t,meta:{schemaVersion:2,migrations:[]}});
 const ctrl={store:{'data/users/u-ficticio/progress-v2':JSON.stringify({state:JSON.parse(mk(9,2000))})}};
 const s=await open({viewer:true,db:true,seed:{[KEY]:mk(4,1500),[SYNC]:JSON.stringify({pending:1500,confirmed:1000})}},ctrl);await settle(s.p,50);
 const n=await N(s.p),pre=await s.p.evaluate(()=>window.__mf.preList().map(x=>({ok:x.ok,note:x.note,n:x.sum&&x.sum.exercises})));
 ok('P-15',n===9&&pre.length>=1&&pre[0].ok&&pre[0].n===4&&/sin sincronizar/.test(pre[0].note),'se aplica la versión de la cuenta (9) y los cambios locales sin sincronizar (4) quedan en una copia automática válida');await s.ctx.close()}
// P-16 · reabrir con la cuenta ya al día: confirmado sin escribir
{const st=JSON.stringify({status:{},future:{},stats:{topics:{},verbs:{},tags:{},conf:{},ok:1,n:3},hist:[],cards:{},prefs:{slow:false},savedAt:1700,meta:{schemaVersion:2,migrations:[]}});
 const ctrl={store:{'data/users/u-ficticio/progress-v2':JSON.stringify({state:JSON.parse(st)})}};const s=await open({viewer:true,db:true,seed:{[KEY]:st}},ctrl);await settle(s.p,2100);const c=await S(s.p);
 ok('P-16',c.remote==='confirmed'&&ctrl.setCalls===0,'cuenta al día: confirmado por lectura, sin escrituras');await s.ctx.close()}
// P-17 · formato conservado: el estado y el respaldo no cambian de forma; la marca de sincronización no entra en el respaldo
{const s=await open({viewer:true,db:true});await answer(s.p,2);await settle(s.p,2100);
 const r=await s.p.evaluate(()=>{const st=window.__mf.getState(),b=window.__mf.makeBackup();return{keys:Object.keys(st).sort().join(),v:window.__mf.validateState(st).length,bk:Object.keys(b).sort().join(),app:b.appVersion,sv:b.schemaVersion+'/'+b.dataVersion+'/'+b.storageKey,sync:JSON.stringify(b).includes('pending')}});
 ok('P-17',r.keys==='cards,future,hist,meta,prefs,savedAt,stats,status'&&r.v===0&&r.app==='1.2.0'&&r.sv==='2/2/monfrancais-v2'&&!r.sync&&r.bk==='app,appVersion,checksum,data,dataVersion,exportedAt,exportedAtLocal,format,schemaVersion,storageKey,summary','D5: estado v2 (campos de la 1.1.2 + meta) y respaldo formato 2 con la misma cabecera; la marca de sincronización queda fuera');await s.ctx.close()}
// P-18 · save() devuelve el resultado de la escritura local verificada
{const s=await open({});const a=await s.p.evaluate(()=>window.__mf.save());await s.ctx.close();
 const s2=await open({ls:'quota'});const b=await s2.p.evaluate(()=>window.__mf.save());await s2.ctx.close();
 ok('P-18',a===true&&b===false,'save() devuelve true si la escritura quedó verificada y false si falló ('+a+'/'+b+')')}
// ===== D2 rev2 · regresiones de la auditoría D2 =====
// P-19 · (H1/H2) el servidor guarda otro contenido con la MISMA savedAt: la relectura no coincide → nunca «sincronizado»
{const ctrl={tamper:true};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,1);await settle(s.p,2100+2000+4000+8000+500);const st=await S(s.p),L=await log(s.p);
 const sameAt=JSON.parse(ctrl.store[DOC]).state.savedAt===(await s.p.evaluate(()=>window.__mf.getState().savedAt));
 ok('P-19',sameAt&&st.remote==='failed'&&ctrl.setCalls===4&&!L.some(t=>SYNCED.test(t)),'contenido distinto con igual savedAt al releer: no se confirma ('+ctrl.setCalls+' intentos, estado '+st.remote+')');await s.ctx.close()}
// P-20 · (H1) el servidor devuelve las mismas claves en otro orden: se confirma (comparación canónica, no textual)
{const ctrl={reorder:true};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,1);await settle(s.p,2100);const st=await S(s.p);
 ok('P-20',st.remote==='confirmed'&&ctrl.setCalls===1&&st.mark.confirmed===st.hash,'mismo contenido con otro orden de claves: confirmado una sola vez; la marca guarda la huella del contenido');await s.ctx.close()}
// P-21 · (H2/H6) cambios durante un envío en curso: se confirma solo lo enviado y lo nuevo sigue pendiente
{const g1=gate(),g2=gate();const ctrl={gates:[g1,g2]};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,1);await settle(s.p,2100);
 const inFlight=await S(s.p);await answer(s.p,1);g1.open();await settle(s.p,60);const mid=await S(s.p),L=await log(s.p),nMid=storeN(ctrl);
 g2.open();await settle(s.p,2100);const end=await S(s.p);
 ok('P-21a',inFlight.remote==='pending'&&ctrl.setCalls===2&&nMid===1&&mid.remote==='pending'&&!SYNCED.test(mid.text)&&mid.mark.confirmed!==mid.hash,'escritura 1 (1 ejercicio) confirmada mientras ya hay 2: sigue «pendiente», nunca «sincronizado», y se reenvía de inmediato');
 ok('P-21b',end.remote==='confirmed'&&storeN(ctrl)===2&&end.mark.confirmed===end.hash&&ctrl.setCalls===2,'el segundo envío confirma la versión actual (2 ejercicios en la cuenta)');await s.ctx.close()}
// P-22 · (H3) la marca de pendientes no se puede escribir: se detecta por relectura, se avisa y save() sigue funcionando
{const g=gate();const ctrl={gates:[g]};const s=await open({viewer:true,db:true,ls:'markfail'},ctrl);await answer(s.p,1);await settle(s.p,2100);const st=await S(s.p),bn=await banner(s.p);
 g.open();await settle(s.p,100);const st2=await S(s.p);
 ok('P-22a',st.local==='ok'&&st.markOK===false&&st.remote==='pending'&&bn&&/warn/.test(bn.cls)&&/No se pudo anotar qué cambios faltan/.test(bn.txt)&&/Exportar copia de emergencia/.test(bn.txt),'fallo de la marca: markOK=false y aviso «No se pudo anotar qué cambios faltan por enviar» con exportación');
 ok('P-22b',st2.remote==='confirmed'&&!(await banner(s.p)),'cuando la cuenta confirma, el aviso de la marca desaparece (el progreso ya está en la cuenta)');await s.ctx.close()}
// P-23 · (H6) edición durante la conexión inicial con una versión MÁS NUEVA en la cuenta: copia verificada antes de sustituir
{const g=gate();const ctrl={getGate:g,store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,T+86400000))})}};const s=await open({viewer:true,db:true},ctrl);
 const a=await S(s.p);await answer(s.p,1);const nLocal=await N(s.p);ctrl.getGate=null;g.open();await settle(s.p,100);const c=await S(s.p),pre=await PRE(s.p),n=await N(s.p);
 ok('P-23',a.remote==='checking'&&nLocal===1&&n===9&&c.remote==='confirmed'&&pre.length>=1&&pre[0].ok&&pre[0].n===1&&/sin sincronizar/.test(pre[0].note)&&ctrl.setCalls===0,'lo practicado mientras se comprobaba la cuenta (1) queda en copia automática válida antes de aplicar la versión de la cuenta (9)');await s.ctx.close()}
// P-24 · (H6/H7) edición durante la conexión inicial con una versión MÁS ANTIGUA en la cuenta.
// R-08 (1.3.0-c) cambia lo esperado: la pestaña arrancó SIN progreso local (lo normal en el visor), así que lo practicado antes de leer la cuenta
// no la sustituye aunque sea más reciente: queda en copia verificada y se adopta la de la cuenta (antes: copia de la cuenta y envío de la local).
{const g=gate();const ctrl={getGate:g,store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,1000))})}};const s=await open({viewer:true,db:true},ctrl);
 await answer(s.p,1);ctrl.getGate=null;g.open();await settle(s.p,100);const c=await S(s.p),pre=await PRE(s.p),n=await N(s.p);
 ok('P-24',n===9&&c.remote==='confirmed'&&storeN(ctrl)===9&&ctrl.setCalls===0&&pre.length>=1&&pre[0].ok&&pre[0].n===1&&/antes de cargar tu cuenta/.test(pre[0].note),'R-08: arranque sin progreso local; lo practicado antes de leer la cuenta (1) queda en copia automática válida y la cuenta (9) NO se sobrescribe (0 escrituras)');await s.ctx.close()}
// P-25 · (H2/H6) estados divergentes con IGUAL savedAt: no se fusiona ni se sobrescribe; copia de la cuenta y elección explícita
{const ctrl={store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,1500))})}};const s=await open({viewer:true,db:true,seed:{[KEY]:mkSt(4,1500),[SYNC]:JSON.stringify({pending:'',confirmed:''})}},ctrl);await settle(s.p,2100);
 const c=await S(s.p),bn=await banner(s.p),pre=await PRE(s.p),n=await N(s.p),L=await log(s.p);
 ok('P-25a',c.remote==='diverged'&&n===4&&storeN(ctrl)===9&&ctrl.setCalls===0&&c.divCopy&&pre[0].ok&&pre[0].n===9&&/misma hora/.test(pre[0].note)&&!L.some(t=>SYNCED.test(t))&&bn&&/warn/.test(bn.cls)&&/otra versión/.test(bn.txt),'igual hora y distinto contenido: se conserva la local (4), la de la cuenta (9) queda en copia válida, nada se envía ni se marca «sincronizado»');
 await answer(s.p,1);await settle(s.p,3000);const c2=await S(s.p);
 ok('P-25b',c2.remote==='diverged'&&ctrl.setCalls===0&&storeN(ctrl)===9,'seguir practicando no sobrescribe la cuenta mientras no se elija');
 await s.p.click('#persist [data-p="keep"]',{timeout:3000}).catch(()=>{});await settle(s.p,100);const c3=await S(s.p);
 ok('P-25c',c3.remote==='confirmed'&&storeN(ctrl)===5&&!(await banner(s.p)),'«Usar la versión de este dispositivo»: se envía y confirma (5); la de la cuenta sigue en copias automáticas');await s.ctx.close()}
// P-26 · (H7) la copia recuperable no se puede verificar: no se sustituye nada (D3 rev2: en el visor fallan la local y la de la cuenta)
{const ctrl={store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,T+86400000))})},failQ:true};const s=await open({viewer:true,db:true,ls:'prefail',seed:{[KEY]:mkSt(4,1500)}},ctrl);await settle(s.p,100);
 const c=await S(s.p),n=await N(s.p),bn=await banner(s.p),raw=await s.p.evaluate(k=>JSON.parse(localStorage.getItem(k)).stats.n,KEY);
 ok('P-26',n===4&&raw===4&&c.remote==='failed'&&/copia verificada/.test(c.why)&&ctrl.setCalls===0&&storeN(ctrl)===9&&bn&&/bad/.test(bn.cls),'sin copia verificable de los cambios locales: no se aplica la cuenta ni se escribe en ella; aviso visible');await s.ctx.close()}
// P-27 · (H4) se aplica la copia de la cuenta pero la escritura local falla: confirmado en la cuenta, NO en este navegador
{const ctrl={store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,T+86400000))})}};const s=await open({viewer:true,db:true,ls:'quota'},ctrl);await settle(s.p,100);
 const c=await S(s.p),n=await N(s.p),bn=await banner(s.p);
 ok('P-27',n===9&&c.remote==='confirmed'&&c.local==='fail'&&/no se pudo guardar en este navegador/.test(c.text)&&!/guardado en este navegador/.test(c.text)&&bn&&/pero no en este navegador/.test(bn.txt),'copia de la cuenta aplicada sin poder escribirla aquí: lo dice («'+c.text+'») y avisa');await s.ctx.close()}
// P-28 · (H6) cierre durante un envío: (a) la escritura llegó pero no se releyó → al reabrir se confirma sin reenviar; (b) no llegó → se reenvía
{const pg=gate();const ctrl={postGate:pg};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,2);await settle(s.p,2100);
 const mid=await S(s.p);await s.p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await settle(s.p,50);
 const ls=await s.p.evaluate(k=>({[k[0]]:localStorage.getItem(k[0]),[k[1]]:localStorage.getItem(k[1])}),[KEY,SYNC]);await s.ctx.close();const calls=ctrl.setCalls;ctrl.postGate=null;
 const s2=await open({viewer:true,db:true,seed:ls},ctrl);await settle(s2.p,100);const c=await S(s2.p);
 ok('P-28a',mid.remote==='pending'&&calls===1&&c.remote==='confirmed'&&ctrl.setCalls===1&&storeN(ctrl)===2,'cerrada con la escritura sin confirmar: al reabrir la cuenta ya coincide por contenido y se confirma sin reescribir');await s2.ctx.close()}
{const g=gate();const ctrl={gates:[g]};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,2);await settle(s.p,2100);
 const ls=await s.p.evaluate(k=>({[k[0]]:localStorage.getItem(k[0]),[k[1]]:localStorage.getItem(k[1])}),[KEY,SYNC]);await s.ctx.close();
 const s2=await open({viewer:true,db:true,seed:ls},ctrl);await settle(s2.p,100);const c=await S(s2.p);
 ok('P-28b',c.remote==='confirmed'&&storeN(ctrl)===2&&ctrl.setCalls===2,'cerrada antes de que la escritura llegara: al reabrir se reenvía y confirma (2 ejercicios)');await s2.ctx.close()}
// P-29 · (H5) matriz texto/aviso: local ok|fail|none × cuenta off|checking|ready|pending|confirmed|failed|diverged
for(const viewer of [false,true]){const s=await open({});const M=await s.p.evaluate(viewer=>{const out=[];for(const local of ['ok','fail','none'])for(const remote of ['off','checking','ready','pending','confirmed','failed','diverged']){
   window.__mf._ps.set({viewer,local,remote,markOK:true,divCopy:true,why:'',hold:''});const a=window.__mf._ps.alert();out.push({local,remote,t:window.__mf._ps.text(),a:a&&a.lvl,keep:!!(a&&a.keep),exp:true})}
   window.__mf._ps.set({viewer:false,local:'ok',remote:'off'});return out},viewer).catch(()=>[]);
 const CLAIM=/guardado (solo )?en este navegador|está solo en este navegador|escrito en este navegador/i,bad=[];
 for(const m of M){const k=m.local+'×'+m.remote;
   if(m.local!=='ok'&&CLAIM.test(m.t))bad.push(k+': afirma una copia local no verificada «'+m.t+'»');
   if(m.local==='ok'&&!['ready','confirmed'].includes(m.remote)&&!CLAIM.test(m.t))bad.push(k+': omite que la copia está en este navegador «'+m.t+'»');
   if(SYNCED.test(m.t)!==(m.remote==='confirmed'))bad.push(k+': «sincronizado» incorrecto');
   if(m.local!=='ok'&&!/(no se pudo guardar|no se puede guardar|no permite guardar)/i.test(m.t))bad.push(k+': no dice que no hay copia local');
   if(m.local!=='ok'&&m.remote!=='confirmed'&&m.a!=='bad')bad.push(k+': falta aviso grave');
   if(m.remote==='failed'&&m.a!=='bad')bad.push(k+': falta aviso de cuenta fallida');
   if(m.remote==='diverged'&&!m.keep)bad.push(k+': falta la elección de versión');
   if(viewer&&m.local==='ok'&&m.remote==='pending'&&m.a!=='warn')bad.push(k+': visor con cambios pendientes sin aviso de no durabilidad');
   if(viewer&&m.local==='ok'&&!['ready','confirmed','off'].includes(m.remote)&&!/puede no conservar/.test(m.t))bad.push(k+': visor sin distinguir escrito de duradero «'+m.t+'»');
   if(m.local==='ok'&&['checking','ready','confirmed'].concat(viewer?[]:['pending']).includes(m.remote)&&m.a)bad.push(k+': aviso innecesario')}
 ok('P-29'+(viewer?'v':''),M.length===21&&!bad.length,'21 combinaciones local × cuenta'+(viewer?' en el VISOR (escrito ≠ duradero; aviso mientras haya pendientes)':'')+': copia local solo si está verificada, «sincronizado» solo si confirmado, aviso donde hace falta'+(bad.length?' · '+bad.join(' | '):''));await s.ctx.close()}
// ===== D2 rev3 · regresiones de la auditoría D2 rev2 =====
const tapP=(p,k)=>p.click('#persist [data-p="'+k+'"]',{timeout:3000}).catch(()=>{});   // tolerante: permite la contraprueba con compilaciones anteriores
const BAD='monfrancais-v1-damaged',DMG=JSON.stringify({state:{status:{},future:{},stats:{topics:{},verbs:{},tags:{},conf:{},ok:0,n:7},hist:'dañado',cards:{},prefs:{slow:false},savedAt:1200}});
// P-30 · (1, D3) la cuarentena de la copia dañada EN LA CUENTA (duradera) falla: nada sobrescribe la cuenta, tampoco al reintentar
const qDoc=c=>{for(const k in c.store)if(k.includes('/quarantine-'))return JSON.parse(c.store[k]).q;return null};
{const ctrl={store:{[DOC]:DMG},failQ:true};const s=await open({viewer:true,db:true,seed:{[KEY]:mkSt(4,1500)}},ctrl);await settle(s.p,2100);
 const c=await S(s.p),bn=await banner(s.p);
 await s.p.goto(s.p.url().replace(/#.*/,'')+'#progreso');await settle(s.p,50);const prog=await s.p.$eval('#view',e=>e.innerText);
 ok('P-30a',c.hold==='damaged'&&c.remote==='failed'&&ctrl.setCalls===0&&ctrl.qCalls>=1&&ctrl.store[DOC]===DMG&&!qDoc(ctrl)&&bn&&/bad/.test(bn.cls)&&/dañada/.test(bn.txt)&&/Reintentar/.test(bn.txt)&&!/copia intacta/.test(prog),'cuarentena en la cuenta no verificada: la cuenta no se sobrescribe, aviso grave y Progreso no afirma «copia intacta»');
 await s.p.goto(s.p.url().replace(/#.*/,'')+'#practica');await settle(s.p,50);await answer(s.p,1);await settle(s.p,3000);await s.p.evaluate(()=>window.dispatchEvent(new Event('online')));await s.p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await settle(s.p,20000);
 ok('P-30b',ctrl.setCalls===0&&ctrl.store[DOC]===DMG,'seguir practicando, volver la red o cerrar no escriben en la cuenta bloqueada ('+ctrl.setCalls+' escrituras)');
 const q0=ctrl.qCalls;await tapP(s.p,'retry');await settle(s.p,100);const c1=await S(s.p);
 ok('P-30c',c1.hold==='damaged'&&ctrl.setCalls===0&&ctrl.qCalls>q0&&ctrl.store[DOC]===DMG,'«Reintentar» vuelve a intentar la cuarentena; si falla otra vez, sigue bloqueada y sin escrituras');
 ctrl.failQ=false;await tapP(s.p,'retry');await settle(s.p,300);const c2=await S(s.p),q=qDoc(ctrl);
 ok('P-30d',c2.hold===''&&q&&q.raw===DMG&&q.origin==='remote'&&c2.remote==='confirmed'&&storeN(ctrl)===5,'con la cuarentena verificada en la cuenta (original intacto) se envía la versión local (5) y se confirma');await s.ctx.close()}
// P-31 · (1, D3) control: cuarentena en la cuenta al primer intento; sin progreso local → la reparación se PROPONE y solo se guarda al confirmarla
{const ctrl={store:{[DOC]:DMG}};const s=await open({viewer:true,db:true},ctrl);await settle(s.p,300);const c=await S(s.p),n=await N(s.p),Q=await s.p.evaluate(()=>window.__mf.quarantine());
 ok('P-31a',Q.lock&&Q.lock.origin==='remote'&&Q.lock.durable&&Q.lock.accountQ&&n===7&&ctrl.setCalls===0&&ctrl.store[DOC]===DMG&&qDoc(ctrl).raw===DMG,'original en cuarentena en la cuenta; reparación propuesta en memoria (7) sin escribir nada');
 await s.p.evaluate(()=>window.__mf._q.apply());await settle(s.p,300);const c2=await S(s.p);
 ok('P-31b',c2.remote==='confirmed'&&storeN(ctrl)===7&&!(await s.p.evaluate(()=>window.__mf.quarantine().lock)),'al aplicar la reparación se guarda y se confirma (7); el original sigue en cuarentena');await s.ctx.close()}
// P-32 · (2) divergencia sin copia verificada de la cuenta: «Usar la versión de este dispositivo» queda bloqueado (D3 rev2: fallan la local y la de la cuenta)
{const ctrl={store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,1500))})},failQ:true};const s=await open({viewer:true,db:true,ls:'prefail',seed:{[KEY]:mkSt(4,1500)}},ctrl);await settle(s.p,2100);
 const c=await S(s.p),bn=await banner(s.p),hasKeep=!!(await s.p.$('#persist [data-p="keep"]'));
 const forced=await s.p.evaluate(()=>window.__mf._ps.keep()).catch(()=>'sin keepLocal');await settle(s.p,3000);const c1=await S(s.p);
 ok('P-32a',c.remote==='diverged'&&!c.divCopy&&!hasKeep&&/Reintentar/.test(bn.txt)&&/no se puede sustituir todavía/.test(bn.txt),'sin copia verificada no se ofrece «Usar la versión de este dispositivo»; se ofrece Reintentar');
 ok('P-32b',forced===false&&c1.remote==='diverged'&&ctrl.setCalls===0&&storeN(ctrl)===9,'incluso forzado (keepLocal) no envía nada: la cuenta conserva su versión (9)');
await answer(s.p,1);await settle(s.p,3000);
 ok('P-32c',ctrl.setCalls===0&&storeN(ctrl)===9,'seguir practicando tampoco la sobrescribe');
 await s.p.evaluate(()=>{window.__lsFixed=true});ctrl.failQ=false;await tapP(s.p,'retry');await settle(s.p,50);const c2=await S(s.p),pre=await PRE(s.p);
 await tapP(s.p,'keep');await settle(s.p,200);const c3=await S(s.p);
 ok('P-32d',c2.divCopy&&pre[0].ok&&pre[0].n===9&&c3.remote==='confirmed'&&storeN(ctrl)===5,'con la copia verificada (9 en copias automáticas) ya se puede elegir: se envía la local (5) y se confirma');await s.ctx.close()}
// P-33 · (2) divergencia por cuenta más antigua no confirmada y copia fallida: tampoco se sustituye (D3 rev2: fallan la local y la de la cuenta)
{const ctrl={store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,1000))})},failQ:true};const s=await open({viewer:true,db:true,ls:'prefail',seed:{[KEY]:mkSt(4,1500)}},ctrl);await settle(s.p,2100);
 const c=await S(s.p);const forced=await s.p.evaluate(()=>window.__mf._ps.keep()).catch(()=>'sin keepLocal');await settle(s.p,2000);
 ok('P-33',c.remote==='diverged'&&!c.divCopy&&forced===false&&ctrl.setCalls===0&&storeN(ctrl)===9,'local más nueva pero sin copia verificada de la cuenta: queda en divergencia y no se envía nada');await s.ctx.close()}
// P-34 · (3) visor: aviso visible mientras haya cambios escritos pero no confirmados; escrito ≠ duradero
{const g=gate();const ctrl={gates:[g]};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,1);const a=await S(s.p),bnA=await banner(s.p);
 await settle(s.p,2100);const b=await S(s.p),bnB=await banner(s.p);g.open();await settle(s.p,100);const c=await S(s.p),bnC=await banner(s.p);
 ok('P-34a',a.local==='ok'&&a.written&&!a.durable&&/puede no conservarse/.test(a.text)&&bnA&&/warn/.test(bnA.cls)&&/aún no están confirmados/.test(bnA.txt),'tras practicar en el visor: escrito pero no duradero; aviso visible aunque PS.local=ok');
 ok('P-34b',b.remote==='pending'&&!!bnB&&/aún no están confirmados/.test(bnB.txt),'el aviso sigue mientras el envío está en curso');
 ok('P-34c',c.remote==='confirmed'&&c.durable&&!bnC,'confirmado en la cuenta: duradero y el aviso desaparece');await s.ctx.close()}
{const g=gate();const ctrl={getGate:g,store:{}};const s=await open({viewer:true,db:true,seed:{[KEY]:mkSt(4,1500)}},ctrl);await settle(s.p,50);const c=await S(s.p),bn=await banner(s.p);ctrl.getGate=null;g.open();await settle(s.p,200);
 ok('P-34d',c.remote==='checking'&&!c.durable&&bn&&/aún no están confirmados/.test(bn.txt),'al reabrir en el visor con cambios no confirmados, el aviso aparece ya mientras se comprueba la cuenta');await s.ctx.close()}
// P-35 · (3) cierre durante un envío en el visor, que NO conserva localStorage al reabrir
{const pg=gate();const ctrl={postGate:pg};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,2);await settle(s.p,2100);const bn=await banner(s.p),m=await S(s.p);
 await s.p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await settle(s.p,50);await s.ctx.close();ctrl.postGate=null;
 const s2=await open({viewer:true,db:true},ctrl);await settle(s2.p,200);const c=await S(s2.p),n=await N(s2.p);
 ok('P-35a',!!bn&&/aún no están confirmados/.test(bn.txt)&&!m.durable&&n===2&&c.remote==='confirmed','escritura llegada pero sin confirmar al cerrar (aviso visible): al reabrir sin localStorage se recupera de la cuenta (2)');await s2.ctx.close()}
{const g=gate();const ctrl={gates:[g]};const s=await open({viewer:true,db:true},ctrl);await answer(s.p,2);await settle(s.p,2100);const bn=await banner(s.p),m=await S(s.p);
 await s.ctx.close();const s2=await open({viewer:true,db:true},ctrl);await settle(s2.p,200);const n=await N(s2.p);
 ok('P-35b',!!bn&&/aún no están confirmados/.test(bn.txt)&&!m.durable&&n===0,'escritura que no llegó: el visor sin localStorage no conserva nada (0) — es el riesgo residual documentado y estaba avisado al cerrar');await s2.ctx.close()}
// P-36 · (4) Progreso: nota de guardado dinámica y veraz
{const note=p=>p.evaluate(()=>{location.hash='#progreso';return new Promise(r=>setTimeout(()=>r((document.getElementById('bknote')||{}).textContent||''),30))});
 const s=await open({});await settle(s.p,50);const t1=await note(s.p);await s.ctx.close();
 const s2=await open({ls:'quota'});await answer(s2.p,1);const t2=await note(s2.p);await s2.ctx.close();
 const s3=await open({viewer:true,db:true});await answer(s3.p,1);const t3=await note(s3.p);await settle(s3.p,2200);const t4=await s3.p.$eval('#bknote',e=>e.textContent).catch(()=>'');await s3.ctx.close();
 const s4=await open({viewer:true,db:false});await settle(s4.p,50);const t5=await note(s4.p);await s4.ctx.close();
 ok('P-36a',t1==='Tu progreso se guarda en este navegador. Puedes copiar una copia de seguridad y pegarla en otro dispositivo.','navegador normal: mismo texto que la 1.1.2 («'+t1+'»)');
 ok('P-36b',/no se está guardando/.test(t2)&&!/se guarda en este navegador/.test(t2),'almacenamiento lleno: no afirma guardado («'+t2+'»)');
 ok('P-36c',/Estado del guardado/.test(t3)&&/enviando/.test(t3)&&!/en tu cuenta\./.test(t3)&&/guardado en tu cuenta/.test(t4),'visor con cuenta: «enviando» mientras está pendiente y se actualiza en vivo a «guardado en tu cuenta» al confirmar');
 ok('P-36d',/solo en este navegador, que puede borrarlo al cerrar/.test(t5),'visor sin cuenta: lo dice («'+t5+'»)')}
// P-37 · D3 rev2 (6): en el visor, la copia temporal de este navegador NO basta para sustituir una versión válida distinta
const cDocs=c=>Object.keys(c.store).filter(k=>k.includes('/quarantine-'));
{const ctrl={store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,1500))})},failQ:true};const s=await open({viewer:true,db:true,seed:{[KEY]:mkSt(4,1500)}},ctrl);await settle(s.p,2100);
 const c=await S(s.p),pre=await PRE(s.p),hasKeep=!!(await s.p.$('#persist [data-p="keep"]'));const forced=await s.p.evaluate(()=>window.__mf._ps.keep()).catch(()=>'x');await settle(s.p,2000);
 ok('P-37a',c.remote==='diverged'&&pre[0]&&pre[0].ok&&pre[0].n===9&&!c.divCopy&&!hasKeep&&forced===false&&ctrl.setCalls===0&&storeN(ctrl)===9,'misma hora, copia local verificada pero sin copia en la cuenta: no se ofrece ni se permite sustituir la cuenta (9)');await s.ctx.close()}
{const ctrl={store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,T+86400000))})},failQ:true};const s=await open({viewer:true,db:true,seed:{[KEY]:mkSt(4,1500)}},ctrl);await settle(s.p,300);
 const c=await S(s.p),n=await N(s.p),pre=await PRE(s.p);
 ok('P-37b',n===4&&c.remote==='failed'&&/copia verificada/.test(c.why)&&pre[0]&&pre[0].ok&&pre[0].n===4&&ctrl.setCalls===0,'cuenta más nueva y cambios locales: con solo la copia local no se aplica la cuenta (sigue 4)');await s.ctx.close()}
{const ctrl={store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,1500))})}};const s=await open({viewer:true,db:true,seed:{[KEY]:mkSt(4,1500)}},ctrl);await settle(s.p,2100);
 const c=await S(s.p),d0=cDocs(ctrl);for(const k of d0)delete ctrl.store[k];
 await tapP(s.p,'keep');await settle(s.p,1500);const c2=await S(s.p),d1=cDocs(ctrl),e=d1.length?JSON.parse(ctrl.store[d1[0]]).q:null;
 ok('P-37c',c.divCopy&&d0.length===1&&c2.remote==='confirmed'&&storeN(ctrl)===4&&d1.length===1&&e&&e.origin==='sustituida'&&JSON.parse(e.raw).stats.n===9,'la copia de la cuenta desaparece antes de elegir: se vuelve a comprobar, se rehace (9) y solo entonces se envía la local (4)');await s.ctx.close()}
await (await b0).close();console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);process.exit(fails?1:0)})();
