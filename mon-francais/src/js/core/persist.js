/* ============ persistencia con estado visible (D2 · A-02 · I-01) ============ */
/* Estados:
   PS.local  'ok' (escrito y verificado) · 'fail' (falló la escritura o la verificación) · 'none' (este navegador no permite guardar)
   PS.remote 'off' (no hay copia de cuenta en este entorno) · 'checking' · 'ready' (conectado, nada guardado aún) · 'pending' (cambios sin confirmar) · 'confirmed' (escrito y releído) · 'failed'
   PS.viewer true si la app corre dentro del visor de artifacts: allí localStorage NO es duradero (I-01).
   Nunca se muestra «sincronizado» sin una escritura confirmada por relectura. */
const SYNC_KEY='monfrancais-v1-sync';   // marca de cambios pendientes: {pending, confirmed} (valores de savedAt). No forma parte del estado ni del respaldo
const PS={local:'ok',remote:'off',viewer:!!(window.claude&&typeof window.claude.use==='function'),
  lTries:0,lTimer:null,rTries:0,rTimer:null,rBusy:false,rAgain:false,confirmedAt:0,why:'',est:'',open:false};
const RETRY_MS=[2000,4000,8000];   // 3 reintentos con espera creciente; después se detiene y lo dice
function syncMark(){try{const m=JSON.parse(localStorage.getItem(SYNC_KEY)||'null');return isObj(m)&&isInt(m.pending)&&isInt(m.confirmed)?m:{pending:0,confirmed:0}}catch(e){return{pending:0,confirmed:0}}}
function setMark(m){try{localStorage.setItem(SYNC_KEY,JSON.stringify(m))}catch(e){}}
/* escritura local verificada: devuelve true/false y actualiza PS.local */
function writeLocal(){
  const txt=JSON.stringify(st);
  try{localStorage.setItem(KEY,txt);if(localStorage.getItem(KEY)!==txt)throw new Error('la escritura no se pudo verificar')}
  catch(e){PS.local=PS.local==='none'?'none':'fail';PS.why=String(e&&e.name==='QuotaExceededError'?'almacenamiento lleno':(e&&e.message)||e).slice(0,80);storageEstimate();return false}
  PS.local='ok';PS.lTries=0;clearTimeout(PS.lTimer);PS.lTimer=null;return true}
function storageEstimate(){try{if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(x=>{if(x&&x.quota){PS.est='uso '+Math.round((x.usage||0)/1024)+' KB de '+Math.round(x.quota/1048576)+' MB';showPersist()}}).catch(()=>{})}catch(e){}}
function retryLocal(){
  if(PS.local==='ok'||PS.local==='none')return;
  if(PS.lTries>=RETRY_MS.length){showPersist();return}
  clearTimeout(PS.lTimer);PS.lTimer=setTimeout(()=>{PS.lTries++;if(!writeLocal())retryLocal();showPersist()},RETRY_MS[PS.lTries])}
/* punto único de guardado (sustituye al save() silencioso de la 1.1.2); devuelve true si la escritura local quedó verificada */
function persistNow(){
  const okL=writeLocal();if(!okL)retryLocal();
  if(rdoc){const m=syncMark();m.pending=st.savedAt;setMark(m);PS.remote='pending';PS.rTries=0;scheduleRemote(2000)}
  showPersist();return okL}
function scheduleRemote(ms){if(!rdoc)return;clearTimeout(PS.rTimer);PS.rTimer=setTimeout(pushRemote,ms)}
/* envío a la cuenta: escribir → releer → comparar savedAt. Solo entonces «confirmado» */
async function pushRemote(){
  if(!rdoc)return;
  if(PS.remote==='confirmed'&&PS.confirmedAt===st.savedAt)return;   // ya confirmado: no se repite la escritura
  if(PS.rBusy){PS.rAgain=true;return}
  if(typeof navigator.onLine==='boolean'&&!navigator.onLine){PS.remote='pending';PS.why='sin conexión: se enviará al volver la red';showPersist();return}   // no gasta intentos
  PS.rBusy=true;const sent=JSON.parse(JSON.stringify(st)),at=sent.savedAt;let okW=false,why='';
  try{
    await rdoc.set({state:sent});
    const snap=await rdoc.get();const back=snap&&snap.exists?snap.data():null;
    if(back&&isObj(back.state)&&back.state.savedAt===at)okW=true;else why='la copia de la cuenta no coincide al releerla'}
  catch(e){why=String(e&&(e.code||e.message)||e).slice(0,80)}
  PS.rBusy=false;
  if(okW){const m=syncMark();m.confirmed=Math.max(m.confirmed,at);setMark(m);PS.confirmedAt=at;PS.rTries=0;PS.why='';
    PS.remote=st.savedAt===at?'confirmed':'pending';if(PS.remote==='pending')scheduleRemote(0)}
  else{PS.why=why;
    if(PS.rTries<RETRY_MS.length){PS.remote='pending';scheduleRemote(RETRY_MS[PS.rTries]);PS.rTries++}
    else PS.remote='failed'}
  if(PS.rAgain){PS.rAgain=false;if(PS.remote!=='failed')scheduleRemote(0)}
  showPersist()}
function retryAll(){PS.lTries=0;PS.rTries=0;if(PS.local==='fail'&&!writeLocal())retryLocal();if(rdoc&&PS.remote!=='confirmed'){PS.remote='pending';scheduleRemote(0)}showPersist()}
/* texto de estado (pie) y aviso (solo cuando hace falta actuar) */
function persistText(){
  if(PS.local==='none'&&!rdoc)return 'Tu progreso no se puede guardar en este navegador.';
  if(PS.local==='fail'&&PS.remote!=='confirmed')return 'No se pudo guardar tu progreso en este navegador.';
  switch(PS.remote){
    case 'checking':return 'Progreso guardado en este navegador · comprobando la copia de tu cuenta…';
    case 'pending':return 'Progreso guardado en este navegador · enviando a tu cuenta…';
    case 'confirmed':return 'Progreso sincronizado con tu cuenta.';
    case 'ready':return 'Conectado con tu cuenta: tu progreso se guardará allí.';
    case 'failed':return 'No se pudo guardar en tu cuenta: tu progreso está solo en este navegador.';
  }
  return PS.viewer?'Progreso guardado solo en este navegador: puede perderse al cerrar.':'Progreso guardado en este navegador.'}
function persistAlert(){   // null = nada que avisar
  const lf=PS.local==='fail'||PS.local==='none';
  if(lf&&(PS.remote==='failed'||PS.remote==='off'))return{lvl:'bad',t:'Tu progreso no se está guardando'+(PS.remote==='failed'?' ni en este navegador ni en tu cuenta':'')+'.',d:(PS.why?'Motivo: '+PS.why+'. ':'')+(PS.est?PS.est+'. ':'')+'Exporta una copia de emergencia ahora y no cierres la app.',retry:PS.local==='fail'||PS.remote==='failed'};
  if(lf&&PS.remote!=='confirmed')return{lvl:'bad',t:'No se pudo guardar en este navegador.',d:(PS.why?'Motivo: '+PS.why+'. ':'')+(PS.est?PS.est+'. ':'')+'Tu cuenta aún no tiene la última versión: exporta una copia de emergencia.',retry:true};
  if(PS.remote==='failed')return{lvl:'bad',t:'No se pudo guardar en tu cuenta.',d:(PS.why?'Motivo: '+PS.why+'. ':'')+'Se intentó 4 veces. Tu progreso está solo en este navegador'+(PS.viewer?', que puede no conservarlo al cerrar':'')+'.',retry:true};
  if(PS.remote==='off'&&PS.viewer&&rState==='done')return{lvl:'warn',t:'Tu progreso se guarda solo en este navegador.',d:'Aquí no hay copia en tu cuenta y el navegador puede borrarlo al cerrar. Exporta una copia de seguridad con frecuencia.',retry:false};
  return null}
let rState='idle';   // idle · checking · done (lo actualiza remote.js)
function showPersist(){
  try{setSync(persistText())}catch(e){}
  const a=persistAlert();let el=document.getElementById('persist');
  if(!a){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='persist';el.setAttribute('role','alert');const v=document.getElementById('view');v.parentNode.insertBefore(el,v)}
  el.className='persist '+a.lvl;
  el.innerHTML='<p><b></b> <span></span></p><div class="row"><button class="btn sm" data-p="export">Exportar copia de emergencia</button>'+(a.retry?'<button class="btn sm" data-p="retry">Reintentar</button>':'')+'</div>'+(PS.open?'<textarea class="ptxt" readonly aria-label="Copia de emergencia"></textarea><button class="btn sm" data-p="copy">Copiar</button>':'');
  el.querySelector('b').textContent=a.t;el.querySelector('span').textContent=a.d;
  if(PS.open){const ta=el.querySelector('.ptxt');ta.value=JSON.stringify(makeBackup(),null,1)}}
/* exportación de emergencia: descarga (capacidad o enlace) y, si no se puede, texto seleccionable con botón Copiar */
async function emergencyExport(){
  const txt=JSON.stringify(makeBackup(),null,1),name='mon-francais-emergencia-'+localDate(new Date())+'.json';
  if(PS.viewer){let dl=null;try{dl=await (dlP||(dlP=claude.use('downloads')))}catch(e){}
    if(dl){try{await dl.save({filename:name,data:txt});toast('Copia de emergencia guardada: '+name);return}catch(e){}}}
  else{try{const u=URL.createObjectURL(new Blob([txt],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Copia de emergencia descargada: '+name);return}catch(e){}}
  PS.open=true;showPersist();const ta=document.querySelector('#persist .ptxt');if(ta){ta.focus();ta.select()}toast('Copia el texto y guárdalo como .json.')}
document.addEventListener('click',e=>{const b=e.target.closest('#persist [data-p]');if(!b)return;const k=b.dataset.p;
  if(k==='export')emergencyExport();else if(k==='retry')retryAll();
  else if(k==='copy'){const ta=document.querySelector('#persist .ptxt');try{navigator.clipboard.writeText(ta.value).then(()=>toast('Copiado.'),()=>{ta.select();toast('Selecciona el texto y cópialo.')})}catch(err){ta.select()}}});
/* cierre, desconexión y reapertura: enviar en cuanto se pueda; la marca SYNC_KEY recuerda lo pendiente para la próxima apertura */
function flushPending(){if(rdoc&&PS.remote==='pending'){clearTimeout(PS.rTimer);pushRemote()}}
window.addEventListener('pagehide',flushPending);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushPending()});
window.addEventListener('online',()=>{if(rdoc&&(PS.remote==='pending'||PS.remote==='failed')){PS.rTries=0;PS.remote='pending';scheduleRemote(0);showPersist()}});
window.addEventListener('offline',showPersist);
/* almacenamiento local disponible al arrancar */
(()=>{try{const t='monfrancais-v1-probe';localStorage.setItem(t,'1');const ok=localStorage.getItem(t)==='1';localStorage.removeItem(t);if(!ok)throw 0}catch(e){PS.local='none'}
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}})();
