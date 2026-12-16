/* ============ D11 · taxonomía de errores · 1.2.0-e ============ */
/* Ids permanentes 'err:<categoría>/<sub>' (F1_PLAN §12). Las 19 etiquetas de la 1.1.2 (TAGS) se conservan como alias `legacy`; el estado
   no cambia: stats.tags sigue guardando las etiquetas de la 1.1.2 y se resuelven al leer (errOfTag). Las etiquetas dinámicas 'lec-tNN'
   (fallos de la lección tNN) se resuelven a err:unknown con referencia al tema.
   Asignación de categorías: BORRADOR de Claude, pendiente de validación de ChatGPT.
   Fonética: solo errores escritos o evaluados con audio humano validado; nunca desde TTS (evidence). */
const ERR_CATS={conj:['Conjugación',['raiz','terminacion','persona','tiempo','modo','auxiliar','irregularidad']],
  conc:['Concordancia',['genero','numero','sujeto-verbo','participio']],
  art:['Artículos',['definido','indefinido','partitivo','contraccion','omision']],
  pron:['Pronombres',['sujeto','reflexivo','cod','coi','y','en','posicion']],
  neg:['Negación',['particulas','posicion','alcance','articulo']],
  sint:['Sintaxis',['orden','interrogacion','preposicion','conector','estructura']],
  orto:['Ortografía',['acento','apostrofo','elision-escrita','cedilla','letras','puntuacion']],
  fon:['Fonética',['vocales','consonantes','nasales','liaison','enchainement','h','ritmo','entonacion']],
  voc:['Vocabulario',['significado','falso-amigo','seleccion-lexica','expresion','registro']],
  comp:['Comprensión',['informacion-explicita','inferencia','contexto','intencion']],
  prod:['Producción',['omision','coherencia','adecuacion','fluidez','consigna']]};
/* [id, categoría, sub, etiquetas de la 1.1.2, evidencia admitida] */
const ERR_DEF=[
  ['err:sint/modal-de','sint','preposicion',['modal-de']],
  ['err:conj/infinitivo','conj','modo',['inf']],
  ['err:neg/posicion','neg','posicion',['neg-place']],
  ['err:neg/articulo','neg','articulo',['neg-de']],
  ['err:conj/presente-condicional','conj','tiempo',['pres-cond']],
  ['err:conj/persona','conj','persona',['conj']],
  ['err:conj/persona-on','conj','persona',['on']],
  ['err:sint/est-ce-que','sint','interrogacion',['ec']],
  ['err:orto/elision','orto','elision-escrita',["elision"]],
  ['err:conj/imperativo','conj','modo',['imp']],
  ['err:sint/orden','sint','orden',['order']],
  ['err:comp/tiempo-modo','comp','informacion-explicita',['tense-id']],
  ['err:comp/tipo-de-frase','comp','informacion-explicita',['form-id']],
  ['err:orto/cer-ger','orto','letras',['cer-ger']],
  ['err:sint/palabra-interrogativa','sint','interrogacion',['qword']],
  ['err:voc/traduccion','voc','significado',['trad']],
  ['err:voc/significado','voc','significado',['vocab']],
  ['err:orto/acento','orto','acento',['accent']],
  ['err:voc/il-faut','voc','expresion',['faut']],
  ['err:unknown',null,null,[]]];
const ERR_LEGACY=Object.fromEntries(ERR_DEF.flatMap(d=>d[3].map(t=>[t,d[0]])));
const errOfTag=t=>ERR_LEGACY[t]?{id:ERR_LEGACY[t],refs:[]}:/^lec-t\d\d$/.test(t)?{id:'err:unknown',refs:[t.slice(4)]}:null;
function ERR_ALL(){const R=[];
  Object.entries(ERR_CATS).forEach(([c,[es,subs]])=>{R.push({id:'errcat:'+c,lvl:'categoria-error',es,subs})});
  ERR_DEF.forEach(([id,cat,sub,legacy,ev])=>{const tg=legacy.map(t=>TAGS[t]).filter(Boolean);
    R.push({id,lvl:'error',cat,sub,legacy,es:tg.length?tg[0][0]:'Error no identificado',refs:[...new Set(tg.map(x=>x[1]))],evidence:ev||['escrito']})});
  return R}
/* diagnósticos múltiples justificados sin duplicar estadísticas: el ejercicio cuenta una vez; cada diagnóstico, aparte */
function errTally(events){const o={ejercicios:0,ok:0,diag:{}};for(const e of events){o.ejercicios++;if(e.ok)o.ok++;for(const d of new Set(e.diag||[]))o.diag[d]=(o.diag[d]||0)+1}return o}
