const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
const __path=require('path');const __APP=fileUrl(__path.resolve(__dirname,'..','index.html'));const __OUT=require('os').tmpdir();
const {chromium}=require('playwright');const fs=require('fs');const {toV2}=require('./lib-v2');
// D5: el progreso se siembra como lo dejó la 1.1.2 (clave v1); la app lo migra a v2 al abrir y exporta en formato 2
const URL=__APP+'';
const seed={status:{t01:'est',t02:'apr',t08:'dom'},future:{f1:'conf'},stats:{topics:{t01:{ok:4,n:8}},verbs:{parler:{ok:3,n:5}},tags:{'modal-de':3},conf:{'peux → pourrais':2},ok:8,n:17},hist:[{d:1765000000000,m:'conj',q:'Elles parlent anglais.',ok:true}],cards:{'c-parlerpresils':{b:2,d:1765100000000}},prefs:{slow:true,lab:{pron:'elles',verb:'parler',modal:'',tense:'pres',neg:false,q:false,qt:'ec',ci:0}},savedAt:1765000000000};
const R=[];const ok=(c,m)=>{R.push((c?'PASS ':'FAIL ')+m)};
(async()=>{const b=await chromium.launch();
// --- 1-4: fuera de Claude
let ctx=await b.newContext({acceptDownloads:true,viewport:{width:390,height:844}});let p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL);await p.evaluate(s=>localStorage.setItem('monfrancais-v1',JSON.stringify(s)),seed);await p.goto(URL+'#progreso');await p.reload();
await p.click('summary:has-text("Copia de seguridad")');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#bkfile')]);
const fn=dl.suggestedFilename();const path=__path.join(__OUT,'export.json');await dl.saveAs(path);
const txt=fs.readFileSync(path,'utf8');const f=JSON.parse(txt);
ok(/^mon-francais-respaldo-\d{4}-\d{2}-\d{2}\.json$/.test(fn),'nombre de archivo '+fn);
ok(f.format==='mon-francais-backup'&&f.schemaVersion===2&&f.dataVersion===2&&f.appVersion==='1.2.0'&&f.storageKey==='monfrancais-v2','cabecera del respaldo (formato 2)');
const stored=await p.evaluate(()=>JSON.parse(localStorage.getItem('monfrancais-v2')));
ok(JSON.stringify(f.data)===JSON.stringify(stored),'data idéntico a localStorage');
const sd=toV2(seed);for(const k of Object.keys(sd))ok(JSON.stringify(f.data[k])===JSON.stringify(sd[k])||k==='savedAt','campo conservado: '+k);
const h=await p.evaluate(d=>window.__mf.bkHash(JSON.stringify(d)),f.data);ok(h===f.checksum,'checksum '+f.checksum);
ok(f.summary.topicStatuses===3&&f.summary.exercises===17&&f.summary.correct===8&&f.summary.history===1&&f.summary.cards===0&&JSON.stringify(f.data.meta.extra.cards)===JSON.stringify(seed.cards),'resumen '+JSON.stringify(f.summary)+'; la carta sin alias (c-parlerpresils, no existe en la 1.1.2) se conserva en meta.extra.cards');
// restaurar: reiniciar y pegar archivo
await p.click('#rsask');await p.click('#rsyes');if(!(await p.isVisible('#bkin')))await p.click('summary:has-text("Copia de seguridad")');
let after=await p.evaluate(()=>JSON.parse(localStorage.getItem('monfrancais-v2')));ok(after.stats.n===0&&after.status.t08==='dom','reinicio borra estadísticas y conserva estados');
await p.fill('#bkin',txt);await p.click('#bkload');
after=await p.evaluate(()=>JSON.parse(localStorage.getItem('monfrancais-v2')));const strip=o=>{const c=JSON.parse(JSON.stringify(o));delete c.savedAt;return c};
ok(JSON.stringify(strip(after))===JSON.stringify(strip(f.data)),'restaurar desde archivo exportado');
// checksum alterado
const bad=JSON.parse(txt);bad.data.stats.n=999;await p.evaluate(()=>{});await p.click('summary:has-text("Copia de seguridad")').catch(()=>{});
if(!(await p.isVisible('#bkin')))await p.click('summary:has-text("Copia de seguridad")');
await p.fill('#bkin',JSON.stringify(bad));await p.click('#bkload');
const t=await p.textContent('#toast');after=await p.evaluate(()=>JSON.parse(localStorage.getItem('monfrancais-v2')));
ok(after.stats.n===17&&/rechazada/.test(t),'archivo alterado rechazado ("'+t+'")');
// formato antiguo (Copiar copia de seguridad) sigue funcionando
if(!(await p.isVisible('#bkin')))await p.click('summary:has-text("Copia de seguridad")');
const old=JSON.parse(JSON.stringify(seed));old.stats.n=5;await p.fill('#bkin',JSON.stringify(old));await p.click('#bkload');
after=await p.evaluate(()=>JSON.parse(localStorage.getItem('monfrancais-v2')));ok(after.stats.n===5,'restaurar formato antiguo (texto copiado)');
ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=390,'sin scroll horizontal a 390 px');
await p.screenshot({path:__path.join(__OUT,'bk-mobile.png'),fullPage:false});
ok(errs.length===0,'sin errores de consola '+errs.join('|'));
await ctx.close();
// --- 5: dentro de Claude (simulado)
for(const mode of ['ok','declined','null']){
 ctx=await b.newContext();p=await ctx.newPage();
 await p.addInitScript(m=>{window.__saved=null;window.claude={use:async n=>{if(n!=='downloads')return null;if(m==='null')return null;return {save:async r=>{if(m==='declined')throw {code:'declined'};window.__saved=r;return {status:'saved'}}}}}},mode);
 await p.goto(URL);await p.evaluate(s=>localStorage.setItem('monfrancais-v1',JSON.stringify(s)),seed);await p.goto(URL+'#progreso');await p.reload();
 await p.click('summary:has-text("Copia de seguridad")');await p.click('#bkfile');await p.waitForTimeout(400);
 const r=await p.evaluate(()=>({s:window.__saved,t:document.querySelector('#toast').textContent,ta:document.querySelector('#bkin').value}));
 if(mode==='ok'){const d=JSON.parse(r.s.data);ok(/\.json$/.test(r.s.filename)&&d.data.stats.n===17,'Claude: downloads.save recibe '+r.s.filename)}
 if(mode==='declined')ok(/cancelada/.test(r.t)&&!r.s,'Claude: descarga rechazada → aviso');
 if(mode==='null')ok(JSON.parse(r.ta).format==='mon-francais-backup'&&/copia el texto/.test(r.t),'Claude sin downloads → JSON en el cuadro de texto');
 await ctx.close();}
await b.close();console.log(R.join('\n'));const nf=R.filter(x=>x.startsWith('FAIL')).length;console.log('\n'+(R.length-nf)+'/'+R.length+' PASS');if(nf)process.exitCode=1;})();
