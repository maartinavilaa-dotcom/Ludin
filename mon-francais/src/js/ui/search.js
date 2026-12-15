/* ============ búsqueda ============ */
function search(q){
  const n=na(q.toLowerCase().trim());if(n.length<2)return[];const R=[];
  TOPICS.forEach(t=>{if(na((t.fr+' '+t.es+' '+strip(t.d)).toLowerCase()).includes(n))R.push({h:'#tema-'+t.id,t:t.es,s:'Tema · '+t.fr})});
  Object.values(V).forEach(v=>{const all=[v.inf,v.es,...v.pres,...v.cond,...(v.imp||[])];const hit=all.find(w=>na(w.toLowerCase())===n||na(w.toLowerCase()).startsWith(n));if(hit)R.push({lab:v.key,t:v.inf+' ('+v.es+')',s:'Verbo · '+(hit!==v.inf?'forma «'+hit+'» · ':'')+'abrir en el laboratorio'})});
  TOPICS.forEach(t=>t.e.forEach(e=>{if(na((e[0]+' '+e[1]+' '+e[2]).toLowerCase()).includes(n))R.push({h:'#tema-'+t.id,t:e[1],s:'Regla · '+e[2]})}));
  Object.entries(TAGS).forEach(([k,v])=>{if(na(v[0].toLowerCase()).includes(n))R.push({h:'#tema-'+v[1],t:v[0],s:'Regla'})});
  return R.slice(0,14);
}
