// D1 · equivalencia funcional: 1.1.2 congelada (git 5de0ba8) vs index.html compilado.
// Mismo estado, misma semilla de Math.random y misma hora → mismo DOM, mismas capturas, mismas exportaciones.
// Ejecuta: node tests/d1-golden.test.js
const path=require('path'),fs=require('fs'),os=require('os'),cp=require('child_process');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const OLD=path.join(os.tmpdir(),'mf-golden-v1.1.2.html');   // se sobrescribe en cada ejecución
fs.writeFileSync(OLD,cp.execFileSync('git',['show','5de0ba8:mon-francais/index.html'],{cwd:ROOT,maxBuffer:1<<26}));
const NEW=path.join(ROOT,'index.html');
const S=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.2.json'),'utf8'));
const KEY='monfrancais-v1',T0=new Date('2026-12-01T15:00:00-05:00');
const seed=`(()=>{let a=12345;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})()`;
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
const TOPICS=[...Array(27)].map((_,i)=>'tema-t'+String(i+1).padStart(2,'0'));
const ROUTES=['labo','temario',...TOPICS,'futuro','practica','progreso'];
const SHOTS=['labo','temario','tema-t04','practica','progreso','futuro'];
(async()=>{
const b=await chromium.launch();
async function snapshot(file,state,w){
  const ctx=await b.newContext({viewport:{width:w,height:900},deviceScaleFactor:1});await ctx.clock.setFixedTime(T0);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());  // mismas etiquetas <link> en ambas versiones (BD-05); se bloquean para que la carga de red no introduzca ruido
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(seed);
  const url='file://'+file;await p.goto(url);await p.evaluate(([k,s])=>{localStorage.clear();if(s)localStorage.setItem(k,s)},[KEY,state]);
  const out={dom:{},png:{},errs};
  for(const r of ROUTES){await p.goto(url+'#'+r);await p.reload();await p.waitForTimeout(60);await p.evaluate(()=>document.fonts.ready);
    out.dom[r]=await p.evaluate(()=>{const c=document.body.cloneNode(true);c.querySelectorAll('script').forEach(x=>x.remove());return c.innerHTML.replace(/\s+/g,' ')});
    if(SHOTS.includes(r)){await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>document.activeElement&&document.activeElement.blur());  // el foco automático (práctica) hace variar la captura incluso en la 1.1.2
      out.png[r]=(await p.screenshot({fullPage:true,animations:'disabled'})).toString('base64')}}
  // interacción: los primeros 40 botones del laboratorio (cada pulsación vuelve a dibujar) y cada modo de práctica con 3 respuestas
  const view=()=>p.$eval('#view',e=>e.innerText);
  await p.goto(url+'#labo');await p.reload();await p.waitForTimeout(60);out.labo=[];
  for(let i=0;i<40;i++){const bs=await p.$$('#view button:not([disabled])');if(i>=bs.length)break;await bs[i].click({timeout:1000}).catch(()=>{});await p.waitForTimeout(10);out.labo.push(await view())}
  await p.goto(url+'#practica');await p.reload();await p.waitForTimeout(60);out.prac=[];
  const modes=await p.$$eval('#view button',bs=>bs.map(b=>b.textContent.trim()).slice(0,8));
  for(const m of modes){await p.click(`#view button:text-is("${m}")`,{timeout:1000}).catch(()=>{});await p.waitForTimeout(20);
    for(let k=0;k<3;k++){const inp=await p.$('#view input[type=text]:visible,#view textarea:visible');
      if(inp)await inp.fill('je parle');else{const o=(await p.$$('#view .ex button, #view .opts button'))[0];if(o)await o.click({timeout:1000}).catch(()=>{})}
      const chk=await p.$('#view button:has-text("Comprobar")');if(chk)await chk.click({timeout:1000}).catch(()=>{});
      out.prac.push(await view());
      const nx=await p.$('#view button:has-text("Siguiente")');if(nx)await nx.click({timeout:1000}).catch(()=>{});await p.waitForTimeout(15)}
    await p.goto(url+'#practica');await p.waitForTimeout(30)}
  out.state=await p.evaluate(()=>JSON.stringify(window.__mf.getState()));
  out.backup=await p.evaluate(()=>{const b=window.__mf.makeBackup();delete b.exportedAt;delete b.exportedAtLocal;return JSON.stringify(b)});
  await ctx.close();return out}
async function shot1(file,state,w,r){const ctx=await b.newContext({viewport:{width:w,height:900},deviceScaleFactor:1});await ctx.clock.setFixedTime(T0);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,x=>x.abort());const p=await ctx.newPage();await p.addInitScript(seed);const url='file://'+file;
  await p.goto(url);await p.evaluate(([k,s])=>{localStorage.clear();if(s)localStorage.setItem(k,s)},[KEY,state]);
  for(const q of ROUTES.slice(0,ROUTES.indexOf(r)+1)){await p.goto(url+'#'+q);await p.reload();await p.waitForTimeout(60)}  // misma secuencia que snapshot()
  await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>document.activeElement&&document.activeElement.blur());
  const png=(await p.screenshot({fullPage:true,animations:'disabled'})).toString('base64');await ctx.close();return png}
let retries=0;
// una captura puede variar entre ejecuciones incluso en la 1.1.2 (G0); si difiere, se repite en contextos nuevos de ambas versiones (máx. 3)
async function sameShot(a,c,state,w,r){if(a.png[r]===c.png[r])return true;const A=new Set([a.png[r]]),C=new Set([c.png[r]]);
  for(let k=0;k<3;k++){retries++;A.add(await shot1(OLD,state,w,r));C.add(await shot1(NEW,state,w,r));for(const x of C)if(A.has(x))return true}return false}
{const x=await snapshot(OLD,JSON.stringify(S.data),390),y=await snapshot(OLD,JSON.stringify(S.data),390);
 const nd=ROUTES.filter(r=>x.dom[r]!==y.dom[r]),np=Object.keys(x.png).filter(r=>x.png[r]!==y.png[r]);
 ok('G0-base',nd.length===0&&JSON.stringify(x.labo)===JSON.stringify(y.labo)&&JSON.stringify(x.prac)===JSON.stringify(y.prac),'control: la 1.1.2 consigo misma da el mismo DOM e interacción (deterministas)'+(np.length?' · capturas con ruido de renderizado en esta ejecución: '+np.join(','):' · capturas sin ruido en esta ejecución'))}
for(const [name,state] of [['ejemplo',JSON.stringify(S.data)],['vacio',null]])for(const w of [390,1280]){
  const a=await snapshot(OLD,state,w),c=await snapshot(NEW,state,w);
  const dd=ROUTES.filter(r=>a.dom[r]!==c.dom[r]);
  ok(`GV-${name}-${w}`,dd.length===0,`DOM idéntico en ${ROUTES.length} vistas (${name}, ${w}px)`+(dd.length?' · difieren: '+dd.join(','):''));
  const pd=[];for(const r of Object.keys(a.png))if(!(await sameShot(a,c,state,w,r)))pd.push(r);
  ok(`GP-${name}-${w}`,pd.length===0,`capturas idénticas píxel a píxel en ${Object.keys(a.png).length} vistas`+(pd.length?' · difieren: '+pd.join(','):''));
  ok(`GI-${name}-${w}`,a.labo.length>=15&&a.prac.length>=12&&JSON.stringify(a.labo)===JSON.stringify(c.labo)&&JSON.stringify(a.prac)===JSON.stringify(c.prac),`interacción idéntica: laboratorio (${a.labo.length} pulsaciones) y práctica (${a.prac.length} pasos en ${a.prac.length/3} modos)`);
  ok(`GS-${name}-${w}`,a.state===c.state&&a.backup===c.backup,'estado resultante y respaldo exportado idénticos (data, checksum, resumen)');
  ok(`GE-${name}-${w}`,a.errs.length===0&&c.errs.length===0,'sin errores de consola '+[...a.errs,...c.errs].join('|'))}
R.push('INFO reintentos de captura por ruido: '+retries);
await b.close();
console.log(R.join('\n'));const n=R.filter(l=>!l.startsWith('INFO')).length;console.log(`\n${n-fails}/${n} PASS`);if(fails)process.exitCode=1})();
