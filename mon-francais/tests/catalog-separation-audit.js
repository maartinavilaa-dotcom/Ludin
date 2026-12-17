// F-18 · auditoría de separación temática (auditoría preliminar de 1.3.0-e, punto 1). Solo lee; no cambia la app ni el progreso.
// Detección por palabras clave (heurística): sirve para localizar; la clasificación final es revisión editorial en F2 (F-10/F-18).
// Ejecuta: node tests/catalog-separation-audit.js → tests/results/catalog-separacion.json
// Para cada contenido que debe tener ficha propia, indica en qué tema(s) vive hoy, con qué ids de elementos, y si comparte tema con otros.
const {fileUrl}=require('./lib-http');
const path=require('path'),fs=require('fs');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),APP=fileUrl(path.join(ROOT,'index.html'));
const LOCK=JSON.parse(fs.readFileSync(path.join(ROOT,'ids.lock.json'),'utf8'));
// palabras que identifican cada contenido (en el vocabulario, la tabla, los ejemplos y las preguntas de cada tema)
const FAM={
  'cardinales':/\b(deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|quinze|seize|vingt|vingts|trente|quarante|cinquante|soixante|cent|mille)\b/i,
  'ordinales':/\b(premier|première|deuxième|troisième|second|seconde|dernier)\b/i,
  'días':/\b(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/i,
  'meses':/\b(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\b/i,
  'estaciones':/\b(printemps|été|automne|hiver)\b/i,
  'colores':/\b(rouge|bleu|bleue|vert|verte|jaune|noir|noire|blanc|blanche|gris|grise|rose|orange|violet|violette|marron|brun)\b/i,
  'hora':/\b(heure|heures|midi|minuit|et demie|et quart|moins le quart)\b|\d+ h \d+/i,
  'fecha':/\ble (premier|\d+) (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\b/i,
  'abecedario':/\b(alphabet|épeler|abécédaire)\b/i};
(async()=>{
const b=await chromium.launch();const ctx=await b.newContext();await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());const p=await ctx.newPage();
await p.goto(APP+'#temario');await p.waitForFunction(()=>window.__mf&&window.__mf.TOPICS);
const T=await p.evaluate(()=>window.__mf.TOPICS.map(t=>({id:t.id,fr:t.fr,parts:{voc:(t.voc||[]).map(v=>v[0]),tb:JSON.stringify(t.tb||''),ex:JSON.stringify([t.ex,t.c,t.e,t.x,t.s,t.f]),q:JSON.stringify(t.q||'')}})));
await b.close();
const out={fecha:new Date().toISOString().slice(0,10),temas:T.length,contenidos:{},temasCombinados:[],idsBloqueados:{}};
for(const [f,re] of Object.entries(FAM)){const where=[];for(const t of T){const hitVoc=t.parts.voc.filter(v=>re.test(v));const hitAny=re.test(t.parts.tb)||re.test(t.parts.ex)||re.test(t.parts.q)||hitVoc.length>0;
  if(hitAny)where.push({tema:t.id,vocabulario:hitVoc.length,soloMencion:hitVoc.length===0&&!re.test(t.parts.tb)&&!re.test(t.parts.q)})}
  out.contenidos[f]={temas:where,principal:where.filter(w=>!w.soloMencion).map(w=>w.tema),fichaPropia:false}}
for(const t of T){const fams=Object.entries(out.contenidos).filter(([f,c])=>c.principal.includes(t.id)).map(([f])=>f);if(fams.length>1)out.temasCombinados.push({tema:t.id,fr:t.fr,contenidos:fams})}
// ids permanentes (ids.lock) que mencionan los temas combinados: se conservan tal cual al separar (D4: alias, nunca renombrar)
const flat=JSON.stringify(LOCK);for(const c of out.temasCombinados){const m=flat.match(new RegExp('"[^"]*'+c.tema+'[^"]*"','g'))||[];out.idsBloqueados[c.tema]=[...new Set(m)].length}
fs.mkdirSync(path.join(ROOT,'tests','results'),{recursive:true});fs.writeFileSync(path.join(ROOT,'tests','results','catalog-separacion.json'),JSON.stringify(out,null,1)+'\n');
for(const [f,c] of Object.entries(out.contenidos))console.log(`${f.padEnd(11)} principal: ${c.principal.join(', ')||'—'} · menciones: ${c.temas.filter(w=>w.soloMencion).map(w=>w.tema).join(', ')||'—'}`);
console.log('\nTemas que combinan contenidos que deben tener ficha propia:');for(const c of out.temasCombinados)console.log(`  ${c.tema} (${c.fr}): ${c.contenidos.join(', ')} · ids bloqueados que lo citan: ${out.idsBloqueados[c.tema]}`);
})().catch(e=>{console.error(e);process.exit(2)});
