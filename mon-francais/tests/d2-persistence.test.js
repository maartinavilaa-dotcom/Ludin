// D2 (1.2.0-b) · capa de persistencia: A-02 (errores visibles, reintentos limitados, exportación de emergencia) e I-01 (durabilidad).
// Escenarios con localStorage y db simulados (solo datos ficticios) y reloj acelerado de Playwright.
// Ejecuta: node tests/d2-persistence.test.js
const path=require('path'),fs=require('fs');const {chromium}=require('playwright');
const FILE=path.resolve(__dirname,'..','index.html');
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const KEY='monfrancais-v1',SYNC='monfrancais-v1-sync',T0=new Date('2026-12-15T10:00:00-05:00');
const SYNCED=/sincronizado/i;
// cfg: viewer (window.claude), db (copia de cuenta), downloads, ls: ok|quota|lie|throw, seed {clave: valor} en localStorage antes de cargar
function init(cfg){return `(()=>{const C=${JSON.stringify(cfg)};
  if(C.seed)for(const[k,v]of Object.entries(C.seed))localStorage.setItem(k,v);
  const set0=Storage.prototype.setItem;
  if(C.ls==='quota')Storage.prototype.setItem=function(k,v){if(k==='monfrancais-v1'&&!window.__lsFixed)throw new DOMException('lleno','QuotaExceededError');return set0.call(this,k,v)};
  if(C.ls==='lie')Storage.prototype.setItem=function(k,v){if(k==='monfrancais-v1'&&!window.__lsFixed)return;return set0.call(this,k,v)};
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
  await ctx.exposeBinding('__dbGet',(_,p)=>p in ctrl.store?ctrl.store[p]:null);
  await ctx.exposeBinding('__dbSet',(_,p,v)=>{ctrl.setCalls++;if(ctrl.failSet>0){ctrl.failSet--;throw new Error('fallo simulado del servidor')}if(ctrl.mismatch)return;ctrl.store[p]=v});
  await ctx.exposeBinding('__dl',(_,f,d)=>{ctrl.dl.push({f,d})});
  await ctx.addInitScript(init(cfg));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+FILE+'#practica');await settle(p,50);return{ctx,p,errs,ctrl}}
async function settle(p,ms){   // avanza el reloj por tramos y deja terminar las escrituras asíncronas entre tramos
  do{const k=Math.min(250,ms);await p.clock.runFor(k);ms-=k;for(let i=0;i<4;i++)await new Promise(r=>setTimeout(r,8))}while(ms>0)}
async function answer(p,k=1){for(let i=0;i<k;i++){if(!await p.$('#exin')){await p.click('#view button[data-mode="conj"]');await settle(p,10)}
  await p.fill('#exin','ficticio');await p.click('#view button[data-x="check"]');await settle(p,10);const nx=await p.$('#view button[data-x="next"]');if(nx){await nx.click();await settle(p,10)}}}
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
 ok('P-10',st.local==='fail'&&st.remote==='confirmed'&&SYNCED.test(st.text),'local lleno y cuenta confirmada: «sincronizado» (confirmado por relectura)');await s.ctx.close()}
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
 const mk=JSON.parse(ls[SYNC]);ok('P-14b',mk.pending>mk.confirmed,'cerrada sin conexión: la marca de pendiente queda guardada');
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
await (await b0).close();console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);process.exit(fails?1:0)})();
