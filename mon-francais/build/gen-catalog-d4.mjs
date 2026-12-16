// D4 · Generación ÚNICA de los ids permanentes y de la tabla de alias desde la 1.1.2 congelada (commit 5de0ba8).
// Se ejecutó una vez (2026-12-16). Su salida (src/js/data/catalog.js, ids.lock.json) queda congelada en el repositorio:
// no se vuelve a ejecutar para «regenerar» ids. Un id publicado nunca cambia; los contenidos nuevos se añaden a mano al catálogo y al lock.
// Uso: node build/gen-catalog-d4.mjs <ruta a index.html de la 1.1.2>
import fs from 'node:fs';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const src=process.argv[2];if(!src)throw new Error('falta la ruta del index.html de la 1.1.2');
const b=await chromium.launch();const p=await b.newPage();
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+fs.realpathSync(src));
const D=await p.evaluate(()=>{const M=window.__mf;return{deck:M.deck().map(c=>({id:c.id,k:c.k,f:c.f,b:c.b,t:c.t})),
  topics:M.TOPICS.map(t=>({id:t.id,voc:(t.voc||[]).map(v=>v[0]),e:t.e.map(e=>e[0])})),verbs:Object.keys(M.V)}});
await b.close();
const slug=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48).replace(/-+$/,'')||'x';
const uniq=(arr)=>{const seen={};return arr.map(x=>{let s=slug(x),k=s,n=2;while(seen[k])k=s+'-'+(n++);seen[k]=1;return k})};
const VOC={},RULE={},A={voc:{},rule:{}};
for(const t of D.topics){const vs=uniq(t.voc),rs=uniq(t.e);
  if(vs.length){VOC[t.id]=Object.fromEntries(t.voc.map((f,i)=>[f,vs[i]]));A.voc[t.id]=vs}
  if(rs.length){RULE[t.id]=Object.fromEntries(t.e.map((f,i)=>[f,rs[i]]));A.rule[t.id]=rs}}
const conjLegacy=id=>{let m=id.match(/^c-(pouvoir|vouloir|devoir)(pres|cond)(\w+)$/);if(m)return 'card:conj:'+m[1]+':'+m[2]+':'+m[3];
  m=id.match(/^c-(etre|avoir|aller|faire|prendre|venir)(\w+)$/);if(m)return 'card:conj:'+m[1]+':pres:'+m[2];return null};
const canonOf=c=>{const m=c.id.match(/^([vr])-(t\d\d)-(\d+)$/);if(m)return m[1]==='v'?'card:voc:'+m[2]+':'+A.voc[m[2]][+m[3]]+':fr-es':'card:rule:'+m[2]+':'+A.rule[m[2]][+m[3]];return conjLegacy(c.id)};
const ids={},aliases={},fp={};const add=(id,lvl)=>{if(ids[id])throw new Error('id duplicado '+id);ids[id]={lvl,since:'1.2.0-d'}};
D.topics.forEach(t=>add(t.id,'tema'));
D.verbs.forEach(v=>add(v,'lexema'));add('falloir','lexema');aliases.faut={to:'falloir',since:'1.2.0-d'};
for(const c of D.deck){const k=canonOf(c);if(!k)throw new Error('carta sin id canónico '+c.id);
  const el=k.replace(/^card:/,'').replace(/:fr-es$/,'').replace(/^(conj:\w+:\w+):\w+$/,'$1');
  if(!ids[el])add(el,'elemento');add(k,'tarjeta');aliases[c.id]={to:k,since:'1.2.0-d'};fp[k]=c.f}
const lock={note:'Ids permanentes de Mon Français. Generado una vez desde la 1.1.2 congelada (5de0ba8) por build/gen-catalog-d4.mjs. Nunca se borra ni se cambia un id o un alias; solo se añaden.',
  generatedFrom:'5de0ba85c78254e378d41a02f71ed2ce9c7d0d54',counts:{ids:Object.keys(ids).length,aliases:Object.keys(aliases).length,cards:Object.keys(fp).length},ids,aliases,fingerprints:fp};
fs.writeFileSync('ids.lock.json',JSON.stringify(lock,null,1)+'\n');
const J=x=>JSON.stringify(x);
const cat=`/* ============ D4 · catálogo central e ids permanentes ============ */
/* Generado UNA vez desde la 1.1.2 congelada (build/gen-catalog-d4.mjs); a partir de aquí se mantiene a mano, junto con ids.lock.json.
   CAT_VOC / CAT_RULE: texto francés actual del elemento (por tema) → parte final de su id permanente. Si se corrige un texto, se cambia
   aquí la clave y se conserva el id. ALIAS_112: ids de cartas de la 1.1.2 por posición (congelados, inmutables). */
const CAT_VOC=${J(VOC)};
const CAT_RULE=${J(RULE)};
const ALIAS_112=${J(A)};
`;
fs.writeFileSync('src/js/data/catalog-ids.js',cat);
console.log('ids',lock.counts,'deck',D.deck.length);
