/* ============ contenidos de lecciones F2 (datos) ============ */
/* Lección de la clase del 2026-12-16 (lec:futur-proche-present-continu, temas f0 y f2). */
/* Contenido F2 (pendiente de revisión pedagógica de ChatGPT). Pronunciación: aproximaciones con la leyenda única; voz sintética solo para practicar. */
const FPPC={ex:[["Je vais parler avec le professeur.","Voy a hablar con el profesor.","zhë vé parlé avék lë profesör"],
   ["Je suis en train de parler au téléphone.","Estoy hablando por teléfono (ahora mismo).","zhë süi ã trẽ dë parlé o télefon"],
   ["Je ne vais pas travailler demain.","No voy a trabajar mañana.","zhë në vé pa travayé dëmẽ"],
   ["Je ne suis pas en train d’écouter.","No estoy escuchando (en este momento).","zhë në süi pa ã trẽ dékuté"]],
  cmp:[["Je parle.","Hablo. / Estoy hablando.","Presente: hábito o acción presente en general."],["Je vais parler.","Voy a hablar.","Futur proche: un plan o algo que va a pasar pronto."],["Je suis en train de parler.","Estoy hablando (ahora mismo).","Présent continu: insiste en que la acción está pasando en este momento."]],
  fix:[["Je vais à parler.","Je vais parler.","Después de <i>aller</i> va el infinitivo directamente, sin «à»."],["Je suis en train parler.","Je suis en train de parler.","Falta <i>de</i> entre <i>en train</i> y el infinitivo."],
   ["Je suis en train de écouter.","Je suis en train d’écouter.","Delante de vocal, <i>de</i> se convierte en <i>d’</i> (elisión)."],["Je vais ne pas parler.","Je ne vais pas parler.","<i>ne… pas</i> rodea el verbo conjugado: <i>vais</i>."],
   ["Je ne suis en train pas de manger.","Je ne suis pas en train de manger.","<i>ne… pas</i> rodea <i>être</i> conjugado: <i>suis</i>."],["Nous allez manger.","Nous allons manger.","Con <i>nous</i>, aller es <i>allons</i>."]],
  q:[{q:"Je ___ parler avec Marie demain.",o:["vais","suis","vas"],a:0,w:"Futur proche: aller con je → vais.",tp:'f0',tag:'conj'},
   {q:"Je suis en train ___ écouter la radio.",o:["de","d’","à"],a:1,w:"Delante de vocal: d’ (en train d’écouter).",tp:'f2',tag:'elision'},
   {q:"¿Qué frase dice que la acción está pasando ahora mismo?",o:["Je vais manger.","Je suis en train de manger.","Je mange souvent."],a:1,c:'es',w:"être en train de + infinitivo = acción en curso.",tp:'f2',tag:'tense-id'},
   {t:'in',iF:"Écrivez la phrase au futur proche.",iE:"Escribe la frase en futur proche.",q:"Je travaille.",a:["Je vais travailler."],w:"aller (je vais) + infinitivo.",tp:'f0',tag:'conj'},
   {t:'in',iF:"Écrivez la phrase à la forme négative.",iE:"Escribe la frase en negativo.",q:"Je vais parler.",a:["Je ne vais pas parler."],w:"ne… pas rodea vais.",tp:'f0',tag:'neg-place'},
   {t:'in',iF:"Écrivez la phrase au présent continu.",iE:"Escribe la frase en présent continu.",q:"Il mange.",a:["Il est en train de manger."],w:"être (il est) + en train de + infinitivo.",tp:'f2',tag:'conj'},
   {q:"Nous ___ partir à huit heures.",o:["allons","allez","vont"],a:0,w:"nous → allons.",tp:'f0',tag:'conj'},
   {t:'in',iF:"Écrivez la phrase à la forme négative.",iE:"Escribe la frase en negativo.",q:"Je suis en train de lire.",a:["Je ne suis pas en train de lire."],w:"ne… pas rodea suis.",tp:'f2',tag:'neg-place'}]};
