/* ============ D8 · D9 · D11 · validadores de esquema (1.2.0-e) ============ */
/* Devuelven la lista de errores (vacía = válido). Se ejecutan en las pruebas y servirán a F2 al cargar contenidos nuevos. */
const PH_LVL={'phon:':'fonema','gra:':'grafema','ctx:':'contexto','real:':'realizacion','ap:':'aproximacion','lex:':'lexema','lia:':'liaison','ptema:':'tema'};
const PH_FIELDS={fonema:['ipa','revision'],grafema:['graf','phon','ctx'],contexto:['es'],realizacion:['of','ipa','region','register','source'],aproximacion:['clave','es','ejemplos','source'],
  lexema:['w','source','h','hSource'],liaison:['context','class','examples','contraste','lex','source'],tema:['kind','es','refs','order','ancla','declarado']};
function validatePhon(R,audio){const E=[],ids=new Set();
  for(const x of R){if(ids.has(x.id))E.push('id repetido: '+x.id);ids.add(x.id)}
  for(const x of R){const p=Object.keys(PH_LVL).find(k=>x.id.startsWith(k)),lvl=p&&PH_LVL[p];
    if(!lvl||lvl!==x.lvl){E.push(x.id+': prefijo y nivel no coinciden');continue}
    const extra=Object.keys(x).filter(k=>!['id','lvl'].includes(k)&&!PH_FIELDS[lvl].includes(k));if(extra.length)E.push(x.id+': mezcla niveles (campos '+extra.join(', ')+')');
    if(lvl==='fonema'&&!/^\/[^/]+\/$/.test(x.ipa||''))E.push(x.id+': el fonema va entre / /');
    if(lvl==='realizacion'){if(!x.source)E.push(x.id+': realización sin fuente');if(!/^\[[^\]]+\]$/.test(x.ipa||''))E.push(x.id+': la realización va entre [ ]');if(!x.region||!x.register)E.push(x.id+': realización sin región o registro');if(!ids.has(x.of))E.push(x.id+': fonema inexistente')}
    if(lvl==='grafema'){(x.phon||[]).forEach(f=>{if(!ids.has(f))E.push(x.id+': fonema inexistente '+f)});if(x.ctx&&!ids.has(x.ctx))E.push(x.id+': contexto inexistente '+x.ctx)}
    if(lvl==='lexema'&&'h' in x&&!['muette','aspiree'].includes(x.h))E.push(x.id+': h no válida');
    if(lvl==='lexema'&&'h' in x&&!x.hSource)E.push(x.id+': h sin fuente');
    if(lvl==='liaison'){if(!['obligatoire','facultative','interdite'].includes(x.class))E.push(x.id+': clase de liaison no válida');if(!x.source)E.push(x.id+': liaison sin fuente');if(!(x.examples||[]).length)E.push(x.id+': liaison sin ejemplos');(x.lex||[]).forEach(l=>{if(!ids.has(l))E.push(x.id+': lexema inexistente '+l)})}
    if(lvl==='tema')(x.refs||[]).forEach(r=>{if(!ids.has(r))E.push(x.id+': referencia inexistente '+r)})}
  if(audio&&audio.tts!=='practice-only')E.push('el TTS solo puede ser de práctica');
  return E}
/* F2 · significados semánticos: campo y tipo siempre; definición en los polisémicos, en los propios de Québec y en los falsos amigos;
   sentidos distintos de una identidad = claves y definiciones distintas; cada sentido usado por un elemento existe y es de su identidad */
function validateSenses(C){const E=[],by={},per={};C.forEach(x=>by[x.id]=x);
  C.filter(x=>x.lvl==='significado').forEach(s=>{(per[s.ling]=per[s.ling]||[]).push(s);
    if(!s.campo||!s.tipo)E.push(s.id+': sin campo o tipo semántico');
    if((s.qc||s.nota)&&!s.def)E.push(s.id+': sentido de Québec o con falso amigo sin definición');
    if(!/^sense:[a-z0-9-]+:[1-9]\d*$/.test(s.id))E.push(s.id+': id no válido')});
  for(const[l,S]of Object.entries(per)){if(S.length<2)continue;
    if(S.some(s=>!s.def))E.push(l+': identidad con varios sentidos y alguno sin definición');
    if(new Set(S.map(s=>s.k)).size!==S.length)E.push(l+': claves de sentido repetidas');
    if(new Set(S.map(s=>s.def)).size!==S.length)E.push(l+': definiciones repetidas (no se distinguen)')}
  C.filter(x=>x.lvl==='elemento'&&x.kind==='voc').forEach(e=>(e.senses||[e.sense]).forEach(id=>{const s=by[id];
    if(!s||s.lvl!=='significado'||s.ling!==e.ling)E.push(e.id+': sentido '+id+' inexistente o de otra identidad');
    else if(s.temas&&!s.temas.includes(e.ctx.topic))E.push(e.id+': el sentido '+id+' no se usa en '+e.ctx.topic)}));
  return E}
/* ningún ejercicio con audio TTS puede evaluar pronunciación */
const validateExerciseAudio=X=>X.filter(x=>x.audio==='tts'&&x.evaluates==='pronunciation').map(x=>(x.id||'ejercicio')+': el TTS no evalúa la pronunciación');
function validateErrors(R,tags){const E=[],ids=new Set();
  for(const x of R){if(ids.has(x.id))E.push('id repetido: '+x.id);ids.add(x.id)}
  const legacy={};
  for(const x of R.filter(x=>x.lvl==='error')){
    if(x.id!=='err:unknown'){const c=ERR_CATS[x.cat];if(!c)E.push(x.id+': categoría inexistente');else if(!c[1].includes(x.sub))E.push(x.id+': subcategoría inexistente');
      if(!new RegExp('^err:'+x.cat+'/[a-z0-9-]+$').test(x.id))E.push(x.id+': el id no corresponde a su categoría')}
    (x.legacy||[]).forEach(t=>{if(legacy[t])E.push('etiqueta '+t+' en dos errores');legacy[t]=x.id});
    if(x.cat==='fon'&&(x.evidence||[]).some(e=>e==='tts'))E.push(x.id+': la fonética no se diagnostica con TTS');
    (x.evidence||[]).forEach(e=>{if(!['escrito','audio-humano'].includes(e))E.push(x.id+': evidencia no admitida '+e)})}
  Object.keys(tags||{}).forEach(t=>{if(!legacy[t])E.push('etiqueta de la 1.1.2 sin resolver: '+t)});
  return E}
function validateLessons(L,known){const E=[],has=id=>known.has(id);
  const ids=new Set();for(const l of L){if(ids.has(l.id))E.push('lección repetida: '+l.id);ids.add(l.id)}
  const ords=L.map(l=>l.order);if(new Set(ords).size!==ords.length||ords.some(o=>!Number.isInteger(o)))E.push('orden de lecciones ausente o repetido');
  for(const l of L){
    if(!(l.objectives||[]).length)E.push(l.id+': sin objetivos');
    (l.topics||[]).concat(l.prerequisites||[],l.exercises||[]).forEach(r=>{if(!has(r))E.push(l.id+': referencia inexistente '+r)});
    const bo=(l.blocks||[]).map(b=>b.order);if(new Set(bo).size!==bo.length||bo.some(o=>!Number.isInteger(o)))E.push(l.id+': orden de bloques ausente o repetido');
    {const K=Object.keys(BLOCK_TYPES),seq=(l.blocks||[]).slice().sort((x,y)=>x.order-y.order).map(b=>K.indexOf(b.type));   // F2: À comprendre → À mémoriser → Astuces → À pratiquer
     if(seq.some((v,i)=>i&&v<=seq[i-1]))E.push(l.id+': los bloques no siguen el orden À comprendre → À mémoriser → Astuces → À pratiquer')}
    for(const b of l.blocks||[]){if(!BLOCK_TYPES[b.type])E.push(l.id+': tipo de bloque no válido '+b.type);
      (b.items||[]).concat(b.tecnicas||[]).forEach(r=>{if(typeof r!=='string')E.push(l.id+': '+b.type+' contiene una copia, no una referencia');else if(!has(r))E.push(l.id+': '+b.type+' referencia inexistente '+r)})}
    ((l.printable||{}).blocks||[]).forEach(t=>{if(!(l.blocks||[]).some(b=>b.type===t))E.push(l.id+': bloque imprimible inexistente '+t)})}
  /* prerrequisitos circulares: grafo tema → prerrequisito (cada lección une sus temas con sus prerrequisitos) */
  const G={};for(const l of L)for(const t of l.topics||[])(G[t]=G[t]||[]).push(...(l.prerequisites||[]));
  const seen={},cyc=(n,path)=>{if(seen[n]===1)return path.concat(n);if(seen[n]===2)return null;seen[n]=1;for(const m of G[n]||[]){const c=cyc(m,path.concat(n));if(c)return c}seen[n]=2;return null};
  for(const n of Object.keys(G)){const c=cyc(n,[]);if(c){E.push('prerrequisitos circulares: '+c.join(' → '));break}}
  return E}
/* catálogo: ids únicos; identidad lingüística siempre correcta (nunca igual a una forma incorrecta); significados con identidad existente */
function validateCatalogLing(C){const E=[],by={};
  for(const x of C){if(by[x.id])E.push('id repetido: '+x.id);by[x.id]=x}
  const wrong=new Set(C.filter(x=>x.ctx&&x.ctx.incorrecta).map(x=>x.ctx.incorrecta.trim()));
  for(const x of C){
    if(x.lvl==='identidad'&&wrong.has(x.text))E.push(x.id+': una forma incorrecta no puede ser identidad lingüística');
    if(x.lvl==='significado'&&!(by[x.ling]&&by[x.ling].lvl==='identidad'))E.push(x.id+': identidad inexistente');
    if(x.lvl==='elemento'&&x.kind!=='conj'&&!(by[x.ling]&&by[x.ling].lvl==='identidad'))E.push(x.id+': elemento sin identidad lingüística');
    if(x.lvl==='elemento'&&x.kind==='voc'&&!(by[x.sense]&&by[x.sense].lvl==='significado'))E.push(x.id+': elemento sin significado');
    if(x.lvl==='elemento'&&x.kind==='rule'&&!(x.ctx&&x.ctx.rol==='correccion'&&x.ctx.incorrecta))E.push(x.id+': la forma incorrecta solo puede vivir como ejercicio de corrección')}
  return E}
