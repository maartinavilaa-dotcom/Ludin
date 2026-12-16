const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// D4 + D5 (1.2.0-d) · catálogo central, ids permanentes y alias (D4) · estado v2, migración reversible y recuperación (D5).
// Solo datos ficticios; localStorage y db simulados. Ejecuta: node tests/d45-catalog-migration.test.js
// C-xx catálogo e ids · M-xx migración · I-xx interrupciones y fallos · X-xx reversión a la 1.1.2 · A-xx cuenta · B-xx respaldos
const path=require('path'),fs=require('fs'),os=require('os'),cp=require('child_process');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),FILE=process.env.MF_FILE||path.join(ROOT,'index.html');
const OLD=path.join(os.tmpdir(),'mf-d45-v1.1.2.html');fs.writeFileSync(OLD,cp.execFileSync('git',['show','5de0ba8:mon-francais/index.html'],{cwd:ROOT,maxBuffer:1<<26}));
const {toV2,toV1,legacyCard,legacyOf,ALIAS_112}=require('./lib-v2');
const LOCK=JSON.parse(fs.readFileSync(path.join(ROOT,'ids.lock.json'),'utf8'));
const K1='monfrancais-v1',K2='monfrancais-v2',MIG='monfrancais-v2-migrating',PREM='monfrancais-v1-premigration',DOC1='data/users/u-ficticio/progress',DOC2=DOC1+'-v2';
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const clone=o=>JSON.parse(JSON.stringify(o));
const canon=v=>Array.isArray(v)?'['+v.map(canon).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}':JSON.stringify(v);
const pyv=txt=>{const f=path.join(os.tmpdir(),'mf-d45-'+Math.random().toString(36).slice(2)+'.json');fs.writeFileSync(f,txt);const r=cp.spawnSync('python3',['-I',path.join(__dirname,'verify_backup.py'),f],{encoding:'utf8'});fs.unlinkSync(f);return r};
const S112=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.2.json'),'utf8'));
const S111=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.1.json'),'utf8'));
const S110=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.0.json'),'utf8'));
function init(cfg){return `(()=>{const C=${JSON.stringify(cfg)};
  if(C.seed&&window.name!=='mf-sembrado'){for(const[k,v]of Object.entries(C.seed))localStorage.setItem(k,v);window.name='mf-sembrado'}
  if(C.fault)window.__mfMigFault=C.fault;
  if(C.phash)window.__mfPHash=()=>C.phash;   // colisión de huella simulada (solo pruebas)
  const set0=Storage.prototype.setItem;
  if(C.lsFail)Storage.prototype.setItem=function(k,v){if(!window.__lsFixed&&C.lsFail.some(p=>k===p||k.startsWith(p+'-')))throw new DOMException('lleno','QuotaExceededError');return set0.call(this,k,v)};
  if(C.lsSilent)Storage.prototype.setItem=function(k,v){if(C.lsSilent.includes(k))return;return set0.call(this,k,v)};   // acepta sin guardar (sin excepción)
  if(!C.viewer)return;
  window.claude={use:async n=>{
    if(n==='user')return{id:async()=>'u-ficticio'};
    if(n==='db')return{doc:p=>({get:async()=>{const v=await window.__dbGet(p);return{exists:v!==null,metadata:{fromCache:false,hasPendingWrites:false},data:()=>v===null?undefined:JSON.parse(v)}},set:async v=>{await window.__dbSet(p,JSON.stringify(v))}}),collection:c=>({get:async()=>({docs:(await window.__dbList(c)).map(([id,v])=>({id,data:()=>JSON.parse(v)}))})})};
    if(n==='downloads')return{save:async o=>{await window.__dl(o.filename,o.data)}};
    return null}}})()`}
const b0=chromium.launch();
/* un error inesperado en un bloque es un FAIL con su motivo, no el fin de la suite (como d3-quarantine) */
async function guard(id,fn){try{await fn()}catch(e){ok(id+'-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}}
async function open(cfg,ctrl,file){const b=await b0;const ctx=await b.newContext({viewport:{width:390,height:900},acceptDownloads:true});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  ctrl=ctrl||{};ctrl.store=ctrl.store||{};ctrl.writes=ctrl.writes||[];ctrl.dl=ctrl.dl||[];
  await ctx.exposeBinding('__dbGet',(_,p)=>p in ctrl.store?ctrl.store[p]:null);
  await ctx.exposeBinding('__dbSet',(_,p,v)=>{if(ctrl.failSet&&ctrl.failSet.includes(p))throw new Error('escritura rechazada (simulada)');ctrl.writes.push(p);ctrl.store[p]=v});
  await ctx.exposeBinding('__dbList',(_,c)=>Object.keys(ctrl.store).filter(k=>k.startsWith(c+'/')).map(k=>[k.slice(c.length+1),ctrl.store[k]]));
  await ctx.exposeBinding('__dl',(_,f,d)=>{ctrl.dl.push({f,d})});
  await ctx.addInitScript(init(cfg));const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(fileUrl((file||FILE))+'#progreso');await p.waitForTimeout(cfg.viewer?700:150);return{ctx,p,errs,ctrl,cfg,file:file||FILE}}
/* reapertura determinista (como d3-quarantine rev3, F1_PLAN §5.6): p.reload() a veces arrancaba antes de que las escrituras de
   localStorage de la página anterior fueran visibles (la página nueva leía el almacenamiento vacío). Se abre un contexto nuevo con
   EXACTAMENTE el localStorage que dejó el anterior; x se actualiza en su sitio */
async function reopen(x,cfg){const dump=await keys(x.p);await x.ctx.close();
  const c=Object.assign({},x.cfg,cfg||{},{seed:dump});if(!(cfg&&cfg.fault))delete c.fault;const y=await open(c,x.ctrl,x.file);
  Object.assign(x,{ctx:y.ctx,p:y.p,errs:x.errs.concat(y.errs)});return x}
const LS=(p,k)=>p.evaluate(k=>localStorage.getItem(k),k);
const keys=p=>p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});
const ST=p=>p.evaluate(()=>window.__mf.getState());
const PS=p=>p.evaluate(()=>window.__mf.persist());
async function practice(p,k){await p.goto(p.url().split('#')[0]+'#practica');await p.waitForTimeout(60);await p.click('#view button[data-mode="conj"]');await p.waitForTimeout(40);
  for(let i=0;i<k;i++){const inp=await p.$('#exin');if(inp)await inp.fill('ficticio');await p.click('#view button[data-x="check"]');await p.waitForTimeout(30);
    const nx=await p.$('#view button[data-x="next"],#view .fb button[data-x="pass"]');   /* B-12: tras un error, «Passer» */if(nx){await nx.click();await p.waitForTimeout(30)}}}
async function rateCards(p,k){await p.goto(p.url().split('#')[0]+'#practica');await p.waitForTimeout(60);await p.click('#view button[data-mode="cards"]');await p.waitForTimeout(40);
  for(let i=0;i<k;i++){await p.click('#view [data-x="cflip"]');await p.waitForTimeout(20);await p.click('#view [data-rate="3"]');await p.waitForTimeout(20)}}
// corpus sintético (D5): ejemplo 1.1.2, 1.1.1, 1.1.0, vacío, máximo, faut, «1.0.0» (sin stats.conf), carta sin alias y campo desconocido
const BASE=()=>({status:{},future:{},stats:{topics:{},verbs:{},tags:{},conf:{},ok:0,n:0},hist:[],cards:{},prefs:{slow:false},savedAt:0});
const deck112=[];   // ids de cartas de la 1.1.2 (de la app congelada)
function maximal(){const s=BASE();for(let i=1;i<=27;i++)s.status['t'+String(i).padStart(2,'0')]=['pen','apr','est','dom'][i%4];for(let i=0;i<16;i++)s.future['f'+i]=['pend','conf','ref','est'][i%4];
  ['parler','manger','habiter','commencer','finir','etre','avoir','aller','faire','prendre','vouloir','venir','pouvoir','devoir'].forEach((v,i)=>s.stats.verbs[v]={ok:i,n:i+3});
  for(let i=1;i<=27;i++)s.stats.topics['t'+String(i).padStart(2,'0')]={ok:i,n:2*i};s.stats.tags={'modal-de':3,'neg-place':2,'pres-cond':5,faut:1,elision:4};s.stats.conf={'peux → pourrais':3,'é → è':1};
  s.stats.ok=400;s.stats.n=700;const M=['recog','conj','transform','translate','fix','order','conv','exam','cards','lec'];
  for(let i=0;i<150;i++)s.hist.push({d:1795000000000-i*60000,m:M[i%10],q:'Frase ficticia número '+i+' — ç é ô 😀'.slice(0,90),ok:i%3>0});
  deck112.forEach((c,i)=>s.cards[c]={b:i%7,d:1795000000000+i*1000});s.prefs={slow:true,lab:{pron:'nous',verb:'vouloir',modal:'faut',tense:'cond',neg:true,q:true,qt:'inv',ci:2}};s.savedAt=1795000000000;return s}
(async()=>{
const b=await b0;
// ids de la 1.1.2, sacados de la app congelada (no de la tabla de alias que se está probando)
{const x=await open({},null,OLD);deck112.push(...await x.p.evaluate(()=>window.__mf.deck().map(c=>c.id)));var deckF112=await x.p.evaluate(()=>Object.fromEntries(window.__mf.deck().map(c=>[c.id,c.f])));await x.ctx.close()}
const CORPUS=[['ejemplo 1.1.2',S112.data],['ejemplo 1.1.1',S111.data],['ejemplo 1.1.0',S110.data],['vacío',BASE()],['máximo (todas las cartas de la 1.1.2, 150 entradas)',maximal()],
  ['faut en el laboratorio',Object.assign(BASE(),{prefs:{slow:false,lab:{pron:'je',verb:'parler',modal:'faut',tense:'pres',neg:false,q:false,qt:'ec',ci:0}},savedAt:5})],
  ['laboratorio con verbo no elegible (devoir; la 1.1.2 no podía dibujarlo)',Object.assign(BASE(),{prefs:{slow:false,lab:{pron:'nous',verb:'devoir',modal:'faut',tense:'cond',neg:true,q:false,qt:'ec',ci:0}},savedAt:7})],
  ['estilo 1.0.0 (sin stats.conf)',(()=>{const s=clone(S110.data);delete s.stats.conf;return s})()],
  ['carta sin alias y campo desconocido',Object.assign(clone(S112.data),{cards:Object.assign(clone(S112.data.cards),{'c-parlerpresils':{b:2,d:1},'x-futuro':{b:1,d:2}}),extraFuturo:{a:1}})]];

// ================= D4 · catálogo e ids =================
await guard('bloque-01',async()=>{
{const x=await open({});const r=await x.p.evaluate(()=>{const M=window.__mf,C=M.catalog(),D=M.deck();const by={};C.forEach(c=>{const k=c.lvl==='tema'&&!/^t\d\d$/.test(c.id)?'tema-otro':c.lvl==='lexema'&&c.id.startsWith('lex:')?'lexema-clase':c.lvl;by[k]=(by[k]||0)+1});
   return{n:C.length,by,ids:C.map(c=>c.id),dup:C.length-new Set(C.map(c=>c.id)).size,deck:D.map(c=>({id:c.id,f:c.f,k:c.k})),fields:C.every(c=>['lex','sense','priority','tags','qc','freq'].every(k=>k in c)&&!('status' in c)),
     lex:C.filter(c=>c.lvl==='lexema').map(c=>c.id)}});
 ok('C-01',r.deck.length===327&&r.deck.every(c=>/^card:[a-z]+:[a-z0-9:-]+$/.test(c.id))&&new Set(r.deck.map(c=>c.id)).size===327,'las 327 cartas actuales tienen id permanente canónico y único');
 ok('C-02',r.dup===0&&r.by.tema===27&&r.by.lexema===15&&r.by.elemento===255&&r.by.tarjeta===327&&r.fields,`catálogo central en niveles (D4; desde 1.2.0-e se añaden temas futuros y fonéticos, lexemas de clase e identidades, ver d8911): ${JSON.stringify(r.by)}; campos priority/tags/qc/freq preparados; sin estados dentro del catálogo (declarado ≠ dominio)`);
 const L=LOCK.ids,inCat=new Set(r.ids);
 ok('C-03',Object.keys(L).every(id=>inCat.has(id))&&r.ids.every(id=>id in L)&&r.ids.every((id,i)=>true)&&Object.keys(L).length===LOCK.counts.ids,'ids.lock.json: ningún id publicado desaparece y ningún id nuevo queda sin registrar ('+Object.keys(L).length+' ids)');
 const lvl={tema:'tema',lexema:'lexema',elemento:'elemento',tarjeta:'tarjeta'};const lvlOK=await x.p.evaluate(L=>window.__mf.catalog().every(c=>L[c.id]&&L[c.id].lvl===c.lvl),L);
 ok('C-04',lvlOK,'ningún id cambia de nivel respecto a ids.lock.json');
 ok('C-05',r.deck.every(c=>LOCK.fingerprints[c.id]===c.f),'cada carta conserva el texto registrado para su id (un cambio de texto exige actualizar el catálogo y el lock a la vez)');
 ok('C-06',r.lex.includes('falloir')&&LOCK.aliases.faut.to==='falloir'&&await x.p.evaluate(()=>window.__mf.legacyCard('faut')===null),"'falloir' tiene id propio; 'faut' es alias permanente de lexema (no de carta)");
 await x.ctx.close()}
});
// alias: todas las cartas de la 1.1.2 resuelven; sin cadenas, ciclos ni colisiones; vuelta exacta
await guard('bloque-02',async()=>{
{const A=LOCK.aliases,canonIds=new Set(Object.keys(LOCK.ids));
 const res=deck112.map(id=>[id,legacyCard(id)]);
 ok('C-07',deck112.length===327&&res.every(([id,c])=>c&&canonIds.has(c)&&A[id]&&A[id].to===c),'las 327 cartas de la 1.1.2 congelada se resuelven a su id permanente (= ids.lock.json)');
 ok('C-08',res.every(([id,c])=>legacyOf(c)===id),'ida y vuelta exacta: id de la 1.1.2 → canónico → el mismo id de la 1.1.2');
 ok('C-09',res.every(([id,c])=>deckF112[id]===LOCK.fingerprints[c]),'cada alias apunta a la carta con el MISMO contenido que tenía en la 1.1.2');
 // verificador de la tabla de alias (también contra tablas defectuosas sintéticas)
 const check=(aliases,ids)=>{const E=[];for(const[a,{to}]of Object.entries(aliases)){if(ids.has(a))E.push('colisión con id canónico: '+a);if(a in aliases&&to in aliases)E.push('cadena: '+a+' → '+to);if(!ids.has(to))E.push('destino inexistente: '+a+' → '+to)}
   const seen=new Set();for(const a of Object.keys(aliases)){let k=a,n=0;while(k in aliases&&n<50){k=aliases[k].to;n++}if(n>=50)E.push('ciclo: '+a)}return E};
 const E0=check(A,canonIds);ok('C-10',E0.length===0,'tabla de alias real: sin colisiones, cadenas, ciclos ni destinos inexistentes'+(E0.length?' · '+E0.slice(0,3).join('; '):''));
 const ids2=new Set(['x','y']);
 const bad={chain:{a:{to:'b'},b:{to:'x'}},cycle:{a:{to:'b'},b:{to:'a'}},coll:{x:{to:'y'}},dang:{a:{to:'zz'}}};
 const det=Object.fromEntries(Object.entries(bad).map(([k,t])=>[k,check(t,ids2).length>0]));
 ok('C-11',Object.values(det).every(Boolean),'el verificador detecta cadenas, ciclos, colisiones y destinos inexistentes en tablas sintéticas '+JSON.stringify(det));
 // homógrafos y duplicados: «il faut» aparece en t16 y t17 → dos elementos distintos; mismo texto en el mismo tema → error
 const el=Object.keys(LOCK.ids).filter(k=>LOCK.ids[k].lvl==='elemento');
 const dupTopic=Object.entries(ALIAS_112.voc).concat(Object.entries(ALIAS_112.rule)).filter(([t,L])=>new Set(L).size!==L.length);
 ok('C-12',el.includes('voc:t16:il-faut')&&el.includes('voc:t17:il-faut')&&dupTopic.length===0,'no se deduplica por texto: «il faut» de t16 y de t17 siguen siendo elementos distintos; ningún tema repite un id');
 const cand=(()=>{const by={};for(const k of el){const m=k.match(/^(voc|rule):t\d\d:(.+)$/);if(m)(by[m[1]+':'+m[2]]=by[m[1]+':'+m[2]]||[]).push(k)}return Object.entries(by).filter(([,v])=>v.length>1)})();
 R.push('INFO candidatos a revisión manual (mismo texto en temas distintos; no se fusionan): '+cand.map(([k,v])=>v.join(' / ')).join(' · '))}
});

// ================= D5 · migración campo por campo =================
await guard('bloque-03',async()=>{
for(const [name,v1] of CORPUS){const x=await open({seed:{[K1]:JSON.stringify(v1)}});const s=await ST(x.p),k=await keys(x.p);
 const E=[];const eq=(a,b,p)=>{if(canon(a)!==canon(b))E.push(p)};
 for(const g of ['status','future'])for(const[kk,vv]of Object.entries(v1[g]))eq(s[g][kk],vv,g+'.'+kk);
 for(const g of ['topics','verbs'])for(const[kk,vv]of Object.entries(v1.stats[g]))eq(s.stats[g][kk],vv,'stats.'+g+'.'+kk);
 for(const g of ['tags','conf'])for(const[kk,vv]of Object.entries(v1.stats[g]||{}))eq(s.stats[g][kk],vv,'stats.'+g+'.'+kk);
 eq(s.stats.ok,v1.stats.ok,'stats.ok');eq(s.stats.n,v1.stats.n,'stats.n');eq('conf' in s.stats,'conf' in v1.stats,'stats.conf (presencia)');
 v1.hist.forEach((h,i)=>{for(const f of ['d','m','q','ok'])eq(s.hist[i]&&s.hist[i][f],h[f],'hist['+i+'].'+f)});eq(s.hist.length,v1.hist.length,'hist.length');
 for(const[kk,vv]of Object.entries(v1.cards)){const c=legacyCard(kk);if(c)eq(s.cards[c],vv,'cards.'+kk);else eq(s.meta.extra&&s.meta.extra.cards&&s.meta.extra.cards[kk],vv,'meta.extra.cards.'+kk)}
 eq(Object.keys(s.cards).length,Object.keys(v1.cards).filter(legacyCard).length,'número de cartas');
 const lab=clone(v1.prefs.lab||null);if(lab&&lab.modal==='faut')lab.modal='falloir';eq(s.prefs.lab,lab===null?undefined:lab,'prefs.lab');eq(s.prefs.slow,v1.prefs.slow,'prefs.slow');
 for(const kk of Object.keys(v1))if(!['status','future','stats','hist','cards','prefs','savedAt'].includes(kk))eq(s.meta.extra&&s.meta.extra[kk],v1[kk],'meta.extra.'+kk);
 eq(s.savedAt,v1.savedAt,'savedAt');
 const back=await x.p.evaluate(s=>window.__mf.toV1(s),s);
 const exact=JSON.stringify(back.state)===JSON.stringify(Object.assign({},...Object.keys(v1).filter(kk=>!['status','future','stats','hist','cards','prefs','savedAt'].includes(kk)).map(kk=>({[kk]:v1[kk]})),{status:v1.status,future:v1.future,stats:v1.stats,hist:v1.hist,cards:v1.cards,prefs:v1.prefs,savedAt:v1.savedAt}));
 ok('M-01 '+name,E.length===0&&k[K1]===JSON.stringify(v1)&&k[PREM]===JSON.stringify(v1)&&k[K2]===JSON.stringify(s)&&!(MIG in k)&&x.errs.length===0,`migración campo por campo sin pérdida; v1 intacto, copia permanente idéntica, v2 escrito y verificado, diario cerrado`+(E.length?' · difieren: '+E.slice(0,4).join(', '):''));
 ok('M-02 '+name,canon(back.state)===canon(v1)&&back.lost===0&&exact,'vuelta a v1 (toV1) idéntica al original, campo a campo y en el mismo orden; 0 cartas sin equivalente');
 const n2=JSON.stringify(s);await reopen(x);const k2=await keys(x.p);
 ok('M-03 '+name,k2[K2]===n2&&k2[K1]===k[K1]&&k2[PREM]===k[PREM]&&canon(toV2(s))!==null&&canon(await x.p.evaluate(s=>window.__mf.migrateAny(s),s))===canon(s),'idempotente: reabrir no vuelve a migrar ni cambia nada; migrar lo ya migrado no cambia nada');
 await x.ctx.close()}
});
// determinismo: el mismo v1 en dos «dispositivos» da exactamente el mismo v2 (sin hora ni id de dispositivo en la migración)
await guard('bloque-04',async()=>{
{const v1=maximal();const a=await open({seed:{[K1]:JSON.stringify(v1)}}),c=await open({seed:{[K1]:JSON.stringify(v1)}});
 ok('M-04',(await LS(a.p,K2))===(await LS(c.p,K2))&&(await LS(a.p,K2))===JSON.stringify(toV2(v1)),'migración determinista: dos dispositivos y la función de Node dan el mismo v2, byte a byte');await a.ctx.close();await c.ctx.close()}
});
// validación del formato 2
await guard('bloque-05',async()=>{
{const x=await open({});const r=await x.p.evaluate(v1=>{const M=window.__mf,v=M.migrateV1(v1),E=s=>M.validateState(s).length;const leg=JSON.parse(JSON.stringify(v));leg.cards['v-t01-0']={b:1,d:1};
   const f=JSON.parse(JSON.stringify(v));f.prefs.lab={modal:'faut'};const u=Object.assign(JSON.parse(JSON.stringify(v)),{otro:1});const nm=JSON.parse(JSON.stringify(v));delete nm.meta;const m3=JSON.parse(JSON.stringify(v));m3.meta.schemaVersion=3;
   return{ok:E(v),leg:E(leg),faut:E(f),unk:E(u),nometa:E(nm),m3:E(m3),v1asv1:M.validateV1(v1).length}},S112.data);
 ok('M-05',r.ok===0&&r.leg>0&&r.faut>0&&r.unk>0&&r.nometa>0&&r.m3>0&&r.v1asv1===0,'validación estricta del formato 2: rechaza ids de carta de la 1.1.2, «faut», campos desconocidos, sin meta y schemaVersion ≠ 2 '+JSON.stringify(r));await x.ctx.close()}
});

// ================= D5 · interrupciones y fallos inyectados =================
const V1=S112.data,V1T=JSON.stringify(V1),EXP=JSON.stringify(toV2(V1));
await guard('bloque-06',async()=>{
for(const ph of ['vistas','copia','diario','escrito']){const x=await open({seed:{[K1]:V1T},fault:ph});const k=await keys(x.p),ps=await PS(x.p),s=await ST(x.p);
 const exp={vistas:[false,false,false],copia:[false,false,false],diario:[true,false,false],escrito:[true,true,true]}[ph];   // [premigration, diario, v2 escrito]
 ok('I-01 '+ph,k[K1]===V1T&&(PREM in k)===exp[0]&&(MIG in k)===exp[1]&&(K2 in k)===exp[2]&&ps.local==='fail'&&!ps.written&&JSON.stringify(s)===EXP,`interrupción en la fase «${ph}»: v1 intacto; se avisa (sin «guardado»); la app sigue con el progreso migrado en memoria; en disco: copia ${exp[0]?'sí':'no'}, diario ${exp[1]?'sí':'no'}, v2 ${exp[2]?'parcial':'no'}`);
 await reopen(x,{});const k2=await keys(x.p);
 ok('I-02 '+ph,k2[K1]===V1T&&k2[PREM]===V1T&&k2[K2]===EXP&&!(MIG in k2)&&(ph==='escrito'?k2[K2+'-descartado']===EXP:!(K2+'-descartado' in k2))&&x.errs.length===0,'al reabrir: '+(ph==='escrito'?'lo parcial se aparta y ':'')+'se repite desde v1 → v2 correcto y verificado, diario cerrado, v1 y su copia intactos');
 await x.ctx.close()}
});
// fallo y recuperación en la MISMA sesión: lo practicado mientras tanto no se pierde
await guard('bloque-07',async()=>{
{const x=await open({seed:{[K1]:V1T},fault:'copia'});await x.p.evaluate(()=>{window.__mfMigFault=undefined});await practice(x.p,2);const k=await keys(x.p),s=await ST(x.p);
 ok('I-03',k[K2]===JSON.stringify(s)&&s.stats.n===V1.stats.n+2&&!(MIG in k)&&k[PREM]===V1T&&k[K1]===V1T,'si la migración falla al abrir y después se puede escribir, la primera escritura completa la migración (copia, diario) con lo practicado');await x.ctx.close()}
});
await guard('bloque-08',async()=>{
for(const [id,fail,d] of [['I-04',[K2],'escribir v2 (almacenamiento lleno)'],['I-05',[PREM],'guardar la copia permanente'],['I-06',[MIG],'abrir el diario']]){
 const x=await open({seed:{[K1]:V1T},lsFail:fail});const k=await keys(x.p),ps=await PS(x.p);
 await practice(x.p,1);const k1=await keys(x.p);
 ok(id,k[K1]===V1T&&!(K2 in k)&&!(K2 in k1)&&ps.local==='fail'&&k1[K1]===V1T,`fallo al ${d}: no se escribe v2 (ni al practicar), v1 intacto y aviso visible`);
 await x.p.evaluate(()=>{window.__lsFixed=true});await practice(x.p,1);const k2=await keys(x.p);
 ok(id+'b',JSON.parse(k2[K2]||'null')&&JSON.parse(k2[K2]).stats.n===V1.stats.n+2&&!(MIG in k2)&&k2[PREM]===V1T,'cuando el almacenamiento vuelve: se completa la migración con todo lo practicado');await x.ctx.close()}
});
// diario a medias sin v2 y v2 sin diario: casos límite
await guard('bloque-09',async()=>{
{const x=await open({seed:{[K1]:V1T,[MIG]:'{"fase":"escribiendo v2"}'}});const k=await keys(x.p);ok('I-07',k[K2]===EXP&&!(MIG in k),'diario sin v2 (interrupción antes de escribir): se migra de nuevo desde v1');await x.ctx.close()}
});
await guard('bloque-10',async()=>{
{const mine=toV2(V1);mine.stats.n=999;const x=await open({seed:{[K1]:V1T,[K2]:JSON.stringify(mine)}});ok('I-08',JSON.parse(await LS(x.p,K2)).stats.n===999&&(await LS(x.p,K1))===V1T,'con v2 completo (sin diario) manda v2: el v1 de la 1.1.2 no vuelve a migrarse ni a pisarlo');await x.ctx.close()}
});
await guard('bloque-11',async()=>{
{const mine=toV2(V1);mine.stats.n=V1.stats.n+7;const T=JSON.stringify(mine);const x=await open({seed:{[K1]:V1T,[PREM]:V1T,[MIG]:'{"fase":"escribiendo v2"}',[K2]:T}});const k=await keys(x.p);
 ok('I-11',JSON.parse(k[K2]).stats.n===V1.stats.n+7&&(await ST(x.p)).stats.n===V1.stats.n+7&&!(MIG in k)&&k[K2+'-descartado']===T&&k[K1]===V1T&&x.errs.length===0,'diario que no se pudo cerrar + v2 válido con progreso posterior: manda ese v2 (no se repite desde v1, que lo perdería); se guarda copia y se cierra el diario');await x.ctx.close()}
});
await guard('bloque-12',async()=>{
{const x=await open({seed:{[K1]:V1T,[MIG]:'{"fase":"escribiendo v2"}',[K2]:'{"roto":'}});const k=await keys(x.p);ok('I-12',k[K2]===EXP&&k[K2+'-descartado']==='{"roto":'&&!(MIG in k)&&k[K1]===V1T,'diario + v2 ilegible: se aparta intacto y se repite desde v1');await x.ctx.close()}
});
await guard('I-13',async()=>{const x=await open({seed:{[K1]:V1T},lsSilent:[K2]});const k=await keys(x.p),ps=await PS(x.p);await practice(x.p,1);const k1=await keys(x.p),ps1=await PS(x.p);
 ok('I-13',ps.local==='fail'&&!ps.written&&/actualización del formato/.test(ps.why)&&!(K2 in k)&&k[K1]===V1T&&(MIG in k)&&ps1.local==='fail'&&!ps1.written&&k1[K1]===V1T,'el almacenamiento acepta v2 sin guardarlo (sin excepción): la verificación lo detecta, no se cierra el diario, no se declara guardado y v1 sigue intacto (también al practicar)');await x.ctx.close()});
await guard('I-14',async()=>{const X='{"otra":"copia previa"}',Y='{"otra":"copia con la misma huella"}';
 const x=await open({seed:{[K1]:V1T,[PREM]:X,[PREM+'-fijo']:Y},phash:'fijo'});const k=await keys(x.p);
 ok('I-14',k[PREM]===X&&k[PREM+'-fijo']===Y&&k[PREM+'-fijo-2']===V1T&&k[K2]===EXP&&!(MIG in k)&&k[K1]===V1T,'copia permanente con la clave base ocupada y COLISIÓN de huella en la alternativa: ninguna copia se sobrescribe; la nueva va a -2 (verificada) y la migración se completa');await x.ctx.close()
 const y=await open({seed:{[K1]:V1T,[PREM]:X,[PREM+'-fijo']:Y,[PREM+'-fijo-2']:V1T},phash:'fijo'});const k2=await keys(y.p);
 ok('I-14b',k2[PREM]===X&&k2[PREM+'-fijo']===Y&&k2[PREM+'-fijo-2']===V1T&&!(PREM+'-fijo-3' in k2)&&k2[K2]===EXP,'si una alternativa ya guarda exactamente ese v1, se reutiliza: no se duplica ni se sobrescribe nada');await y.ctx.close()});
await guard('I-15',async()=>{const Z='{"descartado":"anterior"}';const x=await open({seed:{[K1]:V1T,[MIG]:'{"fase":"escribiendo v2"}',[K2]:'{"roto":',[K2+'-descartado']:Z},phash:'h'});const k=await keys(x.p);
 ok('I-15',k[K2+'-descartado']===Z&&k[K2+'-descartado-h']==='{"roto":'&&k[K2]===EXP,'una copia descartada anterior no se sobrescribe: la nueva se guarda aparte');await x.ctx.close()});
// v1 dañado: cuarentena del original (intacto) + reparación propuesta, migrada
await guard('bloque-13',async()=>{
{const bad=clone(V1);bad.status.t05='zz';const raw=JSON.stringify(bad);const x=await open({seed:{[K1]:raw}});const q=await x.p.evaluate(()=>window.__mf.quarantine());const k=await keys(x.p);
 ok('I-09',q.lock&&q.lock.repaired&&q.lock.changes.some(c=>c.path==='status.t05')&&k[K1]===raw&&!(K2 in k)&&Object.keys(k).some(kk=>kk.startsWith('monfrancais-v1-quarantine-')),'v1 dañado: original intacto y en cuarentena; reparación propuesta sin guardar nada');
 await x.p.evaluate(()=>window.__mf._q.apply());const k2=await keys(x.p),v2=JSON.parse(k2[K2]||'null');
 ok('I-10',v2&&v2.meta.schemaVersion===2&&!('t05' in v2.status)&&v2.cards['card:voc:t01:je-j:fr-es']&&k2[K1]===raw,'al aplicar: se guarda la reparación ya migrada (formato 2); el v1 original sigue intacto');await x.ctx.close()}
});

// ================= D5 · reversión a la 1.1.2 con progreso nuevo =================
await guard('bloque-14',async()=>{
{const x=await open({seed:{[K1]:V1T}});const s0=await ST(x.p);
 await practice(x.p,3);await rateCards(x.p,2);
 await x.p.goto(x.p.url().split('#')[0]+'#temario');await x.p.waitForTimeout(80);const sel=await x.p.$('select[data-st]');const tid=await sel.getAttribute('data-st');await sel.selectOption('dom');await x.p.waitForTimeout(40);
 await x.p.goto(x.p.url().split('#')[0]+'#labo');await x.p.waitForTimeout(60);await x.p.click('#view [data-g="modal"][data-v="faut"]').catch(()=>{});await x.p.waitForTimeout(40);
 const s1=await ST(x.p);
 await x.p.goto(x.p.url().split('#')[0]+'#progreso');await x.p.waitForTimeout(60);await x.p.click('summary:has-text("Copia de seguridad")');
 const [dl]=await Promise.all([x.p.waitForEvent('download'),x.p.click('#bkv1')]);const txt=fs.readFileSync(await dl.path(),'utf8');const f=JSON.parse(txt);await x.ctx.close();
 const newCards=Object.keys(s1.cards).filter(c=>canon(s1.cards[c])!==canon(s0.cards[c]));
 ok('X-01',f.schemaVersion===1&&f.storageKey===K1&&pyv(txt).status===0&&newCards.length>=1&&newCards.every(c=>legacyOf(c) in f.data.cards)&&f.data.stats.n===s1.stats.n&&s1.stats.n>=V1.stats.n+3&&canon(f.data.stats)===canon(toV1(s1).state.stats)&&f.data.status[tid]==='dom'&&(s1.prefs.lab.modal!=='falloir'||f.data.prefs.lab.modal==='faut'),`«Exportar para 1.1.2»: formato 1 válido (verificador Python), con el progreso nuevo en los ids de la 1.1.2 (${newCards.length} carta(s) nueva(s) o cambiada(s), ${s1.stats.n-V1.stats.n} respuestas nuevas, estado ${tid}, laboratorio ${s1.prefs.lab.modal})`);
 const y=await open({},null,OLD);await y.p.click('summary:has-text("Copia de seguridad")');await y.p.fill('#bkin',txt);await y.p.click('#bkload');await y.p.waitForTimeout(120);const t=await y.p.evaluate(()=>window.__mf.getState());
 const keep=Object.keys(V1.cards).every(c=>c in t.cards)&&Object.entries(V1.status).every(([k,v])=>k===tid||t.status[k]===v)&&V1.hist.every(h=>t.hist.some(g=>g.d===h.d&&g.q===h.q));
 ok('X-02',canon(t.stats)===canon(f.data.stats)&&canon(t.prefs)===canon(f.data.prefs)&&newCards.every(c=>t.cards[legacyOf(c)]&&canon(t.cards[legacyOf(c)])===canon(s1.cards[c]))&&t.status[tid]==='dom'&&keep&&y.errs.length===0,'la 1.1.2 congelada restaura ese archivo: el progreso nuevo aparece en los mismos ids de la 1.1.2 y no se pierde nada anterior');
 await y.ctx.close()}
});

// ================= D5 · cuenta (documento v1 de solo lectura, documento v2 propio) =================
await guard('bloque-15',async()=>{
{const ctrl={store:{[DOC1]:JSON.stringify({state:V1})}};const x=await open({viewer:true},ctrl);const s=await ST(x.p);
 ok('A-01',JSON.stringify(s)===EXP&&ctrl.store[DOC1]===JSON.stringify({state:V1})&&!ctrl.writes.includes(DOC1),'visor sin localStorage y cuenta con solo el documento de la 1.1.2: se lee, se migra en memoria y NO se escribe');
 await practice(x.p,1);await x.p.waitForTimeout(2600);const d2=JSON.parse(ctrl.store[DOC2]||'null');
 ok('A-02',d2&&d2.state.meta.schemaVersion===2&&d2.state.stats.n===V1.stats.n+1&&ctrl.store[DOC1]===JSON.stringify({state:V1})&&!ctrl.writes.includes(DOC1),'al practicar se escribe solo progress-v2; el documento de la 1.1.2 queda intacto, byte a byte');
 await x.ctx.close();const y=await open({viewer:true},ctrl);ok('A-03',(await ST(y.p)).stats.n===V1.stats.n+1,'al reabrir manda progress-v2 (más nuevo), no el documento de la 1.1.2');await y.ctx.close()}
});
await guard('bloque-16',async()=>{
{const ctrl={store:{[DOC1]:JSON.stringify({state:Object.assign(clone(V1),{hist:'dañado'})})}};const x=await open({viewer:true},ctrl);const q=await x.p.evaluate(()=>window.__mf.quarantine());
 const qd=Object.keys(ctrl.store).filter(k=>k.includes('/quarantine-'));
 ok('A-04',q.lock&&q.lock.origin==='remote'&&qd.length===1&&JSON.parse(ctrl.store[qd[0]]).q.raw===ctrl.store[DOC1]&&!ctrl.writes.includes(DOC1),'documento de la 1.1.2 dañado: queda en cuarentena en la cuenta (original exacto) y nunca se sobrescribe');await x.ctx.close()}
});
await guard('bloque-17',async()=>{
{const ctrl={store:{[DOC1]:JSON.stringify({state:V1})}};const mark={pending:'',confirmed:''};
 const x0=await open({});const h1=await x0.p.evaluate(v=>window.__mf._ps.stHash(v),V1);await x0.ctx.close();mark.pending=h1;mark.confirmed=h1;const MK=JSON.stringify(mark);
 // A-05: la marca de la 1.1.2 no se hereda; v2 se confirma solo tras escribir y releer progress-v2
 const x=await open({viewer:true,seed:{[K1]:V1T,'monfrancais-v1-sync':MK}},ctrl);await x.p.waitForTimeout(2600);const ps=await PS(x.p),d2=JSON.parse(ctrl.store[DOC2]||'null'),hd=d2&&await x.p.evaluate(v=>window.__mf._ps.stHash(v),d2.state);
 ok('A-05',d2&&ctrl.writes.includes(DOC2)&&!ctrl.writes.includes(DOC1)&&ps.remote==='confirmed'&&ps.mark.confirmed===hd&&hd===ps.hash&&(await LS(x.p,'monfrancais-v1-sync'))===MK,'cuenta con solo el documento de la 1.1.2 ya confirmado: NO se hereda la confirmación; se escribe progress-v2 y solo entonces queda confirmado (marca = huella del documento v2 releído); la marca y el documento de la 1.1.2 no cambian');await x.ctx.close()
 // A-06: si progress-v2 no se puede escribir, nada queda confirmado
 const c2={store:{[DOC1]:JSON.stringify({state:V1})},failSet:[DOC2]};const y=await open({viewer:true,seed:{[K1]:V1T,'monfrancais-v1-sync':MK}},c2);await y.p.waitForTimeout(2600);const p2=await PS(y.p);
 ok('A-06',!(DOC2 in c2.store)&&p2.remote!=='confirmed'&&p2.mark.confirmed!==p2.hash&&!/sincronizado/.test(p2.text),'si progress-v2 no se puede escribir, no aparece «sincronizado» ni se marca confirmado aunque el documento de la 1.1.2 coincida ('+p2.remote+')');await y.ctx.close()
 // A-07: cambios posteriores a la migración (práctica con la migración pendiente) nunca heredan la confirmación del v1
 const z=await open({seed:{[K1]:V1T,'monfrancais-v1-sync':MK},fault:'copia'});await z.p.evaluate(()=>{window.__mfMigFault=undefined});await practice(z.p,1);const kz=await keys(z.p),sz=await ST(z.p),mz=JSON.parse(kz['monfrancais-v2-sync']||'{"pending":"","confirmed":""}'),pz=await PS(z.p);
 ok('A-07',kz[K2]===JSON.stringify(sz)&&sz.stats.n===V1.stats.n+1&&mz.confirmed===''&&pz.mark.confirmed===''&&kz['monfrancais-v1-sync']===MK,'práctica mientras la migración estaba pendiente y migración completada después: la marca v2 queda sin confirmar (no hereda la del v1)');await z.ctx.close()
 // A-08: migración local sin cambios: tampoco hereda (la cuenta no tiene progress-v2)
 const w=await open({seed:{[K1]:V1T,'monfrancais-v1-sync':MK}});const mw=JSON.parse((await LS(w.p,'monfrancais-v2-sync'))||'{"pending":"","confirmed":""}');
 ok('A-08',mw.confirmed==='',"migración sin cambios y sin cuenta: la marca v2 no hereda la confirmación del v1 (nada confirma aún progress-v2)");await w.ctx.close()}
});

// ================= D5 · respaldos y copias =================
await guard('bloque-18',async()=>{
{const x=await open({seed:{[K1]:V1T}});const r=await x.p.evaluate(([v1b,v2s])=>{const M=window.__mf,P=t=>M.parseBackup(t);const b2=M.makeBackup();const b3=Object.assign(JSON.parse(JSON.stringify(b2)),{schemaVersion:3});
   const leg=JSON.parse(JSON.stringify(b2));leg.data.cards['v-t01-0']={b:1,d:1};leg.checksum=M.bkHash(JSON.stringify(leg.data));leg.summary.cards++;
   return{v1:P(v1b),v2:P(JSON.stringify(b2)),raw2:P(v2s),raw1:P(JSON.stringify(JSON.parse(v1b).data)),f3:P(JSON.stringify(b3)),leg:P(JSON.stringify(leg)),b2:JSON.stringify(b2,null,1)}},[JSON.stringify(S112),EXP]);
 ok('B-01',!r.v1.errors&&r.v1.v1&&JSON.stringify(r.v1.data)===EXP&&!r.v2.errors&&!r.raw2.errors&&!r.raw1.errors&&JSON.stringify(r.raw1.data)===EXP,'se importan respaldos de formato 1 (migrados) y 2, también como texto copiado');
 ok('B-02',r.f3.errors&&/más nueva/.test(r.f3.errors.join())&&r.leg.errors&&/no canónico/.test(r.leg.errors.join()),'se rechazan versiones futuras (formato 3) y un formato 2 con ids de la 1.1.2');
 const py2=pyv(r.b2),t=JSON.parse(r.b2);t.data.cards['v-t01-0']={b:1,d:1};const pyBad=pyv(JSON.stringify(t));const f2=JSON.parse(r.b2);f2.data.prefs.lab={modal:'faut'};const pyF=pyv(JSON.stringify(f2));
 ok('B-03',py2.status===0&&/formato 2/.test(py2.stdout)&&/BACKUP_SCHEMA_V2/.test(py2.stdout)&&pyBad.status!==0&&pyF.status!==0,'verificador Python v2: acepta el respaldo de formato 2 (esquema V2) y rechaza ids de la 1.1.2 y «faut»');
 // copias automáticas de la 1.1.2: se listan, se restauran migradas y nunca se escriben
 await x.ctx.close();const pre112=JSON.stringify(Object.assign(clone(S112),{note:'Antes de: reiniciar'}));
 const y=await open({seed:{[K1]:V1T,'monfrancais-v1-prerestore':pre112}});const L=await y.p.evaluate(()=>window.__mf.preList().map(c=>({i:c.i,v1:c.v1,ok:c.ok,note:c.note})));
 await y.p.click('summary:has-text("Copia de seguridad")');await y.p.click('[data-prer="3"]');await y.p.waitForTimeout(120);const k=await keys(y.p);
 ok('B-04',L.length===1&&L[0].v1&&L[0].ok&&/1\.1\.2/.test(L[0].note)&&k['monfrancais-v1-prerestore']===pre112&&JSON.parse(k['monfrancais-v2-prerestore']||'null')&&k[K1]===V1T,'las copias automáticas de la 1.1.2 se listan y se restauran (migradas, con copia previa v2) sin modificarlas');await y.ctx.close()}
});

await guard('bloque-19',async()=>{
{const y=await open({},null,OLD);const t2=fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.2.0.json'),'utf8');const e=await y.p.evaluate(t=>window.__mf.parseBackup(t).errors||null,t2);
 const k0=await keys(y.p);await y.p.click('summary:has-text("Copia de seguridad")');await y.p.fill('#bkin',t2);await y.p.click('#bkload');await y.p.waitForTimeout(120);const k1=await keys(y.p);
 ok('B-05',e&&/más nueva/.test(e.join())&&canon(k0)===canon(k1),'la 1.1.2 congelada rechaza un respaldo de formato 2 sin tocar nada (para volver a ella se usa «Exportar para 1.1.2»)');await y.ctx.close()}
});
await b.close();console.log(R.join('\n'));const n=R.filter(l=>!l.startsWith('INFO')).length;console.log(`\n${n-fails}/${n} PASS`);if(fails)process.exitCode=1})();
