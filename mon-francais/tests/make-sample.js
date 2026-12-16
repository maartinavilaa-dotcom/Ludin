const {fileUrl}=require('./lib-http');   // R-08: HTTP local en lugar de file://
// Genera samples/backup-sample-anon-v<versión de la app>.json: estado v1 SINTÉTICO (no proviene de ningún usuario),
// construido con ids reales de la app y exportado con el botón real «Descargar copia (.json)».
// Determinista: sin Math.random ni Date.now en los datos (fechas fijas ficticias).
const path=require('path'),fs=require('fs');const {chromium}=require('playwright');
// D5: MF_FILE=<html> elige la app (la 1.1.2 congelada regenera su ejemplo de formato 1; la actual migra el mismo estado y exporta el formato 2)
const FILE=process.env.MF_FILE||path.resolve(__dirname,'..','index.html'),APP=fileUrl(FILE);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({acceptDownloads:true,timezoneId:'America/Toronto',locale:'es-MX'});const p=await ctx.newPage();
await p.goto(APP);
const ver=(fs.readFileSync(FILE,'utf8').match(/APP_VERSION=["']([\d.]+)["']/)||[])[1];
const OUT=path.resolve(__dirname,'..','samples','backup-sample-anon-v'+ver+'.json');
const ids=await p.evaluate(()=>{const M=window.__mf;return {topics:M.TOPICS.map(t=>t.id),verbs:Object.keys(M.V),cards:M.deck().map(c=>M.legacyOf?M.legacyOf(c.id):c.id)}});   // ids de la 1.1.2: el estado sintético es un v1
const D=(day,h,m)=>Date.UTC(2026,10,day,h,m);              // noviembre 2026, fechas ficticias
const st={status:{},future:{},stats:{topics:{},verbs:{},tags:{},conf:{},ok:0,n:0},hist:[],cards:{},prefs:{slow:true,lab:{pron:'elles',verb:'parler',modal:'pouvoir',tense:'cond',neg:true,q:false,qt:'ec',ci:1}},savedAt:0};
const sts=['dom','est','est','apr','apr','apr','pen'];ids.topics.slice(0,14).forEach((t,i)=>st.status[t]=sts[i%sts.length]);
st.future={f0:'est',f1:'conf',f2:'ref',f4:'pend'};            // claves f0…f15 = índice en FUT
const tp=[['t01',4,8],['t06',9,12],['t09',5,11],['t11',7,10],['t12',3,7],['t13',6,6]];tp.forEach(([t,ok,n])=>st.stats.topics[t]={ok,n});
const vb=[['parler',10,12],['pouvoir',6,11],['vouloir',4,7],['etre',5,5],['avoir',3,6]];vb.forEach(([v,ok,n])=>st.stats.verbs[v]={ok,n});
st.stats.tags={'modal-de':3,'neg-place':2,'pres-cond':5,'on':1,'neg-de':2,'ec':1};
st.stats.conf={'peux → pourrais':3,'pourrons → pourrions':1,'veux → voudrais':1};
st.stats.ok=35;st.stats.n=54;
const H=[['conj','Elles parlent anglais.',true],['transform','Je pourrais parler français.',false],['fix','Je ne peux pas parler.',true],['recog','Nous voudrions un café.',true],['translate','On peut aller à la bibliothèque.',false],['order',"Est-ce qu'il a un livre ?",true],['conv',"Bonjour ! Qu'est-ce que je vous sers ?",true],['cards','pouvoir · je',true],['lec','Ellas hablan inglés.',false]];
H.forEach(([m,q,ok],i)=>st.hist.push({d:D(28-i,14,5+i),m,q,ok}));
['v-','r-','c-'].flatMap(px=>ids.cards.filter(c=>c.startsWith(px)).slice(0,2)).forEach((c,i)=>st.cards[c]={b:[0,1,2,3,5,6][i],d:D(29,12,0)+i*864e5});
st.savedAt=D(28,14,30);
await p.evaluate(s=>localStorage.setItem('monfrancais-v1',JSON.stringify(s)),st);
await p.goto(APP+'#progreso');await p.reload();await p.click('summary:has-text("Copia de seguridad")');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#bkfile')]);await dl.saveAs(OUT);
// fecha de exportación fija para que el archivo sea reproducible: se reescribe solo la cabecera (no data ni checksum)
const j=JSON.parse(fs.readFileSync(OUT,'utf8'));j.exportedAt='2026-11-28T19:45:00.000Z';j.exportedAtLocal='28/11/2026, 14:45:00';
fs.writeFileSync(OUT,JSON.stringify(j,null,1));
console.log('sample written',OUT,'checksum',j.checksum,'summary',JSON.stringify(j.summary),'cards used',Object.keys(st.cards).join(','));
await b.close()})();
