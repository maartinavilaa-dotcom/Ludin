/* ============ D5 · estado v2 y migración reversible ============ */
/* - Clave nueva KEY='monfrancais-v2'. 'monfrancais-v1' (KEY1) queda de SOLO LECTURA: nunca se escribe ni se borra.
   - Antes de escribir v2 se guarda una copia permanente del v1 en '…-v1-premigration' (verificada; nunca se sobrescribe).
   - Diario MIG_KEY: existe mientras v2 no esté escrito y verificado. Si al abrir hay diario, lo parcial se aparta y se repite desde v1.
   - migrateV1 es pura y determinista (misma entrada → misma salida, en cualquier dispositivo) e idempotente vía migrateAny.
   - Conservación campo por campo: estados, temas futuros, estadísticas, historial y preferencias pasan tal cual; las cartas pasan a su
     id canónico por la tabla de alias; las cartas sin alias y los campos desconocidos se conservan en meta.extra.
   - toV1 (para «Exportar para 1.1.2») recupera los ids originales desde los alias. toV1(migrateV1(x)) = x. */
const KEY1='monfrancais-v1',MIG_KEY='monfrancais-v2-migrating',PREMIG_KEY='monfrancais-v1-premigration';
const V1_FIELDS=['status','future','stats','hist','cards','prefs','savedAt'];
let MIG=null;   // migración pendiente de escribir: {raw1, h1}
/* copia que nunca sobrescribe: si la clave base o la alternativa por huella ya guardan OTRO contenido (incluida una colisión de huella),
   se usa el siguiente sufijo libre (-2, -3…). Devuelve la clave que guarda exactamente raw (verificada). Huella inyectable SOLO en pruebas */
const pHash=r=>typeof window.__mfPHash==='function'?String(window.__mfPHash(r)):canonHash(r);
function keepCopy(base,raw){const g=k=>localStorage.getItem(k);
  const put=k=>{localStorage.setItem(k,raw);if(g(k)!==raw)throw new Error('no se pudo verificar '+k);return k};
  const b=g(base);if(b===raw)return base;if(b===null)return put(base);
  const h=base+'-'+pHash(raw).replace(/[^a-z0-9]/gi,'-');
  for(let i=1;i<=50;i++){const k=i===1?h:h+'-'+i,v=g(k);if(v===raw)return k;if(v===null)return put(k)}
  throw new Error('demasiadas copias distintas en '+base)}
/* inyección controlada de fallos SOLO para pruebas de interrupción (window.__mfMigFault = fase) */
function migFault(p){if(window.__mfMigFault===p)throw new Error('interrupción simulada: '+p)}
function migrateV1(d){const s=JSON.parse(JSON.stringify(d)),extra={},orph={};
  for(const k of Object.keys(s))if(!V1_FIELDS.includes(k))extra[k]=s[k];
  const out={status:s.status,future:s.future,stats:s.stats,hist:s.hist,cards:{},prefs:s.prefs,savedAt:s.savedAt,meta:{schemaVersion:2,migrations:[{from:1,to:2}]}};
  for(const[k,v]of Object.entries(s.cards||{})){const c=legacyCard(k);if(c&&!(c in out.cards))out.cards[c]=v;else orph[k]=v}
  if(Object.keys(orph).length)extra.cards=orph;
  if(isObj(out.prefs)&&isObj(out.prefs.lab)&&out.prefs.lab.modal==='faut')out.prefs.lab.modal='falloir';
  if(Object.keys(extra).length)out.meta.extra=extra;
  return out}
const isV2=d=>isObj(d)&&isObj(d.meta)&&d.meta.schemaVersion===2;
const migrateAny=d=>isV2(d)?JSON.parse(JSON.stringify(d)):migrateV1(d);
/* v2 → v1 con los ids de la 1.1.2; lost = cartas sin equivalente en la 1.1.2 (se omiten y se avisa) */
function toV1(d){const s=JSON.parse(JSON.stringify(d)),ex=isObj(s.meta)&&isObj(s.meta.extra)?s.meta.extra:{},o={};let lost=0;
  for(const k of Object.keys(ex))if(k!=='cards')o[k]=ex[k];
  Object.assign(o,{status:s.status,future:s.future,stats:s.stats,hist:s.hist,cards:{},prefs:s.prefs,savedAt:s.savedAt});
  for(const[k,v]of Object.entries(s.cards))if(legacyOf(k))o.cards[legacyOf(k)]=v;else lost++;
  if(isObj(ex.cards))for(const[k,v]of Object.entries(ex.cards))if(!(k in o.cards))o.cards[k]=v;
  if(isObj(o.prefs)&&isObj(o.prefs.lab)&&o.prefs.lab.modal==='falloir')o.prefs.lab.modal='faut';
  return{state:o,lost}}
/* carga de un progreso de la 1.1.2 (solo hay v1): válido → se migra en memoria y se escribe tras dibujar las vistas (migCommit);
   dañado → cuarentena del original (que no se toca) y reparación PROPUESTA, migrada, como en D3 */
function migrateLoad(raw1){
  let j=null,why='';try{j=JSON.parse(raw1)}catch(e){why='el progreso de la 1.1.2 no es JSON válido'}
  if(!why&&!isObj(j))why='el progreso de la 1.1.2 no es un objeto';
  if(!why){const E=validateV1(j);
    if(!E.length){const s=migrateV1(j),E2=validateState(s);if(!E2.length){MIG={raw1,h1:stHash(j)};return s}
      why='la migración al formato 2 no produjo un estado válido: '+E2.slice(0,2).join('; ')}
    else why=E.length+' dato(s) no válido(s): '+E.slice(0,3).join('; ')+(E.length>3?'…':'')}
  return loadStrict(raw1,why,1)}
/* escritura de la migración: dibujar todas las vistas con v2 → copia permanente v1 → diario → escribir v2 y verificar → cerrar el diario.
   Ante cualquier fallo el v1 sigue intacto; v2 solo vale cuando el diario se cerró. Devuelve true si quedó completada */
function migCommit(){if(!MIG)return true;const M=MIG,ver=(k,t)=>{if(localStorage.getItem(k)!==t)throw new Error('no se pudo verificar '+k)};
  try{
    if(!M.probed){probeViews();route();M.probed=true}migFault('vistas');   // todas las vistas se dibujan con v2 antes de escribir (una vez: no en medio de un ejercicio)
    migFault('copia');
    keepCopy(PREMIG_KEY,M.raw1);
    migFault('diario');
    const jt=JSON.stringify({fase:'escribiendo v2',de:1,a:2,at:Date.now(),v1:canonHash(M.raw1)});localStorage.setItem(MIG_KEY,jt);ver(MIG_KEY,jt);
    const t=JSON.stringify(st);localStorage.setItem(KEY,t);migFault('escrito');ver(KEY,t);witNote(t,st.savedAt);
    localStorage.removeItem(MIG_KEY);if(localStorage.getItem(MIG_KEY)!==null)throw new Error('no se pudo cerrar el diario');
  }catch(e){PS.local=PS.local==='none'?'none':'fail';PS.why='no se pudo completar la actualización del formato ('+String(e&&e.message||e).slice(0,60)+'); tu progreso de la 1.1.2 sigue intacto';return false}
  MIG=null;PS.local='ok';
  /* D4+D5 rev2: la marca de sincronización de la 1.1.2 NO se hereda. Confirmaba el documento v1, no progress-v2, y el estado puede tener ya
     cambios posteriores (práctica mientras la migración estaba pendiente). La marca v2 empieza vacía y solo se confirma con una escritura
     real de progress-v2 releída del servidor */
  return true}
