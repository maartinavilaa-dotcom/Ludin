/* ============ utilidades ============ */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
const pick=a=>a[Math.floor(Math.random()*a.length)];
const rint=n=>Math.floor(Math.random()*n);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rint(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const strip=h=>String(h).replace(/<[^>]+>/g,'');
const nrm=s=>String(s||'').normalize('NFC').toLowerCase().replace(/[’‘`´]/g,"'").replace(/[\u00a0\u202f]/g,' ').replace(/\s+/g,' ').replace(/\s*'\s*/g,"'").replace(/\s*([?!.,;:])/g,'$1').trim();
const np=s=>nrm(s).replace(/[?!.,;:¿¡«»"]/g,' ').replace(/-/g,' ').replace(/\s+/g,' ').trim();
const na=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const words=s=>np(s).replace(/'/g,"' ").split(' ').filter(Boolean);