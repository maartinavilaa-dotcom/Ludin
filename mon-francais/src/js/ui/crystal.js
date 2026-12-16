/* ============ Crystal (F2): apariencia, navegación de 5 grupos y vistas nuevas ============ */
/* Apariencia (D7 absorbida en F2): prefs.ui = {theme: auto|light|dark, transparency: normal|reduce}. Ausente = auto / normal.
   Se guarda con el progreso (sobrevive a recargar, exportar, restaurar y sincronizar); la 1.1.2 la ignora. */
const uiPref=()=>Object.assign({theme:'auto',transparency:'normal'},(st.prefs&&st.prefs.ui)||{});
function applyUi(){const u=uiPref(),r=document.documentElement;r.setAttribute('data-theme',UI_THEMES.includes(u.theme)?u.theme:'auto');
  if(u.transparency==='reduce')r.setAttribute('data-transparency','reduce');else r.removeAttribute('data-transparency');
  $$('#uitheme [data-ui-theme]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.uiTheme===u.theme));
  $$('#uitransp [data-ui-transp]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.uiTransp===u.transparency))}
function setUi(k,v){st.prefs.ui=Object.assign({},st.prefs.ui||{},{[k]:v});save();applyUi()}
document.addEventListener('click',e=>{const t=e.target.closest('#uitheme [data-ui-theme]');if(t){setUi('theme',t.dataset.uiTheme);return}
  const r=e.target.closest('#uitransp [data-ui-transp]');if(r){setUi('transparency',r.dataset.uiTransp);toast(r.dataset.uiTransp==='reduce'?'Transparencia reducida: superficies opacas.':'Transparencia normal.')}});
/* imprimir: los desplegables se abren solo durante la impresión y vuelven a su estado */
let _printOpen=[];addEventListener('beforeprint',()=>{_printOpen=$$('details:not([open])');_printOpen.forEach(d=>d.open=true)});
addEventListener('afterprint',()=>{_printOpen.forEach(d=>d.open=false);_printOpen=[]});
/* ---------- grupos y subsecciones ---------- */
const GROUPS={hoy:[],parcours:[['temario','Temario'],['clases','Clases en cours'],['futuro','Más adelante']],
  biblio:[['biblio-verbes','Verbes'],['biblio-pron','Prononciation'],['biblio-voc','Vocabulaire'],['biblio-gram','Grammaire']],
  pratique:[['labo','Laboratorio'],['practica','Ejercicios']],progres:[]};
function groupOf(h){if(h==='hoy')return'hoy';if(/^(temario|tema-|futuro|clases|lec-)/.test(h))return'parcours';if(h.startsWith('biblio'))return'biblio';
  if(h==='labo'||h==='practica')return'pratique';if(h==='progreso')return'progres';return'hoy'}
function navSync(h){const g=groupOf(h);
  $$('#nav a').forEach(a=>{const on=a.dataset.grp===g;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  const L=GROUPS[g],box=$('#subnav');if(!box)return;if(!L.length){box.hidden=true;box.innerHTML='';return}
  const cur=h.startsWith('tema-')?'temario':h.startsWith('lec-')?'clases':h==='biblio'?'':h;
  box.hidden=false;box.innerHTML=`<nav class="segc" aria-label="Subsecciones">${L.map(([k,l])=>`<a href="#${k}"${k===cur?' class="on" aria-current="page"':''}>${l}</a>`).join('')}</nav>`}
/* ---------- estados declarados: registro de clases ---------- */
/* Un tema declarado en clase se muestra «En cours» SOLO mientras la persona no haya elegido otro estado: su elección guardada manda.
   No se escribe nada en el progreso. Los temas «Más adelante» de la clase usan el valor 'ref' (En cours) como valor por defecto. */
const CLASS_DECL=(()=>{const m={};CLASS_LOG.forEach(c=>c.temas.forEach(t=>{m[t]={valor:c.declarado,fecha:c.fecha,clase:c.id}}));return m})();
const fdateUS=d=>{   /* 2026-12-16 → 12-16-2026 (formato del usuario) */const[y,m,x]=d.split('-');return m+'-'+x+'-'+y};
const futSt=i=>{const k='f'+i,s=st.future[k];return s!==undefined?s:(CLASS_DECL[k]?'ref':FUT[i][4])};
const coursBadge=(id,saved)=>{const c=CLASS_DECL[id];return c&&!saved?`<span class="badge cours" title="Declarado en clase; no es dominio demostrado">En cours · clase del ${fdateUS(c.fecha)}</span>`:''};
/* ---------- Aujourd'hui ---------- */
function renderHoy(){const now=new Date(),td=now.toDateString(),H=st.hist.filter(h=>new Date(h.d).toDateString()===td),ok=H.filter(h=>h.ok).length;
  const fecha=now.toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long'});
  const apr=TOPICS.filter(t=>topicSt(t.id)==='apr').slice(0,6);
  const lesson=LESSONS[0],c16=CLASS_LOG.find(c=>c.fecha==='2026-12-16'),cph=CLASS_LOG.find(c=>c.temas.some(t=>t.startsWith('ptema:')));
  const f0=futSt(0),f2=futSt(2),fpOn=DECL_OF.future[f0]==='cours'||DECL_OF.future[f2]==='cours';
  $('#view').innerHTML=`<h1>Aujourd’hui</h1><p class="mut" style="margin-top:6px">${esc(fecha.charAt(0).toUpperCase()+fecha.slice(1))}</p>
  <div class="sec"><h2>En cours</h2><p class="mut">Temas que estás viendo en clase o que marcaste «En cours». Es un estado declarado, no dominio demostrado.</p>
   <div class="cards" style="margin-top:12px">
    ${fpOn?`<a class="cardl" href="#lec-fppc"><span class="badge cours">En cours · clase del ${fdateUS(c16.fecha)}</span><b style="margin-top:8px">Futur proche · Présent continu</b><small>Je vais parler · Je suis en train de parler</small></a>`:''}
    <a class="cardl" href="#biblio-pron"><span class="badge cours">En cours · clase del ${fdateUS(cph.fecha)}</span><b style="margin-top:8px">Phonétique</b><small>${cph.temas.length} temas: G dura y suave, GN, Z, H, liaison, elisión, -ent</small></a>
    ${apr.map(t=>`<a class="cardl" href="#tema-${t.id}"><span class="badge cours">En cours</span><b style="margin-top:8px">${esc(t.fr)}</b><small>${esc(t.es)}</small></a>`).join('')}
   </div></div>
  <div class="sec"><h2>Hoy</h2><div class="kpis"><div class="kpi"><b>${H.length}</b><span>ejercicios hoy</span></div><div class="kpi"><b>${H.length?Math.round(100*ok/H.length)+' %':'—'}</b><span>aciertos hoy</span></div><div class="kpi"><b>${st.stats.n}</b><span>ejercicios en total</span></div></div></div>
  <div class="sec"><h2>Seguir practicando</h2><div class="row"><button class="btn pri" data-gomode="mix">Práctica mixta</button><button class="btn" data-gomode="cards">Cartas</button><a class="btn" href="#labo" style="text-decoration:none;display:inline-flex;align-items:center">Laboratorio</a><a class="btn" href="#lec-fppc" style="text-decoration:none;display:inline-flex;align-items:center">Lección de la clase</a></div></div>`}
/* ---------- Clases en cours ---------- */
function renderClases(){
  $('#view').innerHTML=`<h1>Clases en cours</h1><p class="mut" style="max-width:68ch">Registro de lo visto en clase. Cada tema aparece «En cours» hasta que tú elijas otro estado; tu elección guardada siempre manda.</p>
  ${CLASS_LOG.slice().reverse().map(c=>{const fon=c.temas.some(t=>t.startsWith('ptema:'));
    return `<section class="blk"><div class="blkh"><span class="blkn" aria-hidden="true">${fdateUS(c.fecha).slice(3,5)}</span><h2>Clase del ${fdateUS(c.fecha)}<small>${fon?'Fonética: sonidos y grafías':'Futur proche y présent continu'}</small></h2></div>
     ${fon?`<ul class="why">${c.temas.map(t=>{const p=PH_ALL().find(x=>x.id===t);return `<li><a href="#biblio-pron">${esc(p?p.es:t)}</a> ${coursBadge(t,false)}</li>`}).join('')}</ul>`
      :`<ul class="why">${c.temas.map(t=>{const i=+t.slice(1);return `<li><a href="#lec-fppc">${esc(FUT[i][0])}</a> · ${esc(FUT[i][1])} ${coursBadge(t,st.future[t]!==undefined)}${st.future[t]!==undefined?`<span class="badge">${esc(FST.find(x=>x[0]===st.future[t])[1])} (tu elección)</span>`:''}</li>`}).join('')}</ul>
       <div class="row" style="margin-top:10px"><a class="btn pri" href="#lec-fppc" style="text-decoration:none;display:inline-flex;align-items:center">Abrir la lección</a></div>`}</section>`}).join('')}`}
/* ---------- bloques de lección (À comprendre → À mémoriser → Astuces → À pratiquer) ---------- */
const BLK=[['comprendre','À comprendre','Para entender'],['memo','À mémoriser','Para memorizar'],['astuces','Astuces','Trucos y detalles'],['pratiquer','À pratiquer','Para practicar']];
const blk=(k,html)=>{const i=BLK.findIndex(b=>b[0]===k),b=BLK[i];return `<section class="blk" data-blk="${k}" aria-labelledby="blk-${k}"><div class="blkh"><span class="blkn" aria-hidden="true">${i+1}</span><h2 id="blk-${k}">${b[1]}<small>${b[2]}</small></h2></div>${html}</section>`};
const more=(sum,html,open)=>`<details class="lvl"${open?' open':''}><summary>${sum}</summary><div>${html}</div></details>`;
/* «¿Qué está mal?»: la forma incorrecta solo aparece como ejercicio de corrección; la corrección se despliega */
const fixCard=(bad,good,why)=>`<details class="fix"><summary><span class="lbl">¿Qué está mal?</span> <span class="bad">${esc(bad)}</span></summary><div><p class="fr" style="font-weight:700">✓ ${esc(good)}</p><p>${why}</p></div></details>`;
/* ---------- lección de la clase del 2026-12-16 (lec:futur-proche-present-continu) ---------- */
let fpQ=0;
function fpItem(q){const fr=q.c!=='es',blank=/___/.test(q.q);
  return{mode:'lec',kind:q.o?'mc':'in',iFr:q.iF||(q.o?'Choisissez la bonne réponse.':'Écrivez la réponse.'),iEs:q.iE||(q.o?'Elige la respuesta correcta.':'Escribe la respuesta.'),pre:'',
   show:esc(q.q).replace(/___/g,'<span class="chg">____</span>'),showCls:fr?'fr':'es',say:fr&&!blank?q.q:null,tr:null,pron:null,hint:'Repasa la fórmula y las tablas de esta lección.',
   opts:q.o,ans:q.o?q.a:q.a[0],acc:q.a,why:q.w,topics:[q.tp],tags:[q.tag],verb:null,isFr:!!q.t}}
function runFp(){const box=$('#fpquiz');if(!box)return;const n=FPPC.q.length,i=fpQ%n;
  box.innerHTML=`<p class="mut" style="margin-top:0">Pregunta ${i+1} de ${n}</p><div id="fpqi"></div>`;renderEx($('#fpqi'),fpItem(FPPC.q[i]),{onNext:()=>{fpQ++;runFp()}})}
function renderLesson(){const L=LESSONS[0],c=CLASS_LOG.find(x=>x.leccion===L.id);
  const st2=k=>{const i=+k.slice(1),s=st.future[k];return `<div class="trow"><span><b class="fr">${esc(FUT[i][0])}</b><small>${esc(FUT[i][2])}</small></span><span>${coursBadge(k,s!==undefined)} ${stSelect(k,futSt(i),FST,'data-fst')}</span></div>`};
  const ex=e=>`<div class="cahier" style="margin-top:10px"><div class="sent md">${esc(e[0])}</div><p class="es">${esc(e[1])}</p><p class="ph prn">${esc(e[2])}</p>${sayBtn(e[0])}</div>`;
  $('#view').innerHTML=`<p><a href="#clases">← Clases en cours</a> · Clase del ${fdateUS(c.fecha)}</p>
  <h1 class="fr">Futur proche · Présent continu</h1><p class="es" style="font-size:19px;margin-top:6px">Voy a hablar · Estoy hablando</p>
  <div class="panel sec" style="margin-top:16px"><span class="lbl">Estado declarado (tu elección guardada siempre manda)</span>${st2('f0')}${st2('f2')}
   <p class="mut" style="font-size:14px;margin-top:8px">Objetivos: ${L.objectives.map(esc).join(' · ')}.</p></div>
  ${blk('comprendre',`<p class="simple"><b>En pocas palabras:</b> para un plan cercano usa <b class="fr">aller + infinitivo</b> (<i>futur proche</i>). Para una acción que está pasando ahora mismo usa <b class="fr">être en train de + infinitivo</b> (<i>présent continu</i>).</p>
    <div class="grid2 sec" style="margin-top:14px"><div><h3>Futur proche</h3>${formulaHtml('sujet + !aller au présent + infinitif')}</div><div><h3>Présent continu</h3>${formulaHtml('sujet + !être au présent + !en train de / d’ + infinitif')}</div></div>
    <div class="grid2 sec">${ex(FPPC.ex[0])}${ex(FPPC.ex[1])}</div>
    ${more('Tablas: aller y être en presente',`<div class="grid2"><div><h3>aller</h3>${conjTable('aller','pres','je')}</div><div><h3>être</h3>${conjTable('etre','pres','je')}</div></div>`)}
    ${more('Comparar con el presente',`<div class="scroll"><table class="tbl"><tbody>${FPPC.cmp.map(r=>`<tr><td class="fr"><b>${esc(r[0])}</b></td><td class="es">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>
      <p class="mut">En francés, el presente simple ya puede significar «estoy hablando». <i>En train de</i> se usa para insistir en que la acción está en curso.</p>`)}
    ${more('En negativo',`<div class="grid2">${ex(FPPC.ex[2])}${ex(FPPC.ex[3])}</div>`)}`)}
  ${blk('memo',`<div class="memo"><ul>
    <li><b class="fr">futur proche</b> = aller (je vais, tu vas, il va, nous allons, vous allez, ils vont) + infinitivo</li>
    <li><b class="fr">présent continu</b> = être (je suis, tu es, il est, nous sommes, vous êtes, ils sont) + en train de + infinitivo</li>
    <li>Delante de vocal o h muette: <span class="fr">de → <b>d’</b></span> (en train <b class="chg">d’</b>écouter)</li>
    <li>Negación: <span class="fr">ne… pas</span> rodea el verbo conjugado: je <b class="chg">ne</b> vais <b class="chg">pas</b> parler · je <b class="chg">ne</b> suis <b class="chg">pas</b> en train de parler</li>
    <li><span class="fr">ne → <b>n’</b></span> delante de vocal (je <b class="chg">n’</b>écoute pas); delante de consonante no cambia (je ne vais pas)</li></ul></div>
    <div class="row" style="margin-top:10px"><button class="btn sm" data-print>Imprimir esta lección</button></div>`)}
  ${blk('astuces',`<ul class="why"><li>Piensa en español: «voy <b>a</b> hablar» → <span class="fr">je vais parler</span>. La «a» del español desaparece.</li>
    <li><i>En train de</i> no cambia nunca: solo se conjuga <i>être</i>.</li>
    <li class="ph">Pronunciación: <i>je vais</i> suena «zhë vé»; <i>nous allons</i> se liga: «nu‿zalõ» (liaison obligatoria: pronombre + verbo que empieza por vocal).</li>
    <li class="ph"><i>en train d’écouter</i> se pronuncia unido: «ã trẽ dékuté».</li></ul>
    <p class="mut" style="font-size:14px">Aproximaciones con la leyenda única de la app. La voz sintética sirve para practicar; no evalúa tu pronunciación.</p>`)}
  ${blk('pratiquer',`<h3>¿Qué está mal?</h3><p class="mut">Piensa en la corrección y luego despliega para comprobar.</p>${FPPC.fix.map(f=>fixCard(f[0],f[1],f[2])).join('')}
    <h3 style="margin-top:18px">Ejercicios</h3><div class="panel" id="fpquiz" style="margin-top:8px"></div>`)}`;
  fpQ=0;runFp()}
/* ---------- Bibliothèque ---------- */
let _cat=null;const CAT=()=>_cat||(_cat=catalog());
function renderBiblio(sub){
  if(!sub){$('#view').innerHTML=`<h1>Bibliothèque</h1><p class="mut">Consulta: verbos, pronunciación, vocabulario por significado y gramática.</p>
    <div class="cards sec">${[['biblio-verbes','Verbes',Object.keys(V).length+' verbos conjugados'],['biblio-pron','Prononciation','Leyenda, sonidos y temas de clase'],['biblio-voc','Vocabulaire','Palabras agrupadas por significado'],['biblio-gram','Grammaire',TOPICS.length+' temas y lecciones de clase']]
      .map(([h,t,s])=>`<a class="cardl" href="#${h}"><b>${t}</b><small>${s}</small></a>`).join('')}</div>`;return}
  if(sub==='verbes'){$('#view').innerHTML=`<h1>Verbes</h1><p class="mut">Conjugaciones del presente${''} y, cuando existen en la app, del condicional y el imperativo.</p>
    ${Object.keys(V).map(k=>{const v=V[k];return `<details class="card"><summary><span class="fr">${esc(v.inf)}</span>&nbsp;<span class="es" style="font-weight:400">${esc(v.es)}</span></summary><div>
      <h3>Présent</h3>${conjTable(k,'pres','')}${v.cond?`<h3 style="margin-top:12px">Conditionnel</h3>${conjTable(k,'cond','')}`:''}${v.imp&&v.imp.length?`<h3 style="margin-top:12px">Impératif</h3>${conjTable(k,'imp','')}`:''}</div></details>`}).join('')}`;return}
  if(sub==='pron')return renderPron();
  if(sub==='voc')return renderVoc();
  $('#view').innerHTML=`<h1>Grammaire</h1><p class="mut">Todos los temas por módulo y las lecciones de clase.</p>
   <div class="cards sec"><a class="cardl" href="#lec-fppc"><span class="badge cours">${DECL_OF.future[futSt(0)]==='cours'?'En cours':DECL.non}</span><b style="margin-top:8px">Futur proche · Présent continu</b><small>Lección de la clase del 12-16-2026</small></a></div>
   <div class="mods sec">${MODS.map(([n,fr,es])=>`<section class="mod"><h3>${esc(fr)}<small>Módulo ${n} · ${esc(es)}</small></h3>${TOPICS.filter(t=>t.m===n).map(t=>`<div class="trow"><a href="#tema-${t.id}" class="fr">${esc(t.fr)}<small>${esc(t.es)}</small></a></div>`).join('')}</section>`).join('')}</div>`}
/* pronunciación: solo datos de D8 (leyenda única, grafías, contextos, h aprobada, liaison con fuente); IPA en revisión */
function renderPron(){const R=PH_ALL(),by={};R.forEach(x=>by[x.id]=x);
  const words=R.filter(x=>x.lvl==='lexema');
  const gIn=(w,k)=>{const s=lslug(w).replace(/-/g,'');for(let i=0;i<s.length;i++){if(s[i]!=='g')continue;const n=s[i+1]||'',n2=s[i+2]||'';
      const c=n==='n'?'gn-gu':n==='u'&&/[eiy]/.test(n2)?'gn-gu':/[aou]/.test(n)?'g-dura':/[eiy]/.test(n)?'g-suave':'';if(c===k)return true}return false};
  const ofTopic=k=>k==='h'?words.filter(w=>w.h):k==='sonido-z'?words.filter(w=>/z/.test(w.w)):/^g-|gn-gu/.test(k)?words.filter(w=>gIn(w.w,k)):[];
  const refHtml=r=>{const x=by[r];if(!x)return'';
    if(x.lvl==='grafema')return `<li><b class="fr">${esc(x.graf)}</b>${x.ctx?' '+esc(by[x.ctx].es):''}${x.phon.length?' → <span class="ph ipa">'+x.phon.map(p=>esc(by[p].ipa)).join(', ')+'</span>':''}</li>`;
    if(x.lvl==='fonema')return '';
    if(x.lvl==='liaison')return `<li><b>${x.class==='obligatoire'?'Liaison obligatoria':x.class==='interdite'?'Liaison prohibida':'Liaison facultativa'}:</b> ${esc(x.context)} · <span class="fr">${x.examples.map(esc).join(' · ')}</span>${x.contraste?' <span class="mut">('+esc(x.contraste)+')</span>':''}</li>`;return ''};
  const extra={'h':()=>{const m=words.filter(w=>w.h==='muette'),a=words.filter(w=>w.h==='aspiree');
      return `<div class="grid2" style="margin-top:8px"><div><span class="lbl">H muette: elisión y liaison</span><p class="fr">${m.map(w=>'l’'+esc(w.w)).join(' · ')}</p></div><div><span class="lbl">H aspirée: sin elisión ni liaison</span><p class="fr">${a.map(w=>'le '+esc(w.w)).join(' · ')}</p></div></div>`},
    'elision':()=>`<p>Delante de vocal o de h muette, <span class="fr">je, ne, de, le, la → j’, n’, d’, l’</span>: <span class="fr">j’ai · l’hôpital · d’écouter</span>. Delante de h aspirée no hay elisión: <span class="fr">le héros</span>.</p>`,
    'terminaciones-mudas':()=>`<p>En la 3.ª persona del plural, <span class="fr">-ent</span> no se pronuncia: <span class="fr">ils parlent</span> <span class="ph">«il parl»</span>.</p>`};
  const T=R.filter(x=>x.lvl==='tema'&&x.kind==='fonetica').sort((a,b)=>a.order-b.order);
  $('#view').innerHTML=`<h1>Prononciation</h1><p class="mut" style="max-width:70ch">Leyenda única de aproximaciones para hispanohablantes y temas de la clase del ${fdateUS(CLASS_DECL[T[0].id].fecha)}. Los símbolos entre / / son IPA fonológico (en revisión). La voz sintética es solo para practicar.</p>
   <div class="panel sec"><h2>Leyenda</h2><div class="scroll"><table class="tbl"><tbody>${R.filter(x=>x.lvl==='aproximacion').map(a=>`<tr><td class="ph"><b>${esc(a.clave)}</b></td><td>${esc(a.es)}</td><td class="fr">${esc(a.ejemplos)}</td></tr>`).join('')}</tbody></table></div></div>
   ${T.map(t=>{const w=ofTopic(t.id.slice(6));return `<section class="blk" id="${t.id.replace(':','-')}"><div class="blkh"><span class="blkn" aria-hidden="true">${t.order}</span><h2>${esc(t.es)}<small>${coursBadge(t.id,false)}</small></h2></div>
     <ul class="why">${t.refs.map(refHtml).join('')}</ul>${extra[t.id.slice(6)]?extra[t.id.slice(6)]():''}
     ${w.length?`<p style="margin-top:10px"><span class="lbl">Vocabulario de clase</span>${w.map(x=>`<button class="btn sm fr" data-say="${esc(x.w)}" aria-label="Escuchar ${esc(x.w)}">${esc(x.w)}</button>`).join(' ')}</p>`:''}</section>`}).join('')}`}
/* vocabulario por significado: campo semántico → identidad → sentidos (definición, registro, Québec, falsos amigos) */
function renderVoc(){const C=CAT(),by={};C.forEach(x=>by[x.id]=x);
  const ids={};C.filter(x=>x.lvl==='significado').forEach(s=>{(ids[s.campo]=ids[s.campo]||{});(ids[s.campo][s.ling]=ids[s.campo][s.ling]||[]).push(s)});
  const camps=Object.keys(ids);
  $('#view').innerHTML=`<h1>Vocabulaire</h1><p class="mut" style="max-width:70ch">Cada palabra o expresión se agrupa por su <b>significado</b>, no solo por su traducción: una misma palabra puede tener varios sentidos y dos palabras pueden traducirse igual con sentidos distintos (<i class="fr">alors</i> / <i class="fr">donc</i>).</p>
   ${camps.map(c=>`<details class="card"><summary>${esc(c.charAt(0).toUpperCase()+c.slice(1))} <span class="mut" style="font-weight:400">(${Object.keys(ids[c]).length})</span></summary><div>
     ${Object.entries(ids[c]).map(([l,S])=>`<div class="sense"><p><b class="fr">${esc(by[l].text)}</b> ${sayBtn(by[l].text,'▶')}</p>${S.map((s,i)=>`<p>${S.length>1?'<span class="mut">'+(i+1)+'.</span> ':''}<span class="es">${esc(s.es)}</span>${s.def?' — '+esc(s.def):''} ${s.qc?'<span class="badge qc">⚜ Québec</span>':''}${s.reg?' <span class="badge">'+esc(s.reg)+'</span>':''}</p>${s.nota?`<p class="chg" style="font-size:15px">⚠ ${esc(s.nota)}</p>`:''}`).join('')}</div>`).join('')}</div></details>`).join('')}`}
document.addEventListener('click',e=>{if(e.target.closest('[data-print]'))window.print()});
