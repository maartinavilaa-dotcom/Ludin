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
// B-12 rev2: el generador se vuelve a sembrar antes de CADA acción con el número de la acción (igual en ambas versiones). Así, que la versión
// nueva no regenere el ejercicio mostrado (B-12) no desplaza el resto de la secuencia aleatoria, y la comparación vuelve a ser paso a paso.
const seed=`(()=>{let a=12345;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};window.__reseed=n=>{a=12345+n*7919}})()`;
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const TOPICS=[...Array(27)].map((_,i)=>'tema-t'+String(i+1).padStart(2,'0'));
const ROUTES=['labo','temario',...TOPICS,'futuro','practica','progreso'];
const SHOTS=['labo','temario','tema-t04','practica','progreso','futuro'];
// F2 (Crystal, 1.3.0-a): el marco de la página (barra, navegación de 5 grupos, pie) y las vistas Temario, temas y Más adelante cambian A PROPÓSITO.
// Siguen exigiéndose: G0 (control), contenido idéntico de las vistas que F2 no reestructura (GV), interacción idéntica (GI) y
// estado y respaldo para la 1.1.2 idénticos (GS). La comparación de capturas (GP) se retira: la sustituye tests/f2-crystal.test.js.
const SAME=['labo','practica','progreso'];
// B-12: diferencias intencionadas y declaradas, y SOLO estas (cada regla se cuenta y se informa; nada más se normaliza):
//  DOM   · P0: el botón «Passer» de la fila principal (class passm), retirado antes de comparar.
//  texto · P1: ese mismo botón («Passer» justo antes de «Comprobar») · P2: tras un error, «Réessayer / Passer» ocupa el lugar de «Siguiente»
//        · P3: el aviso «Lee la explicación…» (primer error) y, en la 1.1.2, la «Respuesta correcta» que la nueva aún no muestra en ese paso
//        · P4: el marcador «Primer intento: a / b correctas · …» frente a «Sesión: a / b correctas» (a y b deben coincidir)
//        · P5: tras volver a dibujar sin responder, la nueva muestra el MISMO ejercicio de antes (se comprueba) donde la 1.1.2 genera otro
//        · P7: el resumen de «Terminar sesión» ofrece además «Seguir practicando» (no se pulsa aquí; la 1.1.2 no lo tiene)
//        · P8: el contador de la sesión no vuelve a cero al cambiar de modo o de enfoque (la 1.1.2 sí): se exige que el de la nueva sea
//              exactamente la SUMA de los tramos de la 1.1.2 (mismos ejercicios y aciertos al primer intento)
//  acciones · nunca se pulsan «Réessayer» ni el «Passer» de la fila; el «Passer» del aviso equivale a «Siguiente».
const PASSB=/<button class="btn sm passm"[^>]*>Passer<\/button>/g;
//  DOM   · P6: el aviso de «Reiniciar estadísticas» nombra también las secuencias en curso y la copia previa (B-12 rev2: el reinicio las borra)
const RESET_NEW='Se borran ejercicios, errores, historial, flashcards y las secuencias de ejercicios en curso (los estados de los temas se conservan; antes se guarda una copia y puedes deshacerlo).',RESET_OLD='Se borran ejercicios, errores, historial y flashcards (los estados de los temas se conservan).';
const B12={P0:0,P1:0,P2:0,P3:0,P4:0,P5:0,P6:0,P7:0,P8:0,P9:0};
const P3MSG='Lee la explicación y vuelve a intentarlo, o pulsa «Passer» para seguir.';
//        · P9 (1.3.0-f): tras un error, una de las tres frases VERACES sobre el guardado (sustituye a «Tu avance se conserva», que no estaba confirmado)
const P9=/ (Tu avance está guardado\.|Tu avance está guardado en esta sesión; falta confirmarlo en tu cuenta\.|No se pudo guardar tu avance en este navegador: mira el aviso de guardado\.)(?=\n|$)/g;   // en el mismo párrafo que el aviso (donde estaba «Tu avance se conserva.»)
function nzNew(t){let x=t;
  x=x.replace(/\nPasser(?=\nComprobar)/g,()=>{B12.P1++;return''});
  x=x.replace(/\nSeguir practicando(?=\nVer mi progreso)/g,()=>{B12.P7++;return''});
  x=x.replace(/\nRéessayer\nPasser(?=\n|$)/g,()=>{B12.P2++;return'\nSiguiente'});
  x=x.replace(P9,()=>{B12.P9++;return''});
  let p3=false;x=x.replace('\n'+P3MSG,()=>{B12.P3++;p3=true;return''});
  x=x.replace(/Primer intento: (\d+) \/ (\d+) correctas(?: · \d+ resueltas? tras un error)?(?: · \d+ pendientes?)?/g,(m,a,b)=>{B12.P4++;return'Sesión: '+a+' / '+b+' correctas'});
  return{x,p3}}
function nzOld(t,p3){if(!p3)return t;return t.replace(/\nRespuesta correcta: [^\n]*(\nEscuchar)?/,'')}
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
     out.intended=(out.intended||0)+(d.match(INTENDED)||[]).length;out.intended5=(out.intended5||0)+(d.match(INTENDED5)||[]).length;out.passB=(out.passB||0)+(d.match(PASSB)||[]).length;out.dom[r]=d.replace(INTENDED,'').replace(INTENDED5,'').replace(PASSB,'').split(RESET_NEW).join(RESET_OLD);out.p6=(out.p6||0)+(d.split(RESET_NEW).length-1)}
    if(r==='practica')out.pracView=await p.$eval('#view',e=>e.innerText);
    if(SHOTS.includes(r)){await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>document.activeElement&&document.activeElement.blur());  // el foco automático (práctica) hace variar la captura incluso en la 1.1.2
      out.png[r]=(await p.screenshot({fullPage:true,animations:'disabled'})).toString('base64')}}
  // interacción: exactamente 40 pulsaciones en el laboratorio (cada una vuelve a dibujar) y 8 modos de práctica con 3 respuestas cada uno
  const grab=async()=>({state:await p.evaluate(()=>{const M=window.__mf,s=M.getState();return JSON.stringify(M.toV1?M.toV1(s).state:s)}),
    lost:await p.evaluate(()=>{const M=window.__mf;return M.toV1?M.toV1(M.getState()).lost:0}),
    backup:await p.evaluate(()=>{const M=window.__mf,b=M.v1Backup?M.v1Backup(M.getState()).b:M.makeBackup();for(const k of ['exportedAt','exportedAtLocal','appVersion','note'])delete b[k];return JSON.stringify(b)})});
  out.s0=await grab();   // estado tras recorrer todas las vistas, antes de interactuar (B-12 no lo cambia)
  let step=0;const rs=()=>p.evaluate(n=>window.__reseed(n),++step);
  const view=async()=>await p.$eval('#view',e=>e.innerText);
  // cada acción se cuenta y todo fallo de interacción queda registrado (antes se silenciaba con .catch y el bucle se cortaba en 19 pulsaciones)
  out.act={lab:0,mode:0,fill:0,opt:0,check:0,next:0};out.clickErr=[];
  const calm=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(()=>requestAnimationFrame(()=>setTimeout(r,0)),0))));   // tras hashchange y redibujado
  const tap=async(h,label)=>{try{await h.click({timeout:2000});return true}catch(e){out.clickErr.push(label+': '+String(e.message).split('\n')[0].slice(0,100));return false}};
  await p.goto(url+'#labo');await p.reload();await p.waitForTimeout(60);out.labo=[];
  for(let i=0;i<40;i++){await rs();const bs=await p.$$('#view button:not([disabled]):not(.passm):not([data-x="retry"]):not(#pcont)');if(!bs.length){out.clickErr.push('labo#'+i+': sin botones');break}
    if(await tap(bs[i%bs.length],'labo#'+i))out.act.lab++;await calm();out.labo.push(await view())}   // exactamente 40 pulsaciones (índice cíclico: el número de botones varía)
  await p.goto(url+'#practica');await p.reload();await p.waitForTimeout(60);out.prac=[];
  const modes=await p.$$eval('#view button[data-mode]',bs=>bs.map(b=>b.dataset.mode).slice(0,8));
  for(const m of modes){await rs();const mb=await p.$(`#view button[data-mode="${m}"]`);if(mb&&await tap(mb,'modo '+m))out.act.mode++;else if(!mb)out.clickErr.push('modo '+m+': no encontrado');await p.waitForTimeout(20);
    for(let k=0;k<3;k++){const inp=await p.$('#view #exin:visible');
      if(inp){await inp.fill('je parle');out.act.fill++}else{const o=await p.$('#view .opts button:not([disabled])');if(o&&await tap(o,m+'#'+k+' opción'))out.act.opt++}
      await rs();const chk=await p.$('#view button[data-x="check"]:not([disabled])');if(chk&&await tap(chk,m+'#'+k+' comprobar'))out.act.check++;
      await calm();out.prac.push(await view());
      await rs();const nx=await p.$('#view button[data-x="next"]:not([disabled]), #view .fb button[data-x="pass"]');if(nx&&await tap(nx,m+'#'+k+' siguiente'))out.act.next++;await calm()}
    await rs();await p.goto(url+'#practica');await p.waitForTimeout(30)}
  Object.assign(out,await grab());
  await ctx.close();return out}
async function shot1(file,state,w,r){const ctx=await b.newContext({viewport:{width:w,height:900},deviceScaleFactor:1});await ctx.clock.setFixedTime(T0);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,x=>x.abort());const p=await ctx.newPage();await p.addInitScript(seed);const url=fileUrl(file);
  await p.goto(url);await p.evaluate(([k,s])=>{localStorage.clear();if(s)localStorage.setItem(k,s)},[KEY,state]);
  for(const q of ROUTES.slice(0,ROUTES.indexOf(r)+1)){await p.goto(url+'#'+q);await p.reload();await p.waitForTimeout(60)}  // misma secuencia que snapshot()
  await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>document.activeElement&&document.activeElement.blur());
  const png=(await p.screenshot({fullPage:true,animations:'disabled'})).toString('base64');await ctx.close();return png}
let retries=0;
// B-12: compara las secuencias de la 1.1.2 (a) y la nueva (c) paso a paso con las reglas declaradas; devuelve la primera diferencia no admitida
const exOf=t=>{if(!/\nComprobar\n/.test(t))return null;const i=t.search(/\n(Ver traducción|Escuchar)\n/);return i<0?null:t.slice(0,i)};   // solo vistas con un ejercicio   // el ejercicio, sin botones ni aviso
const SCORE=/\nSesión: (\d+) \/ (\d+) correctas(?=\n)/;
const scoreOf=t=>{const m=t.match(SCORE);return{v:m?[+m[1],+m[2]]:[0,0],t:t.replace(SCORE,'')}};
function compareB12(a,c){let lastEx=exOf(nzNew(c.pracView||'').x);const base=[0,0];let oLast=[0,0];
 for(const k of ['labo','prac']){const n=Math.max(a[k].length,c[k].length);
  for(let i=0;i<n;i++){const o=a[k][i],x=c[k][i];if(o===undefined||x===undefined)return`${k}[${i}] falta en una versión`;
    const N0=nzNew(x),O0=nzOld(o,N0.p3);
    // P8: tramos de la 1.1.2 (su contador vuelve a 0) frente al contador continuo de la nueva
    {const so=scoreOf(O0),sn=scoreOf(N0.x);if(so.v[1]<oLast[1]){base[0]+=oLast[0];base[1]+=oLast[1]}oLast=so.v;
     const exp=[base[0]+so.v[0],base[1]+so.v[1]];
     if(sn.v[0]!==exp[0]||sn.v[1]!==exp[1])return`${k}[${i}] contador: nueva ${sn.v.join('/')} · esperado (suma de tramos de la 1.1.2) ${exp.join('/')}`;
     if(sn.t!==N0.x||so.t!==O0){if(base[1])B12.P8++;N0.x=sn.t;}}
    const N=N0,O=scoreOf(O0).t;
    if(N.x!==O){const eN=exOf(N.x),eO=exOf(O);
      // P5: la nueva conserva el ejercicio que ya mostraba (mismo texto que en el paso anterior) donde la 1.1.2 generó otro; el resto del paso, igual
      if(eN!==null&&eO!==null&&eN===lastEx&&eN!==eO&&N.x.slice(eN.length).split('\n').slice(0,4).join('\n')===O.slice(eO.length).split('\n').slice(0,4).join('\n')){B12.P5++;lastEx=eN;continue}
      let j=0;while(j<N.x.length&&N.x[j]===O[j])j++;return`${k}[${i}] · 1.1.2 «${O.slice(Math.max(0,j-50),j+70)}» · nueva «${N.x.slice(Math.max(0,j-50),j+70)}»`.replace(/\n/g,' ⏎ ')}
    const e=exOf(N.x);if(e!==null)lastEx=e}}
  return{diff:''}.diff}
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
  // B-12: comparación paso a paso, exacta salvo las reglas P0…P5 y S1 (declaradas arriba; cada aplicación se cuenta)
  if(process.env.D1DUMP)require('fs').writeFileSync(process.env.D1DUMP+'-'+name+w+'.json',JSON.stringify({a:{labo:a.labo,prac:a.prac,pv:a.pracView,act:a.act,state:a.state},c:{labo:c.labo,prac:c.prac,pv:c.pracView,act:c.act,state:c.state}},null,1));
  const cmp={diff:compareB12(a,c)};B12.P0+=c.passB||0;B12.P6+=c.p6||0;
  ok(`GI-${name}-${w}`,a.act.lab===40&&a.prac.length===24&&a.act.mode===8&&a.clickErr.length===0&&c.clickErr.length===0&&JSON.stringify(a.act)===JSON.stringify(c.act)&&cmp.diff==='',`interacción idéntica salvo B-12 declarado: laboratorio ${c.act.lab}/40 pulsaciones; práctica ${c.act.mode} modos, ${c.prac.length} pasos (escritas ${c.act.fill}, opciones ${c.act.opt}, comprobar ${c.act.check}, siguiente/Passer ${c.act.next}) iguales en ambas; fallos de interacción ${a.clickErr.length+c.clickErr.length}`+(cmp.diff?' · primera diferencia NO declarada: '+cmp.diff:'')+(a.clickErr.length+c.clickErr.length?' · '+[...a.clickErr,...c.clickErr].join(' | '):''));
  // GN · control negativo: cambios que NO son B-12 deben seguir detectándose (la normalización no los oculta)
  {const saved=JSON.stringify(B12),M=[
     ['texto del ejercicio',cc=>{const i=cc.prac.findIndex(t=>/¿Qué me piden\?\n[^\n]+/.test(t));cc.prac[i]=cc.prac[i].replace(/(¿Qué me piden\?\n[^\n]+)/,'$1 X')}],
     ['contador',cc=>{const i=cc.prac.findIndex(t=>/Primer intento: \d+/.test(t));cc.prac[i]=cc.prac[i].replace(/Primer intento: (\d+)/,(m,g)=>'Primer intento: '+(+g+1))}],
     ['botón ausente',cc=>{const i=cc.prac.findIndex(t=>/\nPista\n/.test(t));cc.prac[i]=cc.prac[i].replace('\nPista\n','\n')}],
     ['laboratorio',cc=>{cc.labo[0]=cc.labo[0].replace(/\n[^\n]+$/,'')}],
     ['explicación del error',cc=>{const i=cc.prac.findIndex(t=>/Lo que debes revisar\n\n[^\n]+/.test(t));cc.prac[i]=cc.prac[i].replace(/(Lo que debes revisar\n\n)[^\n]+/,'$1otra cosa')}],
     ['«Passer» duplicado',cc=>{const i=cc.prac.findIndex(t=>/\nRéessayer\nPasser\n/.test(t));cc.prac[i]=cc.prac[i].replace('\nRéessayer\nPasser\n','\nPasser\nRéessayer\nPasser\n')}],
     ['falta «Réessayer»',cc=>{const i=cc.prac.findIndex(t=>/\nRéessayer\nPasser\n/.test(t));cc.prac[i]=cc.prac[i].replace('\nRéessayer\nPasser\n','\nPasser\n')}],
     ['promesa de guardado no confirmada (1.3.0-e)',cc=>{const i=cc.prac.findIndex(t=>/ Tu avance está guardado\./.test(t));cc.prac[i]=cc.prac[i].replace(' Tu avance está guardado.',' Tu avance se conserva.')}],
     ['frase de guardado inventada',cc=>{const i=cc.prac.findIndex(t=>/ Tu avance está guardado\./.test(t));cc.prac[i]=cc.prac[i].replace(' Tu avance está guardado.',' Tu avance está guardado para siempre.')}]];
   const det=M.map(([l,f])=>{const cc=JSON.parse(JSON.stringify({labo:c.labo,prac:c.prac,pracView:c.pracView}));try{f(cc)}catch(e){return l+':no aplicable'}if(JSON.stringify(cc.labo)===JSON.stringify(c.labo)&&JSON.stringify(cc.prac)===JSON.stringify(c.prac))return l+':no aplicable';return compareB12(a,cc)!==''?'':l});
   Object.assign(B12,JSON.parse(saved));
   ok(`GN-${name}-${w}`,det.every(x=>x===''),`control negativo: ${M.length} cambios ajenos a B-12 (texto, contador, botón, laboratorio, explicación, «Passer» duplicado, falta «Réessayer», promesa de guardado no confirmada, frase de guardado inventada) se detectan`+(det.some(Boolean)?' · NO detectados: '+det.filter(Boolean).join(', '):''))}
  const sN=JSON.parse(c.state),bN=JSON.parse(c.backup),bO=JSON.parse(a.backup),hadRuns=!!(sN.prefs&&sN.prefs.runs);
  if(sN.prefs)delete sN.prefs.runs;if(bN.data&&bN.data.prefs)delete bN.data.prefs.runs;delete bN.checksum;delete bO.checksum;
  ok(`GS-${name}-${w}`,a.s0.state===c.s0.state&&a.s0.backup===c.s0.backup&&c.s0.lost===0&&c.lost===0&&JSON.stringify(sN)===a.state&&JSON.stringify(bN)===JSON.stringify(bO),`[${[a.s0.state===c.s0.state,a.s0.backup===c.s0.backup,JSON.stringify(sN)===a.state,JSON.stringify(bN)===JSON.stringify(bO)].map(Number).join('')}] estado (exportado para la 1.1.2) y respaldo para la 1.1.2 idénticos a la 1.1.2 tras recorrer las vistas (byte a byte) y tras practicar (S1: la única diferencia admitida es prefs.runs, ${hadRuns?'presente':'ausente'} en la nueva; 0 cartas sin equivalente)`);
  ok(`GE-${name}-${w}`,a.errs.length===0&&c.errs.length===0,'sin errores de consola '+[...a.errs,...c.errs].join('|'))}
R.push('INFO reintentos de captura por ruido: '+retries);
R.push('INFO B12 reglas aplicadas (todas las ejecuciones): '+JSON.stringify(B12));
await b.close();
console.log(R.join('\n'));const n=R.filter(l=>!l.startsWith('INFO')).length;console.log(`\n${n-fails}/${n} PASS`);if(fails)process.exitCode=1})();
