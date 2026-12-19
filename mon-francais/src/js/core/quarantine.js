/* ============ D3 (1.2.0-c) · carga estricta y cuarentena no destructiva (A-03) ============ */
/* - Validación estricta (validateState) al cargar el progreso local y al leer la copia de la cuenta.
   - Un original dañado nunca se sobrescribe sin una cuarentena DURADERA y verificada por relectura:
       · en la cuenta (data/users/<id>/quarantine-<huella>), o
       · en este navegador solo si NO es el visor de artifacts (allí localStorage es temporal: no basta).
   - Cuarentena no destructiva: una entrada por contenido (huella); nunca se sustituye una entrada por otro original.
   - Reparación mínima (solo rellena o descarta lo inválido), con la lista de cambios, exportable y aplicada SOLO
     cuando el usuario la confirma. Mientras tanto la app funciona en memoria y no guarda nada (ni aquí ni en la cuenta).
   - Ante cualquier fallo de la cuarentena, incluidos los reintentos, no se sobrescribe nada.
   D3 rev2: toda sustitución destructiva pasa por qGuarded() (re-verifica la cuarentena justo antes); retryQuarantine() vuelve a
   comprobar las copias ya confirmadas y las recupera si desaparecieron o se dañaron; en la cuenta solo cuenta una lectura del
   servidor (ni caché ni escrituras pendientes); sin reparación parcial posible no se propone vaciar nada.
   D3 rev3: reconcile y qGetEntry solo deciden con lecturas del servidor; restaurar, reiniciar, deshacer y recuperar exigen en el
   visor una copia previa DURADERA (en la cuenta o descargada); pushRemote revalida la cuarentena en cada intento hasta confirmar.
   La protección frente a escrituras concurrentes es D6. */
const Q_PREFIX='monfrancais-v1-quarantine-',Q_FORMAT='mon-francais-cuarentena-1';
const IN_VIEWER=!!(window.claude&&typeof window.claude.use==='function');
const QS={lock:null,remoteAlt:null,useRemote:null,acct:null,acctCol:null,acctList:null,gate:null,open:false,done:null};
   // lock: {origin:'local'|'remote', raw, why, hash, entry, changes, repaired, localQ, accountQ}
function qId(h){return String(h).replace(/[^a-z0-9]/gi,'-')}
/* huella de cuarentena. Inyección controlada SOLO para pruebas de colisión (window.__mfQHash); sin ella, canonHash */
const qHash=r=>typeof window.__mfQHash==='function'?String(window.__mfQHash(r)):canonHash(r);
function qEntry(raw,origin,why){return{format:Q_FORMAT,origin,why,at:new Date().toISOString(),hash:qHash(String(raw)),raw:String(raw)}}
/* ¿la entrada guardada es este original? · ¿es otro original íntegro con la misma huella (colisión real: no se toca)? */
const qSame=(x,e)=>isObj(x)&&x.raw===e.raw,qOther=(x,e)=>isObj(x)&&typeof x.raw==='string'&&qHash(x.raw)===e.hash;
/* cuarentena en este navegador, verificada por relectura. Si falta se escribe; si está dañada se aparta intacta (…-danada-<hora>) y se rehace */
function qLocal(e){const k=Q_PREFIX+qId(e.hash);
  try{const prev=localStorage.getItem(k);
    if(prev!==null){let p=null;try{p=JSON.parse(prev)}catch(x){}
      if(qSame(p,e))return true;if(qOther(p,e))return false;
      const a=k+'-danada-'+Date.now();localStorage.setItem(a,prev);if(localStorage.getItem(a)!==prev)return false}
    const t=JSON.stringify(e);localStorage.setItem(k,t);return localStorage.getItem(k)===t}
  catch(err){return false}}
function qLocalCheck(e){try{const t=localStorage.getItem(Q_PREFIX+qId(e.hash));return t!==null&&qSame(JSON.parse(t),e)}catch(err){return false}}
/* lectura confirmada por el servidor: ni caché ni escrituras pendientes. Sin esos metadatos no se puede verificar: no cuenta */
const serverSnap=s=>!!(s&&s.metadata&&s.metadata.fromCache===false&&s.metadata.hasPendingWrites===false);
async function serverGet(ref){for(let i=0;i<3;i++){const s=await ref.get();if(serverSnap(s))return s;await new Promise(r=>setTimeout(r,250*(i+1)))}return null}
/* cuarentena en la cuenta (duradera): igual que la local, comprobada siempre con lecturas del servidor */
async function qAccount(e){if(!QS.acct)return false;
  try{const id=qId(e.hash),ref=QS.acct(id),s0=await serverGet(ref);if(!s0)return false;
    if(s0.exists){const d=s0.data(),x=isObj(d)?d.q:null;if(qSame(x,e))return true;if(qOther(x,e))return false;
      const a=QS.acct(id+'-danada-'+Date.now()),body={damaged:JSON.parse(JSON.stringify(d===undefined?null:d))};
      await a.set(body);const sa=await serverGet(a);if(!sa||!sa.exists||canon(sa.data())!==canon(body))return false}
    await ref.set({q:e});return qAccountCheck(e)}
  catch(err){return false}}
async function qAccountCheck(e){if(!QS.acct)return false;try{const s=await serverGet(QS.acct(qId(e.hash))),d=s&&s.exists?s.data():null;return qSame(isObj(d)?d.q:null,e)}catch(err){return false}}
function qDurable(){const l=QS.lock;return!!l&&(l.accountQ||(l.localQ&&!IN_VIEWER))}
/* vuelve a comprobar TODAS las copias (también las ya confirmadas) y recupera las que faltan o se dañaron */
async function retryQuarantine(){const L=QS.lock;if(!L)return;L.localQ=qLocal(L.entry);L.accountQ=QS.acct?await qAccount(L.entry):false}
/* punto único antes de toda sustitución destructiva. Con datos dañados re-verifica la cuarentena duradera; con pre (restaurar,
   reiniciar, deshacer, recuperar) y en el visor exige además una copia previa DURADERA del estado actual. Si el estado cambia
   mientras tanto, no se hace nada. Después fn se ejecuta de forma síncrona con un pase de un solo uso (QS.gate) */
function qGuarded(fn,verb,pre){const L=QS.lock,needPre=!!pre&&PS.viewer;if(!L&&!needPre)return fn();
  const no=m=>{showPersist();return{ok:false,msg:'No se '+verb+' nada: '+m}},h=stHash(st);
  return(async()=>{
    if(L){await retryQuarantine();if(QS.lock!==L||!qDurable())return no('no hay una copia duradera y comprobada del original dañado. Descárgalo y pulsa «Reintentar» en el aviso.')}
    if(needPre&&!(await prevCopy(pre)))return no('en el visor hace falta antes una copia previa duradera (en tu cuenta o descargada) y no se pudo guardar. Tu progreso no cambió.');
    if(QS.lock!==L||stHash(st)!==h)return no('tu progreso cambió mientras se guardaba la copia. Vuelve a intentarlo.');
    QS.gate={L,pre:needPre};try{return fn()}finally{QS.gate=null}})()}
const qGateOpen=()=>!QS.lock||!!(QS.gate&&QS.gate.L===QS.lock);
const qPreOK=()=>!PS.viewer||!!(QS.gate&&QS.gate.pre);
/* copia previa duradera en el visor: en la cuenta (verificada por el servidor) o, sin cuenta, descargada (la descarga terminó) */
async function prevCopy(origin){const note='Antes de: '+origin;
  if(QS.acct)return qAccount(qEntry(JSON.stringify(st),'previa',note));
  let dl=null;try{dl=await (dlP||(dlP=claude.use('downloads')))}catch(e){}if(!dl)return false;
  try{await dl.save({filename:'mon-francais-copia-previa-'+localDate(new Date())+'.json',data:JSON.stringify(backupOf(st,note),null,1)});toast('Copia previa descargada.');return true}catch(e){return false}}
/* lista de originales en cuarentena en este navegador (incluye la ranura heredada BAD_KEY de la 1.1.x, que no se toca) */
function qList(){const L=[];
  try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith(Q_PREFIX))continue;
      try{const e=JSON.parse(localStorage.getItem(k));L.push({key:k,origin:e.origin,why:e.why,at:e.at,hash:e.hash,size:String(e.raw||'').length})}catch(x){L.push({key:k,origin:'?',why:'entrada dañada (apartada)',at:'',size:0})}}
    const b=localStorage.getItem(BAD_KEY);if(b!==null){let e={};try{e=JSON.parse(b)}catch(x){}L.push({key:BAD_KEY,origin:'local',why:e.why||'',at:e.savedAt?new Date(e.savedAt).toISOString():'',legacy:true,size:String(e.raw||'').length})}}
  catch(err){}
  return L.sort((a,b)=>String(b.at).localeCompare(String(a.at)))}
/* cuarentenas de la cuenta (también tras cerrar el visor, aunque aquí no quede copia local) */
async function qAcctList(){if(!QS.acctCol)return null;
  try{const s=await QS.acctCol().get(),L=[];for(const d of s.docs){if(!d.id.startsWith('quarantine-'))continue;const x=d.data(),e=isObj(x)&&isObj(x.q)?x.q:null;
      L.push({id:d.id,origin:e?e.origin:'?',why:e?e.why:'entrada dañada (apartada)',at:e?e.at:''})}
    QS.acctList=L.sort((a,b)=>String(b.at).localeCompare(String(a.at)))}catch(err){QS.acctList=null}
  if(location.hash==='#progreso')try{renderProgress()}catch(e){}return QS.acctList}
/* rev3: una entrada de la cuenta solo se usa con una lectura del servidor */
async function qGetEntry(src,key){try{if(src==='a'){const s=await serverGet(QS.acct(key.slice(11))),d=s&&s.exists?s.data():null;return isObj(d)?(isObj(d.q)?d.q:d):null}
  const t=localStorage.getItem(key);if(t===null)return null;try{return JSON.parse(t)}catch(x){return{damagedText:t}}}catch(e){return null}}
async function qDownload(src,key){let t=null;if(src==='l'){try{t=localStorage.getItem(key)}catch(x){}}else{const e=await qGetEntry(src,key);if(e)t=JSON.stringify(e,null,1)}   // local: el texto guardado, byte a byte
  if(t!==null)saveText(t,'mon-francais-cuarentena-'+localDate(new Date())+'.json');else toast('No se pudo leer esa entrada.')}
/* recuperar una entrada: si es un progreso válido se restaura; si no, su reparación parcial. Con copia previa (se puede deshacer) */
async function qRecover(src,key){const e=await qGetEntry(src,key);let j=null;try{j=JSON.parse(e.raw)}catch(x){}
  let cand=null,n=0;const v2=isV2(j);   // D5: la entrada puede ser de la 1.1.2 (v1, se migra) o del formato 2
  if(isObj(j)&&!vState(j,v2?2:1).length)cand=Object.assign(S0(),migrateAny(j));else{const r=repairAny(isObj(j)?j:undefined,e&&e.raw,!v2);cand=r.state;n=r.changes.length}
  if(!cand){toast('Esta entrada no se puede recuperar automáticamente: descárgala.');return false}
  const x=await Promise.resolve(restoreData(cand,'cuarentena'));toast(x.ok?'Recuperado'+(n?' con '+n+' dato(s) reparado(s)':'')+'. Puedes deshacerlo.':x.msg);try{renderProgress()}catch(err){}return x.ok}
/* reparación mínima: cada entrada se comprueba con la misma regla que validateState; solo se rellena o descarta lo inválido */
/* D5: reparación del formato que corresponda; la de un v1 se migra después (la lista de cambios es la del v1) */
function repairAny(j,raw,v1){if(!v1)return repairMin(j,raw,validateState);const r=repairMin(j,raw,validateV1);
  if(r.state){const m=migrateV1(r.state);if(validateState(m).length)return{state:null,changes:r.changes.concat([{path:'(todo)',from:'',to:'—',act:'sin reparación automática (no se pudo migrar)'}])};r.state=m}return r}
function repairMin(j,rawForMsg,VS){const VAL=VS||validateState,v2=VAL===validateState;
  const C=[],sh=v=>{if(v===undefined)return '(ausente)';try{return String(JSON.stringify(v)).slice(0,80)}catch(e){return String(v).slice(0,80)}};
  const ch=(path,from,to,act)=>C.push({path,from:sh(from),to:to===undefined?'—':sh(to),act});
  const okIn=o=>!VAL(Object.assign(S0(),o)).length;   // ¿es válida esta pieza dentro de un estado mínimo?
  if(!isObj(j)){ch('(todo)',j===undefined?String(rawForMsg).slice(0,80):j,undefined,'sin reparación automática');return{state:null,changes:C}}   // rev2: nunca se propone vaciar
  const d=JSON.parse(JSON.stringify(j)),D=S0(),act=k=>k?'sustituido':'rellenado';
  for(const k of ['status','future','cards','prefs'])if(!isObj(d[k])){ch(k,d[k],D[k],act(k in d));d[k]=D[k]}
  if(!Array.isArray(d.hist)){ch('hist',d.hist,[],act('hist' in d));d.hist=[]}
  if(!isInt(d.savedAt)){ch('savedAt',d.savedAt,0,act('savedAt' in d));d.savedAt=0}
  if(v2){for(const k of Object.keys(d))if(!V1_FIELDS.includes(k)&&k!=='meta'){ch(k,d[k],undefined,'descartado (campo desconocido)');delete d[k]}
    if(!isObj(d.meta)||VAL(Object.assign(S0(),{meta:d.meta})).length){ch('meta',d.meta,D.meta,act('meta' in d));d.meta=D.meta}
    for(const k of Object.keys(d.cards))if(!CARD_ID.test(k)&&legacyCard(k)&&!(legacyCard(k) in d.cards)){const c=legacyCard(k);ch('cards.'+k,k,c,'id convertido (alias)');d.cards[c]=d.cards[k];delete d.cards[k]}}
  if(!isObj(d.stats)){ch('stats',d.stats,D.stats,act('stats' in d));d.stats=D.stats}
  const S=d.stats;
  for(const g of ['topics','verbs','tags'])if(!isObj(S[g])){ch('stats.'+g,S[g],{},act(g in S));S[g]={}}
  if('conf' in S&&!isObj(S.conf)){ch('stats.conf',S.conf,{},'sustituido');S.conf={}}
  for(const g of ['ok','n'])if(!isInt(S[g])){ch('stats.'+g,S[g],0,act(g in S));S[g]=0}
  for(const g of ['topics','verbs','tags','conf'])if(isObj(S[g]))for(const[k,v]of Object.entries(S[g]))
    if(!okIn({stats:Object.assign(S0().stats,{[g]:{[k]:v}})})){ch('stats.'+g+'.'+k,v,undefined,'descartado');delete S[g][k]}
  for(const g of ['status','future','cards'])for(const[k,v]of Object.entries(d[g]))if(!okIn({[g]:{[k]:v}})){ch(g+'.'+k,v,undefined,'descartado');delete d[g][k]}
  const H=[];d.hist.forEach((h,i)=>{const one=x=>okIn({hist:[x]});
    if(one(h)){H.push(h);return}
    if(isObj(h)){const extra=Object.keys(h).filter(x=>!['d','m','q','ok'].includes(x)),c={};for(const x of ['d','m','q','ok'])if(x in h)c[x]=h[x];
      if(extra.length&&one(c)){ch('hist['+i+'].'+extra.join(','),extra.map(x=>h[x]),undefined,'descartado (campos desconocidos)');H.push(c);return}}
    ch('hist['+i+']',h,undefined,'descartado')});
  if(H.length>150){ch('hist[150…]',H.length+' entradas','150 entradas','recortado');H.length=150}
  d.hist=H;
  const P=d.prefs;
  if('slow' in P&&typeof P.slow!=='boolean'){ch('prefs.slow',P.slow,undefined,'descartado');delete P.slow}
  if('lab' in P){if(!isObj(P.lab)){ch('prefs.lab',P.lab,undefined,'descartado');delete P.lab}
    else for(const[k,v]of Object.entries(P.lab))if(!okIn({prefs:{lab:{[k]:v}}})){ch('prefs.lab.'+k,v,undefined,'descartado');delete P.lab[k]}}
  if('ui' in P){if(!isObj(P.ui)){ch('prefs.ui',P.ui,undefined,'descartado');delete P.ui}
    else for(const[k,v]of Object.entries(P.ui))if(!okIn({prefs:{ui:{[k]:v}}})){ch('prefs.ui.'+k,v,undefined,'descartado');delete P.ui[k]}}
  if('runs' in P){if(!isObj(P.runs)){ch('prefs.runs',P.runs,undefined,'descartado');delete P.runs}   // B-12: una secuencia dañada se descarta sola; el resto del progreso se conserva
    else{for(const[k,v]of Object.entries(P.runs))if(!runForeign(k,v)&&!okIn({prefs:{runs:{[k]:v}}})){ch('prefs.runs.'+k,v,undefined,'descartado');delete P.runs[k]}
      if(runsErrors(P.runs).length){   // 1.3.0-f: por tamaño se descartan solo las secuencias que esta versión interpreta; las de otra versión nunca
        for(const k of Object.keys(P.runs))if(!runForeign(k,P.runs[k])){ch('prefs.runs.'+k,P.runs[k],undefined,'descartado (tamaño)');delete P.runs[k]}
        if(runsErrors(P.runs).length){ch('prefs.runs','(secuencias de una versión más nueva)',undefined,'sin reparación automática: hay secuencias de una versión más nueva que esta versión no puede conservar íntegras. Descarga el original y ábrelo con la versión más nueva');return{state:null,changes:C}}}}}
  if(VAL(d).length){ch('(todo)',j,undefined,'sin reparación automática (no se pudo reparar por partes)');return{state:null,changes:C}}
  return{state:d,changes:C}}
/* carga estricta del progreso local: válido → tal cual (como la 1.1.2); dañado → cuarentena + reparación PROPUESTA en memoria */
function loadStrict(raw,why0,ver){
  let j,why=why0||'';try{j=JSON.parse(raw)}catch(e){why=why||'el progreso guardado no es JSON válido'}
  if(!why&&!isObj(j))why='el progreso guardado no es un objeto';
  if(!why){const E=validateState(j);if(!E.length)return Object.assign(S0(),j);why=E.length+' dato(s) no válido(s): '+E.slice(0,3).join('; ')+(E.length>3?'…':'')}
  const r=repairAny(isObj(j)?j:undefined,raw,ver===1),e=qEntry(raw,'local',why);   // D5: con ver 1 el original es el progreso de la 1.1.2 (no se toca)
  QS.lock={origin:'local',raw,why,hash:e.hash,entry:e,changes:r.changes,repaired:r.state,localQ:qLocal(e),accountQ:false};
  loadIssue=why;
  return r.state?JSON.parse(JSON.stringify(r.state)):S0()}   // sin reparación: en memoria se empieza vacío, sin guardar nada
/* el estado en memoria cambia sin escribir nada (reparación propuesta, aún no confirmada) */
function adoptMem(next){st=next;lab=labIn(st.prefs.lab);updSpeed();route()}
/* aplicar la reparación (o, sin reparación posible, empezar de cero si el usuario lo elige): por qGuarded, como todo lo destructivo */
async function qApply(fresh){const L=QS.lock;if(!L||!L.repaired===!fresh)return false;
  const x=await qGuarded(()=>{QS.lock=null;QS.remoteAlt=null;QS.open=false;QS.done={why:L.why,n:fresh?0:L.changes.length,accountQ:L.accountQ,fresh:!!fresh};runReset();   // 1.3.0-f: nueva generación
    st.savedAt=Date.now();const okL=writeLocal();if(!okL)retryLocal();noteChange(true,0);route();return{ok:true}},'aplicó');
  showPersist();toast(x.ok?(fresh?'Empiezas de cero.':'Reparación aplicada.')+' El original sigue en cuarentena.':x.msg);return x.ok}
function qIssueNote(){const L=QS.lock;
  if(!L)return QS.done?'Se aplicó la reparación; el original sigue en cuarentena'+(QS.done.accountQ?' en tu cuenta.':' en este navegador.'):'Se conservó una copia intacta del original.';
  if(qDurable())return 'El original está en cuarentena'+(L.accountQ?' en tu cuenta':' en este navegador')+'. Mientras no apliques la reparación propuesta (aviso de arriba), no se guarda nada.';
  return L.localQ?'Se guardó una copia del original solo en este navegador, que puede no conservarla al cerrar: descárgala.':'No se pudo guardar una copia del original: descárgalo ahora y no cierres la app.'}
function qDownloadCurrent(){const L=QS.lock;if(L){saveText(JSON.stringify(L.entry,null,1),'mon-francais-original-danado-'+localDate(new Date())+'.json');return}const q=qList();if(q.length)qDownload('l',q[0].key)}
function qExportRepair(){saveText(JSON.stringify(backupOf(st,'Reparación propuesta de datos dañados (sin aplicar)'),null,1),'mon-francais-reparacion-'+localDate(new Date())+'.json')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-qd],[data-qr]');if(!b)return;const[s,...k]=(b.dataset.qd||b.dataset.qr).split(':');(b.dataset.qd?qDownload:qRecover)(s,k.join(':'))});
