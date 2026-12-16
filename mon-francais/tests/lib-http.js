// R-08 · servidor HTTP local para las pruebas (sustituye a file://).
// En este Chromium, file:// es no determinista: un documento nuevo puede quedar ligado a un área de localStorage vacía
// (también con una página en blanco; ver tests/r08-diagnosis.js). Con HTTP en 127.0.0.1 no se reproduce.
// Uso: const {fileUrl}=require('./lib-http'); fileUrl('/ruta/absoluta/index.html') → 'http://127.0.0.1:<puerto>/f/ruta/absoluta/index.html'
// El puerto se reserva de forma síncrona (un proceso hijo lo obtiene del sistema) para que las constantes de cada prueba
// se puedan calcular al cargar el módulo. Si el puerto ya no está libre al escuchar, la prueba falla (no hay reintentos).
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
const ROOT=path.resolve(__dirname,'..');
const ALLOW=[...new Set([ROOT,os.tmpdir(),'/tmp'].map(p=>{try{return fs.realpathSync(p)}catch(e){return path.resolve(p)}}))];
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8',
  '.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.txt':'text/plain; charset=utf-8'};
const PORT=+cp.execFileSync(process.execPath,['-e',"const s=require('net').createServer();s.listen(0,'127.0.0.1',()=>{process.stdout.write(String(s.address().port));s.close()})"],{encoding:'utf8',env:{PATH:process.env.PATH}}).trim();
if(!(PORT>0))throw new Error('lib-http: no se obtuvo un puerto libre');
const inside=(p)=>ALLOW.some(a=>p===a||p.startsWith(a+path.sep));
const log=[];   // peticiones servidas (para el diagnóstico)
const server=http.createServer((req,res)=>{
  let rel;try{rel=decodeURIComponent(new URL(req.url,'http://x').pathname)}catch(e){res.writeHead(400);return res.end()}
  if(!rel.startsWith('/f/')){res.writeHead(404);return res.end()}
  let abs=path.resolve(rel.slice(2));try{abs=fs.realpathSync(abs)}catch(e){res.writeHead(404);return res.end()}
  if(!inside(abs)){res.writeHead(403);return res.end()}
  let st;try{st=fs.statSync(abs)}catch(e){res.writeHead(404);return res.end()}
  if(!st.isFile()){res.writeHead(404);return res.end()}
  log.push({t:Date.now(),url:req.url.slice(0,160)});if(log.length>500)log.shift();
  res.writeHead(200,{'Content-Type':MIME[path.extname(abs).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store','Content-Length':st.size});
  fs.createReadStream(abs).pipe(res)});
server.keepAliveTimeout=1000;
server.on('connection',s=>s.unref());
server.on('error',e=>{console.error('lib-http: el servidor local falló ('+e.code+')');process.exit(2)});
server.listen(PORT,'127.0.0.1');server.unref();
const BASE='http://127.0.0.1:'+PORT;
function fileUrl(abs){const p=path.resolve(abs);return BASE+'/f'+p.split(path.sep).map(encodeURIComponent).join('/')}
module.exports={fileUrl,BASE,PORT,log,close:()=>server.close()};
