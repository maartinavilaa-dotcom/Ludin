const {fileUrl,BASE:HTTP_BASE}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// F2 · Crystal (1.3.0-a): criterios automatizables de F2_CRYSTAL_REFERENCIA.md §8 y BACKLOG F-16, más bloques, «En cours» y significados.
// Ejecuta: node tests/f2-crystal.test.js   (opcional: SHOTS=<carpeta> guarda capturas a 390/820/1280 en claro, oscuro y transparencia reducida)
// Límite: solo Chromium. Safari real (iPhone, iPad, Mac), VoiceOver y áreas seguras físicas NO se comprueban aquí (N3, pendiente).
const path=require('path'),fs=require('fs'),cp=require('child_process');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),FILE=fileUrl(path.join(ROOT,'index.html'));
const S=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.2.json'),'utf8'));
const LOCK=JSON.parse(fs.readFileSync(path.join(ROOT,'ids.lock.json'),'utf8'));
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const TOPICS=[...Array(27)].map((_,i)=>'tema-t'+String(i+1).padStart(2,'0'));
const ROUTES=['hoy','temario',...TOPICS,'clases','lec-fppc','futuro','biblio','biblio-verbes','biblio-pron','biblio-voc','biblio-gram','labo','practica','progreso'];
const SHOTS=process.env.SHOTS;
(async()=>{
const b=await chromium.launch();
async function open(w,opt={}){const ctx=await b.newContext({viewport:{width:w,height:w<=600?844:w<=1024?1180:860},deviceScaleFactor:SHOTS?2:1,colorScheme:opt.scheme||'light',reducedMotion:opt.motion||'no-preference'});
  const p=await ctx.newPage();p.errs=[];p.ext=[];p.on('pageerror',e=>p.errs.push(e.message));
  p.on('request',r=>{const u=r.url();if(!/^(file|data|blob|about):/.test(u)&&!u.startsWith(HTTP_BASE+'/'))p.ext.push(u)   /* R-08: el servidor local de la prueba no es externo */});
  await p.goto(FILE+'#hoy');await p.evaluate(s=>{localStorage.clear();if(s)localStorage.setItem('monfrancais-v1',s)},opt.state===undefined?JSON.stringify(S.data):opt.state);
  await p.reload();await p.waitForTimeout(150);return{ctx,p}}
const go=async(p,h)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(60)};
// ---------- contraste (WCAG 2.2 AA) en claro y oscuro, también sobre el vidrio en el peor fondo ----------
{const {ctx,p}=await open(1280);await p.evaluate(()=>{location.hash='hoy'});await p.waitForTimeout(60);
 const res=await p.evaluate(()=>{const nt=document.createElement('style');nt.textContent='*{transition:none!important}';document.head.appendChild(nt);   // colores finales, sin transición en curso
   const col=v=>{const d=document.createElement('i');d.style.color=v;document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();
     const m=c.match(/[\d.]+/g).map(Number);return{r:m[0],g:m[1],b:m[2],a:m[3]===undefined?1:m[3]}};
   const over=(f,bg)=>({r:f.r*f.a+bg.r*(1-f.a),g:f.g*f.a+bg.g*(1-f.a),b:f.b*f.a+bg.b*(1-f.a),a:1});
   const L=c=>{const f=x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
   const CR=(a,b)=>{const x=L(a),y=L(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
   const out={};for(const th of ['light','dark']){document.documentElement.setAttribute('data-theme',th);const V=k=>col('var(--'+k+')');
     const W={r:255,g:255,b:255,a:1},K={r:0,g:0,b:0,a:1},pairs=[];
     for(const bg of ['surface','surface-2'])for(const fg of ['ink','mut','fr','es','ph','chg','warn','cours'])pairs.push([fg+'/'+bg,CR(V(fg),V(bg))]);
     for(const bg of ['okbg','badbg'])pairs.push(['ink/'+bg,CR(V('ink'),V(bg))]);
     pairs.push(['on-accent/fr',CR(V('on-accent'),V('fr'))]);
     for(const [n,base] of [['blanco',W],['negro',K],['fondo',V('bg')]]){const g=over(V('glass'),base);   // peor caso: cualquier contenido detrás del vidrio
       pairs.push(['ink/vidrio sobre '+n,CR(V('ink'),g)])}
     pairs.push(['nav-on/cápsula activa (opaca)',CR(V('nav-on'),V('nav-sel'))]);
     // mosaicos del panel (vidrio esmerilado SIN desenfoque): superficie translúcida sobre el fondo ambiental; peor caso = luz ambiental a plena intensidad
     for(const amb of ['bg','amb-w1','amb-w2','amb-w3']){const tb=over(V('tile'),V(amb));for(const fg of ['ink','mut','fr','es','ph','chg','cours'])pairs.push([fg+'/mosaico sobre '+amb,CR(V(fg),tb)])}
     const ac=getComputedStyle(document.querySelector('#nav a.on')).color,no=V('nav-on');
     pairs.push(['texto de la sección activa = --nav-on',ac==='rgb('+[no.r,no.g,no.b].join(', ')+')'?99:0]);
     const nc=getComputedStyle(document.querySelector('#nav a:not(.on)')).color,bc=getComputedStyle(document.querySelector('.brand small')).color,ic=getComputedStyle(document.querySelector('.brand b')).color,ink=getComputedStyle(document.body).color;
     pairs.push(['texto sobre vidrio = --ink (navegación y marca)',nc===ink&&bc===ink&&ic===ink?99:0]);
     out[th]=pairs.map(([k,v])=>[k,Math.round(v*100)/100])}
   document.documentElement.setAttribute('data-theme','auto');return out});
 for(const th of ['light','dark']){const bad=res[th].filter(([,v])=>v<4.5);
   ok('C-01-'+th,bad.length===0,`contraste ≥ 4,5:1 (texto normal) en ${res[th].length} pares del tema ${th==='light'?'claro':'oscuro'}: texto, colores pedagógicos y estados sobre superficies opacas, sobre los mosaicos translúcidos con la luz ambiental más intensa detrás, y navegación sobre el vidrio con fondo blanco, negro o el de la app`+
     (bad.length?' · bajo: '+bad.map(x=>x.join(' ')).join('; '):' · mínimo '+Math.min(...res[th].map(x=>x[1])))+'')}
 fs.writeFileSync(path.join(ROOT,'tests','results','f2-contraste.json'),JSON.stringify(res,null,1));
 await ctx.close()}
// ---------- vidrio solo en navegación; máximo 2 superficies; sin libreta; sin recursos externos; desbordes; objetivos táctiles ----------
for(const w of [390,820,1280]){const {ctx,p}=await open(w);const G=[],over=[],small=[],nb=[];
 for(const r of ROUTES){await go(p,r);
   const x=await p.evaluate(()=>{const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
     const all=[...document.querySelectorAll('body *')],bf=all.filter(e=>{const s=getComputedStyle(e);return(s.backdropFilter&&s.backdropFilter!=='none')||(s.webkitBackdropFilter&&s.webkitBackdropFilter!=='none')});
     const inContent=bf.filter(e=>e.closest('#view,footer,.sres,#toast')||(e.closest('#subnav')&&!e.matches('#subnav>.segc')));
     const rep=all.filter(e=>/repeating-linear-gradient/.test(getComputedStyle(e).backgroundImage)).length;
     const tgt=[...document.querySelectorAll('#nav a,#subnav a,footer .seg button,#view .btn,#view .chip,#view select,#view .opt,#view details>summary')].filter(vis).filter(e=>e.getBoundingClientRect().height<43.5).map(e=>(e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().height));
     return{bf:bf.filter(vis).map(e=>e.className),inContent:inContent.length,rep,ov:document.documentElement.scrollWidth-document.documentElement.clientWidth,tgt}});
   if(x.inContent)G.push(r+': vidrio en contenido');if(x.bf.length>3)G.push(r+': '+x.bf.length+' superficies con desenfoque');if(x.rep)nb.push(r);if(x.ov>0)over.push(r+' +'+x.ov+'px');if(x.tgt.length)small.push(r+': '+x.tgt.slice(0,3).join(','))}
 ok('C-02-'+w,G.length===0,`desenfoque SOLO en la navegación: barra superior, barra de secciones y control de subsecciones (nunca en contenido pedagógico, mosaicos, pie, búsqueda ni avisos) y como máximo 3 superficies con desenfoque visibles, en ${ROUTES.length} vistas a ${w}px`+(G.length?' · '+G.slice(0,4).join('; '):''));
 ok('C-03-'+w,nb.length===0,`sin estética de libreta: ningún fondo con renglones (repeating-linear-gradient) en ${ROUTES.length} vistas a ${w}px`+(nb.length?' · '+nb.join(','):''));
 ok('C-04-'+w,over.length===0,`sin desbordes horizontales en ${ROUTES.length} vistas a ${w}px`+(over.length?' · '+over.join(', '):''));
 ok('C-05-'+w,small.length===0,`objetivos táctiles ≥ 44 px (navegación, subsecciones, pie, botones, chips, selectores, opciones y desplegables) a ${w}px`+(small.length?' · '+small.slice(0,4).join(' | '):''));
 ok('C-06-'+w,p.ext.length===0&&p.errs.length===0,`sin peticiones externas (fuentes del sistema, sin Google Fonts) y sin errores de JavaScript a ${w}px`+(p.ext.length?' · '+p.ext.slice(0,2).join(', '):'')+(p.errs.length?' · '+p.errs.slice(0,2).join(' | '):''));
 await ctx.close()}
// ---------- navegación de 5 grupos y diseño por dispositivo ----------
{const map={hoy:'hoy',temario:'parcours','tema-t04':'parcours',clases:'parcours','lec-fppc':'parcours',futuro:'parcours',biblio:'biblio','biblio-pron':'biblio',labo:'pratique',practica:'pratique',progreso:'progres',inicio:'hoy'};
 const lay={};let bad=[];
 for(const w of [390,820,1280]){const {ctx,p}=await open(w);
   for(const [r,g] of Object.entries(map)){await go(p,r);const a=await p.evaluate(()=>{const on=[...document.querySelectorAll('#nav a.on')];return on.map(x=>x.dataset.grp+(x.getAttribute('aria-current')==='page'?'*':''))});
     if(a.join()!==g+'*')bad.push(w+' '+r+'→'+a.join())}
   await go(p,'tema-t04');await p.evaluate(()=>scrollTo(0,900));await p.waitForTimeout(60);   // barra «sticky» de iPad: se mide tras desplazar
   lay[w]=await p.evaluate(()=>{const n=document.querySelector('#nav').getBoundingClientRect(),s=getComputedStyle(document.querySelector('#nav'));return{top:n.top,bottom:n.bottom,left:n.left,width:n.width,height:n.height,vh:innerHeight,vw:innerWidth,pos:s.position,labels:[...document.querySelectorAll('#nav a span')].map(x=>x.textContent)}});
   await ctx.close()}
 ok('C-07',bad.length===0&&lay[390].labels.join('|')==="Aujourd’hui|Parcours|Bibliothèque|Pratique|Progression",'5 grupos (Aujourd’hui · Parcours · Bibliothèque · Pratique · Progression) con el grupo activo y aria-current correctos en 11 rutas (también las de la 1.1.2 y una desconocida) a 390, 820 y 1280 px'+(bad.length?' · '+bad.slice(0,4).join('; '):''));
 const L=lay;ok('C-08',L[390].pos==='fixed'&&L[390].vh-L[390].bottom<=20&&L[390].width>L[390].vw*.9&&L[820].pos==='sticky'&&L[820].top<=12&&Math.abs((L[820].left+L[820].width/2)-L[820].vw/2)<2&&L[1280].pos==='fixed'&&L[1280].left<=16&&L[1280].height>L[1280].vh*.9,
   `diseño adaptable: iPhone (390) barra inferior flotante; iPad (820) barra flotante arriba y centrada; escritorio (1280) barra lateral fija · ${JSON.stringify({390:[L[390].pos,Math.round(L[390].bottom)],820:[L[820].pos,Math.round(L[820].top)],1280:[L[1280].pos,Math.round(L[1280].left),Math.round(L[1280].height)]})}`)}
// ---------- modos claro / oscuro / automático, transparencia reducida y persistencia de prefs.ui ----------
{const {ctx,p}=await open(390,{scheme:'dark'});
 const surf=()=>p.evaluate(()=>{const d=document.createElement('i');d.style.color='var(--surface)';document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c});
 await go(p,'hoy');const autoDark=await surf();
 await p.click('#uitheme [data-ui-theme="light"]');const light=await surf();
 await p.click('#uitransp [data-ui-transp="reduce"]');
 const nav=await p.evaluate(()=>{const s=getComputedStyle(document.querySelector('#nav'));return{bf:s.backdropFilter,bg:s.backgroundColor,attr:document.documentElement.getAttribute('data-transparency')}});
 await p.reload();await p.waitForTimeout(150);
 const after=await p.evaluate(()=>({th:document.documentElement.getAttribute('data-theme'),tr:document.documentElement.getAttribute('data-transparency'),ui:JSON.parse(localStorage.getItem('monfrancais-v2')).prefs.ui,
   pressed:[...document.querySelectorAll('#uitheme [aria-pressed=true],#uitransp [aria-pressed=true]')].map(b=>b.textContent),v:window.__mf.validateState(window.__mf.getState())}));
 ok('C-09',autoDark==='rgb(13, 31, 37)'&&light==='rgb(255, 255, 255)','modo automático sigue al sistema (oscuro → superficie #0d1f25) y «Clara» lo fija (superficie blanca) · '+autoDark+' / '+light);
 ok('C-10',nav.attr==='reduce'&&nav.bf==='none'&&/^rgb\(/.test(nav.bg),'«Transparencia: Reducida» vuelve opaca la navegación (sin desenfoque; fondo '+nav.bg+')');
 ok('C-11',after.th==='light'&&after.tr==='reduce'&&after.ui.theme==='light'&&after.ui.transparency==='reduce'&&after.pressed.join()==='Clara,Reducida'&&after.v.length===0,'apariencia guardada en prefs.ui y aplicada tras recargar (antes del primer pintado); el estado sigue siendo válido · '+JSON.stringify(after.ui));
 const bk=await p.evaluate(()=>{const M=window.__mf,b=M.makeBackup(),v1=M.v1Backup(M.getState()).b;return{ui:b.data.prefs.ui,v1ui:v1.data.prefs.ui,v1ok:M.validateV1(v1.data).length===0,txt:JSON.stringify(b)}});
 // restaurar una copia con otra apariencia: se aplica sin recargar
 const other=JSON.parse(bk.txt);other.data.prefs.ui={theme:'dark',transparency:'normal'};other.checksum=await p.evaluate(d=>window.__mf.bkHash(JSON.stringify(d)),other.data);
 await go(p,'progreso');if(!(await p.isVisible('#bkin')))await p.click('summary:has-text("Copia de seguridad")');
 await p.evaluate(t=>{document.querySelector('#bkin').value=t},JSON.stringify(other));await p.click('#bkload');await p.waitForTimeout(200);
 const rs=await p.evaluate(()=>({th:document.documentElement.getAttribute('data-theme'),tr:document.documentElement.getAttribute('data-transparency'),ui:window.__mf.getState().prefs.ui}));
 ok('C-12',JSON.stringify(bk.ui)==='{"theme":"light","transparency":"reduce"}'&&JSON.stringify(bk.v1ui)===JSON.stringify(bk.ui)&&bk.v1ok&&rs.th==='dark'&&rs.tr===null&&rs.ui.theme==='dark',
   'la apariencia viaja en la copia (formato 2 y «Exportar para 1.1.2», válida para la 1.1.2) y al restaurar se aplica la de la copia · '+JSON.stringify(rs));
 // valores no válidos: se rechazan en la validación estricta y la reparación los descarta sin tocar nada más
 const inv=await p.evaluate(()=>{const M=window.__mf,s=M.getState();s.prefs.ui={theme:'violeta',transparency:'reduce'};const e=M.validateState(s),r=M.repairMin(s,'',M.validateState);
   return{e,ui:r.state&&r.state.prefs.ui,ch:r.changes.map(c=>c.path)}});
 ok('C-13',inv.e.length===1&&/prefs\.ui\.theme/.test(inv.e[0])&&JSON.stringify(inv.ui)==='{"transparency":"reduce"}'&&inv.ch.join()==='prefs.ui.theme','prefs.ui no válido: la validación lo detecta y la reparación descarta solo ese campo · '+JSON.stringify(inv));
 await ctx.close()}
// ---------- movimiento reducido, impresión y teclado ----------
{const {ctx,p}=await open(1280,{motion:'reduce'});await go(p,'tema-t04');
 const m=await p.evaluate(()=>getComputedStyle(document.querySelector('#view .btn')).transitionDuration);
 await p.reload();await p.waitForTimeout(150);await p.keyboard.press('Tab');const sk=await p.evaluate(()=>{const a=document.activeElement,r=a.getBoundingClientRect();return{cls:a.className,left:r.left,txt:a.textContent}});
 await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');
 const fo=await p.evaluate(()=>{const a=document.activeElement;return{tag:a.tagName,in:!!a.closest('#nav,.top'),ol:getComputedStyle(a).outlineStyle}});
 ok('C-14',/^0s/.test(m)&&sk.cls==='skip'&&sk.left>=0&&fo.in&&fo.ol==='solid','movimiento reducido sin transiciones ('+m+'); el primer Tab muestra «Saltar al contenido»; foco visible (contorno '+fo.ol+') en la navegación · '+JSON.stringify({sk,fo}));
 await p.emulateMedia({media:'print'});
 const pr=await p.evaluate(()=>{const g=s=>{const e=document.querySelector(s);return e?getComputedStyle(e):null};return{nav:g('#nav').display,top:g('.top').display,blk:g('.blk').boxShadow,bg:getComputedStyle(document.body).backgroundImage,quiz:g('#tquiz').display}});
 ok('C-15',pr.nav==='none'&&pr.top==='none'&&pr.blk==='none'&&pr.bg==='none'&&pr.quiz==='none','impresión editorial: sin navegación, sin sombras ni degradados, sin ejercicios interactivos · '+JSON.stringify(pr));
 await ctx.close()}
// ---------- bloques À comprendre → À mémoriser → Astuces → À pratiquer y explicaciones progresivas ----------
{const {ctx,p}=await open(1280);const bad=[];let lv=0,fx=0;
 for(const r of [...TOPICS,'lec-fppc']){await go(p,r);const x=await p.evaluate(()=>({b:[...document.querySelectorAll('#view [data-blk]')].map(e=>e.dataset.blk),
   lvl:[...document.querySelectorAll('#view details.lvl')].map(d=>d.open),fix:[...document.querySelectorAll('#view details.fix')].map(d=>d.open),simple:!!document.querySelector('#view .simple'),wrongVisible:[...document.querySelectorAll('#view details.fix')].every(d=>!d.open&&d.querySelector('summary .bad'))}));
   if(x.b.join()!=='comprendre,memo,astuces,pratiquer'||!x.simple||x.lvl.some(o=>o)||x.fix.some(o=>o)||!x.wrongVisible)bad.push(r+':'+x.b.join('>'));lv+=x.lvl.length;fx+=x.fix.length}
 const vl=await p.evaluate(()=>window.__mf.ped.validateLessons(window.__mf.ped.LESSONS,new Set(window.__mf.catalog().map(c=>c.id))));
 ok('C-16',bad.length===0&&vl.length===0,`los 27 temas y la lección de clase siguen el orden À comprendre → À mémoriser → Astuces → À pratiquer, con «En pocas palabras» visible, ${lv} explicaciones desplegables cerradas al abrir y ${fx} ejercicios «¿Qué está mal?» (la forma incorrecta solo como ejercicio, corrección desplegable); el esquema D9 valida el nuevo orden`+(bad.length?' · '+bad.slice(0,3).join('; '):'')+(vl.length?' · '+vl.join('; '):''));
 // el esquema rechaza el orden antiguo
 const old=await p.evaluate(()=>{const L=JSON.parse(JSON.stringify(window.__mf.ped.LESSONS));const o={comprendre:1,pratiquer:2,memo:3,astuces:4};L[0].blocks.forEach(b=>b.order=o[b.type]);return window.__mf.ped.validateLessons(L,new Set(window.__mf.catalog().map(c=>c.id)))});
 ok('C-17',old.some(e=>/orden À comprendre/.test(e)),'contraprueba: una lección con À pratiquer antes de À mémoriser no valida');
 await ctx.close()}
// ---------- clases del 12-14-2026 y 12-16-2026 «En cours» respetando el progreso ----------
// el ejemplo anonimizado ya guarda f0 = est y f2 = ref: se prueban los dos casos (sin elección → registro de clase; con elección → manda la elección)
{const kept=await (async()=>{const {ctx,p}=await open(1280);await go(p,'futuro');
   const x=await p.evaluate(()=>[0,2].map(i=>{const s=document.querySelector(`select[data-fst="f${i}"]`);return{v:s.value,badge:!!s.parentElement.querySelector('.badge.cours')}}));await ctx.close();return x})();
 ok('C-18b',S.data.future.f0==='est'&&S.data.future.f2==='ref'&&kept[0].v==='est'&&!kept[0].badge&&kept[1].v==='ref'&&!kept[1].badge,'progreso existente respetado: con f0 = Étudié y f2 = ref ya guardados (ejemplo anonimizado), se muestran esos valores, sin insignia de clase · '+JSON.stringify(kept))}
{const d0=JSON.parse(JSON.stringify(S.data));delete d0.future.f0;delete d0.future.f2;
 const {ctx,p}=await open(1280,{state:JSON.stringify(d0)});
 const before=await p.evaluate(()=>localStorage.getItem('monfrancais-v2'));
 for(const r of ROUTES)await go(p,r);
 const after=await p.evaluate(()=>localStorage.getItem('monfrancais-v2'));
 ok('C-18',before&&before===after,'recorrer las '+ROUTES.length+' vistas no escribe nada en el progreso (byte a byte)');
 await go(p,'futuro');const f=await p.evaluate(()=>[0,2].map(i=>{const s=document.querySelector(`select[data-fst="f${i}"]`);return{v:s.value,badge:!!s.parentElement.querySelector('.badge.cours')}}));
 await go(p,'biblio-pron');const ph=await p.evaluate(()=>[...document.querySelectorAll('#view .blk .badge.cours')].map(b=>b.textContent));
 await go(p,'hoy');const hoy=await p.evaluate(()=>[...document.querySelectorAll('#view .cardl .badge.cours')].map(b=>b.textContent));
 const ax=await p.evaluate(()=>{const s=window.__mf.getState();return['f0','f2','ptema:h'].map(id=>window.__mf.ped.pedAxes(id,s).declarado)});
 ok('C-19',f.every(x=>x.v==='ref'&&x.badge)&&ph.length===8&&ph.every(t=>/12-14-2026/.test(t))&&hoy.some(t=>/12-16-2026/.test(t))&&hoy.some(t=>/12-14-2026/.test(t))&&ax.every(a=>a.valor==='cours'&&a.raw===null),
   'sin elección guardada: futur proche y présent continu (clase del 12-16-2026) y los 8 temas fonéticos (clase del 12-14-2026) aparecen «En cours» en Aujourd’hui, Parcours y Bibliothèque; eje declarado = cours con fuente en el registro de clase · '+JSON.stringify(ax.map(a=>a.fuente)));
 // una elección guardada manda: f0 = Étudié
 await go(p,'futuro');await p.selectOption('select[data-fst="f0"]','est');await go(p,'hoy');await go(p,'futuro');
 const g=await p.evaluate(()=>{const s=document.querySelector('select[data-fst="f0"]');return{v:s.value,badge:!!s.parentElement.querySelector('.badge.cours'),saved:JSON.parse(localStorage.getItem('monfrancais-v2')).future.f0,
   decl:window.__mf.ped.pedAxes('f0',window.__mf.getState()).declarado,f2:JSON.parse(localStorage.getItem('monfrancais-v2')).future.f2}});
 ok('C-20',g.v==='est'&&!g.badge&&g.saved==='est'&&g.decl.valor==='etudie'&&g.decl.fuente==='usuario'&&g.f2===undefined,'la elección guardada manda sobre el registro de clase (f0 = Étudié, sin insignia) y no se escribe nada en f2 · '+JSON.stringify(g));
 // ejercicios de la lección: registran en f0 / f2 con etiquetas existentes; el estado sigue siendo válido y exportable a la 1.1.2
 await go(p,'lec-fppc');await p.click('#fpquiz .opts button:nth-child(1)');const chk=await p.$('#fpquiz button[data-x="check"]');if(chk)await chk.click();await p.waitForTimeout(80);
 const nx=await p.$('#fpquiz button[data-x="next"],#fpquiz .fb button[data-x="pass"]');   /* B-12 */if(nx)await nx.click();await p.waitForTimeout(60);
 await p.click('#fpquiz .opts button:nth-child(1)');const chk2=await p.$('#fpquiz button[data-x="check"]');if(chk2)await chk2.click();await p.waitForTimeout(80);
 const ex=await p.evaluate(()=>{const M=window.__mf,s=M.getState();return{f0:s.stats.topics.f0,f2:s.stats.topics.f2,el:s.stats.tags.elision,h:s.hist.slice(0,2).map(h=>h.m+':'+h.ok),v:M.validateState(s).length,v1:M.validateV1(M.toV1(s).state).length}});
 ok('C-21',ex.f0&&ex.f0.n===1&&ex.f0.ok===1&&ex.f2&&ex.f2.n===1&&ex.f2.ok===0&&ex.el>=1&&ex.v===0&&ex.v1===0,'los ejercicios de la lección cuentan en f0 / f2 (acierto y error), el error suma a una etiqueta existente (elision) y el estado sigue válido en v2 y exportado para la 1.1.2 · '+JSON.stringify(ex));
 ok('C-22',p.errs.length===0,'sin errores de JavaScript en el recorrido'+(p.errs.length?' · '+p.errs.join(' | '):''));
 await ctx.close()}
// ---------- significados semánticos ----------
{const {ctx,p}=await open(1280);
 const s=await p.evaluate(()=>{const C=window.__mf.catalog(),by={};C.forEach(x=>by[x.id]=x);const S=C.filter(x=>x.lvl==='significado'),per={};S.forEach(x=>(per[x.ling]=per[x.ling]||[]).push(x));
   const poly=Object.entries(per).filter(([,v])=>v.length>1);
   return{v:window.__mf.ped.validateSenses(C),n:S.length,poly:poly.length,withDef:S.filter(x=>x.def).length,qc:S.filter(x=>x.qc).length,
     alors:by['sense:alors:1'],donc:by['sense:donc:1'],nfp:by['sense:il-ne-faut-pas:1'],on:per['ling:on'].map(x=>x.k),cell:by['sense:le-cellulaire:1'].es,
     f16:by['voc:t16:il-faut'].sense,f17:by['voc:t17:il-faut'].sense,salut:by['voc:t23:salut'].senses,campos:new Set(S.map(x=>x.campo)).size}});
 const locked=Object.entries(LOCK.ids).filter(([k,v])=>v.lvl==='significado').length;
 ok('C-23',s.v.length===0&&s.poly>=15&&s.alors.es===s.donc.es.split(',')[0]&&s.alors.def!==s.donc.def&&/no hace falta/.test(s.nfp.nota)&&s.on.join()==='nosotros,impersonal'&&s.f16===s.f17&&s.salut.length===2&&s.cell==='el celular'&&s.campos>=14&&s.n===locked,
   `${s.n} significados con campo y tipo semánticos (${s.campos} campos), ${s.withDef} con definición, ${s.poly} identidades polisémicas con sentidos distintos, ${s.qc} propios de Québec; alors ≠ donc aunque ambos se traducen «entonces»; il ne faut pas lleva el falso amigo; validateSenses sin errores; todos los ids en ids.lock.json`+(s.v.length?' · '+s.v.slice(0,3).join('; '):''));
 await go(p,'biblio-voc');const vv=await p.evaluate(()=>({g:document.querySelectorAll('#view details.card').length,qc:document.querySelectorAll('#view .badge.qc').length,warn:document.querySelectorAll('#view p.chg').length}));
 ok('C-24',vv.g>=14&&vv.qc>=15&&vv.warn>=1,'Bibliothèque › Vocabulaire agrupa por campo semántico ('+vv.g+' grupos) y muestra definiciones, marcas de Québec ('+vv.qc+') y falsos amigos ('+vv.warn+')');
 await ctx.close()}
// ---------- compatibilidad: la 1.1.2 congelada abre un progreso con prefs.ui ----------
{const OLD=path.join(require('os').tmpdir(),'mf-f2-v1.1.2.html');fs.writeFileSync(OLD,cp.execFileSync('git',['show','5de0ba8:mon-francais/index.html'],{cwd:ROOT,maxBuffer:1<<26}));
 const d=JSON.parse(JSON.stringify(S.data));d.prefs.ui={theme:'dark',transparency:'reduce'};
 const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(fileUrl(OLD)+'#progreso');await p.evaluate(s=>{localStorage.clear();localStorage.setItem('monfrancais-v1',s)},JSON.stringify(d));await p.reload();await p.waitForTimeout(200);
 const x=await p.evaluate(()=>({kept:JSON.parse(localStorage.getItem('monfrancais-v1')),txt:document.querySelector('#view').innerText.slice(0,40)}));
 ok('C-25',errs.length===0&&x.kept.hist.length===d.hist.length&&x.kept.stats.n===d.stats.n,'la 1.1.2 congelada abre un progreso que lleva prefs.ui sin errores y sin perder datos (la reversión sigue siendo posible)'+(errs.length?' · '+errs.join(' | '):''));
 await ctx.close()}
// ---------- capturas (opcional) ----------
if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});const views=['hoy','tema-t04','lec-fppc','biblio-pron','biblio-voc','labo','practica','progreso'];
 for(const [w,name] of [[390,'iphone'],[820,'ipad'],[1280,'escritorio']])for(const mode of ['claro','oscuro','transparencia-reducida']){
   const {ctx,p}=await open(w,{scheme:mode==='oscuro'?'dark':'light'});if(mode==='transparencia-reducida')await p.click('#uitransp [data-ui-transp="reduce"]');
   for(const v of (w===390||mode==='claro')?views:['hoy','lec-fppc']){await go(p,v);await p.evaluate(()=>{document.activeElement&&document.activeElement.blur();scrollTo(0,0);document.querySelector('#toast').classList.remove('on')});await p.waitForTimeout(800);
     await p.screenshot({path:path.join(SHOTS,`${name}-${w}-${mode}-${v}.png`)})}
   if(w===390&&mode==='claro'){await go(p,'tema-t04');await p.evaluate(()=>{document.querySelectorAll('#view details.lvl,#view details.fix')[0].open=true;document.querySelector('[data-blk=memo]').scrollIntoView()});await p.waitForTimeout(60);
     await p.screenshot({path:path.join(SHOTS,`${name}-${w}-${mode}-tema-t04-bloques.png`)})}
   await ctx.close()}}
await b.close();
console.log(R.join('\n'));console.log(`\n${R.filter(x=>x.startsWith('PASS')).length}/${R.length} PASS`);process.exitCode=fails?1:0})();
