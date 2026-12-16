/* ============ componentes ============ */
/* F2: «!» dentro de una pieza (le = !au) marca en rojo solo la forma que cambia; la 1.1.2 lo mostraba literal */
function formulaHtml(f){return '<div class="formula">'+f.split('||').map(r=>'<div class="frow">'+r.trim().split(' + ').map((p,i)=>(i?'<span class="fop">+</span>':'')+(p.startsWith('!')?'<span class="fbox c">'+p.slice(1)+'</span>':'<span class="fbox">'+p.replace(/!(\S+)/g,'<b class="chg">$1</b>')+'</span>')).join('')+'</div>').join('')+'</div>'}
function conjTable(ck,tense,hp){
  let rows;
  if(ck==='faut')rows=[['il','faut','fo','hay que'],['il','faudrait','fodré','habría que']].map(r=>`<tr class="${(tense==='cond')===(r[1]==='faudrait')?'hl':''}"><td class="fr">${r[0]}</td><td class="fr"><b>${r[1]}</b></td><td class="ph">il ${r[2]}</td><td class="es">${r[3]}</td></tr>`);
  else if(tense==='imp'){const v=V[ck];rows=['tu','nous','vous'].map((p,i)=>`<tr class="${p===hp?'hl':''}"><td class="mut">(${p})</td><td class="fr">${formHtml(v.imp[i],ck,'imp',true)} !</td><td class="ph">${v.ip[i]}</td><td class="es">¡${v.esI[i]}!</td></tr>`)}
  else{const v=V[ck];rows=PRS.map(p=>{const i=PI[p],f=v[tense][i],vow=/^[aeiouyhé]/.test(f);const pp=v[tense==='pres'?'pp':'cp'][i];const lia=/^(nous|vous|ils|elles|on)$/.test(p)&&/^[aeiouéèêõãẽöü]/.test(pp)?(p==='on'?'n':'z'):'';
    return `<tr class="${p===hp?'hl':''}"><td class="fr">${p==='je'&&vow?"j'":p}</td><td class="fr">${formHtml(f,ck,tense,true)}</td><td class="ph">${p==='je'&&vow?'zh'+pp:PP[p]+' '+lia+pp}</td><td class="es">${ESPR[p]} ${v[tense==='pres'?'esP':'esCo'][ESI[p]]}</td></tr>`})}
  return `<div class="scroll"><table class="tbl"><thead><tr><th>Pronombre</th><th>Francés</th><th>Pronunciación</th><th>Español</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}
function stSelect(id,val,list,attr='data-st'){return `<select class="st" ${attr}="${id}" data-v="${val}" aria-label="Estado">${list.map(([k,l])=>`<option value="${k}"${k===val?' selected':''}>${l}</option>`).join('')}</select>`}
const KEYS=['é','è','ê','à','â','ç','ù','û','ô','î','ï','ë','œ','«','»'];
const keysHtml=()=>'<div class="keys" aria-label="Teclado de acentos">'+KEYS.map(k=>`<button type="button" data-k="${k}">${k}</button>`).join('')+'</div>';
