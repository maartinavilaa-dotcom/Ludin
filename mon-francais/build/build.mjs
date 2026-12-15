// Compilación de Mon Français (F1 · D1): src/ → dist/index.html (un único HTML autónomo, sin red propia) → index.html.
//   node build/build.mjs            compila y copia a index.html
//   node build/build.mjs --check    sin escribir index.html: (1) unir src/ en bruto reconstruye la 1.1.2 byte a byte,
//                                   (2) dos compilaciones dan el mismo resultado, (3) límite de tamaño.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';
import * as esbuild from 'esbuild';
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
export const BUILD_LABEL='1.2.0-a';  // etiqueta interna de la entrega; APP_VERSION (respaldos) no cambia en D1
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
    const raw=joinRaw();
    log(raw===frozen,`BD-01 unir src/ en bruto reconstruye la 1.1.2 byte a byte (sha256 ${sha(raw).slice(0,16)}… = ${sha(frozen).slice(0,16)}…)`);
    const again=await build();log(again===out,`BD-02 compilación determinista (dos compilaciones idénticas, sha256 ${sha(out).slice(0,16)}…)`);
    const ratio=Buffer.byteLength(out)/Buffer.byteLength(frozen);log(ratio<=1.15,`BD-03 tamaño ${Buffer.byteLength(out)} B = ${(ratio*100).toFixed(1)} % de la 1.1.2 (límite 115 %)`);
    const cur=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');log(cur===out,'BD-04 index.html publicado = dist/index.html');
    log(!/<(script|link)[^>]+src=|<link[^>]+href=(?!"https:\/\/fonts\.)/.test(out),'BD-05 sin recursos externos nuevos (solo las fuentes de Google de la 1.1.2)');
    console.log(`\n${5-fails}/5 PASS`);process.exitCode=fails?1:0;
  }else{fs.writeFileSync(path.join(ROOT,'index.html'),out);console.log('dist/index.html → index.html',Buffer.byteLength(out),'B sha256',sha(out))}
}
