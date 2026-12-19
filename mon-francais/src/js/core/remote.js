/* ============ capacidades opcionales: sincronización y dictado ============ */
/* D2: la conexión con la cuenta pasa por estados visibles (comprobando → confirmado / pendiente / fallido / versiones distintas).
   D2 rev2: las versiones se comparan por CONTENIDO (huella canónica), no por savedAt. La decisión se toma después de leer la cuenta,
   con el estado local de ese momento (incluye lo practicado durante la conexión). Ninguna versión se sustituye sin copia recuperable
   verificada; si la copia no se puede verificar, no se sustituye nada. Con igual hora y distinto contenido no se fusiona (eso es D6):
   se conserva la versión local, se guarda copia de la de la cuenta y no se envía nada hasta que el usuario elija.
   D3: un documento de la cuenta que existe con estado ausente, nulo o no válido es una copia DAÑADA: se pone en cuarentena en la cuenta
   (duradera, verificada) antes de sobrescribirla; si no se puede, la cuenta queda bloqueada (también en los reintentos).
   «No encontrado» leído de la caché no cuenta como vacío: se vuelve a leer y, mientras tanto, no se escribe.
   D3 rev2: antes de sustituir una versión válida distinta hace falta una copia DURADERA (durableCopy: en el visor, en la cuenta),
   y la cuarentena de la copia dañada se vuelve a comprobar justo antes de sobrescribirla (PS.qPre en pushRemote).
   reconcile() se puede repetir (Reintentar); mientras PS.hold o QS.lock estén puestos, nada se escribe en la cuenta. */
/* 1.3.0-f: mientras se decide (lectura de la cuenta, copias, adopción) no sale ningún envío programado antes o durante la decisión:
   una operación pendiente del progreso anterior (o de otra cuenta) no puede escribir en la cuenta ni en la sesión que resulte */
async function reconcile(ref){PS.deciding=true;try{return await reconcile0(ref)}finally{PS.deciding=false}}
async function reconcile0(ref){
  const snap=await serverGet(ref);rdoc=ref;rState='done';   // D3 rev3: solo se decide con una lectura del servidor (también «no existe»)
  if(QS.lock&&!QS.lock.accountQ)QS.lock.accountQ=await qAccount(QS.lock.entry);   // original local dañado: cuarentena duradera en la cuenta
  let exists=!!(snap&&snap.exists),d=exists?snap.data():null,fromV1=false;
  const unread=()=>{   // sin lectura confirmada (caché, escritura pendiente o sin metadatos): desconocido, no se decide ni se escribe
    PS.hold='unread';PS.remote='failed';PS.why='no se pudo leer la copia de tu cuenta';
    if((PS.uTries||0)<RETRY_MS.length){const ms=RETRY_MS[PS.uTries||0];PS.uTries=(PS.uTries||0)+1;setTimeout(()=>{if(PS.hold==='unread')reconcile(ref).then(showPersist,()=>{})},ms)}
    showPersist()};
  if(!snap)return unread();
  if(!exists&&QS.v1doc){   // D5: sin documento v2 en la cuenta se lee el de la 1.1.2 (solo lectura: nunca se escribe) y se migra en memoria
    const s1=await serverGet(QS.v1doc);if(!s1)return unread();
    if(s1.exists){const d1=s1.data(),r1=isObj(d1)?d1.state:undefined;exists=true;fromV1=true;d=isObj(r1)&&!validateV1(r1).length?{state:migrateV1(r1)}:d1}}
  PS.uTries=0;
  const rs=isObj(d)?d.state:undefined;
  const damaged=exists&&(!isObj(d)||!isObj(rs)||validateState(rs).length>0);
  const mk=syncMark(),lh=stHash(st),localDirty=st.savedAt>0&&lh!==mk.confirmed,foreign=st.savedAt>0&&!markSameAcct();   // 1.3.0-f: progreso local de otra cuenta
  const push=()=>{PS.hold='';const m=syncMark();m.pending=stHash(st);setMark(m);PS.remote='pending';PS.rTries=0;scheduleRemote(0)};
  const applyRemote=adoptState,runsHere=isObj(st.prefs)&&isObj(st.prefs.runs)?JSON.parse(JSON.stringify(st.prefs.runs)):null;   // B-12: posiciones de ejercicios de esta pestaña   // sustituye el estado local por el de la cuenta; true solo si quedó escrito y verificado aquí
  /* D4+D5 rev2: un documento de la 1.1.2 no confirma nada del formato 2. Si la cuenta solo tiene ese documento (fromV1), lo que coincide o se
     adopta se ENVÍA a progress-v2 y solo cuenta como confirmado tras escribirlo y releerlo del servidor (sendRemote) */
  const confirmedNow=()=>{if(fromV1)return push();const h=stHash(st);PS.hold='';PS.remote='confirmed';PS.confirmedHash=h;PS.why=PS.local==='ok'?'':PS.why;setMark({pending:h,confirmed:h})};
  if(damaged){
    const raw=JSON.stringify(d===undefined?null:d);
    const why=!isObj(d)?'el documento de tu cuenta no es un objeto':!('state' in d)?'el documento de tu cuenta no tiene estado':rs===null?'el estado de tu cuenta es nulo':!isObj(rs)?'el estado de tu cuenta no es un objeto':'la copia de tu cuenta tiene datos no válidos';
    const e=qEntry(raw,'remote',why);const localQ=qLocal(e);   // copia adicional aquí (no basta sola)
    if(!(await qAccount(e))){PS.hold='damaged';PS.holdEntry=e;PS.remote='failed';PS.why='no se pudo poner en cuarentena la copia dañada de tu cuenta; no se sobrescribió';
      if(!QS.lock){const m=syncMark();m.pending=stHash(st);setMark(m)}showPersist();return}
    PS.hold='';PS.why='';
    if(QS.lock){PS.remote='pending';showPersist();return}   // el progreso local también está dañado: primero se decide la reparación local
    if(foreign&&!(await durableCopy(st,'Progreso de otra cuenta que estaba en este navegador (no se envió a esta cuenta)'))){PS.hold='foreign';PS.remote='failed';PS.why='el progreso de este navegador es de otra cuenta y no se pudo guardar una copia verificada; no se envió nada';showPersist();return}
    if(st.savedAt&&!foreign){PS.qPre=e;push()}   // se envía la versión local (válida); la dañada queda en cuarentena en tu cuenta (nunca la de otra cuenta)
    else{const r=repairAny(isObj(rs)?rs:undefined,raw,fromV1);   // nada local que proteger: reparación PROPUESTA, sin guardar hasta confirmar
      QS.lock={origin:'remote',raw,why,hash:e.hash,entry:e,changes:r.changes,repaired:r.state,localQ,accountQ:true};loadIssue=why;
      adoptMem(r.state?JSON.parse(JSON.stringify(r.state)):S0());PS.remote='pending'}
    showPersist();return}
  if(QS.lock){   // progreso local dañado: no se decide en silencio; si la cuenta tiene una copia válida, se ofrece como alternativa
    QS.remoteAlt=exists?Object.assign(S0(),JSON.parse(JSON.stringify(rs))):null;PS.hold='';PS.remote='pending';showPersist();return}
  /* 1.3.0-f: el progreso de este navegador es de OTRA cuenta (marca de sincronización con otra cuenta): nunca se envía a esta ni se mezcla.
     Se guarda una copia verificada y se usa la versión de esta cuenta (o un progreso vacío si aún no tiene); sin copia, no se sustituye ni se envía nada */
  if(foreign){const note='Progreso de otra cuenta que estaba en este navegador (no se envió a esta cuenta)';
    if(await durableCopy(st,note)){toast('Este navegador tenía el progreso de otra cuenta: quedó en Progreso → copias automáticas y no se mezcló con esta.');
      applyRemote(exists?Object.assign(S0(),JSON.parse(JSON.stringify(rs))):S0());if(exists)confirmedNow();else{PS.hold='';PS.remote='ready';setMark({pending:'',confirmed:''})}}
    else{PS.hold='foreign';PS.remote='failed';PS.why='el progreso de este navegador es de otra cuenta y no se pudo guardar una copia verificada; no se envió nada'}
    if(!PS.hold)BOOT.empty=false;showPersist();return}
  if(!exists){PS.hold='';if(st.savedAt)push();else PS.remote='ready'}   // la cuenta no tiene nada todavía
  else{
    const rn=Object.assign(S0(),JSON.parse(JSON.stringify(rs))),rh=stHash(rn),rt=isInt(rs.savedAt)?rs.savedAt:0;
    PS.hold='';
    if(rh===lh)confirmedNow();   // la cuenta tiene exactamente esta versión
    else if(!st.savedAt){applyRemote(rn);confirmedNow()}   // nada guardado en este dispositivo
    else if(BOOT.empty&&rt<=st.savedAt){   // R-08: la pestaña arrancó sin progreso local y se practicó antes de leer la cuenta: lo de la cuenta NUNCA se sustituye por eso (si la cuenta es más nueva, decide la rama siguiente, que ya la adopta con copia)
      const note='Práctica de esta pestaña hecha antes de cargar tu cuenta (no se envió para no sustituir tu progreso)';
      if(await durableCopy(st,note)){toast('Se cargó tu progreso de la cuenta. Lo practicado antes de cargarlo quedó en Progreso → copias automáticas.');applyRemote(rn);confirmedNow();runCarry(runsHere,rn.savedAt)}
      else{PS.remote='diverged';PS.divCopy=false;PS.divData=rn;PS.divNote='Versión de tu cuenta (no se sustituyó: esta pestaña arrancó sin datos)';const m=syncMark();m.pending=lh;setMark(m)}}
    else if(rt>st.savedAt){   // la cuenta es más nueva
      if(localDirty&&!(await durableCopy(st,'Cambios de este dispositivo sin sincronizar (sustituidos por la copia más reciente de tu cuenta)'))){
        PS.remote='failed';PS.why='no se pudo guardar una copia verificada de los cambios de este dispositivo; no se aplicó la copia de tu cuenta'}
      else{if(localDirty)toast('Se guardó una copia de tus cambios sin sincronizar: Progreso → copias automáticas.');applyRemote(rn);confirmedNow();runCarry(runsHere,rn.savedAt)}}
    else if(rt<st.savedAt){   // este dispositivo es más nuevo
      const remoteDirty=rh!==mk.confirmed;   // la cuenta tiene algo que este dispositivo nunca confirmó: copia antes de sustituirlo
      const note='Versión de tu cuenta (sustituida por la de este dispositivo, más reciente)';
      if(remoteDirty&&!(await durableCopy(rn,note))){PS.remote='diverged';PS.divCopy=false;PS.divData=rn;PS.divNote=note}
      else push()}
    else{   // misma hora, distinto contenido: no se fusiona ni se sobrescribe ninguna versión
      PS.divNote='Versión de tu cuenta con la misma hora y otro contenido (no se aplicó)';PS.divData=rn;PS.divCopy=await durableCopy(rn,PS.divNote);PS.remote='diverged';
      const m=syncMark();m.pending=lh;setMark(m)}}
  if(!PS.hold)BOOT.empty=false;   // decidido con una lectura del servidor
  showPersist()}
/* D3: usar la copia válida de la cuenta en lugar de reparar el progreso local dañado (solo con el original en cuarentena duradera) */
QS.useRemote=async()=>{if(!QS.lock||!QS.remoteAlt)return false;const L=QS.lock,next=QS.remoteAlt;
  const x=await qGuarded(()=>{QS.done={why:L.why,n:0,accountQ:L.accountQ};QS.lock=null;QS.remoteAlt=null;QS.open=false;
    adoptState(next);const h=stHash(st);PS.remote='confirmed';PS.confirmedHash=h;setMark({pending:h,confirmed:h});return{ok:true}},'cambió');
  showPersist();toast(x.ok?'Se usa la copia de tu cuenta. El original dañado sigue en cuarentena.':x.msg);return x.ok};
sgWhenOk(()=>{if(MIG&&!migCommit())showPersist()});   // R-08: tras comprobar el almacenamiento · D5: la migración se escribe cuando ya se pueden dibujar todas las vistas
if(QS.lock)showPersist();   // D3: el aviso de datos dañados aparece desde el inicio, también sin cuenta
(async()=>{
  try{
    if(!window.claude||typeof window.claude.use!=='function'){ACCT='local';return}
    rState='checking';PS.remote='checking';showPersist();
    claude.use('dictation').then(d=>{dict=d||null}).catch(()=>{});
    dlP=claude.use('downloads');dlP.catch(()=>{});
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
    if(!db||!user){ACCT='local';draftFlush();rState='done';PS.remote='off';showPersist();return}
    const id=await user.id();if(!id){ACCT='local';rState='done';PS.remote='off';showPersist();return}
    ACCT='u'+runHash(String(id));   // 1.3.0-f: identidad de la cuenta (huella; el id no se guarda en claro) para el borrador y la marca de sincronización
    QS.acct=q=>db.doc('data/users/'+id+'/quarantine-'+q);QS.acctCol=()=>db.collection('data/users/'+id);
    QS.v1doc=db.doc('data/users/'+id+'/progress');   // D5: documento de la 1.1.2, solo lectura
    await reconcile(db.doc('data/users/'+id+'/progress-v2'));qAcctList();draftFlush();
  }catch(e){rState='done';PS.why=String(e&&(e.code||e.message)||e).slice(0,80);PS.remote=rdoc?'failed':'off';showPersist()}
})();
window.__mf={acct:()=>({acct:ACCT,same:markSameAcct(),deciding:!!PS.deciding}),run:{FPPC,runItem,pracRun,pracCur,runsErrors,DRAFT_KEY,bkHash,runGet:(k,n)=>JSON.parse(JSON.stringify(runGet(k,n)))},sg:()=>({st:SG.st,why:SG.why,unverified:SG.unverified,deferred:SG.deferred,forced:SG.forced,confirm:SG.confirm,w:SG.w,checks:SG.checks,done:SG.done,log:SG.log.slice()}),sgReady:()=>sgReady.then(()=>witQ).then(()=>SG.st),witQ:()=>witQ.then(()=>SG.w),boot:()=>Object.assign({},BOOT),catalog,ped:{PH_ALL,PH_AUDIO,ERR_ALL,ERR_CATS,errOfTag,errTally,LESSONS,CLASS_LOG,BLOCK_TYPES,pedAxes,validatePhon,validateErrors,validateLessons,validateCatalogLing,validateSenses,SEM,validateExerciseAudio,TAGS},migrateV1,migrateAny,toV1,legacyCard,legacyOf,validateV1,exportV1:()=>exportV1(),v1Backup,keys:{KEY,KEY1,MIG_KEY,PREMIG_KEY,PRE_KEY},preList,resetStats,getState:()=>JSON.parse(JSON.stringify(st)),parseBackup,validateState,repairMin,makeBackup,bkHash,exportFile,fixO,build,esOf,frAlts,genItem,GENS,checkText,checkConj,checkEs,diagFr,V,TOPICS,deck,randO,save:()=>save(),
  persist:()=>({local:PS.local,remote:PS.remote,viewer:PS.viewer,rTries:PS.rTries,lTries:PS.lTries,why:PS.why,markOK:PS.markOK,divCopy:PS.divCopy,hold:PS.hold,written:PS.local==='ok',durable:persistDurable(),note:persistNote(),hash:stHash(st),mark:syncMark(),alert:persistAlert(),text:persistText()}),
  quarantine:()=>({lock:QS.lock&&{origin:QS.lock.origin,why:QS.lock.why,hash:QS.lock.hash,changes:QS.lock.changes,localQ:QS.lock.localQ,accountQ:QS.lock.accountQ,durable:qDurable(),repaired:!!QS.lock.repaired},remoteAlt:!!QS.remoteAlt,done:QS.done,list:qList(),acct:QS.acctList,issue:loadIssue}),
  _q:{apply:qApply,fresh:()=>qApply(true),useRemote:()=>QS.useRemote&&QS.useRemote(),retry:()=>retryAll(),acctList:qAcctList,recover:qRecover,entry:qGetEntry},
  _ps:{canon,stHash,set:o=>{Object.assign(PS,o)},text:persistText,alert:persistAlert,note:persistNote,keep:keepLocal}};
