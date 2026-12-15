/* ============ más adelante ============ */
function renderFuture(){
  $('#view').innerHTML=`<h1>Más adelante</h1><p class="mut" style="max-width:70ch">Contenidos habituales del nivel inicial que todavía no tienes confirmados como estudiados. Están aquí separados: <b>no aparecen en tus ejercicios</b>. Algunos pueden corresponder a etapas posteriores del programa de tu centro. Cambia el estado cuando los veas en clase.</p>
  <div class="sec scroll"><table class="tbl stack"><thead><tr><th>Tema</th><th>Ejemplo</th><th>Traducción</th><th>Cómo funciona</th><th>Estado</th></tr></thead><tbody>${FUT.map((f,i)=>`<tr><td><b>${esc(f[0])}</b></td><td class="fr">${esc(f[1])} ${f[2]!=='—'?sayBtn(f[1].split(' / ')[0],'▶'):''}</td><td class="es">${esc(f[2])}</td><td>${esc(f[3])}</td><td>${stSelect('f'+i,st.future['f'+i]||f[4],FST,'data-fst')}</td></tr>`).join('')}</tbody></table></div>`;
}
