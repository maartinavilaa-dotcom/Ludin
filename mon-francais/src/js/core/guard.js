/* ============ R-08 · testigo y compuerta de almacenamiento ============ */
/* Diagnóstico (tests/r08-diagnosis.js): en Chromium, un documento abierto desde file:// puede quedar ligado a un área de localStorage
   VACÍA aunque el progreso exista (también con una página en blanco; el navegador tampoco lo ve desde fuera). No se recupera dentro del
   mismo documento: hace falta otro documento (recargar). IndexedDB y sessionStorage no se ven afectados; con http(s) no se reproduce.
   Una lectura vacía no distingue «primer uso» de «lectura transitoriamente vacía». Por eso, fuera del visor:
   · TESTIGO: tras cada escritura verificada del progreso se anota en IndexedDB {savedAt, huella} (sin datos personales: solo la hora y la huella).
   · COMPUERTA (SG): al arrancar se compara el progreso leído con el testigo.
       sin testigo → primer uso (o datos del sitio borrados): normal.
       progreso ausente y testigo con savedAt>0 → 'empty' (ambiguo).
       progreso más antiguo que el testigo, o misma hora con otra huella → 'stale' (ambiguo).
     Mientras no está 'ok' no se escribe, inicializa, migra, reinicia ni restaura nada; el aviso ofrece volver a comprobar, recargar
     o seguir con lo que muestra la pestaña (confirmación explícita en dos pasos). Lo practicado se conserva en memoria y se guarda
     si la compuerta se abre.
   · 'checking' (unos milisegundos): las escrituras se aplazan y se hacen al abrirse; no se pierden.
   · IndexedDB no disponible o sin respuesta en WIT_MS → se trabaja como antes ('ok' sin verificar: SG.unverified). Limitación documentada.
   En el visor de artifacts (localStorage no duradero, manda la cuenta) no hay testigo ni compuerta: allí rige BOOT.empty (remote.js). */
const WIT_DB='monfrancais-witness',WIT_MS=1500;
const SG={st:'checking',why:'',unverified:false,deferred:false,forced:false,confirm:false,w:null,seen:0,checks:0,done:0,log:[]};
const BOOT={viewer:!!(window.claude&&typeof window.claude.use==='function'),empty:false};
try{BOOT.empty=localStorage.getItem(KEY)===null&&localStorage.getItem(KEY1)===null}catch(e){BOOT.empty=true}   // arranque sin progreso local (visor: no se envía a la cuenta lo practicado sobre esta base sin antes leerla)
if(BOOT.viewer)SG.st='ok';
function sgLog(ev){SG.log.push({t:Date.now(),ev});if(SG.log.length>40)SG.log.shift()}
/* una operación de IndexedDB con plazo; nunca lanza: devuelve {v} o {err}. La conexión se cierra al terminar (no bloquea borrados) */
function witReq(mode,fn){return new Promise(res=>{let done=false,t=0;const fin=x=>{if(done)return;done=true;clearTimeout(t);res(x)};
  t=setTimeout(()=>fin({err:'IndexedDB no respondió'}),WIT_MS);
  try{const o=indexedDB.open(WIT_DB,1);
    o.onupgradeneeded=()=>{try{o.result.createObjectStore('w')}catch(e){}};
    o.onerror=()=>fin({err:'IndexedDB no se pudo abrir'});o.onblocked=()=>fin({err:'IndexedDB bloqueado'});
    o.onsuccess=()=>{const db=o.result;db.onversionchange=()=>db.close();
      try{const tx=db.transaction('w',mode),r=fn(tx.objectStore('w'));tx.oncomplete=()=>{db.close();fin({v:r?r.result:undefined})};tx.onerror=tx.onabort=()=>{db.close();fin({err:'IndexedDB: transacción fallida'})}}
      catch(e){try{db.close()}catch(_){}fin({err:'IndexedDB: '+String(e&&e.message||e).slice(0,60)})}}}
  catch(e){fin({err:'IndexedDB no disponible'})}})}
const witRead=()=>witReq('readonly',s=>s.get('w'));
let witQ=Promise.resolve();
/* anota el testigo tras una escritura VERIFICADA del progreso (en orden; la última gana) */
function witNote(txt,savedAt){if(BOOT.viewer||SG.st!=='ok')return witQ;const rec={savedAt:savedAt||0,h:canonHash(txt),at:Date.now()};SG.w=rec;
  witQ=witQ.then(()=>witReq('readwrite',s=>s.put(rec,'w'))).then(r=>{if(r.err){SG.unverified=true;SG.why=r.err;sgLog('testigo no escrito: '+r.err)}});return witQ}
const sgWait=[];
function sgWhenOk(f){if(SG.st==='ok')f();else sgWait.push(f)}
function sgOpen(why){SG.st='ok';SG.confirm=false;sgLog('abierta: '+why);
  if(SG.deferred){SG.deferred=false;persistNow()}   // lo aplazado (o practicado mientras estaba cerrada, si el usuario eligió seguir) se guarda ahora
  else if(!BOOT.viewer&&!SG.unverified&&!QS.lock){let raw=null;try{raw=localStorage.getItem(KEY)}catch(e){}   // testigo ausente o atrasado (versión anterior de la app, escritura del testigo perdida): se pone al día
    if(raw!==null&&(!SG.w||(st.savedAt||0)>SG.w.savedAt))witNote(raw,st.savedAt)}
  while(sgWait.length)try{sgWait.shift()()}catch(e){}
  showPersist()}
/* comprobación (al arrancar y con «Volver a comprobar»). Solo lectura: no escribe nada salvo el testigo al abrirse */
async function sgCheck(re){if(BOOT.viewer)return;SG.checks++;try{await sgCheck0(re)}finally{SG.done++}}
async function sgCheck0(re){
  const r=await witRead();
  if(r.err){SG.unverified=true;SG.why=r.err;return sgOpen('sin testigo verificable ('+r.err+')')}
  const w=r.v&&typeof r.v==='object'&&r.v.savedAt>0?r.v:null;SG.w=w;
  if(QS.lock)return sgOpen('datos dañados: decide la cuarentena');   // el progreso existe (dañado): la cuarentena ya protege el original
  let raw=null,err='';try{raw=localStorage.getItem(KEY)}catch(e){err=String(e&&e.message||e)}
  if(re&&raw!==null&&(SG.st==='empty'||SG.st==='stale')){let sa=0;try{sa=JSON.parse(raw).savedAt||0}catch(e){}
    if(SG.st==='empty'||sa>SG.seen){SG.deferred=false;st=load();lab=labIn(st.prefs.lab);try{updSpeed()}catch(e){}route();sgLog('relectura: el progreso guardado vuelve a ser visible')}}   // lo practicado sobre la vista ambigua no se fusiona (eso sería D6): se descarta, como anunciaba el aviso   // la pestaña vuelve a ver el progreso: se carga (sin escribir)
  if(!w)return sgOpen(raw===null?'primer uso':'sin testigo anterior');
  SG.seen=raw===null?0:(st.savedAt||0);
  if(raw===null){SG.st='empty';SG.why=err?'no se pudo leer el almacenamiento ('+err.slice(0,60)+')':'el almacenamiento se lee vacío';sgLog('ambiguo: vacío');return showPersist()}
  const sa=st.savedAt||0;
  if(sa<w.savedAt||(sa===w.savedAt&&canonHash(raw)!==w.h)){SG.st='stale';SG.why='el progreso leído es anterior al último guardado';sgLog('ambiguo: versión anterior');return showPersist()}
  sgOpen('coincide con el testigo')}
const sgReady=BOOT.viewer?Promise.resolve():sgCheck(false);
function sgWhen(t){try{return new Date(t).toLocaleString('es-MX',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}catch(e){return new Date(t).toISOString()}}
function sgMsg(){return SG.st==='checking'?'se está comprobando el almacenamiento de esta pestaña; inténtalo en un momento.':'esta pestaña no ve tu último progreso guardado (aviso de arriba). Tu progreso no cambió.'}
function sgAlert(){const w=SG.w,when=w?sgWhen(w.savedAt):'';
  if(SG.confirm)return{lvl:'bad',sg:'confirm',t:'¿Seguir con lo que muestra esta pestaña?',d:'Lo que se guarde desde aquí sustituirá la versión del '+when+', que esta pestaña no puede leer ni copiar. Antes, recarga o cierra y vuelve a abrir la app; si tienes una copia de seguridad, podrás restaurarla después.'};
  if(SG.st==='empty')return{lvl:'bad',sg:'ask',t:'Esta pestaña no ve tu progreso guardado.',d:'Este navegador guardó tu progreso el '+when+', pero esta pestaña lee el almacenamiento vacío. Para no sustituirlo, no se guarda, reinicia ni restaura nada. Recarga la página; si sigue igual, cierra la pestaña y vuelve a abrir la app. Lo que practiques ahora no se guardará.'};
  return{lvl:'bad',sg:'ask',t:'Esta pestaña muestra una versión anterior de tu progreso.',d:'La última versión se guardó el '+when+(SG.seen?'; esta pestaña ve la del '+sgWhen(SG.seen):'')+'. Para no sustituirla, no se guarda, reinicia ni restaura nada. Recarga la página; si sigue igual, cierra la pestaña y vuelve a abrir la app.'}}
function sgHtml(a){return a.sg==='confirm'?'<button class="btn sm" data-p="sgforce2">Sí, seguir con esta pestaña</button><button class="btn sm" data-p="sgcancel">Cancelar</button>'
  :'<button class="btn sm" data-p="sgreload">Recargar</button><button class="btn sm" data-p="sgcheck">Volver a comprobar</button><button class="btn sm" data-p="sgforce">Seguir con lo que muestra esta pestaña</button>'}
document.addEventListener('click',e=>{const b=e.target.closest('#persist [data-p^="sg"]');if(!b)return;const k=b.dataset.p;
  if(k==='sgreload')location.reload();
  else if(k==='sgcheck'){sgCheck(true).then(()=>toast(SG.st==='ok'?'Tu progreso vuelve a estar visible.':'Sigue igual: recarga o vuelve a abrir la app.'))}
  else if(k==='sgforce'){SG.confirm=true;showPersist()}
  else if(k==='sgcancel'){SG.confirm=false;showPersist()}
  else if(k==='sgforce2'&&(SG.st==='empty'||SG.st==='stale')){SG.forced=true;sgOpen('el usuario eligió seguir con esta pestaña');toast('Se guarda lo que muestra esta pestaña.')}});
