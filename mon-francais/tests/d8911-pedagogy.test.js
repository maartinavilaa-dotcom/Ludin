const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// 1.2.0-e · revisión lingüística del catálogo (L), D8 fonética (P), D9 lecciones y estados (D), D11 errores (E). Solo datos ficticios.
// Ejecuta: node tests/d8911-pedagogy.test.js   (MF_FILE para otra compilación)
const path=require('path'),fs=require('fs');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),FILE=process.env.MF_FILE||path.join(ROOT,'index.html');
const LOCK=JSON.parse(fs.readFileSync(path.join(ROOT,'ids.lock.json'),'utf8'));
const S112=JSON.parse(fs.readFileSync(path.join(ROOT,'samples','backup-sample-anon-v1.1.2.json'),'utf8')).data;
const {toV2}=require('./lib-v2');
const R=[];let fails=0;const ok=(id,c,m)=>{R.push((c?'PASS ':'FAIL ')+id+' '+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();
async function page(seed){const ctx=await b.newContext();if(seed)await ctx.addInitScript(s=>{if(!localStorage.length)localStorage.setItem('monfrancais-v1',s)},seed);
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(fileUrl(FILE)+'#progreso');await p.waitForTimeout(250);return{ctx,p,errs}}
const guard=async(id,fn)=>{try{await fn()}catch(e){ok(id+'-error',false,'la prueba no pudo completarse: '+String(e&&e.message).split('\n')[0].slice(0,160))}};
const {ctx,p,errs}=await page(JSON.stringify(S112));
const E=f=>p.evaluate(f);

// ================= L · revisión lingüística (identidad, significado, contexto; ids y progreso intactos) =================
await guard('L',async()=>{
 const r=await E(()=>{const C=window.__mf.catalog(),by=Object.fromEntries(C.map(c=>[c.id,c]));const g=id=>by[id]||null;
   return{f16:g('voc:t16:il-faut'),f17:g('voc:t17:il-faut'),lf:g('ling:il-faut'),senses:C.filter(c=>c.lvl==='significado'&&c.ling==='ling:il-faut').map(c=>c.id),
     j2:g('rule:t02:je-suis-faim'),j21:g('rule:t21:je-suis-faim'),lj:g('ling:j-ai-faim'),p11:g('rule:t11:je-ne-peux-parler-pas'),p12:g('rule:t12:je-ne-peux-parler-pas'),lp:g('ling:je-ne-peux-pas-parler'),
     wrongAsLing:g('ling:je-suis-faim')||g('ling:je-ne-peux-parler-pas'),
     rules:C.filter(c=>c.lvl==='elemento'&&c.kind==='rule').every(c=>c.ctx&&c.ctx.rol==='correccion'&&c.ctx.incorrecta&&c.ling),
     cards:C.filter(c=>c.lvl==='tarjeta').map(c=>c.id),val:window.__mf.ped.validateCatalogLing(C)}});
 ok('L-01',r.f16&&r.f17&&r.f16.id!==r.f17.id&&r.f16.ling==='ling:il-faut'&&r.f17.ling==='ling:il-faut'&&r.lf.valid&&r.lf.lex==='falloir'&&r.senses.length>=1&&r.f16.sense===r.f17.sense&&r.f16.ctx.topic==='t16'&&r.f17.ctx.topic==='t17',
   '«il faut»: expresión válida reutilizable (una identidad ling:il-faut ligada a falloir, un significado) en dos contextos pedagógicos distintos (t16, t17) que siguen siendo elementos separados y usan el MISMO sentido (desde 1.3.0-a: obligación general; il faut + sustantivo es otro sentido)');
 ok('L-02',r.lj&&r.lj.text==="J'ai faim."&&r.lj.valid&&[r.j2,r.j21].every(e=>e.ling==='ling:j-ai-faim'&&e.ctx.rol==='correccion'&&e.ctx.incorrecta==='Je suis faim.'),
   '«je suis faim» → identidad «J\'ai faim.»; la forma incorrecta solo existe como enunciado del ejercicio de corrección (t02 y t21)');
 ok('L-03',r.lp&&r.lp.text==='Je ne peux pas parler.'&&[r.p11,r.p12].every(e=>e.ling==='ling:je-ne-peux-pas-parler'&&e.ctx.incorrecta==='Je ne peux parler pas.'),
   '«je ne peux parler pas» → identidad «Je ne peux pas parler.»; la incorrecta solo como corrección (t11 y t12)');
 ok('L-04',!r.wrongAsLing&&r.rules&&r.val.length===0,'ninguna forma incorrecta es identidad lingüística; todas las reglas son ejercicios de corrección con su identidad correcta; validador sin errores');
 const bad=await E(()=>{const V=window.__mf.ped.validateCatalogLing;
   return{wrongId:V([{id:'ling:x',lvl:'identidad',text:'Je suis faim.'},{id:'rule:t02:x',lvl:'elemento',kind:'rule',ling:'ling:x',ctx:{rol:'correccion',incorrecta:'Je suis faim.'}}]).length,
     noCtx:V([{id:'ling:y',lvl:'identidad',text:"J'ai faim."},{id:'rule:t02:y',lvl:'elemento',kind:'rule',ling:'ling:y',ctx:{rol:'vocabulario'}}]).length,
     orphanSense:V([{id:'sense:z:1',lvl:'significado',ling:'ling:z'}]).length}});
 ok('L-05',bad.wrongId>0&&bad.noCtx>0&&bad.orphanSense>0,'el validador rechaza una identidad igual a una forma incorrecta, una regla fuera de su ejercicio de corrección y un significado sin identidad '+JSON.stringify(bad));
 const old=Object.entries(LOCK.ids).filter(([,v])=>v.since==='1.2.0-d');
 ok('L-06',old.length===624&&r.cards.length===327&&r.cards.every(c=>LOCK.ids[c]&&LOCK.ids[c].since==='1.2.0-d')&&['rule:t02:je-suis-faim','rule:t11:je-ne-peux-parler-pas','voc:t16:il-faut'].every(id=>LOCK.ids[id].since==='1.2.0-d'),
   'ids preservados: los 624 ids de 1.2.0-d siguen con su nivel (C-03/C-04 de d45); las 327 cartas y los elementos revisados conservan su id');
 const st=await E(()=>window.__mf.getState());
 ok('L-07',JSON.stringify(st)===JSON.stringify(toV2(S112))&&Object.keys(st.cards).every(c=>r.cards.includes(c))&&!JSON.stringify(st).includes('ling:'),
   'progreso preservado: la migración da exactamente el mismo estado v2 que en 1.2.0-d; la revisión vive solo en el catálogo (el estado no cambia)');
 const newIds=Object.entries(LOCK.ids).filter(([,v])=>v.since==='1.2.0-e').length,laterIds=Object.entries(LOCK.ids).filter(([,v])=>v.since&&v.since>'1.2.0-e').length,cat=await E(()=>window.__mf.catalog().length);
 ok('L-08',newIds===495&&newIds+624+laterIds===cat&&cat===LOCK.counts.ids,'ids.lock.json registra los '+newIds+' ids nuevos (1.2.0-e) y '+laterIds+' posteriores sin cambiar ninguno anterior; catálogo = lock ('+cat+')')});

// ================= P · D8 fonética =================
await guard('P',async()=>{
 const r=await E(()=>{const P=window.__mf.ped,A=P.PH_ALL();return{n:A.length,val:P.validatePhon(A,P.PH_AUDIO),
   h:A.filter(x=>'h' in x).map(x=>[x.w,x.h]),lex:A.filter(x=>x.lvl==='lexema').length,ids:A.map(x=>x.id),
   temas:A.filter(x=>x.lvl==='tema').map(x=>[x.id,x.ancla,x.declarado&&x.declarado.valor]),real:A.filter(x=>x.lvl==='realizacion').length,tts:P.PH_AUDIO.tts,human:P.PH_AUDIO.human.length,
   f15:!!window.__mf.catalog().find(c=>c.id==='f15'&&c.lvl==='tema')}});
 ok('P-01',r.val.length===0,'esquema fonético válido: fonema / /, grafema → fonema + contexto, lexema con h, liaison con clase y fuente, temas con referencias existentes ('+r.n+' registros)');
 const H=Object.fromEntries(r.h);
 ok('P-02',r.lex===22&&r.h.length===10&&['hôpital','histoire','heure','homme','horloge','hôtel'].every(w=>H[w]==='muette')&&['haricot','héros','hibou','handicap'].every(w=>H[w]==='aspiree'),
   'h por entrada léxica: las 10 palabras aprobadas (6 muette, 4 aspirée); las otras 12 palabras de clase sin h');
 ok('P-03',r.ids.every(i=>/^[a-z]+:[a-z0-9-]+$/.test(i)),'ids estables e independientes del IPA (solo letras, cifras y guiones; el símbolo es un campo corregible)');
 ok('P-04',r.real===0&&r.tts==='practice-only'&&r.human===0,'ninguna realización regional sin fuente documentada (0); audio humano vacío; TTS solo para práctica');
 ok('P-05',r.temas.length===8&&r.temas.every(t=>t[1]==='f15'&&t[2]==='cours')&&r.f15,'los 8 temas de la clase del 2026-12-15, declarados «En cours» y anclados en f15 (id de la 1.1.2 conservado)');
 const bad=await E(()=>{const P=window.__mf.ped,V=P.validatePhon,base=[{id:'phon:x',lvl:'fonema',ipa:'/x/'}];
   const c=(...x)=>V(base.concat(x)).length;
   return{sinFuente:c({id:'real:x-qc',lvl:'realizacion',of:'phon:x',ipa:'[x]',region:'Québec',register:'informal'}),
     barras:c({id:'real:x-qc',lvl:'realizacion',of:'phon:x',ipa:'/x/',region:'Québec',register:'informal',source:'s'}),
     mezcla:V([{id:'phon:y',lvl:'fonema',ipa:'/y/',region:'Québec'}]).length,
     fonemaSinBarras:V([{id:'phon:y',lvl:'fonema',ipa:'y'}]).length,
     grafemaHuerfano:c({id:'gra:x',lvl:'grafema',graf:'x',phon:['phon:nada'],ctx:null}),
     liaison:c({id:'lia:x',lvl:'liaison',context:'c',class:'quizas',examples:['a'],source:'s'})+0&&c({id:'lia:x',lvl:'liaison',context:'c',class:'interdite',examples:['a']}),
     h:c({id:'lex:x',lvl:'lexema',w:'x',h:'rara',hSource:'s'}),
     nivel:V([{id:'phon:z',lvl:'grafema'}]).length,
     ttsEval:P.validateExerciseAudio([{id:'ej',audio:'tts',evaluates:'pronunciation'}]).length,ttsPract:P.validateExerciseAudio([{id:'ej',audio:'tts',evaluates:'none'}]).length,
     audio:V(base,{tts:'evaluation'}).length}});
 ok('P-06',Object.entries(bad).every(([k,v])=>k==='ttsPract'?v===0:v>0),'se rechazan: realización sin fuente o entre / /, elemento que mezcla niveles, fonema sin / /, grafema con fonema inexistente, liaison sin clase válida o sin fuente, h no válida, prefijo de otro nivel, TTS evaluando pronunciación '+JSON.stringify(bad))});

// ================= E · D11 errores =================
await guard('E',async()=>{
 const r=await E(()=>{const P=window.__mf.ped,A=P.ERR_ALL();return{val:P.validateErrors(A,P.TAGS),tags:Object.keys(P.TAGS).map(t=>[t,P.errOfTag(t)]),lec:P.errOfTag('lec-t05'),
   cats:A.filter(x=>x.lvl==='categoria-error').length,unk:!!A.find(x=>x.id==='err:unknown'),
   tally:P.errTally([{ok:false,diag:['err:neg/posicion','err:neg/articulo']},{ok:false,diag:['err:neg/posicion','err:neg/posicion']},{ok:true}]),
   fonTTS:P.validateErrors([{id:'err:fon/liaison-x',lvl:'error',cat:'fon',sub:'liaison',legacy:[],evidence:['tts']}],{}).length,
   catMala:P.validateErrors([{id:'err:xyz/a',lvl:'error',cat:'xyz',sub:'a',legacy:[],evidence:['escrito']}],{}).length,
   subMala:P.validateErrors([{id:'err:neg/otra',lvl:'error',cat:'neg',sub:'otra',legacy:[],evidence:['escrito']}],{}).length,
   dosVeces:P.validateErrors([{id:'err:neg/posicion',lvl:'error',cat:'neg',sub:'posicion',legacy:['neg-place'],evidence:['escrito']},{id:'err:neg/alcance',lvl:'error',cat:'neg',sub:'alcance',legacy:['neg-place'],evidence:['escrito']}],{}).length,
   sinResolver:P.validateErrors([],{'nueva-etiqueta':1}).length}});
 ok('E-01',r.val.length===0&&r.cats===11&&r.unk,'taxonomía válida: 11 categorías con sus subcategorías, ids permanentes err:<categoría>/<sub>, error no identificado (err:unknown)');
 ok('E-02',r.tags.length===19&&r.tags.every(([,e])=>e&&/^err:/.test(e.id))&&r.lec&&r.lec.id==='err:unknown'&&r.lec.refs[0]==='t05','las 19 etiquetas de la 1.1.2 se resuelven como alias; las dinámicas lec-tNN → err:unknown con referencia al tema');
 ok('E-03',r.tally.ejercicios===3&&r.tally.ok===1&&r.tally.diag['err:neg/posicion']===2&&r.tally.diag['err:neg/articulo']===1,'diagnósticos múltiples sin duplicar estadísticas: 3 ejercicios cuentan 3; cada diagnóstico se registra aparte (y una vez por respuesta)');
 ok('E-04',r.fonTTS>0&&r.catMala>0&&r.subMala>0&&r.dosVeces>0&&r.sinResolver>0,'se rechazan: fonética diagnosticada desde TTS, categoría o subcategoría inexistente, una etiqueta en dos errores y una etiqueta sin resolver');
 const st=await E(()=>window.__mf.getState());
 ok('E-05',JSON.stringify(st.stats.tags)===JSON.stringify(S112.stats.tags),'los contadores por etiqueta se conservan tal cual en el estado (claves de la 1.1.2; se resuelven al leer)')});

// ================= D · D9 lecciones, estados y registro de clases =================
await guard('D',async()=>{
 const r=await E(()=>{const P=window.__mf.ped,known=new Set(window.__mf.catalog().map(c=>c.id));return{val:P.validateLessons(P.LESSONS,known),L:P.LESSONS,log:P.CLASS_LOG,
   bad:(()=>{const base=JSON.parse(JSON.stringify(P.LESSONS[0])),V=l=>P.validateLessons(l,known).length,m=f=>{const x=JSON.parse(JSON.stringify(base));f(x);return V([x])};
     return{refInexistente:m(x=>x.blocks[0].items.push('voc:t99:nada')),copia:m(x=>x.blocks[0].items.push({texto:'copia'})),ordenRepetido:m(x=>x.blocks[1].order=1),
       tipo:m(x=>x.blocks[0].type='resumen'),imprimible:m(x=>{x.blocks=x.blocks.filter(b=>b.type!=='memo')}),sinObjetivos:m(x=>x.objectives=[]),prereqInexistente:m(x=>x.prerequisites.push('t99')),
       ciclo:V([Object.assign({},base,{id:'lec:a',order:1,topics:['t08'],prerequisites:['t12']}),Object.assign({},base,{id:'lec:b',order:2,topics:['t12'],prerequisites:['t08']})]),
       ordenLecciones:V([Object.assign({},base,{id:'lec:a'}),Object.assign({},base,{id:'lec:b'})])}})()}});
 ok('D-01',r.val.length===0,'esquema de lección válido: bloques comprendre/pratiquer/memo/astuces con orden explícito, solo referencias existentes, prerrequisitos sin ciclos, bloques imprimibles seleccionados');
 ok('D-02',Object.values(r.bad).every(v=>v>0),'se rechazan: referencia inexistente, copia en lugar de referencia, orden de bloques repetido, tipo no válido, imprimible inexistente, sin objetivos, prerrequisito inexistente, prerrequisitos circulares y orden de lecciones repetido '+JSON.stringify(r.bad));
 const c16=r.log.find(c=>c.fecha==='2026-12-16'),L=r.L.find(l=>l.id===c16.leccion),txt=c16.contenidos.join(' | ');
 ok('D-03',c16.declarado==='cours'&&c16.temas.join()==='f0,f2'&&/futur proche/.test(txt)&&/en train de \/ d’/.test(txt)&&/conjugación/.test(txt)&&/elisión/.test(txt)&&/negación/.test(txt)&&/comparación con el presente/.test(txt)&&L&&L.topics.join()==='f0,f2'&&['lecciones','ejercicios','pronunciacion','memo','fichas'].every(k=>L.fases[k]),
   'registro de la clase del 2026-12-16: futur proche y présent continu (être + en train de/d’ + infinitivo) declarados «En cours», con conjugación, elisión, negación y comparación con el presente; lección con ejercicios, pronunciación, À mémoriser y fichas asignados a su fase');
 const ax=await E(()=>{const P=window.__mf.ped,s=window.__mf.getState(),a0=P.pedAxes('t08',s);
   const s1=JSON.parse(JSON.stringify(s));s1.status.t08='dom';const a1=P.pedAxes('t08',s1);
   const s2=JSON.parse(JSON.stringify(s));s2.stats.topics.t08={ok:50,n:50};const a2=P.pedAxes('t08',s2);
   return{a0,a1,a2,f0:P.pedAxes('f0',s),f2:P.pedAxes('f2',s),fut:s.future}});
 ok('D-04',JSON.stringify(ax.a1.dominio)===JSON.stringify(ax.a0.dominio)&&JSON.stringify(ax.a2.declarado)===JSON.stringify(ax.a0.declarado)&&ax.a1.declarado.declaradoDominado&&ax.a0.memorizacion.nivel==='sin datos',
   'tres ejes separados: marcar un estado declarado (incluso «Dominado») no cambia el dominio calculado, y más aciertos no cambian el declarado; la memorización queda para F4/F5');
 ok('D-05',ax.a2.dominio.nivel==='en progreso'&&ax.a2.dominio.cumpleUmbral&&ax.a2.dominio.faltan.length===2,'no se declara «maîtrisé» sin todos los criterios: 50/50 cumple el umbral de respuestas, pero faltan días distintos y producciones (no se guardan por tema)');
 ok('D-06',JSON.stringify(ax.fut)===JSON.stringify(toV2(S112).future)&&ax.f0.declarado.raw===(S112.future.f0===undefined?null:S112.future.f0),'el registro de clases no toca el progreso: st.future queda tal cual (se aplicará en F2 solo donde el usuario no haya marcado nada)')});

ok('U-01',errs.length===0,'sin errores de página');
await ctx.close();await b.close();console.log(R.join('\n'));console.log(`\n${R.length-fails}/${R.length} PASS`);if(fails)process.exitCode=1})();
