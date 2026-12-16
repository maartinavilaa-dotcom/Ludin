const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// Fase 0 · compatibilidad, reglas de validación reales y checksum.
// Ejecuta: node tests/phase0-compat.test.js   (requiere playwright + chromium, python3)
// Usa la app 1.1.0 (index.html) y la 1.0.0 extraída de git (commit 4dfba2c).
const path=require('path'),fs=require('fs'),os=require('os'),cp=require('child_process');
const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const V11=fileUrl(path.join(ROOT,'index.html'));
const V10_FILE=path.join(os.tmpdir(),'mon-francais-v1.0.0.html');
fs.writeFileSync(V10_FILE,cp.execSync('git show 4dfba2c:mon-francais/index.html',{cwd:ROOT}));
const V10=fileUrl(V10_FILE);
const V110_FILE=path.join(os.tmpdir(),'mon-francais-v1.1.0.html');
fs.writeFileSync(V110_FILE,cp.execSync('git show 6c8816a:mon-francais/index.html',{cwd:ROOT}));
const V110=fileUrl(V110_FILE);
const S111=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.1.json'),'utf8'));
const SAMPLE=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.0.json'),'utf8'));
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const K=[];const known=(id,c,m)=>{K.push((c?'KNOWN ':'GONE  ')+id+' '+m)};
const strip=o=>{const c=JSON.parse(JSON.stringify(o));delete c.savedAt;return c};
// D5: la app actual (V11) guarda en 'monfrancais-v2' y migra lo que encuentra en 'monfrancais-v1'; las versiones antiguas usan 'monfrancais-v1'
const {toV2}=require('./lib-v2');const KOF=url=>url.startsWith(V11)?'monfrancais-v2':'monfrancais-v1';
const py=args=>cp.spawnSync('python3',['-I',path.join(__dirname,'verify_backup.py'),...args],{encoding:'utf8'});

(async()=>{
const b=await chromium.launch();
async function open(url,seed){const ctx=await b.newContext({acceptDownloads:true});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto(url);await p.evaluate(s=>{localStorage.clear();if(s)localStorage.setItem('monfrancais-v1',JSON.stringify(s))},seed||null);
  await p.goto(url.split('#')[0]+'#progreso');await p.reload();await p.waitForTimeout(150);return {p,ctx,errs}}
async function restore(p,text){if(!(await p.isVisible('#bkin')))await p.click('summary:has-text("Copia de seguridad")');
  await p.fill('#bkin',text);await p.click('#bkload');await p.waitForTimeout(100);
  return {toast:await p.textContent('#toast'),state:await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),KOF(p.url()))}}

// CK: checksum — la app y el verificador Python dan el mismo resultado
{const {p,ctx}=await open(V11);const vec=py(['--vectors']).stdout.trim().split('\n').map(l=>{const i=l.lastIndexOf(' ');return [JSON.parse(l.slice(0,i)),l.slice(i+1)]});
 for(const [s,h] of vec){const js=await p.evaluate(s=>window.__mf.bkHash(s),s);ok('CK-01',js===h,`vector ${JSON.stringify(s)}: app ${js} / python ${h}`)}
 ok('CK-02',vec[0][1]==='fnv1a32:811c9dc5'&&vec[1][1]==='fnv1a32:e40c292c'&&vec[2][1]==='fnv1a32:bf9cf968','vectores ASCII = FNV-1a 32 estándar ("", "a", "foobar")');
 const js=await p.evaluate(d=>window.__mf.bkHash(JSON.stringify(d)),SAMPLE.data);ok('CK-03',js===SAMPLE.checksum,'checksum del ejemplo recalculado en la app: '+js);
 await ctx.close()}

// SM: respaldo de ejemplo
{const r=py([path.join(ROOT,'samples','backup-sample-anon-v1.1.0.json')]);ok('SM-01',r.status===0,'verificador independiente: '+(r.status===0?'sin FAIL':r.stdout));
 const {p,ctx,errs}=await open(V11);const x=await restore(p,JSON.stringify(SAMPLE,null,1));
 ok('SM-02',/restaurado/.test(x.toast)&&JSON.stringify(strip(x.state))===JSON.stringify(strip(toV2(SAMPLE.data))),'el ejemplo se restaura y queda idéntico, migrado al formato 2 (salvo savedAt)');
 for(const h of ['progreso','temario','practica','labo','tema-t01','futuro']){await p.goto(V11+'#'+h);await p.waitForTimeout(120)}
 const g=await p.evaluate(()=>{try{for(let i=0;i<50;i++)window.__mf.genItem('mix');return 'ok'}catch(e){return e.message}});
 ok('SM-03',errs.length===0&&g==='ok','con el ejemplo cargado: 6 rutas y 50 ejercicios sin errores '+errs.join('|'));
 await p.goto(V11+'#progreso');await p.reload();const txt=await p.textContent('main');
 ok('SM-04',txt.includes('Elles parlent anglais.'),'Progreso muestra el historial del ejemplo');
 await ctx.close()}

// RT: ida y vuelta estable (exportar lo restaurado da el mismo data y checksum)
{const seed=JSON.parse(JSON.stringify(SAMPLE.data));const {p,ctx}=await open(V11,seed);await p.click('summary:has-text("Copia de seguridad")');
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#bkfile')]);const f=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
 ok('RT-01',JSON.stringify(f.data)===JSON.stringify(toV2(SAMPLE.data))&&f.schemaVersion===2,'re-exportar el ejemplo (migrado) da exactamente su formato 2');
 const [d1]=await Promise.all([p.waitForEvent('download'),p.click('#bkv1')]);const g=JSON.parse(fs.readFileSync(await d1.path(),'utf8'));
 ok('RT-02',JSON.stringify(g.data)===JSON.stringify(SAMPLE.data)&&g.checksum===SAMPLE.checksum&&JSON.stringify(g.summary)===JSON.stringify(SAMPLE.summary)&&g.schemaVersion===1&&g.storageKey==='monfrancais-v1'&&py([await d1.path()]).status===0,'D5 «Exportar para 1.1.2»: data, checksum y summary idénticos al original (formato 1, verificador Python sin FAIL)');
 await ctx.close()}

// VR: reglas de validación al restaurar en 1.1.0 (comportamiento REAL, incluidas las debilidades)
{const {p,ctx}=await open(V11,SAMPLE.data);const before=()=>p.evaluate(()=>localStorage.getItem('monfrancais-v2'));
 const reject=async(id,text,m)=>{const b0=await before();const x=await restore(p,text);ok(id,/rechazada/.test(x.toast)&&JSON.stringify(x.state)===b0,'rechazado sin cambios: '+m)};
 await reject('VR-01','{esto no es json','JSON inválido');
 await reject('VR-02',JSON.stringify({...SAMPLE,checksum:'fnv1a32:00000000'}),'checksum que no coincide');
 const t=JSON.parse(JSON.stringify(SAMPLE));t.data.stats.n=999;await reject('VR-03',JSON.stringify(t),'data modificada con el checksum original');
 await reject('VR-04',JSON.stringify({format:'otro-formato',data:SAMPLE.data}),'format desconocido y sin stats en la raíz');
 const ns=JSON.parse(JSON.stringify(SAMPLE));delete ns.data.stats;ns.checksum=await p.evaluate(d=>window.__mf.bkHash(JSON.stringify(d)),ns.data);
 await reject('VR-05',JSON.stringify(ns),'data sin stats (checksum correcto)');
 await reject('VR-06','null','null');
 // debilidades de la 1.1.0 corregidas en la 1.1.1 (B-10): ahora se rechazan
 const nc={...SAMPLE};delete nc.checksum;await reject('VR-07',JSON.stringify(nc),'respaldo sin checksum (1.1.0 lo aceptaba)');
 await reject('VR-08',JSON.stringify({...SAMPLE,schemaVersion:2}),'schemaVersion 2 (1.1.0 lo aceptaba)');
 const wt=JSON.parse(JSON.stringify(SAMPLE.data));wt.stats.n='mucho';await reject('VR-09',JSON.stringify(wt),'tipos incorrectos dentro de data (1.1.0 lo aceptaba)');
 await ctx.close()}

// B11: el caso de B-11 ya no destruye el progreso (detalle en tests/b11-restore.test.js)
{const {p,ctx}=await open(V11,SAMPLE.data);const errs=[];p.on('pageerror',e=>errs.push(e.message));const b0=await p.evaluate(()=>localStorage.getItem('monfrancais-v2'));
 const x=await restore(p,'{"stats":{}}');await p.reload();await p.waitForTimeout(150);const b1=await p.evaluate(()=>localStorage.getItem('monfrancais-v2'));
 ok('B11-01',/rechazada/.test(x.toast)&&b1===b0&&errs.length===0,'«Restaurar» con {"stats":{}}: rechazado, progreso intacto y la app funciona tras recargar');
 await ctx.close()}

// BC: compatibilidad entre versiones
{let {p,ctx}=await open(V11);let x=await restore(p,JSON.stringify(SAMPLE.data));
 ok('BC-01',/restaurado/.test(x.toast)&&JSON.stringify(strip(x.state))===JSON.stringify(strip(toV2(SAMPLE.data))),'la app restaura el formato antiguo (estado sin cabecera) y lo migra');await ctx.close();
 ({p,ctx}=await open(V10));x=await restore(p,JSON.stringify(SAMPLE));
 ok('BC-02',/no es una copia/.test(x.toast),'1.0.0 RECHAZA el archivo 1.1.0 completo (no conoce la cabecera)');
 x=await restore(p,JSON.stringify(SAMPLE.data));
 ok('BC-03',/restaurado/.test(x.toast)&&JSON.stringify(strip(x.state))===JSON.stringify(strip(SAMPLE.data)),'1.0.0 restaura el campo data del archivo 1.1.0');
 ok('BC-04',!(await p.$('#bkfile')),'1.0.0 no tiene el botón de descarga (control)');await ctx.close();
 // estado escrito por 1.0.0 en localStorage → abierto con 1.1.0 (actualización real del artifact)
 ({p,ctx}=await open(V10,SAMPLE.data));await p.goto(V10+'#practica');await p.reload();const s10=await p.evaluate(()=>localStorage.getItem('monfrancais-v1'));await ctx.close();
 const {p:p2,ctx:c2,errs}=await open(V11,JSON.parse(s10));const s11=await p2.evaluate(()=>[localStorage.getItem('monfrancais-v1'),localStorage.getItem('monfrancais-v2'),localStorage.getItem('monfrancais-v1-premigration')]);
 ok('BC-05',s11[0]===s10&&s11[2]===s10&&s11[1]===JSON.stringify(toV2(JSON.parse(s10)))&&errs.length===0,'D5: la app abre el estado guardado por 1.0.0, lo migra a v2 y deja el v1 intacto (más su copia permanente)');
 await p2.click('summary:has-text("Copia de seguridad")');const [dl]=await Promise.all([p2.waitForEvent('download'),p2.click('#bkv1')]);
 const f=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));ok('BC-06',JSON.stringify(f.data)===s10,'y «Exportar para 1.1.2» lo devuelve byte a byte');await c2.close();
 // 1.1.0 → 1.0.0 (volver atrás): la 1.0.0 lee el localStorage escrito por 1.1.0
 const {p:p3,ctx:c3,errs:e3}=await open(V10,SAMPLE.data);const s=await p3.evaluate(()=>JSON.parse(localStorage.getItem('monfrancais-v1')));
 ok('BC-07',JSON.stringify(strip(s))===JSON.stringify(strip(SAMPLE.data))&&e3.length===0,'1.0.0 abre el estado de 1.1.0 (la 1.1.0 no cambió la forma del estado)');await c3.close()}

// BC-08…10: 1.1.1 ↔ 1.1.0
{let {p,ctx}=await open(V110);let x=await restore(p,JSON.stringify(S111));
 ok('BC-08',/restaurado/.test(x.toast)&&JSON.stringify(strip(x.state))===JSON.stringify(strip(S111.data)),'1.1.0 restaura un archivo 1.1.1 (mismo formato 1)');await ctx.close();
 ({p,ctx}=await open(V11));x=await restore(p,JSON.stringify(SAMPLE));
 ok('BC-09',/restaurado/.test(x.toast),'1.1.1 restaura un archivo 1.1.0');await ctx.close();
 ({p,ctx}=await open(V10));x=await restore(p,JSON.stringify(S111));ok('BC-10',/no es una copia/.test(x.toast),'1.0.0 rechaza el archivo 1.1.1 completo (como el 1.1.0); acepta su campo data (BC-03)');await ctx.close()}

// AN: anonimato del ejemplo
{const txt=JSON.stringify(SAMPLE);const ds=[SAMPLE.data.savedAt,...SAMPLE.data.hist.map(h=>h.d),...Object.values(SAMPLE.data.cards).map(c=>c.d)];
 ok('AN-01',!/@|user|usuario|nombre|name/i.test(Object.keys(SAMPLE.data).join()+txt.replace(/"(q)":"[^"]*"/g,'')),'sin campos de identidad ni correos');
 ok('AN-02',ds.every(d=>d>=Date.UTC(2026,10,1)&&d<Date.UTC(2026,11,10)),'todas las fechas son ficticias (nov.–dic. 2026)');
 ok('AN-03',SAMPLE.exportedAt==='2026-11-28T19:45:00.000Z','fecha de exportación fija (archivo reproducible)')}

await b.close();console.log(R.join('\n'));if(K.length)console.log('\nErrores conocidos reproducidos:\n'+K.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);if(fails)process.exitCode=1;
})();
