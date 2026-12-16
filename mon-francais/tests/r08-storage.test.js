// R-08 (1.3.0-c) · lecturas vacías de localStorage: testigo en IndexedDB y compuerta de almacenamiento.
// Ejecuta: node tests/r08-storage.test.js
// R8-D  diagnóstico mínimo: página en blanco, file:// frente a HTTP local (el detalle completo: tests/r08-diagnosis.js)
// R8-01…09 casos deterministas (la lectura vacía o atrasada se simula vaciando o sustituyendo localStorage y conservando IndexedDB,
//          que es exactamente lo que ve un documento afectado)
// R8-10 la app sometida al fenómeno REAL en file://: invariantes por ciclo (sin esperas arbitrarias, sin reintentos)
// R8-11 visor: lo practicado sobre un arranque vacío nunca sustituye el progreso de la cuenta
// Sin esperas fijas: cada paso espera una condición (compuerta resuelta, testigo escrito, aviso visible).
const {fileUrl}=require('./lib-http');
const path=require('path'),fs=require('fs'),os=require('os');
const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),FILE=path.join(ROOT,'index.html'),APP=fileUrl(FILE);
const {toV2}=require('./lib-v2');
const KEY='monfrancais-v2',KEY1='monfrancais-v1',P1='monfrancais-v2-prerestore',DOC2='data/users/u-ficticio/progress-v2';
const S=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.1.json'),'utf8'));
const clone=o=>JSON.parse(JSON.stringify(o));
const USER=toV2(clone(S.data));USER.status={t01:'dom',t02:'est',t13:'apr'};USER.future={f0:'est'};USER.savedAt=1795000000000;
const R=[],INFO=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const N_BLANK=+process.env.R08_BLANK||40,N_APP=+process.env.R08_CYCLES||30;
// registro de escrituras en localStorage (todas las claves) desde el primer instante del documento
const TAP=`(()=>{window.__w=[];window.__boot={n:localStorage.length,has:localStorage.getItem('${KEY}')!==null};const P=Storage.prototype,s=P.setItem,r=P.removeItem,c=P.clear;
  P.setItem=function(k,v){if(this===localStorage)window.__w.push(['set',k]);return s.call(this,k,v)};
  P.removeItem=function(k){if(this===localStorage)window.__w.push(['rm',k]);return r.call(this,k)};
  P.clear=function(){if(this===localStorage)window.__w.push(['clear']);return c.call(this)}})()`;
const dump=p=>p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});
const same=(a,b)=>JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(b).sort());
const gate=p=>p.waitForFunction(()=>window.__mf&&window.__mf.sg().st!=='checking').then(()=>p.evaluate(()=>window.__mf.witQ())).then(()=>p.evaluate(()=>window.__mf.sg()));
// la sonda de disponibilidad de la D2 (clave monfrancais-v1-probe, escrita y borrada al arrancar) no toca datos: se excluye
const PROBE='monfrancais-v1-probe',writes=p=>p.evaluate(P=>window.__w.filter(x=>x[1]!==P),PROBE);
async function practice(p){await p.evaluate(()=>{const b=document.querySelector('#speed [data-s="s"]')||document.querySelector('#speed [data-s]');b.click()})}   // cambio real de la app (ritmo de audio → save())
const openBk=async p=>{if(!(await p.isVisible('#rsask')))await p.click('summary:has-text("Copia de seguridad")')};
async function reset(p){await p.goto(APP+'#progreso');await gate(p);await openBk(p);await p.evaluate(()=>{document.querySelector('#toast').textContent=''});await p.click('#rsask');await p.click('#rsyes');await p.waitForFunction(()=>document.querySelector('#toast').textContent.length>0);return p.textContent('#toast')}
async function restore(p,t){await openBk(p);await p.evaluate(()=>{document.querySelector('#toast').textContent=''});await p.evaluate(x=>{document.querySelector('#bkin').value=x},t);await p.click('#bkload');await p.waitForFunction(()=>document.querySelector('#toast').textContent.length>0);return p.textContent('#toast')}
const BACKUP=JSON.stringify(Object.assign(clone(S),{}));

(async()=>{
const b=await chromium.launch();
const ctxOf=async(init)=>{const ctx=await b.newContext({viewport:{width:390,height:900},acceptDownloads:true});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await ctx.addInitScript(TAP);if(init)await ctx.addInitScript(init);return ctx};
// abre con progreso sembrado: la primera carga escribe el testigo (puesta al día desde la versión anterior)
async function seeded(seed,init){const ctx=await ctxOf(init);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(APP);await p.evaluate(([K,s])=>{localStorage.clear();localStorage.setItem(K,s)},[KEY,JSON.stringify(seed)]);await p.reload();const g=await gate(p);return{ctx,p,errs,g}}

// ── R8-D · diagnóstico mínimo con una página en blanco (sin la app)
{const blank=path.join(os.tmpdir(),'mf-r08-blank.html');fs.writeFileSync(blank,'<!doctype html><meta charset="utf-8"><title>r08</title><script>window.__v=localStorage.getItem("k")</script>');
  const run=async url=>{const ctx=await b.newContext();const p=await ctx.newPage();await p.goto(url);await p.evaluate(()=>localStorage.setItem('k','v'));let lost=0;
    for(let i=0;i<N_BLANK;i++){await p.reload();if((await p.evaluate(()=>window.__v))!=='v')lost++}await ctx.close();return lost};
  const lf=await run('file://'+blank),lh=await run(fileUrl(blank));
  INFO.push(`R8-D página en blanco, ${N_BLANK} recargas: file:// lecturas vacías ${lf} · HTTP local ${lh}`);
  ok('R8-D',lh===0,`HTTP local: el valor guardado se lee en las ${N_BLANK} recargas (file:// en esta ejecución: ${lf} lecturas vacías; informativo)`)}

// ── R8-01 · el testigo se escribe tras cada escritura verificada, sin datos de progreso
{const {ctx,p,errs,g}=await seeded(USER);
  ok('R8-01a',g.st==='ok'&&g.w&&g.w.savedAt===USER.savedAt&&/^c\d+:[0-9a-f]{16}$/.test(g.w.h),'primera apertura con progreso de una versión anterior: compuerta abierta y testigo puesto al día (hora + huella)');
  await practice(p);const g2=await p.evaluate(()=>window.__mf.witQ());const raw=await p.evaluate(K=>localStorage.getItem(K),KEY);
  ok('R8-01b',g2&&g2.savedAt===JSON.parse(raw).savedAt&&g2.savedAt>USER.savedAt,'tras practicar: el testigo anota la nueva hora de guardado');
  const rec=await p.evaluate(()=>new Promise(r=>{const o=indexedDB.open('monfrancais-witness');o.onsuccess=()=>{const db=o.result,q=db.transaction('w').objectStore('w').get('w');q.onsuccess=()=>{db.close();r(q.result)}}}));
  ok('R8-01c',rec&&Object.keys(rec).sort().join()==='at,h,savedAt','el testigo solo guarda {savedAt, h, at}: ningún dato del progreso');
  ok('R8-01d',errs.length===0,'sin errores de página');await ctx.close()}

// ── R8-02 · lectura vacía ambigua: no se inicializa, escribe, reinicia ni restaura nada
{const {ctx,p,errs}=await seeded(USER);const wit0=await p.evaluate(()=>window.__mf.witQ());
  await p.evaluate(()=>localStorage.clear());await p.reload();const g=await gate(p);
  ok('R8-02a',g.st==='empty','almacenamiento leído vacío con testigo previo → estado ambiguo «empty» (no se trata como primer uso)');
  ok('R8-02b',(await writes(p)).length===0,'al arrancar no se escribe nada en localStorage');
  const al=await p.textContent('#persist').catch(()=>'');
  ok('R8-02c',/no ve tu progreso guardado/.test(al)&&(await p.isVisible('#persist [data-p="sgreload"]'))&&(await p.isVisible('#persist [data-p="sgcheck"]'))&&(await p.isVisible('#persist [data-p="sgforce"]')),'aviso visible con Recargar · Volver a comprobar · Seguir con lo que muestra esta pestaña');
  await practice(p);const t1=await reset(p);const t2=await restore(p,BACKUP);
  const w=await writes(p),ls=await dump(p);
  ok('R8-02d',w.length===0&&Object.keys(ls).length===0,`practicar, reiniciar y restaurar no escriben nada (${w.length} escrituras)`);
  ok('R8-02e',/no se reinició nada/i.test(t1)&&/no ve tu último progreso/.test(t1),'el reinicio se rechaza con un motivo claro: '+t1.slice(0,90));
  ok('R8-02f',/no ve tu último progreso|no se restauró/i.test(t2),'la restauración se rechaza: '+t2.slice(0,90));
  const wit1=await p.evaluate(()=>window.__mf.witQ());ok('R8-02g',JSON.stringify(wit1)===JSON.stringify(wit0),'el testigo no cambia');
  ok('R8-02h',/no se está guardando/.test(await p.textContent('#sync')),'el pie dice que no se está guardando');
  ok('R8-02i',errs.length===0,'sin errores de página');await ctx.close()}

// ── R8-03 · lectura atrasada (versión anterior visible): tampoco se sobrescribe
{const {ctx,p,errs}=await seeded(USER);await practice(p);const w0=await p.evaluate(()=>window.__mf.witQ());
  const older=clone(USER);older.savedAt=USER.savedAt-1000;older.status={t01:'apr'};
  await p.evaluate(([K,s])=>localStorage.setItem(K,s),[KEY,JSON.stringify(older)]);const before=await dump(p);
  await p.reload();const g=await gate(p);await practice(p);await reset(p);
  ok('R8-03a',g.st==='stale','progreso visible más antiguo que el testigo → estado ambiguo «stale»');
  ok('R8-03b',(await writes(p)).length===0&&same(await dump(p),before),'nada se escribe: todas las claves quedan idénticas');
  ok('R8-03c',/versión anterior/.test(await p.textContent('#persist')),'aviso específico de versión anterior');
  const same2=clone(USER);same2.savedAt=w0.savedAt;same2.status={t01:'apr'};   // misma hora, otro contenido
  await p.evaluate(([K,s])=>localStorage.setItem(K,s),[KEY,JSON.stringify(same2)]);await p.reload();const g3=await gate(p);
  ok('R8-03d',g3.st==='stale'&&(await writes(p)).length===0,'misma hora de guardado con otra huella → también ambiguo');
  ok('R8-03e',errs.length===0,'sin errores de página');await ctx.close()}

// ── R8-04 · «Volver a comprobar»: si el progreso vuelve a verse, se carga sin escribir; si no, sigue bloqueado
{const {ctx,p,errs}=await seeded(USER);const orig=await dump(p);
  await p.evaluate(()=>localStorage.clear());await p.reload();await gate(p);await practice(p);
  await p.click('#persist [data-p="sgcheck"]');await p.waitForFunction(()=>window.__mf.sg().done>=2);
  ok('R8-04a',(await p.evaluate(()=>window.__mf.sg().st))==='empty'&&(await writes(p)).length===0,'sin cambios en el almacenamiento: sigue bloqueado y sin escrituras');
  await p.evaluate(o=>{for(const[k,v]of Object.entries(o))Storage.prototype.setItem.call(localStorage,k,v);window.__w.length=0},orig);   // el área real vuelve a ser visible
  await p.click('#persist [data-p="sgcheck"]');await p.waitForFunction(()=>window.__mf.sg().done>=3);
  const st=await p.evaluate(()=>window.__mf.getState()),g=await p.evaluate(()=>window.__mf.sg());
  ok('R8-04b',g.st==='ok'&&JSON.stringify(st.status)===JSON.stringify(USER.status)&&st.savedAt===USER.savedAt,'el progreso vuelve a verse: se carga el guardado (no lo practicado sobre la vista vacía)');
  ok('R8-04c',same(await dump(p),orig)&&!(await writes(p)).some(x=>x[1]===KEY),'al reabrirse no se reescribe el progreso: claves idénticas al original');
  ok('R8-04d',!(await p.isVisible('#persist [data-p^="sg"]')),'el aviso desaparece');
  ok('R8-04e',errs.length===0,'sin errores de página');await ctx.close()}

// ── R8-05 · seguir con lo que muestra la pestaña: solo con confirmación explícita en dos pasos
{const {ctx,p,errs}=await seeded(USER);
  await p.evaluate(()=>localStorage.clear());await p.reload();await gate(p);await practice(p);
  await p.click('#persist [data-p="sgforce"]');
  ok('R8-05a',(await writes(p)).length===0&&/¿Seguir con lo que muestra/.test(await p.textContent('#persist'))&&(await p.isVisible('#persist [data-p="sgcancel"]')),'primer paso: solo pide confirmación (explica lo que se sustituirá); nada escrito');
  await p.click('#persist [data-p="sgcancel"]');ok('R8-05b',(await p.evaluate(()=>window.__mf.sg().st))==='empty'&&(await writes(p)).length===0,'cancelar vuelve al aviso sin escribir');
  await p.click('#persist [data-p="sgforce"]');await p.click('#persist [data-p="sgforce2"]');const w=await p.evaluate(()=>window.__mf.witQ());
  const raw=await p.evaluate(K=>localStorage.getItem(K),KEY),g=await p.evaluate(()=>window.__mf.sg());
  ok('R8-05c',g.st==='ok'&&g.forced&&raw&&JSON.parse(raw).prefs.slow===true&&w.savedAt===JSON.parse(raw).savedAt,'tras confirmar: se guarda lo practicado en esta pestaña y el testigo se actualiza');
  ok('R8-05d',errs.length===0,'sin errores de página');await ctx.close()}

// ── R8-06 · integridad: progreso, copias previas y cuarentena idénticos antes y después de un fallo
{const {ctx,p,errs}=await seeded(USER);await reset(p);   // crea copia previa (P1)
  await p.evaluate(([K,s])=>localStorage.setItem(K,s),['monfrancais-v2-quarantine-c1:00000000deadbeef',JSON.stringify({raw:'{"x":1}',origin:'local',why:'prueba',hash:'c1:00000000deadbeef'})]);
  await practice(p);await p.evaluate(()=>window.__mf.witQ());const before=await dump(p);
  ok('R8-06a',before[KEY]&&before[P1]&&Object.keys(before).some(k=>k.includes('quarantine')),'antes del fallo: progreso, copia previa y cuarentena presentes');
  const stale=JSON.parse(before[KEY]);stale.savedAt-=1;await p.evaluate(([K,s])=>localStorage.setItem(K,s),[KEY,JSON.stringify(stale)]);const mid=await dump(p);
  await p.reload();await gate(p);await practice(p);await reset(p);await restore(p,BACKUP);await p.reload();await gate(p);
  ok('R8-06b',same(await dump(p),mid),'durante el fallo (recargas, práctica, reinicio, restauración): todas las claves byte a byte idénticas');
  await p.evaluate(([K,s])=>{Storage.prototype.setItem.call(localStorage,K,s)},[KEY,before[KEY]]);await p.reload();const g=await gate(p);
  ok('R8-06c',g.st==='ok'&&same(await dump(p),before),'después del fallo: la compuerta se abre y progreso, copias y cuarentena siguen idénticos');
  ok('R8-06d',errs.length===0,'sin errores de página');await ctx.close()}

// ── R8-07 · primer uso real (sin testigo, sin datos): funciona como siempre
{const ctx=await ctxOf();const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(APP);const g=await gate(p);
  ok('R8-07a',g.st==='ok'&&!g.w&&(await writes(p)).length===0,'primer uso: compuerta abierta, sin testigo y sin escrituras al arrancar');
  await practice(p);const w=await p.evaluate(()=>window.__mf.witQ()),raw=await p.evaluate(K=>localStorage.getItem(K),KEY);
  ok('R8-07b',raw&&w&&w.savedAt===JSON.parse(raw).savedAt,'al practicar se guarda y se anota el testigo');
  await p.reload();ok('R8-07c',(await gate(p)).st==='ok','al recargar con el progreso visible: normal');
  ok('R8-07d',errs.length===0,'sin errores de página');await ctx.close()}

// ── R8-08 · IndexedDB no disponible o sin respuesta: la app funciona como antes (sin verificar) y lo indica en el registro
{const ctx=await ctxOf(`Object.defineProperty(window,'indexedDB',{configurable:true,get(){throw new DOMException('denegado','SecurityError')}})`);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(APP);const g=await gate(p);await practice(p);const raw=await p.evaluate(K=>localStorage.getItem(K),KEY);
  ok('R8-08a',g.st==='ok'&&g.unverified&&raw&&JSON.parse(raw).prefs.slow===true,'IndexedDB inaccesible: se guarda normalmente, marcado como no verificado');
  ok('R8-08b',errs.length===0,'sin errores de página');await ctx.close()}

// ── R8-09 · guardar mientras se comprueba: se aplaza y se escribe al abrirse (no se pierde)
{const ctx=await ctxOf(`(()=>{const real=indexedDB;let hold=true;window.__releaseIdb=()=>{hold=false;(window.__pend||[]).forEach(f=>f())};
    Object.defineProperty(window,'indexedDB',{configurable:true,get(){return{open:(...a)=>{if(!hold)return real.open(...a);const fake={};(window.__pend=window.__pend||[]).push(()=>{const o=real.open(...a);o.onupgradeneeded=e=>fake.onupgradeneeded&&(fake.result=o.result,fake.onupgradeneeded(e));o.onsuccess=e=>{fake.result=o.result;fake.onsuccess&&fake.onsuccess(e)};o.onerror=e=>fake.onerror&&fake.onerror(e)});return fake}}}})})()`);
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(APP);
  const st0=await p.evaluate(()=>window.__mf.sg().st);await practice(p);
  const w0=(await writes(p)).length,def=await p.evaluate(()=>window.__mf.sg().deferred);
  await p.evaluate(()=>window.__releaseIdb());const g=await gate(p);const raw=await p.evaluate(K=>localStorage.getItem(K),KEY);
  ok('R8-09a',st0==='checking'&&w0===0&&def===true,'durante la comprobación: el guardado se aplaza (ninguna escritura)');
  ok('R8-09b',g.st==='ok'&&raw&&JSON.parse(raw).prefs.slow===true&&g.w&&g.w.savedAt===JSON.parse(raw).savedAt,'al abrirse la compuerta se escribe lo aplazado y se anota el testigo');
  ok('R8-09c',errs.length===0,'sin errores de página');await ctx.close()}

// ── R8-10 · la app frente al fenómeno REAL (file://): invariantes en cada ciclo
{const ctx=await ctxOf();const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const url='file://'+FILE;
  await p.goto(url);
  // preparación: en file:// también la ESCRITURA de un documento afectado va a un área que los siguientes no ven. Se siembra y se recarga
  // hasta que un documento vea la semilla y anote el testigo (es la condición de partida, no un reintento de la prueba; límite N_APP)
  let setup=0;do{await p.evaluate(([K,s])=>{localStorage.clear();localStorage.setItem(K,s)},[KEY,JSON.stringify(USER)]);await p.reload();setup++}while(!(await gate(p)).w&&setup<N_APP);
  ok('R8-10p',!!(await p.evaluate(()=>window.__mf.sg().w)),`preparación: testigo anotado (${setup} apertura/s hasta ver el progreso sembrado)`);
  let lostDocs=0,staleDocs=0,okDocs=0,bad=[];
  for(let i=0;i<N_APP;i++){await p.reload();const g=await gate(p),boot=await p.evaluate(()=>window.__boot);
    const wit=g.w;await practice(p);await p.evaluate(()=>window.__mf.witQ());const w=await writes(p);
    if(!boot.has){lostDocs++;if(g.st!=='empty'||w.length)bad.push(`ciclo ${i}: lectura vacía con compuerta ${g.st} y ${w.length} escrituras`)}
    else if(g.st==='stale'){staleDocs++;if(w.length)bad.push(`ciclo ${i}: atrasado con ${w.length} escrituras`)}
    else{okDocs++;const raw=await p.evaluate(K=>localStorage.getItem(K),KEY),now=await p.evaluate(()=>window.__mf.sg().w);
      if(g.st!=='ok'||!raw||JSON.parse(raw).savedAt!==now.savedAt||(wit&&JSON.parse(raw).savedAt<wit.savedAt))bad.push(`ciclo ${i}: vista válida incoherente (${g.st})`)}}
  INFO.push(`R8-10 file:// con la app, ${N_APP} ciclos: ${okDocs} normales · ${lostDocs} lecturas vacías · ${staleDocs} atrasadas`);
  ok('R8-10a',bad.length===0,`en ${N_APP} ciclos reales en file://: ninguna vista ambigua escribe y toda vista normal coincide con el testigo${bad.length?' · '+bad.slice(0,3).join(' | '):''}`);
  // el progreso más reciente sigue íntegro: se busca un documento que vea el área real
  let fin=null;for(let i=0;i<N_APP&&!fin;i++){await p.reload();const g=await gate(p);if(g.st==='ok')fin=await p.evaluate(K=>JSON.parse(localStorage.getItem(K)),KEY)}
  const wl=await p.evaluate(()=>window.__mf.sg().w);
  ok('R8-10b',fin&&wl&&fin.savedAt===wl.savedAt&&JSON.stringify(fin.status)===JSON.stringify(USER.status),'al final, el progreso guardado conserva los temas y coincide con el testigo (nada se reinició ni se sobrescribió)');
  ok('R8-10c',errs.length===0,'sin errores de página');await ctx.close()}

// ── R8-11 · visor: arranque sin progreso local + práctica antes de leer la cuenta → la cuenta no se sobrescribe
{const ctrl={store:{[DOC2]:JSON.stringify({state:USER})},setCalls:0,qCalls:0};let release;const held=new Promise(r=>release=r);
  const ctx=await b.newContext({viewport:{width:390,height:900}});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await ctx.exposeBinding('__dbGet',async(_,p)=>{if(p===DOC2)await held;return p in ctrl.store?ctrl.store[p]:null});
  await ctx.exposeBinding('__dbSet',async(_,p,v)=>{if(p.includes('/quarantine-'))ctrl.qCalls++;else ctrl.setCalls++;ctrl.store[p]=v});
  await ctx.addInitScript(`window.claude={use:async n=>{if(n==='user')return{id:async()=>'u-ficticio'};
    if(n==='db')return{doc:p=>({get:async()=>{const v=await window.__dbGet(p);return{exists:v!==null,metadata:{fromCache:false,hasPendingWrites:false},data:()=>v===null?undefined:JSON.parse(v)}},set:async v=>{await window.__dbSet(p,JSON.stringify(v))}})};return null}}`);
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const before=ctrl.store[DOC2];
  await p.goto(APP+'#practica');await p.waitForFunction(()=>window.__mf&&window.__mf.boot().empty===true);await practice(p);
  const local=await p.evaluate(()=>window.__mf.getState());release();
  await p.waitForFunction(()=>/sincronizado/i.test(document.getElementById('sync').textContent));
  const st=await p.evaluate(()=>window.__mf.getState());const qs=Object.entries(ctrl.store).filter(([k])=>k.includes('/quarantine-'));
  ok('R8-11a',local.savedAt>0&&local.prefs.slow===true,'antes de leer la cuenta se practicó sobre la base vacía');
  ok('R8-11b',ctrl.store[DOC2]===before&&ctrl.setCalls===0,'el documento de progreso de la cuenta queda byte a byte igual (0 escrituras)');
  ok('R8-11c',JSON.stringify(st.status)===JSON.stringify(USER.status)&&st.savedAt===USER.savedAt,'se adopta el progreso de la cuenta');
  ok('R8-11d',qs.length===1&&JSON.parse(JSON.parse(qs[0][1]).q.raw).prefs.slow===true,'lo practicado antes de cargar queda en una copia verificada en la cuenta (recuperable)');
  ok('R8-11e',errs.length===0,'sin errores de página');await ctx.close()}

await b.close();console.log(R.join('\n'));console.log(INFO.map(x=>'INFO '+x).join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);if(fails)process.exitCode=1;
})();
