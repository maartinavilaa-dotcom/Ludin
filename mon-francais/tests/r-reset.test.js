const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// R-RESET · reinicio de estadísticas seguro (app 1.1.2). Ejecuta: node tests/r-reset.test.js
// RS: comportamiento y conservación · RV: copia previa validada · RF: fallos inyectados (almacenamiento lleno, escritura, verificación, dibujado)
// RR: recarga y recuperación · RO: rotación de copias (no sobrescribir sin gestionar) · RG: regresión · RY: sincronización
const path=require('path'),fs=require('fs'),os=require('os'),cp=require('child_process');
const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),APP=fileUrl(path.join(ROOT,'index.html'));
const {toV2}=require('./lib-v2');
const KEY='monfrancais-v2',P1='monfrancais-v2-prerestore',   // D5: estado v2
      P2=P1+'-2',P3=P1+'-3';
const S=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.1.json'),'utf8'));
const clone=o=>JSON.parse(JSON.stringify(o));
const USER=toV2(clone(S.data));USER.status={t01:'dom',t02:'est',t13:'apr'};USER.future={f0:'est'};USER.savedAt=1795000000000;
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const pyOK=txt=>{const f=path.join(os.tmpdir(),'mf-rs-'+Math.random().toString(36).slice(2)+'.json');fs.writeFileSync(f,txt);const r=cp.spawnSync('python3',['-I',path.join(__dirname,'verify_backup.py'),f],{encoding:'utf8'});fs.unlinkSync(f);return r.status===0};

(async()=>{
const b=await chromium.launch();
async function page(seed,init){const ctx=await b.newContext({acceptDownloads:true});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));if(init)await p.addInitScript(init);
  await p.goto(APP);await p.evaluate(([s,K])=>{localStorage.clear();if(s!==null)localStorage.setItem(K,s)},[seed===null?null:(typeof seed==='string'?seed:JSON.stringify(seed)),KEY]);
  await p.goto(APP+'#progreso');await p.reload();await p.waitForTimeout(120);return {p,ctx,errs}}
const snap=p=>p.evaluate(K=>({raw:localStorage.getItem(K[0]),p1:localStorage.getItem(K[1]),p2:localStorage.getItem(K[2]),p3:localStorage.getItem(K[3]),st:JSON.stringify(window.__mf.getState())}),[KEY,P1,P2,P3]);
const open=async p=>{if(!(await p.isVisible('#rsask')))await p.click('summary:has-text("Copia de seguridad")')};
async function reset(p){await open(p);await p.click('#rsask');await p.click('#rsyes');await p.waitForTimeout(80);return {toast:await p.textContent('#toast'),res:(await p.textContent('#bkres').catch(()=>''))||''}}
async function restore(p,t){await open(p);await p.evaluate(x=>{document.querySelector('#bkin').value=x},t);await p.click('#bkload');await p.waitForTimeout(80)}
const noTime=o=>{const c=clone(o);delete c.savedAt;return c};

// RS · comportamiento acordado y copia completa
{const {p,ctx,errs}=await page(USER);const s0=await snap(p);
 await open(p);await p.click('#rsask');const mid=await snap(p);ok('RS-01',mid.raw===s0.raw&&mid.p1===null,'pedir el reinicio no cambia nada hasta confirmar');
 await p.click('#rsno');ok('RS-02',(await snap(p)).raw===s0.raw,'«Cancelar» no cambia nada');
 const x=await reset(p);const s1=await snap(p);const st1=JSON.parse(s1.st);
 ok('RS-03',JSON.stringify(st1.status)===JSON.stringify(USER.status)&&JSON.stringify(st1.future)===JSON.stringify(USER.future)&&JSON.stringify(st1.prefs)===JSON.stringify(USER.prefs),'se conservan estados de temas, temas futuros y preferencias');
 ok('RS-04',st1.stats.n===0&&st1.stats.ok===0&&!Object.keys(st1.stats.topics).length&&!Object.keys(st1.stats.verbs).length&&!Object.keys(st1.stats.tags).length&&!st1.hist.length&&!Object.keys(st1.cards).length,'se borran ejercicios, errores, historial y flashcards');
 ok('RS-05',s1.raw===s1.st&&st1.savedAt>USER.savedAt,'el reinicio se escribió y verificó (almacenamiento = memoria)');
 const pre=JSON.parse(s1.p1);
 ok('RV-01',await p.evaluate(t=>!window.__mf.parseBackup(t).errors,s1.p1),'la copia previa supera parseBackup (checksum, versiones, resumen, datos)');
 ok('RV-02',JSON.stringify(pre.data)===s0.raw&&/reiniciar estadísticas/.test(pre.note),'la copia previa contiene el progreso completo anterior, byte a byte, con su motivo');
 ok('RV-03',pyOK(s1.p1),'la copia previa supera también el verificador Python independiente');
 ok('RS-06',/copia/.test(x.toast)&&/Deshacer/.test(x.res),'el aviso confirma la copia y ofrece deshacer');
 ok('RS-07',errs.length===0,'sin errores de consola '+errs.join('|'));
 // RR · recarga y recuperación
 await p.reload();await p.waitForTimeout(100);ok('RR-01',(await snap(p)).raw===s1.raw,'tras recargar, el reinicio persiste');
 await open(p);await p.click('#bkundo');await p.waitForTimeout(80);const s2=await snap(p);
 ok('RR-02',JSON.stringify(noTime(JSON.parse(s2.st)))===JSON.stringify(noTime(USER)),'«Deshacer la última operación» recupera todo el progreso');
 ok('RR-03',JSON.stringify(JSON.parse(s2.p1).data)===s1.raw&&JSON.stringify(JSON.parse(s2.p2).data)===s0.raw,'deshacer guarda el estado reiniciado y conserva la copia original en la ranura 2');
 await p.reload();await p.waitForTimeout(100);ok('RR-04',JSON.stringify(noTime(JSON.parse((await snap(p)).raw)))===JSON.stringify(noTime(USER)),'tras recargar, la recuperación persiste');
 const [dl]=await Promise.all([p.waitForEvent('download'),(async()=>{await open(p);await p.click('[data-pred="1"]')})()]);
 ok('RR-05',JSON.stringify(JSON.parse(fs.readFileSync(await dl.path(),'utf8')).data)===s0.raw,'cada copia automática se puede descargar');
 await ctx.close()}

// RF · fallos inyectados: nada cambia, ni en almacenamiento ni en memoria, ni tras recargar
const quota=`(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__boom){const e=new Error('QuotaExceededError');e.name='QuotaExceededError';throw e}return o.call(this,k,v)}})()`;
const writeFail=`(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__boom&&k==='${KEY}'&&v!==window.__prev)throw new Error('escritura fallida');return o.call(this,k,v)}})()`;
const verifyFail=`(()=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem;let a=false;Storage.prototype.setItem=function(k,v){if(window.__boom&&k==='${KEY}'&&v!==window.__prev)a=true;return s.call(this,k,v)};Storage.prototype.getItem=function(k){if(a&&k==='${KEY}'){a=false;return 'corrupto'}return g.call(this,k)}})()`;
const renderFail=`(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){const r=o.call(this,k,v);if(window.__boom&&k==='${P1}'){window.__boom=false;window.__arm=true}return r};const d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');Object.defineProperty(Element.prototype,'innerHTML',{configurable:true,get:d.get,set(v){if(window.__arm){window.__arm=false;throw new Error('fallo al dibujar')}return d.set.call(this,v)}})})()`;
const shiftFail=`(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__boom&&k==='${P2}')throw new Error('lleno');return o.call(this,k,v)}})()`;
for(const [id,d,init,expectPre] of [['RF-01','almacenamiento lleno (toda escritura falla)',quota,false],['RF-02','falla la escritura del progreso',writeFail,true],['RF-03','la verificación de lo escrito no coincide',verifyFail,true],['RF-04','falla el dibujado con el estado reiniciado',renderFail,true]]){
 const {p,ctx}=await page(USER,init);const s0=await snap(p);await p.evaluate(K=>{window.__prev=localStorage.getItem(K);window.__boom=true},KEY);
 const x=await reset(p);await p.evaluate(()=>{window.__boom=false});const s1=await snap(p);
 ok(id,s1.raw===s0.raw&&s1.st===s0.st&&/no cambió/.test(x.res),`${d}: progreso intacto en almacenamiento y memoria; aviso «${x.res.slice(0,70)}…»`);
 ok(id+'b',expectPre?(s1.p1&&JSON.stringify(JSON.parse(s1.p1).data)===s0.raw):s1.p1===null,expectPre?`${d}: la copia previa quedó guardada y es correcta`:`${d}: no se guardó nada`);
 await p.reload();await p.waitForTimeout(80);ok(id+'c',(await snap(p)).raw===s0.raw,`${d}: tras recargar sigue el progreso original`);await ctx.close()}
{// fallo al desplazar copias: no se pierde ninguna copia existente
 const {p,ctx}=await page(USER,shiftFail);await reset(p);const s1=await snap(p);await restore(p,JSON.stringify(S));const s2=await snap(p);
 await p.evaluate(()=>{window.__boom=true});const x=await reset(p);await p.evaluate(()=>{window.__boom=false});const s3=await snap(p);
 ok('RF-05',s3.raw===s2.raw&&s3.p1===s2.p1&&s3.p2===s2.p2&&/no cambió/.test(x.res),'si no se puede desplazar una copia, se aborta: progreso y copias existentes intactos');await ctx.close()}

// RV-04/05 · D3 (1.2.0-c): un valor interno no válido ya no bloquea reiniciar ni restaurar, y el original no se pierde.
// Antes (1.1.2–D2) la carga tolerante lo conservaba y la operación se rechazaba (no se podía respaldar). Ahora la carga estricta
// lo detecta, guarda el original intacto en cuarentena (duradera fuera del visor) y la copia previa es la reparación propuesta (válida).
const qRaw=p=>p.evaluate(()=>{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('monfrancais-v1-quarantine-'))return JSON.parse(localStorage.getItem(k)).raw}return null});
{const bad=clone(USER);bad.hist[0].ok=1;
 const {p,ctx}=await page(bad);const s0=await snap(p);const q0=await qRaw(p);const x=await reset(p);const s1=await snap(p);
 ok('RV-04',q0===JSON.stringify(bad)&&s0.raw===JSON.stringify(bad)&&s1.raw!==s0.raw&&s1.p1&&pyOK(s1.p1)&&!JSON.parse(s1.p1).data.hist.some(h=>typeof h.ok!=='boolean')&&(await qRaw(p))===s0.raw&&!/no supera/.test(x.res),'D3: con un valor interno no válido el reinicio ya no se bloquea; el original sigue intacto en cuarentena y la copia previa es válida');
 await restore(p,JSON.stringify(S));const s2=await snap(p);
 ok('RV-05',JSON.parse(s2.st).stats.n===S.data.stats.n&&(await qRaw(p))===s0.raw,'D3: «Restaurar» también funciona y el original dañado sigue en cuarentena');await ctx.close()}

// RO · rotación: nunca se sobrescribe una copia recuperable sin desplazarla
{const {p,ctx}=await page(USER);const u=(await snap(p)).raw;
 await restore(p,JSON.stringify(S));const a=(await snap(p)).raw;           // p1=USER
 await reset(p);const r1=(await snap(p)).raw;                              // p1=A, p2=USER
 let s=await snap(p);ok('RO-01',JSON.stringify(JSON.parse(s.p1).data)===a&&JSON.stringify(JSON.parse(s.p2).data)===u,'una segunda operación desplaza la copia anterior a la ranura 2');
 await reset(p);s=await snap(p);                                           // mismo contenido (estadísticas ya vacías) → sin duplicar
 ok('RO-02',JSON.stringify(JSON.parse(s.p1).data)===r1&&JSON.stringify(JSON.parse(s.p2).data)===a&&JSON.stringify(JSON.parse(s.p3).data)===u,'tres copias distintas en las 3 ranuras');
 await reset(p);const s4=await snap(p);ok('RO-03',s4.p1===s.p1&&s4.p2===s.p2&&s4.p3===s.p3,'una copia con datos idénticos a la última no se duplica ni desplaza las demás');
 await restore(p,JSON.stringify(S));const s5=await snap(p);ok('RO-04a',s5.p1===s.p1&&s5.p3===s.p3&&JSON.parse(s5.raw).stats.n===S.data.stats.n,'restaurar tras un reinicio sin cambios tampoco duplica la copia (se compara el contenido, no la hora)');
 const sd=JSON.stringify(noTime(JSON.parse(s5.raw)));await reset(p);s=await snap(p);
 ok('RO-04',JSON.stringify(noTime(JSON.parse(s.p1).data))===sd&&JSON.stringify(JSON.parse(s.p2).data)===r1&&JSON.stringify(JSON.parse(s.p3).data)===a,'con las 3 ranuras llenas, solo se descarta la más antigua, y después de guardar la nueva');
 const L=await p.evaluate(()=>window.__mf.preList().map(c=>c.ok));ok('RO-05',L.length===3&&L.every(Boolean),'la lista de copias automáticas muestra 3 copias válidas');
 await p.click('[data-prer="2"]');await p.waitForTimeout(80);ok('RO-06',JSON.parse((await snap(p)).raw).stats.n===S.data.stats.n,'restaurar desde una ranura anterior funciona (validada con parseBackup)');
 ok('RO-07',[1,2,3].every(i=>pyOK(i===1?s.p1:i===2?s.p2:s.p3)),'las 3 copias superan el verificador Python');
 await ctx.close()}

// RG · regresión con la 1.1.1: una copia previa existente en PRE_KEY sigue sirviendo para deshacer
{const {p,ctx}=await page(USER);const old=JSON.stringify(Object.assign(clone(S),{note:'Estado anterior a la restauración (archivo 1.1.1)'}));await p.evaluate(([k,v])=>localStorage.setItem(k,v),[P1,old]);await p.reload();
 await reset(p);const s=await snap(p);ok('RG-01',s.p2===old,'la copia previa escrita por la 1.1.1 se conserva (se desplaza a la ranura 2), no se sobrescribe');
 await p.click('[data-prer="1"]');await p.waitForTimeout(80);ok('RG-02',JSON.parse((await snap(p)).raw).stats.n===S.data.stats.n,'y se puede restaurar');await ctx.close()}

{// RG-03 · móvil 390 px: sección de copias y lista de copias automáticas sin desbordar
 const {p,ctx,errs}=await page(USER);await p.setViewportSize({width:390,height:844});await reset(p);await restore(p,JSON.stringify(S));
 const w=await p.evaluate(()=>document.documentElement.scrollWidth);ok('RG-03',w<=390&&errs.length===0,'a 390 px no hay desplazamiento horizontal (ancho '+w+') ni errores');await ctx.close()}

// RY · sincronización: solo se sube el estado reiniciado tras confirmar; si falla, no se sube nada
const mock=`(()=>{window.__pushed=[];window.claude={use:async n=>{if(n==='user')return {id:async()=>'u1'};if(n==='db'){const D={};return {doc:p=>({get:async()=>({exists:p in D,metadata:{fromCache:false,hasPendingWrites:false},data:()=>D[p]}),set:async v=>{D[p]=JSON.parse(JSON.stringify(v));if(p.endsWith('/progress-v2'))window.__pushed.push(v)}})}}return null}}})()`;
{const {p,ctx}=await page(USER,mock);await p.waitForTimeout(500);const n0=await p.evaluate(()=>window.__pushed.length);await reset(p);await p.waitForTimeout(2600);
 const pushed=await p.evaluate(()=>window.__pushed);ok('RY-01',pushed.length>n0&&pushed[pushed.length-1].state.stats.n===0,'tras un reinicio correcto se sincroniza el estado reiniciado');await ctx.close()}
{const {p,ctx}=await page(USER,mock+';'+writeFail);await p.waitForTimeout(500);const n0=await p.evaluate(()=>window.__pushed.length);await p.evaluate(K=>{window.__prev=localStorage.getItem(K);window.__boom=true},KEY);await reset(p);await p.waitForTimeout(2600);
 const pushed=await p.evaluate(()=>window.__pushed);ok('RY-02',pushed.every(v=>v.state.stats.n===USER.stats.n)&&pushed.length>=n0,'si el reinicio falla, nunca se sube un estado reiniciado');await ctx.close()}

await b.close();console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);if(fails)process.exitCode=1;
})();
