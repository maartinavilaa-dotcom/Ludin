/* ============ verbos ============ */
const PRS=['je','tu','il','elle','on','nous','vous','ils','elles'];
const PI={je:0,tu:1,il:2,elle:2,on:2,nous:3,vous:4,ils:5,elles:5};
const IMPI={tu:0,nous:1,vous:2};
const PP={je:'zhë',tu:'tü',il:'il',elle:'el',on:'õ',nous:'nu',vous:'vu',ils:'il',elles:'el'};
const ESS={je:'',tu:'',il:'él',elle:'ella',on:'',nous:'',vous:'',ils:'ellos',elles:'ellas'};
const ESI={je:0,tu:1,il:2,elle:2,on:3,nous:3,vous:4,ils:5,elles:5};
const ESPR={je:'yo',tu:'tú',il:'él',elle:'ella',on:'nosotros',nous:'nosotros',vous:'vosotros',ils:'ellos',elles:'ellas'};
const PERS=['je','tu','il / elle / on','nous','vous','ils / elles'];
const V={
parler:{inf:'parler',es:'hablar',g:1,p:'parlé',pres:'parle parles parle parlons parlez parlent',pp:'parl parl parl parlõ parlé parl',cond:'parlerais parlerais parlerait parlerions parleriez parleraient',cp:'parlëré parlëré parlëré parlëriõ parlërié parlëré',imp:'parle parlons parlez',ip:'parl parlõ parlé',esP:'hablo hablas habla hablamos habláis hablan',esC:'hablar',esI:'habla hablemos hablad',esN:'hables hablemos habléis',esU:'hable hablen',
 comps:[["français","francés","frãsé"],["anglais","inglés","ãglé"],["avec le professeur","con el profesor","avék lë profesör"]]},
manger:{inf:'manger',es:'comer',g:1,p:'mãzhé',pres:'mange manges mange mangeons mangez mangent',pp:'mãzh mãzh mãzh mãzhõ mãzhé mãzh',cond:'mangerais mangerais mangerait mangerions mangeriez mangeraient',cp:'mãzhëré mãzhëré mãzhëré mãzhëriõ mãzhërié mãzhëré',imp:'mange mangeons mangez',ip:'mãzh mãzhõ mãzhé',esP:'como comes come comemos coméis comen',esC:'comer',esI:'come comamos comed',esN:'comas comamos comáis',esU:'coma coman',
 comps:[["une pomme","una manzana","ün pom","de pomme","dë pom"],["du pain","pan","dü pẽ","de pain","dë pẽ"],["de la soupe","sopa","dë la sup","de soupe","dë sup"]]},
habiter:{inf:'habiter',es:'vivir',g:1,p:'abité',pres:'habite habites habite habitons habitez habitent',pp:'abit abit abit abitõ abité abit',cond:'habiterais habiterais habiterait habiterions habiteriez habiteraient',cp:'abitëré abitëré abitëré abitëriõ abitërié abitëré',imp:'habite habitons habitez',ip:'abit abitõ abité',esP:'vivo vives vive vivimos vivís viven',esC:'vivir',esI:'vive vivamos vivid',esN:'vivas vivamos viváis',esU:'viva vivan',
 comps:[["à Montréal","en Montreal","a mõreal"],["à Québec","en Quebec","a kebék"],["au Canada","en Canadá","o kanadá"]]},
commencer:{inf:'commencer',es:'empezar',g:1,p:'komãsé',pres:'commence commences commence commençons commencez commencent',pp:'komãs komãs komãs komãsõ komãsé komãs',cond:'commencerais commencerais commencerait commencerions commenceriez commenceraient',cp:'komãsëré komãsëré komãsëré komãsëriõ komãsërié komãsëré',imp:'commence commençons commencez',ip:'komãs komãsõ komãsé',esP:'empiezo empiezas empieza empezamos empezáis empiezan',esC:'empezar',esI:'empieza empecemos empezad',esN:'empieces empecemos empecéis',esU:'empiece empiecen',
 comps:[["le cours","la clase","lë kur"],["le travail","el trabajo","lë travay"]]},
finir:{inf:'finir',es:'terminar',g:2,p:'finir',pres:'finis finis finit finissons finissez finissent',pp:'fini fini fini finisõ finisé finis',cond:'finirais finirais finirait finirions finiriez finiraient',cp:'finiré finiré finiré finiriõ finirié finiré',imp:'finis finissons finissez',ip:'fini finisõ finisé',esP:'termino terminas termina terminamos termináis terminan',esC:'terminar',esI:'termina terminemos terminad',esN:'termines terminemos terminéis',esU:'termine terminen',
 comps:[["l'exercice","el ejercicio","légzersis"],["le travail","el trabajo","lë travay"]]},
etre:{inf:'être',es:'estar',g:3,irr:1,p:'étr',pres:'suis es est sommes êtes sont',pp:'sui é é som ét sõ',cond:'serais serais serait serions seriez seraient',cp:'sëré sëré sëré sëriõ sërié sëré',imp:'sois soyons soyez',ip:'sua suayõ suayé',esP:'estoy estás está estamos estáis están',esC:'estar',esI:'está estemos estad',esN:'estés estemos estéis',esU:'esté estén',
 comps:[["à l'école","en la escuela","a lekol"],["à la maison","en casa","a la mesõ"],["au travail","en el trabajo","o travay"]]},
avoir:{inf:'avoir',es:'tener',g:3,irr:1,noimp:1,p:'avuar',pres:'ai as a avons avez ont',pp:'é a a avõ avé õ',cond:'aurais aurais aurait aurions auriez auraient',cp:'oré oré oré oriõ orié oré',esP:'tengo tienes tiene tenemos tenéis tienen',esC:'tendr',
 comps:[["un livre","un libro","ẽ livr","de livre","dë livr"],["un rendez-vous","una cita","ẽ rãdevu","de rendez-vous","dë rãdevu"],["des questions","preguntas","dé kestiõ","de questions","dë kestiõ"]]},
aller:{inf:'aller',es:'ir',g:3,irr:1,p:'alé',pres:'vais vas va allons allez vont',pp:'vé va va alõ alé võ',cond:'irais irais irait irions iriez iraient',cp:'iré iré iré iriõ irié iré',imp:'va allons allez',ip:'va alõ alé',esP:'voy vas va vamos vais van',esC:'ir',esI:'ve vamos id',esN:'vayas vayamos vayáis',esU:'vaya vayan',
 comps:[["à la bibliothèque","a la biblioteca","a la bibliotek"],["à l'école","a la escuela","a lekol"],["au dépanneur","a la tienda de la esquina","o depanör"]]},
faire:{inf:'faire',es:'hacer',g:3,irr:1,p:'fer',pres:'fais fais fait faisons faites font',pp:'fé fé fé fësõ fet fõ',cond:'ferais ferais ferait ferions feriez feraient',cp:'fëré fëré fëré fëriõ fërié fëré',imp:'fais faisons faites',ip:'fé fësõ fet',esP:'hago haces hace hacemos hacéis hacen',esC:'har',esI:'haz hagamos haced',esN:'hagas hagamos hagáis',esU:'haga hagan',
 comps:[["les devoirs","los deberes","lé dëvuar"],["l'épicerie","la compra","lepisri"]]},
prendre:{inf:'prendre',es:'tomar',g:3,p:'prãdr',pres:'prends prends prend prenons prenez prennent',pp:'prã prã prã prënõ prëné pren',cond:'prendrais prendrais prendrait prendrions prendriez prendraient',cp:'prãdré prãdré prãdré prãdriõ prãdrié prãdré',imp:'prends prenons prenez',ip:'prã prënõ prëné',esP:'tomo tomas toma tomamos tomáis toman',esC:'tomar',esI:'toma tomemos tomad',esN:'tomes tomemos toméis',esU:'tome tomen',
 comps:[["l'autobus","el autobús","lotobüs"],["un café","un café","ẽ kafé","de café","dë kafé"],["le métro","el metro","lë metró"]]},
vouloir:{inf:'vouloir',es:'querer',g:3,noimp:1,p:'vuluar',pres:'veux veux veut voulons voulez veulent',pp:'vö vö vö vulõ vulé völ',cond:'voudrais voudrais voudrait voudrions voudriez voudraient',cp:'vudré vudré vudré vudriõ vudrié vudré',esP:'quiero quieres quiere queremos queréis quieren',esC:'querr',
 comps:[["un café","un café","ẽ kafé","de café","dë kafé"],["de l'eau","agua","dë lo","d'eau","do"],["un rendez-vous","una cita","ẽ rãdevu","de rendez-vous","dë rãdevu"]]},
venir:{inf:'venir',es:'venir',g:3,p:'vënir',pres:'viens viens vient venons venez viennent',pp:'viẽ viẽ viẽ vënõ vëné vien',cond:'viendrais viendrais viendrait viendrions viendriez viendraient',cp:'viẽdré viẽdré viẽdré viẽdriõ viẽdrié viẽdré',imp:'viens venons venez',ip:'viẽ vënõ vëné',esP:'vengo vienes viene venimos venís vienen',esC:'vendr',esI:'ven vengamos venid',esN:'vengas vengamos vengáis',esU:'venga vengan',
 comps:[["à l'école","a la escuela","a lekol"],["au cours","a clase","o kur"],["avec moi","conmigo","avék mua"]]},
pouvoir:{inf:'pouvoir',es:'poder',g:3,modal:1,noimp:1,p:'puvuar',pres:'peux peux peut pouvons pouvez peuvent',pp:'pö pö pö puvõ puvé pöv',cond:'pourrais pourrais pourrait pourrions pourriez pourraient',cp:'puré puré puré puriõ purié puré',esP:'puedo puedes puede podemos podéis pueden',esC:'podr',comps:[]},
devoir:{inf:'devoir',es:'deber',g:3,modal:1,noimp:1,p:'dëvuar',pres:'dois dois doit devons devez doivent',pp:'dua dua dua dëvõ dëvé duav',cond:'devrais devrais devrait devrions devriez devraient',cp:'dëvré dëvré dëvré dëvriõ dëvrié dëvré',esP:'debo debes debe debemos debéis deben',esC:'deber',comps:[]}
};
for(const k in V){const v=V[k];v.key=k;['pres','pp','cond','cp','imp','ip','esP','esI','esN','esU'].forEach(f=>{if(typeof v[f]==='string')v[f]=v[f].split(' ')});v.esCo=['ía','ías','ía','íamos','íais','ían'].map(e=>v.esC+e)}
const VERBS=['parler','manger','habiter','commencer','finir','etre','avoir','aller','faire','prendre','vouloir','venir'];
const MODALS={pouvoir:'poder (capacidad o permiso)',vouloir:'querer (deseo)',devoir:'deber / tener que (obligación)'};
const STEMS={pouvoir:{pres:'peu- (je, tu, il) · pouv- (nous, vous) · peuv- (ils)',cond:'pourr-'},vouloir:{pres:'veu- (je, tu, il) · voul- (nous, vous) · veul- (ils)',cond:'voudr-'},devoir:{pres:'doi- (je, tu, il) · dev- (nous, vous) · doiv- (ils)',cond:'devr-'}};
const TN={pres:'présent',cond:'conditionnel',imp:'impératif'};
const TES={pres:'presente',cond:'condicional',imp:'imperativo'};
const TFR={pres:'au présent',cond:'au conditionnel',imp:"à l'impératif"};
const vname=k=>k==='faut'?'falloir (il faut)':V[k].inf;

function splitEnd(w,ck,tense){
  if(ck==='faut'||(V[ck]&&V[ck].irr&&tense!=='cond'))return null;
  const L=tense==='cond'?['aient','ais','ait','ions','iez']:['ons','ez','ent','es','e','s','x','t'];
  for(const e of L)if(w.endsWith(e)&&w.length-e.length>=2)return[w.slice(0,-e.length),e];
  return null;
}
function formHtml(w,ck,tense,changed){
  if(!changed)return esc(w);
  const s=splitEnd(w,ck,tense);
  return s?esc(s[0])+'<b>'+esc(s[1])+'</b>':'<b>'+esc(w)+'</b>';
}
