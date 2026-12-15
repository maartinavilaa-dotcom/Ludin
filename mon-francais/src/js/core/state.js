/* ============ estado ============ */
const KEY='monfrancais-v1',PRE_KEY='monfrancais-v1-prerestore',BAD_KEY='monfrancais-v1-damaged';
/* validación estricta de un estado v1 (misma regla que BACKUP_SCHEMA.json, $defs/stateV1) */
function isObj(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)}
function isInt(x){return Number.isInteger(x)&&x>=0}
function validateState(d){
  const E=[],e=(p,m)=>{if(E.length<40)E.push(p+': '+m)};
  if(!isObj(d)){e('data','no es un objeto');return E}
  for(const k of ['status','future','stats','cards','prefs'])if(!isObj(d[k]))e(k,'falta o no es un objeto');
  if(!Array.isArray(d.hist))e('hist','falta o no es una lista');
  if(!isInt(d.savedAt))e('savedAt','debe ser un entero ≥ 0');
  if(isObj(d.status))for(const[k,v]of Object.entries(d.status)){if(!/^t\d{2}$/.test(k))e('status.'+k,'clave no válida');if(!['pen','apr','est','dom'].includes(v))e('status.'+k,'valor no válido')}
  if(isObj(d.future))for(const[k,v]of Object.entries(d.future)){if(!/^f\d{1,2}$/.test(k))e('future.'+k,'clave no válida');if(!['pend','conf','ref','est'].includes(v))e('future.'+k,'valor no válido')}
  const S=d.stats;
  if(isObj(S)){
    for(const g of ['topics','verbs','tags'])if(!isObj(S[g]))e('stats.'+g,'falta o no es un objeto');
    if('conf' in S&&!isObj(S.conf))e('stats.conf','no es un objeto');
    for(const g of ['ok','n'])if(!isInt(S[g]))e('stats.'+g,'debe ser un entero ≥ 0');
    for(const g of ['topics','verbs'])if(isObj(S[g]))for(const[k,v]of Object.entries(S[g]))if(!isObj(v)||Object.keys(v).some(x=>x!=='ok'&&x!=='n')||!isInt(v.ok)||!isInt(v.n))e('stats.'+g+'.'+k,'debe ser {ok, n} enteros');
    for(const g of ['tags','conf'])if(isObj(S[g]))for(const[k,v]of Object.entries(S[g]))if(!isInt(v))e('stats.'+g+'.'+k,'debe ser un entero ≥ 0');
  }
  if(Array.isArray(d.hist)){if(d.hist.length>150)e('hist','más de 150 entradas');
    d.hist.forEach((h,i)=>{const P='hist['+i+']';if(!isObj(h)){e(P,'no es un objeto');return}
      if(Object.keys(h).some(x=>!['d','m','q','ok'].includes(x)))e(P,'campos desconocidos');
      if(!isInt(h.d))e(P+'.d','debe ser un entero ≥ 0');
      if(!['recog','conj','transform','translate','fix','order','conv','exam','cards','lec'].includes(h.m))e(P+'.m','modo no válido');
      if(typeof h.q!=='string'||[...h.q].length>90)e(P+'.q','texto ausente o de más de 90 caracteres');
      if(typeof h.ok!=='boolean')e(P+'.ok','debe ser verdadero o falso')})}
  if(isObj(d.cards))for(const[k,v]of Object.entries(d.cards))if(!isObj(v)||Object.keys(v).some(x=>x!=='b'&&x!=='d')||!Number.isInteger(v.b)||v.b<0||v.b>6||!isInt(v.d))e('cards.'+k,'debe ser {b: 0–6, d: entero}');
  if(isObj(d.prefs)){const P=d.prefs;
    if('slow' in P&&typeof P.slow!=='boolean')e('prefs.slow','debe ser verdadero o falso');
    if('lab' in P){const L=P.lab;if(!isObj(L))e('prefs.lab','no es un objeto');else{
      const en=(k,a)=>{if(k in L&&!a.includes(L[k]))e('prefs.lab.'+k,'valor no válido')};
      en('pron',['je','tu','il','elle','on','nous','vous','ils','elles']);en('verb',Object.keys(V));en('modal',['','pouvoir','vouloir','devoir','faut']);en('tense',['pres','cond','imp']);en('qt',['ec','int','inv']);
      for(const k of ['neg','q'])if(k in L&&typeof L[k]!=='boolean')e('prefs.lab.'+k,'debe ser verdadero o falso');
      if('ci' in L&&!isInt(L.ci))e('prefs.lab.ci','debe ser un entero ≥ 0')}}}
  return E;
}
/* lectura de un respaldo pegado: no modifica nada; devuelve {data,kind} o {errors} */
function parseBackup(txt){
  let j;try{j=JSON.parse(txt)}catch(err){return{errors:['El texto no es JSON válido: puede estar incompleto o cortado.']}}
  if(!isObj(j))return{errors:['El contenido no es una copia de seguridad (no es un objeto JSON).']};
  if('format' in j){
    if(j.format!==BK_FORMAT)return{errors:['Formato desconocido: «'+String(j.format).slice(0,40)+'».']};
    const E=[];
    if(j.schemaVersion!==BK_SCHEMA)E.push(typeof j.schemaVersion==='number'&&j.schemaVersion>BK_SCHEMA?'El archivo es de una versión más nueva de la app (formato '+j.schemaVersion+'): actualiza la app antes de restaurarlo.':'schemaVersion no compatible.');
    if(j.dataVersion!==1)E.push('dataVersion no compatible.');
    if(j.storageKey!==KEY)E.push('storageKey no corresponde a Mon Français.');
    if(j.app!=='Mon Français')E.push('El archivo no es de Mon Français.');
    if(typeof j.appVersion!=='string'||!/^\d+\.\d+\.\d+$/.test(j.appVersion))E.push('appVersion ausente o no válida.');
    if(typeof j.exportedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(j.exportedAt))E.push('exportedAt ausente o no válida.');
    if(!('data' in j))E.push('Falta data.');
    if(typeof j.checksum!=='string'||!/^fnv1a32:[0-9a-f]{8}$/.test(j.checksum))E.push('Falta el checksum o no es válido.');
    else if('data' in j&&bkHash(JSON.stringify(j.data))!==j.checksum)E.push('El checksum no coincide: el archivo está dañado o fue editado.');
    const SE=validateState(j.data);E.push(...SE.map(x=>'data.'+x));
    if(!SE.length){const sm=summaryOf(j.data);if(!isObj(j.summary)||Object.keys(sm).some(k=>j.summary[k]!==sm[k]))E.push('El resumen (summary) no coincide con los datos.')}
    return E.length?{errors:E}:{data:j.data,kind:'archivo '+j.appVersion};
  }
  const E=validateState(j);
  return E.length?{errors:E.map(x=>'data.'+x)}:{data:j,kind:'copia en texto'};
}
/* carga tolerante: nunca descarta datos; si algo está dañado guarda el original intacto en BAD_KEY */
let loadIssue=null;
function stashDamaged(raw,why){try{const prev=localStorage.getItem(BAD_KEY);if(prev===null||JSON.parse(prev).raw!==raw)localStorage.setItem(BAD_KEY,JSON.stringify({savedAt:Date.now(),why,raw}))}catch(e){}loadIssue=why}
function repairState(j){
  const d=Object.assign(S0(),j),n=[],D=S0();
  for(const k of ['status','future','cards','prefs'])if(!isObj(d[k])){n.push(k);d[k]=D[k]}
  if(!Array.isArray(d.hist)){n.push('hist');d.hist=[]}
  if(!isInt(d.savedAt)){n.push('savedAt');d.savedAt=0}
  if(!isObj(d.stats)){n.push('stats');d.stats=D.stats}
  for(const g of ['topics','verbs','tags','conf'])if(!isObj(d.stats[g])){n.push('stats.'+g);d.stats[g]={}}
  for(const g of ['ok','n'])if(!isInt(d.stats[g])){n.push('stats.'+g);d.stats[g]=0}
  return{state:d,notes:n};
}
function load(){
  let raw=null;try{raw=localStorage.getItem(KEY)}catch(e){return S0()}
  if(raw===null)return S0();
  let j;try{j=JSON.parse(raw)}catch(e){stashDamaged(raw,'el progreso guardado no es JSON válido');return S0()}
  if(!isObj(j)){stashDamaged(raw,'el progreso guardado no es un objeto');return S0()}
  const r=repairState(j);
  if(r.notes.length)stashDamaged(raw,'faltaban o estaban dañados: '+r.notes.join(', '));
  return r.state;
}
/* restauración atómica: respaldo previo → aplicar en memoria → dibujar todas las vistas → escribir → verificar; ante cualquier fallo, reversión completa */
const LAB0={pron:'je',verb:'parler',modal:'',tense:'pres',neg:false,q:false,qt:'ec',ci:0};
function probeViews(){renderLab();renderTemario();renderTopic('t01');renderFuture();renderPractice();cardQueue();renderProgress()}
/* copias automáticas: 3 ranuras (la más reciente en PRE_KEY, clave de la 1.1.1). Se desplazan desde la más antigua: nunca se pierde una copia salvo la 3.ª más antigua, y solo tras guardar la nueva */
const PRE_SLOTS=[PRE_KEY,PRE_KEY+'-2',PRE_KEY+'-3'];
function preData(t){try{const d=JSON.parse(t).data;if(d&&typeof d==='object')delete d.savedAt;return JSON.stringify(d)}catch(e){return null}}/* compara contenido sin la hora de guardado */
function preList(){const L=[];for(let i=0;i<PRE_SLOTS.length;i++){let t=null;try{t=localStorage.getItem(PRE_SLOTS[i])}catch(e){}if(t===null)continue;const r=parseBackup(t);let m={};try{m=JSON.parse(t)}catch(e){}L.push({i,txt:t,ok:!r.errors,note:m.note||'',when:m.exportedAtLocal||'',sum:m.summary||null})}return L}
function storePre(txt){
  const cur=localStorage.getItem(PRE_SLOTS[0]);
  if(cur!==null&&preData(cur)===preData(txt))return 'igual';
  for(let k=PRE_SLOTS.length-1;k>0;k--){const v=localStorage.getItem(PRE_SLOTS[k-1]);if(v===null)continue;localStorage.setItem(PRE_SLOTS[k],v);if(localStorage.getItem(PRE_SLOTS[k])!==v)throw new Error('no se pudo desplazar la copia '+k)}
  localStorage.setItem(PRE_SLOTS[0],txt);if(localStorage.getItem(PRE_SLOTS[0])!==txt)throw new Error('no se pudo verificar la copia previa');
  return 'nueva';
}
/* transacción atómica común a restaurar, deshacer y reiniciar:
   copia previa validada con parseBackup → guardarla (con rotación) → aplicar en memoria → dibujar todas las vistas → escribir → verificar; ante cualquier fallo, reversión exacta */
function applyAtomic(cand,origin,verb){
  const prevSt=st,prevLab=lab;let prevRaw;
  try{prevRaw=localStorage.getItem(KEY)}catch(e){return{ok:false,msg:'El almacenamiento de este navegador no está disponible. No se cambió nada.'}}
  const preTxt=JSON.stringify(Object.assign(makeBackup(),{note:'Antes de: '+origin}));
  const pv=parseBackup(preTxt);
  if(pv.errors)return{ok:false,msg:'No se '+verb+' nada: tu progreso actual no supera la validación, así que no se puede guardar una copia recuperable. Descarga primero «Copiar copia de seguridad».',errs:pv.errors};
  try{storePre(preTxt)}catch(e){return{ok:false,msg:'No se pudo guardar la copia previa (¿almacenamiento lleno?). No se '+verb+' nada; tu progreso no cambió.'}}
  cand.savedAt=Date.now();const candTxt=JSON.stringify(cand);
  try{
    st=cand;lab=Object.assign({},LAB0,st.prefs.lab||{});
    probeViews();
    localStorage.setItem(KEY,candTxt);
    if(localStorage.getItem(KEY)!==candTxt)throw new Error('la escritura no se pudo verificar');
  }catch(err){
    st=prevSt;lab=prevLab;let back=false;
    try{if(prevRaw===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,prevRaw);back=localStorage.getItem(KEY)===prevRaw}catch(e){}
    try{renderProgress()}catch(e){}
    return{ok:false,msg:'La operación falló ('+String(err&&err.message||err).slice(0,80)+') y se deshizo. '+(back?'Tu progreso no cambió.':'Tu progreso sigue en pantalla; no cierres la app y descarga una copia ahora.')};
  }
  loadIssue=null;updSpeed();if(rdoc){clearTimeout(rTimer);rTimer=setTimeout(pushRemote,2000)}
  return{ok:true};
}
function restoreData(data,origin){return applyAtomic(Object.assign(S0(),JSON.parse(JSON.stringify(data))),'restaurar ('+origin+')','restauró')}
/* reinicio: conserva estados de temas, temas futuros y preferencias; borra ejercicios, errores, historial y flashcards (comportamiento de la 1.0) */
function resetStats(){return applyAtomic(Object.assign(S0(),JSON.parse(JSON.stringify({status:st.status,future:st.future,prefs:st.prefs}))),'reiniciar estadísticas','reinició')}
let BK={open:false,msg:'',ok:false,errs:[]};
function bkRestore(txt,origin){
  BK={open:true,msg:'',ok:false,errs:[]};
  const r=parseBackup(txt);
  if(r.errors){BK.msg='No se restauró nada: la copia no es válida. Tu progreso no cambió.';BK.errs=r.errors;try{renderProgress()}catch(e){}toast('Copia rechazada: tu progreso no cambió.');return}
  const x=restoreData(r.data,origin||r.kind);
  if(!x.ok){BK.msg=x.msg;BK.errs=x.errs||[];try{renderProgress()}catch(e){}toast(x.msg);return}
  BK.ok=true;BK.msg='Progreso restaurado ('+r.kind+'). El estado anterior quedó guardado: puedes deshacerlo con «Deshacer la última operación».';renderProgress();toast('Progreso restaurado.');
}
const S0=()=>({status:{},future:{},stats:{topics:{},verbs:{},tags:{},conf:{},ok:0,n:0},hist:[],cards:{},prefs:{slow:false},savedAt:0});
let st=load();
let rdoc=null,rTimer=null,rBusy=false,rDirty=false;
function save(){st.savedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}if(rdoc){clearTimeout(rTimer);rTimer=setTimeout(pushRemote,2000)}}
async function pushRemote(){if(!rdoc)return;if(rBusy){rDirty=true;return}rBusy=true;try{await rdoc.set({state:JSON.parse(JSON.stringify(st))})}catch(e){if(e&&e.code!=='unavailable'){rdoc=null;setSync('Progreso guardado solo en este navegador.')}}rBusy=false;if(rDirty){rDirty=false;pushRemote()}}
function setSync(m){$('#sync').textContent=m}
const topicSt=id=>st.status[id]||TBY[id].st;
