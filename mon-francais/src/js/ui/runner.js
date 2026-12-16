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
const RUN_ERRS=20;let RUN_PROBE=false;
/* lectura sin efectos (también al dibujar las vistas de prueba de restaurar o migrar: probeViews); solo los gestos del usuario escriben */
function runs(){return isObj(st.prefs.runs)?st.prefs.runs:{}}
function runPut(key,r){if(RUN_PROBE)return;if(!isObj(st.prefs.runs))st.prefs.runs={};st.prefs.runs[key]=r}
const runIdx=(a,n)=>Array.isArray(a)?[...new Set(a.filter(x=>Number.isInteger(x)&&x>=0&&x<n))]:[];
const runNat=x=>Number.isInteger(x)&&x>=0?x:0;
/* lee (y sanea) una secuencia de n ejercicios; si el contenido cambió de tamaño se empieza de nuevo */
function runGet(key,n){const R=runs();let r=R[key];
  if(!isObj(r)||r.n!==n)r={n,i:0,done:[],att:{},pass:[],rev:null};
  else{r.i=Number.isInteger(r.i)&&r.i>=0&&r.i<=n?r.i:0;r.done=runIdx(r.done,n);r.pass=runIdx(r.pass,n);
    const a={};if(isObj(r.att))for(const[k,v]of Object.entries(r.att)){const i=+k;if(Number.isInteger(i)&&i>=0&&i<n&&Number.isInteger(v)&&v>0)a[i]=v}r.att=a;
    if(isObj(r.rev)){const l=runIdx(r.rev.list,n);r.rev={list:l,i:Number.isInteger(r.rev.i)&&r.rev.i>=0&&r.rev.i<=l.length?r.rev.i:0,miss:runIdx(r.rev.miss,n)}}else r.rev=null}
  return r}
const runErrs=r=>[...new Set(Object.keys(r.att).map(Number).concat(r.pass))].sort((a,b)=>a-b);
const RUNREG={};
const runBtn=(k,act,l,pri)=>`<button class="btn${pri?' pri':''}" data-run="${act}" data-rk="${k}">${l}</button>`;
function runRestartHtml(k){return RUNREG[k]&&RUNREG[k].ask?`<p class="mut" style="margin-top:12px">¿Empezar de nuevo esta secuencia? Se pierde la posición; tus estadísticas no se borran.</p><div class="row">${runBtn(k,'restart2','Sí, empezar de nuevo')}${runBtn(k,'cancel','Cancelar')}</div>`
  :`<p class="row" style="margin-top:12px">${runBtn(k,'restart','Empezar de nuevo')}</p>`}
/* secuencia fija (preguntas de un tema o de una lección): cfg={n, item:i=>ejercicio} */
function runView(box,key,cfg){if(!box)return;RUNREG[key]=Object.assign(RUNREG[key]||{},{box,cfg});
  const r=runGet(key,cfg.n),rv=r.rev,pos=rv?rv.i:r.i,tot=rv?rv.list.length:cfg.n;
  if(pos>=tot)return runEnd(box,key,cfg,r);
  const idx=rv?rv.list[pos]:pos,errs=runErrs(r);
  box.innerHTML=`<p class="mut runh" style="margin-top:0"><span class="runpos">${rv?'Repaso de errores: '+(pos+1)+' de '+tot:'Pregunta '+(idx+1)+' de '+cfg.n}</span> · ${r.done.length} resuelta${r.done.length===1?'':'s'}${errs.length?' · '+errs.length+' para repasar':''}</p><div class="runi"></div>${runRestartHtml(key)}`;
  const first=!rv&&!(idx in r.att)&&!r.pass.includes(idx);
  renderEx($('.runi',box),cfg.item(idx),{run:{first,att:r.att[idx]||0},
    onResult:ok=>{const r=runGet(key,cfg.n);if(ok){if(!r.done.includes(idx))r.done.push(idx);if(r.rev)r.rev.i++;else r.i++}else r.att[idx]=(r.att[idx]||0)+1;runPut(key,r);save()},
    onNext:()=>runView(box,key,cfg),onRetry:()=>runView(box,key,cfg),
    onPass:()=>{const r=runGet(key,cfg.n);if(r.rev){if(!r.rev.miss.includes(idx))r.rev.miss.push(idx);r.rev.i++}else{if(!r.pass.includes(idx))r.pass.push(idx);r.i++}runPut(key,r);save();runView(box,key,cfg)}})}
function runEnd(box,key,cfg,r){const rv=r.rev;let h;
  if(rv){const left=rv.miss;h=`<h3>Repaso terminado</h3><p>${rv.list.length-left.length} de ${rv.list.length} resuelto${rv.list.length===1?'':'s'}.${left.length?' Quedan '+left.length+' pendiente'+(left.length===1?'':'s')+'.':''}</p><div class="row">${left.length?runBtn(key,'rev2','Repasar los pendientes ('+left.length+')',true):''}</div>`}
  else{const errs=runErrs(r),f1=r.done.filter(i=>!(i in r.att)).length,pend=r.pass.filter(i=>!r.done.includes(i)).length;
    h=`<h3>Secuencia terminada</h3><p>${cfg.n} ejercicio${cfg.n===1?'':'s'}: ${f1} correcto${f1===1?'':'s'} a la primera, ${r.done.length-f1} resuelto${r.done.length-f1===1?'':'s'} tras reintentar y ${pend} pendiente${pend===1?'':'s'} de revisión.</p><div class="row">${errs.length?runBtn(key,'rev','Repasar solo los errores ('+errs.length+')',true):''}</div>`}
  box.innerHTML=`<div class="runend">${h}</div>${runRestartHtml(key)}`}
/* ---------- práctica (ejercicios generados): sesión continua guardada en st.prefs.runs.prac ---------- */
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
function pracRun(){const R=runs(),x=isObj(R.prac)?R.prac:{};const r={n:runNat(x.n),ok:runNat(x.ok),first:x.first!==false,cur:runItem(x.cur),
    mode:MODES.some(m=>m[0]===x.mode)?x.mode:'transform',focus:FOCI.some(f=>f[0]===x.focus)?x.focus:'auto',
    errs:Array.isArray(x.errs)?x.errs.map(runItem).filter(Boolean).slice(-RUN_ERRS):[],ended:x.ended===true,cm:typeof x.cm==='string'?x.cm:''};
  if(r.ok>r.n)r.ok=r.n;r.rev=isObj(x.rev)?{i:Math.min(runNat(x.rev.i),r.errs.length),miss:runIdx(x.rev.miss,r.errs.length)}:null;
  return r}
function pracSave(r){r.mode=P.mode;r.focus=P.focus;if(P.cont){r.ended=false;r.rev=null;P.cont=false}runPut('prac',r);save()}   // modo y enfoque se guardan con la siguiente acción, no al navegar
function pracErr(r,it){const j=JSON.stringify(it);if(!r.errs.some(e=>JSON.stringify(e)===j)){r.errs.push(JSON.parse(j));if(r.errs.length>RUN_ERRS)r.errs.shift()}}
function runAct(k,a){const g=RUNREG[k];if(!g)return;const r=runGet(k,g.cfg.n);
  if(a==='restart')g.ask=true;else if(a==='cancel')g.ask=false;
  else if(a==='restart2'){g.ask=false;runPut(k,{n:g.cfg.n,i:0,done:[],att:{},pass:[],rev:null});save()}   // única forma de reiniciar: acción voluntaria y confirmada
  else if(a==='rev'){r.rev={list:runErrs(r),i:0,miss:[]};runPut(k,r);save()}
  else if(a==='rev2'&&r.rev){r.rev={list:r.rev.miss.slice(),i:0,miss:[]};runPut(k,r);save()}
  runView(g.box,k,g.cfg)}
/* al adoptar la versión de la cuenta (visor), las posiciones de esta pestaña que la cuenta no tiene se conservan como un cambio local
   normal (se guardan y se envían después; nunca se marcan como confirmadas sin escribirlas) */
function runCarry(a){if(!isObj(a))return false;const b=runs(),nb=Object.assign({},b);let add=false;
  for(const k of Object.keys(a))if(!(k in nb)&&isObj(a[k])){nb[k]=a[k];add=true}
  if(add){st.prefs.runs=nb;route()}return add}   // solo en memoria: se guarda con la siguiente respuesta (adoptar la cuenta no provoca escrituras)
