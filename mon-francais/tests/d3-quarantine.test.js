// D3 (1.2.0-c) · carga estricta con cuarentena no destructiva (A-03).
// Solo datos ficticios; localStorage y db simulados; reloj acelerado de Playwright.
// Ejecuta: node tests/d3-quarantine.test.js   (MF_FILE=<otro index.html> para la contraprueba)
const path=require('path'),fs=require('fs');const {chromium}=require('playwright');
const FILE=process.env.MF_FILE||path.resolve(__dirname,'..','index.html');
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const KEY='monfrancais-v1',QP='monfrancais-v1-quarantine-',BAD='monfrancais-v1-damaged',PRE='monfrancais-v1-prerestore',DOC='data/users/u-ficticio/progress';
const T0=new Date('2026-12-16T10:00:00-05:00');
const clone=o=>JSON.parse(JSON.stringify(o));
const SAMPLE=JSON.parse(fs.readFileSync(path.join(__dirname,'..','samples','backup-sample-anon-v1.1.2.json'),'utf8')).data;
const USER=clone(SAMPLE);USER.status={t01:'dom',t02:'est',t13:'apr'};USER.future={f0:'est'};USER.savedAt=1795000000000;
// cfg: viewer, db, seed {k:v}, lsFail: prefijos de clave cuya escritura falla (hasta window.__lsFixed)
function init(cfg){return `(()=>{const C=${JSON.stringify(cfg)};
  if(C.seed&&!sessionStorage.getItem('__seeded')){for(const[k,v]of Object.entries(C.seed))localStorage.setItem(k,v);sessionStorage.setItem('__seeded','1')}   // solo en la primera carga: las recargas ven lo que la app dejó
  const set0=Storage.prototype.setItem;
  if(C.lsFail)Storage.prototype.setItem=function(k,v){if(!window.__lsFixed&&C.lsFail.some(p=>k.startsWith(p)))throw new DOMException('lleno','QuotaExceededError');return set0.call(this,k,v)};
  if(!C.viewer)return;
  window.claude={use:async n=>{
    if(n==='user')return C.db?{id:async()=>'u-ficticio'}:null;
    if(n==='db')return C.db?{doc:p=>({get:async()=>{const r=await window.__dbGet(p);return{exists:r.v!==null,metadata:{fromCache:r.cache},data:()=>r.v===null?undefined:JSON.parse(r.v)}},set:async v=>{await window.__dbSet(p,JSON.stringify(v))}})}:null;
    if(n==='downloads')return{save:async o=>{await window.__dl(o.filename,o.data)}};
    return null}}})()`}
const b0=chromium.launch();
async function open(cfg,ctrl){
  const b=await b0;const ctx=await b.newContext({viewport:{width:390,height:900},acceptDownloads:true});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await ctx.clock.install({time:T0});
  ctrl=ctrl||{};ctrl.store=ctrl.store||{};ctrl.setCalls=ctrl.setCalls||0;ctrl.qCalls=ctrl.qCalls||0;ctrl.dl=ctrl.dl||[];
  // cacheMiss: n lecturas del progreso devuelven «no encontrado» desde la caché · failQ: falla la escritura de la cuarentena en la cuenta
  await ctx.exposeBinding('__dbGet',(_,p)=>{if(p===DOC&&ctrl.cacheMiss>0){ctrl.cacheMiss--;return{v:null,cache:true}}return{v:p in ctrl.store?ctrl.store[p]:null,cache:false}});
  await ctx.exposeBinding('__dbSet',(_,p,v)=>{if(p.includes('/quarantine-')){ctrl.qCalls++;if(ctrl.failQ)throw new Error('fallo simulado (cuarentena)');ctrl.store[p]=v;return}
    ctrl.setCalls++;if(ctrl.failSet)throw new Error('fallo simulado');ctrl.store[p]=v});
  await ctx.exposeBinding('__dl',(_,f,d)=>{ctrl.dl.push({f,d})});
  await ctx.addInitScript(init(cfg));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+FILE+'#practica');await settle(p,300);return{ctx,p,errs,ctrl}}
async function settle(p,ms){do{const k=Math.min(250,ms);await p.clock.runFor(k);ms-=k;for(let i=0;i<4;i++)await new Promise(r=>setTimeout(r,8))}while(ms>0)}
async function answer(p,k=1){for(let i=0;i<k;i++){if(!await p.$('#exin')){await p.click('#view button[data-mode="conj"]');await settle(p,10)}
  await p.fill('#exin','ficticio');await p.click('#view button[data-x="check"]');await settle(p,10);const nx=await p.$('#view button[data-x="next"]');if(nx){await nx.click();await settle(p,10)}}}
const Q=p=>p.evaluate(()=>window.__mf.quarantine?window.__mf.quarantine():{lock:null,list:[],remoteAlt:false,none:true}).catch(()=>({lock:null,list:[],remoteAlt:false,none:true}));   // sin D3 (contraprueba): sin bloqueo ni lista
const PS=p=>p.evaluate(()=>window.__mf.persist());
const ST=p=>p.evaluate(()=>window.__mf.getState());
const LS=(p,k)=>p.evaluate(k=>localStorage.getItem(k),k);
const qLocal=p=>p.evaluate(QP=>{const o=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(QP))o.push(JSON.parse(localStorage.getItem(k)))}return o},QP);
const qAcct=c=>Object.keys(c.store).filter(k=>k.includes('/quarantine-')).map(k=>JSON.parse(c.store[k]).q);
const banner=p=>p.$eval('#persist',e=>({cls:e.className,txt:e.innerText,btn:[...e.querySelectorAll('button')].map(b=>b.dataset.p)})).catch(()=>null);
const tapP=(p,k)=>p.click('#persist [data-p="'+k+'"]',{timeout:3000}).catch(()=>{});
const qApply=p=>p.evaluate(()=>window.__mf._q?window.__mf._q.apply():'sin D3').catch(()=>'error');
const dlText=async(p,k)=>{const w=p.waitForEvent('download',{timeout:5000}).catch(()=>null);await tapP(p,k);const d=await w;return d?fs.readFileSync(await d.path(),'utf8'):null};   // tolerante (contraprueba)
const BADS=()=>{const a=clone(USER);a.status.t05='xx';a.hist[0].ok=1;return a};   // dos valores internos no válidos
(async()=>{
// Q-01 · datos válidos: carga estricta sin falsos positivos, nada cambia
try{{for(const [n,s] of [['usuario',USER],['ejemplo 1.1.2',SAMPLE]]){const raw=JSON.stringify(s);const x=await open({seed:{[KEY]:raw}});const q=await Q(x.p);
  ok('Q-01-'+n,q&&!q.lock&&q.list.length===0&&(await LS(x.p,KEY))===raw&&!(await banner(x.p))&&x.errs.length===0,'datos válidos ('+n+'): sin cuarentena, sin aviso, la clave no cambia');await x.ctx.close()}}}catch(e){ok('Q-01-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-02 · valor interno no válido (antes se cargaba tal cual): cuarentena intacta y reparación propuesta, sin escribir
try{{const bad=BADS(),raw=JSON.stringify(bad);const x=await open({seed:{[KEY]:raw}});const q=await Q(x.p),st=await ST(x.p),ql=await qLocal(x.p),bn=await banner(x.p);
 const paths=q&&q.lock?q.lock.changes.map(c=>c.path):[];
 ok('Q-02a',q&&q.lock&&q.lock.origin==='local'&&q.lock.localQ&&q.lock.durable&&ql.length===1&&ql[0].raw===raw&&(await LS(x.p,KEY))===raw,'carga estricta: el original queda en cuarentena intacto (relectura exacta) y la clave original no se sobrescribe');
 ok('Q-02b',paths.length===2&&paths.includes('status.t05')&&paths.includes('hist[0]')&&!(await x.p.evaluate(s=>window.__mf.validateState(s).length,st))&&JSON.stringify(st.status)===JSON.stringify(USER.status)&&st.hist.length===USER.hist.length-1,'reparación mínima: 2 cambios (status.t05 y hist[0] descartados); el resto idéntico');
 ok('Q-02c',bn&&/bad/.test(bn.cls)&&/datos dañados/.test(bn.txt)&&['qview','qapply','qexport','qorig'].every(k=>bn.btn.includes(k)),'aviso grave con «Ver la reparación propuesta», «Aplicar», «Exportar la reparación» y «Descargar el original»');
 await tapP(x.p,'qview');await settle(x.p,50);const li=await x.p.$$eval('#persist .qchg li',L=>L.map(e=>e.textContent)).catch(()=>[]);
 ok('Q-02d',li.length===2&&li.some(t=>/^status\.t05: "xx" → — \(descartado\)$/.test(t))&&li.some(t=>/^hist\[0\]: .* → — \(descartado\)$/.test(t)),'la lista de cambios muestra campo, valor original y valor reparado: '+JSON.stringify(li));
 // nada se guarda mientras no se decida
 await answer(x.p,2);await settle(x.p,3000);const sv=await x.p.evaluate(()=>window.__mf.save());const ps=await PS(x.p);
 ok('Q-02e',(await LS(x.p,KEY))===raw&&sv===false&&/no se está guardando/.test(ps.text),'practicar no escribe nada: la clave sigue siendo el original; save() devuelve false; el pie lo dice');
 // exportable
 const rep=await dlText(x.p,'qexport');
 const pv=rep?await x.p.evaluate(t=>{const r=window.__mf.parseBackup(t);return{ok:!r.errors,n:r.data&&r.data.stats.n}},rep):{ok:false};
 const ot=await dlText(x.p,'qorig');const orig=ot?JSON.parse(ot):{};
 ok('Q-02f',pv.ok&&pv.n===USER.stats.n+2&&orig.raw===raw&&orig.format==='mon-francais-cuarentena-1','exportable: la reparación es un respaldo válido (con lo practicado) y el original se descarga intacto');
 // aplicar (navegador normal: cuarentena local duradera)
 const ap=await qApply(x.p);await settle(x.p,50);const after=await LS(x.p,KEY),q2=await Q(x.p);
 ok('Q-02g',ap===true&&after!==raw&&!(await x.p.evaluate(t=>window.__mf.validateState(JSON.parse(t)).length,after))&&JSON.parse(after).stats.n===USER.stats.n+2&&!q2.lock&&q2.list.length===1&&(await qLocal(x.p))[0].raw===raw,'al aplicar: se guarda la reparación (con lo practicado); el original sigue en cuarentena');
 await x.p.reload();await settle(x.p,200);const q3=await Q(x.p);await x.p.evaluate(()=>{location.hash='#progreso'});await settle(x.p,100);
 const listed=await x.p.$$eval('[data-qd]',L=>L.length).catch(()=>0);
 ok('Q-02h',!q3.lock&&q3.list.length===1&&listed===1&&x.errs.length===0,'tras recargar: datos válidos, sin aviso; Progreso lista el original en cuarentena con «Descargar»'+` (${JSON.stringify({lock:!!q3.lock,list:q3.list.length,listed,errs:x.errs})})`);await x.ctx.close()}}catch(e){ok('Q-02-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-03 · texto no JSON y número: progreso vacío propuesto, original intacto
try{{for(const [n,raw] of [['no JSON','{roto'],['número','42'],['nulo','null']]){const x=await open({seed:{[KEY]:raw}});const q=await Q(x.p),ql=await qLocal(x.p);
  ok('Q-03-'+n,q.lock&&q.lock.changes.length===1&&q.lock.changes[0].path==='(todo)'&&ql[0].raw===raw&&(await LS(x.p,KEY))===raw&&x.errs.length===0,n+': cuarentena intacta, propuesta «progreso vacío», clave sin tocar, sin errores');await x.ctx.close()}}}catch(e){ok('Q-03-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-04 · la cuarentena no se puede guardar: bloqueo total, también en reintentos y en restaurar / reiniciar
try{{const bad=BADS(),raw=JSON.stringify(bad);const x=await open({seed:{[KEY]:raw},lsFail:[QP]});const q=await Q(x.p),bn=await banner(x.p);
 ok('Q-04a',q.lock&&!q.lock.localQ&&!q.lock.durable&&bn&&!bn.btn.includes('qapply')&&bn.btn.includes('retry')&&bn.btn.includes('qorig')&&/no se puede reparar/.test(bn.txt),'sin cuarentena: no se ofrece aplicar; se ofrece descargar el original y reintentar');
 const ap=await qApply(x.p);await x.p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await answer(x.p,1);
 const r1=await x.p.evaluate(()=>window.__mf.resetStats());await tapP(x.p,'retry');await settle(x.p,100);const q1=await Q(x.p);
 ok('Q-04b',ap===false&&r1&&r1.ok===false&&/copia duradera/.test(r1.msg)&&!q1.lock.localQ&&(await LS(x.p,KEY))===raw&&(await LS(x.p,PRE))===null,'aplicar forzado, reiniciar, practicar, cerrar y «Reintentar» (que vuelve a fallar): la clave original y las copias siguen intactas');
 await x.p.evaluate(()=>{window.__lsFixed=true});await tapP(x.p,'retry');await settle(x.p,100);const q2=await Q(x.p),bn2=await banner(x.p);
 const ap2=await qApply(x.p);await settle(x.p,50);
 ok('Q-04c',q2.lock.localQ&&q2.lock.durable&&bn2.btn.includes('qapply')&&ap2===true&&(await qLocal(x.p))[0].raw===raw&&(await LS(x.p,KEY))!==raw,'cuando la cuarentena se puede guardar y verificar, se ofrece y se aplica la reparación');await x.ctx.close()}}catch(e){ok('Q-04-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-05 · visor SIN cuenta: la copia en localStorage del visor no basta → no se puede aplicar ni sustituir
try{{const raw=JSON.stringify(BADS());const x=await open({viewer:true,db:false,seed:{[KEY]:raw}});await settle(x.p,300);const q=await Q(x.p),bn=await banner(x.p);
 const ap=await qApply(x.p);const r1=await x.p.evaluate(()=>window.__mf.resetStats());
 ok('Q-05',q.lock&&q.lock.localQ&&!q.lock.durable&&!bn.btn.includes('qapply')&&/puede no conservarse/.test(bn.txt)&&ap===false&&r1.ok===false&&(await LS(x.p,KEY))===raw,'visor sin cuenta: la cuarentena temporal del visor no basta; no se aplica ni se reinicia; se ofrece descargar');await x.ctx.close()}}catch(e){ok('Q-05-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-06 · visor CON cuenta: cuarentena duradera en la cuenta; aplicar guarda y envía
try{{const raw=JSON.stringify(BADS());const ctrl={};const x=await open({viewer:true,db:true,seed:{[KEY]:raw}},ctrl);await settle(x.p,300);const q=await Q(x.p),qa=qAcct(ctrl);
 ok('Q-06a',q.lock&&q.lock.accountQ&&q.lock.durable&&qa.length===1&&qa[0].raw===raw&&qa[0].origin==='local'&&ctrl.setCalls===0&&(await LS(x.p,KEY))===raw,'visor con cuenta: el original local se pone en cuarentena en la cuenta (verificada); el progreso no se escribe en ningún sitio');
 await answer(x.p,1);await settle(x.p,3000);ok('Q-06b',ctrl.setCalls===0&&!(DOC in ctrl.store),'practicar sin decidir no envía nada a la cuenta');
 await qApply(x.p);await settle(x.p,300);const ps=await PS(x.p);
 ok('Q-06c',ps.remote==='confirmed'&&JSON.parse(ctrl.store[DOC]).state.stats.n===USER.stats.n+1&&qAcct(ctrl)[0].raw===raw,'al aplicar: se guarda, se envía y se confirma; el original sigue en cuarentena en la cuenta');await x.ctx.close()}}catch(e){ok('Q-06-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-07 · visor con cuenta y cuarentena de la cuenta fallida: bloqueo hasta poder verificarla
try{{const raw=JSON.stringify(BADS());const ctrl={failQ:true};const x=await open({viewer:true,db:true,seed:{[KEY]:raw}},ctrl);await settle(x.p,300);const q=await Q(x.p);
 const ap=await qApply(x.p);await tapP(x.p,'retry');await settle(x.p,100);const q1=await Q(x.p);
 ok('Q-07a',q.lock&&!q.lock.durable&&ap===false&&!q1.lock.durable&&ctrl.qCalls>=3&&ctrl.setCalls===0&&(await LS(x.p,KEY))===raw,'sin cuarentena en la cuenta (y la del visor no basta): no se aplica, ni al reintentar ('+ctrl.qCalls+' intentos de cuarentena)');
 ctrl.failQ=false;await tapP(x.p,'retry');await settle(x.p,100);const q2=await Q(x.p);const ap2=await qApply(x.p);await settle(x.p,300);
 ok('Q-07b',q2.lock.accountQ&&ap2===true&&qAcct(ctrl)[0].raw===raw&&(await PS(x.p)).remote==='confirmed','con la cuarentena de la cuenta verificada se puede aplicar');await x.ctx.close()}}catch(e){ok('Q-07-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-08 · progreso local dañado y copia válida en la cuenta: alternativa ofrecida, nunca elegida en silencio
try{{const raw=JSON.stringify(BADS()),remote=Object.assign(clone(USER),{savedAt:1796000000000});remote.stats.n=77;
 const ctrl={store:{[DOC]:JSON.stringify({state:remote})}};const x=await open({viewer:true,db:true,seed:{[KEY]:raw}},ctrl);await settle(x.p,300);const q=await Q(x.p),bn=await banner(x.p),st=await ST(x.p);
 ok('Q-08a',q.lock&&q.remoteAlt&&bn.btn.includes('qremote')&&st.stats.n!==77&&ctrl.setCalls===0&&(await LS(x.p,KEY))===raw,'la copia válida de la cuenta se ofrece («Usar la copia de mi cuenta») pero no se aplica sola');
 await tapP(x.p,'qremote');await settle(x.p,100);const st2=await ST(x.p),ps=await PS(x.p);
 ok('Q-08b',st2.stats.n===77&&JSON.parse(await LS(x.p,KEY)).stats.n===77&&ps.remote==='confirmed'&&ctrl.setCalls===0&&qAcct(ctrl)[0].raw===raw&&!(await Q(x.p)).lock,'al elegirla: se usa la de la cuenta sin reescribirla; el original local sigue en cuarentena en la cuenta');await x.ctx.close()}}catch(e){ok('Q-08-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-09 · documentos de la cuenta con estado ausente, nulo o no válido = DAÑADOS (antes: «vacío» y se sobrescribían)
try{for(const [n,docTxt] of [['sin estado',JSON.stringify({})],['estado nulo',JSON.stringify({state:null})],['estado texto',JSON.stringify({state:'x'})],['estado lista',JSON.stringify({state:[]})],['documento no objeto','42'],['estado inválido',JSON.stringify({state:Object.assign(clone(USER),{hist:'x'})})]]){
 const ctrl={store:{[DOC]:docTxt}};const x=await open({viewer:true,db:true,seed:{[KEY]:JSON.stringify(USER)}},ctrl);await settle(x.p,400);const qa=qAcct(ctrl),ps=await PS(x.p);
 ok('Q-09-'+n,qa.length===1&&qa[0].raw===JSON.stringify(JSON.parse(docTxt))&&qa[0].origin==='remote'&&ps.remote==='confirmed'&&JSON.parse(ctrl.store[DOC]).state.stats.n===USER.stats.n,n+': cuarentena verificada en la cuenta ANTES de sobrescribir con la versión local válida');await x.ctx.close()}
{const ctrl={store:{[DOC]:JSON.stringify({state:null})},failQ:true};const x=await open({viewer:true,db:true,seed:{[KEY]:JSON.stringify(USER)}},ctrl);await settle(x.p,400);const ps=await PS(x.p);
 await answer(x.p,1);await settle(x.p,3000);await tapP(x.p,'retry');await settle(x.p,300);
 ok('Q-09-bloqueo',ps.hold==='damaged'&&ctrl.setCalls===0&&ctrl.store[DOC]===JSON.stringify({state:null}),'estado nulo y cuarentena fallida: no se sobrescribe, tampoco al practicar ni al reintentar');await x.ctx.close()}
{const ctrl={store:{[DOC]:JSON.stringify({})}};const x=await open({viewer:true,db:true},ctrl);await settle(x.p,400);const q=await Q(x.p);
 ok('Q-09-vacío-local',q.lock&&q.lock.origin==='remote'&&q.lock.durable&&ctrl.setCalls===0&&ctrl.store[DOC]==='{}','sin progreso local y documento sin estado: reparación propuesta (progreso vacío) sin escribir hasta confirmar');await x.ctx.close()}}catch(e){ok('Q-09-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-10 · «no encontrado» leído de la caché no es «vacío»: no se escribe; se vuelve a leer
try{{const remote=clone(USER);remote.stats.n=55;remote.savedAt=1796000000000;const ctrl={store:{[DOC]:JSON.stringify({state:remote})},cacheMiss:1};
 const x=await open({viewer:true,db:true,seed:{[KEY]:JSON.stringify(USER)}},ctrl);await settle(x.p,100);const a=await PS(x.p);await settle(x.p,2500);const b=await PS(x.p),st=await ST(x.p);
 ok('Q-10',a.hold==='unread'&&ctrl.setCalls===0&&b.hold===''&&st.stats.n===55&&b.remote==='confirmed','lectura «no encontrado» desde la caché: bloqueado sin escribir; al releer (2 s) se encuentra la copia de la cuenta y se aplica');await x.ctx.close()}}catch(e){ok('Q-10-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-11 · no destructiva: varios originales distintos se conservan; el mismo original no se duplica; nada borra la ranura antigua
try{{const a=JSON.stringify(BADS()),bb=BADS();bb.status.t06='zz';const b2=JSON.stringify(bb);const legacy=JSON.stringify({savedAt:1,why:'1.1.x',raw:'antiguo'});
 const x=await open({seed:{[KEY]:a,[BAD]:legacy}});await qApply(x.p);await x.p.evaluate(([K,v])=>localStorage.setItem(K,v),[KEY,b2]);await x.p.reload();await settle(x.p,200);
 await x.p.evaluate(([K,v])=>localStorage.setItem(K,v),[KEY,b2]);await x.p.reload();await settle(x.p,200);const ql=await qLocal(x.p),q=await Q(x.p);
 ok('Q-11',ql.length===2&&ql.some(e=>e.raw===a)&&ql.some(e=>e.raw===b2)&&(await LS(x.p,BAD))===legacy&&q.list.length===3,'dos daños distintos → dos entradas; el mismo original otra vez no se duplica; la ranura de la 1.1.x no se toca (3 en la lista)'+` (${JSON.stringify({ql:ql.length,a:ql.some(e=>e.raw===a),b:ql.some(e=>e.raw===b2),legacy:(await LS(x.p,BAD))===legacy,list:q.list.length})})`);await x.ctx.close()}}catch(e){ok('Q-11-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-12 · una entrada de cuarentena existente con otro contenido nunca se sobrescribe
try{{const raw=JSON.stringify(BADS());const x0=await open({seed:{[KEY]:raw}});const k=await x0.p.evaluate(QP=>{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(QP))return k}},QP);await x0.ctx.close();
 const other=JSON.stringify({format:'mon-francais-cuarentena-1',raw:'OTRO ORIGINAL'});const x=await open({seed:{[KEY]:raw,[k]:other}});const q=await Q(x.p);
 ok('Q-12',q.lock&&!q.lock.localQ&&!q.lock.durable&&(await LS(x.p,k))===other&&(await LS(x.p,KEY))===raw,'colisión de huella: la entrada existente no se sobrescribe y la cuarentena cuenta como no hecha (no se aplica nada)');await x.ctx.close()}}catch(e){ok('Q-12-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-13 · la copia automática válida es una alternativa ofrecida, nunca elegida en silencio
try{{const raw=JSON.stringify(BADS());const preTxt=await (async()=>{const x=await open({seed:{[KEY]:JSON.stringify(USER)}});const t=await x.p.evaluate(()=>JSON.stringify(Object.assign(window.__mf.makeBackup(),{note:'prueba'})));await x.ctx.close();return t})();
 const x=await open({seed:{[KEY]:raw,[PRE]:preTxt}});const q=await Q(x.p),bn=await banner(x.p);
 ok('Q-13a',q&&q.lock&&bn&&/copia automática/.test(bn.txt)&&(await LS(x.p,KEY))===raw,'hay una copia automática válida: se menciona como alternativa; no se restaura sola');
 await x.p.evaluate(()=>{location.hash='#progreso'});await settle(x.p,100);await x.p.evaluate(()=>{const d=[...document.querySelectorAll('details')].find(e=>/Copia de seguridad/.test(e.querySelector('summary').textContent));if(d)d.open=true});await x.p.click('[data-prer="0"]',{timeout:5000}).catch(()=>{});await settle(x.p,100);
 const q2=await Q(x.p);ok('Q-13b',!q2.lock&&JSON.parse(await LS(x.p,KEY)).stats.n===USER.stats.n&&(await qLocal(x.p))[0].raw===raw,'restaurarla (elección explícita, con cuarentena duradera) resuelve el bloqueo; el original sigue en cuarentena');await x.ctx.close()}}catch(e){ok('Q-13-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
// Q-14 · reparación mínima: propiedad sobre 300 estados con daños aleatorios
try{{const x=await open({});const r=await x.p.evaluate(U=>{let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
  const junk=[null,'x',-1,1.5,[],{},true,'pen',999999,{ok:1}];const out={n:0,bad:[]};
  for(let i=0;i<300;i++){const s=JSON.parse(JSON.stringify(U)),paths=[];
    const pick=a=>a[Math.floor(rnd()*a.length)];const k=1+Math.floor(rnd()*3);
    for(let j=0;j<k;j++){const t=pick(['status','future','stats','stats.n','stats.topics','hist','hist[]','cards','prefs','prefs.lab','savedAt','status.k','cards.k']);const v=pick(junk);paths.push(t);
      try{if(t==='stats.n')s.stats.n=v;else if(t==='stats.topics')s.stats.topics.t01=v;else if(t==='hist[]'&&s.hist.length)s.hist[Math.floor(rnd()*s.hist.length)]=v;
      else if(t==='status.k')s.status['t0'+Math.floor(rnd()*9+1)]=v;else if(t==='cards.k')s.cards['c'+i]=v;else if(t==='prefs.lab')s.prefs.lab=v;else s[t]=v}catch(e){}}   // un daño anterior puede impedir este
    const E=window.__mf.validateState(s),r=window.__mf.repairMin(s);out.n++;
    const valid=!window.__mf.validateState(r.state).length,changed=r.changes.length>0;
    // lo válido se conserva: cada estado de tema válido del original sigue igual
    let kept=true;if(s.status&&typeof s.status==='object'&&!Array.isArray(s.status))for(const[kk,vv]of Object.entries(s.status))if(/^t\d{2}$/.test(kk)&&['pen','apr','est','dom'].includes(vv)&&r.state.status[kk]!==vv)kept=false;
    if(!valid||changed!==(E.length>0)||!kept)out.bad.push({i,paths,valid,changed,E:E.length,kept})}
  const v=window.__mf.repairMin(U);out.validNoChange=v.changes.length===0&&JSON.stringify(v.state)===JSON.stringify(U);return out},USER);
 ok('Q-14',r.n===300&&!r.bad.length&&r.validNoChange,'300 estados dañados al azar: la reparación siempre es válida, solo cambia si había algo inválido y conserva lo válido; un estado válido no cambia'+(r.bad.length?' · '+JSON.stringify(r.bad.slice(0,3)):''));await x.ctx.close()}}catch(e){ok('Q-14-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,140))}
await (await b0).close();console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);process.exit(fails?1:0)})();
