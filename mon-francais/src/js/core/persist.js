/* ============ persistencia con estado visible (D2 · A-02 · I-01) ============ */
/* Estados:
   PS.local  'ok' (escrito y verificado) · 'fail' (falló la escritura o la verificación) · 'none' (este navegador no permite guardar)
   PS.remote 'off' (no hay copia de cuenta en este entorno) · 'checking' · 'ready' (conectado, nada guardado aún) · 'pending' (cambios sin confirmar)
             'confirmed' (escrito y releído con contenido idéntico) · 'failed' · 'diverged' (la cuenta tiene otra versión con la misma hora: no se envía nada sin que el usuario elija)
   PS.viewer true si la app corre dentro del visor de artifacts: allí localStorage NO es duradero (I-01).
   D2 rev2: la revisión se identifica por el CONTENIDO (representación canónica con claves ordenadas), no por savedAt.
   Nunca se muestra «sincronizado» sin una escritura confirmada por relectura del contenido completo,
   y nunca se afirma que hay copia en este navegador si la escritura local no está verificada.
   D2 rev3: «escrito» (escritura local verificada) no es «duradero» (se conserva tras cerrar): en el visor solo lo es lo confirmado en la cuenta.
   PS.hold='damaged': la copia dañada de la cuenta no se pudo apartar (cuarentena) de forma verificada → nada se escribe en la cuenta. */
const SYNC_KEY='monfrancais-v2-sync';   // D5: la marca del v1 ('monfrancais-v1-sync') no se toca ni se hereda (rev2): v2 se confirma solo con progress-v2   // marca: {pending, confirmed} = huellas de contenido (última versión local anotada · última versión confirmada en la cuenta). No forma parte del estado ni del respaldo
const PS={local:'ok',remote:'off',viewer:!!(window.claude&&typeof window.claude.use==='function'),
  lTries:0,lTimer:null,rTries:0,rTimer:null,rBusy:false,rAgain:false,confirmedHash:'',markOK:true,divCopy:false,divData:null,divNote:'',divEntry:null,qPre:null,hold:'',holdEntry:null,why:'',est:'',open:false};
const RETRY_MS=[2000,4000,8000];   // 3 reintentos con espera creciente; después se detiene y lo dice
/* representación canónica: claves ordenadas, sin depender del orden en que el servidor devuelva los campos */
function canon(v){
  if(Array.isArray(v))return '['+v.map(x=>x===undefined?'null':canon(x)).join(',')+']';
  if(v&&typeof v==='object')return '{'+Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}';
  return JSON.stringify(v)}
function fnv(s,h){for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')}
function canonHash(c){return 'c'+c.length+':'+fnv(c,0x811c9dc5)+fnv(c,0x050c5d1f)}   // longitud + 64 bits: identificador de revisión
function stHash(s){return canonHash(canon(s))}
function syncMark(){try{const m=JSON.parse(localStorage.getItem(SYNC_KEY)||'null');
  return isObj(m)&&typeof m.pending==='string'&&typeof m.confirmed==='string'?m:{pending:'',confirmed:''}}   // marca ausente, dañada o del formato anterior: se desconoce qué se confirmó (todo cuenta como no confirmado)
  catch(e){return{pending:'',confirmed:''}}}
/* marca verificada por relectura; devuelve true/false y lo deja en PS.markOK (si falla se avisa) */
/* 1.3.0-f: la cuenta de la marca (a) solo la fija una marca nueva (sin «a»): confirmar o adoptar con esta cuenta */
function setMark(m){const a=typeof m.a==='string'&&m.a?m.a:(ACCT&&ACCT!=='local'?ACCT:'');
  const txt=JSON.stringify(a?{pending:m.pending||'',confirmed:m.confirmed||'',a}:{pending:m.pending||'',confirmed:m.confirmed||''});let ok=false;
  try{localStorage.setItem(SYNC_KEY,txt);ok=localStorage.getItem(SYNC_KEY)===txt}catch(e){}
  PS.markOK=ok;return ok}
/* escritura local verificada: devuelve true/false y actualiza PS.local */
/* 1.3.0-f: ¿el progreso local es de esta cuenta? La marca guarda la cuenta con la que se sincronizó (a). Sin marca de cuenta (formato anterior) se acepta */
function markSameAcct(){if(!PS.viewer||!ACCT||ACCT==='local')return true;let a='';try{const m=JSON.parse(localStorage.getItem(SYNC_KEY)||'null');a=isObj(m)&&typeof m.a==='string'?m.a:''}catch(e){}return!a||a===ACCT}
/* 1.3.0-f: frase veraz sobre el guardado del último cambio (la usa la explicación de los ejercicios) */
function savedLine(){if(QS.lock||SG.st!=='ok'||PS.local!=='ok')return 'No se pudo guardar tu avance en este navegador: mira el aviso de guardado.';
  if(persistDurable())return 'Tu avance está guardado.';return PS.viewer?'Tu avance está guardado en esta sesión; falta confirmarlo en tu cuenta.':'Tu avance está guardado.'}
function writeLocal(){
  if(SG.st!=='ok'){SG.deferred=true;return false}   // R-08: almacenamiento ambiguo o en comprobación → no se escribe nada (se aplaza, no se pierde)
  if(MIG&&!migCommit()){retryLocal();return false}   // D5: no se escribe v2 hasta completar la migración (copia permanente, diario)
  const txt=JSON.stringify(st);
  try{localStorage.setItem(KEY,txt);if(localStorage.getItem(KEY)!==txt)throw new Error('la escritura no se pudo verificar')}
  catch(e){PS.local=PS.local==='none'?'none':'fail';PS.why=String(e&&e.name==='QuotaExceededError'?'almacenamiento lleno':(e&&e.message)||e).slice(0,80);storageEstimate();return false}
  try{if(localStorage.getItem(MIG_KEY)!==null)localStorage.removeItem(MIG_KEY)}catch(e){}   // D5: un v2 completo y verificado cierra el diario
  witNote(txt,st.savedAt);   // R-08: testigo de la escritura verificada
  PS.local='ok';PS.lTries=0;clearTimeout(PS.lTimer);PS.lTimer=null;return true}
function storageEstimate(){try{if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(x=>{if(x&&x.quota){PS.est='uso '+Math.round((x.usage||0)/1024)+' KB de '+Math.round(x.quota/1048576)+' MB';showPersist()}}).catch(()=>{})}catch(e){}}
function retryLocal(){
  if(PS.local==='ok'||PS.local==='none')return;
  if(PS.lTries>=RETRY_MS.length){showPersist();return}
  clearTimeout(PS.lTimer);PS.lTimer=setTimeout(()=>{PS.lTries++;if(!writeLocal())retryLocal();showPersist()},RETRY_MS[PS.lTries])}
/* copia recuperable VERIFICADA (copias automáticas): se valida con parseBackup antes de guardarla y se relee después.
   Solo si devuelve true se puede sustituir el estado que contiene */
function backupOf(data,note){const b=makeBackup(),d=JSON.parse(JSON.stringify(data));b.data=d;b.summary=summaryOf(d);b.checksum=bkHash(JSON.stringify(d));b.note=note;return b}
function safeCopy(data,note){
  try{const txt=JSON.stringify(backupOf(data,note));const pv=parseBackup(txt);if(pv.errors)return false;
    storePre(txt);const back=localStorage.getItem(PRE_SLOTS[0]);if(back===null)return false;
    const r=parseBackup(back);if(r.errors)return false;
    const a=JSON.parse(JSON.stringify(r.data)),b=JSON.parse(JSON.stringify(data));delete a.savedAt;delete b.savedAt;   // storePre no duplica una copia igual salvo la hora
    return canon(a)===canon(b)}
  catch(e){return false}}
/* D3 rev2: copia DURADERA antes de sustituir una versión válida distinta. Fuera del visor basta la copia automática verificada;
   en el visor (localStorage temporal) hace falta además una copia en la cuenta, verificada con lecturas del servidor */
async function durableCopy(data,note){const okL=safeCopy(data,note);if(!PS.viewer){PS.divEntry=null;return okL}
  const e=qEntry(JSON.stringify(data),'sustituida',note);const ok=await qAccount(e);PS.divEntry=ok?e:null;return ok}
/* sustituye el estado en memoria y lo escribe; devuelve true solo si quedó escrito y verificado en este navegador */
function adoptState(next){st=next;runReset();const okL=writeLocal();   // 1.3.0-f: otra versión del progreso = nueva generación (ni borrador ni posiciones en memoria de la anterior)
 if(!okL)retryLocal();lab=labIn(st.prefs.lab);updSpeed();route();return okL}
/* hay cambios locales que la cuenta no ha confirmado */
function localDirty(){return st.savedAt>0&&stHash(st)!==syncMark().confirmed}
/* anota un cambio local y lo encola para la cuenta. En 'diverged' no se envía nada salvo que el usuario lo elija (force) Y exista copia verificada de la cuenta; con PS.hold, nunca */
function noteChange(force,ms){
  if(QS.lock)return;   // D3: datos dañados sin decidir → no se guarda ni se envía nada
  if(!rdoc&&PS.remote!=='checking')return;   // sin cuenta en este entorno
  const m=syncMark();m.pending=stHash(st);setMark(m);
  if(!rdoc||PS.hold||PS.deciding)return;   // 1.3.0-f: durante la decisión inicial no se programa ningún envío · conexión inicial en curso (remote.js decide al terminar, con este cambio incluido) o cuenta bloqueada
  if(PS.remote==='diverged'&&!(force&&PS.divCopy))return;
  PS.remote='pending';PS.rTries=0;scheduleRemote(ms)}
/* punto único de guardado (sustituye al save() silencioso de la 1.1.2); devuelve true si la escritura local quedó verificada */
function persistNow(){
  if(QS.lock){showPersist();return false}
  if(SG.st!=='ok'){SG.deferred=true;showPersist();return false}   // R-08: ni local ni cuenta mientras el almacenamiento sea ambiguo   // D3: el original dañado no se sobrescribe hasta aplicar la reparación
  const okL=writeLocal();if(!okL)retryLocal();
  noteChange(false,2000);
  showPersist();return okL}
function scheduleRemote(ms){if(!rdoc)return;clearTimeout(PS.rTimer);PS.rTimer=setTimeout(pushRemote,ms)}
/* envío a la cuenta: escribir → releer → comparar el CONTENIDO COMPLETO (canónico). Solo entonces «confirmado».
   Si el estado cambió durante el envío, lo confirmado es la versión enviada y lo nuevo sigue pendiente */
async function pushRemote(){
  if(!rdoc||PS.remote==='diverged'||PS.hold||QS.lock||PS.deciding)return;   // 1.3.0-f: nada sale mientras se decide (reconcile)
  if(PS.remote==='confirmed'&&PS.confirmedHash===stHash(st))return;   // ya confirmado: no se repite la escritura
  if(PS.rBusy){PS.rAgain=true;return}
  if(typeof navigator.onLine==='boolean'&&!navigator.onLine){PS.remote='pending';PS.why='sin conexión: se enviará al volver la red';showPersist();return}   // no gasta intentos
  PS.rBusy=true;
  if(PS.qPre){const e=PS.qPre;if(!(await qAccountCheck(e))){PS.rBusy=false;PS.hold='damaged';PS.holdEntry=e;PS.remote='failed';PS.why='la cuarentena de la copia dañada de tu cuenta no se pudo volver a comprobar; no se sobrescribió';showPersist();return}}   // D3 rev2 · rev3: se revalida en CADA intento y solo se suelta al confirmar la escritura
  const sent=JSON.parse(JSON.stringify(st)),sc=canon(sent),h=canonHash(sc);let okW=false,why='';
  try{
    await rdoc.set({state:sent});
    const snap=await serverGet(rdoc);const back=snap&&snap.exists?snap.data():null;   // D3 rev2: solo cuenta la lectura del servidor
    if(back&&isObj(back.state)&&canon(back.state)===sc)okW=true;else why=snap?'la copia de la cuenta no coincide al releerla':'el servidor no confirmó la escritura (solo caché o escritura pendiente)'}
  catch(e){why=String(e&&(e.code||e.message)||e).slice(0,80)}
  PS.rBusy=false;
  if(okW){PS.qPre=null;const cur=stHash(st),m=syncMark();m.confirmed=h;m.pending=cur;setMark(m);PS.confirmedHash=h;PS.rTries=0;PS.why='';
    PS.remote=cur===h?'confirmed':'pending';if(PS.remote==='pending')scheduleRemote(0)}
  else{PS.why=why;
    if(PS.rTries<RETRY_MS.length){PS.remote='pending';scheduleRemote(RETRY_MS[PS.rTries]);PS.rTries++}
    else PS.remote='failed'}
  if(PS.rAgain){PS.rAgain=false;if(PS.remote==='pending')scheduleRemote(0)}
  showPersist()}
async function retryAll(){PS.lTries=0;PS.rTries=0;
  if(QS.lock){await retryQuarantine();showPersist();return}   // D3: reintentar solo la cuarentena; nunca escribe el progreso
  if(PS.local==='fail'&&!writeLocal())retryLocal();
  if(PS.hold&&rdoc){PS.remote='checking';showPersist();await reconcile(rdoc).catch(e=>{PS.hold=PS.hold||'unread';PS.remote='failed';PS.why=String(e&&(e.code||e.message)||e).slice(0,80)});showPersist();return}   // vuelve a leer y a poner en cuarentena; el bloqueo sigue hasta decidir
  if(PS.remote==='diverged'&&!PS.divCopy&&PS.divData)PS.divCopy=await durableCopy(PS.divData,PS.divNote);if(!PS.markOK&&(rdoc||PS.remote==='checking'))setMark(Object.assign(syncMark(),{pending:stHash(st)}));
  if(rdoc&&PS.remote!=='confirmed'&&PS.remote!=='diverged'){PS.remote='pending';scheduleRemote(0)}showPersist()}
async function keepLocal(){if(!rdoc||PS.remote!=='diverged'||QS.lock)return false;   // el usuario elige la versión de este dispositivo
  if(PS.divCopy&&PS.divEntry&&!(await qAccountCheck(PS.divEntry)))PS.divCopy=false;   // D3 rev2: se vuelve a comprobar justo antes
  if(!PS.divCopy&&PS.divData)PS.divCopy=await durableCopy(PS.divData,PS.divNote);
  if(!PS.divCopy){toast('No se envió nada: antes hace falta una copia verificada de la versión de tu cuenta.');showPersist();return false}
  PS.remote='pending';noteChange(true,0);showPersist();return true}
/* texto de estado (pie): todas las combinaciones local × cuenta. Solo dice «guardado en este navegador» si PS.local==='ok' */
function persistText(){
  if(QS.lock)return 'Tu progreso no se está guardando: revisa los datos dañados.';
  if(SG.st==='empty'||SG.st==='stale')return 'Tu progreso no se está guardando: esta pestaña no ve tu último progreso guardado.';
  const L=PS.local,R=PS.remote,here=PS.viewer?'Escrito en este navegador (puede no conservarse al cerrar)':'Progreso guardado en este navegador';
  if(R==='off'){
    if(L==='none')return 'Tu progreso no se puede guardar en este navegador.';
    if(L==='fail')return 'No se pudo guardar tu progreso en este navegador.';
    return PS.viewer?'Progreso guardado solo en este navegador: puede perderse al cerrar.':'Progreso guardado en este navegador.'}
  if(R==='ready')return 'Conectado con tu cuenta: tu progreso se guardará allí.'+(L==='ok'?'':L==='none'?' Este navegador no permite guardar.':' No se pudo guardar en este navegador.');
  if(L==='ok')switch(R){
    case 'checking':return here+' · comprobando la copia de tu cuenta…';
    case 'pending':return here+' · enviando a tu cuenta…';
    case 'confirmed':return 'Progreso sincronizado con tu cuenta.';
    case 'failed':return 'No se pudo guardar en tu cuenta: tu progreso está solo en este navegador'+(PS.viewer?', que puede no conservarlo al cerrar.':'.');
    case 'diverged':return here+' · tu cuenta tiene otra versión (no se envió nada).';}
  const l=L==='none'?'Este navegador no permite guardar':'No se pudo guardar en este navegador';
  switch(R){
    case 'checking':return l+' · comprobando la copia de tu cuenta…';
    case 'pending':return l+' · enviando a tu cuenta…';
    case 'confirmed':return 'Progreso sincronizado con tu cuenta · '+l.charAt(0).toLowerCase()+l.slice(1)+'.';
    case 'failed':return l+' ni en tu cuenta.';
    case 'diverged':return l+' · tu cuenta tiene otra versión (no se envió nada).';}
  return l+'.'}
function persistAlert(){   // null = nada que avisar
  if(SG.st==='empty'||SG.st==='stale')return sgAlert();   // R-08
  if(QS.lock){const L=QS.lock,dur=qDurable(),alt=!!QS.remoteAlt&&dur,pre=preList().some(x=>x.ok),rp=!!L.repaired;
    return{lvl:'bad',q:true,t:(L.origin==='local'?'Tu progreso guardado':'La copia de tu cuenta')+' tiene datos dañados.',
      d:'Motivo: '+L.why+'. Mientras no decidas, la app funciona pero no guarda nada. '+(dur?'El original está en cuarentena'+(L.accountQ?' en tu cuenta':' en este navegador')+'. '+(rp?'La reparación propuesta cambia '+L.changes.length+' dato(s): revísala antes de aplicarla.':'No se puede reparar por partes sin perder datos, así que no se propone ninguna reparación: puedes descargar el original, empezar de cero (el original se conserva) o usar otra copia.')+(alt?' También puedes usar la copia válida de tu cuenta.':'')+(pre?' O restaurar una copia automática (Progreso → Copia de seguridad).':'')
        :'Todavía no hay una copia duradera del original'+(L.localQ?' (la de este navegador puede no conservarse al cerrar)':'')+', así que no se puede reparar ni sustituir: descarga el original y pulsa «Reintentar».'),
      retry:!dur,apply:dur&&rp,fresh:dur&&!rp,alt}}
  const lf=PS.local==='fail'||PS.local==='none',why=PS.why?'Motivo: '+PS.why+'. ':'',est=PS.est?PS.est+'. ':'';
  if(lf&&(PS.remote==='failed'||PS.remote==='off'))return{lvl:'bad',t:'Tu progreso no se está guardando'+(PS.remote==='failed'?' ni en este navegador ni en tu cuenta':'')+'.',d:why+est+'Exporta una copia de emergencia ahora y no cierres la app.',retry:PS.local==='fail'||PS.remote==='failed'};
  if(lf&&PS.remote!=='confirmed')return{lvl:'bad',t:'No se pudo guardar en este navegador.',d:why+est+'Tu cuenta aún no tiene la última versión: exporta una copia de emergencia.',retry:true,keep:PS.remote==='diverged'&&PS.divCopy};
  if(PS.hold==='unread')return{lvl:'bad',t:'No se pudo leer la copia de tu cuenta.',d:why+'Para no sobrescribirla sin conocerla, no se envía nada. Tu progreso sigue en este dispositivo: pulsa «Reintentar» cuando haya conexión.',retry:true};
  if(PS.hold==='damaged')return{lvl:'bad',t:'La copia de tu cuenta está dañada y no se pudo poner en cuarentena en tu cuenta.',d:why+'Para no perderla, no se envía nada a tu cuenta. Tu progreso sigue en este dispositivo: exporta una copia de emergencia y pulsa «Reintentar».',retry:true};
  if(PS.hold==='foreign')return{lvl:'bad',t:'Este navegador tiene el progreso de otra cuenta.',d:why+'No se envía a tu cuenta ni se mezcla con el tuyo. Exporta una copia de emergencia y pulsa «Reintentar».',retry:true};
  if(PS.remote==='failed')return{lvl:'bad',t:'No se pudo guardar en tu cuenta.',d:why+'Se intentó 4 veces. Tu progreso está solo en este navegador'+(PS.viewer?', que puede no conservarlo al cerrar':'')+'.',retry:true};
  if(PS.remote==='diverged')return{lvl:'warn',t:'Tu cuenta tiene otra versión de tu progreso.',d:'Tiene la misma hora de guardado que la de este dispositivo pero otro contenido. Sigues usando la de este dispositivo y no se envió nada a tu cuenta. '+(PS.divCopy?'La versión de tu cuenta quedó guardada en Progreso → copias automáticas.':'No se pudo guardar una copia verificada de la versión de tu cuenta, así que no se puede sustituir todavía. Pulsa «Reintentar» o exporta una copia de emergencia.'),retry:!PS.divCopy,keep:PS.divCopy};
  if(PS.local==='fail'&&PS.remote==='confirmed')return{lvl:'warn',t:'Tu progreso está en tu cuenta, pero no en este navegador.',d:why+est+'Si se pierde la conexión, los próximos cambios no tendrán copia: exporta una copia de emergencia.',retry:true};
  if(!PS.markOK&&PS.local==='ok'&&(rdoc||PS.remote==='checking')&&PS.remote!=='confirmed')return{lvl:'warn',t:'No se pudo anotar qué cambios faltan por enviar a tu cuenta.',d:'Tu progreso está guardado en este navegador, pero si cierras antes de que se confirme el envío no se garantiza recuperarlo automáticamente. Exporta una copia de emergencia.',retry:true};
  if(PS.viewer&&PS.local==='ok'&&(PS.remote==='pending'||(PS.remote==='checking'&&localDirty())))return{lvl:'warn',t:'Hay cambios que aún no están confirmados en tu cuenta.',d:'Están escritos en este navegador, pero el visor puede no conservarlos al cerrar. Espera a «Progreso sincronizado con tu cuenta» antes de cerrar, o exporta una copia de emergencia.',retry:false};
  if(PS.remote==='off'&&PS.viewer&&rState==='done')return{lvl:'warn',t:'Tu progreso se guarda solo en este navegador.',d:'Aquí no hay copia en tu cuenta y el navegador puede borrarlo al cerrar. Exporta una copia de seguridad con frecuencia.',retry:false};
  return null}
/* nota de Progreso → Copia de seguridad (D2 rev3): dinámica y veraz. En el navegador normal sin incidencias coincide con la 1.1.2 */
function persistNote(){const L=PS.local,R=PS.remote;let t;
  if(R==='off')t=L!=='ok'?'Tu progreso no se está guardando en este navegador: exporta una copia de emergencia':PS.viewer?'Tu progreso se guarda solo en este navegador, que puede borrarlo al cerrar':'Tu progreso se guarda en este navegador';
  else if(R==='confirmed'&&PS.confirmedHash===stHash(st))t=L!=='ok'?'Tu progreso está guardado en tu cuenta, pero no en este navegador':PS.viewer?'Tu progreso está guardado en tu cuenta':'Tu progreso está guardado en este navegador y en tu cuenta';
  else t='Estado del guardado: '+persistText().replace(/[.…]+$/,'');
  return t+'. Puedes copiar una copia de seguridad y pegarla en otro dispositivo.'}
/* duradero tras cerrar: confirmado en la cuenta, o escrito en un navegador normal (fuera del visor) */
function persistDurable(){return(PS.remote==='confirmed'&&PS.confirmedHash===stHash(st))||(!PS.viewer&&PS.local==='ok')}
let rState='idle';   // idle · checking · done (lo actualiza remote.js)
function showPersist(){
  try{setSync(persistText())}catch(e){}
  try{const n=document.getElementById('bknote');if(n)n.textContent=persistNote()}catch(e){}
  const a=persistAlert();let el=document.getElementById('persist');
  if(!a){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='persist';el.setAttribute('role','alert');const v=document.getElementById('view');v.parentNode.insertBefore(el,v)}
  el.className='persist '+a.lvl;
  if(a.sg){el.innerHTML='<p><b></b> <span></span></p><div class="row">'+sgHtml(a)+'</div>';el.querySelector('b').textContent=a.t;el.querySelector('span').textContent=a.d;return}   // R-08
  if(a.q){el.innerHTML='<p><b></b> <span></span></p><div class="row"><button class="btn sm" data-p="qview">'+(QS.open?'Ocultar los cambios':'Ver la reparación propuesta')+'</button>'+(a.apply?'<button class="btn sm" data-p="qapply">Aplicar la reparación</button>':'')+(a.alt?'<button class="btn sm" data-p="qremote">Usar la copia de mi cuenta</button>':'')+'<button class="btn sm" data-p="qexport">Exportar '+(QS.lock.repaired?'la reparación':'el progreso actual')+'</button>'+(a.fresh?'<button class="btn sm" data-p="qfresh">Empezar de cero</button>':'')+'<button class="btn sm" data-p="qorig">Descargar el original</button>'+(a.retry?'<button class="btn sm" data-p="retry">Reintentar</button>':'')+'</div>';
    el.querySelector('b').textContent=a.t;el.querySelector('span').textContent=a.d;
    if(QS.open){const ul=document.createElement('ul');ul.className='qchg';for(const c of QS.lock.changes){const li=document.createElement('li');li.textContent=c.path+': '+c.from+' → '+c.to+' ('+c.act+')';ul.appendChild(li)}
      if(!QS.lock.changes.length){const li=document.createElement('li');li.textContent='Sin cambios en los datos.';ul.appendChild(li)}el.appendChild(ul)}
    return}
  el.innerHTML='<p><b></b> <span></span></p><div class="row"><button class="btn sm" data-p="export">Exportar copia de emergencia</button>'+(a.retry?'<button class="btn sm" data-p="retry">Reintentar</button>':'')+(a.keep?'<button class="btn sm" data-p="keep">Usar la versión de este dispositivo</button>':'')+'</div>'+(PS.open?'<textarea class="ptxt" readonly aria-label="Copia de emergencia"></textarea><button class="btn sm" data-p="copy">Copiar</button>':'');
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
  if(k==='export')emergencyExport();else if(k==='retry')retryAll();else if(k==='keep')keepLocal();
  else if(k==='qview'){QS.open=!QS.open;showPersist()}else if(k==='qapply')qApply();else if(k==='qfresh')qApply(true);else if(k==='qexport')qExportRepair();else if(k==='qorig')qDownloadCurrent();
  else if(k==='qremote'&&QS.useRemote)QS.useRemote();
  else if(k==='copy'){const ta=document.querySelector('#persist .ptxt');try{navigator.clipboard.writeText(ta.value).then(()=>toast('Copiado.'),()=>{ta.select();toast('Selecciona el texto y cópialo.')})}catch(err){ta.select()}}});
/* cierre, desconexión y reapertura: enviar en cuanto se pueda; la marca SYNC_KEY recuerda lo confirmado para la próxima apertura */
function flushPending(){if(rdoc&&PS.remote==='pending'){clearTimeout(PS.rTimer);pushRemote()}}
window.addEventListener('pagehide',flushPending);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushPending()});
window.addEventListener('online',()=>{if(rdoc&&(PS.remote==='pending'||PS.remote==='failed')){PS.rTries=0;PS.remote='pending';scheduleRemote(0);showPersist()}});
window.addEventListener('offline',showPersist);
/* almacenamiento local disponible al arrancar */
(()=>{try{const t='monfrancais-v1-probe';localStorage.setItem(t,'1');const ok=localStorage.getItem(t)==='1';localStorage.removeItem(t);if(!ok)throw 0}catch(e){PS.local='none'}
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}})();
