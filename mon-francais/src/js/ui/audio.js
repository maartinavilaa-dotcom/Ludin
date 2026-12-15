/* ============ audio ============ */
let voices=[];
function loadVoices(){try{voices=speechSynthesis.getVoices()||[]}catch(e){voices=[]}}
if('speechSynthesis' in window){loadVoices();try{speechSynthesis.onvoiceschanged=loadVoices}catch(e){}}
const frVoice=()=>voices.find(v=>/fr[-_]CA/i.test(v.lang))||voices.find(v=>/^fr/i.test(v.lang));
let warnedVoice=false;
function speak(t){
  if(!('speechSynthesis' in window)){toast('Este navegador no permite reproducir audio aquí.');return}
  loadVoices();const v=frVoice();
  if(!v&&voices.length){toast('No hay ninguna voz francesa instalada en este dispositivo: el audio no puede reproducirse.');return}
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=v?v.lang:'fr-CA';if(v)u.voice=v;u.rate=st.prefs.slow?.6:.95;speechSynthesis.speak(u)}catch(e){toast('No se pudo reproducir el audio.')}
  if(v&&!/CA/i.test(v.lang)&&!warnedVoice){warnedVoice=true;toast('Voz francesa disponible, pero no canadiense ('+v.lang+').')}
}
const sayBtn=(t,lbl='Escuchar')=>`<button class="btn sm" data-say="${esc(t)}">${lbl}</button>`;
