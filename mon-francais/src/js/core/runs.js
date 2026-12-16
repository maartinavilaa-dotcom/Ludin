/* ============ B-12 · secuencias de ejercicios guardadas (st.prefs.runs): formato, validación y borrador ============ */
/* Formato 1 (v:1). Claves conocidas: 'tema:tNN' y 'lec:<id>' (secuencias fijas) y 'prac' (práctica continua).
   · Secuencia fija: {v:1, n, i, done:[idx], att:{idx:fallos}, pass:[idx], rev:null|{list:[idx], i, miss:[idx]}}
   · Práctica: {v:1, n, ok, wrong, fix, first, cur:ejercicio|null, cm, mode, focus, errs:[{it:ejercicio, s:'p'|'f'}], ended, rev:null|{list:[idx], i, miss:[idx]}}
       n / ok: ejercicios y aciertos AL PRIMER INTENTO (precisión) · wrong: intentos fallidos (todos) · fix: resueltos tras un error
       pendientes = n − ok − fix · errs: los últimos 20 ejercicios con error (s:'p' pendiente, 'f' resuelto)
   · Formato 1.3.0-d (sin v): se lee y se convierte al guardar.
   · Versiones futuras (v > 1) o claves desconocidas: se validan solo como objetos de tamaño acotado, se conservan sin tocar
     y esta versión no las usa ni las sobrescribe (la secuencia se recorre solo en memoria). */
const RUN_V=1,RUN_MAXN=500,RUN_ERRS=20,RUN_KEYS=64,RUN_BYTES=65536,RUN_KEY=/^[a-z0-9:_-]{1,40}$/,RUN_FIXED=/^(tema:t\d{2}|lec:[a-z0-9-]{1,20})$/;
const RUN_TAG=/^<\/?(span|b|i|s|em|strong|br|u)( class="[a-z0-9 -]*")?\s*\/?>$/;
/* un ejercicio guardado se vuelve a dibujar: solo campos conocidos y HTML de «show» con etiquetas de formato (un respaldo ajeno no inyecta código) */
function runItem(x){if(!isObj(x)||typeof x.kind!=='string'||!['in','mc','recog','order'].includes(x.kind))return null;
  const o={};for(const k of ['mode','kind','iFr','iEs','showCls','tr','say','pron','hint','trKind','sayLbl','errTag','prefill','end'])if(typeof x[k]==='string'||x[k]===null)o[k]=x[k];
  for(const k of ['isFr','isConj','isEs'])if(typeof x[k]==='boolean')o[k]=x[k];
  for(const k of ['topics','tags','chips','opts','acc'])if(Array.isArray(x[k])&&x[k].every(s=>typeof s==='string'))o[k]=x[k].slice(0,40);
  if(typeof x.verb==='string'||x.verb===null)o.verb=x.verb;
  if(typeof x.show==='string')o.show=x.show.split(/(<[^>]*>)/).map(p=>p.startsWith('<')?(RUN_TAG.test(p)?p:esc(p)):p).join('');
  if(typeof x.ans==='string'||Number.isInteger(x.ans))o.ans=x.ans;else if(isObj(x.ans)&&typeof x.ans.t==='string'&&typeof x.ans.f==='string')o.ans={t:x.ans.t,f:x.ans.f};else return null;
  if(isObj(x.o))try{o.o=JSON.parse(JSON.stringify(x.o))}catch(e){}else if(x.o===null)o.o=null;
  if(o.kind==='mc'&&!(o.opts||[]).length)return null;if(o.kind==='order'&&!(o.chips||[]).length)return null;
  if(!o.tags)o.tags=[];if(!o.topics)o.topics=[];return o}
const runCanon=x=>JSON.stringify(x,(k,v)=>isObj(v)?Object.keys(v).sort().reduce((o,q)=>(o[q]=v[q],o),{}):v);
const runItemOk=x=>{const y=runItem(x);return!!y&&runCanon(y)===runCanon(x)};   // válido = ya está saneado (nada que quitar)
const runFuture=r=>isObj(r)&&Number.isInteger(r.v)&&r.v>RUN_V;
/* errores de validación de prefs.runs (vacío = válido); los usa vState (estado, copias, cuarentena) */
function runsErrors(R){const E=[],e=(p,m)=>E.push('prefs.runs'+p+': '+m);
  if(!isObj(R)){e('','no es un objeto');return E}
  const ks=Object.keys(R);if(ks.length>RUN_KEYS)e('','más de '+RUN_KEYS+' secuencias');
  let bytes=0;try{bytes=JSON.stringify(R).length}catch(x){e('','no serializable')}if(bytes>RUN_BYTES)e('','más de '+RUN_BYTES+' bytes');
  for(const k of ks){const r=R[k],P='.'+k;
    if(!RUN_KEY.test(k)){e(P,'clave no válida');continue}
    if(!isObj(r)){e(P,'no es un objeto');continue}
    if('v' in r&&!(Number.isInteger(r.v)&&r.v>=1)){e(P+'.v','versión no válida');continue}
    if(runFuture(r))continue;   // formato de una versión más nueva: se conserva sin interpretar
    if(RUN_FIXED.test(k))runFixedErr(r,P,e);else if(k==='prac')runPracErr(r,P,e);
    else if(r.v!==undefined)continue;   // clave de una versión futura con formato propio: se conserva
    else e(P,'clave desconocida sin versión')}
  return E}
const runNatOk=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
function runIdxErr(a,n,P,e){if(!Array.isArray(a)||a.length>n||a.some(x=>!Number.isInteger(x)||x<0||x>=n)||new Set(a).size!==a.length)e(P,'lista de posiciones no válida')}
function runRevErr(rv,n,P,e){if(rv===null||rv===undefined)return;if(!isObj(rv)||Object.keys(rv).some(x=>!['list','i','miss'].includes(x))){e(P,'repaso no válido');return}
  runIdxErr(rv.list,n,P+'.list',e);const L=Array.isArray(rv.list)?rv.list.length:0;if(!runNatOk(rv.i,L))e(P+'.i','posición no válida');runIdxErr(rv.miss,n,P+'.miss',e)}
function runFixedErr(r,P,e){
  if(Object.keys(r).some(x=>!['v','t','n','i','done','att','pass','rev'].includes(x)))e(P,'campos desconocidos');if('t' in r&&!runNatOk(r.t,1e15))e(P+'.t','hora no válida');
  if(!Number.isInteger(r.n)||r.n<1||r.n>RUN_MAXN){e(P+'.n','tamaño no válido');return}
  if(!runNatOk(r.i,r.n))e(P+'.i','posición no válida');runIdxErr(r.done,r.n,P+'.done',e);runIdxErr(r.pass,r.n,P+'.pass',e);
  if(!isObj(r.att)||Object.entries(r.att).some(([k,v])=>!/^\d{1,3}$/.test(k)||+k>=r.n||!Number.isInteger(v)||v<1||v>9999))e(P+'.att','intentos no válidos');
  runRevErr(r.rev,r.n,P+'.rev',e)}
function runPracErr(r,P,e){const legacy=r.v===undefined;
  const F=['v','t','n','ok','wrong','fix','first','cur','cm','mode','focus','errs','ended','rev'];if('t' in r&&!runNatOk(r.t,1e15))e(P+'.t','hora no válida');
  if(Object.keys(r).some(x=>!F.includes(x)))e(P,'campos desconocidos');
  for(const k of ['n','ok'])if(k in r&&!runNatOk(r[k],1e7))e(P+'.'+k,'debe ser un entero ≥ 0');
  if((r.ok||0)>(r.n||0))e(P+'.ok','más aciertos que ejercicios');
  if(!legacy){for(const k of ['wrong','fix'])if(k in r&&!runNatOk(r[k],1e7))e(P+'.'+k,'debe ser un entero ≥ 0');if((r.fix||0)>(r.n||0)-(r.ok||0))e(P+'.fix','más resueltos que errores')}
  for(const k of ['first','ended'])if(k in r&&typeof r[k]!=='boolean')e(P+'.'+k,'debe ser verdadero o falso');
  for(const k of ['cm','mode','focus'])if(k in r&&(typeof r[k]!=='string'||r[k].length>40))e(P+'.'+k,'texto no válido');
  if('cur' in r&&r.cur!==null&&!runItemOk(r.cur))e(P+'.cur','ejercicio no válido');
  if('errs' in r){if(!Array.isArray(r.errs)||r.errs.length>RUN_ERRS)e(P+'.errs','lista no válida');
    else r.errs.forEach((x,i)=>{if(legacy?!runItemOk(x):!(isObj(x)&&Object.keys(x).every(y=>y==='it'||y==='s')&&(x.s==='p'||x.s==='f')&&runItemOk(x.it)))e(P+'.errs['+i+']','ejercicio no válido')})}
  if('rev' in r&&r.rev!==null){const L=Array.isArray(r.errs)?r.errs.length:0;
    if(legacy){if(!isObj(r.rev)||!runNatOk(r.rev.i,L))e(P+'.rev','repaso no válido')}else runRevErr(r.rev,L,P+'.rev',e)}}
/* hash corto (FNV-1a) para ligar el borrador al estado de la práctica */
function runHash(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(36)}
/* borrador: el ejercicio de práctica que se está MOSTRANDO y aún no se ha respondido. No es progreso: no cuenta intentos, no se
   sincroniza ni va en las copias. Vale solo mientras la práctica guardada sea la misma (b = huella de prefs.runs.prac) y se borra
   al reiniciar, restaurar o deshacer (applyAtomic). Así se conserva al navegar, recargar, cerrar y reabrir. */
const DRAFT_KEY='monfrancais-v2-draft';
function draftBind(){const R=isObj(st.prefs.runs)?st.prefs.runs:{};return runHash(runCanon(R.prac===undefined?null:R.prac))}
function draftRead(){let d=null;try{d=JSON.parse(localStorage.getItem(DRAFT_KEY))}catch(e){}
  return isObj(d)&&d.v===1&&typeof d.cm==='string'&&d.b===draftBind()&&runItemOk(d.it)?d:null}
function draftGet(cm){const d=draftRead();return d&&d.cm===cm?d.it:null}
function draftMode(){const d=draftRead();return d?d.cm.split('|'):null}   // modo y enfoque del último ejercicio mostrado
function draftPut(cm,it){try{localStorage.setItem(DRAFT_KEY,JSON.stringify({v:1,cm,b:draftBind(),it}))}catch(e){}}
function draftClear(){try{localStorage.removeItem(DRAFT_KEY)}catch(e){}}
