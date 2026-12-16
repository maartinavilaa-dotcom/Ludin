/* ============ navegación ============ */
function route(){
  const h=(location.hash||'#hoy').slice(1);navSync(h);   // F2: 5 grupos (Aujourd'hui · Parcours · Bibliothèque · Pratique · Progression); las rutas de la 1.1.2 se conservan
  if(h.startsWith('tema-'))renderTopic(h.slice(5));
  else if(h==='temario')renderTemario();
  else if(h==='practica')renderPractice();
  else if(h==='progreso')renderProgress();
  else if(h==='futuro')renderFuture();
  else if(h==='labo')renderLab();
  else if(h==='clases')renderClases();
  else if(h==='lec-fppc')renderLesson();
  else if(h.startsWith('biblio'))renderBiblio(h.slice(7));
  else{if(h!=='hoy')navSync('hoy');renderHoy()}
  viewEnter();
}
function goPractice(f,mode){P.focus=f||'auto';P.mode=mode||(['recog','conj','transform','translate','fix','order','mix'].includes(P.mode)?P.mode:'transform');P.init=true;P.cont=true;if(location.hash==='#practica')renderPractice();else location.hash='practica';window.scrollTo(0,0)}
window.addEventListener('hashchange',()=>{route();window.scrollTo(0,0)});
document.addEventListener('click',e=>{
  const sy=e.target.closest('[data-say]');if(sy&&!e.target.closest('.ex')){speak(sy.dataset.say);return}
  if(e.target.closest('.lab .ctl,.lab .strip')){if(e.target.id==='lreset'){lab={pron:'je',verb:lab.verb,modal:'',tense:'pres',neg:false,q:false,qt:'ec',ci:lab.ci};return labUpd()}if(e.target.id==='lpract'){const o=labO();return goPractice(o.modal==='faut'?'faut':o.tense==='imp'?'imp':o.tense==='cond'?'cond':o.modal?'modal':o.q?'q':o.neg?'neg':o.pron==='on'?'on':'auto','transform')}return labClick(e)}
  const pr=e.target.closest('[data-practice]');if(pr)return goPractice(pr.dataset.practice);
  const gm=e.target.closest('[data-gomode]');if(gm)return goPractice('auto',gm.dataset.gomode);
  const tl=e.target.closest('[data-tolab]');if(tl){const t=TBY[tl.dataset.tolab];lab=Object.assign({pron:'je',verb:'parler',modal:'',tense:'pres',neg:false,q:false,qt:'ec',ci:0},t.lab);if(t.lab.q){lab.q=true;lab.qt=t.lab.q}st.prefs.lab=labOut(lab);save();location.hash='labo';return}
  const tf=e.target.closest('[data-tf]');if(tf){tFilter=tf.dataset.tf;return renderTemario()}
  const md=e.target.closest('[data-mode]');if(md){P.mode=md.dataset.mode;P.init=true;P.cont=true;if(P.mode==='exam')EX=null;return renderPractice()}   // B-12: cambiar de modo no pone el contador a cero
  const fc=e.target.closest('[data-focus]');if(fc){P.focus=fc.dataset.focus;P.cont=true;$$('[data-focus]').forEach(b=>b.setAttribute('aria-pressed',b===fc));return nextItem()}
  if(e.target.id==='pend')return endSession();
  if(['prestart','prev','prev2','pcont'].includes(e.target.id))return pracAct(e.target.id);
  const rb=e.target.closest('[data-run]');if(rb)return runAct(rb.dataset.rk,rb.dataset.run);
  if(e.target.id==='exagain'){EX=null;return renderExam()}
  const sc=e.target.closest('[data-sc]');if(sc){CV={si:+sc.dataset.sc,step:0,log:[]};return renderConv()}
  if(e.target.id==='csend')return convSend();
  if(e.target.id==='cmic')return micClick();
  const cx=e.target.closest('#pbox [data-x]');
  if(cx&&!e.target.closest('.ex')){const a=cx.dataset.x;if(a==='ctr'||a==='cmod')return $(`[data-r=${a}]`).classList.toggle('hide');if(a==='cflip'){CD.shown=true;return renderCards()}if(a==='cph')return $('[data-r=cph]').classList.toggle('hide');if(a==='cmore'){CD.q=shuffle(deck().filter(c=>(CD.filter==='all'||c.k===CD.filter))).slice(0,15);CD.cur=null;return renderCards()}}
  if(e.target.closest('[data-csay]')&&CD.cur){const c=CD.cur;speak(c.k==='voc'?c.f:c.b);return}
  const rt=e.target.closest('[data-rate]');if(rt)return rateCard(+rt.dataset.rate);
  const cf=e.target.closest('[data-cf]');if(cf){CD={...CD,filter:cf.dataset.cf,q:[],cur:null,shown:false};return renderCards()}
  const cd=e.target.closest('[data-cdir]');if(cd){CD.dir=cd.dataset.cdir;CD.shown=false;return renderCards()}
  if(e.target.id==='copysum'){const t=$('#sumtxt').textContent;navigator.clipboard.writeText(t).then(()=>toast('Resumen copiado.'),()=>{const r=document.createRange();r.selectNodeContents($('#sumtxt'));const s=getSelection();s.removeAllRanges();s.addRange(r);toast('Texto seleccionado: cópialo con Ctrl+C / Cmd+C.')});return}
  if(e.target.id==='bkfile'){exportFile();return}
  if(e.target.id==='bkv1'){exportV1();return}
  if(e.target.id==='bkcopy'){navigator.clipboard.writeText(JSON.stringify(st)).then(()=>toast('Copia de seguridad copiada.'),()=>{$('#bkin').value=JSON.stringify(st);$('#bkin').select();toast('Copia el texto seleccionado.')});return}
  if(e.target.id==='bkload'){bkRestore($('#bkin').value);return}
  if(e.target.id==='bkundo'){let t=null;try{t=localStorage.getItem(PRE_KEY)}catch(err){}if(t)bkRestore(t,'deshacer');return}
  {const pr=e.target.closest('[data-prer]');if(pr){let t=null;try{t=localStorage.getItem(PRE_ALL[+pr.dataset.prer])}catch(err){}if(t)bkRestore(t,'copia automática');return}
   const pd=e.target.closest('[data-pred]');if(pd){let t=null;try{t=localStorage.getItem(PRE_ALL[+pd.dataset.pred])}catch(err){}if(t)saveText(t,'mon-francais-copia-automatica-'+localDate(new Date())+'.json');return}}
  if(e.target.id==='bkbad'){qDownloadCurrent();return}   // D3: el original en cuarentena (o el más reciente de la lista)
  if(e.target.id==='rsask'){$('#rsconf').classList.remove('hide');return}
  if(e.target.id==='rsno'){$('#rsconf').classList.add('hide');return}
  if(e.target.id==='rsyes'){const fin=x=>{BK={open:true,ok:x.ok,errs:x.ok?[]:(x.errs||[]),msg:x.ok?'Estadísticas reiniciadas. Se conservaron los estados de los temas y tus preferencias. Antes se guardó una copia completa: puedes recuperarla con «Deshacer la última operación».':x.msg};try{renderProgress()}catch(err){}toast(x.ok?'Estadísticas reiniciadas (copia guardada).':x.msg)},x=resetStats();if(x&&x.then)x.then(fin);else fin(x);return}
  const sp=e.target.closest('#speed [data-s]');if(sp){st.prefs.slow=sp.dataset.s==='s';save();updSpeed();return}
  const sr=e.target.closest('#sres button');if(sr){$('#sres').hidden=true;$('#q').value='';if(sr.dataset.lab){lab={...lab,verb:sr.dataset.lab,modal:sr.dataset.lab==='vouloir'?'':lab.modal,ci:0};if(V[sr.dataset.lab].modal){lab.modal=sr.dataset.lab;lab.verb='parler'}st.prefs.lab=lab;save();if(location.hash==='#labo'||!location.hash)renderLab();else location.hash='labo'}else location.hash=sr.dataset.h.slice(1);return}
  if(!e.target.closest('.srch'))$('#sres').hidden=true;
});
document.addEventListener('change',e=>{
  const s=e.target.closest('select[data-st]');if(s){st.status[s.dataset.st]=s.value;s.dataset.v=s.value;save();toast('Estado actualizado: '+STS.find(x=>x[0]===s.value)[1]+'.');if(location.hash==='#temario')renderTemario();return}   // etiquetas del eje declarado (D9)
  const f=e.target.closest('select[data-fst]');if(f){st.future[f.dataset.fst]=f.value;f.dataset.v=f.value;save();return}
});
$('#q').addEventListener('input',e=>{const R=search(e.target.value),b=$('#sres');if(!e.target.value.trim()){b.hidden=true;return}b.innerHTML=R.length?R.map(r=>`<button ${r.lab?`data-lab="${r.lab}"`:`data-h="${esc(r.h)}"`}>${esc(r.t)}<small>${esc(r.s)}</small></button>`).join(''):'<p class="mut" style="padding:8px;margin:0">Sin resultados. Prueba con «pouvoir», «négation» o «de».</p>';b.hidden=false});
$('#q').addEventListener('keydown',e=>{if(e.key==='Escape'){$('#sres').hidden=true}if(e.key==='Enter'){const f=$('#sres button');if(f)f.click()}});
function updSpeed(){$$('#speed [data-s]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.s==='s')===!!st.prefs.slow));applyUi()}   // F2: también la apariencia (tras restaurar o sincronizar)
updSpeed();route();
