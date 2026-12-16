/* ============ D8 · esquema fonético (F-17) · 1.2.0-e ============ */
/* Solo estructura y datos ya aprobados (F1_PLAN §10, BACKLOG F-17). Niveles separados, ids estables e independientes del IPA:
   - fonema ('phon:…'): referencia fonológica entre / /;
   - grafema ('gra:…'): grafía → fonema(s), con su contexto;
   - contexto ('ctx:…'): condición de aplicación;
   - realización ('real:…'): variante fonética entre [ ] con región, registro y FUENTE obligatoria. Ninguna todavía: sin fuente no se muestra;
   - aproximación ('ap:…'): la leyenda única para hispanohablantes (la de la 1.1.2);
   - lexema ('lex:…'): palabras trabajadas en clase; la h (muette/aspirée) va en el lexema, no en una regla;
   - liaison ('lia:…'): por contexto (par de palabras), con clase obligatoire|facultative|interdite y fuente;
   - tema fonético ('ptema:…'): los 8 temas de la clase del 2026-12-14 (declarados el 2026-12-15; id del registro: clase:2026-12-15), anclados en f15 (id de la 1.1.2, se conserva).
   Audio: humano = objetivo de calidad (vacío); TTS solo para práctica, nunca para evaluar. Los IPA de fonemas son BORRADOR (revisión ChatGPT). */
const PH_SRC={clase1215:'Clase de francización del 2026-12-14 (declarada por el usuario el 2026-12-15; F-17 aprobado)',hAprob:'Clasificación de las 10 palabras con H aprobada (BACKLOG F-17)',app112:'Leyenda de pronunciación de la 1.1.2'};
const PH_AUDIO={tts:'practice-only',human:[]};
function PH_ALL(){const R=[],a=(id,lvl,x)=>R.push(Object.assign({id,lvl},x));
  /* aproximaciones: leyenda única (la de la 1.1.2) */
  [['zh','la «j» francesa, como la «ll» rioplatense','je'],['ë','«e» muy breve y relajada','le, ne, de'],['ü','«i» con los labios en forma de «u»','tu'],
   ['ö','«e» con los labios redondeados','peux, veux, deux'],['õ','vocal nasal (on)','on'],['ã','vocal nasal (an / en)','an, en'],['ẽ','vocal nasal (in / ain)','in, ain']]
   .forEach(([k,d,ej])=>a('ap:'+lslug(k==='ë'?'e-breve':k==='ü'?'u-fr':k==='ö'?'eu':k==='õ'?'on-nasal':k==='ã'?'an-nasal':k==='ẽ'?'in-nasal':k),'aproximacion',{clave:k,es:d,ejemplos:ej,source:PH_SRC.app112}));
  /* fonemas (IPA fonológico: borrador) */
  [['phon:g','/g/'],['phon:zh','/ʒ/'],['phon:gn','/ɲ/'],['phon:z','/z/']].forEach(([id,ipa])=>a(id,'fonema',{ipa,revision:'pendiente'}));
  /* contextos */
  [['ctx:ante-a-o-u','delante de a, o, u'],['ctx:ante-e-i-y','delante de e, i, y'],['ctx:entre-vocales','entre dos vocales'],['ctx:final-verbo-3pl','terminación de 3.ª persona del plural de un verbo'],
   ['ctx:ante-vocal-o-h-muette','delante de vocal o de h muette'],['ctx:inicio-palabra','al inicio de la palabra']].forEach(([id,d])=>a(id,'contexto',{es:d}));
  /* grafemas */
  [['gra:g-a-o-u','g',['phon:g'],'ctx:ante-a-o-u'],['gra:g-e-i','g',['phon:zh'],'ctx:ante-e-i-y'],['gra:gu-e-i','gu',['phon:g'],'ctx:ante-e-i-y'],['gra:gn','gn',['phon:gn'],null],
   ['gra:z','z',['phon:z'],null],['gra:s-intervocalica','s',['phon:z'],'ctx:entre-vocales'],['gra:h','h',[],'ctx:inicio-palabra'],['gra:ent-verbal','-ent',[],'ctx:final-verbo-3pl'],
   ['gra:apostrofo',"'",[],'ctx:ante-vocal-o-h-muette']].forEach(([id,g,ph,ctx])=>a(id,'grafema',{graf:g,phon:ph,ctx}));
  /* lexemas trabajados en clase (ids estables); h solo en las 10 palabras aprobadas */
  const H={hopital:'muette',histoire:'muette',heure:'muette',homme:'muette',horloge:'muette',hotel:'muette',haricot:'aspiree',heros:'aspiree',hibou:'aspiree',handicap:'aspiree'};
  ['gare','gomme','gamine','légumes','gagner','gorille','guépard','garage','garçon','guitare','zoo','ongle','hôpital','histoire','heure','homme','horloge','hôtel','haricot','héros','hibou','handicap']
   .forEach(w=>{const k=lslug(w);a('lex:'+k,'lexema',Object.assign({w,source:PH_SRC.clase1215},H[k]?{h:H[k],hSource:PH_SRC.hAprob}:{}))});
  /* liaison por contexto */
  a('lia:pronombre-verbo-vocal','liaison',{context:'pronombre sujeto plural + verbo que empieza por vocal',class:'obligatoire',examples:['nous‿avons','ils‿ont'],contraste:'ils sont (sin liaison: otro verbo)',source:PH_SRC.app112});
  a('lia:determinante-h-aspiree','liaison',{context:'determinante + palabra con h aspirée',class:'interdite',examples:['les | haricots','le héros'],lex:['lex:haricot','lex:heros','lex:hibou','lex:handicap'],source:PH_SRC.hAprob});
  /* temas fonéticos de la clase del 2026-12-15 (declarados «En cours»; anclados en f15) */
  [['g-dura','G dura: GA, GO, GU',['gra:g-a-o-u','phon:g']],['g-suave','G suave: GE, GI',['gra:g-e-i','phon:zh']],['gn-gu','GN, y GU delante de E/I',['gra:gn','gra:gu-e-i']],
   ['sonido-z','Sonido Z',['gra:z','gra:s-intervocalica','phon:z']],['h','H muette y H aspirée',['gra:h']],['liaison','Liaison y sus restricciones',['lia:pronombre-verbo-vocal','lia:determinante-h-aspiree']],
   ['elision','Elisión y apóstrofo',['gra:apostrofo']],['terminaciones-mudas','Terminaciones verbales mudas (-ent)',['gra:ent-verbal']]]
   .forEach(([k,es,refs],i)=>a('ptema:'+k,'tema',{kind:'fonetica',es,refs,order:i+1,ancla:'f15',declarado:{valor:'cours',fecha:'2026-12-14'}}));
  return R}
