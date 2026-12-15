/* ============ capacidades opcionales: sincronización y dictado ============ */
(async()=>{
  try{
    if(!window.claude||typeof window.claude.use!=='function')return;
    claude.use('dictation').then(d=>{dict=d||null}).catch(()=>{});
    dlP=claude.use('downloads');dlP.catch(()=>{});
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;
    const id=await user.id();if(!id)return;
    const ref=db.doc('data/users/'+id+'/progress');
    const snap=await ref.get();rdoc=ref;
    const d=snap.exists?snap.data():null;
    const rs=d&&d.state,rOK=isObj(rs)&&!validateState(rs).length,rNew=isObj(rs)&&(isInt(rs.savedAt)?rs.savedAt:0)>(st.savedAt||0);
    if(rNew&&!rOK&&isObj(rs)&&!st.savedAt){const r=repairState(JSON.parse(JSON.stringify(rs)));stashDamaged(JSON.stringify(rs),'la copia de tu cuenta tenía datos dañados: '+(r.notes.join(', ')||'valores no válidos'));st=r.state;try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}lab=Object.assign({pron:'je',verb:'parler',modal:'',tense:'pres',neg:false,q:false,qt:'ec',ci:0},st.prefs.lab||{});updSpeed();route()}
    else if(rNew&&rOK){st=Object.assign(S0(),JSON.parse(JSON.stringify(d.state)));try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}lab=Object.assign({pron:'je',verb:'parler',modal:'',tense:'pres',neg:false,q:false,qt:'ec',ci:0},st.prefs.lab||{});updSpeed();route()}
    else if(st.savedAt)pushRemote();
    setSync('Progreso sincronizado con tu cuenta.');
  }catch(e){rdoc=null}
})();
window.__mf={preList,resetStats,getState:()=>JSON.parse(JSON.stringify(st)),parseBackup,validateState,repairState,makeBackup,bkHash,exportFile,fixO,build,esOf,frAlts,genItem,GENS,checkText,checkConj,checkEs,diagFr,V,TOPICS,deck,randO};