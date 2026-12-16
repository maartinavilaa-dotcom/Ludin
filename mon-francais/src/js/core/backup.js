/* ============ copia de seguridad en archivo (v1.1) ============ */
const APP_VERSION='1.2.0',BK_FORMAT='mon-francais-backup',BK_SCHEMA=2;   // D5: formato 2 (estado v2); se importa también el 1
let dlP=null;
function bkHash(str){let h=0x811c9dc5;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return 'fnv1a32:'+h.toString(16).padStart(8,'0')}
function localDate(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function summaryOf(data){return {topicStatuses:Object.keys(data.status||{}).length,futureStatuses:Object.keys(data.future||{}).length,exercises:(data.stats&&data.stats.n)||0,correct:(data.stats&&data.stats.ok)||0,history:(data.hist||[]).length,cards:Object.keys(data.cards||{}).length,savedAt:data.savedAt||0}}
function makeBackup(){const data=JSON.parse(JSON.stringify(st)),now=new Date();
  return {format:BK_FORMAT,schemaVersion:BK_SCHEMA,app:'Mon Français',appVersion:APP_VERSION,storageKey:KEY,dataVersion:2,
    exportedAt:now.toISOString(),exportedAtLocal:now.toLocaleString('es'),
    summary:summaryOf(data),
    checksum:bkHash(JSON.stringify(data)),data}}
/* D5 · «Exportar para 1.1.2»: formato 1 con los ids originales (alias), para restaurarlo en la 1.1.2. Las cartas sin equivalente se omiten */
function v1Backup(data){const r=toV1(data),now=new Date(),d=r.state;
  return{b:{format:BK_FORMAT,schemaVersion:1,app:'Mon Français',appVersion:APP_VERSION,storageKey:KEY1,dataVersion:1,exportedAt:now.toISOString(),exportedAtLocal:now.toLocaleString('es'),
    summary:summaryOf(d),checksum:bkHash(JSON.stringify(d)),data:d,note:'Exportado para la 1.1.2 desde '+APP_VERSION},lost:r.lost}}
async function exportV1(){const x=v1Backup(st);await saveText(JSON.stringify(x.b,null,1),'mon-francais-respaldo-para-1.1.2-'+localDate(new Date())+'.json');
  if(x.lost)toast(x.lost+' tarjeta(s) nuevas no existen en la 1.1.2 y no se incluyeron.');return x}
async function exportFile(){return saveText(JSON.stringify(makeBackup(),null,1),'mon-francais-respaldo-'+localDate(new Date())+'.json')}
async function saveText(txt,name){
  const inClaude=!!(window.claude&&typeof window.claude.use==='function');
  if(inClaude){let dl=null;try{dl=await (dlP||(dlP=claude.use('downloads')))}catch(e){}
    if(dl){try{await dl.save({filename:name,data:txt});toast('Copia de seguridad guardada: '+name);return}catch(e){if(e&&e.code==='declined'){toast('Descarga cancelada.');return}if(e&&e.code==='rate_limited'){toast('Espera un momento y vuelve a intentarlo.');return}}}
    const ta=$('#bkin');if(ta){ta.value=txt;ta.select()}toast('Aquí no se puede descargar: copia el texto seleccionado y guárdalo como .json.');return}
  try{const u=URL.createObjectURL(new Blob([txt],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Copia de seguridad descargada: '+name)}
  catch(e){const ta=$('#bkin');if(ta){ta.value=txt;ta.select()}toast('No se pudo descargar: copia el texto seleccionado.')}
}
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),4200)}
