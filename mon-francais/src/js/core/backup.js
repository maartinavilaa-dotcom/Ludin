/* ============ copia de seguridad en archivo (v1.1) ============ */
const APP_VERSION='1.1.2',BK_FORMAT='mon-francais-backup',BK_SCHEMA=1;
let dlP=null;
function bkHash(str){let h=0x811c9dc5;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return 'fnv1a32:'+h.toString(16).padStart(8,'0')}
function localDate(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function summaryOf(data){return {topicStatuses:Object.keys(data.status||{}).length,futureStatuses:Object.keys(data.future||{}).length,exercises:(data.stats&&data.stats.n)||0,correct:(data.stats&&data.stats.ok)||0,history:(data.hist||[]).length,cards:Object.keys(data.cards||{}).length,savedAt:data.savedAt||0}}
function makeBackup(){const data=JSON.parse(JSON.stringify(st)),now=new Date();
  return {format:BK_FORMAT,schemaVersion:BK_SCHEMA,app:'Mon Français',appVersion:APP_VERSION,storageKey:KEY,dataVersion:1,
    exportedAt:now.toISOString(),exportedAtLocal:now.toLocaleString('es'),
    summary:summaryOf(data),
    checksum:bkHash(JSON.stringify(data)),data}}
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
