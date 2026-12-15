/* ============ capacidades opcionales: sincronización y dictado ============ */
/* D2: la conexión con la cuenta pasa por estados visibles (comprobando → confirmado / pendiente / fallido).
   Al reabrir, si este dispositivo tiene cambios sin confirmar y la cuenta trae una versión más nueva,
   se guarda primero una copia automática de los cambios locales (nunca se descartan en silencio). */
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
    const d=snap.exists?snap.data():null;
    const rs=d&&d.state,rOK=isObj(rs)&&!validateState(rs).length,rNew=isObj(rs)&&(isInt(rs.savedAt)?rs.savedAt:0)>(st.savedAt||0);
    const mk=syncMark(),localPending=st.savedAt>0&&mk.pending===st.savedAt&&mk.confirmed<st.savedAt;
    const applyRemote=next=>{
      if(localPending){   // cambios de este dispositivo que nunca llegaron a la cuenta: copia recuperable antes de sustituirlos
        try{storePre(JSON.stringify(Object.assign(makeBackup(),{note:'Cambios de este dispositivo sin sincronizar (sustituidos por la copia más reciente de tu cuenta)'})));toast('Se guardó una copia de tus cambios sin sincronizar: Progreso → copias automáticas.')}
        catch(e){PS.remote='failed';PS.why='no se pudo guardar la copia de los cambios locales; no se aplicó la copia de la cuenta';showPersist();return false}}
      st=next;writeLocal();setMark({pending:st.savedAt,confirmed:st.savedAt});
      lab=Object.assign({pron:'je',verb:'parler',modal:'',tense:'pres',neg:false,q:false,qt:'ec',ci:0},st.prefs.lab||{});updSpeed();route();return true};
    if(rNew&&!rOK&&isObj(rs)&&!st.savedAt){const r=repairState(JSON.parse(JSON.stringify(rs)));stashDamaged(JSON.stringify(rs),'la copia de tu cuenta tenía datos dañados: '+(r.notes.join(', ')||'valores no válidos'));
      if(applyRemote(r.state)){PS.remote='pending';scheduleRemote(0)}}   // la versión reparada aún no está en la cuenta
    else if(rNew&&rOK){if(applyRemote(Object.assign(S0(),JSON.parse(JSON.stringify(d.state))))){PS.remote='confirmed';PS.confirmedAt=st.savedAt}}
    else if(rOK&&rs.savedAt===st.savedAt&&st.savedAt>0){PS.remote='confirmed';PS.confirmedAt=st.savedAt;setMark({pending:st.savedAt,confirmed:st.savedAt})}   // la cuenta ya tiene exactamente esta versión
    else if(st.savedAt){const m=syncMark();m.pending=st.savedAt;setMark(m);PS.remote='pending';scheduleRemote(0)}
    else PS.remote='ready';   // nada guardado todavía: conectado, sin nada que confirmar
    showPersist();
  }catch(e){rState='done';PS.why=String(e&&(e.code||e.message)||e).slice(0,80);PS.remote=rdoc?'failed':'off';showPersist()}
})();
window.__mf={preList,resetStats,getState:()=>JSON.parse(JSON.stringify(st)),parseBackup,validateState,repairState,makeBackup,bkHash,exportFile,fixO,build,esOf,frAlts,genItem,GENS,checkText,checkConj,checkEs,diagFr,V,TOPICS,deck,randO,save:()=>save(),persist:()=>({local:PS.local,remote:PS.remote,viewer:PS.viewer,rTries:PS.rTries,lTries:PS.lTries,why:PS.why,mark:syncMark(),alert:persistAlert(),text:persistText()})};
