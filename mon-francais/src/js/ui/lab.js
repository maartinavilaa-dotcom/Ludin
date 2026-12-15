/* ============ laboratorio ============ */
const PRESETS=[['parler',0,'Je parle français.'],['manger',0,'Je mange une pomme.'],['vouloir',0,'Je veux un café.'],['etre',0,"Je suis à l'école."],['avoir',0,"J'ai un livre."],['aller',0,'Je vais à la bibliothèque.']];
let lab=Object.assign({pron:'je',verb:'parler',modal:'',tense:'pres',neg:false,q:false,qt:'ec',ci:0},st.prefs.lab||{});
const labO=()=>fixO({pron:lab.pron,verb:lab.verb,modal:lab.modal,tense:lab.tense,neg:lab.neg,q:lab.q?lab.qt:null,ci:lab.ci});
function explain(o,b){
  const L=[],v=V[o.verb],c=b.comp,sp=splitEnd(b.conj,b.ck,o.tense);
  if(o.modal==='faut'){L.push('<b>Il faut</b> es impersonal: el <span class=fr>il</span> no es nadie y no cambia con la persona. Después va siempre un infinitivo: <span class=fr>il faut '+v.inf+'</span>.');if(o.tense==='cond')L.push('<span class=fr>Il faudrait</span> es el condicional de il faut: suaviza la obligación («habría que»).');if(o.neg)L.push('<span class=fr>Il ne faut pas</span> = <b>no se debe</b> (prohibición), no «no es necesario».')}
  else if(o.tense==='imp'){L.push('<b>Imperativo</b>: no hay pronombre sujeto. Solo existe con tu, nous y vous.');if(o.pron==='tu'&&(v.g===1||o.verb==='aller'))L.push('Con tu, los verbos en -er (y aller) pierden la -s: <span class=fr>tu '+v.pres[1]+'</span> → <span class=fr>'+cap(v.imp[0])+' !</span>')}
  else{
    if(o.pron!=='je')L.push('Sujeto <span class=fr>'+o.pron+'</span>: el verbo conjugado cambia de persona → <span class=fr>'+formHtml(b.conj,b.ck,o.tense,true)+'</span>.'+(o.pron==='on'?' Aunque on significa «nosotros», se conjuga como il / elle.':''));
    if(o.modal)L.push('Añadiste <span class=fr>'+o.modal+'</span> = '+MODALS[o.modal]+'. Solo se conjuga '+o.modal+' (<span class=fr>'+b.conj+'</span>); <span class=fr>'+v.inf+'</span> se queda en infinitivo. Nunca pongas «de» entre los dos verbos.');
    if(o.tense==='cond')L.push('<b>Condicional</b>: raíz <span class=fr>'+(sp?sp[0]:b.conj)+'-</span> + terminación <span class=fr><b>-'+(sp?sp[1]:'')+'</b></span>. Fíjate en la <b>r</b> antes de la terminación. Sirve para la cortesía, los consejos y las hipótesis.');
  }
  if(o.neg){const el=b.T.some(t=>t.w0==='ne'&&t.el);L.push('<b>Negación</b>: <span class=fr>'+(el?"n'":'ne')+'</span> va antes del verbo conjugado (<span class=fr>'+b.conj+'</span>) y <span class=fr>pas</span> justo después.'+(el?" (ne → n' delante de vocal)":'')+(o.modal?' El infinitivo <span class=fr>'+v.inf+'</span> queda después de pas.':''));
    if(c[3])L.push('En negativo, <span class=fr>'+c[0]+'</span> → <span class=fr><b>'+c[3]+'</b></span> (un, une, des, du, de la → de).');else L.push('El complemento <span class=fr>'+c[0]+'</span> no cambia: solo cambian un, une, des, du, de la y de l\'.')}
  if(o.q==='ec')L.push('<b>Pregunta con est-ce que</b>: se coloca delante de la oración y el orden no cambia.'+(b.T[0].el?" que → qu' delante de vocal.":''));
  if(o.q==='int')L.push('<b>Pregunta por entonación</b>: la misma oración con ? y la voz sube al final. Es la forma más oral.');
  if(o.q==='inv')L.push('<b>Inversión</b>: el verbo conjugado y el sujeto cambian de lugar y se unen con guion'+(b.T.some(t=>t.suf&&t.suf.startsWith('-t-'))?'; entre dos vocales se añade <span class=fr>-t-</span>':'')+'. Es la forma más formal.');
  if(b.T.some(t=>t.w0==='je'&&t.el))L.push("<span class=fr>je</span> → <span class=fr>j'</span> delante de vocal o h muda.");
  if(!L.length)L.push('Esta es la <b>oración base</b>: sujeto + verbo en presente + complemento. Cambia una opción a la izquierda para ver qué se transforma.');
  return L;
}
function labTags(o,b){
  const v=V[o.verb],T=[];
  T.push(['Tiempo',o.tense==='imp'?'présent (de l\'impératif)':o.tense==='cond'?'présent (du conditionnel)':'présent']);
  T.push(['Modo',o.tense==='imp'?'impératif':o.tense==='cond'?'conditionnel':'indicatif']);
  T.push(['Forma',o.neg?'négative':'affirmative']);
  T.push(['Tipo',o.q?'interrogative ('+{ec:'est-ce que',int:'entonación',inv:'inversión'}[o.q]+')':o.tense==='imp'?'injonctive (orden)':'déclarative']);
  T.push(['Verbo',v.inf+' · '+(v.g===1?'1er grupo (-er)':v.g===2?'2º grupo (-ir)':'3er grupo (irregular)')]);
  if(o.modal)T.push(['Modal',o.modal==='faut'?'il faut (impersonal)':o.modal]);
  return T.map(t=>`<span class="tag"><b>${t[0]}</b>${esc(t[1])}</span>`).join('');
}
function renderLab(){
  const o=labO(),b=build(o),base=build({verb:o.verb,ci:o.ci,pron:'je',modal:'',tense:'pres',neg:false,q:null}),v=V[o.verb];
  lab.pron=o.pron;lab.modal=o.modal;lab.tense=o.tense;lab.ci=o.ci;if(lab.q&&o.q)lab.qt=o.q;
  const ch=(grp,val,lbl,cur,dis,cls='')=>`<button class="chip ${cls}" data-g="${grp}" data-v="${val}" aria-pressed="${cur}" ${dis?'disabled title="'+esc(dis)+'"':''}>${lbl}</button>`;
  const imp=o.tense==='imp',faut=o.modal==='faut';
  const notes=[];
  if(imp)notes.push('Imperativo: solo tu, nous, vous; sin modal ni pregunta.');
  if(faut)notes.push('Con il faut el sujeto es siempre il.');
  if(lab.verb==='vouloir')notes.push('vouloir es aquí el verbo principal: no se combina con otro modal.');
  if(v.noimp)notes.push(v.inf+' casi no se usa en imperativo.');
  const tab=o.modal==='faut'?conjTable('faut',o.tense):conjTable(b.ck,o.tense,o.pron);
  $('#view').innerHTML=`
  <div class="row" style="justify-content:space-between;margin-bottom:14px"><h1>Laboratoire de grammaire</h1><div class="legend"><span class="fr">Francés</span><span class="es">Traducción</span><span class="ph">Pronunciación</span><span class="chg">Lo que cambia</span></div></div>
  <div class="lab">
   <section class="strip" aria-live="polite">
    <div class="cahier">
     <div class="sent" id="lsent">${tokHtml(b)}</div>
     <p class="tr es">${esc(esShow(b))}</p>
     <p class="prn ph">${esc(b.pron)}</p>
    </div>
    <div class="row" style="margin-top:10px">${sayBtn(b.fr)}<button class="btn sm" id="lreset">Volver a la oración base</button><button class="btn sm" id="lpract">Practicar esta estructura</button></div>
   </section>
   <section class="ctl panel" aria-label="Opciones">
    <div class="grp"><label>Oraciones base</label><div class="chips">${PRESETS.map(p=>`<button class="chip fr" data-preset="${p[0]}|${p[1]}" aria-pressed="${lab.verb===p[0]&&lab.ci===p[1]}">${esc(p[2])}</button>`).join('')}</div></div>
    <div class="grp"><label>Pronombre</label><div class="chips">${PRS.map(p=>ch('pron',p,p,o.pron===p&&!faut,faut?'Con il faut el sujeto es il':imp&&!(p in IMPI)?'El imperativo solo existe con tu, nous, vous':'','fr')).join('')}</div></div>
    <div class="grp"><label>Verbo</label><div class="chips">${VERBS.map(k=>ch('verb',k,V[k].inf,lab.verb===k,'','fr')).join('')}</div></div>
    <div class="grp"><label>Verbo modal</label><div class="chips">${[['','ninguno'],['pouvoir','pouvoir'],['vouloir','vouloir'],['devoir','devoir'],['faut','il faut']].map(([k,l])=>ch('modal',k,l,o.modal===k,imp&&k?'No hay modal en imperativo':(lab.verb==='vouloir'&&k&&k!=='faut')?'vouloir ya es el verbo principal':'',k?'fr':'')).join('')}</div></div>
    <div class="grp"><label>Tiempo / modo</label><div class="chips">${[['pres','Présent'],['cond','Conditionnel'],['imp','Impératif']].map(([k,l])=>ch('tense',k,l,o.tense===k,k==='imp'&&(v.noimp||faut)?'No se usa en imperativo':'')).join('')}</div></div>
    <div class="grp"><label>Forma</label><div class="chips">${ch('neg',0,'Afirmativa',!o.neg)}${ch('neg',1,'Negativa',o.neg)}</div></div>
    <div class="grp"><label>Tipo de oración</label><div class="chips">${ch('q',0,'Declarativa',!o.q,imp?'':'')}${ch('q',1,'Interrogativa',!!o.q,imp?'El imperativo no tiene forma interrogativa':'')}</div>
     ${o.q?`<div class="chips" style="margin-top:6px">${[['ec','Est-ce que'],['int','Entonación'],['inv','Inversión']].map(([k,l])=>ch('qt',k,l,o.q===k,k==='inv'&&o.pron==='je'&&!faut?'Con je casi no se usa la inversión':'')).join('')}</div>`:''}</div>
    <div class="grp"><label>Complemento</label><div class="chips">${v.comps.map((c,i)=>ch('ci',i,c[0],o.ci===i,'','fr')).join('')}</div></div>
    ${notes.length?`<p class="note">${notes.map(esc).join('<br>')}</p>`:''}
   </section>
   <section class="rest">
    <div class="tags">${labTags(o,b)}</div>
    <div class="sec"><h2>Original y transformada</h2>
     <div class="cmp" style="margin-top:10px">
      <div class="cahier"><span class="lbl">Original</span><div class="sent md">${esc(base.fr)}</div><p class="es">${esc(base.es[0])}</p><p class="ph prn">${esc(base.pron)}</p></div>
      <div class="cahier"><span class="lbl">Transformada</span><div class="sent md">${tokHtml(b)}</div><p class="es">${esc(esShow(b))}</p><p class="ph prn">${esc(b.pron)}</p></div>
     </div></div>
    <div class="sec"><h2>¿Qué cambió y por qué?</h2><ul class="why">${explain(o,b).map(l=>'<li>'+l+'</li>').join('')}</ul></div>
    <div class="sec"><h2>Tabla de conjugación: ${esc(vname(b.ck))} · ${TN[o.tense]}</h2>${o.modal&&o.modal!=='faut'?'<p class="mut">Se conjuga el modal. '+esc(v.inf)+' queda en infinitivo.</p>':''}${tab}</div>
    <details class="card"><summary>Guía de pronunciación para hispanohablantes</summary><div>
     <ul class="why">
      <li><b class="ph">zh</b> = la «j» francesa, como la «ll» rioplatense: <span class=fr>je</span> (zhë).</li>
      <li><b class="ph">ë</b> = «e» muy breve y relajada: <span class=fr>le, ne, de</span>.</li>
      <li><b class="ph">ü</b> = di «i» con los labios en forma de «u»: <span class=fr>tu</span> (tü).</li>
      <li><b class="ph">ö</b> = di «e» con los labios redondeados: <span class=fr>peux, veux, deux</span>.</li>
      <li><b class="ph">õ, ã, ẽ</b> = vocales nasales: el aire sale también por la nariz y la «n» no se pronuncia: <span class=fr>on, an / en, in / ain</span>.</li>
      <li><b>Letras mudas</b>: la -e, -es, -ent final de los verbos, la -s del plural y casi todas las consonantes finales (parlent = parl).</li>
      <li><b>Liaison</b>: una consonante muda se une con la vocal siguiente: <span class=fr>nous‿avons</span> (nu zavõ), <span class=fr>ils‿ont</span> (il zõ) ≠ <span class=fr>ils sont</span> (il sõ).</li>
      <li><b>Terminaciones</b>: parle / parles / parlent suenan igual; parlons (-õ) y parlez (-é) sí se oyen. En condicional, -rais / -rait = «ré».</li>
     </ul><p class="mut">La pronunciación escrita es aproximada: usa siempre el botón Escuchar como referencia.</p></div></details>
   </section>
  </div>`;
}
function labClick(e){
  const p=e.target.closest('[data-preset]');if(p){const[vb,ci]=p.dataset.preset.split('|');lab.verb=vb;lab.ci=+ci;lab.modal='';lab.tense='pres';lab.neg=false;lab.q=false;lab.pron='je';return labUpd()}
  const c=e.target.closest('.chip[data-g]');if(!c||c.disabled)return;
  const g=c.dataset.g,val=c.dataset.v;
  if(g==='pron')lab.pron=val;else if(g==='verb'){lab.verb=val;lab.ci=0;if(val==='vouloir'&&lab.modal!=='faut')lab.modal=''}else if(g==='modal')lab.modal=val;else if(g==='tense')lab.tense=val;else if(g==='neg')lab.neg=val==='1';else if(g==='q')lab.q=val==='1';else if(g==='qt')lab.qt=val;else if(g==='ci')lab.ci=+val;
  labUpd();
}
function labUpd(){const y=window.scrollY;st.prefs.lab=lab;save();renderLab();window.scrollTo(0,y)}
