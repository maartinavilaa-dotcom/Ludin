const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
const __path=require('path');const __APP=fileUrl(__path.resolve(__dirname,'..','index.html'));const __OUT=require('os').tmpdir();
const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
await p.goto(__APP+'#labo');   // F2: la portada es Aujourd’hui; el laboratorio está en Pratique › Laboratorio
await p.waitForTimeout(400);
const d=await p.evaluate(()=>{const M=window.__mf;const T=(o,u)=>{const b=M.build(o);const it={o,ans:b.fr,acc:[b.fr],isFr:true};const r=M.checkText(u,it);return u+' -> '+(r.ok?'OK':'NO')+(r.warn?' [warn]':'')+' | '+(r.good||[]).join('; ').replace(/<[^>]+>/g,'')+' || '+(r.bad||[]).map(x=>x.tag+': '+x.m.replace(/<[^>]+>/g,'')).join('; ')};
 const o={verb:'parler',pron:'je',modal:'pouvoir',tense:'pres',neg:false,q:null,ci:0};
 return [T(o,'Je peux de parler français.'),T(o,'Je peut parler français.'),T(o,'je peux parler francais'),T(o,'Je peux parler français'),T({...o,neg:true},'Je ne peux parler pas français.'),T({...o,tense:'cond'},'Je peux parler français.'),T({...o,pron:'on'},'On pouvons parler français.'),
 T({verb:'manger',pron:'je',modal:'',tense:'pres',neg:true,q:null,ci:0},'Je ne mange pas une pomme.'),T({...o,q:'ec',pron:'il'},'Est-ce que il peut parler français ?'),T({...o,q:'ec',pron:'il'},'Il peut parler français ?'),T({...o,pron:'nous',tense:'cond'},'Nous pourrons parler français.'),T({...o,modal:'',tense:'imp',pron:'tu'},'Parles français !'),T({...o},'Je veux parle français.')].join('\n')});
console.log(d);
// aserciones de etiquetas (TEST_CASES.json DG-01…DG-13)
{const EXP=[['modal-de'],['conj'],['accent'],['OK'],['neg-place'],['pres-cond'],['on'],['neg-de'],['elision'],['ec'],['pres-cond'],['imp'],['conj','inf']];
 const L=d.split('\n');let fail=0;EXP.forEach((e,i)=>{const line=L[i]||'';const tags=line.includes('-> OK')?['OK']:(line.split('|| ')[1]||'').split('; ').filter(x=>/^[a-z][a-z-]*: /.test(x)).map(x=>x.split(':')[0]);const pass=JSON.stringify(tags)===JSON.stringify(e);if(!pass)fail++;console.log((pass?'PASS':'FAIL')+' DG-'+String(i+1).padStart(2,'0')+' '+tags.join(',')+' (esperado '+e.join(',')+')')});
 if(fail)process.exitCode=1;}
// UI walk
const shots=async n=>{await p.screenshot({path:__path.join(__OUT,n+'.png'),fullPage:false})};
await shots('lab');
await p.click('[data-g=modal][data-v=pouvoir]');await p.click('[data-g=tense][data-v=cond]');await p.click('[data-g=neg][data-v="1"]');await p.click('[data-g=pron][data-v=nous]');await p.click('[data-g=q][data-v="1"]');
console.log('LAB:',await p.textContent('#lsent'));await shots('lab2');
await p.goto(__APP+'#temario');await p.waitForTimeout(200);await shots('tem');
await p.click('a[href="#tema-t11"]');await p.waitForTimeout(200);await shots('topic');
await p.click('#tquiz [data-o="1"]');await p.click('#tquiz [data-x=check]');console.log('QUIZ:',(await p.textContent('#tquiz .fb')).slice(0,120));
await p.click('#tquiz [data-x=next], #tquiz .fb [data-x=pass]');
await p.goto(__APP+'#practica');await p.waitForTimeout(200);
for(const m of ['mix','recog','conj','transform','translate','fix','order']){await p.click(`[data-mode=${m}]`);for(let i=0;i<3;i++){
  if(await p.$('#exin')){await p.fill('#exin','je ne sais pas');}else if(await p.$('[data-r1]')){await p.click('[data-r1=pres]');await p.click('[data-r2=a]')}else if(await p.$('#pool [data-w]')){for(const c of await p.$$('#pool [data-w]'))await c.click()}
  await p.click('[data-x=check]');await p.click('[data-x=next], .fb [data-x=pass]')}}
await p.click('[data-mode=transform]');await shots('prac');
await p.click('[data-x=tr]');await p.click('[data-x=ph]');await p.click('[data-x=hint]');await p.fill('#exin','Je peux de parler');await p.click('[data-x=check]');await shots('prac-fb');
await p.click('[data-mode=conv]');await p.fill('#cin',"Bonjour, je voudrais un café");await p.click('#csend');await shots('conv');
await p.click('[data-mode=cards]');await p.click('[data-x=cflip]');await shots('cards');await p.click('[data-rate="2"]');
await p.click('[data-mode=exam]');for(let i=0;i<12;i++){if(await p.$('#exin'))await p.fill('#exin','x');else if(await p.$('[data-r1]')){await p.click('[data-r1=cond]');await p.click('[data-r2=q]')}else if(await p.$('#pool [data-w]')){for(const c of await p.$$('#pool [data-w]'))await c.click()}await p.click('[data-x=check]')}
await shots('exam');
await p.goto(__APP+'#progreso');await p.waitForTimeout(200);await shots('prog');
await p.goto(__APP+'#futuro');await p.waitForTimeout(200);await shots('fut');
await p.fill('#q','peut');await p.waitForTimeout(100);console.log('SEARCH:',await p.textContent('#sres'));
const m=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});m.on('pageerror',e=>errs.push('M '+e.message));
await m.goto(__APP+'');await m.waitForTimeout(300);await m.screenshot({path:__path.join(__OUT,'m-lab.png')});
const ow=await m.evaluate(()=>document.documentElement.scrollWidth);console.log('mobile scrollWidth',ow);
await m.goto(__APP+'#tema-t12');await m.waitForTimeout(200);console.log('mobile topic sw',await m.evaluate(()=>document.documentElement.scrollWidth));await m.screenshot({path:__path.join(__OUT,'m-topic.png')});
await m.goto(__APP+'#practica');await m.waitForTimeout(200);console.log('mobile prac sw',await m.evaluate(()=>document.documentElement.scrollWidth));await m.screenshot({path:__path.join(__OUT,'m-prac.png')});
console.log('errors',errs);await b.close();})();
