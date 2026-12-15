/* ============ capacidades opcionales: sincronización y dictado ============ */
/* D2: la conexión con la cuenta pasa por estados visibles (comprobando → confirmado / pendiente / fallido / versiones distintas).
   D2 rev2: las versiones se comparan por CONTENIDO (huella canónica), no por savedAt. La decisión se toma después de leer la cuenta,
   con el estado local de ese momento (incluye lo practicado durante la conexión). Ninguna versión se sustituye sin copia recuperable
   verificada; si la copia no se puede verificar, no se sustituye nada. Con igual hora y distinto contenido no se fusiona (eso es D6):
   se conserva la versión local, se guarda copia de la de la cuenta y no se envía nada hasta que el usuario elija. */
(async()=>{
  try{
    if(!window.claude||typeof window.claude.use!=='function')return;
    rState='checking';PS.remote='checking';showPersist();
    claude.use('dictation').then(d=>{dict=d||null}).catch(()=>{});
    dlP=claude.use('downloads');dlP.catch(()=>{});
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
    if(!db||!user){rState='done';PS.remote='off';showPersist();return}
    const id=await user.id();if(!id){rState='done';PS.remote='off';showPersist();return}
    const ref=db.doc('data/users/'+id+'/progress');
    const snap=await ref.get();rdoc=ref;rState='done';
    const d=snap.exists?snap.data():null,rs=d&&d.state;
    const mk=syncMark(),lh=stHash(st),localDirty=st.savedAt>0&&lh!==mk.confirmed;
    const push=()=>{const m=syncMark();m.pending=stHash(st);setMark(m);PS.remote='pending';PS.rTries=0;scheduleRemote(0)};
    /* sustituye el estado local por el de la cuenta; devuelve true solo si quedó escrito y verificado en este navegador */
    const applyRemote=next=>{
      st=next;const okL=writeLocal();if(!okL)retryLocal();
      lab=Object.assign({pron:'je',verb:'parler',modal:'',tense:'pres',neg:false,q:false,qt:'ec',ci:0},st.prefs.lab||{});updSpeed();route();return okL};
    const confirmedNow=()=>{const h=stHash(st);PS.remote='confirmed';PS.confirmedHash=h;PS.why=PS.local==='ok'?'':PS.why;setMark({pending:h,confirmed:h})};
    if(!isObj(rs)){if(st.savedAt)push();else PS.remote='ready'}   // la cuenta no tiene nada todavía
    else if(validateState(rs).length){   // copia de la cuenta dañada: se guarda intacta antes de nada
      stashDamaged(JSON.stringify(rs),'la copia de tu cuenta tenía datos dañados');
      if(!st.savedAt){const r=repairState(JSON.parse(JSON.stringify(rs)));applyRemote(r.state);push()}   // nada local que proteger: versión reparada, aún no está en la cuenta
      else push()}   // se envía la versión local (válida); la dañada queda en BAD_KEY
    else{
      const rn=Object.assign(S0(),JSON.parse(JSON.stringify(rs))),rh=stHash(rn),rt=isInt(rs.savedAt)?rs.savedAt:0;
      if(rh===lh)confirmedNow();   // la cuenta tiene exactamente esta versión
      else if(!st.savedAt){applyRemote(rn);confirmedNow()}   // nada guardado en este dispositivo
      else if(rt>st.savedAt){   // la cuenta es más nueva
        if(localDirty&&!safeCopy(st,'Cambios de este dispositivo sin sincronizar (sustituidos por la copia más reciente de tu cuenta)')){
          PS.remote='failed';PS.why='no se pudo guardar una copia verificada de los cambios de este dispositivo; no se aplicó la copia de tu cuenta'}
        else{if(localDirty)toast('Se guardó una copia de tus cambios sin sincronizar: Progreso → copias automáticas.');applyRemote(rn);confirmedNow()}}
      else if(rt<st.savedAt){   // este dispositivo es más nuevo
        const remoteDirty=rh!==mk.confirmed;   // la cuenta tiene algo que este dispositivo nunca confirmó: copia antes de sustituirlo
        if(remoteDirty&&!safeCopy(rn,'Versión de tu cuenta (sustituida por la de este dispositivo, más reciente)')){PS.remote='diverged';PS.divCopy=false}
        else push()}
      else{   // misma hora, distinto contenido: no se fusiona ni se sobrescribe ninguna versión
        PS.divCopy=safeCopy(rn,'Versión de tu cuenta con la misma hora y otro contenido (no se aplicó)');PS.remote='diverged';
        const m=syncMark();m.pending=lh;setMark(m)}}
    showPersist();
  }catch(e){rState='done';PS.why=String(e&&(e.code||e.message)||e).slice(0,80);PS.remote=rdoc?'failed':'off';showPersist()}
})();
window.__mf={preList,resetStats,getState:()=>JSON.parse(JSON.stringify(st)),parseBackup,validateState,repairState,makeBackup,bkHash,exportFile,fixO,build,esOf,frAlts,genItem,GENS,checkText,checkConj,checkEs,diagFr,V,TOPICS,deck,randO,save:()=>save(),
  persist:()=>({local:PS.local,remote:PS.remote,viewer:PS.viewer,rTries:PS.rTries,lTries:PS.lTries,why:PS.why,markOK:PS.markOK,divCopy:PS.divCopy,hash:stHash(st),mark:syncMark(),alert:persistAlert(),text:persistText()}),
  _ps:{canon,stHash,set:o=>{Object.assign(PS,o)},text:persistText,alert:persistAlert}};
