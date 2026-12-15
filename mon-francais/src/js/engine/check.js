/* ============ evaluación ============ */
const futOf=w=>w.replace(/aient$/,'ont').replace(/ais$/,'ai').replace(/ait$/,'a').replace(/ions$/,'ons').replace(/iez$/,'ez');
function formsOf(ck){if(!V[ck])return[];const v=V[ck],L=[];['pres','cond'].forEach(tn=>v[tn].forEach((w,i)=>L.push({w,tn,i})));(v.imp||[]).forEach((w,i)=>L.push({w,tn:'imp',i}));return L}
function diagFr(user,it){
  const o=it.o,b=build(o),v=V[o.verb],U=words(user),nu=np(user),good=[],bad=[];let conf=null;
  const has=w=>U.includes(w);
  const subj=o.modal==='faut'?'il':o.tense==='imp'?null:o.pron;
  if(subj){if(has(subj)||(subj==='je'&&has("j'")))good.push('Sujeto correcto: <span class=fr>'+subj+'</span>');else bad.push({m:'Falta el sujeto <span class=fr>'+subj+'</span> o cambiaste la persona.',tag:'order'})}
  else if(o.tense==='imp'&&PRS.some(p=>U[0]===p||(U[0]==="n'"||U[0]==='ne')&&U[1]===p))bad.push({m:'El imperativo no lleva sujeto.',tag:'imp'});
  const cw=b.conj;
  if(has(cw))good.push('Verbo conjugado correcto: <span class=fr>'+cw+'</span>');
  else{
    const F=formsOf(b.ck),d=F.find(f=>has(f.w)&&f.w!==cw);
    if(o.tense==='imp'&&has(cw+'s'))bad.push({m:'Con tu, los verbos en -er (y aller) pierden la -s en imperativo: <span class=fr>'+cw+'</span>.',tag:'imp'});
    else if(d&&d.tn!==o.tense){const same=d.i===(o.tense==='imp'?-1:PI[o.pron]);bad.push({m:'Escribiste <span class=fr>'+d.w+'</span> ('+TES[d.tn]+'), pero aquí va el '+TES[o.tense]+': <span class=fr>'+cw+'</span>.',tag:(d.tn==='cond'||o.tense==='cond')?'pres-cond':'imp'});conf=d.w+' → '+cw}
    else if(d){const on=o.pron==='on'&&d.i===3;bad.push({m:'<span class=fr>'+d.w+'</span> corresponde a '+PERS[d.i]+'; con <span class=fr>'+(subj||o.pron)+'</span> es <span class=fr>'+cw+'</span>.'+(on?' on se conjuga como il.':''),tag:on?'on':'conj'});conf=d.w+' → '+cw}
    else if(o.tense==='cond'&&has(futOf(cw)))bad.push({m:'<span class=fr>'+futOf(cw)+'</span> es futuro simple; el condicional lleva -ais, -ait, -ions, -iez, -aient: <span class=fr>'+cw+'</span>.',tag:'pres-cond'});
    else bad.push({m:'El verbo conjugado debe ser <span class=fr>'+cw+'</span>.',tag:b.ck==='faut'?'faut':'conj'});
  }
  if(o.modal&&o.modal!=='faut'){
    const iC=U.findIndex(w=>formsOf(o.modal).some(f=>f.w===w));
    if(iC>=0&&(U[iC+1]==='de'||U[iC+1]==="d'"||(U[iC+1]==='pas'&&(U[iC+2]==='de'||U[iC+2]==="d'"))&&U[iC+3]===v.inf))bad.push({m:'No pongas «de» entre <span class=fr>'+o.modal+'</span> y el infinitivo.',tag:'modal-de'});
    if(has(v.inf))good.push('Infinitivo correcto después del modal: <span class=fr>'+v.inf+'</span>');
    else bad.push({m:'Después de <span class=fr>'+o.modal+'</span> el verbo va en infinitivo: <span class=fr>'+v.inf+'</span>.',tag:'inf'});
  }
  const iNe=U.findIndex(w=>w==='ne'||w==="n'"),iPas=U.indexOf('pas'),iC2=U.findIndex(w=>w===cw||w.startsWith(cw));
  if(o.neg){
    if(iNe<0||iPas<0)bad.push({m:'La negación necesita las dos partes: <span class=fr>ne (n\') … pas</span>.',tag:'neg-place'});
    else if(iC2>=0&&!(iNe<iC2&&iC2<iPas))bad.push({m:'<span class=fr>ne</span> va antes del verbo conjugado y <span class=fr>pas</span> justo después.',tag:'neg-place'});
    else if(o.modal&&o.modal!=='faut'&&U.indexOf(v.inf)>=0&&U.indexOf(v.inf)<iPas)bad.push({m:'El infinitivo va después de <span class=fr>pas</span>: ne + '+cw+' + pas + '+v.inf+'.',tag:'neg-place'});
    else good.push('Negación bien colocada');
    const c=b.comp;if(c[3]){const art=c[0].split(' ')[0];if(iPas>=0&&U.slice(iPas+1).includes(art)&&art!=='de')bad.push({m:'En negativo, <span class=fr>'+c[0]+'</span> → <span class=fr>'+c[3]+'</span>.',tag:'neg-de'});else if(nu.includes(np(c[3])))good.push('Cambio de artículo correcto: <span class=fr>'+c[3]+'</span>')}
  }else if(iNe>=0||iPas>=0)bad.push({m:'Esta oración no es negativa: quita <span class=fr>ne… pas</span>.',tag:'neg-place'});
  if(o.q==='ec'){if(!nu.startsWith('est ce qu'))bad.push({m:'La pregunta debe empezar por <span class=fr>Est-ce que</span>.',tag:'ec'});else if(/est ce que (il|elle|on|ils|elles)\b/.test(nu))bad.push({m:"que → qu' delante de vocal: <span class=fr>Est-ce qu'"+subj+"</span>.",tag:'elision'});else good.push('Pregunta con est-ce que bien formada')}
  if(/\b(je|ne) (a|e|é|è|ê|i|o|u|h)/.test(nu))bad.push({m:"je / ne → j' / n' delante de vocal o h muda.",tag:'elision'});
  const cc=o.neg&&b.comp[3]?b.comp[3]:b.comp[0];if(nu.includes(np(cc)))good.push('Complemento correcto: <span class=fr>'+cc+'</span>');
  if(!bad.length)bad.push({m:'Hay una diferencia en el orden o en una palabra: compárala con la respuesta correcta.',tag:'order'});
  return{good,bad,conf};
}
function checkText(user,it){
  if(!nrm(user))return{empty:1};
  const acc=it.acc||[it.ans];const N=nrm(user),P=np(user);
  if(acc.some(a=>nrm(a)===N))return{ok:1};
  if(acc.some(a=>np(a)===P))return{ok:1,warn:'La gramática es correcta; solo revisa la puntuación o los guiones (en francés: espacio antes de ? y !, punto final, guion en est-ce que).'};
  if(acc.some(a=>na(np(a))===na(P)))return{ok:0,mid:1,bad:[{m:'Solo fallan los acentos: compara letra por letra.',tag:'accent'}],good:['Gramática y orden correctos']};
  if(it.o&&it.isFr!==false){const d=diagFr(user,it);return{ok:0,...d}}
  return{ok:0,good:[],bad:[{m:it.why||'Revisa la respuesta correcta.',tag:(it.tags||['vocab'])[0]}]};
}
const stripEsPron=s=>na(np(s)).replace(/^(yo|tu|el|ella|nosotros|nosotras|vosotros|vosotras|usted|ustedes|ellos|ellas) /,'');
function checkEs(user,it){
  if(!nrm(user))return{empty:1};
  const accs=it.acc;
  if(accs.some(a=>np(a).replace(/^(yo|tú|él|ella|nosotros|nosotras|vosotros|vosotras|usted|ustedes|ellos|ellas) /,'')===np(user).replace(/^(yo|tú|él|ella|nosotros|nosotras|vosotros|vosotras|usted|ustedes|ellos|ellas) /,'')))return{ok:1};
  if(accs.some(a=>stripEsPron(a)===stripEsPron(user)))return{ok:1,warn:'Correcto. Revisa solo las tildes del español.'};
  const o=it.o,bad=[],good=[],u=stripEsPron(user),e=stripEsPron(accs[0]);
  if(o.tense==='cond'&&!/ia(s|mos|is|n)?\b/.test(u))bad.push({m:'En francés -rais / -rait / -rions = condicional → en español «-ría».',tag:'pres-cond'});
  if(o.tense==='pres'&&/ria(s|mos|is|n)?\b/.test(u)&&!/ria/.test(e))bad.push({m:'La oración está en presente, no en condicional.',tag:'pres-cond'});
  if(o.neg&&!/\bno\b/.test(u))bad.push({m:'La oración francesa es negativa (ne… pas) → «no».',tag:'neg-place'});
  if(!o.neg&&/\bno\b/.test(u))bad.push({m:'La oración no es negativa.',tag:'neg-place'});
  if(!bad.length)bad.push({m:'Compara tu traducción con la propuesta: puede haber una palabra o una persona distinta.',tag:'trad'});
  return{ok:0,good,bad};
}
