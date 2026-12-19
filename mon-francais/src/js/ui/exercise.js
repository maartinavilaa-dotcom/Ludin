/* ============ renderizador de ejercicios ============ */
function renderEx(box,it,opt){
  opt=opt||{};const exam=!!opt.exam;let done=false,sel=null,sel2=null,built=[];
  /* B-12: con opt.run (secuencias), un error no avanza: explicación + «Réessayer» / «Passer». Las estadísticas solo cuentan el primer intento (run.first).
     La respuesta correcta se muestra a partir del segundo intento fallido (o con «Mostrar respuesta»). */
  const run=opt.run||null,rec=(...a)=>{if(!run||run.first)record(...a)};
  const ansArea=it.kind==='in'?`<input class="exin" id="exin" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Tu respuesta" placeholder="${it.isEs?'Escribe en español…':'Escribe en francés…'}">${it.isEs?'':keysHtml()}`
   :it.kind==='mc'?`<div class="opts">${it.opts.map((o,i)=>`<button class="opt ${it.showCls==='es'&&!it.isFr?'':'fr'}" data-o="${i}" aria-pressed="false">${esc(o)}</button>`).join('')}</div>`
   :it.kind==='recog'?`<div><span class="lbl">Tiempo / modo</span><div class="opts">${[['pres','Présent'],['cond','Conditionnel'],['imp','Impératif']].map(([k,l])=>`<button class="opt" data-r1="${k}" aria-pressed="false">${l}</button>`).join('')}</div></div><div><span class="lbl">Forma</span><div class="opts">${[['a','Afirmativa'],['n','Negativa'],['q','Interrogativa']].map(([k,l])=>`<button class="opt" data-r2="${k}" aria-pressed="false">${l}</button>`).join('')}</div></div>`
   :`<div class="build fr" id="built" aria-label="Tu oración"><span class="mut">Toca las palabras en orden…</span></div><div class="chips" id="pool">${it.chips.map((w,i)=>`<button class="chip fr" data-w="${i}">${esc(w)}</button>`).join('')}</div>`;
  box.innerHTML=`<div class="ex">
   <div class="instr"><span class="fr">${esc(it.iFr)}</span> ${exam?'':`<button class="lnk" data-x="ies">¿Qué me piden?</button>`}<div class="es hide" data-r="ies" style="font-weight:400">${esc(it.iEs)}</div></div>
   ${it.pre||''}
   ${it.show?`<div class="cahier"><div class="sent md ${it.showCls}">${it.show}</div></div>`:''}
   ${exam?'':`<div class="reveal"><p class="es tr hide" data-r="tr">${esc(it.tr||'')}</p><p class="ph prn hide" data-r="ph">${esc(it.pron||'')}</p><p class="hint hide" data-r="hint">Pista: ${esc(it.hint||'')}</p><p class="hide" data-r="ans">Respuesta: <b class="fr">${esc(typeof it.ans==='object'?TN[it.ans.t]+' · '+{a:'afirmativa',n:'negativa',q:'interrogativa'}[it.ans.f]:it.kind==='mc'?it.opts[it.ans]:it.ans)}</b></p></div>`}
   ${ansArea}
   <div class="row">${exam?'':`<button class="btn sm" data-x="tr" ${it.tr?'':'disabled title="No disponible: aquí la traducción es la respuesta"'}>Ver traducción</button><button class="btn sm" data-x="say" ${it.say?'':'disabled title="No disponible en este ejercicio"'}>${it.sayLbl||'Escuchar'}</button><button class="btn sm" data-x="ph" ${it.pron?'':'disabled title="No disponible en este ejercicio"'}>Ver pronunciación</button><button class="btn sm" data-x="hint">Pista</button><button class="btn sm" data-x="show">Mostrar respuesta</button>`}${run&&!exam?'<button class="btn sm passm" data-x="pass" title="Continuar y dejar este ejercicio pendiente de revisión">Passer</button>':''}
   ${!exam&&it.hide?'':''}<button class="btn pri" data-x="check">${exam?'Siguiente':'Comprobar'}</button></div>
   <div class="fb hide" aria-live="polite"></div></div>`;
  if(it.hide||it.kind==='mc'&&it.say&&!it.show){}
  const inp=$('#exin',box);if(inp&&it.prefill)inp.value=it.prefill;
  if(inp&&!opt.noFocus&&matchMedia('(min-width:860px)').matches)inp.focus();
  const fb=$('.fb',box);
  const userVal=()=>it.kind==='in'?inp.value:it.kind==='mc'?sel:it.kind==='recog'?{t:sel,f:sel2}:(built.map(i=>it.chips[i]).join(' ')+it.end);
  const evaluate=()=>{
    const u=userVal();
    if(it.kind==='mc'){if(u===null)return{empty:1};const ok=+u===it.ans;return ok?{ok:1,good:[it.why]}:{ok:0,good:[],bad:[{m:it.why,tag:it.tags[0]}]}}
    if(it.kind==='recog'){if(!u.t||!u.f)return{empty:1,msg:'Elige el tiempo y la forma.'};const g=[],b=[];
      if(u.t===it.ans.t)g.push('Tiempo / modo: <b>'+TN[u.t]+'</b>');else b.push({m:'Es <b>'+TN[it.ans.t]+'</b>, no '+TN[u.t]+'. '+(it.ans.t==='cond'?'Fíjate en la r + -ais / -ait / -ions.':it.ans.t==='imp'?'No hay sujeto: es una orden.':'No hay r antes de la terminación.'),tag:(u.t==='cond'||it.ans.t==='cond')?'pres-cond':'tense-id'});
      const FN={a:'afirmativa',n:'negativa',q:'interrogativa'};if(u.f===it.ans.f)g.push('Forma: <b>'+FN[u.f]+'</b>');else b.push({m:'La forma es <b>'+FN[it.ans.f]+'</b>. '+(it.ans.f==='n'?'Busca ne… pas.':it.ans.f==='q'?'Mira el ? o est-ce que.':'No hay ne… pas ni pregunta.'),tag:'form-id'});
      return{ok:b.length?0:1,good:g,bad:b}}
    if(it.kind==='order'){if(!built.length)return{empty:1};if(built.length<it.chips.length)return{empty:1,msg:'Usa todas las palabras.'};const r=nrm(u)===nrm(it.ans);if(r)return{ok:1};return it.o?{ok:0,...diagFr(u,it)}:{ok:0,good:[],bad:[{m:'Palabra interrogativa + est-ce que + sujeto + verbo.',tag:'qword'}]}}
    if(it.isConj)return checkConj(u,it);
    if(it.isEs)return checkEs(u,it);
    return checkText(u,it);
  };
  const showFb=(r)=>{
    const ansTxt=it.kind==='mc'?it.opts[it.ans]:it.kind==='recog'?TN[it.ans.t]+' · '+{a:'afirmativa',n:'negativa',q:'interrogativa'}[it.ans.f]:it.ans;
    const cls=r.ok?(r.warn?'mid':'ok'):r.mid?'mid':'bad',hideAns=run&&!r.ok&&!r.shown&&!run.att;
    let diff='';if(!r.ok&&it.kind==='in'&&!it.isConj&&!it.isEs&&!r.mid){const E=new Set(words(ansTxt));diff='<p>Tu respuesta: '+String(inp.value).split(/\s+/).map(w=>E.has(np(w).replace(/'/g,"' ").split(' ')[0])||words(w).every(x=>E.has(x))?'<span class=fr>'+esc(w)+'</span>':'<s class=chg>'+esc(w)+'</s>').join(' ')+'</p>'}
    fb.className='fb '+cls;
    fb.innerHTML=`<h3>${r.ok?(r.warn?'Correcto, con un detalle':'¡Correcto!'):r.mid?'Casi':'Todavía no'}</h3>${run&&!r.ok?`<p class="mut">${r.shown?'Viste la respuesta: el ejercicio queda pendiente de revisión.':hideAns?'Lee la explicación y vuelve a intentarlo, o pulsa «Passer» para seguir.':'Este es tu intento '+(run.att+1)+'.'} <span class="savedln">${esc(savedLine())}</span></p>`:''}${r.ok&&it.kind==='mc'||hideAns?'':`<p>Respuesta correcta: <b class="${it.isEs||it.kind==='mc'&&it.showCls==='es'&&!it.isFr?'es':'fr'}">${esc(ansTxt)}</b> ${it.isEs||!(it.kind==='in'||it.kind==='order')?'':sayBtn(it.ans,'Escuchar')}</p>`}${diff}
     ${r.warn?`<p class="hint">${r.warn}</p>`:''}
     ${(r.good||[]).length?`<p class="lbl" style="margin-top:8px">Lo que hiciste bien</p><ul>${r.good.map(g=>'<li class="g">'+g+'</li>').join('')}</ul>`:''}
     ${(r.bad||[]).length?`<p class="lbl" style="margin-top:8px">Lo que debes revisar</p><ul>${r.bad.map(b=>'<li class="b">'+b.m+(tagInfo(b.tag)?` <a href="#tema-${tagInfo(b.tag)[1]}">Repasar: ${esc(tagInfo(b.tag)[0])}</a>`:'')+'</li>').join('')}</ul>`:''}
     ${it.mode==='fix'&&!r.ok?`<p class="mut">El error era: ${esc(TAGS[it.errTag][0])}.</p>`:''}
     <div class="row" style="margin-top:10px">${run&&!r.ok?'<button class="btn pri" data-x="retry">Réessayer</button><button class="btn" data-x="pass" title="Continuar y dejar este ejercicio pendiente de revisión">Passer</button>':'<button class="btn pri" data-x="next">Siguiente</button>'}</div>`;
    {const pm=$('.passm',box);if(pm)pm.remove()}   // B-12 rev2: un solo «Passer» visible (tras comprobar, el del aviso)
    fb.classList.remove('hide');$('[data-x=next],[data-x=retry]',fb).focus();
  };
  box.onclick=e=>{
    const k=e.target.closest('[data-k]');if(k&&inp){const s=inp.selectionStart??inp.value.length;inp.value=inp.value.slice(0,s)+k.dataset.k+inp.value.slice(inp.selectionEnd??s);inp.focus();inp.selectionStart=inp.selectionEnd=s+k.dataset.k.length;return}
    const sy=e.target.closest('[data-say]');if(sy){speak(sy.dataset.say);return}
    const o=e.target.closest('[data-o]');if(o&&!done){sel=o.dataset.o;$$('[data-o]',box).forEach(b=>b.setAttribute('aria-pressed',b===o));return}
    const r1=e.target.closest('[data-r1]');if(r1&&!done){sel=r1.dataset.r1;$$('[data-r1]',box).forEach(b=>b.setAttribute('aria-pressed',b===r1));return}
    const r2=e.target.closest('[data-r2]');if(r2&&!done){sel2=r2.dataset.r2;$$('[data-r2]',box).forEach(b=>b.setAttribute('aria-pressed',b===r2));return}
    const w=e.target.closest('#pool [data-w]');if(w&&!done){built.push(+w.dataset.w);w.disabled=true;drawBuilt();return}
    const bw=e.target.closest('#built [data-b]');if(bw&&!done){const i=+bw.dataset.b;const wi=built.splice(i,1)[0];$(`#pool [data-w="${wi}"]`,box).disabled=false;drawBuilt();return}
    const x=e.target.closest('[data-x]');if(!x)return;const a=x.dataset.x;
    if(a==='ies'){$('[data-r=ies]',box).classList.toggle('hide');return}
    if(a==='tr'||a==='ph'||a==='hint'){$(`[data-r=${a}]`,box).classList.toggle('hide');return}
    if(a==='say'){speak(it.say);return}
    if(a==='show'){$('[data-r=ans]',box).classList.remove('hide');if(!done){done=true;it.shown=true;rec(it,false,[]);if(opt.onResult)opt.onResult(false);showFb({ok:0,shown:1,good:[],bad:[{m:'Respuesta mostrada: este ejercicio cuenta como no resuelto.',tag:''}]})}return}
    if(a==='next'){opt.onNext&&opt.onNext();return}
    if(a==='retry'){opt.onRetry&&opt.onRetry();return}
    if(a==='pass'){opt.onPass&&opt.onPass();return}
    if(a==='check'){
      if(done&&!exam)return;
      const r=evaluate();
      if(exam){opt.onExam(r,userVal());return}
      if(r.empty){toast(r.msg||'Escribe o elige una respuesta primero.');return}
      done=true;const tags=(r.bad||[]).map(b=>b.tag).filter(Boolean);
      rec(it,!!r.ok,tags.length?tags:(r.ok?[]:it.tags),r.conf);if(opt.onResult)opt.onResult(!!r.ok);
      if(it.kind==='mc'){$$('[data-o]',box).forEach(b=>{if(+b.dataset.o===it.ans&&(r.ok||!run||run.att))b.classList.add('good');else if(b.dataset.o===sel)b.classList.add('badc')})}
      showFb(r);
    }
  };
  function drawBuilt(){$('#built',box).innerHTML=built.length?built.map((wi,i)=>`<button class="chip fr" data-b="${i}">${esc(it.chips[wi])}</button>`).join('')+'<span class="fr" style="font-weight:700">'+esc(it.end.trim())+'</span>':'<span class="mut">Toca las palabras en orden…</span>'}
  if(inp)inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const n=$('[data-x=next],[data-x=retry]',box);if(done&&n)n.click();else $('[data-x=check]',box).click()}};
}
