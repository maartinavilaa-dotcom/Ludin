const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
const __path=require('path');const __APP=fileUrl(__path.resolve(__dirname,'..','index.html'));const __OUT=require('os').tmpdir();
const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();const p=await b.newPage();
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
await p.goto(__APP+'');
await p.waitForTimeout(500);
const r=await p.evaluate(()=>{
 const M=window.__mf,out={bad:[],samples:[],undef:[]};
 const modes=['recog','conj','transform','translate','fix','order'];
 const foci=['auto','all','modal','cond','neg','q','qword','on','imp','faut','etre-avoir','cer-ger'];
 for(let k=0;k<4000;k++){
  const m=modes[k%6],f=foci[k%12];let it;
  try{it=M.GENS[m](f)}catch(e){out.bad.push('GEN '+m+' '+f+' '+e.message);continue}
  if(!it){out.bad.push('NULL '+m+' '+f);continue}
  const s=JSON.stringify(it);if(/undefined|NaN/.test(s))out.undef.push(m+' '+s.slice(0,300));
  try{
   if(it.kind==='in'){let r=it.isConj?M.checkConj(it.ans,it):it.isEs?M.checkEs(it.ans,it):M.checkText(it.ans,it);if(!r.ok)out.bad.push('SELFFAIL '+m+' '+it.ans);
     if(it.mode==='fix'){const r2=M.checkText(strip(it.show),it);if(r2.ok)out.bad.push('FIXOK '+it.show);}}
  }catch(e){out.bad.push('CHK '+m+' '+e.message)}
  if(k<0)out.samples.push(m+' | '+it.iEs+' | '+(it.show||'').replace(/<[^>]+>/g,'')+' => '+(typeof it.ans==='object'?JSON.stringify(it.ans):it.ans)+(it.tr?' | '+it.tr:'')+(it.pron?' | '+it.pron:''));
 }
 function strip(h){const d=document.createElement('div');d.innerHTML=h;return d.textContent}
 // all combos build
 const PR=['je','tu','il','elle','on','nous','vous','ils','elles'];const set=new Set();
 for(const v of Object.keys(M.V)){if(M.V[v].modal)continue;for(const pr of PR)for(const md of ['','pouvoir','vouloir','devoir','faut'])for(const t of ['pres','cond','imp'])for(const n of [0,1])for(const q of [null,'ec','int','inv'])for(let ci=0;ci<M.V[v].comps.length;ci++){
   const o=M.fixO({verb:v,pron:pr,modal:md,tense:t,neg:!!n,q,ci});
   try{const b=M.build(o);const s=JSON.stringify([b.fr,b.pron,b.es]);if(/undefined|NaN/.test(s))out.undef.push('BUILD '+JSON.stringify(o)+s)}catch(e){out.bad.push('BUILD '+JSON.stringify(o)+e.message)}}}
 return out;
});
console.log('errors',errs);console.log('bad',r.bad.length,r.bad.slice(0,30));console.log('undef',r.undef.length,r.undef.slice(0,10));
console.log(r.samples.join('\n'));
await b.close();})();
