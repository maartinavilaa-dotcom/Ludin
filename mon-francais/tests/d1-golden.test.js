const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// D1 · equivalencia funcional: 1.1.2 congelada (git 5de0ba8) vs index.html compilado.
// Mismo estado, misma semilla de Math.random y misma hora → mismo DOM, mismas capturas, mismas exportaciones.
// Ejecuta: node tests/d1-golden.test.js
const path=require('path'),fs=require('fs'),os=require('os'),cp=require('child_process');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const OLD=path.join(os.tmpdir(),'mf-golden-v1.1.2.html');   // se sobrescribe en cada ejecución
fs.writeFileSync(OLD,cp.execFileSync('git',['show','5de0ba8:mon-francais/index.html'],{cwd:ROOT,maxBuffer:1<<26}));
const NEW=path.join(ROOT,'index.html');
const S=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.2.json'),'utf8'));
// DIFERENCIA INTENCIONADA (D2 rev3, auditoría D2 rev2 punto 4): en Progreso → Copia de seguridad, la frase fija de la 1.1.2
// «Tu progreso se guarda en este navegador[ y en tu cuenta]. …» pasa a ser dinámica y veraz (persistNote) en <p id="bknote">.
// En el navegador normal sin incidencias (el entorno de esta prueba) el TEXTO es idéntico al de la 1.1.2; la única diferencia del DOM
// es el atributo id="bknote", que se retira de la versión nueva antes de comparar y se cuenta en GD (exactamente 1 por vista de Progreso).
// Fuera de este caso (visor, cuenta, fallos de guardado) el texto difiere a propósito; lo prueban P-35a…d en d2-persistence.
const INTENDED=/ id="bknote"/g;
// DIFERENCIA INTENCIONADA (D5, 1.2.0-d): botón «Exportar para 1.1.2» en Progreso → Copia de seguridad. Se retira antes de comparar y se cuenta (GD).
// D5: el estado y el respaldo pasan al formato 2. GS compara la 1.1.2 con lo que la versión nueva EXPORTA PARA LA 1.1.2 (toV1 / v1Backup):
// misma data, mismo resumen y mismo checksum que la 1.1.2 (equivalencia del progreso y de la reversión), salvo appVersion y la nota.
const INTENDED5=/<button class="btn sm" id="bkv1">Exportar para 1\.1\.2<\/button>/g;
const KEY='monfrancais-v1',   // las dos versiones arrancan con el MISMO progreso de la 1.1.2 (la nueva lo migra)
     T0=new Date('2026-12-01T15:00:00-05:00');
const seed=`(()=>{let a=12345;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})()`;
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const TOPICS=[...Array(27)].map((_,i)=>'tema-t'+String(i+1).padStart(2,'0'));
const ROUTES=['labo','temario',...TOPICS,'futuro','practica','progreso'];
const SHOTS=['labo','temario','tema-t04','practica','progreso','futuro'];
// F2 (Crystal, 1.3.0-a): el marco de la página (barra, navegación de 5 grupos, pie) y las vistas Temario, temas y Más adelante cambian A PROPÓSITO.
// Siguen exigiéndose: G0 (control), contenido idéntico de las vistas que F2 no reestructura (GV), interacción idéntica (GI) y
// estado y respaldo para la 1.1.2 idénticos (GS). La comparación de capturas (GP) se retira: la sustituye tests/f2-crystal.test.js.
const SAME=['labo','practica','progreso'];
// B-12 (1.3.0-d): el botón «Passer» (data-x="pass") es una diferencia intencionada y declarada; se retira antes de comparar y nunca se pulsa aquí.
const PASSB=/<button[^>]*data-x="pass"[^>]*>Passer<\/button>/g,nzv=t=>t.replace(/\nPasser(?=\n|$)/g,'');
(async()=>{
const b=await chromium.launch();
async function snapshot(file,state,w){
  const ctx=await b.newContext({viewport:{width:w,height:900},deviceScaleFactor:1});await ctx.clock.setFixedTime(T0);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());  // mismas etiquetas <link> en ambas versiones (BD-05); se bloquean para que la carga de red no introduzca ruido
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(seed);
  const url=fileUrl(file);await p.goto(url);await p.evaluate(([k,s])=>{localStorage.clear();if(s)localStorage.setItem(k,s)},[KEY,state]);
  const out={dom:{},png:{},errs};
  for(const r of ROUTES){await p.goto(url+'#'+r);await p.reload();await p.waitForTimeout(60);await p.evaluate(()=>document.fonts.ready);
    {const d=await p.evaluate(()=>{const c=document.body.cloneNode(true);c.querySelectorAll('script').forEach(x=>x.remove());const v=c.querySelector('#view');return v?v.innerHTML.replace(/\s+/g,' '):''});   // F2: solo el contenido de la vista (el marco cambia con Crystal)
     out.intended=(out.intended||0)+(d.match(INTENDED)||[]).length;out.intended5=(out.intended5||0)+(d.match(INTENDED5)||[]).length;out.passB=(out.passB||0)+(d.match(PASSB)||[]).length;out.dom[r]=d.replace(INTENDED,'').replace(INTENDED5,'').replace(PASSB,'')}
    if(SHOTS.includes(r)){await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>document.activeElement&&document.activeElement.blur());  // el foco automático (práctica) hace variar la captura incluso en la 1.1.2
      out.png[r]=(await p.screenshot({fullPage:true,animations:'disabled'})).toString('base64')}}
  // interacción: exactamente 40 pulsaciones en el laboratorio (cada una vuelve a dibujar) y 8 modos de práctica con 3 respuestas cada uno
  const grab=async()=>({state:await p.evaluate(()=>{const M=window.__mf,s=M.getState();return JSON.stringify(M.toV1?M.toV1(s).state:s)}),
    lost:await p.evaluate(()=>{const M=window.__mf;return M.toV1?M.toV1(M.getState()).lost:0}),
    backup:await p.evaluate(()=>{const M=window.__mf,b=M.v1Backup?M.v1Backup(M.getState()).b:M.makeBackup();for(const k of ['exportedAt','exportedAtLocal','appVersion','note'])delete b[k];return JSON.stringify(b)})});
  out.s0=await grab();   // estado tras recorrer todas las vistas, antes de interactuar (B-12 no lo cambia)
  const view=async()=>nzv(await p.$eval('#view',e=>e.innerText));
  // cada acción se cuenta y todo fallo de interacción queda registrado (antes se silenciaba con .catch y el bucle se cortaba en 19 pulsaciones)
  out.act={lab:0,mode:0,fill:0,opt:0,check:0,next:0};out.clickErr=[];
  const calm=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(()=>requestAnimationFrame(()=>setTimeout(r,0)),0))));   // tras hashchange y redibujado
  const tap=async(h,label)=>{try{await h.click({timeout:2000});return true}catch(e){out.clickErr.push(label+': '+String(e.message).split('\n')[0].slice(0,100));return false}};
  await p.goto(url+'#labo');await p.reload();await p.waitForTimeout(60);out.labo=[];
  for(let i=0;i<40;i++){const bs=await p.$$('#view button:not([disabled]):not([data-x="pass"])');if(!bs.length){out.clickErr.push('labo#'+i+': sin botones');break}
    if(await tap(bs[i%bs.length],'labo#'+i))out.act.lab++;await calm();out.labo.push(await view())}   // exactamente 40 pulsaciones (índice cíclico: el número de botones varía)
  await p.goto(url+'#practica');await p.reload();await p.waitForTimeout(60);out.prac=[];
  const modes=await p.$$eval('#view button[data-mode]',bs=>bs.map(b=>b.dataset.mode).slice(0,8));
  for(const m of modes){const mb=await p.$(`#view button[data-mode="${m}"]`);if(mb&&await tap(mb,'modo '+m))out.act.mode++;else if(!mb)out.clickErr.push('modo '+m+': no encontrado');await p.waitForTimeout(20);
    for(let k=0;k<3;k++){const inp=await p.$('#view #exin:visible');
      if(inp){await inp.fill('je parle');out.act.fill++}else{const o=await p.$('#view .opts button:not([disabled])');if(o&&await tap(o,m+'#'+k+' opción'))out.act.opt++}
      const chk=await p.$('#view button[data-x="check"]:not([disabled])');if(chk&&await tap(chk,m+'#'+k+' comprobar'))out.act.check++;
      await calm();out.prac.push(await view());
      const nx=await p.$('#view button[data-x="next"]:not([disabled])');if(nx&&await tap(nx,m+'#'+k+' siguiente'))out.act.next++;await calm()}
    await p.goto(url+'#practica');await p.waitForTimeout(30)}
  Object.assign(out,await grab());
  await ctx.close();return out}
async function shot1(file,state,w,r){const ctx=await b.newContext({viewport:{width:w,height:900},deviceScaleFactor:1});await ctx.clock.setFixedTime(T0);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,x=>x.abort());const p=await ctx.newPage();await p.addInitScript(seed);const url=fileUrl(file);
  await p.goto(url);await p.evaluate(([k,s])=>{localStorage.clear();if(s)localStorage.setItem(k,s)},[KEY,state]);
  for(const q of ROUTES.slice(0,ROUTES.indexOf(r)+1)){await p.goto(url+'#'+q);await p.reload();await p.waitForTimeout(60)}  // misma secuencia que snapshot()
  await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>document.activeElement&&document.activeElement.blur());
  const png=(await p.screenshot({fullPage:true,animations:'disabled'})).toString('base64');await ctx.close();return png}
let retries=0;
// primera diferencia de interacción (para diagnosticar un FAIL de GI)
function firstDiff(a,c){for(const k of ['labo','prac']){const n=Math.max(a[k].length,c[k].length);for(let i=0;i<n;i++)if(a[k][i]!==c[k][i]){const x=a[k][i]||'',y=c[k][i]||'';let j=0;while(j<x.length&&x[j]===y[j])j++;return ` · primera diferencia: ${k}[${i}] · 1.1.2 «${x.slice(Math.max(0,j-40),j+60)}» · nueva «${y.slice(Math.max(0,j-40),j+60)}»`}}return ''}
// una captura puede variar entre ejecuciones incluso en la 1.1.2 (G0); si difiere, se repite en contextos nuevos de ambas versiones (máx. 3)
async function sameShot(a,c,state,w,r){if(a.png[r]===c.png[r])return true;const A=new Set([a.png[r]]),C=new Set([c.png[r]]);
  for(let k=0;k<3;k++){retries++;A.add(await shot1(OLD,state,w,r));C.add(await shot1(NEW,state,w,r));for(const x of C)if(A.has(x))return true}return false}
for(const [g0n,g0s] of [['ejemplo',JSON.stringify(S.data)],['vacio',null]]){const x=await snapshot(OLD,g0s,390),y=await snapshot(OLD,g0s,390);
 const nd=ROUTES.filter(r=>x.dom[r]!==y.dom[r]),np=Object.keys(x.png).filter(r=>x.png[r]!==y.png[r]);
 ok('G0-'+g0n,nd.length===0&&x.clickErr.length===0&&x.act.lab===40&&JSON.stringify(x.labo)===JSON.stringify(y.labo)&&JSON.stringify(x.prac)===JSON.stringify(y.prac),'control ('+g0n+'): la 1.1.2 consigo misma da el mismo DOM e interacción (deterministas)'+firstDiff(x,y)+(np.length?' · capturas con ruido de renderizado en esta ejecución: '+np.join(','):' · capturas sin ruido en esta ejecución'))}
for(const [name,state] of [['ejemplo',JSON.stringify(S.data)],['vacio',null]])for(const w of [390,1280]){
  const a=await snapshot(OLD,state,w),c=await snapshot(NEW,state,w);
  const dd=SAME.filter(r=>a.dom[r]!==c.dom[r]),changed=ROUTES.filter(r=>!SAME.includes(r)&&a.dom[r]!==c.dom[r]);
  const pv=ROUTES.filter(r=>/<p id="bknote">|Tu progreso se guarda en este navegador/.test(a.dom[r])).length;
  ok(`GD-${name}-${w}`,(a.intended||0)===0&&c.intended===pv&&pv>0&&(a.intended5||0)===0&&c.intended5===pv,`diferencias intencionadas documentadas: id="bknote" (D2) y botón «Exportar para 1.1.2» (D5) en ${c.intended||0}/${c.intended5||0} vista(s) de Progreso de la versión nueva (0 en la 1.1.2); retiradas, el DOM debe ser idéntico (GV)`);
  ok(`GV-${name}-${w}`,dd.length===0,`contenido (#view) idéntico en las ${SAME.length} vistas que F2 no reestructura: ${SAME.join(', ')} (${name}, ${w}px)`+(dd.length?' · difieren: '+dd.join(','):'')+` · reestructuradas a propósito (F2): ${changed.length}`);
  R.push(`INFO GP-${name}-${w} comparación píxel a píxel retirada en F2 (rediseño Crystal intencionado); la sustituyen las capturas y comprobaciones de f2-crystal`);
  // B-12 (1.3.0-d): un error ya no avanza y el ejercicio mostrado no se regenera al redibujar; por eso la secuencia aleatoria y el estado
  // final tras practicar difieren A PROPÓSITO de la 1.1.2. Se exige la misma mecánica (pulsaciones, modos, pasos, sin fallos) y se informa la diferencia;
  // la continuidad la comprueban tests/b12-continuity.test.js y el recuento de ai01-persistence (AP-EQ).
  ok(`GI-${name}-${w}`,a.act.lab===40&&c.act.lab===40&&a.prac.length===24&&c.prac.length===24&&a.act.mode===8&&c.act.mode===8&&a.clickErr.length===0&&c.clickErr.length===0,`interacción: laboratorio ${c.act.lab}/40 pulsaciones en ambas; práctica ${c.act.mode} modos, ${c.prac.length} pasos en ambas; fallos de interacción ${a.clickErr.length+c.clickErr.length}`+(a.clickErr.length+c.clickErr.length?' · '+[...a.clickErr,...c.clickErr].join(' | '):''));
  R.push(`INFO GI-B12-${name}-${w} secuencia ${JSON.stringify(a.labo)===JSON.stringify(c.labo)&&JSON.stringify(a.prac)===JSON.stringify(c.prac)?'idéntica':'distinta (intencionado, B-12)'} · 1.1.2 ${JSON.stringify(a.act)} · nueva ${JSON.stringify(c.act)}`+firstDiff(a,c).slice(0,160).replace(/\n/g,' '));
  ok(`GS-${name}-${w}`,a.s0.state===c.s0.state&&a.s0.backup===c.s0.backup&&c.s0.lost===0&&c.lost===0,'estado (exportado para la 1.1.2) y respaldo para la 1.1.2 idénticos a la 1.1.2 tras recorrer todas las vistas (data, checksum, resumen; 0 cartas sin equivalente; también 0 tras practicar)');
  R.push(`INFO GS-B12-${name}-${w} estado final tras practicar: ${a.state===c.state&&a.backup===c.backup?'idéntico':'distinto (intencionado, B-12: otra secuencia de ejercicios y prefs.runs)'}`);
  ok(`GE-${name}-${w}`,a.errs.length===0&&c.errs.length===0,'sin errores de consola '+[...a.errs,...c.errs].join('|'))}
R.push('INFO reintentos de captura por ruido: '+retries);
await b.close();
console.log(R.join('\n'));const n=R.filter(l=>!l.startsWith('INFO')).length;console.log(`\n${n-fails}/${n} PASS`);if(fails)process.exitCode=1})();
