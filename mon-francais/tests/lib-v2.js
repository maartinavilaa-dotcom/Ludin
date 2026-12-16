// D5 · utilidades de prueba: las MISMAS funciones de la app (src/js/data/catalog-ids.js, catalog.js, core/migrate.js) cargadas en Node,
// para preparar progresos de prueba en formato 2 sin duplicar la lógica de migración.
const fs=require('fs'),path=require('path'),vm=require('vm');
const SRC=path.resolve(__dirname,'..','src','js');
const code=['data/catalog-ids.js','data/catalog.js','core/migrate.js'].map(f=>fs.readFileSync(path.join(SRC,f),'utf8')).join('\n');
const ctx={window:{}};vm.createContext(ctx);
vm.runInContext('const isObj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);\n'+code+'\nglobalThis.M={migrateV1,toV1,legacyCard,legacyOf,ALIAS_112,CAT_VOC,CAT_RULE};',ctx);
const M=ctx.M,clone=o=>JSON.parse(JSON.stringify(o));
module.exports={toV2:s=>clone(M.migrateV1(s)),toV1:s=>clone(M.toV1(s)),legacyCard:M.legacyCard,legacyOf:M.legacyOf,ALIAS_112:M.ALIAS_112,CAT_VOC:M.CAT_VOC,CAT_RULE:M.CAT_RULE,
  KEY:'monfrancais-v2',KEY1:'monfrancais-v1',DOC2:'data/users/u-ficticio/progress-v2',DOC1:'data/users/u-ficticio/progress'};
