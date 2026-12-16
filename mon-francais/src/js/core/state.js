/* ============ estado ============ */
const KEY='monfrancais-v2',PRE_KEY='monfrancais-v2-prerestore',BAD_KEY='monfrancais-v1-damaged';   // D5: estado v2 (KEY1 v1 = solo lectura, migrate.js)
/* validación estricta: v1 (BACKUP_SCHEMA.json, $defs/stateV1) y v2 (D5, $defs/stateV2 = v1 + meta, cartas con id canónico, 'falloir') */
function isObj(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)}
function isInt(x){return Number.isInteger(x)&&x>=0}
function validateV1(d){return vState(d,1)}
function validateState(d){return vState(d,2)}
const UI_THEMES=['auto','light','dark'],UI_TRANSP=['normal','reduce'];
const CARD_ID=/^card:[a-z]+:[a-z0-9:-]+$/;
function vState(d,ver){
  const E=[],e=(p,m)=>{if(E.length<40)E.push(p+': '+m)};
  if(!isObj(d)){e('data','no es un objeto');return E}
  for(const k of ['status','future','stats','cards','prefs'])if(!isObj(d[k]))e(k,'falta o no es un objeto');
  if(!Array.isArray(d.hist))e('hist','falta o no es una lista');
  if(!isInt(d.savedAt))e('savedAt','debe ser un entero ≥ 0');
  if(ver===2){const M=d.meta;
    for(const k of Object.keys(d))if(!V1_FIELDS.includes(k)&&k!=='meta')e(k,'campo desconocido en el formato 2');
    if(!isObj(M))e('meta','falta o no es un objeto');
    else{if(M.schemaVersion!==2)e('meta.schemaVersion','debe ser 2');
      if(Object.keys(M).some(x=>!['schemaVersion','migrations','extra'].includes(x)))e('meta','campos desconocidos');
      if(!Array.isArray(M.migrations)||M.migrations.some(x=>!isObj(x)||!isInt(x.from)||!isInt(x.to)||Object.keys(x).some(y=>y!=='from'&&y!=='to')))e('meta.migrations','debe ser una lista de {from, to}');
      if('extra' in M&&!isObj(M.extra))e('meta.extra','no es un objeto')}}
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
  if(isObj(d.cards))for(const[k,v]of Object.entries(d.cards))if(ver===2&&!CARD_ID.test(k))e('cards.'+k,'id de carta no canónico');else if(!isObj(v)||Object.keys(v).some(x=>x!=='b'&&x!=='d')||!Number.isInteger(v.b)||v.b<0||v.b>6||!isInt(v.d))e('cards.'+k,'debe ser {b: 0–6, d: entero}');
  if(isObj(d.prefs)){const P=d.prefs;
    if('slow' in P&&typeof P.slow!=='boolean')e('prefs.slow','debe ser verdadero o falso');
    if('lab' in P){const L=P.lab;if(!isObj(L))e('prefs.lab','no es un objeto');else{
      const en=(k,a)=>{if(k in L&&!a.includes(L[k]))e('prefs.lab.'+k,'valor no válido')};
      en('pron',['je','tu','il','elle','on','nous','vous','ils','elles']);en('verb',Object.keys(V));en('modal',['','pouvoir','vouloir','devoir',ver===2?'falloir':'faut']);en('tense',['pres','cond','imp']);en('qt',['ec','int','inv']);
      for(const k of ['neg','q'])if(k in L&&typeof L[k]!=='boolean')e('prefs.lab.'+k,'debe ser verdadero o falso');
      if('ci' in L&&!isInt(L.ci))e('prefs.lab.ci','debe ser un entero ≥ 0')}}
    if('ui' in P){const U=P.ui;if(!isObj(U))e('prefs.ui','no es un objeto');   // F2 · D7: apariencia (Crystal); campos ausentes = valores por defecto
      else{if('theme' in U&&!UI_THEMES.includes(U.theme))e('prefs.ui.theme','valor no válido');if('transparency' in U&&!UI_TRANSP.includes(U.transparency))e('prefs.ui.transparency','valor no válido')}}
    if('runs' in P)for(const x of runsErrors(P.runs)){const i=x.indexOf(': ');e(x.slice(0,i),x.slice(i+2))}}   // B-12: secuencias de ejercicios (runs.js)
  return E;
}
/* lectura de un respaldo pegado: no modifica nada; devuelve {data (siempre v2),kind,v1} o {errors}. D5: acepta formato 1 (se migra) y 2; rechaza versiones futuras */
function parseBackup(txt){
  let j;try{j=JSON.parse(txt)}catch(err){return{errors:['El texto no es JSON válido: puede estar incompleto o cortado.']}}
  if(!isObj(j))return{errors:['El contenido no es una copia de seguridad (no es un objeto JSON).']};
  if('format' in j){
    if(j.format!==BK_FORMAT)return{errors:['Formato desconocido: «'+String(j.format).slice(0,40)+'».']};
    const E=[],ver=j.schemaVersion===1||j.schemaVersion===2?j.schemaVersion:0;
    if(!ver)E.push(typeof j.schemaVersion==='number'&&j.schemaVersion>BK_SCHEMA?'El archivo es de una versión más nueva de la app (formato '+j.schemaVersion+'): actualiza la app antes de restaurarlo.':'schemaVersion no compatible.');
    if(j.dataVersion!==(ver||-1))E.push('dataVersion no compatible.');
    if(j.storageKey!==(ver===1?KEY1:KEY))E.push('storageKey no corresponde a Mon Français.');
    if(j.app!=='Mon Français')E.push('El archivo no es de Mon Français.');
    if(typeof j.appVersion!=='string'||!/^\d+\.\d+\.\d+$/.test(j.appVersion))E.push('appVersion ausente o no válida.');
    if(typeof j.exportedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(j.exportedAt))E.push('exportedAt ausente o no válida.');
    if(!('data' in j))E.push('Falta data.');
    if(typeof j.checksum!=='string'||!/^fnv1a32:[0-9a-f]{8}$/.test(j.checksum))E.push('Falta el checksum o no es válido.');
    else if('data' in j&&bkHash(JSON.stringify(j.data))!==j.checksum)E.push('El checksum no coincide: el archivo está dañado o fue editado.');
    if(!ver)return{errors:E};
    const SE=vState(j.data,ver);E.push(...SE.map(x=>'data.'+x));
    if(!SE.length){const sm=summaryOf(j.data);if(!isObj(j.summary)||Object.keys(sm).some(k=>j.summary[k]!==sm[k]))E.push('El resumen (summary) no coincide con los datos.')}
    return E.length?{errors:E}:{data:ver===1?migrateV1(j.data):j.data,kind:'archivo '+j.appVersion,v1:ver===1};
  }
  const v2=isV2(j),E=vState(j,v2?2:1);
  return E.length?{errors:E.map(x=>'data.'+x)}:{data:v2?j:migrateV1(j),kind:'copia en texto',v1:!v2};
}
/* D3: carga estricta (quarantine.js). El progreso válido se carga como en la 1.1.2; el dañado queda en cuarentena y la
   reparación se PROPONE en memoria (no se guarda hasta que el usuario la confirma). stashDamaged y repairState de la 1.1.x se retiran:
   la ranura única BAD_KEY se sobrescribía con cada daño nuevo (destructiva) y la reparación se aplicaba sin avisar. */
let loadIssue=null;
function load(){
  let raw=null,jr=null,raw1=null;try{raw=localStorage.getItem(KEY);jr=localStorage.getItem(MIG_KEY)}catch(e){return S0()}
  if(jr!==null&&raw!==null){   // D5: migración interrumpida antes de cerrarse → lo parcial se aparta (copia) y se repite desde v1 (intacto)
    try{keepCopy(KEY+'-descartado',raw)}catch(e){}   // rev2: tampoco se sobrescribe una copia descartada anterior
    /* excepción: un v2 válido que ya no es la migración del v1 contiene progreso posterior (el diario no se pudo cerrar tras una
       escritura verificada): manda ese v2 y se cierra el diario; repetir desde v1 lo perdería */
    let keep=false;try{const j=JSON.parse(raw),r1=localStorage.getItem(KEY1);keep=isObj(j)&&!validateState(j).length&&(r1===null||raw!==JSON.stringify(migrateV1(JSON.parse(r1))))}catch(e){}
    if(keep){try{localStorage.removeItem(MIG_KEY)}catch(e){}}else{try{localStorage.removeItem(KEY)}catch(e){}raw=null}}
  if(raw!==null)return loadStrict(raw);
  try{raw1=localStorage.getItem(KEY1)}catch(e){}
  if(raw1===null){if(jr!==null)try{localStorage.removeItem(MIG_KEY)}catch(e){}return S0()}
  return migrateLoad(raw1);
}
/* restauración atómica: respaldo previo → aplicar en memoria → dibujar todas las vistas → escribir → verificar; ante cualquier fallo, reversión completa */
const LAB0={pron:'je',verb:'parler',modal:'',tense:'pres',neg:false,q:false,qt:'ec',ci:0};
function probeViews(){RUN_PROBE=true;try{renderLab();renderTemario();renderTopic('t01');renderFuture();renderPractice();cardQueue();renderProgress()}finally{RUN_PROBE=false}}   // B-12: el dibujado de prueba no escribe posiciones de ejercicios
/* copias automáticas: 3 ranuras (la más reciente en PRE_KEY, clave de la 1.1.1). Se desplazan desde la más antigua: nunca se pierde una copia salvo la 3.ª más antigua, y solo tras guardar la nueva */
const PRE_SLOTS=[PRE_KEY,PRE_KEY+'-2',PRE_KEY+'-3'],PRE_V1=['monfrancais-v1-prerestore','monfrancais-v1-prerestore-2','monfrancais-v1-prerestore-3'],PRE_ALL=PRE_SLOTS.concat(PRE_V1);   // D5: las copias de la 1.1.2 se listan y restauran (migradas), nunca se escriben
function preData(t){try{const d=JSON.parse(t).data;if(d&&typeof d==='object')delete d.savedAt;return JSON.stringify(d)}catch(e){return null}}/* compara contenido sin la hora de guardado */
function preList(){const L=[];for(let i=0;i<PRE_ALL.length;i++){let t=null;try{t=localStorage.getItem(PRE_ALL[i])}catch(e){}if(t===null)continue;const r=parseBackup(t);let m={};try{m=JSON.parse(t)}catch(e){}L.push({i,v1:i>=PRE_SLOTS.length,txt:t,ok:!r.errors,note:(i>=PRE_SLOTS.length?'Copia de la 1.1.2 (se convierte al restaurarla) · ':'')+(m.note||''),when:m.exportedAtLocal||'',sum:m.summary||null})}return L}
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
  if(SG.st!=='ok')return{ok:false,msg:'No se '+verb+' nada: '+sgMsg()};   // R-08: nunca se reinicia ni se restaura sobre un almacenamiento ambiguo
  if(!qGateOpen())return{ok:false,msg:'No se '+verb+' nada: hay datos dañados y su cuarentena no se ha vuelto a comprobar. Descarga el original y pulsa «Reintentar» en el aviso.'};   // D3 rev2: solo a través de qGuarded
  if(!qPreOK())return{ok:false,msg:'No se '+verb+' nada: en el visor hace falta antes una copia previa duradera. Tu progreso no cambió.'};   // D3 rev3
  const prevSt=st,prevLab=lab;let prevRaw;
  try{prevRaw=localStorage.getItem(KEY)}catch(e){return{ok:false,msg:'El almacenamiento de este navegador no está disponible. No se cambió nada.'}}
  const preTxt=JSON.stringify(Object.assign(makeBackup(),{note:'Antes de: '+origin}));
  const pv=parseBackup(preTxt);
  if(pv.errors)return{ok:false,msg:'No se '+verb+' nada: tu progreso actual no supera la validación, así que no se puede guardar una copia recuperable. Descarga primero «Copiar copia de seguridad».',errs:pv.errors};
  try{storePre(preTxt)}catch(e){return{ok:false,msg:'No se pudo guardar la copia previa (¿almacenamiento lleno?). No se '+verb+' nada; tu progreso no cambió.'}}
  cand.savedAt=Date.now();const candTxt=JSON.stringify(cand);
  try{
    st=cand;lab=labIn(st.prefs.lab);
    probeViews();
    localStorage.setItem(KEY,candTxt);
    if(localStorage.getItem(KEY)!==candTxt)throw new Error('la escritura no se pudo verificar');
    witNote(candTxt,cand.savedAt);   // R-08
  }catch(err){
    st=prevSt;lab=prevLab;let back=false;
    try{if(prevRaw===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,prevRaw);back=localStorage.getItem(KEY)===prevRaw}catch(e){}
    try{renderProgress()}catch(e){}
    return{ok:false,msg:'La operación falló ('+String(err&&err.message||err).slice(0,80)+') y se deshizo. '+(back?'Tu progreso no cambió.':'Tu progreso sigue en pantalla; no cierres la app y descarga una copia ahora.')};
  }
  if(QS.lock){QS.done={why:QS.lock.why,n:0,accountQ:QS.lock.accountQ};QS.lock=null;QS.remoteAlt=null}   // D3: el usuario eligió otro estado; el original sigue en cuarentena
  runReset();   // B-12: ni borrador ni posiciones en memoria de antes de la operación
  loadIssue=null;updSpeed();PS.local='ok';noteChange(true,2000);showPersist();   // restaurar una copia es una elección explícita: también resuelve 'diverged'
  return{ok:true};
}
function restoreData(data,origin){return qGuarded(()=>applyAtomic(Object.assign(S0(),JSON.parse(JSON.stringify(data))),'restaurar ('+origin+')','restauró'),'restauró','restaurar ('+origin+')')}   // con datos dañados devuelve una promesa
/* reinicio: conserva estados de temas, temas futuros y preferencias; borra ejercicios, errores, historial y flashcards (comportamiento de la 1.0) */
/* B-12 rev2: el reinicio también borra las secuencias de ejercicios activas (prefs.runs); la copia previa y «Deshacer» las conservan */
function resetStats(){return qGuarded(()=>{const p=JSON.parse(JSON.stringify(st.prefs));delete p.runs;return applyAtomic(Object.assign(S0(),JSON.parse(JSON.stringify({status:st.status,future:st.future,prefs:p,meta:st.meta}))),'reiniciar estadísticas','reinició')},'reinició','reiniciar estadísticas')}
let BK={open:false,msg:'',ok:false,errs:[]};
function bkRestore(txt,origin){
  BK={open:true,msg:'',ok:false,errs:[]};
  const r=parseBackup(txt);
  if(r.errors){BK.msg='No se restauró nada: la copia no es válida. Tu progreso no cambió.';BK.errs=r.errors;try{renderProgress()}catch(e){}toast('Copia rechazada: tu progreso no cambió.');return}
  const fin=x=>{
  if(!x.ok){BK.msg=x.msg;BK.errs=x.errs||[];try{renderProgress()}catch(e){}toast(x.msg);return}
  BK.ok=true;BK.msg='Progreso restaurado ('+r.kind+'). El estado anterior quedó guardado: puedes deshacerlo con «Deshacer la última operación».';renderProgress();toast('Progreso restaurado.')};
  const x=restoreData(r.data,origin||r.kind);return x&&x.then?x.then(fin):fin(x)}   // D3 rev2: con datos dañados, tras re-verificar la cuarentena
const S0=()=>({status:{},future:{},stats:{topics:{},verbs:{},tags:{},conf:{},ok:0,n:0},hist:[],cards:{},prefs:{slow:false},savedAt:0,meta:{schemaVersion:2,migrations:[]}});
let st=load();
let rdoc=null;
function save(){st.savedAt=Date.now();return persistNow()}   // D2: devuelve si la escritura local quedó verificada; estado visible y envío confirmado (persist.js)
function setSync(m){$('#sync').textContent=m}
const topicSt=id=>st.status[id]||TBY[id].st;
