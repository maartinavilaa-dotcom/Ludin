// Compilación de Mon Français (F1): src/ → dist/index.html (un único HTML autónomo, sin red propia) → index.html.
//   node build/build.mjs            compila y copia a index.html
//   node build/build.mjs --check    (1) las fuentes de D1 (db225a8) reconstruyen la 1.1.2 byte a byte; (2) determinismo;
//                                   (3) presupuesto (decisión 2026-12-16): gzip ≤ 250 KB (bloqueante); código +8 % orientativo; datos sin límite;
//                                   (4) index.html = dist; (5) sin recursos externos; (6) archivos cambiados respecto a la base = los declarados
//                                   (obligatorio para el núcleo de persistencia; informativo para el resto). El tiempo de carga ≤ 1 s: tests/perf-budget.
import fs from 'node:fs';import zlib from 'node:zlib';import path from 'node:path';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';
import * as esbuild from 'esbuild';
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
export const BUILD_LABEL='1.3.0-f';  // etiqueta interna de la entrega (B-12 rev3: borrador ligado a cuenta y generación, guardado veraz, secuencias futuras protegidas); APP_VERSION de los respaldos: 1.2.0 (sin cambio de formato)
const rd=p=>fs.readFileSync(path.join(ROOT,'src',p),'utf8');
const M=JSON.parse(rd('manifest.json'));
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
export function parts(){return {head:rd(M.head),css:M.css.map(rd).join('\n'),body:rd(M.body),js:M.js.map(rd).join('\n'),end:rd(M.end)}}
// unión en bruto: mismo texto que la 1.1.2
export function joinRaw(P=parts()){return [P.head,'<style>',P.css,'</style>',P.body,'<script>','{',P.js,'}','</script>',P.end].join('\n')}
export async function build(P=parts()){
  const opt={minifyWhitespace:true,charset:'utf8',legalComments:'none',logLevel:'silent'};  // sin renombrar ni reescribir sintaxis
  const css=(await esbuild.transform(P.css,{...opt,loader:'css'})).code.trim();
  const js=(await esbuild.transform('{\n'+P.js+'\n}',{...opt,loader:'js'})).code.trim();
  const head=P.head.replace('<meta charset="utf-8">','<meta charset="utf-8">\n<!-- Mon Français · compilación '+BUILD_LABEL+' · fuente: src/ · esbuild '+esbuild.version+' -->');
  if(head===P.head)throw new Error('no se encontró <meta charset>');
  return [head,'<style>'+css+'</style>',P.body,'<script>',js,'</script>',P.end].join('\n');
}
const isMain=process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname);
if(isMain){
  const check=process.argv.includes('--check');let fails=0;const log=(ok,m)=>{console.log((ok?'PASS ':'FAIL ')+m);if(!ok)fails++};
  const out=await build();fs.mkdirSync(path.join(ROOT,'dist'),{recursive:true});fs.writeFileSync(path.join(ROOT,'dist','index.html'),out);
  if(check){
    const frozen=execFileSync('git',['show','5de0ba8:mon-francais/index.html'],{cwd:ROOT,encoding:'utf8',maxBuffer:1<<26});
    const D1='db225a8',g=p=>execFileSync('git',['show',D1+':mon-francais/src/'+p],{cwd:ROOT,encoding:'utf8',maxBuffer:1<<26,stdio:['ignore','pipe','ignore']});
    const M1=JSON.parse(g('manifest.json'));
    const raw=joinRaw({head:g(M1.head),css:M1.css.map(g).join('\n'),body:g(M1.body),js:M1.js.map(g).join('\n'),end:g(M1.end)});
    log(raw===frozen,`BD-01 las fuentes de D1 (${D1}) unidas en bruto reconstruyen la 1.1.2 byte a byte (sha256 ${sha(raw).slice(0,16)}… = ${sha(frozen).slice(0,16)}…)`);
    const again=await build();log(again===out,`BD-02 compilación determinista (dos compilaciones idénticas, sha256 ${sha(out).slice(0,16)}…)`);
    const B=M.delivery.base,gb=p=>execFileSync('git',['show',B+':mon-francais/src/'+p],{cwd:ROOT,encoding:'utf8',maxBuffer:1<<26,stdio:['ignore','pipe','ignore']});
    const MB=JSON.parse(gb('manifest.json')),isData=p=>p.startsWith('js/data/');
    const codeOf=async(P,list,rdr)=>Buffer.byteLength(await build({...P,js:list.map(p=>isData(p)?'':rdr(p)).join('\n')}));
    const PB={head:gb(MB.head),css:MB.css.map(gb).join('\n'),body:gb(MB.body),js:MB.js.map(gb).join('\n'),end:gb(MB.end)};
    const cNow=await codeOf(parts(),M.js,rd),cBase=await codeOf(PB,MB.js,gb),gz=zlib.gzipSync(out,{level:9}).length,total=Buffer.byteLength(out);
    const inc=(cNow/cBase-1)*100;
    log(gz<=250*1024,`BD-03 presupuesto: ${total} B (gzip -9 ${gz} B ≤ 256000 B); código ${cNow} B, ${inc>=0?'+':''}${inc.toFixed(1)} % sobre ${B} (${cBase} B; orientativo +8 %${inc>8?': SUPERADO, se justifica en la evidencia':''}); datos ${total-cNow} B sin límite`);
    const cur=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');log(cur===out,'BD-04 index.html publicado = dist/index.html');
    log(!/<(script|link)[^>]+src=|<link[^>]+href=(?!"https:\/\/fonts\.)/.test(out),'BD-05 sin recursos externos nuevos (solo las fuentes de Google de la 1.1.2)');
    const CORE=/^js\/core\/(state|persist|quarantine|remote|migrate|backup)\.js$/;
    const declared=new Set(M.delivery.declared||[]),all=new Set(['manifest.json',M.head,M.body,M.end,...M.css,...M.js,...MB.css,...MB.js]),diff=[],undeclared=[];
    for(const p of all){let a=null,b=null;try{a=gb(p)}catch(e){}try{b=rd(p)}catch(e){}if(a!==b){diff.push(p);if(!declared.has(p))undeclared.push(p)}}
    const coreUndeclared=undeclared.filter(p=>CORE.test(p)),unused=[...declared].filter(p=>!diff.includes(p));
    log(!coreUndeclared.length,`BD-06 cambios respecto a ${B} (${diff.join(', ')||'ninguno'})`+(coreUndeclared.length?' · NÚCLEO NO declarado: '+coreUndeclared.join(', '):'')+(undeclared.length>coreUndeclared.length?' · fuera del núcleo sin declarar (informativo): '+undeclared.filter(p=>!CORE.test(p)).join(', '):'')+(unused.length?' · declarados sin cambio (informativo): '+unused.join(', '):''));
    console.log(`\n${6-fails}/6 PASS`);process.exitCode=fails?1:0;
  }else{fs.writeFileSync(path.join(ROOT,'index.html'),out);console.log('dist/index.html → index.html',Buffer.byteLength(out),'B sha256',sha(out))}
}
