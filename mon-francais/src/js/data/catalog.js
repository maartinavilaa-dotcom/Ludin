/* ============ D4 · resolución de ids del catálogo ============ */
/* Ids permanentes en cuatro niveles (F1_PLAN §6, §17):
   lexema (verbos: 'parler'…, 'falloir'), significado (preparado; sin datos hasta la revisión lingüística), elemento pedagógico
   ('voc:t04:du-pain', 'rule:t02:je-suis-faim', 'conj:pouvoir:pres') y tarjeta ('card:voc:t04:du-pain:fr-es', 'card:conj:pouvoir:pres:je').
   Los ids existentes de temas (t01), temas futuros (f1), verbos, etiquetas de error y confusiones se conservan tal cual.
   Alias inmutables: ids de cartas de la 1.1.2 (v-tNN-i, r-tNN-i, c-…) y 'faut' → 'falloir'. Un alias apunta siempre a un id canónico. */
const ALIAS_LEX={faut:'falloir'};
const CONJ_P='(je|tu|il|on|nous|vous|ils)';
const vocCard=(t,f)=>{const s=CAT_VOC[t]&&CAT_VOC[t][f];return s?'card:voc:'+t+':'+s+':fr-es':null};
const ruleCard=(t,f)=>{const s=CAT_RULE[t]&&CAT_RULE[t][f];return s?'card:rule:'+t+':'+s:null};
const conjCard=(m,tn,p)=>'card:conj:'+m+':'+tn+':'+p;
/* id de carta de la 1.1.2 → id canónico (o null si no es un id de la 1.1.2) */
function legacyCard(id){let m=String(id).match(/^([vr])-(t\d\d)-(\d+)$/);
  if(m){const L=ALIAS_112[m[1]==='v'?'voc':'rule'][m[2]],s=L&&L[+m[3]];return s?(m[1]==='v'?'card:voc:'+m[2]+':'+s+':fr-es':'card:rule:'+m[2]+':'+s):null}
  m=String(id).match(new RegExp('^c-(pouvoir|vouloir|devoir)(pres|cond)'+CONJ_P+'$'));if(m)return conjCard(m[1],m[2],m[3]);
  m=String(id).match(new RegExp('^c-(etre|avoir|aller|faire|prendre|venir)'+CONJ_P+'$'));if(m)return conjCard(m[1],'pres',m[2]);
  return null}
/* id canónico → id de la 1.1.2 (para «Exportar para 1.1.2»); null si la carta no existía en la 1.1.2 */
function legacyOf(id){let m=String(id).match(/^card:(voc|rule):(t\d\d):([a-z0-9-]+)(:fr-es)?$/);
  if(m){const L=ALIAS_112[m[1]][m[2]],i=L?L.indexOf(m[3]):-1;return i<0||(m[1]==='voc')!==!!m[4]?null:(m[1]==='voc'?'v-':'r-')+m[2]+'-'+i}
  m=String(id).match(new RegExp('^card:conj:(pouvoir|vouloir|devoir):(pres|cond):'+CONJ_P+'$'));if(m)return 'c-'+m[1]+m[2]+m[3];
  m=String(id).match(new RegExp('^card:conj:(etre|avoir|aller|faire|prendre|venir):pres:'+CONJ_P+'$'));if(m)return 'c-'+m[1]+m[2];
  return null}
/* preferencias del laboratorio: el motor usa 'faut'; el estado guarda el lexema canónico 'falloir' */
/* un verbo que la interfaz no ofrece (pouvoir/devoir como verbo principal: válido para el esquema, imposible de dibujar; la 1.1.2 fallaba)
   se sustituye SOLO en ejecución; el dato guardado no cambia hasta que la persona toca el laboratorio */
const labIn=p=>{const l=Object.assign({},LAB0,p||{});if(l.modal==='falloir')l.modal='faut';if(!VERBS.includes(l.verb))l.verb=LAB0.verb;return l};
const labOut=l=>{const p=Object.assign({},l);if(p.modal==='faut')p.modal='falloir';return p};
/* catálogo central: un registro por id, con los campos preparados para F2 (priority, tags, qc, freq) y los niveles separados */
function catalog(){const C=[],it=(id,lvl,x)=>C.push(Object.assign({id,lvl,lex:null,sense:null,priority:null,tags:[],qc:null,freq:null},x));
  TOPICS.forEach(t=>it(t.id,'tema',{m:t.m}));
  Object.keys(V).forEach(v=>it(v,'lexema',{cat:'v'}));it('falloir','lexema',{cat:'v',engine:'faut'});
  deck().forEach(c=>{const el=c.id.replace(/^card:/,'').replace(/:fr-es$/,'').replace(/^(conj:\w+:\w+):\w+$/,'$1');
    if(!C.some(x=>x.id===el))it(el,'elemento',{kind:c.k,topic:c.t,lex:c.k==='conj'?el.split(':')[1]:null});
    it(c.id,'tarjeta',{kind:c.k,el,topic:c.t})});
  return C}
