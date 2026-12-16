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
  navInd();const L=GROUPS[g],box=$('#subnav');if(!box)return;if(!L.length){box.hidden=true;box.innerHTML='';return}
  const cur=h.startsWith('tema-')?'temario':h.startsWith('lec-')?'clases':h==='biblio'?'':h;
  box.hidden=false;box.innerHTML=`<nav class="segc" aria-label="Subsecciones">${L.map(([k,l])=>`<a href="#${k}"${k===cur?' class="on" aria-current="page"':''}>${l}</a>`).join('')}</nav>`}
/* ---------- movimiento Crystal Lagune (JS ligero, sin dependencias) ---------- */
/* indicador líquido: una cápsula que se desliza entre secciones (con rebote; sin animación si se pide movimiento reducido) */
let _indOk=false;
function navInd(){const n=$('#nav'),i=n&&n.querySelector('.nav-ind'),a=n&&n.querySelector('a.on');if(!i)return;
  if(!a||!a.offsetWidth){n.classList.remove('ind');return}
  if(!_indOk)i.style.transition='none';
  i.style.width=a.offsetWidth+'px';i.style.height=a.offsetHeight+'px';i.style.transform=`translate(${a.offsetLeft}px,${a.offsetTop}px)`;
  n.classList.add('ind');if(!_indOk){void i.offsetWidth;i.style.transition='';_indOk=true}}
addEventListener('resize',()=>{_indOk=false;navInd()});
/* entrada escalonada de cada vista (solo CSS; el atributo vive en <body>, nunca dentro de #view) */
function viewEnter(){const b=document.body;b.removeAttribute('data-enter');void b.offsetWidth;b.setAttribute('data-enter','')}
/* luz especular que sigue al puntero: dos variables en <html>, una vez por fotograma; solo con ratón o trackpad */
if(matchMedia('(hover:hover) and (pointer:fine)').matches){let raf=0,X=0,Y=0;
  document.addEventListener('pointermove',e=>{X=e.clientX;Y=e.clientY;if(!raf)raf=requestAnimationFrame(()=>{raf=0;const r=document.documentElement.style;r.setProperty('--px',X+'px');r.setProperty('--py',Y+'px')})},{passive:true})}
const ICO={sun:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  wave:'<path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 7v10M21 12h0"/>',book:'<path d="M4.5 4.5h4v15h-4zM10 4.5h4v15h-4zM15.6 5.4l3.8-1 3.1 14.6-3.8 1z"/>',
  verb:'<path d="M4 7h16M4 12h10M4 17h13"/>',voc:'<path d="M5 4.5h11a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z"/><path d="M8 16.5h11"/>',gram:'<path d="M4 6h7v5H4zM13 13h7v5h-7zM11 8.5h3.5a2 2 0 0 1 2 2V13"/>',
  path:'<path d="M5 19.5c2.5 0 3-3 6-3s3.5 3 8 3M5 4.5h4.5a2.5 2.5 0 0 1 0 5H8a2.5 2.5 0 0 0 0 5h8"/>',pen:'<path d="M14.5 4.5l5 5L9 20H4v-5z"/><path d="M12.5 6.5l5 5"/>',
  lab:'<path d="M9 3.5h6M10 3.5v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9.5v-6"/><path d="M7 15h10"/>',cards:'<rect x="3.5" y="6" width="13" height="14" rx="2.5"/><path d="M8 3.5h10a2.5 2.5 0 0 1 2.5 2.5v11"/>'};
const ico=k=>`<span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24">${ICO[k]}</svg></span>`;
const goA='<span class="go" aria-hidden="true">↗</span>';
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
  const studied=TOPICS.filter(t=>['est','dom'].includes(topicSt(t.id))).length,pct=Math.round(100*studied/TOPICS.length);
  const days=new Set(st.hist.map(h=>new Date(h.d).toDateString())).size;
  $('#view').innerHTML=`<div class="bento">
  <section class="tile hero w8 h2"><div><span class="eyb">Bonjour · ${esc(fecha)}</span><h1 style="margin-top:8px">Aujourd’hui</h1>
    <p class="lead">Lo que ves en clase, lo que practicas y lo que ya dominas, en un solo lugar.</p></div>
    <div class="row">${fpOn?'<a class="btn pri" href="#lec-fppc" style="text-decoration:none;display:inline-flex;align-items:center">Lección de la clase</a>':''}<button class="btn${fpOn?'':' pri'}" data-gomode="mix">Práctica mixta</button></div></section>
  <section class="tile w4 h2" aria-labelledby="ringh"><span class="eyb" id="ringh">Parcours</span>
    <div class="ringw"><div class="ring" style="--p:${pct}" role="img" aria-label="${studied} de ${TOPICS.length} temas estudiados"></div><b>${studied}</b></div>
    <p style="text-align:center;margin:0"><b>${studied} / ${TOPICS.length}</b> temas estudiados o dominados</p><p class="mut" style="text-align:center;font-size:14px;margin:2px 0 0">Estado declarado por ti; no es dominio demostrado.</p></section>
  <div class="lab-h"><h2>En cours</h2><span class="mut" style="font-size:14px">Temas de clase o marcados «En cours»</span></div>
  ${fpOn?`<a class="cardl" href="#lec-fppc">${goA}${ico('pen')}<span class="badge cours">En cours · clase del ${fdateUS(c16.fecha)}</span><b style="margin-top:10px">Futur proche · Présent continu</b><small>Je vais parler · Je suis en train de parler</small></a>`:''}
  <a class="cardl" href="#biblio-pron">${goA}${ico('wave')}<span class="badge cours">En cours · clase del ${fdateUS(cph.fecha)}</span><b style="margin-top:10px">Phonétique</b><small>${cph.temas.length} temas: G dura y suave, GN, Z, H, liaison, elisión, -ent</small></a>
  ${apr.map(t=>`<a class="cardl" href="#tema-${t.id}">${goA}${ico('path')}<span class="badge cours">En cours</span><b style="margin-top:10px">${esc(t.fr)}</b><small>${esc(t.es)}</small></a>`).join('')}
  <div class="lab-h"><h2>Hoy</h2></div>
  <div class="tile stat w3"><span class="eyb">Ejercicios</span><b>${H.length}</b><span>ejercicios hoy</span></div>
  <div class="tile stat w3"><span class="eyb">Precisión</span><b>${H.length?Math.round(100*ok/H.length)+' %':'—'}</b><span>aciertos hoy</span></div>
  <div class="tile stat w3"><span class="eyb">Total</span><b>${st.stats.n}</b><span>ejercicios en total</span></div>
  <div class="tile stat w3"><span class="eyb">Constancia</span><b>${days}</b><span>días con práctica</span></div>
  <div class="lab-h"><h2>Seguir practicando</h2></div>
  <section class="tile w12" aria-label="Seguir practicando"><div class="quick">
    <button class="btn" data-gomode="cards">Cartas</button>
    <a class="btn" href="#labo">Laboratorio</a>
    <a class="btn" href="#lec-fppc">Lección de la clase</a>
    <a class="btn" href="#biblio-pron">Prononciation</a></div></section>
  </div>`}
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
  if(!sub){$('#view').innerHTML=`<span class="eyb">Consulta</span><h1 style="margin-top:6px">Bibliothèque</h1><p class="mut">Verbos, pronunciación, vocabulario por significado y gramática.</p>
    <div class="bento">${[['biblio-verbes','Verbes',Object.keys(V).length+' verbos conjugados','verb','w6'],['biblio-pron','Prononciation','Leyenda, sonidos y temas de clase','wave','w6'],['biblio-voc','Vocabulaire','Palabras agrupadas por significado','voc','w6'],['biblio-gram','Grammaire',TOPICS.length+' temas y lecciones de clase','gram','w6']]
      .map(([h,t,s,i,w])=>`<a class="cardl ${w}" href="#${h}">${goA}${ico(i)}<b>${t}</b><small>${s}</small></a>`).join('')}</div>`;return}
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
