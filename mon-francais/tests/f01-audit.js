// F-01 · auditoría de cumplimiento (no es una prueba de aceptación: F-01 está aprobado para F3 y NO se implementa antes).
// Recorre la app construida, sin progreso real (perfil efímero, localStorage vacío) y mide cada tabla de conjugación:
// lugar, verbo, tiempo, número de filas, pronombres de la columna 1, si hay «vosotros», si el tiempo está en su propio desplegable.
// Ejecuta: node tests/f01-audit.js   → tests/results/f01-auditoria.json (y un resumen INFO por consola). Sale con 0 siempre.
const {fileUrl}=require('./lib-http');
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const APP=fileUrl(path.join(__dirname,'..','index.html')),OUT=path.join(__dirname,'results','f01-auditoria.json');
const TOPICS=[...Array(27)].map((_,i)=>'tema-t'+String(i+1).padStart(2,'0'));
(async()=>{const b=await chromium.launch(),ctx=await b.newContext(),p=await ctx.newPage();
  await p.goto(APP);await p.evaluate(()=>localStorage.clear());
  const rows=[];
  const scan=async(where)=>{await p.waitForTimeout(60);
    // abre todos los desplegables para medir también su contenido (solo presentación; no escribe progreso)
    await p.evaluate(()=>document.querySelectorAll('#view details').forEach(d=>d.open=true));
    const t=await p.evaluate(()=>[...document.querySelectorAll('#view table.tbl')].filter(tb=>/Pronombre/.test(tb.querySelector('thead')?.textContent||'')).map(tb=>{
      const trs=[...tb.querySelectorAll('tbody tr')],first=trs.map(r=>r.cells[0].textContent.trim());
      let h=tb.closest('.scroll')?.previousElementSibling;while(h&&!/^H[1-4]$/.test(h.tagName))h=h.previousElementSibling;
      const det=tb.closest('details'),sum=det?det.querySelector('summary')?.textContent.trim():'';
      return{rows:trs.length,pron:first,vosotros:/vosotros/.test(tb.textContent),ustedes:/ustedes/.test(tb.textContent),
        heading:h?h.textContent.trim():'',inDetails:!!det,summary:sum.slice(0,60),
        // un desplegable por tiempo: el <details> que la contiene no contiene otra tabla de conjugación
        ownDetails:!!det&&[...det.querySelectorAll('table.tbl')].filter(x=>/Pronombre/.test(x.querySelector('thead')?.textContent||'')).length===1}}));
    for(const x of t)rows.push({where,...x})};
  for(const r of TOPICS){await p.goto(APP+'#'+r);await scan(r)}
  await p.goto(APP+'#lec-fppc');await scan('lec-fppc');
  await p.goto(APP+'#biblio-verbes');await scan('biblio-verbes');
  await p.goto(APP+'#labo');await scan('labo');
  await b.close();
  const six=x=>x.rows===6,kind=x=>x.rows===9?'9 filas (PRS)':x.rows===3?'3 filas (imperativo)':x.rows===2?'2 filas (il faut)':x.rows+' filas';
  const by={};for(const x of rows){const k=x.where.startsWith('tema-')?'lecciones (temas)':x.where;(by[k]=by[k]||{tablas:0,filas:{},vosotros:0,desplegablePropio:0});
    const g=by[k];g.tablas++;g.filas[kind(x)]=(g.filas[kind(x)]||0)+1;if(x.vosotros)g.vosotros++;if(x.ownDetails)g.desplegablePropio++}
  const out={generado:new Date().toISOString(),app:'index.html',tablas:rows.length,seisFilas:rows.filter(six).length,conVosotros:rows.filter(x=>x.vosotros).length,
    enDesplegablePropio:rows.filter(x=>x.ownDetails).length,porLugar:by,
    notas:['Fichas de verbo (F-03) y tablas comparativas de conjugación no existen aún: no hay nada que medir allí.',
      'Las tablas «Comparación» de los temas y de la lección fppc son de oraciones, no de conjugación (sin columna Pronombre).'],detalle:rows};
  fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify(out,null,1));
  console.log(`INFO F01 tablas de conjugación: ${out.tablas} · en 6 filas: ${out.seisFilas} · con «vosotros»: ${out.conVosotros} · cada tiempo en su propio desplegable: ${out.enDesplegablePropio}`);
  for(const [k,g] of Object.entries(by))console.log(`INFO F01 ${k}: ${g.tablas} tabla(s) · ${Object.entries(g.filas).map(([a,n])=>n+'×'+a).join(', ')} · «vosotros» en ${g.vosotros} · desplegable propio ${g.desplegablePropio}`);
})().catch(e=>{console.error(e);process.exitCode=1});
