import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {JSDOM} from "jsdom";

const read=path=>readFileSync(path,"utf8");
const homepage=()=>new JSDOM(read("public/vitrine/portail.html"),{
 url:"https://mouvement-sde.org/",runScripts:"outside-only",pretendToBeVisual:true
});
import {documentDe,CSS_BRAISES} from "./helpers/braises.mjs";
test("Public 01 · Accueil : Ézéchiel 37, deux accès réels et le prochain rassemblement",()=>{
 const doc=documentDe("portail.html"),hero=doc.querySelector(".b-heros");
 assert.ok(hero);
 assert.match(hero.querySelector("h1").textContent,/Un réveil se lève/);
 assert.match(hero.querySelector(".b-surtitre").textContent,/Mouvement SDE · Ézéchiel 37/);
 assert.match(hero.querySelector(".b-heros-verset").textContent,/Ézéchiel 37:9/);
 assert.deepEqual([...hero.querySelectorAll(".b-actions a")].map(a=>a.getAttribute("href")),["/rejoindre","#rassemblements"]);
 assert.ok(doc.querySelector("[data-b-bandeau] [data-b-participer]"),"le prochain rassemblement n'est pas supprimé");
 assert.match(CSS_BRAISES(),/prefers-reduced-motion/);
});
test("Public 02 · Institution : histoire, leadership, pôles et gouvernance joignables",()=>{
 const doc=documentDe("portail.html"),m=documentDe("mouvement.html");
 assert.ok(doc.querySelector('a[href="/mouvement"]')&&doc.querySelector('a[href="/mouvement#leaders"]'));
 for(const id of ["histoire","leaders","poles","organigramme"])assert.ok(m.getElementById(id),id);
 assert.ok(m.querySelector('a[href="/gouvernance"]'));
 assert.match(doc.getElementById("poles").textContent,/Pôle 1 · REV/);
 assert.match(doc.getElementById("poles").textContent,/Pôle 5 · FDE/);
});
test("Public 03 · Espaces : chaque rubrique de l'accueil mène à une route existante, sans chiffre fictif",()=>{
 const doc=documentDe("portail.html");
 const routes=[...doc.querySelectorAll("main a[href^='/']")].map(a=>a.getAttribute("href").split("#")[0]);
 for(const r of ["/mouvement","/programmes","/aleph-12","/album-infire","/rejoindre","/priere","/soutenir","/temoignages","/pole-reveil"])assert.ok(routes.includes(r),r);
 const worker=read("src/worker.js");
 for(const r of new Set(routes))assert.ok(r==="/"||worker.includes('"'+r+'": "/vitrine/'),"route servie : "+r);
 assert.ok(!/\b(?:2\s?418|87\s?%|12\s?680\s?000)\b/.test(doc.body.textContent),"aucun KPI fictif");
});
test("Public 03/04 · Recherche et menu accessibles sur mobile et ordinateur, animations désactivables",()=>{
 const doc=documentDe("portail.html");
 assert.ok(doc.querySelector('.b-pied a[href="/rechercher"]'),"recherche du site joignable");
 assert.ok(doc.querySelector("#b-menu-bouton[aria-controls='b-tiroir']"),"menu mobile");
 assert.equal(doc.querySelectorAll(".b-nav a").length,6,"navigation ordinateur");
 assert.ok(doc.querySelector("[data-b-pause][aria-pressed]"),"pause des animations");
 assert.equal(doc.querySelectorAll('link[href*="sde-six-maquettes-2027.css"],link[href*="sde-digital-universe"]').length,0,"anciens calques retirés");
});
test("Privé 05 · Campus : progression du membre et validations du directeur, sans droits contournés",()=>{
 const source=read("frontend/operations.jsx");
 assert.match(source,/sde-campus-member-progress/);
 assert.match(source,/<progress min="0" max="100" value=\{Math\.min\(100,Math\.max\(0,Number\(pct\)\|\|0\)\)\}/);
 assert.match(source,/SOLDIERS CAMPUS · DIRECTION PÉDAGOGIQUE/);
 assert.match(source,/\/api\/mon-parcours-academy/);
 assert.match(source,/\/api\/pilotage-academy/);
 assert.match(source,/Love School · sur validation/);
 assert.match(source,/portal\.compte\.niveau>=2/);
});
test("Privé 06 · Command Center et cinq onglets : outils réels, habilitations préservées",()=>{
 const source=read("frontend/operations.jsx"),shell=read("frontend/reference-shell.jsx");
 assert.match(source,/S\.D\.E · GOUVERNANCE & SERVICE/);
 assert.match(source,/\/api\/tableau-de-bord/);
 assert.match(source,/\['finance-direction','Finances & missions'\]/);
 assert.match(shell,/account\.niveau>=2\?\['finance-direction','Finances','money'\]:\['scanner','Pointages','qr'\]/);
 assert.match(shell,/<span>Plus<\/span>/);
 assert.match(read("frontend/reference.css"),/sde-campus-admin-hero/);
 assert.match(read("frontend/reference.css"),/sde-command-center/);
});
test("SDE 2027 · les six interfaces actives chargent la même charte desktop/mobile",()=>{
 assert.ok(documentDe("portail.html").querySelector('link[href^="/vitrine/braises/braises.css"]'),"accueil public : charte de la refonte");
 const paths=[
  "public/vitrine/academy.html",        // présentation publique Academy
  "public/index.html",                  // /mon-espace et /administration protégés
  "public/vitrine/sde-academy-parcours.html", // campus authentifié
  "public/vitrine/academy-enseignants.html",  // studio authentifié
  "public/vitrine/connexion-unifiee.html"     // /portail -> connexion
 ];
 for(const path of paths){
  const html=read(path);
  assert.match(html,/\/vitrine\/sde-citadelle-celeste-2027\.css\?v=[a-zA-Z0-9]+/,
   "charte absente : "+path);
  assert.equal((html.match(/sde-citadelle-celeste-2027\.css/g)||[]).length,1,
   "une seule feuille de design : "+path);
 }
 const css=read("public/vitrine/sde-citadelle-celeste-2027.css");
 for(const scope of [
  "body.sde-2027-reference", "body.sde-reference-login",
  "body.sde-v5-academy-public", "body.sde-campus-student",
  "body.sde-direct", "body.sde-direct-admin"
 ])assert.ok(css.includes(scope), "portée absente : "+scope);
 assert.match(css,/@media\(max-width:699px\)/);
 assert.match(css,/@media\(max-width:390px\)/);
 assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
 assert.match(css,/:focus-visible/);
 assert.match(css, /\[hidden\]\{display:none!important\}/);
});
test("SDE 2027 · la charte vise les vraies routes sans ouvrir les espaces protégés",()=>{
 const worker=read("src/worker.js");
 assert.match(worker,/return assetPortail\("\/vitrine\/portail\.html"\)/);
 assert.match(worker,/const fichier = p\.endsWith\("\/os-v31"\)\?"\/os-v31\/index\.html":"\/index\.html"/);
 assert.match(worker,/const fichierAcademy = p\.endsWith\("\/academy"\)\?"\/vitrine\/sde-academy-parcours\.html"/);
 assert.match(worker,/if \(!u\.connecte\)/);
 assert.match(worker,/if \(p\.startsWith\("\/administration"\) && u\.niveau < 1\)/);
 const app=read("public/index.html");
 assert.match(app,/\/vitrine\/sde-citadelle-celeste-2027\.css/);
 const academy=read("public/vitrine/sde-academy-parcours.html");
 assert.match(academy,/progression affichée ci-dessous provient de vos résultats réels/i);
});
test("Accueil : quatre accès membres et publics visibles et la devise fondatrice",()=>{
 const doc=documentDe("portail.html");
 assert.match(doc.querySelector(".b-heros").textContent,/Ézéchiel 37/);
 const entete=[...doc.querySelectorAll(".b-entete a")].map(a=>a.getAttribute("href"));
 for(const r of ["/mouvement","/rejoindre","/programmes","/portail"])assert.ok(entete.includes(r),r);
 assert.equal(doc.querySelectorAll(".b-heros .b-actions a").length,2,"deux actions principales");
 assert.match(doc.body.textContent,/Rassembler[\s\S]*Former[\s\S]*Réveiller[\s\S]*Envoyer/);
});
test("Citadelle v2 · Campus, connexion, membre et commandement rendent des compositions distinctes",()=>{
 const school=new JSDOM(read("public/vitrine/academy.html")).window.document;
 assert.ok(school.querySelector('.sa-premium-preview[data-sde-visible-revision="citadelle-2027-v2"]'));
 const login=new JSDOM(read("public/vitrine/connexion-unifiee.html")).window.document;
 assert.match(login.querySelector('.sde-citadelle-login-badge')?.textContent||"",/SDE DIGITAL 2027/);
 assert.ok(login.querySelector("#form-connexion"),"formulaire de connexion original conservé");
 const code=read("frontend/operations.jsx");
 assert.match(code,/className="sde-citadelle-member-cover"/);
 assert.match(code,/className="sde-citadelle-command-launch sde23-command-access"/);
 assert.match(code,/portal\.compte\.niveau>=2&&<button type="button" onClick=\{\(\)=>portal\.selectionner\('finance-direction'\)\}/);
 assert.match(code,/portal\.selectionner\('academie'\)/);
 assert.match(code,/portal\.selectionner\('rendezvous'\)/);
 const styles=read("public/vitrine/sde-citadelle-celeste-2027.css");
 for(const name of [".sde-vision-wordmark",".sde-citadelle-quicknav-items",".sde-citadelle-member-cover",".sde-citadelle-command-launch",".sde-citadelle-login-badge"]){
  assert.ok(styles.includes(name),"règles visuelles absentes: "+name);
 }
 assert.match(styles,/@media\(max-width:699px\)/);
});
test("Recette 2027 · contrastes réels et contrôles mobiles corrigés",()=>{
 const css=read("public/vitrine/sde-citadelle-celeste-2027.css");
 const shell=read("public/vitrine/sde-shell-public.js");
 const sw=read("public/sw-public.js");
 const audit=read("scripts/audit-public-mobile.mjs");
 assert.match(css,/\.sa-premium-grid \.sa-premium-card summary strong\{/);
 assert.match(css,/-webkit-text-fill-color:#142641!important/);
 assert.match(css,/\.ref-access-targets button\[aria-pressed="true"\]\{/);
 assert.match(css,/-webkit-text-fill-color:#132139!important/);
 assert.match(css,/\.sde-shell-portal-label/);
 assert.match(css,/\.sde-reader-tools\{\s*bottom:calc\(84px \+ env\(safe-area-inset-bottom,0px\)\)!important/);
 assert.match(shell,/sde-shell-portal-label","Mon espace"/);
 assert.match(sw,/sde-public-shell-20261113-unique-source-v3/);
 assert.match(audit,/CONTRASTE_NAV_SDE/);
 assert.match(audit,/visualQA\.contrast<4\.5/);
});
test("Citadelle mobile · illustration officielle sans photographie d'album en couverture",()=>{
 const css=read("public/vitrine/sde-citadelle-celeste-2027.css");
 const audit=read("scripts/audit-public-mobile.mjs");
 const svg=read("public/vitrine/illus/citadelle-celeste.svg");
 const mobile=readFileSync("public/vitrine/photos/hero-sde-640.webp");
 const desktop=readFileSync("public/vitrine/photos/hero-sde-1280.webp");
 assert.match(css,/--sde-citadel-art:url\("\/vitrine\/illus\/citadelle-celeste\.svg"\)/);
 assert.match(css,/background:linear-gradient\(90deg,[^;]*var\(--sde-citadel-art\)/);
 assert.match(audit,/row\.heroBgMobile\|\|''\)\.includes\('citadelle-celeste-sde\.png'\)/);
 assert.match(svg,/<svg[^>]+viewBox="0 0 1600 900"/);
 assert.match(svg,/fortress/);
 assert.ok(mobile.length<48000,"ancienne vignette mobile préservée");
 assert.ok(mobile.length<desktop.length,"les fichiers anciens restent optimisés pour les albums");
});
test("Doctrine SDE 2027 · six axes exacts dans leur ordre officiel",()=>{
 const doc=new JSDOM(read("public/vitrine/mouvement.html")).window.document;
 const labels=[...doc.querySelectorAll('#axes ol.six-axes > li h3')].map(x=>x.textContent.trim());
 const descriptions=[...doc.querySelectorAll('#axes ol.six-axes > li p')].map(x=>x.textContent.trim()).slice(1);
 assert.deepEqual(labels,[
  "Rassembler et Unir","Former","Réveiller","Restaurer","Équiper","Envoyer"
 ]);
 assert.deepEqual(descriptions,[
  "Enraciner dans la Parole","Ranimer la flamme de l'Esprit",
  "Guérir, relever, rétablir","Armer pour le combat","Partir vers les nations"
 ]);
 assert.match(doc.querySelector("#titre-axes").textContent,/Six axes pour former un soldat/);
 assert.ok(!doc.body.textContent.includes("Cinq axes"));
 assert.equal(doc.querySelectorAll('link[href*="braises/braises.css"]').length,1);
 const main=read("public/index.html");
 assert.match(main,/Rassembler et Unir · Former · Réveiller · Restaurer · Équiper · Envoyer/);
 assert.doesNotMatch(main,/Réveiller · Restaurer · Former · Équiper · Envoyer/);
});
test("Captures SDE · corrections réelles chargées sur les bons écrans",()=>{
 const page=read("public/index.html");
 const css=read("public/vitrine/sde-citadelle-celeste-2027.css");
 // Vérifier l'en-tête réel du portail, pas la chaîne HTML de copie hors ligne.
 const head=page.slice(0,page.indexOf('<script>/* Palette des espaces privés'));
 const position=head.indexOf('/vitrine/sde-citadelle-celeste-2027.css');
 const old=head.indexOf('/vitrine/sde-command-v4.css');
 assert.ok(position>old&&old>0,"feuille correctrice chargée APRÈS les styles du portail");
 for(const selector of [
  "#axes ol.six-axes","#axes ol.six-axes > li",
  ".sde-citadelle-command-launch > button > svg",
  ".sde-citadelle-command-launch > button > span",
  "#main .view .list .row .row-t",
  "#main .view .list .row .row-m",
  "#main .view .stat-v",
  "#main .view .card .bar-top",
  "#main .view .seg button",
  "#sheet .sheet-b .vy-t"
 ]){
  assert.ok(css.includes(selector),"contraste/cadrage absent: "+selector);
 }
 assert.match(css,/max-width:700px/);
 assert.match(css,/max-width:540px/);
 assert.match(css,/max-width:640px/);
 assert.match(css,/webkit-text-fill-color:/);
 assert.match(css,/min-height:44px!important/);
});
