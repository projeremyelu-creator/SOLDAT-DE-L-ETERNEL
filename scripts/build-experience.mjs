import {execFileSync} from 'node:child_process';
import {readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {build} from 'esbuild';
await build({entryPoints:['frontend/experience.jsx'],bundle:true,minify:true,format:'iife',target:['es2020'],outfile:'public/vitrine/sde-experience.js',define:{'process.env.NODE_ENV':'"production"'},legalComments:'eof'});
console.log('Interface React SDE compilée.');

rmSync('public/vitrine/operations-assets',{recursive:true,force:true});
await build({entryPoints:['frontend/operations-entry.jsx'],bundle:true,minify:true,splitting:true,format:'esm',target:['es2020'],outdir:'public/vitrine/operations-assets',entryNames:'portail-operations',chunkNames:'chunk-[hash]',define:{'process.env.NODE_ENV':'"production"'},legalComments:'eof'});

// Chaque publication invalide les anciennes URLs cachees de l'application et du site.
const revision=(process.env.GITHUB_SHA||execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim()).replace(/[^a-f0-9]/gi,'').slice(0,12)||'local';
function versionnerHtml(dossier){
 for(const entree of readdirSync(dossier,{withFileTypes:true})){
  const chemin=`${dossier}/${entree.name}`;
  if(entree.isDirectory())versionnerHtml(chemin);
  else if(entree.isFile()&&entree.name.endsWith('.html')){
   const html=readFileSync(chemin,'utf8');
   const actualise=html.replace(/([?&]v=)[^&"'\s<>]+/g,`$1${revision}`);
   if(actualise!==html)writeFileSync(chemin,actualise);
  }
 }
}

// Refonte définitive : installer le thème Citadelle après TOUS les styles historiques.
// Ne jamais retirer le JS métier, l'authentification, les albums ni les permissions.
const citadelStylePath = '/vitrine/sde-citadelle-celeste-2027.css';
const citadelScriptPath = '/vitrine/sde-citadelle-celeste-2027.js';
const referenceStylePath = '/vitrine/sde-citadelle-reference-v4.css';
const referenceScriptPath = '/vitrine/sde-citadelle-reference-v4.js';
const screenshotStylePath = '/vitrine/sde-reference-maquette-2026.css';
const screenshotScriptPath = '/vitrine/sde-reference-maquette-2026.js';
const integralStylePath = '/vitrine/sde-maquettes-integrales.css';
const integralScriptPath = '/vitrine/sde-maquettes-integrales.js';
function installerCitadelleFinale(html){
 // Pages « champ de braises » : système autonome, aucune couche historique injectée.
 if(/<html\b[^>]*data-sde-braises=/i.test(html)) return html;
 const nativeHead = /^\s*<!doctype html>\s*<html[^>]*>\s*<meta/i.test(html) && html.includes('<div class="sde-splash"');
 if (!/<html\b/i.test(html) || (!/(<\/head>|<body\b)/i.test(html) && !nativeHead)) return html;
 html=html.replace(/<link\b[^>]*href=["']\/vitrine\/sde-citadelle-celeste-2027\.css[^"']*["'][^>]*>\s*/gi,'');
 html=html.replace(/<script\b[^>]*src=["']\/vitrine\/sde-citadelle-celeste-2027\.js[^"']*["'][^>]*>\s*<\/script>\s*/gi,'');
 html=html.replace(/<link\b[^>]*href=["']\/vitrine\/sde-reference-maquette-2026\.css[^"']*["'][^>]*>\s*/gi,'');
 html=html.replace(/<script\b[^>]*src=["']\/vitrine\/sde-reference-maquette-2026\.js[^"']*["'][^>]*>\s*<\/script>\s*/gi,'');
 // Réinjections de build : remplacer les calques V4 et intégral précédents
 // au lieu de les empiler sur les mêmes pages, en préservant les scripts métier.
 html=html.replace(/<link\b[^>]*href=["']\/vitrine\/sde-citadelle-reference-v4\.css[^"']*["'][^>]*>\s*/gi,'');
 html=html.replace(/<script\b[^>]*src=["']\/vitrine\/sde-citadelle-reference-v4\.js[^"']*["'][^>]*>\s*<\/script>\s*/gi,'');
 html=html.replace(/<link\b[^>]*href=["']\/vitrine\/sde-maquettes-integrales\.css[^"']*["'][^>]*>\s*/gi,'');
 html=html.replace(/<script\b[^>]*src=["']\/vitrine\/sde-maquettes-integrales\.js[^"']*["'][^>]*>\s*<\/script>\s*/gi,'');
 html=html.replace(/<link\b[^>]*data-sde-citadel-fonts=["']2027["'][^>]*>\s*/gi,'');
 html=html.replace(/<html\b[^>]*>/i,tag=>tag.replace(/\s+data-sde-citadel-integral=(?:"[^"]*"|'[^']*')/gi,'').replace(/>$/,' data-sde-citadel-integral="v4">'));
 const links='<link data-sde-citadel-fonts="2027" rel="preconnect" href="https://fonts.googleapis.com" crossorigin>\n'+
 '<link data-sde-citadel-fonts="2027" rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'+
 '<link data-sde-citadel-fonts="2027" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">\n'+
 '<link rel="stylesheet" href="'+citadelStylePath+'?v='+revision+'">\n'+
 '<script defer src="'+citadelScriptPath+'?v='+revision+'"></script>\n'+
 '<link rel="stylesheet" href="'+referenceStylePath+'?v='+revision+'">\n'+
 '<script defer src="'+referenceScriptPath+'?v='+revision+'"></script>\n'+
 '<link rel="stylesheet" href="'+screenshotStylePath+'?v='+revision+'">\n'+
 '<script defer src="'+screenshotScriptPath+'?v='+revision+'"></script>\n'+
 '<link rel="stylesheet" href="'+integralStylePath+'?v='+revision+'">\n'+
  '<script defer src="'+integralScriptPath+'?v='+revision+'"></script>\n';
 // L'application native utilise un <head> implicite et contient un <\/head> DANS une
 // chaîne JavaScript de sauvegarde hors-ligne. Ne jamais insérer le thème dans
 // cette chaîne : construire un véritable head juste avant le splash initial.
 if (nativeHead) {
   html=html.replace(/(<html\b[^>]*>)/i,'$1\n<head>');
   // Charger les styles après la dernière feuille privée mais AVANT le script
   // de palette, sans interrompre le gabarit HTML stocké dans le JS métier.
   html=html.replace('<script>/* Palette des espaces privés',links+'<script>/* Palette des espaces privés');
   return html.replace(/(?=<div class="sde-splash")/,'</head>\n<body>\n');
 }
 if (html.includes('</head>')) {
   // L'application native conserve le montage avant le script de palette
   // même après une deuxième compilation.
   if(html.includes('<script>/* Palette des espaces privés')){
     return html.replace('<script>/* Palette des espaces privés',links+'<script>/* Palette des espaces privés');
   }
   return html.replace('</head>',links+'</head>');
 }
 return html.replace(/<body\b/i,links+'<body');
}

// Les déclinaisons fonctionnelles sont fusionnées à la compilation dans la
// feuille intégrale déjà utilisée comme couche finale par tout l'écosystème.
const integralCSSFile='public/vitrine/sde-maquettes-integrales.css';
const declinationCSSFile='public/vitrine/sde-declinaisons-fonctionnelles-2027.css';
const declinationMarker='/* SDE-DECLINAISONS-COMPILEES-2027 */';
const integralCSSOriginal=readFileSync(integralCSSFile,'utf8');
const integralCSSBase=integralCSSOriginal.split(declinationMarker)[0].trimEnd();
const integralCSSCompiled=integralCSSBase+'\n\n'+declinationMarker+'\n'+readFileSync(declinationCSSFile,'utf8').trimEnd()+'\n\n'+
 '/* SDE DIGITAL 5.0 · Premium Experience */\n'+readFileSync('public/vitrine/sde-digital-5.css','utf8')+'\n\n'+readFileSync('public/vitrine/sde-design-5-1.css','utf8');
if(integralCSSCompiled!==integralCSSOriginal)writeFileSync(integralCSSFile,integralCSSCompiled);
versionnerHtml('public');
// Les pages publiques et privées sont publiées depuis le même répertoire Cloudflare.
function integrerToutesPages(dossier){
 for(const entree of readdirSync(dossier,{withFileTypes:true})){
  const chemin=`${dossier}/${entree.name}`;
  if(entree.isDirectory())integrerToutesPages(chemin);
  else if(entree.isFile()&&entree.name.endsWith('.html')&&!/offline/i.test(entree.name)){
   const actuel=readFileSync(chemin,'utf8');const final=installerCitadelleFinale(actuel);
   if(final!==actuel)writeFileSync(chemin,final);
  }
 }
}
integrerToutesPages('public');
console.log('Citadelle Céleste v3 installée sur tous les HTML publics et privés, sans toucher aux albums.');
console.log(`URLs CSS/JavaScript versionnées pour ${revision}.`);
