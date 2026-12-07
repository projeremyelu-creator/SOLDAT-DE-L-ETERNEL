/* Cette adaptation s'exécute uniquement dans la copie de build du Worker de recette. */
import {readFileSync,writeFileSync} from 'node:fs';
const config=JSON.parse(readFileSync('wrangler.recette.json','utf8'));
if(config.name!=='sde-digital5-recette'||config.main!=='src/worker-recette.js'||
  config.routes?.length||config.triggers?.crons?.length||
  config.d1_databases.length!==1||config.d1_databases[0].database_id!=='0b51bc1e-016e-43e8-9cd4-58f997d856fd'||
  config.kv_namespaces.length!==1||config.kv_namespaces[0].id!=='68c748c2f9104596a31108524295670b'){
  throw Error('Refus du build : les ressources ne correspondent pas à la recette Cloudflare.');
}
const path='src/worker.js';
const anchor='if (url.hostname === "mouvement-sde.org" || appHost) {';
const source=readFileSync(path,'utf8');
if(source.split(anchor).length!==2)throw Error('Routage inattendu, aucune modification.');
writeFileSync(path,source.replace(anchor,
'if (url.hostname === "mouvement-sde.org" || appHost || (env.SDE_RECETTE_HOST === "sde-digital5-recette.projeremyelu.workers.dev" && url.hostname === env.SDE_RECETTE_HOST)) {'));
