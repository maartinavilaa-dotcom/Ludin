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
/* 1.2.0-e · revisión lingüística: cada elemento separa IDENTIDAD lingüística ('ling:…', siempre la forma correcta y válida), SIGNIFICADO
   ('sense:…:n', por traducción distinta) y CONTEXTO pedagógico (tema y papel: vocabulario, corrección, conjugación). Las formas
   incorrectas solo existen como enunciado de un ejercicio de corrección (ctx.incorrecta), nunca como identidad. Ids y progreso no cambian. */
const lslug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48).replace(/-+$/,'')||'x';
const LING_LEX={'il-faut':'falloir','il-ne-faut-pas':'falloir'};   // expresión válida y reutilizable ligada a su lexema
/* catálogo central: un registro por id, con los campos preparados para F2 (priority, tags, qc, freq) y los niveles separados.
   Incluye los niveles de D8 (fonética), D9 (lecciones) y D11 (errores) desde 1.2.0-e */
function catalog(){const C=[],by={},it=(id,lvl,x)=>{const r=Object.assign({id,lvl,lex:null,sense:null,priority:null,tags:[],qc:null,freq:null},x);C.push(r);by[id]=r;return r};
  TOPICS.forEach(t=>it(t.id,'tema',{m:t.m}));
  FUT.forEach((f,i)=>it('f'+i,'tema',{kind:'futuro',nombre:f[0]}));   // temas «Más adelante» de la 1.1.2: sus ids ya están en el progreso
  Object.keys(V).forEach(v=>it(v,'lexema',{cat:'v'}));it('falloir','lexema',{cat:'v',engine:'faut'});
  deck().forEach(c=>{const el=c.id.replace(/^card:/,'').replace(/:fr-es$/,'').replace(/^(conj:\w+:\w+):\w+$/,'$1');
    if(!by[el])it(el,'elemento',{kind:c.k,topic:c.t,lex:c.k==='conj'?el.split(':')[1]:null,ling:null,ctx:c.k==='conj'?{topic:null,rol:'conjugacion'}:null});
    it(c.id,'tarjeta',{kind:c.k,el,topic:c.t})});
  const ling=(text,kind)=>{const k=lslug(text),id='ling:'+k;return by[id]||it(id,'identidad',{text:strip(text).trim(),kind,valid:true,lex:LING_LEX[k]||null})};
  /* F2: significados SEMÁNTICOS (senses.js): unidades de sentido con campo, tipo y definición; la traducción es un dato más */
  TOPICS.forEach(t=>{(t.voc||[]).forEach(v=>{const e=by['voc:'+t.id+':'+(CAT_VOC[t.id]||{})[v[0]]];if(!e)return;const L=ling(v[0],'voc'),sl=L.id.slice(5);
      const S=semOf(sl,t.id,strip(v[1]||'')).map((x,i)=>by['sense:'+sl+':'+(i+1)]||it('sense:'+sl+':'+(i+1),'significado',Object.assign({ling:L.id},x)));
      const u=S.filter(x=>x.temas&&x.temas.includes(t.id)),use=u.length?u:[S[0]];   // sentidos que el elemento usa en ESTE tema
      Object.assign(e,{ling:L.id,sense:use[0].id,senses:use.map(x=>x.id),lex:L.lex||e.lex,ctx:{topic:t.id,rol:'vocabulario'}})});
    (t.e||[]).forEach(r=>{const e=by['rule:'+t.id+':'+(CAT_RULE[t.id]||{})[r[0]]];if(!e)return;const L=ling(r[1],'frase');
      Object.assign(e,{ling:L.id,ctx:{topic:t.id,rol:'correccion',incorrecta:r[0],explicacion:r[2]||''}})})});
  (typeof PH_ALL==='function'?PH_ALL():[]).forEach(x=>it(x.id,x.lvl,x));
  (typeof ERR_ALL==='function'?ERR_ALL():[]).forEach(x=>it(x.id,x.lvl,x));
  (typeof PED_ALL==='function'?PED_ALL():[]).forEach(x=>it(x.id,x.lvl,x));
  return C}
