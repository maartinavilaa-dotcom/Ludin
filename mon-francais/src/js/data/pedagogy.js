/* ============ D9 · bloques de lección, estados pedagógicos y registro de clases · 1.2.0-e ============ */
/* Lección: { id, topics[], order, objectives[], prerequisites[ids], blocks[], exercises[ids], printable:{blocks[]}, fases }.
   Bloque: { type: comprendre|pratiquer|memo|astuces, order, items[refs], examples[], exceptions[], priority, tecnicas[refs] }.
   Solo referencias al catálogo, nunca copias. Orden explícito de bloques y lecciones. Prerrequisitos sin ciclos.
   Las lecciones de la 1.1.2 siguen dibujándose como antes (sin cambio visible); este esquema lo usarán F2 y siguientes. */
const BLOCK_TYPES={comprendre:'À comprendre',memo:'À mémoriser',astuces:'Astuces',pratiquer:'À pratiquer'};   // F2: orden obligatorio de los bloques
const DECL={non:'Non étudié',cours:'En cours',etudie:'Étudié'};
/* estado declarado: los valores guardados de la 1.1.2 se trasladan TAL CUAL; esta tabla solo los lee en el eje declarado (propuesta de
   correspondencia pendiente de validación de ChatGPT). 'dom' (Dominado) era una declaración del usuario: se lee como Étudié + marca */
const DECL_OF={status:{pen:'non',apr:'cours',est:'etudie',dom:'etudie'},future:{pend:'non',conf:'cours',ref:'cours',est:'etudie'}};
/* registro pedagógico de clases (declaraciones del usuario; NO es dominio demostrado). Se aplicará en F2 como estado inicial
   declarado SIN tocar el progreso existente: un valor ya guardado por el usuario siempre manda */
const CLASS_LOG=[
  {id:'clase:2026-12-15',fecha:'2026-12-14',declaradoEl:'2026-12-15',declarado:'cours',temas:['ptema:g-dura','ptema:g-suave','ptema:gn-gu','ptema:sonido-z','ptema:h','ptema:liaison','ptema:elision','ptema:terminaciones-mudas'],
   vocabulario:'lexemas lex:* de phon.js (22 palabras)'},
  {id:'clase:2026-12-16',fecha:'2026-12-16',declarado:'cours',temas:['f0','f2'],
   contenidos:['futur proche: aller (présent) + infinitivo','présent continu: être (présent) + en train de / d’ + infinitivo','conjugación de aller y être en presente',
     'elisión: en train d’ + vocal (en train d’écouter); ne → n’ delante de vocal (je ne suis pas → je n’écoute pas), sin elisión ante consonante (je ne vais pas)','negación: je ne vais pas + infinitivo; je ne suis pas en train de + infinitivo','comparación con el presente (je parle / je vais parler / je suis en train de parler)'],
   leccion:'lec:futur-proche-present-continu'}];
/* lección de la clase del 2026-12-16: esqueleto con referencias; contenidos (ejercicios, pronunciación, À mémoriser, fichas) por fase */
const LESSONS=[
  {id:'lec:futur-proche-present-continu',topics:['f0','f2'],order:1,
   objectives:['Expresar un plan cercano con aller + infinitivo','Expresar una acción en curso con être en train de + infinitivo','Elegir entre presente, futur proche y présent continu'],
   prerequisites:['t08','t12','t01'],
   blocks:[{type:'comprendre',order:1,items:['f0','f2','aller','etre'],examples:[],exceptions:[],priority:1,tecnicas:[]},   // F2: orden À comprendre → À mémoriser → Astuces → À pratiquer
     {type:'memo',order:2,items:['f0','f2'],examples:[],exceptions:[],priority:1,tecnicas:[]},
     {type:'astuces',order:3,items:['ptema:elision','gra:apostrofo','lia:pronombre-verbo-vocal'],examples:[],exceptions:[],priority:2,tecnicas:[]},
     {type:'pratiquer',order:4,items:['err:conj/persona','err:neg/posicion','err:orto/elision'],examples:[],exceptions:[],priority:1,tecnicas:[]}],
   exercises:[],printable:{blocks:['comprendre','memo']},
   fases:{implementado:'F2 · 1.3.0-a (#lec-fppc)',lecciones:'F2',ejercicios:'F2 (corrección) y F3 (verbos)',pronunciacion:'F2 (ptema:elision) y F3 (aller, être)',memo:'F2 (F-15)',fichas:'F5'}}];
function PED_ALL(){return CLASS_LOG.map(c=>Object.assign({lvl:'registro-clase'},c)).concat(LESSONS.map(l=>Object.assign({lvl:'leccion'},l)))}
/* tres ejes separados: ningún eje cambia otro */
function pedDeclared(id,s){const fut=/^f\d+$/.test(id),raw=fut?(s.future||{})[id]:(s.status||{})[id];
  const cl=raw===undefined?CLASS_LOG.find(c=>c.temas.includes(id)):null;   // F2: sin elección guardada, manda el registro de clase
  return{valor:raw===undefined?(cl?cl.declarado:null):DECL_OF[fut?'future':'status'][raw]||null,raw:raw===undefined?null:raw,declaradoDominado:raw==='dom',fuente:raw!==undefined?'usuario':cl?cl.id:null}}
function pedMastery(id,s){const t=((s.stats||{}).topics||{})[id],n=t?t.n:0,ok=t?t.ok:0;
  if(!n)return{nivel:'sin evidencia',n:0,ok:0,faltan:[]};
  const faltan=['días distintos (≥3)','producciones correctas (≥3)'];   // el estado v2 no los guarda por tema: no se declara maîtrisé sin ellos
  return{nivel:'en progreso',n,ok,ratio:ok/n,cumpleUmbral:n>=10&&ok/n>=0.9,faltan}}
const pedMemo=()=>({nivel:'sin datos',nota:'memorización calculada con FSRS en F4/F5'});
const pedAxes=(id,s)=>({declarado:pedDeclared(id,s),dominio:pedMastery(id,s),memorizacion:pedMemo(id,s)});
