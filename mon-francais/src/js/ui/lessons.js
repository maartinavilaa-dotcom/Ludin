/* ============ temario y lecciones ============ */
let tFilter='all';
function renderTemario(){
  const cnt=k=>TOPICS.filter(t=>topicSt(t.id)===k).length;
  $('#view').innerHTML=`<div class="row" style="justify-content:space-between;gap:12px"><div><h1>Temario</h1><p class="mut">27 temas en 14 módulos, según lo estudiado hasta el 12-04-2026. Haber visto un tema no significa dominarlo: cambia el estado cuando tú lo decidas.</p></div></div>
  <div class="chips" style="margin:12px 0 18px">${[['all','Todos ('+TOPICS.length+')'],...STS.map(([k,l])=>[k,l+' ('+cnt(k)+')'])].map(([k,l])=>`<button class="chip" data-tf="${k}" aria-pressed="${tFilter===k}">${l}</button>`).join('')}</div>
  <div class="mods">${MODS.map(([n,fr,es])=>{const ts=TOPICS.filter(t=>t.m===n&&(tFilter==='all'||topicSt(t.id)===tFilter));if(!ts.length)return'';const all=TOPICS.filter(t=>t.m===n);const dom=all.filter(t=>topicSt(t.id)==='dom').length;
   return `<section class="mod"><h3>${esc(fr)}<small>Módulo ${n} · ${esc(es)} · ${dom}/${all.length} dominados</small></h3><div class="bar" style="margin:10px 0 4px"><i style="width:${Math.round(100*dom/all.length)}%"></i></div>
   ${ts.map(t=>{const s=st.stats.topics[t.id];return `<div class="trow"><a href="#tema-${t.id}" class="fr">${esc(t.fr)}<small>${esc(t.es)}${s&&s.n?' · '+Math.round(100*s.ok/s.n)+' % de aciertos ('+s.n+')':''}</small></a>${stSelect(t.id,topicSt(t.id),STS)}</div>`}).join('')}</section>`}).join('')}</div>
  <p class="mut" style="margin-top:20px">Los contenidos que aún no has estudiado están en <a href="#futuro">Más adelante</a> y no se mezclan con tus ejercicios.</p>`;
}
let quizState={};
function renderTopic(id){
  const t=TBY[id];if(!t){location.hash='temario';return}
  const s=st.stats.topics[id],acc=s&&s.n?Math.round(100*s.ok/s.n):null;
  const ready=s&&s.n>=15&&acc>=85&&topicSt(id)!=='dom';
  const tb=t.tb.v?conjTable(t.tb.v,t.tb.t,'je'):`<div class="scroll"><table class="tbl"><thead><tr>${t.tb.h.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${t.tb.r.map(r=>'<tr>'+r.map((c,i)=>`<td class="${t.tb.k[i]||''}">${c}</td>`).join('')+'</tr>').join('')}</tbody></table></div>`;
  const ex=(e,l)=>`<div class="cahier" style="margin-top:10px"><span class="lbl">${l}</span><div class="sent md">${esc(e[0])}</div><p class="es">${esc(e[1])}</p><p class="ph prn">${esc(e[2])}</p>${sayBtn(e[0])}</div>`;
  const i=TOPICS.indexOf(t),prev=TOPICS[i-1],next=TOPICS[i+1];
  $('#view').innerHTML=`<p><a href="#temario">← Temario</a> · Módulo ${t.m}: ${esc(MODS[t.m-1][1])}</p>
  <div class="row" style="justify-content:space-between;align-items:flex-start;gap:16px"><div style="flex:1 1 420px"><h1 class="fr">${esc(t.fr)}</h1><p class="es" style="font-size:19px;margin-top:6px">${esc(t.es)}</p></div>
   <div class="panel" style="flex:0 1 300px"><span class="lbl">Estado</span>${stSelect(t.id,topicSt(t.id),STS)}<p class="mut" style="font-size:14px">${acc===null?'Aún sin ejercicios registrados.':acc+' % de aciertos en '+s.n+' ejercicios.'}</p>${ready?'<p class="es" style="font-size:14px">Con tus resultados, podrías marcarlo como dominado.</p>':''}
   <div class="row">${t.pr?`<button class="btn sm pri" data-practice="${t.pr}">Practicar este tema</button>`:''}${t.lab?`<button class="btn sm" data-tolab="${t.id}">Abrir en el laboratorio</button>`:''}</div></div></div>
  <div class="grid2 sec">
   <div class="panel"><h3>Qué es</h3><p>${t.d}</p><h3 style="margin-top:14px">Para qué sirve</h3><p>${t.u}</p></div>
   <div class="panel"><h3>Cuándo se usa</h3><p>${t.w}</p><h3 style="margin-top:14px">Cómo reconocerlo</h3><p>${t.r}</p></div>
  </div>
  <div class="sec"><h2>La regla en una fórmula</h2>${formulaHtml(t.f)}</div>
  <div class="sec"><h2>${t.tb.v?'Tabla de conjugación: '+esc(vname(t.tb.v))+' · '+TN[t.tb.t]:'Tabla'}</h2>${tb}</div>
  <div class="sec"><h2>Ejemplos</h2><div class="grid3">${ex(t.ex[0],'Afirmativa')}${ex(t.ex[1],'Negativa')}${ex(t.ex[2],t.id==='t10'?'Pregunta cortés':'Interrogativa')}</div></div>
  <details class="card" open><summary>Comparación con estructuras parecidas</summary><div><div class="scroll"><table class="tbl"><tbody>${t.c.map(r=>`<tr><td><b>${esc(r[0])}</b></td><td class="fr">${esc(r[1])}</td><td class="es">${esc(r[2])}</td></tr>`).join('')}</tbody></table></div></div></details>
  <details class="card" open><summary>Errores frecuentes</summary><div><div class="scroll"><table class="tbl"><thead><tr><th>Incorrecto</th><th>Correcto</th><th>Por qué</th></tr></thead><tbody>${t.e.map(r=>`<tr><td class="chg"><s>${esc(r[0])}</s></td><td class="fr">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div></div></details>
  <details class="card"><summary>Excepciones y detalles importantes</summary><div><ul class="why">${t.x.map(x=>'<li>'+x+'</li>').join('')}</ul></div></details>
  <div class="sec"><h2>Ejercicios</h2><div class="panel" id="tquiz"></div></div>
  <div class="sec"><h2>Resumen para tu libreta</h2><div class="cahier"><div class="copybox" id="sumtxt">${esc(t.fr)}\n${esc(t.s)}</div></div><div class="row" style="margin-top:8px"><button class="btn sm" id="copysum">Copiar resumen</button></div></div>
  <p class="row" style="justify-content:space-between;margin-top:26px">${prev?`<a href="#tema-${prev.id}">← ${esc(prev.es)}</a>`:'<span></span>'}${next?`<a href="#tema-${next.id}">${esc(next.es)} →</a>`:''}</p>`;
  quizState={id,i:0};runQuiz();
}
function quizItem(t,q){
  const fr=q.c!=='es';const blank=/___/.test(q.q);
  return{mode:'lec',kind:q.o?'mc':'in',iFr:q.iF||(q.o?'Choisissez la bonne réponse.':'Écrivez la réponse.'),iEs:q.iE||(q.o?'Elige la respuesta correcta.':'Escribe la respuesta.'),
   pre:q.txt?`<div class="cahier" style="margin-bottom:8px"><div class="read">${esc(q.txt)}</div></div>`:'',
   show:q.hide?'<span class="mut">Pulsa «Escuchar» y elige.</span>':esc(q.q).replace(/___/g,'<span class="chg">____</span>'),showCls:fr?'fr':'es',
   say:q.say||(fr&&!blank?q.q:null),tr:null,pron:null,hint:'Repasa la tabla y la fórmula de esta lección.',opts:q.o,ans:q.o?q.a:q.a[0],acc:q.a,why:q.w,topics:[t.id],tags:[q.tag||FTAG[t.pr]||'lec-'+t.id],verb:null,isFr:!!q.t};
}
function runQuiz(){const t=TBY[quizState.id],box=$('#tquiz');if(!box)return;const n=t.q.length,i=quizState.i%n;
  box.innerHTML=`<p class="mut" style="margin-top:0">Pregunta ${i+1} de ${n}</p><div id="tqi"></div>`;
  renderEx($('#tqi'),quizItem(t,t.q[i]),{onNext:()=>{quizState.i++;runQuiz()}});
}
