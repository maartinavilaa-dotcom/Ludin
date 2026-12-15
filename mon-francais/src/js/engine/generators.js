/* ============ generadores de ejercicios ============ */
function errW(k){const s=st.stats.verbs[k];return s&&s.n?1+4*(1-s.ok/s.n):1}
function wpick(arr,wf){const ws=arr.map(wf);let s=ws.reduce((a,b)=>a+b,0)*Math.random();for(let i=0;i<arr.length;i++){s-=ws[i];if(s<=0)return arr[i]}return arr[arr.length-1]}
const DIFF=['modal','cond','neg','q','on'];
function autoFocus(){const tg=Object.entries(st.stats.tags).filter(([k])=>TAGS[k]&&TAGS[k][2]!=='all'&&TAGS[k][2]!=='qword');if(tg.length&&Math.random()<.7)return TAGS[wpick(tg,x=>x[1])[0]][2];return Math.random()<.75?pick(DIFF):null}
function randO(f){
  if(f==='auto')f=autoFocus();if(f==='all'||f==='qword')f=null;
  const o={verb:wpick(VERBS,errW),pron:pick(PRS),modal:'',tense:'pres',neg:false,q:null,ci:0};const r=Math.random();
  o.tense=f==='cond'?(Math.random()<.6?'cond':'pres'):f==='imp'?'imp':f==='pres'?'pres':(r<.48?'pres':r<.85?'cond':'imp');
  if(f==='modal'||(f==='cond'&&Math.random()<.7)||(!f&&Math.random()<.5)||(f==='on'&&Math.random()<.5))o.modal=wpick(['pouvoir','vouloir','devoir'],errW);
  if(f==='faut'){o.modal='faut';if(o.tense==='imp')o.tense='pres'}
  if(f==='neg'||(f!=='q'&&f!=='neg'&&Math.random()<.33))o.neg=true;
  if(f==='q'||(!['neg','imp','q'].includes(f)&&Math.random()<.28))o.q=Math.random()<.7?'ec':Math.random()<.5?'int':'inv';
  if(f==='on')o.pron='on';
  if(f==='etre-avoir'){o.verb=pick(['etre','avoir']);o.modal=Math.random()<.3?pick(['pouvoir','devoir']):''}
  if(f==='cer-ger'){o.verb=pick(['manger','commencer']);o.pron=Math.random()<.65?'nous':pick(PRS);o.modal='';o.tense='pres'}
  if(o.tense==='imp'){if(V[o.verb].noimp||o.verb==='etre'||o.verb==='habiter')o.verb=pick(['parler','manger','aller','prendre','venir','finir','faire','commencer']);o.pron=pick(['tu','nous','vous']);o.modal='';o.q=null}
  if(o.verb==='vouloir')o.modal='';
  o.ci=rint(V[o.verb].comps.length);
  return fixO(o);
}
function topicsOf(o,extra){const t=[o.tense==='pres'?'t08':o.tense==='cond'?'t09':'t10'];if(o.modal&&o.modal!=='faut')t.push('t11');if(o.modal==='faut')t.push('t16','t17');if(o.neg)t.push('t12');if(o.q)t.push('t13');if(o.verb==='etre'||o.verb==='avoir')t.push('t02');if((o.verb==='manger'||o.verb==='commencer')&&o.pron==='nous'&&!o.modal)t.push('t07');if(o.pron==='on')t.push('t01');if(extra)t.push(...extra);return[...new Set(t)]}
const mk=(o,b,x)=>Object.assign({o,verb:b.ck==='faut'?null:b.ck,topics:topicsOf(o),tags:[]},x);
const TRH={cond:'Cambia solo el verbo conjugado: raíz con r + -ais, -ait, -ions, -iez, -aient.',pres:'Quita la r del condicional y usa la terminación del presente.',neg:'ne antes del verbo conjugado, pas justo después. ¿Hay un / une / du / de la? → de.',aff:'Quita ne… pas. Si había de, vuelve el artículo original.',q:'Est-ce que + la misma oración + ?',decl:'Quita est-ce que (o deshaz la inversión) y termina con punto.',mod:'Conjuga el modal y deja el otro verbo en infinitivo, sin de.',pron:'Cambia el sujeto y adapta la terminación del verbo.',imp:'Quita el sujeto. Con tu, los verbos en -er pierden la s.'};
function genTransform(f){
  for(let k=0;k<40;k++){
    const o=randO(f),opts=[];
    if(o.tense==='pres')opts.push(['cond',3]);if(o.tense==='cond')opts.push(['pres',2]);
    if(!o.neg)opts.push(['neg',f==='neg'?6:3]);else opts.push(['aff',1]);
    if(o.tense!=='imp'&&!o.q)opts.push(['q',f==='q'?6:2]);if(o.q)opts.push(['decl',1]);
    if(!o.modal&&o.tense!=='imp'&&o.verb!=='vouloir')opts.push(['mod',f==='modal'?6:3]);
    if(o.tense!=='imp'&&o.modal!=='faut')opts.push(['pron',f==='on'?6:2]);
    if(o.tense==='pres'&&!o.modal&&!o.q&&o.pron in IMPI&&!V[o.verb].noimp)opts.push(['imp',f==='imp'?8:1]);
    if(f==='cond'){const c=opts.find(x=>x[0]==='cond'||x[0]==='pres');if(c)c[1]=8}
    if(!opts.length)continue;
    const tr=wpick(opts,x=>x[1])[0],o2={...o};let iF,iE;
    if(tr==='cond'){o2.tense='cond';iF='Mettez la phrase au conditionnel.';iE='Pon la oración en condicional.'}
    if(tr==='pres'){o2.tense='pres';iF='Mettez la phrase au présent.';iE='Pon la oración en presente.'}
    if(tr==='neg'){o2.neg=true;iF='Mettez la phrase à la forme négative.';iE='Pon la oración en negativo.'}
    if(tr==='aff'){o2.neg=false;iF='Mettez la phrase à la forme affirmative.';iE='Pon la oración en afirmativo.'}
    if(tr==='q'){o2.q='ec';iF='Transformez la phrase en question avec « est-ce que ».';iE='Convierte la oración en pregunta con est-ce que.'}
    if(tr==='decl'){o2.q=null;iF='Transformez la question en phrase déclarative.';iE='Convierte la pregunta en oración declarativa.'}
    if(tr==='mod'){o2.modal=wpick(['pouvoir','vouloir','devoir'],errW);iF='Ajoutez le verbe « '+o2.modal+' » (même temps, même personne).';iE='Añade el verbo '+o2.modal+' (mismo tiempo y persona).'}
    if(tr==='pron'){o2.pron=f==='on'?'on':pick(PRS.filter(p=>p!==o.pron&&(p!=='je'||o.q!=='inv')));iF='Remplacez le sujet par « '+o2.pron+' ».';iE='Cambia el sujeto por '+o2.pron+'.'}
    if(tr==='imp'){o2.tense='imp';iF="Mettez la phrase à l'impératif.";iE='Pon la oración en imperativo.'}
    fixO(o2);const b1=build(o),b2=build(o2);if(b1.fr===b2.fr)continue;
    const acc=tr==='q'?frAlts(o2):[b2.fr];
    return mk(o2,b2,{mode:'transform',kind:'in',isFr:true,iFr:iF,iEs:iE,show:esc(b1.fr),showCls:'fr',tr:esShow(b1),say:b1.fr,pron:b1.pron,hint:TRH[tr]+(tr==='q'?'':''),ans:b2.fr,acc,trKind:tr});
  }
}
function genConj(f){
  let o=randO(f);if(o.modal==='faut')o.modal=pick(['pouvoir','devoir']);if(o.q==='inv')o.q='ec';if(o.verb==='vouloir'&&o.modal)o.modal='';fixO(o);
  const b=build(o),ckn=V[b.ck].inf;
  const parts=b.T.map((t,i)=>{const nx=b.T[i+1];if(t.r==='conj')return{h:'<span class="chg">____</span> <span class="mut">('+esc(ckn)+')</span>',sp:1};if(nx&&nx.r==='conj'&&t.el)return{h:esc(t.w0),sp:1};return{h:esc(t.w),sp:!t.el}});
  let h='';parts.forEach((p,i)=>{h+=(i===0?p.h.replace(/^(.)/,m=>m.toUpperCase()):p.h)+(p.sp?' ':'')});h=h.trim()+esc(b.end);
  const neV=o.neg&&/^[aeiouyhé]/.test(b.conj);
  let hint='Mira el sujeto ('+(o.tense==='imp'?o.pron+', sin pronombre':o.pron)+') y el tiempo ('+TES[o.tense]+').';
  if(o.tense==='cond')hint+=' Recuerda la r: -rais, -rait, -rions, -riez, -raient.';
  if(STEMS[b.ck])hint+=' Raíces de '+b.ck+': '+STEMS[b.ck][o.tense==='cond'?'cond':'pres']+'.';
  if(o.pron==='on')hint+=' on se conjuga como il.';
  return mk(o,b,{mode:'conj',kind:'in',isConj:true,iFr:'Conjuguez le verbe '+ckn+' '+TFR[o.tense]+(o.tense==='imp'?' ('+o.pron+')':'')+'.',iEs:'Conjuga el verbo '+ckn+' en '+TES[o.tense]+(o.tense==='imp'?' ('+o.pron+')':'')+'.',show:h,showCls:'fr',tr:esShow(b),say:b.fr,sayLbl:'Escuchar (revela la respuesta)',pron:null,hint,ans:b.conj,acc:[b.conj].concat(neV?["n'"+b.conj]:[]),topics:topicsOf(o,['t06'])});
}
function checkConj(user,it){
  let u=nrm(user).replace(/[?!.]/g,'').trim();if(!u)return{empty:1};
  if(it.acc.some(a=>nrm(a)===u))return{ok:1,good:['<span class=fr>'+it.ans+'</span> con '+(it.o.pron)+' en '+TES[it.o.tense]]};
  if(it.acc.some(a=>na(nrm(a))===na(u)))return{ok:0,mid:1,good:['Forma correcta'],bad:[{m:'Solo fallan los acentos o la cedilla.',tag:'accent'}]};
  const F=formsOf(it.o.modal&&it.o.modal!=='faut'?it.o.modal:it.o.verb),d=F.find(f=>f.w===u),o=it.o,bad=[];let conf=null;
  if(o.tense==='imp'&&u===it.ans+'s')bad.push({m:'Imperativo con tu: los verbos en -er (y aller) pierden la s.',tag:'imp'});
  else if(d&&d.tn!==o.tense){bad.push({m:'<span class=fr>'+u+'</span> es '+TES[d.tn]+'; se pide '+TES[o.tense]+': <span class=fr>'+it.ans+'</span>.',tag:'pres-cond'});conf=u+' → '+it.ans}
  else if(d){const on=o.pron==='on'&&d.i===3;bad.push({m:'<span class=fr>'+u+'</span> corresponde a '+PERS[d.i]+'; con '+o.pron+' es <span class=fr>'+it.ans+'</span>.'+(on?' on se conjuga como il.':''),tag:on?'on':'conj'});conf=u+' → '+it.ans}
  else if(o.tense==='cond'&&u===futOf(it.ans))bad.push({m:'<span class=fr>'+u+'</span> es futuro simple; el condicional es <span class=fr>'+it.ans+'</span> (-ais, -ait, -ions, -iez, -aient).',tag:'pres-cond'});
  else if((o.verb==='manger'||o.verb==='commencer')&&o.pron==='nous')bad.push({m:'Verbos en -ger / -cer con nous: mangeons, commençons.',tag:'cer-ger'});
  else bad.push({m:'La forma correcta es <span class=fr>'+it.ans+'</span>.',tag:'conj'});
  return{ok:0,good:[],bad,conf};
}
function genRecog(f){
  const o=randO(f==='q'||f==='neg'?f:f);if(o.neg&&o.q)o.neg=Math.random()<.5,o.q=o.neg?null:o.q;const b=build(o);
  return mk(o,b,{mode:'recog',kind:'recog',iFr:'Identifiez le temps (ou le mode) et la forme de la phrase.',iEs:'Identifica el tiempo o modo y la forma de la oración.',show:esc(b.fr),showCls:'fr',tr:esShow(b),say:b.fr,pron:b.pron,hint:'-rais, -rait, -rions… → condicional. Sin sujeto → imperativo. ne… pas → negativa. ? → interrogativa.',ans:{t:o.tense,f:o.q?'q':o.neg?'n':'a'}});
}
function genTranslate(f){
  const o=randO(f),b=build(o);
  if(Math.random()<.5)return mk(o,b,{mode:'translate',kind:'in',isFr:true,iFr:'Traduisez la phrase en français.',iEs:'Traduce la oración al francés.',show:esc(esShow(b)),showCls:'es',tr:null,say:null,pron:null,hint:'Verbo: '+V[o.verb].inf+' ('+V[o.verb].es+')'+(o.modal&&o.modal!=='faut'?' + '+o.modal:'')+' · '+TES[o.tense]+(o.q?' · pregunta':'')+(o.neg?' · negativa':''),ans:b.fr,acc:frAlts(o,true)});
  return mk(o,b,{mode:'translate',kind:'in',isEs:true,iFr:'Traduisez la phrase en espagnol.',iEs:'Traduce la oración al español.',show:esc(b.fr),showCls:'fr',tr:null,say:b.fr,pron:b.pron,hint:'Tiempo: '+TES[o.tense]+(o.modal&&o.modal!=='faut'?' · '+o.modal+' = '+V[o.modal].es:'')+'. '+V[o.verb].inf+' = '+V[o.verb].es+'.',ans:b.es[0],acc:b.es,tags:['trad']});
}
const FIXH={'modal-de':'Mira lo que hay entre el modal y el infinitivo.','conj':'Revisa la terminación del verbo conjugado según el sujeto.','on':'¿Cómo se conjuga on?','neg-place':'Revisa dónde están ne y pas.','neg-de':'¿Qué pasa con un / une / du en negativo?','elision':'Mira las palabras delante de una vocal.','ec':'Est-ce que no se mezcla con la inversión.','imp':'Imperativo con tu: ¿lleva s?','inf':'¿Qué forma lleva el segundo verbo?'};
function genFix(f){
  for(let k=0;k<50;k++){
    const o=randO(f),b=build(o),T=b.T.map(t=>({...t})),c=b.comp,ops=[];
    if(o.modal&&o.modal!=='faut')ops.push('modal-de','inf');
    if(o.tense!=='imp'&&o.modal!=='faut')ops.push(o.pron==='on'?'on':'conj');
    if(o.neg)ops.push('neg-place');if(o.neg&&c[3])ops.push('neg-de');
    if(T.some(t=>t.el))ops.push('elision');if(o.q==='ec'&&o.tense!=='imp')ops.push('ec');
    if(o.tense==='imp'&&o.pron==='tu'&&(V[o.verb].g===1||o.verb==='aller'))ops.push('imp','imp');
    if(!ops.length)continue;
    const tw=f&&f!=='auto'&&f!=='all'?ops.filter(x=>TAGS[x][2]===f):[];const er=tw.length?pick(tw):wpick(ops,x=>1+(st.stats.tags[x]||0));
    const ic=T.findIndex(t=>t.r==='conj'),pr=PI[o.pron];
    if(er==='modal-de')T.splice(ic+(o.neg?2:1),0,{w:/^[aeiouyhé]/.test(V[o.verb].inf)?"d'":'de',el:/^[aeiouyhé]/.test(V[o.verb].inf)});
    if(er==='inf'){const ii=T.findIndex(t=>t.r==='inf');T[ii].w=V[o.verb].pres[pr]}
    if(er==='conj'||er==='on'){const fs=V[b.ck][o.tense];const alt=er==='on'?fs[3]:pick(fs.filter(x=>x!==b.conj));if(!alt)continue;T[ic].w=T[ic].suf?alt+T[ic].suf:alt;
      const ie=T.findIndex(t=>t.el&&(t.w0==='je'||t.w0==='ne'));if(ie>=0&&ie===ic-1&&!/^[aeiouyhé]/.test(alt)){T[ie].w=T[ie].w0;T[ie].el=false}}
    if(er==='neg-place'){const ip=T.findIndex(t=>t.w==='pas');if(o.modal&&Math.random()<.6){const p=T.splice(ip,1)[0];const ii=T.findIndex(t=>t.r==='inf');T.splice(ii+1,0,p)}else{const ine=T.findIndex(t=>t.w0==='ne');T.splice(ine,1)}}
    if(er==='neg-de'){T[T.length-1].w=c[0]}
    if(er==='elision'){const e=T.filter(t=>t.el);const t=pick(e);t.w=t.w0;t.el=false}
    if(er==='ec'){const is=T.findIndex(t=>t.r==='subj');if(is<0)continue;const s=T.splice(is,1)[0];const ic2=T.findIndex(t=>t.r==='conj');T[ic2].w=T[ic2].w+'-'+s.w0;T[0].w='est-ce que';T[0].el=false}
    if(er==='imp'){T[ic].w=T[ic].w+'s'}
    let s='';T.forEach(t=>{s+=t.w+(t.el?'':' ')});const wrong=cap(s.trim())+b.end;
    if(nrm(wrong)===nrm(b.fr))continue;
    return mk(o,b,{mode:'fix',kind:'in',isFr:true,errTag:er,iFr:'Cette phrase contient une erreur. Écrivez la phrase correcte.',iEs:'Esta oración tiene un error. Escríbela corregida.',show:esc(wrong),showCls:'fr chg-src',tr:esShow(b),say:null,pron:null,hint:FIXH[er],ans:b.fr,acc:o.q?frAlts(o):[b.fr],prefill:wrong,tags:[er]});
  }
}
const QW=[["Où est-ce que tu habites ?","¿Dónde vives?"],["Quand est-ce que le cours commence ?","¿Cuándo empieza la clase?"],["Pourquoi est-ce que tu apprends le français ?","¿Por qué aprendes francés?"],["Comment est-ce que tu vas à l'école ?","¿Cómo vas a la escuela?"],["Qu'est-ce que tu veux manger ?","¿Qué quieres comer?"],["Quelle heure est-il ?","¿Qué hora es?"],["Combien de frères est-ce que tu as ?","¿Cuántos hermanos tienes?"],["Qui est ton professeur ?","¿Quién es tu profesor?"]];
function genOrder(f){
  let fr,es,o=null,b=null;
  if(f==='qword'||Math.random()<.18){const q=pick(QW);fr=q[0];es=q[1]}else{o=randO(f);b=build(o);fr=b.fr;es=esShow(b)}
  const m=fr.match(/^(.*?)\s*([.?!])$/);const body=m[1],end=m[2];const ws=body.split(' ');
  let sh=shuffle(ws);for(let k=0;k<8&&sh.join(' ')===body;k++)sh=shuffle(ws);
  const base={mode:'order',kind:'order',iFr:"Mettez les mots dans l'ordre.",iEs:'Ordena las palabras para formar la oración.',show:'',showCls:'fr',tr:es,say:fr,sayLbl:'Escuchar (revela la respuesta)',pron:null,hint:'Empieza por: '+ws[0],ans:fr,acc:[fr],chips:sh,end:end==='.'?'.':' '+end};
  if(o)return mk(o,b,{...base,isFr:true});
  return Object.assign(base,{o:null,topics:['t14'],tags:['qword'],verb:null});
}
const GENS={recog:genRecog,conj:genConj,transform:genTransform,translate:genTranslate,fix:genFix,order:genOrder};
function genItem(mode,f){const m=mode==='mix'?pick(['recog','conj','transform','transform','translate','fix','order']):mode;return GENS[m](f)||genTransform(f)}
