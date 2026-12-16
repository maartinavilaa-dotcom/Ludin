/* ============ práctica ============ */
const MODES=[['mix','Mixto','Un poco de todo'],['recog','Reconocimiento','¿Qué tiempo y qué forma?'],['conj','Conjugación','Completa el verbo'],['transform','Transformación','Cambia tiempo, forma o tipo'],['translate','Traducción','Español ↔ francés'],['fix','Detección de errores','Encuentra y corrige'],['order','Ordenar palabras','Construye la oración'],['conv','Conversación','Situaciones reales en Québec'],['exam','Simulación de examen','12 preguntas, sin pistas'],['cards','Flashcards','Repetición espaciada']];
const FOCI=[['auto','Mis errores'],['all','Todo'],['modal','Modales'],['cond','Presente / condicional'],['neg','Negación'],['q','Preguntas'],['qword','Palabras interrogativas'],['on','El pronombre on'],['imp','Imperativo'],['faut','Il faut'],['etre-avoir','être / avoir'],['cer-ger','-cer / -ger']];
let P={mode:'transform',focus:'auto',init:false,cur:null,cont:false};   // cont: el usuario eligió otro modo o enfoque tras terminar o repasar (se sigue practicando, sin poner nada a cero)   // B-12: modo, enfoque, contador y ejercicio actual se guardan en st.prefs.runs.prac (pracRun)
function renderPractice(){
  if(!P.init){const r=pracRun(),d=RUN_PROBE?null:draftMode();P.mode=r.mode;P.focus=r.focus;if(d&&MODES.some(m=>m[0]===d[0])&&FOCI.some(f=>f[0]===d[1])){P.mode=d[0];P.focus=d[1]}P.init=!RUN_PROBE}   // las vistas de prueba no fijan el modo
  const m=MODES.find(x=>x[0]===P.mode);
  $('#view').innerHTML=`<div class="row" style="justify-content:space-between;gap:12px"><h1>Práctica</h1><span class="score" id="sscore"></span></div>
  <div class="scrollx" style="margin:14px 0 8px" role="tablist" aria-label="Modo">${MODES.map(([k,l])=>`<button class="chip" data-mode="${k}" aria-pressed="${P.mode===k}">${l}</button>`).join('')}</div>
  ${['conv','cards','exam'].includes(P.mode)?'':`<div class="row" style="margin-bottom:10px"><span class="lbl" style="margin:0">Enfoque:</span><div class="scrollx">${FOCI.map(([k,l])=>`<button class="chip" data-focus="${k}" aria-pressed="${P.focus===k}">${l}</button>`).join('')}</div></div>`}
  <p class="mut" style="margin:4px 0 14px">${esc(m[2])}.${!['conv','cards','exam'].includes(P.mode)&&(P.mode==='mix'||P.focus==='auto')?' «Mis errores» prioriza las reglas en las que más te equivocas (y, al principio, tus dificultades: modales, presente / condicional, negación, preguntas y on).':''}</p>
  <div class="panel" id="pbox"></div>
  <p class="row" style="margin-top:12px"><button class="btn sm" id="pend">Terminar sesión</button></p>`;
  updScore();
  if(P.mode==='conv')return renderConv();
  if(P.mode==='cards')return renderCards();
  if(P.mode==='exam')return renderExam();
  nextItem();
}
function updScore(){const s=$('#sscore');if(!s)return;const r=pracRun(),pd=pracPend(r);
  s.textContent=r.n?`Primer intento: ${r.ok} / ${r.n} correctas`+(r.fix?` · ${r.fix} resuelta${r.fix===1?'':'s'} tras un error`:'')+(pd?` · ${pd} pendiente${pd===1?'':'s'}`:''):''}
/* B-12: el ejercicio mostrado se conserva aunque no se haya respondido (borrador ligado a la práctica guardada, runs.js);
   mostrarlo no cuenta intentos. Un error no avanza: Réessayer o Passer */
function nextItem(){const box=$('#pbox');if(!box)return;const r=pracRun();
  if(!P.cont){if(r.rev)return pracReview();if(r.ended)return endSession()}
  const key=P.mode+'|'+P.focus,held=r.cur&&r.cm===key;let it;
  if(held)it=r.cur;
  else if(P.cur&&P.cur.key===key){it=P.cur.it;if(!RUN_PROBE&&!draftGet(key))draftPut(key,it)}
  else{const d=RUN_PROBE?null:draftGet(key);it=d||runItem(JSON.parse(JSON.stringify(genItem(P.mode,P.focus))));
    if(!RUN_PROBE){P.cur={key,it};if(!d)draftPut(key,it)}}   // las vistas de prueba (probeViews) no tocan el ejercicio mostrado
  let first=held?r.first:true;updScore();
  renderEx(box,JSON.parse(JSON.stringify(it)),{run:{first,att:first?0:1},
    onResult:ok=>{const r=pracRun();
      if(first){first=false;r.n++;if(ok)r.ok++;else{r.wrong++;pracErr(r,it)}}else if(ok)pracFix(r,it);else r.wrong++;
      if(ok){r.cur=null;P.cur=null}else{r.cur=it;r.cm=key;r.first=false}draftClear();pracSave(r);updScore()},
    onNext:nextItem,onRetry:nextItem,
    onPass:()=>{const r=pracRun();if(first){first=false;r.n++}pracErr(r,it);r.cur=null;P.cur=null;draftClear();pracSave(r);updScore();nextItem()}})}
function pracCur(){const r=pracRun(),key=P.mode+'|'+P.focus;if(r.rev&&!P.cont&&r.rev.i<r.rev.list.length)return r.errs[r.rev.list[r.rev.i]].it;return r.cur&&r.cm===key?r.cur:(P.cur&&P.cur.key===key?P.cur.it:null)}   // ejercicio mostrado (guardado o borrador)
const pracPendList=r=>r.errs.map((e,i)=>e.s==='p'?i:-1).filter(i=>i>=0);
/* fin de sesión: resumen sin borrar nada; solo «Empezar otra sesión» pone el contador a cero */
function endSession(){const box=$('#pbox');if(!box)return;P.cont=false;const r=pracRun();if(!r.ended){r.ended=true;pracSave(r)}
  const pd=pracPend(r),L=pracPendList(r).length;
  box.innerHTML=`<h2>Sesión terminada</h2><p class="runm">${r.n?`${r.ok} de ${r.n} correctas al primer intento (precisión ${Math.round(100*r.ok/r.n)} %), ${r.fix} resuelta${r.fix===1?'':'s'} tras un error y ${pd} pendiente${pd===1?'':'s'} · ${r.wrong} intento${r.wrong===1?'':'s'} fallido${r.wrong===1?'':'s'}.`:'No respondiste ningún ejercicio.'}</p>
  <div class="row">${L?'<button class="btn pri" id="prev">Repasar solo los errores ('+L+')</button>':''}<button class="btn" id="pcont">Seguir practicando</button><a class="btn" href="#progreso" style="text-decoration:none">Ver mi progreso</a><button class="btn" id="prestart">Empezar otra sesión</button></div>`;updScore()}
/* repaso: solo los ejercicios pendientes; no cambia la precisión del primer intento, sí los resueltos y los intentos fallidos */
function pracReview(){const box=$('#pbox');if(!box)return;const r=pracRun(),R=r.rev,tot=R.list.length;
  if(R.i>=tot){const left=R.miss.length;box.innerHTML=`<h2>Repaso terminado</h2><p>${tot-left} de ${tot} resuelto${tot===1?'':'s'}.${left?' Quedan '+left+' pendiente'+(left===1?'':'s')+'.':''}</p><div class="row">${left?'<button class="btn pri" id="prev2">Repasar los pendientes ('+left+')</button>':''}<button class="btn" id="pcont">Seguir practicando</button><button class="btn" id="prestart">Empezar otra sesión</button></div>`;updScore();return}
  const j=R.list[R.i],it=r.errs[j].it;
  box.innerHTML=`<p class="mut runh" style="margin-top:0"><span class="runpos">Repaso de errores: ${R.i+1} de ${tot}</span> (no cambia tu precisión del primer intento)</p><div class="runi"></div>`;
  renderEx($('.runi',box),JSON.parse(JSON.stringify(it)),{run:{first:false,att:1},
    onResult:ok=>{const r=pracRun();if(ok){pracFix(r,it);r.rev.i++}else r.wrong++;pracSave(r);updScore()},onNext:pracReview,onRetry:pracReview,
    onPass:()=>{const r=pracRun();if(!r.rev.miss.includes(j))r.rev.miss.push(j);r.rev.i++;pracSave(r);pracReview()}})}
function pracAct(id){P.cont=false;const r=pracRun();
  if(id==='prev'){r.rev={list:pracPendList(r),i:0,miss:[]};pracSave(r);return pracReview()}
  if(id==='prev2'&&r.rev){r.rev={list:r.rev.miss.filter(i=>r.errs[i]&&r.errs[i].s==='p'),i:0,miss:[]};pracSave(r);return pracReview()}
  if(id==='pcont'){r.rev=null;r.ended=false;pracSave(r);return nextItem()}
  if(id==='prestart'){P.cur=null;draftClear();pracSave({mode:P.mode,focus:P.focus});return renderPractice()}}
/* examen */
let EX=null;
function renderExam(){
  if(!EX||EX.fin){const seq=['recog','conj','transform','transform','translate','fix','order','conj','transform','recog','translate','fix'];EX={items:seq.map(m=>GENS[m]('all')||genTransform('all')),i:0,res:[],fin:false};EX.items.forEach(it=>it.mode='exam')}
  if(EX.i>=EX.items.length)return examEnd();
  $('#pbox').innerHTML=`<p class="mut" style="margin-top:0">Pregunta ${EX.i+1} de ${EX.items.length}. Sin pistas, sin traducción y sin audio: como en el examen.</p><div id="exi"></div>`;
  renderEx($('#exi'),EX.items[EX.i],{exam:true,onExam:(r,u)=>{if(r.empty){toast('Responde antes de continuar.');return}EX.res.push({r,u});EX.i++;renderExam()}});
}
function examEnd(){
  EX.fin=true;let ok=0;
  const rows=EX.items.map((it,i)=>{const {r,u}=EX.res[i];if(r.ok)ok++;const tags=(r.bad||[]).map(b=>b.tag).filter(Boolean);record(it,!!r.ok,tags,r.conf);
   const ua=typeof u==='object'&&u?TN[u.t]+' · '+({a:'afirmativa',n:'negativa',q:'interrogativa'}[u.f]||''):it.kind==='mc'?it.opts[u]:u;const ans=it.kind==='recog'?TN[it.ans.t]+' · '+{a:'afirmativa',n:'negativa',q:'interrogativa'}[it.ans.f]:it.ans;
   return `<tr><td>${i+1}</td><td>${esc(it.iEs)}<br><span class="${it.showCls}">${it.show||''}</span></td><td class="${r.ok?'es':'chg'}">${esc(ua)}</td><td class="fr">${esc(ans)}</td><td>${(r.bad||[]).map(b=>b.m).join('<br>')}</td></tr>`}).join('');
  $('#pbox').innerHTML=`<h2>Resultado: ${ok} / ${EX.items.length}</h2><p class="mut">${ok>=10?'Excelente nivel en estas estructuras.':ok>=7?'Buen resultado: repasa las reglas marcadas.':'Repasa las reglas marcadas y vuelve a intentarlo.'}</p>
  <div class="scroll"><table class="tbl"><thead><tr><th>#</th><th>Pregunta</th><th>Tu respuesta</th><th>Correcta</th><th>Revisar</th></tr></thead><tbody>${rows}</tbody></table></div>
  <div class="row" style="margin-top:12px"><button class="btn pri" id="exagain">Nuevo examen</button></div>`;
}
/* conversación */
const CONV=[
{t:'Au café',e:'En el café',s:[["Bonjour ! Qu'est-ce que je vous sers ?","¡Buenos días! ¿Qué le sirvo?",/voudrais|veux|prends|aimerais|un |une /,"Bonjour ! Je voudrais un café, s'il vous plaît."],["Petit, moyen ou grand ?","¿Pequeño, mediano o grande?",/petit|moyen|grand/,"Un moyen, s'il vous plaît."],["Pour ici ou pour emporter ?","¿Para tomar aquí o para llevar?",/ici|emporter/,"Pour emporter, merci."],["Ça fait 3,25 $. Comptant ou carte ?","Son 3,25 $. ¿Efectivo o tarjeta?",/comptant|carte|débit|crédit/,"Par carte, s'il vous plaît."],["Parfait. Bonne journée !","Perfecto. ¡Que tenga un buen día!",/merci|vous aussi|bonne/,"Merci, vous aussi !"]]},
{t:'Demander son chemin',e:'Preguntar una dirección',s:[["Oui ? Je peux vous aider ?","¿Sí? ¿Le puedo ayudar?",/où|cherche|station|métro|rue|excusez/,"Excusez-moi, où est la station de métro, s'il vous plaît ?"],["C'est tout près. Allez tout droit, puis tournez à gauche au feu.","Está muy cerca. Siga recto y luego gire a la izquierda en el semáforo.",/droit|gauche|merci|répéter|compris/,"Tout droit, puis à gauche au feu. Merci !"],["Vous connaissez le quartier ?","¿Conoce el barrio?",/non|oui|nouveau|nouvelle|arrivé/,"Non, je suis nouvelle à Montréal."],["Bienvenue à Montréal ! Bonne journée !","¡Bienvenida a Montreal! ¡Buen día!",/merci|bonne/,"Merci beaucoup, bonne journée !"]]},
{t:"Inscription à l'école",e:'Inscripción en la escuela',s:[["Bonjour ! Quel est votre nom ?","¡Buenos días! ¿Cuál es su nombre?",/appelle|nom|suis/,"Je m'appelle Ana García."],["Pouvez-vous épeler votre nom de famille ?","¿Puede deletrear su apellido?",/[a-z]/,"G - A - R - C - I - A."],["Quelle est votre date de naissance ?","¿Cuál es su fecha de nacimiento?",/\d|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|premier/,"Je suis née le 12 mai 1990."],["Quel est votre numéro de téléphone ?","¿Cuál est su número de teléfono?",/\d|cinq|quatre|un|deux|trois|six|sept|huit|neuf|zéro/,"C'est le 514 555-0123."],["Vous parlez quelles langues ?","¿Qué idiomas habla?",/parle|espagnol|anglais|français/,"Je parle espagnol et un peu français."],["Merci. Le cours commence lundi à 8 h 30.","Gracias. La clase empieza el lunes a las 8:30.",/merci|accord|parfait|lundi/,"Merci beaucoup. À lundi !"]]},
{t:"Demander de l'aide",e:'Pedir ayuda',s:[["Bonjour, je peux vous aider ?","Buenos días, ¿le puedo ayudar?",/besoin|aide|pourriez|pouvez|oui/,"Oui, j'ai besoin d'aide. Pourriez-vous m'aider, s'il vous plaît ?"],["Bien sûr. Quel est le problème ?","Claro. ¿Cuál es el problema?",/comprends|trouve|perdu|mal|formulaire/,"Je ne comprends pas ce formulaire."],["Pas de problème. Vous devez écrire votre adresse ici.","No hay problema. Tiene que escribir su dirección aquí.",/merci|accord|dois|signer|où/,"D'accord. Est-ce que je dois signer aussi ?"],["Oui, ici, en bas de la page.","Sí, aquí, abajo de la página.",/merci/,"Merci beaucoup pour votre aide !"]]},
{t:'Se présenter en classe',e:'Presentarse en clase',s:[["Bonjour ! Présentez-vous, s'il vous plaît.","¡Hola! Preséntese, por favor.",/appelle|suis|nom/,"Bonjour, je m'appelle Carlos. J'ai 34 ans."],["D'où venez-vous ?","¿De dónde viene?",/viens|suis d|du |de |d'/,"Je viens du Mexique."],["Depuis quand êtes-vous au Québec ?","¿Desde cuándo está en Quebec?",/depuis|mois|semaine|an/,"Je suis au Québec depuis deux mois."],["Pourquoi apprenez-vous le français ?","¿Por qué aprende francés?",/parce que|pour|travail|veux/,"Parce que je veux travailler à Montréal."],["Très bien ! Bienvenue dans le cours.","¡Muy bien! Bienvenido al curso.",/merci/,"Merci beaucoup !"]]}];
let CV={si:0,step:0,log:[],waiting:false};
let dict=null,dictBound=false;
function renderConv(){
  const sc=CONV[CV.si],line=sc.s[CV.step];
  $('#pbox').innerHTML=`<div class="chips" style="margin-bottom:12px">${CONV.map((c,i)=>`<button class="chip" data-sc="${i}" aria-pressed="${CV.si===i}">${esc(c.t)}</button>`).join('')}</div>
  <h2 class="fr">${esc(sc.t)} <small class="es" style="font-size:16px;font-weight:400;letter-spacing:0">${esc(sc.e)}</small></h2>
  <div class="chat" style="margin-top:12px">${CV.log.map(l=>`<div class="bubble ${l.me?'me':''}"><span class="${l.me?'fr':'fr'}">${esc(l.t)}</span>${l.fb?`<p class="${l.ok?'es':'hint'}" style="font-size:15px;margin-bottom:0">${l.fb}</p>`:''}</div>`).join('')}
   <div class="bubble"><b class="fr">${esc(line[0])}</b><p class="es hide" data-r="ctr" style="margin-bottom:0">${esc(line[1])}</p><div class="row" style="margin-top:6px">${sayBtn(line[0])}<button class="btn sm" data-x="ctr">Ver traducción</button><button class="btn sm" data-x="cmod">Ver respuesta modelo</button></div><p class="fr hide" data-r="cmod" style="margin-bottom:0">Modelo: ${esc(line[3])}</p></div></div>
  <div style="margin-top:14px"><input class="exin" id="cin" autocomplete="off" spellcheck="false" placeholder="Responde en francés…" aria-label="Tu respuesta">${keysHtml()}
  <div class="row" style="margin-top:8px"><button class="btn pri" id="csend">Responder</button><button class="btn" id="cmic">Dictar</button><span class="mut" id="cmicst" style="font-size:14px"></span></div></div>`;
  const ci=$('#cin');if(matchMedia('(min-width:860px)').matches)ci.focus();
  ci.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#csend').click()}};
}
function convSend(){
  const ci=$('#cin'),v=ci.value.trim();if(!v){toast('Escribe tu respuesta (o pulsa Dictar).');return}
  const sc=CONV[CV.si],line=sc.s[CV.step],ok=line[2].test(na(v.toLowerCase()))||line[2].test(v.toLowerCase());
  const it={mode:'conv',show:esc(line[0]),topics:['t23',CV.si===2||CV.si===4?'t22':CV.si===1?'t19':'t23'],verb:null};
  record(it,ok,ok?[]:['vocab']);   // B-12 rev2: la conversación (respuesta abierta, fuera de B-12) cuenta en las estadísticas, no en la sesión de ejercicios
  CV.log.push({t:line[0]},{t:v,me:1,ok,fb:(ok?'Respuesta comprensible. ':'Tu respuesta no responde del todo a la pregunta. ')+'Modelo: «'+esc(line[3])+'»'});
  CV.step++;if(CV.step>=sc.s.length){CV.log.push({t:'— Fin de «'+sc.t+'». Seguimos con la siguiente situación. —'});CV.si=(CV.si+1)%CONV.length;CV.step=0;if(CV.log.length>24)CV.log=CV.log.slice(-6)}
  renderConv();
}
async function micClick(){
  const stt=$('#cmicst');
  if(!dict){stt.textContent='Dictado no disponible en este navegador o vista: escribe tu respuesta.';return}
  if(!dictBound){dictBound=true;dict.onFinal(({text})=>{const c=$('#cin');if(c)c.value=(c.value?c.value+' ':'')+text});dict.onPartial(({text})=>{const s=$('#cmicst');if(s)s.textContent='… '+text});dict.onState(({state})=>{const s=$('#cmicst'),b=$('#cmic');if(b)b.textContent=state==='listening'?'Detener':'Dictar';if(s&&state!=='listening')s.textContent=''})}
  const b=$('#cmic');if(b.textContent==='Detener'){try{await dict.stop()}catch(e){}return}
  dict.start().catch(e=>{const s=$('#cmicst');if(s)s.textContent=e&&e.code==='not_granted'?'Permiso de micrófono denegado: escribe tu respuesta.':'No se pudo iniciar el dictado.'});
}
/* flashcards */
const RULECARDS=TOPICS.flatMap(t=>t.e.map((e,i)=>({id:ruleCard(t.id,e[0]),k:'rule',f:'¿Qué está mal? «'+e[0]+'»',b:e[1],x:e[2],t:t.id})));
function deck(){
  const c=[];TOPICS.forEach(t=>(t.voc||[]).forEach((v,i)=>c.push({id:vocCard(t.id,v[0]),k:'voc',f:v[0],b:v[1],p:v[2]||'',t:t.id})));
  ['pouvoir','vouloir','devoir'].forEach(m=>['pres','cond'].forEach(tn=>PRS.forEach(p=>{if(p==='elle'||p==='elles')return;const i=PI[p];c.push({id:conjCard(m,tn,p),k:'conj',f:p+' · '+m+' · '+TN[tn],b:p+' '+V[m][tn][i],p:PP[p]+' '+V[m][tn==='pres'?'pp':'cp'][i],es:ESPR[p]+' '+V[m][tn==='pres'?'esP':'esCo'][ESI[p]],t:tn==='cond'?'t09':'t11'})})));
  ['etre','avoir','aller','faire','prendre','venir'].forEach(m=>PRS.forEach(p=>{if(p==='elle'||p==='elles')return;const i=PI[p],f=V[m].pres[i],j=p==='je'&&/^[aeiouh]/.test(f);c.push({id:conjCard(m,'pres',p),k:'conj',f:p+' · '+V[m].inf+' · présent',b:(j?"j'":p+' ')+f,p:(j?'zh':PP[p]+' ')+V[m].pp[i],es:ESPR[p]+' '+V[m].esP[ESI[p]],t:'t08'})}));
  return c.concat(RULECARDS).filter(x=>x.id);   // D4: una carta sin id permanente no se muestra (la prueba ids.lock lo impide)
}
const INT=[0,1,2,4,8,16,30];
let CD={filter:'all',dir:'fr',q:[],cur:null,shown:false,done:0};
function cardQueue(){const now=Date.now(),D=deck().filter(c=>CD.filter==='all'||c.k===CD.filter);const due=D.filter(c=>{const s=st.cards[c.id];return s&&s.d<=now}).sort((a,b)=>st.cards[a.id].b-st.cards[b.id].b);const nw=D.filter(c=>!st.cards[c.id]);return due.concat(shuffle(nw).slice(0,Math.max(0,20-due.length)))}
function renderCards(){
  if(!CD.q.length&&!CD.cur){CD.q=cardQueue()}
  if(!CD.cur)CD.cur=CD.q.shift()||null;
  const all=deck().filter(c=>CD.filter==='all'||c.k===CD.filter),now=Date.now(),dueN=all.filter(c=>st.cards[c.id]&&st.cards[c.id].d<=now).length,learned=all.filter(c=>st.cards[c.id]&&st.cards[c.id].b>=3).length;
  const c=CD.cur;
  const front=c?(CD.dir==='fr'||c.k!=='voc'?c.f:c.b):'',back=c?(c.k==='rule'?c.b:CD.dir==='fr'||c.k!=='voc'?c.b:c.f):'';
  const frontFr=c&&(c.k==='conj'||c.k==='rule'||CD.dir==='fr');
  $('#pbox').innerHTML=`<div class="row" style="justify-content:space-between"><div class="chips">${[['all','Todo'],['voc','Vocabulario'],['conj','Conjugación'],['rule','Reglas']].map(([k,l])=>`<button class="chip" data-cf="${k}" aria-pressed="${CD.filter===k}">${l}</button>`).join('')}</div>
   <div class="chips"><button class="chip" data-cdir="fr" aria-pressed="${CD.dir==='fr'}">Francés → español</button><button class="chip" data-cdir="es" aria-pressed="${CD.dir==='es'}">Español → francés</button></div></div>
   <p class="mut">${all.length} tarjetas · ${learned} aprendidas · ${dueN} para repasar hoy · ${CD.done} vistas en esta sesión</p>
   ${c?`<div class="cahier card3d"><span class="lbl">${{voc:'Vocabulario',conj:'Conjugación',rule:'Regla'}[c.k]} · ${esc(TBY[c.t].es)}</span>
    <div class="sent ${c.k==='rule'?'md ':''}${frontFr?'fr':'es'}">${esc(front)}</div>
    ${CD.shown?`<div class="sent md ${frontFr&&c.k==='voc'?'es':'fr'}">${esc(back)}</div>${c.es?`<p class="es">${esc(c.es)}</p>`:''}${c.x?`<p>${esc(c.x)}</p>`:''}`:''}
    <p class="ph prn hide" data-r="cph">${esc(c.p||'')}</p></div>
    <div class="row" style="margin-top:12px;justify-content:center">${CD.shown?`<button class="btn" data-rate="0">No lo sabía</button><button class="btn" data-rate="1">Difícil</button><button class="btn pri" data-rate="2">Lo sabía</button><button class="btn" data-rate="3">Fácil</button>`:`<button class="btn pri" data-x="cflip">Mostrar respuesta</button>`}
    <button class="btn sm" data-csay="1">Escuchar</button><button class="btn sm" data-x="cph" ${c.p?'':'disabled title="Usa Escuchar"'}>Ver pronunciación</button></div>`
   :`<div class="cahier card3d"><div class="sent md fr">Bravo !</div><p>No quedan tarjetas pendientes en este grupo por hoy.</p><button class="btn" data-x="cmore">Repasar más tarjetas nuevas</button></div>`}`;
}
function rateCard(r){const c=CD.cur;if(!c)return;const s=st.cards[c.id]||{b:0,d:0};if(r===0){s.b=0;s.d=Date.now();CD.q.splice(Math.min(3,CD.q.length),0,c)}else{s.b=Math.min(6,s.b+(r===3?2:r===2?1:0));s.d=Date.now()+INT[s.b]*864e5}st.cards[c.id]=s;CD.done++;const it={mode:'cards',show:esc(c.f),topics:[c.t],verb:null};record(it,r>=2,r>=2?[]:[c.k==='conj'?'conj':c.k==='rule'?TAGS[TBY[c.t].pr]?TBY[c.t].pr:'vocab':'vocab']);CD.cur=null;CD.shown=false;renderCards()}
