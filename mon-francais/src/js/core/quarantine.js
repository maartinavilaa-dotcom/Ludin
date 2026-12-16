/* ============ D3 (1.2.0-c) · carga estricta y cuarentena no destructiva (A-03) ============ */
/* - Validación estricta (validateState) al cargar el progreso local y al leer la copia de la cuenta.
   - Un original dañado nunca se sobrescribe sin una cuarentena DURADERA y verificada por relectura:
       · en la cuenta (data/users/<id>/quarantine-<huella>), o
       · en este navegador solo si NO es el visor de artifacts (allí localStorage es temporal: no basta).
   - Cuarentena no destructiva: una entrada por contenido (huella); nunca se sustituye una entrada por otro original.
   - Reparación mínima (solo rellena o descarta lo inválido), con la lista de cambios, exportable y aplicada SOLO
     cuando el usuario la confirma. Mientras tanto la app funciona en memoria y no guarda nada (ni aquí ni en la cuenta).
   - Ante cualquier fallo de la cuarentena, incluidos los reintentos, no se sobrescribe nada.
   La protección frente a escrituras concurrentes es D6. */
const Q_PREFIX='monfrancais-v1-quarantine-',Q_FORMAT='mon-francais-cuarentena-1';
const IN_VIEWER=!!(window.claude&&typeof window.claude.use==='function');
const QS={lock:null,remoteAlt:null,useRemote:null,acct:null,open:false,done:null};
   // lock: {origin:'local'|'remote', raw, why, hash, entry, changes, repaired, localQ, accountQ}
function qId(h){return String(h).replace(/[^a-z0-9]/gi,'-')}
function qEntry(raw,origin,why){return{format:Q_FORMAT,origin,why,at:new Date().toISOString(),hash:canonHash(String(raw)),raw:String(raw)}}
/* cuarentena en este navegador, verificada por relectura; nunca sustituye una entrada con otro contenido */
function qLocal(e){const k=Q_PREFIX+qId(e.hash);
  try{const prev=localStorage.getItem(k);
    if(prev!==null){let p=null;try{p=JSON.parse(prev)}catch(x){}return!!p&&p.raw===e.raw}   // ya está (mismo original) · o colisión: no se toca
    localStorage.setItem(k,JSON.stringify(e));const back=JSON.parse(localStorage.getItem(k));return!!back&&back.raw===e.raw}
  catch(err){return false}}
function qLocalCheck(e){try{const t=localStorage.getItem(Q_PREFIX+qId(e.hash));return t!==null&&JSON.parse(t).raw===e.raw}catch(err){return false}}
/* cuarentena en la cuenta (duradera), verificada por relectura; nunca sustituye un documento con otro contenido */
async function qAccount(e){if(!QS.acct)return false;
  try{const ref=QS.acct(qId(e.hash)),s0=await ref.get();
    if(s0&&s0.exists){const d=s0.data();return!!(d&&isObj(d.q)&&d.q.raw===e.raw)}
    await ref.set({q:e});const s=await ref.get(),d=s&&s.exists?s.data():null;return!!(d&&isObj(d.q)&&d.q.raw===e.raw)}
  catch(err){return false}}
async function qAccountCheck(e){if(!QS.acct)return false;try{const s=await QS.acct(qId(e.hash)).get(),d=s&&s.exists?s.data():null;return!!(d&&isObj(d.q)&&d.q.raw===e.raw)}catch(err){return false}}
function qDurable(){const l=QS.lock;return!!l&&(l.accountQ||(l.localQ&&!IN_VIEWER))}
async function retryQuarantine(){const L=QS.lock;if(!L)return;if(!L.localQ)L.localQ=qLocal(L.entry);if(!L.accountQ&&QS.acct)L.accountQ=await qAccount(L.entry)}
/* lista de originales en cuarentena en este navegador (incluye la ranura heredada BAD_KEY de la 1.1.x, que no se toca) */
function qList(){const L=[];
  try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith(Q_PREFIX))continue;
      try{const e=JSON.parse(localStorage.getItem(k));L.push({key:k,origin:e.origin,why:e.why,at:e.at,hash:e.hash,size:String(e.raw||'').length})}catch(x){L.push({key:k,origin:'?',why:'entrada ilegible',at:'',size:0})}}
    const b=localStorage.getItem(BAD_KEY);if(b!==null){let e={};try{e=JSON.parse(b)}catch(x){}L.push({key:BAD_KEY,origin:'local',why:e.why||'',at:e.savedAt?new Date(e.savedAt).toISOString():'',legacy:true,size:String(e.raw||'').length})}}
  catch(err){}
  return L.sort((a,b)=>String(b.at).localeCompare(String(a.at)))}
/* reparación mínima: cada entrada se comprueba con la misma regla que validateState; solo se rellena o descarta lo inválido */
function repairMin(j,rawForMsg){
  const C=[],sh=v=>{if(v===undefined)return '(ausente)';try{return String(JSON.stringify(v)).slice(0,80)}catch(e){return String(v).slice(0,80)}};
  const ch=(path,from,to,act)=>C.push({path,from:sh(from),to:to===undefined?'—':sh(to),act});
  const okIn=o=>!validateState(Object.assign(S0(),o)).length;   // ¿es válida esta pieza dentro de un estado mínimo?
  if(!isObj(j)){ch('(todo)',j===undefined?String(rawForMsg).slice(0,80):j,'progreso vacío','sustituido');return{state:S0(),changes:C}}
  const d=JSON.parse(JSON.stringify(j)),D=S0(),act=k=>k?'sustituido':'rellenado';
  for(const k of ['status','future','cards','prefs'])if(!isObj(d[k])){ch(k,d[k],D[k],act(k in d));d[k]=D[k]}
  if(!Array.isArray(d.hist)){ch('hist',d.hist,[],act('hist' in d));d.hist=[]}
  if(!isInt(d.savedAt)){ch('savedAt',d.savedAt,0,act('savedAt' in d));d.savedAt=0}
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
  if(validateState(d).length){ch('(todo)',j,'progreso vacío','sustituido (no se pudo reparar por partes)');return{state:S0(),changes:C}}
  return{state:d,changes:C}}
/* carga estricta del progreso local: válido → tal cual (como la 1.1.2); dañado → cuarentena + reparación PROPUESTA en memoria */
function loadStrict(raw){
  let j,why='';try{j=JSON.parse(raw)}catch(e){why='el progreso guardado no es JSON válido'}
  if(!why&&!isObj(j))why='el progreso guardado no es un objeto';
  if(!why){const E=validateState(j);if(!E.length)return Object.assign(S0(),j);why=E.length+' dato(s) no válido(s): '+E.slice(0,3).join('; ')+(E.length>3?'…':'')}
  const r=repairMin(isObj(j)?j:undefined,raw),e=qEntry(raw,'local',why);
  QS.lock={origin:'local',raw,why,hash:e.hash,entry:e,changes:r.changes,repaired:r.state,localQ:qLocal(e),accountQ:false};
  loadIssue=why;
  return JSON.parse(JSON.stringify(r.state))}
/* el estado en memoria cambia sin escribir nada (reparación propuesta, aún no confirmada) */
function adoptMem(next){st=next;lab=Object.assign({},LAB0,st.prefs.lab||{});updSpeed();route()}
/* aplicar la reparación: solo con cuarentena duradera, verificada de nuevo justo antes de sobrescribir */
async function qApply(){const L=QS.lock;if(!L)return false;
  if(!qDurable())await retryQuarantine();
  const okQ=qDurable()&&(L.accountQ?await qAccountCheck(L.entry):qLocalCheck(L.entry));
  if(!okQ||QS.lock!==L){toast('No se aplicó nada: todavía no hay una copia duradera y comprobada del original.');showPersist();return false}
  QS.lock=null;QS.remoteAlt=null;QS.open=false;QS.done={why:L.why,n:L.changes.length,accountQ:L.accountQ};
  st.savedAt=Date.now();const okL=writeLocal();if(!okL)retryLocal();
  noteChange(true,0);route();showPersist();toast('Reparación aplicada. El original sigue en cuarentena.');return true}
function qIssueNote(){const L=QS.lock;
  if(!L)return QS.done?'Se aplicó la reparación; el original sigue en cuarentena'+(QS.done.accountQ?' en tu cuenta.':' en este navegador.'):'Se conservó una copia intacta del original.';
  if(qDurable())return 'El original está en cuarentena'+(L.accountQ?' en tu cuenta':' en este navegador')+'. Mientras no apliques la reparación propuesta (aviso de arriba), no se guarda nada.';
  return L.localQ?'Se guardó una copia del original solo en este navegador, que puede no conservarla al cerrar: descárgala.':'No se pudo guardar una copia del original: descárgalo ahora y no cierres la app.'}
function qDownload(key){let t=null;try{t=localStorage.getItem(key)}catch(e){}if(t!==null)saveText(t,'mon-francais-cuarentena-'+localDate(new Date())+'.json')}
function qDownloadCurrent(){const L=QS.lock;if(L){saveText(JSON.stringify(L.entry,null,1),'mon-francais-original-danado-'+localDate(new Date())+'.json');return}const q=qList();if(q.length)qDownload(q[0].key)}
function qExportRepair(){saveText(JSON.stringify(backupOf(st,'Reparación propuesta de datos dañados (sin aplicar)'),null,1),'mon-francais-reparacion-'+localDate(new Date())+'.json')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-qd]');if(b)qDownload(b.dataset.qd)});
