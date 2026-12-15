// D2 (1.2.0-b) · capa de persistencia: A-02 (errores visibles, reintentos limitados, exportación de emergencia) e I-01 (durabilidad).
// Escenarios con localStorage y db simulados (solo datos ficticios) y reloj acelerado de Playwright.
// Ejecuta: node tests/d2-persistence.test.js
const path=require('path'),fs=require('fs');const {chromium}=require('playwright');
const FILE=process.env.MF_FILE||path.resolve(__dirname,'..','index.html');   // MF_FILE: ejecutar contra otra compilación (p. ej. la rev1, para mostrar que las regresiones la detectan)
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const KEY='monfrancais-v1',SYNC='monfrancais-v1-sync',T0=new Date('2026-12-15T10:00:00-05:00');
const SYNCED=/sincronizado/i;
// cfg: viewer (window.claude), db (copia de cuenta), downloads, ls: ok|quota|lie|throw, seed {clave: valor} en localStorage antes de cargar
function init(cfg){return `(()=>{const C=${JSON.stringify(cfg)};
  if(C.seed)for(const[k,v]of Object.entries(C.seed))localStorage.setItem(k,v);
  const set0=Storage.prototype.setItem;
  if(C.ls==='quota')Storage.prototype.setItem=function(k,v){if(k==='monfrancais-v1'&&!window.__lsFixed)throw new DOMException('lleno','QuotaExceededError');return set0.call(this,k,v)};
  if(C.ls==='lie')Storage.prototype.setItem=function(k,v){if(k==='monfrancais-v1'&&!window.__lsFixed)return;return set0.call(this,k,v)};
  if(C.ls==='markfail')Storage.prototype.setItem=function(k,v){if(k==='monfrancais-v1-sync')throw new DOMException('lleno','QuotaExceededError');return set0.call(this,k,v)};
  if(C.ls==='prefail')Storage.prototype.setItem=function(k,v){if(k.startsWith('monfrancais-v1-prerestore'))throw new DOMException('lleno','QuotaExceededError');return set0.call(this,k,v)};
  if(C.ls==='throw')Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denegado','SecurityError')}});
  window.__syncLog=[];new MutationObserver(()=>{const s=document.getElementById('sync');if(s)window.__syncLog.push(s.textContent)}).observe(document,{subtree:true,childList:true,characterData:true});
  if(!C.viewer)return;
  window.claude={use:async n=>{
    if(n==='user')return C.db?{id:async()=>'u-ficticio'}:null;
    if(n==='db')return C.db?{doc:p=>({get:async()=>{const v=await window.__dbGet(p);return{exists:v!==null,data:()=>v===null?undefined:JSON.parse(v)}},set:async v=>{await window.__dbSet(p,JSON.stringify(v))}})}:null;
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
  await ctx.exposeBinding('__dbSet',async(_,p,v)=>{ctrl.setCalls++;if(ctrl.failSet>0){ctrl.failSet--;throw new Error('fallo simulado del servidor')}if(ctrl.mismatch)return;
    if(ctrl.gates&&ctrl.gates.length)await ctrl.gates.shift();
    if(ctrl.tamper){const o=JSON.parse(v);o.state.stats.n+=100;v=JSON.stringify(o)}
    if(ctrl.reorder){const o=JSON.parse(v),r={};for(const k of Object.keys(o.state).reverse())r[k]=o.state[k];v=JSON.stringify({state:r})}
    ctrl.store[p]=v;if(ctrl.postGate)await ctrl.postGate});
  await ctx.exposeBinding('__dl',(_,f,d)=>{ctrl.dl.push({f,d})});
  await ctx.addInitScript(init(cfg));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+FILE+'#practica');await settle(p,50);return{ctx,p,errs,ctrl}}
async function settle(p,ms){   // avanza el reloj por tramos y deja terminar las escrituras asíncronas entre tramos
  do{const k=Math.min(250,ms);await p.clock.runFor(k);ms-=k;for(let i=0;i<4;i++)await new Promise(r=>setTimeout(r,8))}while(ms>0)}
async function answer(p,k=1){for(let i=0;i<k;i++){if(!await p.$('#exin')){await p.click('#view button[data-mode="conj"]');await settle(p,10)}
  await p.fill('#exin','ficticio');await p.click('#view button[data-x="check"]');await settle(p,10);const nx=await p.$('#view button[data-x="next"]');if(nx){await nx.click();await settle(p,10)}}}
const gate=()=>{let r;const g=new Promise(x=>{r=x});g.open=r;return g};
const DOC='data/users/u-ficticio/progress',T=T0.getTime();
const mkSt=(n,t,ok=0)=>JSON.stringify({status:{},future:{},stats:{topics:{},verbs:{},tags:{},conf:{},ok,n},hist:[],cards:{},prefs:{slow:false},savedAt:t});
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
 ok('P-03c',c.remote==='confirmed'&&SYNCED.test(c.text)&&c.mark.confirmed===c.mark.pending&&firstPending>=0&&firstSynced>firstPending&&JSON.parse(s.ctrl.store['data/users/u-ficticio/progress']).state.stats.n===n,'confirmado solo después de escribir y releer; la cuenta guarda el mismo recuento');await s.ctx.close()}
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
 const saved=await s.p.evaluate(()=>JSON.parse(localStorage.getItem('monfrancais-v1')).stats.n);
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
 ok('P-14c',c.remote==='confirmed'&&JSON.parse(ctrl.store['data/users/u-ficticio/progress']).state.stats.n===n,'al reabrir, los cambios pendientes se envían y confirman ('+n+' ejercicios en la cuenta)');await s2.ctx.close()}
// P-15 · reabrir con cambios locales sin sincronizar y una versión más nueva en la cuenta: copia recuperable, nunca se descartan
{const mk=(n,t)=>JSON.stringify({status:{},future:{},stats:{topics:{},verbs:{},tags:{},conf:{},ok:0,n},hist:[],cards:{},prefs:{slow:false},savedAt:t});
 const ctrl={store:{'data/users/u-ficticio/progress':JSON.stringify({state:JSON.parse(mk(9,2000))})}};
 const s=await open({viewer:true,db:true,seed:{[KEY]:mk(4,1500),[SYNC]:JSON.stringify({pending:1500,confirmed:1000})}},ctrl);await settle(s.p,50);
 const n=await N(s.p),pre=await s.p.evaluate(()=>window.__mf.preList().map(x=>({ok:x.ok,note:x.note,n:x.sum&&x.sum.exercises})));
 ok('P-15',n===9&&pre.length>=1&&pre[0].ok&&pre[0].n===4&&/sin sincronizar/.test(pre[0].note),'se aplica la versión de la cuenta (9) y los cambios locales sin sincronizar (4) quedan en una copia automática válida');await s.ctx.close()}
// P-16 · reabrir con la cuenta ya al día: confirmado sin escribir
{const st=JSON.stringify({status:{},future:{},stats:{topics:{},verbs:{},tags:{},conf:{},ok:1,n:3},hist:[],cards:{},prefs:{slow:false},savedAt:1700});
 const ctrl={store:{'data/users/u-ficticio/progress':JSON.stringify({state:JSON.parse(st)})}};const s=await open({viewer:true,db:true,seed:{[KEY]:st}},ctrl);await settle(s.p,2100);const c=await S(s.p);
 ok('P-16',c.remote==='confirmed'&&ctrl.setCalls===0,'cuenta al día: confirmado por lectura, sin escrituras');await s.ctx.close()}
// P-17 · formato conservado: el estado y el respaldo no cambian de forma; la marca de sincronización no entra en el respaldo
{const s=await open({viewer:true,db:true});await answer(s.p,2);await settle(s.p,2100);
 const r=await s.p.evaluate(()=>{const st=window.__mf.getState(),b=window.__mf.makeBackup();return{keys:Object.keys(st).sort().join(),v:window.__mf.validateState(st).length,bk:Object.keys(b).sort().join(),app:b.appVersion,sync:JSON.stringify(b).includes('pending')}});
 ok('P-17',r.keys==='cards,future,hist,prefs,savedAt,stats,status'&&r.v===0&&r.app==='1.1.2'&&!r.sync&&r.bk==='app,appVersion,checksum,data,dataVersion,exportedAt,exportedAtLocal,format,schemaVersion,storageKey,summary','estado v1 y respaldo con los mismos campos que la 1.1.2; la marca de sincronización queda fuera');await s.ctx.close()}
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
// P-24 · (H6/H7) edición durante la conexión inicial con una versión MÁS ANTIGUA en la cuenta: copia de la de la cuenta y envío de la local
{const g=gate();const ctrl={getGate:g,store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,1000))})}};const s=await open({viewer:true,db:true},ctrl);
 await answer(s.p,1);ctrl.getGate=null;g.open();await settle(s.p,100);const c=await S(s.p),pre=await PRE(s.p),n=await N(s.p);
 ok('P-24',n===1&&c.remote==='confirmed'&&storeN(ctrl)===1&&pre.length>=1&&pre[0].ok&&pre[0].n===9&&/Versión de tu cuenta/.test(pre[0].note),'la versión de la cuenta (9), nunca confirmada aquí, queda en copia automática válida antes de sustituirla por la local (1)');await s.ctx.close()}
// P-25 · (H2/H6) estados divergentes con IGUAL savedAt: no se fusiona ni se sobrescribe; copia de la cuenta y elección explícita
{const ctrl={store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,1500))})}};const s=await open({viewer:true,db:true,seed:{[KEY]:mkSt(4,1500),[SYNC]:JSON.stringify({pending:'',confirmed:''})}},ctrl);await settle(s.p,2100);
 const c=await S(s.p),bn=await banner(s.p),pre=await PRE(s.p),n=await N(s.p),L=await log(s.p);
 ok('P-25a',c.remote==='diverged'&&n===4&&storeN(ctrl)===9&&ctrl.setCalls===0&&c.divCopy&&pre[0].ok&&pre[0].n===9&&/misma hora/.test(pre[0].note)&&!L.some(t=>SYNCED.test(t))&&bn&&/warn/.test(bn.cls)&&/otra versión/.test(bn.txt),'igual hora y distinto contenido: se conserva la local (4), la de la cuenta (9) queda en copia válida, nada se envía ni se marca «sincronizado»');
 await answer(s.p,1);await settle(s.p,3000);const c2=await S(s.p);
 ok('P-25b',c2.remote==='diverged'&&ctrl.setCalls===0&&storeN(ctrl)===9,'seguir practicando no sobrescribe la cuenta mientras no se elija');
 await s.p.click('#persist [data-p="keep"]',{timeout:3000}).catch(()=>{});await settle(s.p,100);const c3=await S(s.p);
 ok('P-25c',c3.remote==='confirmed'&&storeN(ctrl)===5&&!(await banner(s.p)),'«Usar la versión de este dispositivo»: se envía y confirma (5); la de la cuenta sigue en copias automáticas');await s.ctx.close()}
// P-26 · (H7) la copia recuperable no se puede verificar: no se sustituye nada
{const ctrl={store:{[DOC]:JSON.stringify({state:JSON.parse(mkSt(9,T+86400000))})}};const s=await open({viewer:true,db:true,ls:'prefail',seed:{[KEY]:mkSt(4,1500)}},ctrl);await settle(s.p,100);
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
{const s=await open({});const M=await s.p.evaluate(()=>{const out=[];for(const local of ['ok','fail','none'])for(const remote of ['off','checking','ready','pending','confirmed','failed','diverged']){
   window.__mf._ps.set({local,remote,markOK:true,divCopy:true,why:''});const a=window.__mf._ps.alert();out.push({local,remote,t:window.__mf._ps.text(),a:a&&a.lvl,keep:!!(a&&a.keep),exp:true})}
   window.__mf._ps.set({local:'ok',remote:'off'});return out}).catch(()=>[]);
 const CLAIM=/guardado (solo )?en este navegador|está solo en este navegador/i,bad=[];
 for(const m of M){const k=m.local+'×'+m.remote;
   if(m.local!=='ok'&&CLAIM.test(m.t))bad.push(k+': afirma una copia local no verificada «'+m.t+'»');
   if(m.local==='ok'&&!['ready','confirmed'].includes(m.remote)&&!CLAIM.test(m.t))bad.push(k+': omite que la copia está en este navegador «'+m.t+'»');
   if(SYNCED.test(m.t)!==(m.remote==='confirmed'))bad.push(k+': «sincronizado» incorrecto');
   if(m.local!=='ok'&&!/(no se pudo guardar|no se puede guardar|no permite guardar)/i.test(m.t))bad.push(k+': no dice que no hay copia local');
   if(m.local!=='ok'&&m.remote!=='confirmed'&&m.a!=='bad')bad.push(k+': falta aviso grave');
   if(m.remote==='failed'&&m.a!=='bad')bad.push(k+': falta aviso de cuenta fallida');
   if(m.remote==='diverged'&&!m.keep)bad.push(k+': falta la elección de versión');
   if(m.local==='ok'&&['checking','ready','pending','confirmed'].includes(m.remote)&&m.a)bad.push(k+': aviso innecesario')}
 ok('P-29',M.length===21&&!bad.length,'21 combinaciones local × cuenta: copia local solo si está verificada, «sincronizado» solo si confirmado, aviso donde hace falta'+(bad.length?' · '+bad.join(' | '):''));await s.ctx.close()}
await (await b0).close();console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);process.exit(fails?1:0)})();
