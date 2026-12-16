const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// B-11 · restauración segura (app 1.1.1). Ejecuta: node tests/b11-restore.test.js
// DF: la app (parseBackup) y el verificador Python independiente aceptan/rechazan exactamente lo mismo.
// RJ: toda copia rechazada deja el progreso intacto, byte a byte.
// AT: fallos inyectados en cada paso de la restauración → reversión completa.
// UN: copia previa + deshacer.   LD: carga de datos dañados.   RM: sincronización remota.
const path=require('path'),fs=require('fs'),os=require('os'),cp=require('child_process');
const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),APP=fileUrl(path.join(ROOT,'index.html'));
const {toV2}=require('./lib-v2');
const KEY='monfrancais-v2',PRE='monfrancais-v2-prerestore',BAD='monfrancais-v1-damaged';   // D5: el progreso vive en v2; los archivos de formato 1 se siguen aceptando (y se migran)
const S11=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.1.json'),'utf8'));
const S10=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.0.json'),'utf8'));
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const clone=o=>JSON.parse(JSON.stringify(o));
// tercera implementación independiente del checksum (Node), para construir mutaciones coherentes
const fnv=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return 'fnv1a32:'+h.toString(16).padStart(8,'0')};
const summ=d=>({topicStatuses:Object.keys(d.status||{}).length,futureStatuses:Object.keys(d.future||{}).length,exercises:(d.stats&&d.stats.n)||0,correct:(d.stats&&d.stats.ok)||0,history:(d.hist||[]).length,cards:Object.keys(d.cards||{}).length,savedAt:d.savedAt||0});
const reseal=e=>{e.checksum=fnv(JSON.stringify(e.data));try{e.summary=summ(e.data)}catch(x){}return e};

// «Estado del usuario» distinto del ejemplo, para comprobar que nunca se pierde
const USER=toV2(clone(S11.data));USER.status={t01:'dom',t02:'est'};USER.stats.n=77;USER.stats.ok=70;USER.hist=USER.hist.slice(0,3);USER.savedAt=1795000000000;

// ---------- catálogo de casos: [id, descripción, documento (cadena), aceptar esperado] ----------
const C=[];const add=(id,d,doc,exp)=>C.push({id,d,doc:typeof doc==='string'?doc:JSON.stringify(doc),exp});
add('ok-env11','archivo 1.1.1 válido',S11,true);
add('ok-env10','archivo 1.1.0 válido (compatibilidad)',S10,true);
add('ok-legacy','texto antiguo «Copiar copia de seguridad» válido',S11.data,true);
add('ok-extra-top','clave desconocida en la raíz de data (compatibilidad futura)',reseal(Object.assign(clone(S11),{data:Object.assign(clone(S11.data),{nuevo:1})})),true);
add('ok-extra-stats','clave desconocida en stats',reseal((()=>{const e=clone(S11);e.data.stats.extra={};return e})()),true);
add('ok-no-conf','stats.conf ausente (opcional)',reseal((()=>{const e=clone(S11);delete e.data.stats.conf;return e})()),true);
add('ok-q90-emoji','hist.q con 90 emojis (90 caracteres, 180 unidades UTF-16)',reseal((()=>{const e=clone(S11);e.data.hist[0].q='😀'.repeat(90);return e})()),true);
add('ok-env-extra','campo desconocido en la cabecera',Object.assign(clone(S11),{nota:'x'}),true);
add('ok-no-local','exportedAtLocal ausente (opcional)',(()=>{const e=clone(S11);delete e.exportedAtLocal;return e})(),true);
// cabecera
add('bad-json','JSON inválido','{"format":"mon-francais-backup",',false);
add('bad-trunc','archivo truncado a la mitad',JSON.stringify(S11).slice(0,JSON.stringify(S11).length/2|0),false);
add('bad-null','null','null',false);add('bad-array','lista','[1,2]',false);add('bad-num','número','42',false);
add('bad-empty','objeto vacío','{}',false);
add('bad-b11','{"stats":{}} (el caso de B-11)','{"stats":{}}',false);
add('bad-format','format desconocido',Object.assign(clone(S11),{format:'otra-app'}),false);
for(const k of ['schemaVersion','app','appVersion','storageKey','dataVersion','exportedAt','summary','checksum','data']){const e=clone(S11);delete e[k];add('bad-miss-'+k,'cabecera sin '+k,e,false)}
add('bad-schema2','schemaVersion 2 (versión futura)',Object.assign(clone(S11),{schemaVersion:2}),false);
add('bad-schema-str','schemaVersion "1"',Object.assign(clone(S11),{schemaVersion:'1'}),false);
add('bad-datav','dataVersion 2',Object.assign(clone(S11),{dataVersion:2}),false);
add('bad-key','storageKey distinto',Object.assign(clone(S11),{storageKey:'otra'}),false);
add('bad-app','app distinta',Object.assign(clone(S11),{app:'Otra'}),false);
add('bad-appver','appVersion "1.1"',Object.assign(clone(S11),{appVersion:'1.1'}),false);
add('bad-date','exportedAt no ISO',Object.assign(clone(S11),{exportedAt:'ayer'}),false);
add('bad-ck','checksum distinto',Object.assign(clone(S11),{checksum:'fnv1a32:00000000'}),false);
add('bad-ck-fmt','checksum mal formado',Object.assign(clone(S11),{checksum:'abc'}),false);
add('bad-tamper','data modificada, checksum original',(()=>{const e=clone(S11);e.data.stats.n=999;return e})(),false);
add('bad-summary','summary no coincide',(()=>{const e=clone(S11);e.summary.exercises=1;return e})(),false);
// data (checksum y summary recalculados: solo falla la regla de data)
const dm=(id,d,f)=>{const e=clone(S11);f(e.data);reseal(e);add('bad-data-'+id,d,e,false)};
for(const k of ['status','future','stats','hist','cards','prefs','savedAt'])dm('miss-'+k,'data sin '+k,d=>{delete d[k]});
dm('status-arr','status es una lista',d=>{d.status=[]});
dm('status-val','status con valor desconocido',d=>{d.status.t01='visto'});
dm('status-key','status con clave no válida',d=>{d.status.tema1='est'});
dm('future-val','future con valor de status',d=>{d.future.f0='dom'});
dm('stats-n-neg','stats.n negativo',d=>{d.stats.n=-1});
dm('stats-n-dec','stats.n decimal',d=>{d.stats.n=1.5});
dm('stats-n-str','stats.n texto',d=>{d.stats.n='mucho'});
dm('stats-topics-miss','stats.topics ausente',d=>{delete d.stats.topics});
dm('stats-topic-num','stats.topics.t01 = 5',d=>{d.stats.topics.t01=5});
dm('stats-topic-extra','stats.topics.t01 con campo extra',d=>{d.stats.topics.t01.x=1});
dm('stats-tag-okn','stats.tags con forma {ok,n} (error de la rev. 1)',d=>{d.stats.tags['modal-de']={ok:1,n:2}});
dm('stats-conf-arr','stats.conf es una lista',d=>{d.stats.conf=[]});
dm('hist-obj','hist es un objeto',d=>{d.hist={}});
dm('hist-151','hist con 151 entradas',d=>{while(d.hist.length<151)d.hist.push(clone(d.hist[0]))});
dm('hist-extra','hist[0] con campo extra',d=>{d.hist[0].user='x'});
dm('hist-mode','hist[0].m = "mix"',d=>{d.hist[0].m='mix'});
dm('hist-q91','hist[0].q de 91 caracteres',d=>{d.hist[0].q='a'.repeat(91)});
dm('hist-ok-num','hist[0].ok = 1 (no booleano)',d=>{d.hist[0].ok=1});
dm('hist-d-str','hist[0].d texto',d=>{d.hist[0].d='hoy'});
dm('cards-b7','carta en caja 7',d=>{d.cards[Object.keys(d.cards)[0]].b=7});
dm('cards-extra','carta con campo extra',d=>{d.cards[Object.keys(d.cards)[0]].z=1});
dm('prefs-slow','prefs.slow = "sí"',d=>{d.prefs.slow='sí'});
dm('lab-verb','prefs.lab.verb desconocido',d=>{d.prefs.lab.verb='courir'});
dm('lab-ci','prefs.lab.ci negativo',d=>{d.prefs.lab.ci=-1});
dm('lab-q','prefs.lab.q = "ec"',d=>{d.prefs.lab.q='ec'});
dm('lab-pron','prefs.lab.pron = "yo"',d=>{d.prefs.lab.pron='yo'});
dm('saved-str','savedAt texto',d=>{d.savedAt='ayer'});
add('bad-legacy-b11','texto antiguo con stats vacío',Object.assign(clone(S11.data),{stats:{}}),false);
add('bad-legacy-hist','texto antiguo con hist roto',Object.assign(clone(S11.data),{hist:'x'}),false);

(async()=>{
const b=await chromium.launch();
async function page(seed,init){const ctx=await b.newContext({acceptDownloads:true});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));if(init)await p.addInitScript(init);
  await p.goto(APP);await p.evaluate(([s,K])=>{localStorage.clear();if(s!==null)localStorage.setItem(K,s)},[seed===null?null:(typeof seed==='string'?seed:JSON.stringify(seed)),KEY]);
  await p.goto(APP+'#progreso');await p.reload();await p.waitForTimeout(120);return {p,ctx,errs}}
const snap=p=>p.evaluate(([K,P])=>({raw:localStorage.getItem(K),pre:localStorage.getItem(P),st:JSON.stringify(window.__mf.getState())}),[KEY,PRE]);
async function restoreUI(p,text){if(!(await p.isVisible('#bkin')))await p.click('summary:has-text("Copia de seguridad")');
  await p.evaluate(t=>{document.querySelector('#bkin').value=t},text);await p.click('#bkload');await p.waitForTimeout(60);
  return {toast:await p.textContent('#toast'),res:(await p.textContent('#bkres').catch(()=>''))||''}}

// ---------- DF: diferencial app ↔ verificador Python ----------
{const tmp=path.join(os.tmpdir(),'mf-df.json');fs.writeFileSync(tmp,JSON.stringify(C.map(c=>c.doc)));
 const pyv=JSON.parse(cp.execFileSync('python3',['-I',path.join(__dirname,'verify_backup.py'),'--batch',tmp],{encoding:'utf8'}));
 const {p,ctx}=await page(null);const appv=await p.evaluate(docs=>docs.map(d=>!window.__mf.parseBackup(d).errors),C.map(c=>c.doc));await ctx.close();
 let agree=0;C.forEach((c,i)=>{const good=appv[i]===c.exp&&pyv[i]===c.exp;if(good)agree++;else ok('DF-'+c.id,false,`${c.d}: app=${appv[i]} python=${pyv[i]} esperado=${c.exp}`)});
 ok('DF-ALL',agree===C.length,`${agree}/${C.length} casos: app y verificador independiente coinciden con lo esperado (${C.filter(c=>c.exp).length} válidos, ${C.filter(c=>!c.exp).length} inválidos)`)}

// ---------- RJ: cada copia rechazada por la interfaz deja todo intacto ----------
{const {p,ctx,errs}=await page(USER);const s0=await snap(p);let intact=0,msgs=0;const bad=C.filter(c=>!c.exp);
 for(const c of bad){const x=await restoreUI(p,c.doc);const s1=await snap(p);if(s1.raw===s0.raw&&s1.pre===s0.pre&&s1.st===s0.st)intact++;else ok('RJ-'+c.id,false,c.d+': el estado cambió');if(/no cambió/.test(x.res)&&/rechazada/.test(x.toast))msgs++}
 ok('RJ-ALL',intact===bad.length,`${intact}/${bad.length} copias inválidas: localStorage, copia previa y estado en memoria idénticos byte a byte`);
 ok('RJ-MSG',msgs===bad.length,`${msgs}/${bad.length}: el aviso dice que se rechazó y que el progreso no cambió`);
 await p.reload();await p.waitForTimeout(100);for(const h of ['labo','temario','practica','progreso']){await p.goto(APP+'#'+h);await p.waitForTimeout(60)}
 ok('RJ-RELOAD',errs.length===0&&(await snap(p)).raw===s0.raw,'tras recargar: mismo progreso y ningún error (antes, B-11 rompía la app) '+errs.join('|'));
 const x=await restoreUI(p,'{"stats":{}}');ok('RJ-LIST',/data\.status/.test(x.res)&&/data\.stats\.topics/.test(x.res),'el aviso enumera los campos que faltan');
 await ctx.close()}

// ---------- AT: reversión ante fallos inyectados ----------
const AT=[
 ['AT-01','fallo al dibujar las vistas (probe)',`(()=>{const o=Date.prototype.toLocaleString;Date.prototype.toLocaleString=function(l,opt){if(window.__boom&&opt){window.__boom=false;throw new Error('fallo inyectado al dibujar')}return o.apply(this,arguments)}})()`],
 ['AT-02','fallo al escribir el progreso',`(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__boom&&k==='${KEY}'&&v!==window.__prev)throw new Error('QuotaExceededError inyectado');return o.call(this,k,v)}})()`],
 ['AT-03','la lectura de verificación no coincide',`(()=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem;let armed=false;Storage.prototype.setItem=function(k,v){if(window.__boom&&k==='${KEY}'&&v!==window.__prev)armed=true;return s.call(this,k,v)};Storage.prototype.getItem=function(k){if(armed&&k==='${KEY}'){armed=false;return 'corrupto'}return g.call(this,k)}})()`],
];
for(const [id,d,init] of AT){const {p,ctx}=await page(USER,init);const s0=await snap(p);
 await p.evaluate(K=>{window.__prev=localStorage.getItem(K);window.__boom=true},KEY);
 const x=await restoreUI(p,JSON.stringify(S11));await p.evaluate(()=>{window.__boom=false});const s1=await snap(p);
 ok(id,s1.raw===s0.raw&&s1.st===s0.st&&/se deshizo/.test(x.res)&&/no cambió/.test(x.res),`${d}: progreso intacto en almacenamiento y memoria; aviso «${x.res.slice(0,90)}…»`);
 ok(id+'b',s1.pre&&JSON.parse(s1.pre).data&&JSON.stringify(JSON.parse(s1.pre).data.status)===JSON.stringify(USER.status),`${d}: la copia previa existe y contiene el progreso anterior`);
 await p.reload();ok(id+'c',(await snap(p)).raw===s0.raw,`${d}: tras recargar sigue el progreso original`);await ctx.close()}
{const {p,ctx}=await page(USER,`(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__boom&&k==='${PRE}')throw new Error('lleno');return o.call(this,k,v)}})()`);
 const s0=await snap(p);await p.evaluate(()=>{window.__boom=true});const x=await restoreUI(p,JSON.stringify(S11));const s1=await snap(p);
 ok('AT-04',s1.raw===s0.raw&&s1.st===s0.st&&s1.pre===null&&/copia previa/.test(x.res),'si no se puede guardar la copia previa, no se restaura nada');await ctx.close()}

// ---------- UN: restauración correcta, copia previa y deshacer ----------
{const {p,ctx,errs}=await page(USER);const s0=await snap(p);
 const x=await restoreUI(p,JSON.stringify(S11));const s1=await snap(p);const st1=JSON.parse(s1.st);
 ok('UN-01',/restaurado/.test(x.res)&&JSON.stringify({...st1,savedAt:0})===JSON.stringify({...toV2(S11.data),savedAt:0}),'restauración válida: el estado es el del archivo, migrado al formato 2 (salvo savedAt)');
 const pre=JSON.parse(s1.pre);const vr=await p.evaluate(t=>!window.__mf.parseBackup(t).errors,s1.pre);
 ok('UN-02',vr&&JSON.stringify(pre.data)===s0.raw,'la copia previa es un respaldo válido (checksum incluido) idéntico al progreso anterior');
 ok('UN-03',!!(await p.$('#bkundo')),'aparece «Deshacer la última restauración»');
 await p.click('#bkundo');await p.waitForTimeout(80);const s2=await snap(p);const st2=JSON.parse(s2.st);
 ok('UN-04',JSON.stringify({...st2,savedAt:0})===JSON.stringify({...USER,savedAt:0}),'deshacer recupera el progreso anterior');
 ok('UN-05',JSON.stringify(JSON.parse(s2.pre).data.status)===JSON.stringify(S11.data.status),'y guarda a su vez el estado deshecho (se puede rehacer)');
 ok('UN-06',errs.length===0,'sin errores de consola '+errs.join('|'));await ctx.close()}

// ---------- LD: abrir la app con datos dañados ----------
for(const [id,d,raw] of [['LD-01','estado de B-11 guardado por la 1.1.0',JSON.stringify(Object.assign(clone(USER),{stats:{}}))],['LD-02','almacenamiento con texto no JSON','{roto'],['LD-03','almacenamiento con un número','42'],['LD-04','status como lista y hist como texto',JSON.stringify(Object.assign(clone(USER),{status:[],hist:'x'}))]]){
 const {p,ctx,errs}=await page(raw);for(const h of ['labo','temario','tema-t01','practica','futuro','progreso']){await p.goto(APP+'#'+h);await p.waitForTimeout(60)}
 const q=await p.evaluate(()=>{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('monfrancais-v1-quarantine-'))return localStorage.getItem(k)}return null});const notice=await p.isVisible('#bkbad');
 const keyNow=await p.evaluate(K=>localStorage.getItem(K),KEY);
 // D3: el original va a la cuarentena por contenido (la ranura única BAD_KEY de la 1.1.x era destructiva) y la clave original NO se sobrescribe
 ok(id,errs.length===0&&q&&JSON.parse(q).raw===raw&&keyNow===raw&&notice,`${d}: la app abre sin errores, el original se conserva intacto (en cuarentena y sin sobrescribir) y se avisa `+errs.join('|'));
 if(id==='LD-01'){const s=JSON.parse(await p.evaluate(()=>JSON.stringify(window.__mf.getState())));ok('LD-01b',JSON.stringify(s.status)===JSON.stringify(USER.status)&&s.hist.length===USER.hist.length,'los datos válidos que quedaban (estados, historial) se conservan; solo se rellenan los que faltan')}
 if(id==='LD-01'){const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#bkbad')]);ok('LD-01c',JSON.parse(fs.readFileSync(await dl.path(),'utf8')).raw===raw,'«Descargar los datos originales dañados» entrega el original')}
 await ctx.close()}
for(const [id,seed] of [['LD-05',USER],['LD-06',toV2(S10.data)]]){const {p,ctx}=await page(seed);const bad=await p.evaluate(B=>localStorage.getItem(B),BAD);
 ok(id,bad===null&&!(await p.isVisible('#bkbad'))&&(await snap(p)).raw===JSON.stringify(seed),'datos válidos: sin falsos positivos, nada se modifica ('+(id==='LD-05'?'estado de usuario':'ejemplo 1.1.0')+')');await ctx.close()}

// ---------- RM: sincronización con la cuenta (Claude db simulado) ----------
// D3: el servidor simulado distingue rutas (la cuarentena de la cuenta es otro documento: data/users/u1/quarantine-<huella>)
const mock=remote=>`(()=>{window.__pushed=null;const R=${JSON.stringify(remote)},DB={'data/users/u1/progress-v2':JSON.stringify({state:R})};window.__db=DB;window.claude={use:async n=>{if(n==='user')return {id:async()=>'u1'};if(n==='db')return {doc:p=>({get:async()=>({exists:p in DB,metadata:{fromCache:false,hasPendingWrites:false},data:()=>p in DB?JSON.parse(DB[p]):undefined}),set:async v=>{DB[p]=JSON.stringify(v);if(p.endsWith('/progress-v2'))window.__pushed=v}})};return null}}})()`;
const qdoc=p=>p.evaluate(()=>{for(const k in window.__db)if(k.includes('/quarantine-'))return JSON.parse(window.__db[k]).q;return null});
const waitP=async p=>{for(let i=0;i<30;i++){const v=await p.evaluate(()=>window.__pushed);if(v)return v;await p.waitForTimeout(100)}return null};
{const remote=Object.assign(clone(USER),{stats:{},savedAt:1799999999999});const {p,ctx,errs}=await page(USER,mock(remote));await p.waitForTimeout(400);const pushed=await waitP(p);
 ok('RM-01',(await snap(p)).raw===JSON.stringify(USER)&&pushed&&pushed.state.stats.n===USER.stats.n&&errs.length===0,'copia remota dañada y más reciente: se ignora, se conserva la local y se sube la local');await ctx.close()}
{const remote=Object.assign(toV2(S11.data),{savedAt:1799999999999});const {p,ctx}=await page(USER,mock(remote));await p.waitForTimeout(500);
 ok('RM-02',JSON.parse((await snap(p)).st).stats.n===S11.data.stats.n,'copia remota válida y más reciente: se aplica (comportamiento anterior)');await ctx.close()}
{const remote=Object.assign(clone(USER),{stats:{},savedAt:1799999999999});const {p,ctx,errs}=await page(null,mock(remote));await p.waitForTimeout(500);const s=JSON.parse((await snap(p)).st);const q=await qdoc(p);
 const lock=await p.evaluate(()=>window.__mf.quarantine().lock),pushed0=await p.evaluate(()=>window.__pushed);
 // D3: la reparación ya no se aplica sola: se propone (en memoria), el original queda en cuarentena en la cuenta y no se escribe nada hasta confirmar
 ok('RM-03',JSON.stringify(s.status)===JSON.stringify(USER.status)&&q&&q.raw===JSON.stringify({state:remote})&&lock&&lock.origin==='remote'&&lock.durable&&pushed0===null&&errs.length===0,'navegador vacío y copia remota dañada: original en cuarentena en la cuenta, reparación propuesta sin guardar');
 await p.evaluate(()=>window.__mf._q.apply());const pushed=await waitP(p);
 ok('RM-03b',pushed&&JSON.stringify(pushed.state.status)===JSON.stringify(USER.status)&&!(await p.evaluate(()=>window.__mf.quarantine().lock)),'al confirmar la reparación se guarda y se envía; el original sigue en cuarentena');await ctx.close()}

await b.close();console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);if(fails)process.exitCode=1;
})();
