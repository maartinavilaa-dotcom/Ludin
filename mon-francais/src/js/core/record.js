/* ============ registro ============ */
function record(it,ok,tags,conf){
  const S=st.stats;S.n++;if(ok)S.ok++;
  (it.topics||[]).forEach(t=>{const x=S.topics[t]||(S.topics[t]={ok:0,n:0});x.n++;if(ok)x.ok++});
  if(it.verb){const x=S.verbs[it.verb]||(S.verbs[it.verb]={ok:0,n:0});x.n++;if(ok)x.ok++}
  if(!ok)(tags||[]).forEach(g=>{S.tags[g]=(S.tags[g]||0)+1});
  if(conf&&!ok){S.conf=S.conf||{};S.conf[conf]=(S.conf[conf]||0)+1}
  st.hist.unshift({d:Date.now(),m:it.mode,q:strip(it.show||it.ans).replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&').slice(0,90),ok:!!ok});
  if(st.hist.length>150)st.hist.length=150;save();
}
