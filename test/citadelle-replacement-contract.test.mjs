import test from "node:test";
import {JSDOM} from "jsdom";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const vitrine = "public/vitrine";
const legacyThemes = ["sde-hybride-integral-2027.css", "sde-recette-captures-20261113.css"];
const citadelleTheme = "/vitrine/sde-citadelle-celeste-2027.css";
const read = (path) => readFileSync(path, "utf8");
const htmlFiles = ["public/index.html", ...readdirSync(vitrine).filter((name) => name.endsWith(".html")).map((name) => join(vitrine, name))];
const finalThemePages = htmlFiles.filter((file) => read(file).includes(citadelleTheme));

test("Citadelle remplace le dernier calque hérité sur chaque écran concerné", () => {
  assert.ok(finalThemePages.length > 0, "Le contrat doit couvrir les pages qui chargent le thème Citadelle.");
  for (const file of finalThemePages) {
    const html = read(file);
    const count = html.split(citadelleTheme).length - 1;
    assert.equal(count, 1, `${file} doit charger une seule feuille Citadelle finale.`);
    for (const legacy of legacyThemes) {
      assert.equal(html.includes(legacy), false, `${file} ne doit plus charger ${legacy}.`);
    }
  }
});

test("le manifeste de cache ne référence aucun calque visuel retiré", () => {
  for (const file of ["public/sw.js", "public/sw-public.js", "public/vitrine/sw-public.js"]) {
    const source = read(file);
    for (const legacy of legacyThemes) {
      assert.equal(source.includes(legacy), false, `${file} référence encore ${legacy}.`);
    }
  }
});

test("le thème Citadelle porte les jetons, le focus et le mode de mouvement réduit", () => {
  const path = "public/vitrine/sde-citadelle-celeste-2027.css";
  assert.ok(existsSync(path), "La feuille Citadelle finale doit exister.");
  const css = read(path);
  for (const token of ["#071226", "#f4ebdd", "#d8b455", "#3a245f", "#405a45", ":focus-visible", "prefers-reduced-motion"]) {
    assert.ok(css.includes(token), `Jeton ou garantie d’accessibilité absent : ${token}.`);
  }
});

test("la Porte de la Citadelle garde six axes officiels et deux appels héro maximum", () => {
  const home = read("public/vitrine/portail.html");
  const axes = ["Rassembler et Unir", "Former", "Réveiller", "Restaurer", "Équiper", "Envoyer"];
  for (const axis of axes) assert.ok(home.includes(axis), `Axe officiel absent : ${axis}.`);
  const hero = home.match(/<section class="ap-hero[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.ok(hero, "Le héros public doit rester identifiable.");
  assert.ok((hero.match(/class="ap-btn/g) ?? []).length <= 2, "Le héros ne doit proposer que deux actions primaires.");
});

test("le portail est l'unique entrée membre et la connexion reste isolée", () => {
  const publicHtml = ["portail.html", "mouvement.html", "programmes.html", "projets.html", "prieres.html", "ressources.html", "soutenir.html", "rejoindre.html"].map((name) => read(join(vitrine, name))).join("\n");
  assert.equal(publicHtml.includes('href="/mon-espace"'), false, "Aucun ancien point d’entrée membre ne doit être exposé.");
  assert.ok(publicHtml.includes('href="/portail"'), "Le point d’entrée membre /portail doit être disponible.");
  const login = read("public/vitrine/connexion-unifiee.html");
  assert.equal(login.includes('class="site-header"'), false, "La connexion ne doit pas rendre l’en-tête public.");
  assert.equal(login.includes("sde-public-bottom-nav"), false, "La connexion ne doit pas rendre la navigation basse publique.");
});

test("les gabarits privés ne rendent ni navigation publique ni métriques inventées", () => {
  for (const file of ["public/index.html", "public/vitrine/tableau-membre.html", "public/vitrine/tableau-administration.html"]) {
    const html = read(file);
    assert.equal(html.includes("sde-public-bottom-nav"), false, `${file} ne doit pas embarquer la navigation publique.`);
    assert.equal(/(?:membres actifs|présences|missions|intercession)\s*[:=]\s*\d+/i.test(html), false, `${file} ne doit pas figer de KPI privé.`);
  }
});


test("La Citadelle Céleste v3 est compilée comme unique charte finale de toutes les pages", () => {
  const build = read("scripts/build-experience.mjs");
  assert.ok(build.includes("integrerToutesPages('public')"));
  assert.ok(build.includes("installerCitadelleFinale"));
  assert.ok(build.includes("citadelStylePath+'?v='+revision"));
  const home = read("public/vitrine/portail.html");
   assert.ok(home.includes("SOLDATS DE L’ÉTERNEL"));
   assert.ok(home.includes("Mouvement S.D.E. · Ézéchiel 37"));
   assert.ok(home.includes("Mouvement Prophético-Apostolique<br>Soldats de l’Éternel, S.D.E · Abidjan"));
   assert.ok(home.includes('<section class="sde-pixel-showcase"'),"La couverture est présente dans le HTML initial");
   assert.equal((home.match(/class="sde-ref-hub-links"/g)||[]).length,1);
   assert.equal((home.match(/class="sde-ref-program-strip"/g)||[]).length,1);
  const css = read("public/vitrine/sde-citadelle-celeste-2027.css");
  assert.ok(css.includes("/vitrine/illus/citadelle-celeste.svg"));
  assert.ok(css.includes("Plus Jakarta Sans"));
  assert.ok(existsSync("public/vitrine/illus/citadelle-celeste.svg"));
});

test("les quatre portes de la Citadelle sont quatre cartes tactiles réellement responsives", () => {
 const home=read("public/vitrine/portail.html");
 const css=read("public/vitrine/sde-citadelle-celeste-2027.css");
 const quick=home.match(/<section class="sde-citadelle-quicknav"[\s\S]*?<\/section>/)?.[0]||"";
 assert.ok(quick,"Section quatre portes absente");
 assert.deepEqual([...quick.matchAll(/<a href="([^"]+)"/g)].map(m=>m[1]),["/mouvement","/contact#rejoindre","/programmes#agenda","/portail"]);
 assert.ok(css.includes("RÉPARATION CITADELLE v3.2"));
 assert.match(css,/nav\.sde-citadelle-quicknav-items\s*\{[\s\S]*?grid-template-columns:repeat\(4,minmax\(0,1fr\)\)!important/);
 assert.match(css,/@media\(max-width:760px\)[\s\S]*?nav\.sde-citadelle-quicknav-items\s*\{\s*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important/);
 assert.match(css,/nav\.sde-citadelle-quicknav-items > a\s*\{[\s\S]*?display:flex!important/);
 assert.match(css,/nav\.sde-citadelle-quicknav-items > a strong\s*\{[\s\S]*?text-decoration:none!important/);
});

test("les liens mobiles de navigation, fil d’Ariane et confidentialité offrent 44px",()=>{
 const css=read("public/vitrine/sde-citadelle-celeste-2027.css");
 assert.ok(css.includes("Citadelle v3.3"));
 assert.match(css,/@media \(max-width:800px\)/);
 assert.match(css,/nav a,footer a,\.sde-crumbs a,\.fil-ariane a,\.breadcrumbs a,a\[href="\/confidentialite"\]/);
 assert.match(css,/min-width:44px!important/);
 assert.match(css,/min-height:44px!important/);
});

test("Référence V4 : source graphique publique et privée réellement chargée en dernier",()=>{
 const source=read("scripts/build-experience.mjs");
 const css=read("public/vitrine/sde-citadelle-reference-v4.css");
 const js=read("public/vitrine/sde-citadelle-reference-v4.js");
 const publicNav=read("public/vitrine/sde-shell-public.js");
 const privateNav=read("public/vitrine/portail-direct.js");
 assert.match(source,/referenceStylePath/);
 assert.match(source,/referenceScriptPath/);
 assert.match(source,/data-sde-citadel-integral="v4"/);
 assert.match(css,/--cit-castle:url\("\/vitrine\/illus\/citadelle-celeste\.svg"\)/);
 assert.match(css,/sde-ref-metrics/);
 assert.match(css,/sde-ref-member-shortcuts/);
 assert.match(css,/grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(js,/querySelectorAll\("\.chiffres \.chiffre"\)/);
 assert.match(js,/if\(!value\|\|value==="—"\)continue/);
 assert.match(js,/querySelector\("#sde-personal-card"\)/);
 for(const heading of ["Accueil","Le Mouvement","Programmes","Nos 5 Pôles","Missions","Soutenir"])assert.ok(publicNav.includes(',"'+heading+'"]'),heading);
 assert.ok(publicNav.includes('title:"Médias & Ressources"'),"Ressources accessibles dans le tiroir Plus");
 assert.match(privateNav,/\["engagements","Missions","missions"\]/);
 assert.doesNotMatch(js,/4328|\b521\b|67%/);
});


test("Citadelle V4 : bouton de recherche tactile 48px et grille Soutenir stable avant montage",()=>{
 const css=read("public/vitrine/sde-citadelle-reference-v4.css");
 assert.match(css,/a\.sde-shell-search\s*\{[\s\S]*?width:48px!important;[\s\S]*?height:48px!important;/);
 assert.match(css,/body\[data-sde-page="soutenir"\] \.sde-donation-overview\s*\{[\s\S]*?grid-template-columns:minmax\(0,1\.07fr\) minmax\(320px,\.93fr\)!important;/);
 assert.match(css,/body\[data-sde-page="soutenir"\] \.sde-donation-overview #formulaire\s*\{[\s\S]*?position:sticky!important;/);
});


test("La maquette source comporte six icônes SVG SDE, sans glyphes de remplacement",()=>{
 const html=read("public/vitrine/portail.html");
 const css=read("public/vitrine/sde-citadelle-reference-v4.css");
 const axes=html.match(/<div class="sde-citadel-axes"[\s\S]*?<\/div>/)?.[0]||"";
 assert.equal((axes.match(/class="sde-axis-icon"/g)||[]).length,6);
 assert.equal((axes.match(/<svg viewBox="0 0 24 24"/g)||[]).length,6);
 assert.match(css,/\.sde-citadel-axis::before\s*\{\s*content:none!important;/);
 assert.match(css,/\.sde-citadel-axis:nth-child\(4\) \.sde-axis-icon/);
});


test("V4 : doctrine six axes contrastée, liens mobile et commandes cartographiques touchables",()=>{
 const css=read("public/vitrine/sde-citadelle-reference-v4.css");
 const shell=read("public/vitrine/sde-shell-public.css");
 assert.match(css,/body\[data-sde-page="mouvement"\] #axes ol\.six-axes > li\s*\{[\s\S]*?background:#faf7f0!important;/);
 assert.match(css,/nav\.sde-crumbs a/);
 assert.match(css,/\.sde-privacy-note a/);
 assert.match(css,/button\[data-geo-view\]/);
 assert.match(css,/button\[data-geo-fullscreen\]/);
 assert.match(shell,/Accès mobile accessibles dès le premier rendu/);
});


test("Citadelle V4 : hamburger mobile fonctionnel et deux vrais boutons compacts sur ordinateur",()=>{
 const js=read("public/vitrine/sde-shell-public.js");
 const css=read("public/vitrine/sde-citadelle-reference-v4.css");
 const audit=read("scripts/audit-public-mobile.mjs");
 assert.match(js,/hamburger:"M4 6h16M4 12h16M4 18h16"/);
 assert.match(js,/rubriques\.prepend\(icon\("hamburger"\)\)/);
 assert.match(css,/\.sde-citadel-actions > \.ap-btn\s*\{[\s\S]*?flex:0 0 auto!important;/);
 assert.match(css,/\.sde-shell-head-actions \.sde-shell-search\s*\{[\s\S]*?display:none!important;/);
 assert.match(css,/\.sde-shell-head-actions \.sde-shell-rubriques\s*\{[\s\S]*?width:48px!important;/);
 assert.ok(audit.includes("innerWidth<=900?'.sde-shell-rubriques':'.sde-shell-search'"));
});

test("Citadelle V4 : aucun double tableau de bord historique au-dessus des cartes",()=>{
 const js=read("public/vitrine/sde-citadelle-reference-v4.js");
 const css=read("public/vitrine/sde-citadelle-reference-v4.css");
 assert.match(js,/const legacy=\[\.\.\.view\.children\]\.filter\(node=>node!==deck\)/);
 assert.match(js,/elt\("details","sde-ref-operational"\)/);
 assert.match(js,/for\(const node of legacy\)content\.append\(node\)/);
 assert.match(js,/view\.querySelectorAll\("\.prio \.prio-i"\)/);
 assert.match(js,/network\.querySelector\("a"\)\.href="\/reseau"/);
 assert.doesNotMatch(js,/4328|\b521\b|67%/);
 assert.ok(css.includes("sde-ref-alert-list"));
 assert.ok(css.includes("sde-ref-operational-content"));
});


test("Citadelle V4.2 : paysage illustré cinématique dans le public et le privé, albums intacts",()=>{
 const css=read("public/vitrine/sde-citadelle-reference-v4.css");
 const imagePath="public/vitrine/illus/citadelle-celeste-cinema.avif";
 assert.ok(existsSync(imagePath),"L'image cinématique AVIF manque.");
 const bytes=readFileSync(imagePath);
 assert.equal(bytes.toString("ascii",4,8),"ftyp","L'image doit être un conteneur AVIF valide.");
 assert.ok(bytes.length>=1500&&bytes.length<15000,"Illustration cinématique optimisée mobile");
 assert.match(css,/--cit-cinema:url\("\/vitrine\/illus\/citadelle-celeste-cinema\.avif"\)/);
 for(const selector of ["sde-premium-home .ap-hero","sde-direct-member #main .esp-id","sde-tableau .sde-dash-main::before"]){
  assert.ok(css.includes(selector),selector);
 }
 assert.ok(css.includes("var(--cit-cinema) 62% 50%/cover"));
 assert.doesNotMatch(css,/--cit-cinema:url\("\/vitrine\/photos\//);
});


test("La page membre utilise désormais directement la Citadelle V4 et ses vraies données",()=>{
 const jsx=read("frontend/operations.jsx");
 const css=read("public/vitrine/sde-citadelle-reference-v4.css");
 const member=jsx.slice(jsx.indexOf("function SoldierSpace("),jsx.indexOf("function Adhesions("));
 assert.match(member,/data-sde-refonte="citadelle-v4"/);
 assert.doesNotMatch(member,/sde23-member-journey|refonte-2plus3-2027/);
 assert.match(member,/sde-citadel-member-hero/);
 assert.match(member,/sde-citadelle-member-cover/);
 assert.match(member,/className="sv-tile sv-tile--event"/);
 assert.match(member,/className="sv-tile sv-tile--academy"/);
 assert.match(member,/className="sv-tile sv-tile--mission"/);
 assert.match(member,/portal\.selectionner\('engagements'\)/);
 assert.match(member,/c\?\.matricule/);
 assert.match(member,/qr&&<img src={qr}/);
 assert.match(css,/--cit-cinema/);
 assert.match(css,/\.sde-citadel-member-v4 \.soldier-card\.sv-card/);
 assert.match(css,/\.sde-citadel-member-v4 \.sv-tiles \.sv-tile/);
});


test("Maquette de référence 14/11 : partagée par le site public et l'application sans comptes fictifs",()=>{
 const build=read("scripts/build-experience.mjs");
 const css=read("public/vitrine/sde-reference-maquette-2026.css");
 const js=read("public/vitrine/sde-reference-maquette-2026.js");
 assert.ok(build.includes("screenshotStylePath")&&build.includes("screenshotScriptPath"));
 assert.ok(build.includes("integrerToutesPages('public')"));
 for(const selector of ["sde-ref-hub-links","sde-ref-program-strip","sde-ref-member-shortcuts-grid","sde-ref-command"]){
  assert.ok(css.includes(selector),selector);
 }
 for(const route of ["/academy","/soldiers-tv","/missions-humanitaires","/priere","/programmes"]){
  assert.ok(js.includes(route),"Lien public manquant "+route);
 }
 assert.match(css,/max-width:760px/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(js,/querySelector\("#nav"\)/);
 assert.doesNotMatch(js,/87 membres|156 apprenants|421 sujets/);
 assert.ok(js.includes("if(h&&h.textContent!==target)"),"Observateur de mutation idempotent");
});


test("la maquette du 14 novembre garde le design responsive sur les deux espaces sans simuler de données", () => {
  const css = read("public/vitrine/sde-reference-maquette-2026.css");
  assert.ok(css.includes("SDE MAQUETTE 14 NOV — FIN DE CASCADE"), "Le dernier calque de référence doit être chargé.");
  assert.ok(css.includes("body.sde-2027-reference.sde-premium-home .ap-hero"), "Composition du site public manquante.");
  assert.ok(css.includes("body.sde-tableau .sde-dash-shell"), "Composition du tableau de bord sécurisé manquante.");
  assert.ok(css.includes("body.sde-direct #main .sde-ref-cards"), "Composition du portail privé historique manquante.");
  assert.ok(css.includes("@media(max-width:760px)"), "Règles mobiles essentielles manquantes.");
  assert.ok(css.includes("prefers-reduced-motion"), "Réduction des animations manquante.");
  const build = read("scripts/build-experience.mjs");
  assert.ok(build.includes("sde-reference-maquette-2026.css"), "La maquette doit figurer en dernière couche compilée.");
  const worker = read("src/worker.js");
  assert.ok(worker.includes("REGLES"), "Les contrôles d'accès serveur doivent être conservés.");
});

test("La couverture cinématique est l'image finale sur les écrans mobiles et tablettes",()=>{
 const css=read("public/vitrine/sde-reference-maquette-2026.css");
 const cut=css.lastIndexOf("/* SDE RECETTE MOBILE 15 NOV — RESTAURER LA COUVERTURE CINÉMATIQUE */");
 assert.ok(cut>0,"Le correctif de priorité CSS mobile doit être présent en dernier.");
 const final=css.slice(cut);
 assert.match(final,/@media\(max-width:860px\)/);
 assert.match(final,/body\.sde-2027-reference\.sde-premium-home \.ap-hero/);
 assert.match(final,/background-image:[^;]*citadelle-celeste-cinema\.avif/);
 assert.doesNotMatch(final,/hero-sde-(?:640|1280)\.webp/);
 assert.ok(existsSync("public/vitrine/illus/citadelle-celeste-cinema.avif"));
});

test("les écrans du 14 novembre sont compilés en dernier et consomment les API protégées existantes", () => {
 const build=read("scripts/build-experience.mjs");
 const css=read("public/vitrine/sde-maquettes-integrales.css");
 const js=read("public/vitrine/sde-maquettes-integrales.js");
 assert.doesNotThrow(()=>new Function(js),"La syntaxe JS de la maquette doit être valide");
 assert.ok(build.includes("integralStylePath+'?v='+revision"),"CSS intégral absent du build");
 assert.ok(build.includes("integralScriptPath+'?v='+revision"),"JS intégral absent du build");
 for(const fragment of ["sde-px-member-cover","sde-px-profile-cover","sde-px-calendar-grid","sde-px-news-card","sde-px-progress-ring","@media(max-width:760px)"]) {
  assert.ok(css.includes(fragment),fragment+" manque à la maquette");
 }
 for(const api of ["/api/moi","/api/mon-espace","/api/mon-parcours-academy","/api/actualites","/api/mon-historique"]) {
  assert.ok(js.includes(api),"API de lecture autorisée absente : "+api);
 }
 for(const view of ["agenda","actualites","parcours","profil"]) {
  assert.ok(js.includes(view),"Écran incomplet : "+view);
 }
 assert.equal(/(?:membres actifs|apprenants|sujets d’intercession)\s*[:=]\s*\d+/i.test(js),false,"Les faux KPI sont interdits.");
 assert.ok(js.includes('if(!auth?.connecte)return'),"Les données privées ne se chargent qu'après vérification de session.");
});


test("les écrans privés injectés utilisent une vraie session et réagissent au calendrier", async () => {
 const dom=new JSDOM(read("public/vitrine/tableau-membre.html"),{
  url:"https://app.mouvement-sde.org/mon-espace",runScripts:"outside-only"
 });
 const w=dom.window;
 w.fetch=async url=>{
  const path=String(url);
  const data=path==="/api/moi"?{connecte:true,niveau:0,nom:"Soldat de test"}:
   path==="/api/mon-espace"?{membre:{nom:"Exemple",prenoms:"A",matricule:"SDE-TEST",fonction:"Soldat",statut:"Actif",pole:"REV"}}:
   path==="/api/mon-parcours-academy"?{formations:1,modulesFaits:4,modulesTotal:8,pourcentage:50,parcours:[]}:
   path==="/api/actualites"?{annonces:[{type:"annonce",titre:"Communiqué officiel",contenu:"Information disponible",date:"2026-11-14"}],
    evenements:[{type:"evenement",titre:"TPA",date:"2026-12-18",heure:"20h00"}]}:
   path==="/api/mon-historique"?{presences:[{etat:"P"}]}:{};
  return {ok:true,json:async()=>data};
 };
 w.eval(read("public/vitrine/sde-maquettes-integrales.js"));
 w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
 await new Promise(resolve=>setTimeout(resolve,35));
 const d=w.document;
 assert.ok(d.querySelector('[data-section="agenda"] .sde-px-calendar-grid'));
 assert.ok(d.querySelector('[data-section="actualites"] .sde-px-news-filter'));
 assert.ok(d.querySelector('[data-section="parcours"] .sde-px-progress-ring'));
 assert.equal(d.querySelector("#sde-px-ring strong")?.textContent,"50%");
 assert.equal(d.querySelector("#sde-px-profile-name")?.textContent,"A Exemple");
 assert.ok(d.querySelectorAll(".sde-px-news-card").length>0);
 const before=d.querySelector("#sde-px-month-name")?.textContent;
 d.querySelector('[data-month="1"]')?.click();
 assert.notEqual(d.querySelector("#sde-px-month-name")?.textContent,before,"Le calendrier change réellement de mois.");
 dom.window.close();
});


test("le bandeau des six missions réserve sa place avant le premier rendu tablette",()=>{
 const html=read("public/vitrine/portail.html");
 const js=read("public/vitrine/sde-maquettes-integrales.js");
 const css=read("public/vitrine/sde-maquettes-integrales.css");
 assert.ok(html.includes('<section class="sde-px-mission-hero"'),"Le bandeau doit être statique dans le HTML, pas inséré tardivement");
 assert.ok(html.includes("Rassembler · Former · Réveiller · Restaurer · Équiper · Envoyer"),"Les six étapes sont présentes et accessibles");
 assert.ok(js.includes('if(!$(".sde-px-missionline"))'),"Le JS doit rester idempotent et ne pas décaler le contenu");
 assert.ok(css.includes("Réserve de hauteur au premier rendu tablette"),"Le header doit réserver sa hauteur avant le paint");
});


test("logo officiel SDE flamme rouge et or commun au site public et aux écrans privés",()=>{
 const logo=readFileSync("public/vitrine/logo-sde.webp");
 assert.equal(logo.toString("ascii",0,4),"RIFF","Logo officiel WebP valide");
 assert.equal(logo.toString("ascii",8,12),"WEBP","Logo officiel WebP valide");
 assert.ok(logo.byteLength>5000,"Logo optimisé présent");
 const js=read("public/vitrine/sde-maquettes-integrales.js");
 const css=read("public/vitrine/sde-maquettes-integrales.css");
 const shell=read("public/vitrine/sde-shell-public.js");
 assert.ok(js.includes('img.src="/vitrine/logo-sde.webp"'),"Image officielle dans les en-têtes");
 assert.ok(js.includes('img.dataset.sdeOfficialLogo="true"'),"Montage de marque idempotent");
 assert.ok(shell.includes('img.src="/vitrine/logo-sde.webp"'),"En-tête du site public");
 assert.ok(shell.includes('<img src="/vitrine/logo-sde.webp"'),"Pied de page du site public");
 assert.ok(css.includes('background-image:url("/vitrine/logo-sde.webp")!important'),"Logo officiel dans la barre latérale privée");
 assert.ok(!js.includes("blason-maquette-sde.webp"),"L’ancien blason ne doit plus remplacer le logo");
 assert.ok(!css.includes("blason-maquette-sde.webp"),"Le blason de la maquette ne doit plus être visible");
 for(const file of [
   "public/vitrine/tableau-membre.html",
   "public/vitrine/tableau-administration.html",
   "public/vitrine/connexion-unifiee.html",
   "public/vitrine/espace-membre.html"
 ])assert.ok(read(file).includes('src="/vitrine/logo-sde.webp"'),file+" utilise le logo officiel");
 assert.ok(js.includes('return /^[a-zA-Z0-9_-]{8,80}$/.test(id)?"/_blob/"'),"La photo du membre demeure personnelle");
 assert.ok(css.includes('@media(max-width:760px)'),"Logo responsive sur téléphone");
});

test("le commandement ne présente pas une capture de démonstration comme tableau de bord", () => {
 const css = read("public/vitrine/sde-citadelle-celeste-2027.css");
 assert.equal(css.includes("url('/vitrine/maquettes/command-center-sde.png')"), false,
  "Les chiffres et contrôles d'exemple de la maquette ne doivent pas apparaître dans l'espace réel.");
 assert.ok(existsSync("public/vitrine/maquettes/command-center-sde.png"),
  "La référence approuvée doit rester conservée sans modification.");
});

test("les cartes ivoire utilisent leur couleur de texte et non le remplissage clair hérité", () => {
 const css=read("public/vitrine/sde-citadelle-celeste-2027.css");
 const rules=[...css.matchAll(/[^{}]*:is\(\.ap-panel,\.ap-next,\.ap-upcoming,\.ap-mission,\.sde-initiative-card,\.sde-premium-pillar\) :is\(h2,h3,strong,p,span,small\)\{([^}]*)\}/g)];
 assert.ok(rules.length>0);
 for(const rule of rules)assert.match(rule[1],/-webkit-text-fill-color:currentColor!important/);
});


test("Citadelle : seuls les indicateurs navigables sont des boutons et utilisent le routeur", () => {
 const dom=new JSDOM(`<!doctype html><body class="sde-direct"><main id="main"><div class="view"><div class="acc-hero"></div><div class="chiffres"><div class="chiffre" data-vue="agenda"><b>12</b><span class="chiffre-l">Rendez-vous</span></div><div class="chiffre"><b>5</b><span class="chiffre-l">Indicateur informatif</span></div><div class="chiffre"><b>—</b></div></div></div></main></body>`,{runScripts:"outside-only"});
 try {
  const calls=[];
  dom.window.SDEPortal={selectionner:(route,options)=>calls.push([route,options.userInitiated])};
  dom.window.eval(read("public/vitrine/sde-citadelle-reference-v4.js"));
  if(!dom.window.document.querySelector(".sde-ref-command"))dom.window.document.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
  const tiles=[...dom.window.document.querySelectorAll(".sde-ref-metric")];
  assert.equal(tiles.length,2);
  assert.equal(tiles[0].tagName,"BUTTON");
  assert.equal(tiles[1].tagName,"DIV");
  assert.equal(tiles[1].tabIndex,-1);
  tiles[0].click();
  assert.deepEqual(calls,[["agenda",true]]);
  tiles[1].click();
  assert.equal(calls.length,1);
 } finally {dom.window.close();}
});
