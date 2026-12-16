// B-12 (1.3.0-d) · continuidad de ejercicios: un error ya no reinicia la secuencia.
// Ejecuta: node tests/b12-continuity.test.js
// Errores consecutivos, reintentos, Passer, navegación, recarga, cierre y reapertura, fin de secuencia y repaso de errores,
// reinicio solo voluntario, práctica (ejercicio actual y contador), visor (redibujado al adoptar la cuenta: la causa raíz),
// exactitud de estadísticas y conservación del progreso. Sin esperas fijas: cada paso espera una condición.
const {fileUrl}=require('./lib-http');
const path=require('path'),fs=require('fs');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),APP=fileUrl(path.join(ROOT,'index.html'));
const {toV2}=require('./lib-v2');
const KEY='monfrancais-v2',DOC2='data/users/u-ficticio/progress-v2';
const S=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.1.json'),'utf8'));
const clone=o=>JSON.parse(JSON.stringify(o));
const USER=toV2(clone(S.data));USER.status={t01:'dom',t02:'est',t08:'est'};USER.future={f0:'est'};USER.savedAt=1795000000000;
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const ST=p=>p.evaluate(()=>window.__mf.getState());
const head=(p,b)=>p.textContent(b+' .runh').catch(()=>'');
const btns=(p,sel)=>p.$$eval(sel+' .fb button',b=>b.map(x=>x.textContent.trim()));
// respuesta incorrecta / correcta en una pregunta de tema o lección (datos de la propia app)
async function wrongQ(p,b){if(await p.$(b+' #exin'))await p.fill(b+' #exin','zzz');else{const n=await p.$$eval(b+' [data-o]',x=>x.length);const good=await curAns(p,b);await p.click(`${b} [data-o="${good===0?1:0}"]`)}await p.click(b+' [data-x=check]');await p.waitForSelector(b+' .fb:not(.hide)')}
async function curAns(p,b){return p.evaluate(b=>{const box=document.querySelector(b);const k=box.closest('#tquiz')?'tema':'lec';return window.__qa(b)},b)}
async function rightQ(p,b){const a=await p.evaluate(b=>window.__qa(b),b);if(typeof a==='number')await p.click(`${b} [data-o="${a}"]`);else await p.fill(b+' #exin',a);await p.click(b+' [data-x=check]');await p.waitForSelector(b+' .fb:not(.hide)')}
// la respuesta esperada se obtiene de los datos de la app (TOPICS / lección), según la posición mostrada
const QA=`window.__qa=b=>{const h=document.querySelector(b+' .runpos').textContent;const m=h.match(/(\\d+) de/);const st=window.__mf.getState();
  const key=b==='#tquiz'?'tema:'+location.hash.slice(6):'lec:fppc';const list=b==='#tquiz'?window.__mf.TOPICS.find(t=>t.id===location.hash.slice(6)).q:window.__mf.run.FPPC.q;
  const r=(st.prefs.runs||{})[key];let idx=+m[1]-1;if(/Repaso/.test(h)&&r&&r.rev)idx=r.rev.list[r.rev.i];const q=list[idx];return q.o?q.a:q.a[0]}`;
async function practiceAnswer(p,right){const it=await p.evaluate(()=>window.__mf.run.pracCur()||null);const rv=await p.evaluate(()=>{const r=window.__mf.run.pracRun();return r.rev?r.errs[r.rev.i]:null});const x=rv||it;
  if(x.kind==='in')await p.fill('#pbox #exin',right?x.ans:'zzz zzz');
  else if(x.kind==='recog'){const t=right?x.ans.t:(x.ans.t==='pres'?'cond':'pres');await p.click(`#pbox [data-r1="${t}"]`);await p.click(`#pbox [data-r2="${x.ans.f}"]`)}
  else if(x.kind==='mc')await p.click(`#pbox [data-o="${right?x.ans:(x.ans===0?1:0)}"]`);
  else if(x.kind==='order'){const words=right?x.ans.replace(x.end,'').trim().split(/\s+/):x.chips.slice().reverse();const used=new Set();
    for(const w of words){const i=x.chips.findIndex((c,j)=>!used.has(j)&&c===w);if(i<0)break;used.add(i);await p.click(`#pbox #pool [data-w="${i}"]`)}
    const left=x.chips.map((c,j)=>j).filter(j=>!used.has(j));for(const j of left)await p.click(`#pbox #pool [data-w="${j}"]`)}
  await p.click('#pbox [data-x=check]');await p.waitForSelector('#pbox .fb:not(.hide)')}

(async()=>{
const b=await chromium.launch();
async function open(seed,hash,init){const ctx=await b.newContext({viewport:{width:390,height:900}});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await ctx.addInitScript(QA);if(init)await ctx.addInitScript(init);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  if(seed){await p.goto(APP);await p.evaluate(([K,s])=>{localStorage.clear();localStorage.setItem(K,s)},[KEY,JSON.stringify(seed)])}
  await p.goto(APP+hash);if(!init)await p.waitForFunction(()=>window.__mf&&window.__mf.sg().st==='ok');return{ctx,p,errs}}
const T='#tquiz';

// ── B12-01…03 · tema: errores consecutivos, reintentos, Passer y estadísticas
{const {ctx,p,errs}=await open(USER,'#tema-t08');await p.waitForSelector(T+' .runpos');const s0=await ST(p);
  await wrongQ(p,T);const h1=await head(p,T),b1=await btns(p,T),fb1=await p.textContent(T+' .fb');
  ok('B12-01a',/Pregunta 1 de/.test(h1)&&b1.join()==='Réessayer,Passer','tras un error se queda en el ejercicio 1, con «Réessayer» y «Passer» (sin «Siguiente»)');
  ok('B12-01b',/Lo que debes revisar|Tu respuesta/.test(fb1)&&!/Respuesta correcta/.test(fb1)&&/Tu avance se conserva/.test(fb1),'explica el error sin dar aún la respuesta (primer intento) y dice que el avance se conserva');
  await p.click(T+' .fb [data-x=retry]');await wrongQ(p,T);const fb2=await p.textContent(T+' .fb');
  await p.click(T+' .fb [data-x=retry]');await wrongQ(p,T);
  ok('B12-01c',/Respuesta correcta/.test(fb2)&&/intento 2/.test(fb2),'desde el segundo intento fallido se muestra la respuesta correcta');
  await p.click(T+' .fb [data-x=retry]');await rightQ(p,T);const b2=await btns(p,T);await p.click(T+' .fb [data-x=next]');
  const s1=await ST(p),r1=s1.prefs.runs['tema:t08'];
  ok('B12-02a',b2.join()==='Siguiente'&&/Pregunta 2 de/.test(await head(p,T)),'tras 3 errores y un acierto: «Siguiente» lleva al ejercicio 2 (no al 1)');
  ok('B12-02b',s1.stats.n===s0.stats.n+1&&s1.stats.ok===s0.stats.ok&&s1.hist.length===Math.min(150,s0.hist.length+1),`estadísticas exactas: 4 intentos cuentan 1 ejercicio (n ${s0.stats.n}→${s1.stats.n}, aciertos sin cambio, historial +1)`);
  ok('B12-02c',r1.att['0']===3&&r1.done.join()==='0'&&r1.i===1,'los intentos fallidos quedan registrados en la secuencia (3) y el ejercicio 1 como resuelto una sola vez');
  await p.click(T+' [data-x=pass]');const s2=await ST(p),r2=s2.prefs.runs['tema:t08'];
  ok('B12-03',/Pregunta 3 de/.test(await head(p,T))&&r2.pass.join()==='1'&&s2.stats.n===s1.stats.n,'«Passer» sin responder: pasa al 3, deja el 2 pendiente de revisión y no cuenta en las estadísticas');
  ok('B12-03b',errs.length===0,'sin errores de página');await ctx.close()}

// ── B12-04…05 · navegación, recarga, cierre y reapertura
{const {ctx,p,errs}=await open(USER,'#tema-t08');await p.waitForSelector(T+' .runpos');await rightQ(p,T);await p.click(T+' .fb [data-x=next]');await wrongQ(p,T);
  const a=await p.$(T+' .fb a[href^="#tema-"]');let nav=false;
  if(a){await a.click();await p.waitForFunction(()=>!location.hash.startsWith('#tema-t08'));await p.goBack();await p.waitForSelector(T+' .runpos');nav=true}
  else{await p.goto(APP+'#temario');await p.goto(APP+'#tema-t08');await p.waitForSelector(T+' .runpos');nav=true}
  ok('B12-04',nav&&/Pregunta 2 de/.test(await head(p,T)),'ir a «Repasar» (u otra sección) y volver: sigue en el ejercicio 2');
  await p.reload();await p.waitForSelector(T+' .runpos');ok('B12-05a',/Pregunta 2 de/.test(await head(p,T)),'tras recargar: ejercicio 2');
  await p.close();const p2=await ctx.newPage();await p2.addInitScript(QA);await p2.goto(APP+'#tema-t08');await p2.waitForSelector(T+' .runpos');
  ok('B12-05b',/Pregunta 2 de/.test(await head(p2,T))&&/1 para repasar/.test(await head(p2,T)),'tras cerrar y volver a abrir: ejercicio 2 y el error pendiente de repaso');
  ok('B12-05c',errs.length===0,'sin errores de página');await ctx.close()}

// ── B12-06…08 · fin de secuencia, repaso solo de errores, reinicio solo voluntario, conservación del progreso
{const {ctx,p,errs}=await open(USER,'#tema-t08');await p.waitForSelector(T+' .runpos');const s0=await ST(p);
  await wrongQ(p,T);await p.click(T+' .fb [data-x=pass]');await rightQ(p,T);await p.click(T+' .fb [data-x=next]');await rightQ(p,T);await p.click(T+' .fb [data-x=next]');
  const end=await p.textContent(T);
  ok('B12-06a',/Secuencia terminada/.test(end)&&/2 correctos a la primera/.test(end)&&!(await p.$(T+' .runpos')),'al terminar: resumen (sin volver a la pregunta 1)');
  ok('B12-06b',/Repasar solo los errores \(1\)/.test(end),'ofrece repasar solo los errores (1)');
  const s1=await ST(p);await p.click(T+' [data-run=rev]');const hr=await head(p,T);await rightQ(p,T);await p.click(T+' .fb [data-x=next]');const s2=await ST(p);
  ok('B12-06c',/Repaso de errores: 1 de 1/.test(hr)&&/Repaso terminado/.test(await p.textContent(T))&&s2.stats.n===s1.stats.n&&s2.stats.ok===s1.stats.ok,'el repaso solo incluye el ejercicio fallado y no cambia las estadísticas');
  ok('B12-07a',s1.stats.n===s0.stats.n+3&&s1.stats.ok===s0.stats.ok+2,'estadísticas de la secuencia: 3 ejercicios, 2 aciertos (sin duplicados)');
  await p.click(T+' [data-run=restart]');ok('B12-07b',/¿Empezar de nuevo/.test(await p.textContent(T))&&!(await p.$(T+' .runpos')),'«Empezar de nuevo» pide confirmación');
  await p.click(T+' [data-run=cancel]');ok('B12-07c',/Repaso terminado/.test(await p.textContent(T)),'cancelar no reinicia nada');
  await p.click(T+' [data-run=restart]');await p.click(T+' [data-run=restart2]');const s3=await ST(p);
  ok('B12-07d',/Pregunta 1 de/.test(await head(p,T))&&s3.stats.n===s2.stats.n&&JSON.stringify(s3.status)===JSON.stringify(s0.status),'reinicio voluntario confirmado: vuelve al 1; estadísticas y estados de temas intactos');
  ok('B12-08',JSON.stringify(s3.status)===JSON.stringify(s0.status)&&JSON.stringify(s3.future)===JSON.stringify(s0.future)&&JSON.stringify(s3.cards)===JSON.stringify(s0.cards)&&s3.stats.verbs&&JSON.stringify(s3.stats.verbs)===JSON.stringify(s0.stats.verbs),'progreso conservado: estados, temas futuros y tarjetas sin cambios');
  ok('B12-08b',errs.length===0,'sin errores de página');await ctx.close()}

// ── B12-09 · lección de clase (futur proche · présent continu)
{const {ctx,p,errs}=await open(USER,'#lec-fppc');await p.waitForSelector('#fpquiz .runpos');
  const F='#fpquiz';const fp=async()=>{const t=await p.textContent(F+' .runh');return t};
  if(await p.$(F+' #exin'))await p.fill(F+' #exin','zzz');else await p.click(F+' [data-o]');await p.click(F+' [data-x=check]');await p.waitForSelector(F+' .fb:not(.hide)');
  const okFb=/Todavía no|Casi/.test(await p.textContent(F+' .fb'));let b0=okFb?await btns(p,F):['(acierto)'];
  if(okFb)await p.click(F+' .fb [data-x=pass]');else await p.click(F+' .fb [data-x=next]');
  const h=await fp();await p.reload();await p.waitForSelector(F+' .runpos');
  ok('B12-09',(!okFb||b0.join()==='Réessayer,Passer')&&/Pregunta 2 de/.test(h)&&/Pregunta 2 de/.test(await fp()),'lección de clase: mismo comportamiento y la posición se conserva al recargar');
  ok('B12-09b',errs.length===0,'sin errores de página');await ctx.close()}

// ── B12-10…11 · práctica: ejercicio actual, contador, modo, repaso de errores, sesión nueva solo voluntaria
{const {ctx,p,errs}=await open(USER,'#practica');await p.waitForSelector('#pbox .ex');const s0=await ST(p);
  const cur0=JSON.stringify(await p.evaluate(()=>window.__mf.run.pracCur()));
  await practiceAnswer(p,false);const b1=await btns(p,'#pbox');await p.click('#pbox .fb [data-x=retry]');
  const cur1=JSON.stringify(await p.evaluate(()=>window.__mf.run.pracCur()));await practiceAnswer(p,false);await p.click('#pbox .fb [data-x=retry]');
  await p.reload();await p.waitForSelector('#pbox .ex');const cur2=JSON.stringify(await p.evaluate(()=>window.__mf.run.pracCur())),sc=await p.textContent('#sscore');
  ok('B12-10a',b1.join()==='Réessayer,Passer'&&cur1===cur0&&cur2===cur0,'práctica: tras errores y al recargar sigue el MISMO ejercicio');
  ok('B12-10b',/Sesión: 0 \/ 1 correctas · 1 para repasar/.test(sc),'contador guardado: 1 ejercicio (2 intentos), 1 para repasar · '+sc);
  await practiceAnswer(p,true);await p.click('#pbox .fb [data-x=next]');const s1=await ST(p);
  ok('B12-10c',s1.stats.n===s0.stats.n+1&&s1.stats.ok===s0.stats.ok&&cur0!==JSON.stringify(await p.evaluate(()=>window.__mf.run.pracCur())),'resuelto tras reintentar: avanza; estadísticas +1 ejercicio (el primer intento, fallido)');
  await p.click('#view [data-mode="conj"]');await p.waitForSelector('#pbox .ex');const sc2=await p.textContent('#sscore');
  await p.click('#view [data-focus="all"]');const sc3=await p.textContent('#sscore');
  ok('B12-10d',/0 \/ 1/.test(sc2)&&/0 \/ 1/.test(sc3),'cambiar de modo o de enfoque no pone el contador a cero');
  await practiceAnswer(p,true);await p.click('#pbox .fb [data-x=next]');await p.click('#pbox [data-x=pass]');
  await p.click('#pend');const end=await p.textContent('#pbox');
  ok('B12-11a',/1 de 3 correctas a la primera/.test(end)&&/Repasar solo los errores \(2\)/.test(end),'terminar sesión: resumen exacto (3 ejercicios, 1 a la primera) y repaso de 2 errores');
  const s2=await ST(p);await p.click('#prev');const rh=await p.textContent('#pbox .runh');await practiceAnswer(p,true);await p.click('#pbox .fb [data-x=next]');await practiceAnswer(p,true);await p.click('#pbox .fb [data-x=next]');
  const s3=await ST(p);
  ok('B12-11b',/Repaso de errores: 1 de 2/.test(rh)&&/Repaso terminado/.test(await p.textContent('#pbox'))&&s3.stats.n===s2.stats.n,'el repaso recorre solo los 2 errores y no cambia las estadísticas');
  await p.reload();await p.waitForSelector('#pbox h2');ok('B12-11c',/Repaso terminado/.test(await p.textContent('#pbox')),'tras recargar se conserva el punto (repaso terminado)');
  await p.click('#prestart');await p.waitForSelector('#pbox .ex');
  ok('B12-11d',(await p.textContent('#sscore'))===''&&(await ST(p)).stats.n===s3.stats.n,'solo «Empezar otra sesión» pone el contador a cero (las estadísticas se conservan)');
  ok('B12-11e',errs.length===0,'sin errores de página');await ctx.close()}

// ── B12-12 · causa raíz en el visor: la cuenta se adopta y la vista se redibuja; la posición NO se reinicia
{const store={[DOC2]:JSON.stringify({state:USER})};let release;const held=new Promise(r=>release=r);let sets=0;
  const ctx=await b.newContext({viewport:{width:390,height:900}});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await ctx.addInitScript(QA);
  await ctx.exposeBinding('__dbGet',async(_,p)=>{if(p===DOC2)await held;return p in store?store[p]:null});
  await ctx.exposeBinding('__dbSet',async(_,p,v)=>{if(!p.includes('/quarantine-'))sets++;store[p]=v});
  await ctx.addInitScript(`window.claude={use:async n=>{if(n==='user')return{id:async()=>'u-ficticio'};
    if(n==='db')return{doc:p=>({get:async()=>{const v=await window.__dbGet(p);return{exists:v!==null,metadata:{fromCache:false,hasPendingWrites:false},data:()=>v===null?undefined:JSON.parse(v)}},set:async v=>{await window.__dbSet(p,JSON.stringify(v))}})};return null}}`);
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(APP+'#tema-t08');await p.waitForSelector(T+' .runpos');
  await wrongQ(p,T);await p.click(T+' .fb [data-x=pass]');const before=await head(p,T);release();
  await p.waitForFunction(()=>/sincronizado/i.test(document.getElementById('sync').textContent));
  const after=await head(p,T),st=await ST(p),acct=JSON.parse(store[DOC2]).state;
  ok('B12-12a',/Pregunta 2 de/.test(before)&&/Pregunta 2 de/.test(after),'visor: al cargar la cuenta (la vista se redibuja) sigue en el ejercicio 2; antes volvía al 1');
  const sets0=sets,noRun=!((acct.prefs||{}).runs||{})['tema:t08'],memRun=!!((st.prefs||{}).runs||{})['tema:t08'];
  await rightQ(p,T);const acctRun=()=>{const a=JSON.parse(store[DOC2]).state;return((a.prefs||{}).runs||{})['tema:t08']};
  for(let k=0;k<100&&!acctRun();k++)await p.waitForTimeout(100);const acct2=JSON.parse(store[DOC2]).state;
  ok('B12-12b',JSON.stringify(st.status)===JSON.stringify(USER.status)&&st.stats.n===USER.stats.n&&JSON.stringify(acct.status)===JSON.stringify(USER.status)&&acct.stats.n===USER.stats.n&&noRun&&memRun&&!!acctRun()&&acct2.stats.n===USER.stats.n+1,'la cuenta conserva su progreso; adoptarla no escribe nada (la posición queda en memoria) y la siguiente respuesta la envía como cambio normal');
  ok('B12-12c',errs.length===0,'sin errores de página');await ctx.close()}

// ── B12-13…15 · ejercicios guardados, dibujado de prueba sin efectos, examen sin cambios
{const {ctx,p,errs}=await open(USER,'#practica');await p.waitForSelector('#pbox .ex');
  const rt=await p.evaluate(()=>{const M=['mix','recog','conj','transform','translate','fix','order'],F=['auto','all','modal','cond','neg','q','qword','on','imp','faut','etre-avoir','cer-ger'];let n=0,diff=[];
    for(const m of M)for(const f of F)for(let k=0;k<20;k++){const it=JSON.parse(JSON.stringify(window.__mf.genItem(m,f)));n++;const r=window.__mf.run.runItem(it);const a=JSON.stringify(Object.keys(it).sort().map(k=>[k,it[k]])),b=JSON.stringify(Object.keys(r).sort().map(k=>[k,r[k]]));if(a!==b&&diff.length<3)diff.push(m+'/'+f+': '+a.slice(0,120)+' ≠ '+b.slice(0,120))}
    const bad=window.__mf.run.runItem({kind:'in',ans:'x',show:'<img src=x onerror=alert(1)><span class="chg">ok</span><script>1</script>'});return{n,diff,bad:bad.show}});
  ok('B12-13a',rt.diff.length===0,`los ${rt.n} ejercicios generados se guardan y se restauran idénticos${rt.diff.length?' · '+rt.diff.join(' | '):''}`);
  ok('B12-13b',!/<img|<script/.test(rt.bad)&&/<span class="chg">ok<\/span>/.test(rt.bad),'un ejercicio guardado manipulado no inyecta HTML (solo etiquetas de formato)');
  const runs0=JSON.stringify((await ST(p)).prefs.runs);await p.goto(APP+'#progreso');
  if(!(await p.isVisible('#rsask')))await p.click('summary:has-text("Copia de seguridad")');await p.click('#rsask');await p.click('#rsyes');await p.waitForFunction(()=>document.querySelector('#toast').textContent.length>0);
  const s=await ST(p);ok('B12-14',JSON.stringify(s.prefs.runs)===runs0&&s.stats.n===0,'reiniciar estadísticas (dibuja todas las vistas de prueba) no crea ni cambia posiciones de ejercicios');
  await p.goto(APP+'#practica');await p.click('#view [data-mode="exam"]');await p.waitForSelector('#exi .ex');
  ok('B12-15',!(await p.$('#exi [data-x=pass]'))&&/Siguiente/.test(await p.textContent('#exi [data-x=check]')),'simulación de examen sin cambios (sin reintentos ni «Passer»)');
  ok('B12-15b',errs.length===0,'sin errores de página');await ctx.close()}

// ── B12-16 · tras «Terminar sesión», elegir otro modo sigue practicando sin poner nada a cero; solo ver la práctica no escribe
{const {ctx,p,errs}=await open(USER,'#practica');await p.waitForSelector('#pbox .ex');
  const ls0=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));await p.goto(APP+'#temario');await p.goto(APP+'#practica');await p.waitForSelector('#pbox .ex');
  const ls1=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
  ok('B12-16a',ls0===ls1,'mostrar la práctica (y volver a ella) no escribe nada en el almacenamiento');
  await practiceAnswer(p,false);await p.click('#pbox .fb [data-x=pass]');const sc0=await p.textContent('#sscore');await p.click('#pend');await p.waitForSelector('#pbox h2');
  await p.click('#view [data-mode="conj"]');await p.waitForSelector('#pbox .ex');const sc1=await p.textContent('#sscore');
  await p.reload();await p.waitForSelector('#pbox');const end2=/Sesión terminada/.test(await p.textContent('#pbox'));
  await practiceAnswer(p,true).catch(()=>{});
  ok('B12-16b',/1 para repasar/.test(sc0)&&sc1===sc0&&end2,'tras terminar, otro modo continúa con el mismo contador; sin responder, al recargar se vuelve al resumen guardado');
  ok('B12-16c',errs.length===0,'sin errores de página');await ctx.close()}

await b.close();console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);if(fails)process.exitCode=1;
})();
