/* ============ motor de oraciones ============ */
function build(o){
  const v=V[o.verb],c=v.comps[o.ci]||v.comps[0],T=[],tn=o.tense;
  const add=(w,r,p,x)=>T.push(Object.assign({w,w0:w,r,p},x||{}));
  let conj,cp,ck;
  if(o.modal==='faut'){conj=tn==='cond'?'faudrait':'faut';cp=tn==='cond'?'fodré':'fo';ck='faut'}
  else if(tn==='imp'){const i=IMPI[o.pron];conj=v.imp[i];cp=v.ip[i];ck=o.verb}
  else{const m=o.modal?V[o.modal]:v,i=PI[o.pron];conj=m[tn][i];cp=m[tn==='pres'?'pp':'cp'][i];ck=o.modal||o.verb}
  const subj=o.modal==='faut'?'il':tn==='imp'?null:o.pron;
  const inv=o.q==='inv'&&subj;
  if(o.q==='ec')add('est-ce que','q','ésk');
  if(subj&&!inv)add(subj,'subj',PP[subj]);
  if(o.neg)add('ne','neg','në');
  if(inv){const t=/^(il|elle|on)$/.test(subj)&&/[ea]$/.test(conj);const suf=(t?'-t-':'-')+subj;add(conj+suf,'conj',cp+(t?' t':'')+' '+PP[subj],{base:conj,suf})}
  else add(conj,'conj',cp,{base:conj});
  if(o.neg)add('pas','neg','pa');
  if(o.modal)add(v.inf,'inf',v.p);
  const ng=o.neg&&c[3];add(ng?c[3]:c[0],'comp',ng?c[4]:c[2]);
  for(let i=0;i<T.length-1;i++){const a=T[i],b=T[i+1];if(/^(je|ne|est-ce que)$/.test(a.w)&&/^[aeiouyhéèêâ]/i.test(b.w)){a.w=a.w.slice(0,-1)+"'";a.el=true;a.p={je:'zh',ne:'n','est-ce que':'ésk'}[a.w0]}}
  const end=o.q?' ?':tn==='imp'?' !':'.';
  let s='';T.forEach(t=>{s+=t.w+(t.el?'':' ')});
  let pr='';T.forEach((t,i)=>{let p=t.p;const pv=T[i-1];if(pv&&pv.r==='subj'&&/^(nous|vous|ils|elles|on)$/.test(pv.w0)&&/^[aeiouéèêõãẽöü]/.test(p))p=(pv.w0==='on'?'n':'z')+p;pr+=p+(t.el?'':' ')});
  return{o,T,fr:cap(s.trim())+end,conj,ck,end,pron:pr.trim(),es:esOf(o),comp:c};
}
function esOf(o){
  const v=V[o.verb],c=v.comps[o.ci]||v.comps[0],cmp=c[1],out=[];
  const wrap=s=>o.q?'¿'+cap(s)+'?':o.tense==='imp'?'¡'+cap(s)+'!':cap(s)+'.';
  if(o.modal==='faut'){
    out.push((o.neg?(o.tense==='cond'?'no se debería':'no se debe'):(o.tense==='cond'?'habría que':'hay que'))+' '+v.es+' '+cmp);
    if(o.neg)out.push((o.tense==='cond'?'no habría que':'no hay que')+' '+v.es+' '+cmp);
  }else if(o.tense==='imp'){
    const i=IMPI[o.pron];out.push((o.neg?'no '+v.esN[i]:v.esI[i])+' '+cmp);
    if(o.pron==='vous')out.push((o.neg?'no ':'')+v.esU[1]+' '+cmp,(o.neg?'no ':'')+v.esU[0]+' '+cmp);
  }else{
    const mk=(i,sj)=>{const f=o.tense==='pres'?'esP':'esCo';const vv=o.modal?V[o.modal][f][i]+' '+v.es:v[f][i];return[sj,o.neg?'no':'',vv,cmp].filter(Boolean).join(' ')};
    out.push(mk(ESI[o.pron],ESS[o.pron]));
    if(o.pron==='vous')out.push(mk(5,'ustedes'),mk(2,'usted'));
  }
  return out.map(wrap);
}
const esShow=b=>b.o.pron==='vous'&&b.es.length>2?b.es[0]+' / '+b.es[2]:b.es[0];
function frAlts(o,wide){
  const L=[build(o).fr];
  if(o.q){['ec','int','inv'].forEach(q=>{if(q!==o.q&&!(q==='inv'&&o.pron==='je'&&o.modal!=='faut'))L.push(build({...o,q}).fr)})}
  if(wide&&o.pron==='nous'&&o.tense!=='imp'&&o.modal!=='faut')frAlts({...o,pron:'on'}).forEach(s=>L.push(s));
  return L;
}
function fixO(o){
  const v=V[o.verb];
  if(o.tense==='imp'){if(v.noimp)o.tense='pres';else{o.modal='';o.q=null;if(!(o.pron in IMPI))o.pron='tu'}}
  if(o.verb==='vouloir'&&o.modal&&o.modal!=='faut')o.modal='';
  if(o.q==='inv'&&o.pron==='je'&&o.modal!=='faut')o.q='ec';
  if(!v.comps[o.ci])o.ci=0;
  return o;
}
function tokHtml(b){
  const o=b.o,base=build({verb:o.verb,ci:o.ci,pron:'je',modal:'',tense:'pres',neg:false,q:null});
  const bcomp=base.T[base.T.length-1].w0;
  const parts=b.T.map((t,i)=>{
    let w=i===0?cap(t.w):t.w,ch=false,inner;
    if(t.r==='q'||t.r==='neg'||t.r==='inf')ch=true;
    else if(t.r==='subj')ch=t.w0!=='je';
    else if(t.r==='comp')ch=t.w0!==bcomp;
    if(t.r==='conj'){
      const changed=t.base!==base.conj;
      let bw=i===0?cap(t.base):t.base;
      inner=formHtml(bw,b.ck,o.tense,changed)+(t.suf?'<b>'+esc(t.suf)+'</b>':'');
      return '<span class="tk">'+inner+'</span>'+(t.el?'':' ');
    }
    return '<span class="tk'+(ch?' chg':'')+'">'+esc(w)+'</span>'+(t.el?'':' ');
  }).join('').trim();
  return parts+'<span class="tk'+(o.q||o.tense==='imp'?' chg end':'')+'">'+esc(b.end)+'</span>';
}
