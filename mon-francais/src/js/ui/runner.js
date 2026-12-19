/* ============ B-12 · continuidad de ejercicios ============ */
/* Causa raíz de B-12: la posición de cada secuencia vivía solo en memoria y la reiniciaba cualquier redibujado de la vista
   (renderTopic: quizState.i=0 · renderLesson: fpQ=0 · renderPractice: ejercicio nuevo · goPractice y cambio de modo: contador a 0).
   Redibujan la vista: route() al adoptar el estado de la cuenta en el visor (reconcile → adoptState), al volver de «Repasar» u otra
   navegación, al recargar, al aplicar una cuarentena o al volver a comprobar el almacenamiento. Además, tras la última pregunta
   el índice volvía a la primera (i % n) y un error solo ofrecía «Siguiente».
   Ahora la posición se guarda en el progreso (st.prefs.runs, sincronizado y en las copias; la 1.1.2 lo ignora) y la vista la lee al
   dibujarse: redibujar, navegar, recargar o reabrir continúa en el mismo ejercicio.
   · Error: se queda en el ejercicio, explica el error, «Réessayer» (solo ese ejercicio) o «Passer» (queda pendiente de revisión).
   · Estadísticas: cuenta solo el PRIMER intento de cada ejercicio de la secuencia (los reintentos y el repaso no las inflan);
     los intentos fallidos se registran en la secuencia (att).
   · Al terminar: resumen y «Repasar solo los errores». Reiniciar solo con «Empezar de nuevo» (confirmación).
   Modos: preguntas de los temas, lección de clase y práctica (mixto, reconocimiento, conjugación, transformación, traducción,
   detección de errores, ordenar). Quedan fuera: simulación de examen (sin reintentos por diseño), conversación (respuesta
   abierta, ya continúa) y flashcards (repetición espaciada propia). */
let RUN_PROBE=false;const RUNMEM={};   // RUNMEM: secuencias guardadas por una versión más nueva (v > 1): aquí se recorren solo en memoria
/* lectura sin efectos (también al dibujar las vistas de prueba de restaurar o migrar: probeViews); solo los gestos del usuario escriben */
function runs(){return isObj(st.prefs.runs)?st.prefs.runs:{}}
function runPut(key,r){if(RUN_PROBE)return;if(runFuture(runs()[key])){RUNMEM[key]=r;return}   // nunca se sobrescribe una secuencia de una versión más nueva
  if(!isObj(st.prefs.runs))st.prefs.runs={};r.v=RUN_V;r.t=Date.now();st.prefs.runs[key]=r}
const runIdx=(a,n)=>Array.isArray(a)?[...new Set(a.filter(x=>Number.isInteger(x)&&x>=0&&x<n))]:[];
const runNat=x=>Number.isInteger(x)&&x>=0?x:0;
/* lee (y sanea) una secuencia de n ejercicios; si el contenido cambió de tamaño se empieza de nuevo */
function runGet(key,n){const R=runs();let r=runFuture(R[key])?RUNMEM[key]:R[key];r=isObj(r)?JSON.parse(JSON.stringify(r)):null;
  if(!r||r.n!==n)r={n,i:0,done:[],att:{},pass:[],rev:null};
  else{r.i=Number.isInteger(r.i)&&r.i>=0&&r.i<=n?r.i:0;r.done=runIdx(r.done,n);r.pass=runIdx(r.pass,n);
    const a={};if(isObj(r.att))for(const[k,v]of Object.entries(r.att)){const i=+k;if(Number.isInteger(i)&&i>=0&&i<n&&Number.isInteger(v)&&v>0)a[i]=v}r.att=a;
    if(isObj(r.rev)){const l=runIdx(r.rev.list,n);r.rev={list:l,i:Number.isInteger(r.rev.i)&&r.rev.i>=0&&r.rev.i<=l.length?r.rev.i:0,miss:runIdx(r.rev.miss,n)}}else r.rev=null}
  delete r.v;delete r.t;return r}
const runErrs=r=>[...new Set(Object.keys(r.att).map(Number).concat(r.pass))].sort((a,b)=>a-b);
/* métricas separadas (B-12 rev2): precisión del primer intento, resueltos tras un error, pendientes e intentos fallidos */
function runStats(r){const e=new Set(runErrs(r)),done=r.done;
  return{first:done.filter(i=>!e.has(i)).length,fixed:done.filter(i=>e.has(i)).length,pend:[...e].filter(i=>!done.includes(i)).length,
    wrong:Object.values(r.att).reduce((a,b)=>a+b,0),seen:new Set(done.concat([...e])).size}}
const pl=(n,s,p)=>n+' '+(n===1?s:(p||s+'s'));
const RUNREG={};
const runBtn=(k,act,l,pri)=>`<button class="btn${pri?' pri':''}" data-run="${act}" data-rk="${k}">${l}</button>`;
function runRestartHtml(k){return RUNREG[k]&&RUNREG[k].ask?`<p class="mut" style="margin-top:12px">¿Empezar de nuevo esta secuencia? Se pierde la posición; tus estadísticas no se borran.</p><div class="row">${runBtn(k,'restart2','Sí, empezar de nuevo')}${runBtn(k,'cancel','Cancelar')}</div>`
  :`<p class="row" style="margin-top:12px">${runBtn(k,'restart','Empezar de nuevo')}</p>`}
/* secuencia fija (preguntas de un tema o de una lección): cfg={n, item:i=>ejercicio} */
function runView(box,key,cfg){if(!box)return;RUNREG[key]=Object.assign(RUNREG[key]||{},{box,cfg});
  const r=runGet(key,cfg.n),rv=r.rev,pos=rv?rv.i:r.i,tot=rv?rv.list.length:cfg.n;
  if(pos>=tot)return runEnd(box,key,cfg,r);
  const idx=rv?rv.list[pos]:pos,m=runStats(r);
  box.innerHTML=`<p class="mut runh" style="margin-top:0"><span class="runpos">${rv?'Repaso de errores: '+(pos+1)+' de '+tot:'Pregunta '+(idx+1)+' de '+cfg.n}</span> · ${pl(r.done.length,'resuelta')}${m.pend?' · '+pl(m.pend,'pendiente'):''}</p><div class="runi"></div>${runFuture(runs()[key])?'<p class="mut">Esta secuencia la guardó una versión más nueva de la app: aquí se recorre sin guardar la posición.</p>':''}${runRestartHtml(key)}`;
  const first=!rv&&!(idx in r.att)&&!r.pass.includes(idx);
  renderEx($('.runi',box),cfg.item(idx),{run:{first,att:r.att[idx]||0},
    onResult:ok=>{const r=runGet(key,cfg.n);if(ok){if(!r.done.includes(idx))r.done.push(idx);if(r.rev)r.rev.i++;else r.i++}else r.att[idx]=(r.att[idx]||0)+1;runPut(key,r);save()},
    onNext:()=>runView(box,key,cfg),onRetry:()=>runView(box,key,cfg),
    onPass:()=>{const r=runGet(key,cfg.n);if(r.rev){if(!r.rev.miss.includes(idx))r.rev.miss.push(idx);r.rev.i++}else{if(!r.pass.includes(idx))r.pass.push(idx);r.i++}runPut(key,r);save();runView(box,key,cfg)}})}
function runEnd(box,key,cfg,r){const rv=r.rev,m=runStats(r);let h;
  if(rv){const left=rv.miss;h=`<h3>Repaso terminado</h3><p>${rv.list.length-left.length} de ${pl(rv.list.length,'resuelto')} en este repaso.${left.length?' Quedan '+pl(left.length,'pendiente')+'.':''}</p>`+
    `<p class="mut runm">${runMetrics(cfg.n,m)}</p><div class="row">${left.length?runBtn(key,'rev2','Repasar los pendientes ('+left.length+')',true):''}</div>`}
  else{const errs=runErrs(r);
    h=`<h3>Secuencia terminada</h3><p class="runm">${runMetrics(cfg.n,m)}</p><div class="row">${errs.length?runBtn(key,'rev','Repasar solo los errores ('+errs.length+')',true):''}</div>`}
  box.innerHTML=`<div class="runend">${h}</div>${runRestartHtml(key)}`}
function runMetrics(n,m){return `${pl(n,'ejercicio')}: ${pl(m.first,'correcto')} al primer intento (precisión ${n?Math.round(100*m.first/n):0} %), ${pl(m.fixed,'resuelto')} tras un error y ${pl(m.pend,'pendiente')} de revisión · ${pl(m.wrong,'intento fallido','intentos fallidos')}.`}
/* ---------- práctica (ejercicios generados): sesión continua guardada en st.prefs.runs.prac ---------- */
function pracRun(){const R=runs(),fut=runFuture(R.prac),x=isObj(fut?RUNMEM.prac:R.prac)?(fut?RUNMEM.prac:R.prac):{},legacy=x.v===undefined;
  const errs=Array.isArray(x.errs)?x.errs.map(e=>legacy?{it:runItem(e),s:'p'}:isObj(e)?{it:runItem(e.it),s:e.s==='f'?'f':'p'}:null).filter(e=>e&&e.it).slice(-RUN_ERRS):[];
  const r={n:runNat(x.n),ok:runNat(x.ok),wrong:runNat(x.wrong),fix:runNat(x.fix),first:x.first!==false,cur:runItem(x.cur),
    mode:MODES.some(m=>m[0]===x.mode)?x.mode:'transform',focus:FOCI.some(f=>f[0]===x.focus)?x.focus:'auto',errs,ended:x.ended===true,cm:typeof x.cm==='string'?x.cm:''};
  if(r.ok>r.n)r.ok=r.n;if(r.fix>r.n-r.ok)r.fix=r.n-r.ok;
  if(isObj(x.rev)){const L=errs.length,list=legacy?errs.map((e,i)=>i):runIdx(x.rev.list,L);r.rev={list,i:Math.min(runNat(x.rev.i),list.length),miss:runIdx(x.rev.miss,L)}}else r.rev=null;
  return r}
const pracPend=r=>r.n-r.ok-r.fix;
function pracSave(r){r.mode=P.mode;r.focus=P.focus;if(P.cont){r.ended=false;r.rev=null;P.cont=false}runPut('prac',r);save()}   // modo y enfoque se guardan con la siguiente acción, no al navegar
const pracFind=(r,it)=>{const j=runCanon(it);return r.errs.findIndex(e=>runCanon(e.it)===j)};
function pracErr(r,it){if(pracFind(r,it)<0){r.errs.push({it:JSON.parse(JSON.stringify(it)),s:'p'});if(r.errs.length>RUN_ERRS)r.errs.shift()}}
function pracFix(r,it){const i=pracFind(r,it);if(i>=0&&r.errs[i].s==='p'){r.errs[i].s='f';r.fix=Math.min(r.fix+1,r.n-r.ok)}}
function runAct(k,a){const g=RUNREG[k];if(!g)return;const r=runGet(k,g.cfg.n);
  if(a==='restart')g.ask=true;else if(a==='cancel')g.ask=false;
  else if(a==='restart2'){g.ask=false;runPut(k,{n:g.cfg.n,i:0,done:[],att:{},pass:[],rev:null});save()}   // única forma de reiniciar: acción voluntaria y confirmada
  else if(a==='rev'){r.rev={list:runErrs(r),i:0,miss:[]};runPut(k,r);save()}
  else if(a==='rev2'&&r.rev){r.rev={list:r.rev.miss.slice(),i:0,miss:[]};runPut(k,r);save()}
  runView(g.box,k,g.cfg)}
/* al adoptar la versión de la cuenta (visor), se conservan en memoria las posiciones de esta pestaña que la cuenta no tiene, SOLO si se
   tocaron después de la versión de la cuenta (t > savedAt): una secuencia anterior a un reinicio hecho en otro dispositivo no vuelve.
   Se guardan con la siguiente respuesta como un cambio normal (adoptar la cuenta no escribe nada). Conflictos entre dispositivos: D6. */
function runCarry(a,since){if(!isObj(a)||!markSameAcct())return false;   // 1.3.0-f: nunca se traen posiciones de otra cuenta
 const b=runs(),nb=Object.assign({},b);let add=false;
  for(const k of Object.keys(a))if(!(k in nb)&&isObj(a[k])&&Number.isInteger(a[k].t)&&a[k].t>(since||0)&&!runsErrors({[k]:a[k]}).length){nb[k]=a[k];add=true}
  if(add){st.prefs.runs=nb;route()}return add}
/* reiniciar, restaurar o deshacer (applyAtomic): nada de la sesión anterior queda en memoria ni en el borrador */
/* 1.3.0-f: el ejercicio mostrado antes de poder usar el borrador (almacenamiento en comprobación, cuenta aún sin leer) se anota cuando ya se puede */
function draftFlush(){if(!RUN_PROBE&&P.cur&&!draftGet(P.cur.key))draftPut(P.cur.key,P.cur.it)}
sgWhenOk(()=>draftFlush());
function runReset(){P.cur=null;P.cont=false;draftNewGen();for(const k of Object.keys(RUNMEM))delete RUNMEM[k];for(const k of Object.keys(RUNREG))RUNREG[k].ask=false}
