// Añade a ids.lock.json los ids NUEVOS del catálogo (nivel y versión). Nunca cambia ni borra uno existente: si un id publicado
// desapareció o cambió de nivel, se detiene sin escribir. Uso: node build/update-lock.mjs <versión>   (lee index.html compilado)
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..'),VER=process.argv[2];if(!VER){console.error('falta la versión');process.exit(2)}
const L=JSON.parse(fs.readFileSync(path.join(ROOT,'ids.lock.json'),'utf8'));
const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+path.join(ROOT,'index.html'));
const C=await p.evaluate(()=>window.__mf.catalog().map(c=>({id:c.id,lvl:c.lvl})));await b.close();
const by=Object.fromEntries(C.map(c=>[c.id,c.lvl])),E=[];
for(const [id,r] of Object.entries(L.ids)){if(!(id in by))E.push('desaparece '+id);else if(by[id]!==r.lvl)E.push('cambia de nivel '+id)}
if(E.length){console.error('NO se escribe ids.lock.json:\n'+E.join('\n'));process.exit(1)}
let n=0;for(const c of C)if(!(c.id in L.ids)){L.ids[c.id]={lvl:c.lvl,since:VER};n++}
L.counts.ids=Object.keys(L.ids).length;fs.writeFileSync(path.join(ROOT,'ids.lock.json'),JSON.stringify(L,null,1)+'\n');
console.log('añadidos '+n+' ids ('+VER+'); total '+L.counts.ids);
