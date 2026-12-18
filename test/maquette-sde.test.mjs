import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=f=>readFileSync(f,"utf8");
const ops=read("frontend/operations.jsx"),shell=read("frontend/reference-shell.jsx"),css=read("frontend/reference.css"),direct=read("public/vitrine/portail-direct.js"),worker=read("src/worker.js");
import {PAGES_BRAISES,estBraises,documentDe,CSS_BRAISES} from "./helpers/braises.mjs";
test("maquette : menu administrateur, citation et sous-titre du poste de commandement",()=>{
 for(const l of ["'Vue générale'","'Membres'","'Pôles'","'Communication'"])assert.ok(shell.includes(l),l);
 assert.ok(shell.includes("Des outils au service d’une vision éternelle."));
 assert.ok(ops.includes("Superviser · Coordonner · Faire grandir"));
 assert.ok(ops.includes("bienvenue dans l’espace de pilotage du Mouvement SDE"));
});
test("maquette : demandes en attente, finances et avancement utilisent les vraies API",()=>{
 assert.ok(ops.includes("Demandes d’adhésion en attente")&&ops.includes("/api/engager-admin"));
 assert.ok(/api\('\/api\/engager-admin','PATCH',\{id:r\.id,traite:true/.test(ops),"validation = traité");
 assert.ok(ops.includes("Synthèse financière (FCFA)")&&ops.includes("/api/pilotage-finances"));
 assert.ok(ops.includes("ce n’est pas le solde bancaire"),"pas de faux solde");
 assert.ok(/portal\.compte\.niveau<2\|\|d===false\)return null/.test(ops),"finances réservées au niveau 2");
});
test("le commandement présente les cinq pôles et les programmes avec des données de l'API",()=>{
 assert.ok(ops.includes('function CommandPoles({portal})'));
 assert.ok(ops.includes("useData('/api/annuaire-portail')"));
 assert.ok(ops.includes('Les cinq pôles'));
 assert.ok(ops.includes('function CommandPrograms({portal})'));
 assert.ok(ops.includes("useData('/api/actualites')"));
 assert.ok(ops.includes('<div className="ref-command-overview"><PendingRequests/><CommandPoles portal={portal}/></div>'));
});
test("maquette : « Mon espace Soldat » est branché pour les membres seulement",()=>{
 assert.ok(ops.includes("Mon espace Soldat")&&ops.includes("DISCIPLINE · UNITÉ · IMPACT"));
 assert.ok(ops.includes("active==='espace-soldat'&&!direction"));
 assert.ok(direct.includes('"espace-soldat":"Mon espace Soldat"'));
 assert.ok(direct.includes('nom==="espace-soldat"&&mode!=="membre"'));
 assert.ok(ops.includes("location.pathname==='/mon-espace'&&(!initial||initial==='synthese'))portal.selectionner('espace-soldat')"),"l'accueil réel s'ouvre après le montage React");
 for(const t of ["Soldiers Academy","Événement prochain","Mes cotisations","Mon carnet de prière","Colossiens 4:2","Mes ressources","Reprendre ma formation","Voir mon agenda","Ouvrir les ressources"])assert.ok(ops.includes(t),t);
});
test("maquette : progression Academy calculée côté serveur pour le membre connecté",()=>{
 assert.ok(worker.includes('p === "/api/mon-parcours-academy"'));
 const fn=worker.slice(worker.indexOf("async function apiMonParcoursAcademy"),worker.indexOf("async function apiMesCotisations"));
 const helper=read("src/member-academy-summary.js");
 assert.ok(fn.includes("memberAcademySummary(formations, u.membreId)"),"Le Worker calcule uniquement le parcours de la session");
 assert.ok(helper.includes("['Abandon','Retiré']")&&helper.includes("modulesTotal"),"L'agrégation filtrée reste disponible");
 assert.ok(helper.includes("hasOwnProperty.call(d.participants,memberId)"),"Les données des autres membres sont exclues");
 assert.ok(/!u\.connecte \|\| !u\.membreId/.test(fn),"accès refusé sans fiche reliée");
});
test("maquette : barre d'onglets mobile et mouvement réduit",()=>{
 assert.ok(shell.includes("ref-tabbar")&&shell.includes("Navigation rapide"));
 assert.ok(css.includes(".ref-tabbar{display:none}")&&/@media\(max-width:760px\)\{\.ref-tabbar\{position:fixed/.test(css));
 assert.ok(css.includes("prefers-reduced-motion:reduce){.ref-bar i{transition:none}"));
});
test("refonte : rubrique Adhésions branchée de bout en bout pour l'administration",()=>{
 assert.ok(shell.includes("['adhesions','Adhésions','members']"),"menu latéral");
 assert.ok(ops.includes("adhesions:'Demandes d’adhésion'")&&ops.includes("active==='adhesions'&&direction"),"module réservé à la direction");
 assert.ok(direct.includes('adhesions:"Demandes d’adhésion"')&&direct.includes('nom==="adhesions"&&(mode!=="direction"||!(compte?.niveau>=1))'),"catalogue et droits");
 assert.ok(ops.includes("Approuver")&&ops.includes("Refuser")&&ops.includes("Contacter"));
});
test("refonte : accueil, textes du document de référence",()=>{
 const home=read("public/vitrine/index.html");
 for(const t of ["Une génération enracinée","Nos cinq engagements","Nos fondements","Nos programmes","Nos cinq pôles","Découvrir le programme","M’inscrire","Prière, intercession, annonce de l’Évangile et missions."])assert.ok(home.includes(t),t);
 assert.ok(home.includes('id="form-rejoindre"')&&home.includes('id="hero-decompte"'),"formulaire et compte à rebours conservés");
});
test("refonte étape 4 : Rejoindre, Soutenir et pied de page selon la refonte",()=>{
 const rej=read("public/vitrine/rejoindre.html"),sout=read("public/vitrine/soutenir.html"),js=read("public/vitrine/braises/braises.js");
 for(const t of ["Ville ou commune","Pôle qui vous attire","Programme qui vous intéresse","Envoyer ma demande","Votre demande est envoyée.","Le secrétariat vous écrit sur WhatsApp sous 48 heures"])assert.ok(rej.includes(t),t);
 assert.ok(rej.includes('name="pole"')&&js.includes("data[c.name] = c.value.trim()"),"le pôle est transmis à l'API");
 for(const t of ["5 000 FCFA","10 000 FCFA","25 000 FCFA","Autre montant","Moyen de paiement","Recevoir les modalités"])assert.ok(sout.includes(t),t);
 for(const n of PAGES_BRAISES)assert.ok(read("public/vitrine/"+n).includes('href="/confidentialite">Confidentialité</a>'),n+" : lien de confidentialité dans le pied de page");
});
test("refonte étapes 5 et 6 : connexion par matricule ou e-mail, textes du document",()=>{
 const login=read("public/vitrine/connexion-unifiee.html");
 for(const t of ["Bienvenue dans votre espace SDE","Matricule ou adresse e-mail","Mot de passe oublié","Première connexion ?"])assert.ok(login.includes(t),t);
 assert.ok(/name="email" type="text"/.test(login),"le champ accepte un matricule");
 const fn=worker.slice(worker.indexOf("async function apiConnexionMdp"),worker.indexOf("async function apiActivation"));
 assert.ok(fn.includes("upper(matricule) = upper(?)")&&fn.includes(".bind(saisie)"),"recherche paramétrée par matricule");
 assert.ok(fn.includes("Les informations saisies ne permettent pas de vous connecter."));
 assert.ok(fn.includes('bloque(env, "e:" + saisie, 8)'),"limitation des essais conservée");
});
test("refonte étape 6 : Anniversaires et Suivi des pôles réservés à l'administration",()=>{
 assert.ok(ops.includes("active==='anniversaires'&&direction?<Birthdays/>")&&ops.includes("active==='suivi-poles'&&direction?<PoleTracking"));
 assert.ok(direct.includes('["anniversaires","suivi-poles"].includes(nom)&&(mode!=="direction"||!(compte?.niveau>=1))'));
 for(const l of ["'anniversaires','Anniversaires'","'suivi-poles','Pôles'","'site-public','Programmes'","'bibliotheque','Ressources'"])assert.ok(shell.includes(l),l);
 assert.ok(read("src/operations.js").includes("anniv:str(m.data.anniv,10)"),"date d'anniversaire dans l'annuaire réservé");
 for(const t of ["Examiner les adhésions","Publier une annonce","Consulter le suivi des pôles","Vérifier les opérations financières"])assert.ok(ops.includes(t),t);
});
test("charte visuelle SDE : palette officielle violet, or et braise ; fonctions privées conservées",()=>{
 const charte=CSS_BRAISES();
 for(const t of ["#6b4fa0","#d4af37","#8b3a3a","#1e1330","#f6f1e7","Cormorant Garamond"])assert.ok(charte.includes(t),t);
 assert.ok(css.includes("url(/vitrine/illus/lion-sde.webp)"),"carte de membre au lion");
 assert.ok(ops.includes("function FeatureEvent")&&ops.includes("Événement phare"));
 for(const p of ["portail","mouvement","programmes","rejoindre"]){
  const h=read("public/vitrine/"+p+".html");
  assert.ok(h.includes("/vitrine/braises/braises.css"),p+" : charte de la refonte");
  assert.ok(!h.includes('href="/vitrine/sde-maquette.css'),p+" : ancienne charte retirée");
 }
 assert.ok(read("public/vitrine/ressources.html").includes("sde-citadelle-celeste-2027.css")||read("scripts/build-experience.mjs").includes("sde-citadelle-celeste-2027.css"),"les autres pages gardent la charte 2+3");
 assert.ok(read("public/vitrine/index.html").includes('document.documentElement.setAttribute("data-theme", "dark");'),"source historique non servie préservée pour compatibilité");
});
test("maquette fidèle : rail latéral, panneaux numérotés, logo monogramme",()=>{
 const home=read("public/vitrine/index.html"),charte=read("public/vitrine/sde-maquette.css");
 assert.ok(home.includes('class="sde-rail"')&&home.includes("pour la moisson."),"rail et citation");
 assert.ok(home.includes('<span class="monogramme" aria-hidden="true">SDE</span>'),"monogramme");
 assert.ok(charte.includes("counter(panneau,decimal-leading-zero)"),"numérotation des sections");
 assert.ok(css.includes('content:"03"')&&css.includes('content:"02"'),"bandeaux 02 et 03 de l'application");
});
test("Palette officielle SDE, accessible et persistante dans les espaces privés",()=>{
 const shell=read("frontend/reference-shell.jsx");
 const css=read("frontend/palette-themes.css");
 const entry=read("frontend/experience.css");
 for(const t of ["tactique","contraste"])assert.ok(shell.includes("'"+t+"'"),t);
 assert.ok(shell.includes("return PALETTES.some(([id])=>id===p)?p:'tactique'")&&shell.includes("'night-ivory-gold-01'"),"SDE officiel par défaut");
 assert.ok(shell.includes("localStorage.getItem('sde-private-palette')"),"préférence enregistrée");
 for(const t of ["tactique","contraste"])assert.ok(shell.includes("'"+t+"'"),t);
 assert.ok(shell.includes("localStorage.getItem('sde-private-palette')"),"préférence enregistrée");
 assert.ok(shell.includes("setAttribute('data-sde-palette',palette)"),"préférence appliquée à l'espace privé");
 assert.ok(shell.includes('aria-pressed={palette===id}')&&shell.includes('aria-label="Choisir la palette graphique"'),"sélecteur accessible");
 assert.ok(shell.includes("portal.selectionner(m)"),"navigation privée préservée");
 assert.ok(entry.includes('@import "./palette-themes.css";'),"feuille chargée par le build");
 for(const t of ['data-sde-palette="ivoire"','data-sde-palette="violet"'])assert.ok(css.includes(t),t);
 assert.ok(css.includes('body.sde-reference'),"styles limités aux espaces privés");
 assert.ok(css.includes('.soldier-qr'),"QR existant valorisé");
 assert.ok(css.includes('.ref-tabbar'),"navigation smartphone");
});
test("accueil réellement servi (portail.html) refait selon la refonte champ de braises",()=>{
 const h=read("public/vitrine/portail.html"),d=documentDe("portail.html");
 for(const t of ['class="b-heros"','Un réveil se lève','id="vision"','id="visages"','id="leaders"','id="rassemblements"','id="poles"','id="engagement"','data-b-bandeau'])assert.ok(h.includes(t),t);
 assert.equal(d.querySelectorAll('.b-entete a[href="/portail"]').length,1,'une seule entrée de connexion');
 assert.equal(d.querySelectorAll('.private-access-card,.site-access-top').length,0,'plus de carte de connexion sur la vitrine');
});
test("correctif mobile : le vrai accueil reste responsive, pas de bureau rétréci",()=>{
 const worker=read("src/worker.js");
 const html=read("public/vitrine/portail.html");
 const css=read("public/vitrine/portail-unifie.css");
 const legacy=read("public/vitrine/sde-maquette.css");
 assert.ok(worker.includes('return assetPortail("/vitrine/portail.html")'),"accueil servi par le worker");
 assert.ok(html.includes('width=device-width, initial-scale=1'),"viewport mobile réel");
 assert.ok(css.includes("Correctifs mobile 30 octobre 2026"),"correctifs page active");
 for(const key of [
   "body.sde-unifie .site-header-inner",
   "body.sde-unifie .site-burger",
   "body.sde-unifie .home-hero h1",
   "body.sde-unifie .site-menu",
   "body.sde-unifie .meeting-card"
 ])assert.ok(css.includes(key),key);
 assert.ok(legacy.includes("Lisibilité de l'ancienne vitrine sur téléphone"),"compatibilité ancienne vitrine");
 assert.ok(legacy.includes(".hero-decompte")&&legacy.includes(".sde-shell-toolbar"),"compte à rebours et raccourcis adaptatifs");
 assert.ok(!css.includes("transform:scale(.5)"),"pas de réduction visuelle artificielle");
});
test("maquette récente : panneaux de l'accueil adaptés au format smartphone",()=>{
 const css=read("public/vitrine/accueil-maquette.css");
 assert.ok(css.includes("Responsive post-refonte"),"styles dédiés au nouvel accueil");
 for(const s of [".m-main",".m-band h2",".m-kpis",".m-feature-body",".private-access-grid"])
   assert.ok(css.includes(s),s);
 assert.ok(css.includes("@media(max-width:360px)"),"écrans étroits");
});
test("fiche membre plein écran et cache mobile : accessibilité sans changement métier",()=>{
 const app=read("public/index.html");
 const appCss=read("public/app.css");
 const home=read("public/vitrine/portail.html");
 const oldHome=read("public/vitrine/index.html");
 const source=read("public/vitrine/portail-unifie.css");
 const builder=read("scripts/build-experience.mjs");
 for(const token of ['name="viewport"','width=device-width'])assert.ok(app.includes(token),token);
 assert.ok(app.includes('href="/app.css'),"style privé chargé");
 assert.ok(appCss.includes("Fiche membre et formulaires natifs réellement utilisables"),"modal mobile");
 assert.ok(appCss.includes('body #sheet:not([hidden])'),"fenêtre de dialogue complète");
 assert.ok(appCss.includes('height:100dvh!important'),"hauteur écran mobile");
 assert.ok(appCss.includes('overflow-y:auto'),"défilement membre");
 assert.ok(appCss.includes('(pointer: coarse)'),"mode ordinateur Android traité");
 assert.ok(appCss.includes('.vy-grid'),"voyants adaptés");
 assert.ok(source.includes('Correctifs mobile 30 octobre 2026'),"nouvelle feuille publique");
 assert.ok(home.includes('/vitrine/braises/braises.css?v='),"style principal public de la refonte");
 assert.ok(!home.includes('sde-citadelle-celeste-2027.css'),"accueil hors des anciens calques");
 assert.ok(!home.includes('/vitrine/sde-maquette.css?v='),"ancienne charte publique désactivée");
 assert.ok(oldHome.includes('/vitrine/sde-maquette.css?v='),"style ancienne vitrine");
 assert.ok(builder.includes("versionnerHtml('public')"),"invalidation des assets gérée automatiquement");
 assert.ok(app.includes('Suivi confidentiel · réservé au propriétaire du portail'),"libellé pastoral conforme aux droits existants");
 assert.ok(app.includes('sheet.hidden = true'),"fermeture du dialogue conservée");
});
test("logo officiel et verset fondateur Ézéchiel 37",()=>{
 const d=documentDe("portail.html");
 assert.ok(d.querySelector('.b-entete img[src="/vitrine/logo-96.webp"]'),"logo officiel en en-tête");
 assert.ok(d.querySelector('.b-heros img[src="/vitrine/logo-sde.webp"]'),"logo officiel dans le héros");
 const texte=d.body.textContent;
 assert.ok(texte.includes("Ézéchiel 37:9")&&texte.includes("Ézéchiel 37:10"),"verset fondateur");
 for(const n of PAGES_BRAISES)assert.ok(documentDe(n).querySelector('.b-entete img[src="/vitrine/logo-96.webp"]'),"logo sur "+n);
});
test("vitrine de la refonte, chargement et espaces privés",()=>{
 const d=documentDe("portail.html");
 assert.ok(d.querySelector('html[data-sde-braises="1"]'));
 assert.ok(d.querySelector('#rassemblements img[src="/vitrine/illus/tpa-2026-mobile.webp"][loading="lazy"][srcset*="tpa-2026.webp 900w"]'),"affiche TPA légère, chargement différé");
 const app=read("public/index.html");assert.ok(app.includes('id="sde-splash"')&&app.includes("La vision en marche")&&app.includes("Chargement de votre espace"),"écran de chargement");
 assert.ok(read("public/vitrine/sde-splash.css").includes("prefers-reduced-motion"),"mouvement réduit respecté");
 assert.ok(shell.includes("['tactique','SDE officiel · Bleu nuit · Ivoire · Or']"),"palette officielle disponible");
 for(const t of ["Mon espace personnel","Retrouvez votre carte, vos formations et vos missions.","Suivi, coordination et développement du mouvement.","Ajouter une prière"])assert.ok(ops.includes(t),t);
});
test("Ivoire · Treillis · Or sur les pages historiques, champ de braises sur les pages refaites",()=>{
 for(const p of ["mouvement","programmes","rejoindre","prieres","ressources","projets","academy"]){
  const h=read("public/vitrine/"+p+".html");
  if(estBraises(p)){assert.match(h,/<body class="b-page[" ]/,p);assert.ok(h.includes("Mouvement SDE"),p+" marque");continue;}
  assert.ok(/<body class="[^"]*sde-ivoire/.test(h),p);assert.ok(h.includes("ivoire-pages.css"),p+" feuille");assert.ok(h.includes("SDE - Mouvement"),p+" marque");
 }
 assert.ok(read("public/vitrine/ivoire-pages.css").includes("--iv-treillis:"));
});
test("identité SDE - MOUVEMENT : marque lisible, logo officiel et en-tête sans chevauchement",()=>{
 const themes=read("frontend/palette-themes.css");
 const chrome=read("frontend/reference-shell.jsx");
 assert.ok(chrome.includes('ref-brand-compact'),"identité compacte commune aux thèmes");
 assert.ok(chrome.includes('SDE - MOUVEMENT'),"nom du Mouvement dans les espaces privés");
 assert.ok(chrome.includes("admin?'Administration':'Espace membre'"),"rôle explicite dans le sous-titre");
 assert.ok(chrome.includes('logo-96.webp'),"logo officiel dans la barre");
 assert.ok(!chrome.includes('ref-menu-button"'),"pas de deuxième hamburger en plus du menu des rubriques");
 assert.ok(themes.includes('body.sde-reference .ref-sidebar .ref-gold-brand::after'),"règle de suppression du monogramme");
 assert.ok(themes.includes('content:none!important;display:none!important'),"pas de texte sur la flamme du logo");
 assert.ok(themes.includes('logo-sde.webp'),"logo officiel dans la barre latérale");
 assert.ok(themes.includes('.ref-brand-caption strong')&&themes.includes('text-overflow:ellipsis'),"en-tête sans chevauchement");
});
test("transition de chargement SDE : une seule fermeture et moins d'une seconde",()=>{
 const js=read("public/vitrine/sde-splash.js");
 const css=read("public/vitrine/sde-splash.css");
 assert.ok(js.includes('fermeturePlanifiee = true'),"pas de fermetures répétées");
 assert.ok(js.includes('if (fermeturePlanifiee) return'),"fermeture idempotente");
 assert.ok(js.includes('setTimeout(fermer, 700)'),"garde-fou d'affichage rapide");
 assert.ok(js.includes('DOMContentLoaded'),"ne dépend pas du chargement de toutes les ressources");
 assert.ok(js.includes('prefers-reduced-motion'),"accessibilité des animations");
 assert.ok(css.includes('.sde-splash.is-done'),"fondu de la transition");
});
test("application native (fiches, voyants, registre) en Ivoire · Treillis · Or",()=>{
 const app=read("public/index.html"),css=read("public/vitrine/ivoire-app.css");
 assert.ok(app.includes("ivoire-app.css")&&app.includes('d.setAttribute("data-sde-palette"'),"palette appliquée avant affichage");
 for(const t of ["--surface:","--night:",".sheet-h",".acc-hero"])assert.ok(css.includes(t),t);
});
test("fenêtres Voyants du soldat et Modifier la fiche fidèles à la maquette",()=>{
 const css=read("public/vitrine/ivoire-app.css");
 for(const t of [":has(#f-eval)",":has(#f-membre)","#f-eval .eval-o.g span","#f-eval .ident","#8e1622"])assert.ok(css.includes(t),t);
 assert.ok(css.includes("prefers-reduced-motion"));
});
test("versets quotidiens sur les pages historiques ; pages refaites sans compteur de visites",async()=>{
 const js=read("public/vitrine/sde-versets.js"),css2=read("public/vitrine/sde-versets.css");
 assert.ok(js.includes('"/api/visites"')&&js.includes("setInterval(signal, 45000)"),"signal périodique");
 assert.ok(js.includes("Ézéchiel 37.10")&&js.includes("Verset du jour"));
 assert.ok(css2.includes("prefers-reduced-motion")&&js.includes("sde-versets-pause"),"pause et mouvement réduit");
 assert.ok(worker.includes('if (p === "/api/visites") return apiVisites(req, env);'));
 const fn=worker.slice(worker.indexOf("async function apiVisites"),worker.indexOf("async function apiFormulaire"));
 assert.ok(fn.includes("/^[a-z0-9]{16,40}$/")&&fn.includes('bloque(env, cle, 30)'),"entrée validée et limitée");
 for(const p of PAGES_BRAISES){
  const h=read("public/vitrine/"+p);
  assert.ok(!h.includes("sde-versets.js")&&!/en ligne maintenant|visites aujourd/.test(h),p+" : aucun compteur de visites");
  assert.match(documentDe(p).body.textContent,/Ézéchiel 37/,p+" : verset fondateur présent");
 }
});
test("fréquentation du site dans le poste de commandement",()=>{
 assert.ok(ops.includes("function VisitsGlance")&&ops.includes("'/api/visites?historique=1',30000")&&ops.includes("<VisitsGlance/>"));
 const fn=worker.slice(worker.indexOf("async function apiVisites"),worker.indexOf("async function apiFormulaire"));
 assert.ok(fn.includes('searchParams.get("historique") === "1"')&&fn.includes("length: 14"),"historique 14 jours");
});
test("ressources servies sous un chemin versionné à chaque déploiement",()=>{
 assert.ok(worker.includes("([a-f0-9]{6,40})"),"Révision extraite du chemin /_v/");
 assert.ok(worker.includes("m[1].toLowerCase() !== ASSET_REVISION"),"Les ressources n'utilisent jamais une autre version du Worker");
 assert.ok(read(".github/workflows/deployer.yml").includes("node scripts/version-chemins.mjs"));
});
