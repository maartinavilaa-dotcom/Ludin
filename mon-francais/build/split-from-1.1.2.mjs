// Herramienta de un solo uso (D1): divide el index.html congelado de la 1.1.2 en src/.
// Reproducible: node build/split-from-1.1.2.mjs <ruta-al-index-1.1.2>   (por defecto: git show v1.1.2 / 5de0ba8)
// La división es solo por líneas: unir las partes en el orden de src/manifest.json reconstruye el original byte a byte.
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const src=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):execFileSync('git',['show','5de0ba8:mon-francais/index.html'],{cwd:ROOT,encoding:'utf8',maxBuffer:1<<26});
const L=src.split('\n');
const find=(re,from=0)=>{for(let i=from;i<L.length;i++)if(re.test(L[i]))return i;throw new Error('no encontrado: '+re)};
const sOpen=find(/^<style>$/),sClose=find(/^<\/style>$/),jOpen=find(/^<script>$/),jClose=find(/^<\/script>$/);
if(L[jOpen+1]!=='{'||L[jClose-1]!=='}')throw new Error('se esperaba un bloque { … } en el script');
// secciones del script por sus comentarios de cabecera existentes
const SECT=[['utilidades','core/utils.js'],['copia de seguridad en archivo','core/backup.js'],['verbos','data/verbs.js'],['motor de oraciones','engine/sentence.js'],
 ['temario','data/topics.js'],['estado','core/state.js'],['audio','ui/audio.js'],['componentes','ui/components.js'],['laboratorio','ui/lab.js'],
 ['temario y lecciones','ui/lessons.js'],['evaluación','engine/check.js'],['generadores de ejercicios','engine/generators.js'],['registro','core/record.js'],
 ['renderizador de ejercicios','ui/exercise.js'],['práctica','ui/practice.js'],['progreso','ui/progress.js'],['más adelante','ui/future.js'],
 ['búsqueda','ui/search.js'],['navegación','ui/nav.js'],['capacidades opcionales','core/remote.js']];
const starts=SECT.map(([name])=>{const re=new RegExp('^/\\* =+ '+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'[ (:].*=+ \\*/$|^/\\* =+ '+name+' =+ \\*/$');return find(re,jOpen)});
for(let i=1;i<starts.length;i++)if(starts[i]<=starts[i-1])throw new Error('orden de secciones inesperado');
if(starts[0]!==jOpen+2)throw new Error('la primera sección no sigue a la apertura del bloque');
const out={};const w=(p,lines)=>{out[p]=lines.join('\n')};
w('html/head.html',L.slice(0,sOpen));                    // hasta antes de <style>
w('styles/app.css',L.slice(sOpen+1,sClose));             // contenido del <style>
w('html/body.html',L.slice(sClose+1,jOpen));             // </head> … antes de <script>
SECT.forEach(([,f],i)=>w('js/'+f,L.slice(starts[i],i+1<starts.length?starts[i+1]:jClose-1)));
w('html/end.html',L.slice(jClose+1));                    // </body></html> y salto final
const manifest={note:'Orden de unión. js: dentro de un único bloque { … } (mismo ámbito que la 1.1.2). Generado por build/split-from-1.1.2.mjs.',
 head:'html/head.html',css:['styles/app.css'],body:'html/body.html',js:SECT.map(([,f])=>'js/'+f),end:'html/end.html'};
for(const [p,t] of Object.entries(out)){const f=path.join(ROOT,'src',p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,t)}
fs.writeFileSync(path.join(ROOT,'src','manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('src/ generado:',Object.keys(out).length,'archivos');
