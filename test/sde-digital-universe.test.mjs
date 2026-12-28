import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {JSDOM} from "jsdom";
const read=p=>readFileSync(p,"utf8");
const home=read("public/vitrine/portail.html"),quest=read("public/vitrine/soldier-quest.html"),tv=read("public/vitrine/soldiers-tv.html");
import {documentDe,PAGES_BRAISES} from "./helpers/braises.mjs";
test("Accueil : les grandes destinations du mouvement sont visibles, sans grille d'univers numérique",()=>{
 const doc=documentDe("portail.html");
 assert.equal(doc.querySelector("#digital-universe"),null,"l'univers numérique filtrable est retiré de l'accueil");
 const liens=new Set([...doc.querySelectorAll("a[href^='/']")].map(a=>a.getAttribute("href").split("#")[0]));
 for(const r of ["/mouvement","/academy","/soldier-quest","/soldiers-tv","/mediatheque","/programmes","/missions-humanitaires","/priere"])assert.ok(liens.has(r),r);
 assert.ok(doc.querySelector("[data-b-pause]"),"animation désactivable");
 assert.ok(doc.querySelector("[data-b-bandeau] [data-b-participer]"),"TPA existante préservée");
});
test("Routes, charte et menu partagés sans remplacer le Worker privé",()=>{
 const worker=read("src/worker.js"),shell=read("public/vitrine/sde-shell-public.js");
 assert.ok(worker.includes('"/soldier-quest": "/vitrine/soldier-quest.html"'));
 const q=read("public/vitrine/soldier-quest.html");
 for(const re of [/sde-digital-universe\.css/,/sde-shell-public\.js/,/sde-digital-universe\.js/,/<main id="contenu">/,/<header class="site-header">/,/<footer class="site-footer">/])assert.match(q,re);
 assert.match(shell,/soldier-quest/);
 assert.ok(worker.includes('"/soldiers-tv": "/vitrine/soldiers-tv.html"'));
 const d=documentDe("soldiers-tv.html");
 assert.ok(d.querySelector("main#contenu")&&d.querySelector("header.b-entete")&&d.querySelector("footer.b-pied"));
 for(const n of PAGES_BRAISES)assert.ok(documentDe(n).querySelector('#b-tiroir a[href="/soldiers-tv"], .b-nav a[href="/soldiers-tv"]'),n);
 assert.match(worker,/\/mon-espace/);
});
test("Soldier Quest : engagement et roles reels, aucun badge attribue arbitrairement",()=>{
 const doc=new JSDOM(quest).window.document;
 assert.equal(doc.querySelectorAll("#quest-cards [data-sdu-category]").length,6);
 assert.ok(doc.querySelector('a[href="/mon-espace/academy"]'));
 assert.ok(doc.querySelector('a[href="/pole-reveil"]'));
 assert.ok(doc.querySelector('a[href="/missions-humanitaires"]'));
 assert.match(quest,/aucun indicateur personnel|Aucun indicateur personnel/i);
 assert.doesNotMatch(quest,/3 240|1 287|sde-points|3240 pts/i);
});
test("Soldiers TV : deux vrais fichiers vidéo, sans faux direct",()=>{
 const doc=new JSDOM(tv).window.document;
 const videos=doc.querySelectorAll("[data-b-video]");
 assert.equal(videos.length,2);
 for(const btn of videos){const src=btn.getAttribute("data-b-video");assert.ok(src.startsWith("/vitrine/"));assert.ok(existsSync("public"+src),src);}
 assert.equal(doc.querySelectorAll("#rubriques .b-carte").length,3);
 assert.ok(doc.querySelector('video[controls][preload="none"]'));
 assert.doesNotMatch(tv,/12 480|1 287|24\/7 en direct|en direct/i);
});
test("Soldiers Campus : sites public et apprenant relies aux cours securises",()=>{
 const academy=read("public/vitrine/academy.html");
 const apprenant=read("public/vitrine/sde-academy-parcours.html");
 assert.match(academy,/sa-premium-preview/);
 assert.doesNotMatch(academy,/sdu-campus-strip/,"l’ancien campus superposé a été remplacé");
 assert.match(academy,/24 cours/);
 assert.match(academy,/\/mon-espace\/academy/);
 assert.match(apprenant,/sde-campus-student/);
 assert.match(apprenant,/id="studentPage" hidden/);
 assert.match(apprenant,/id="academyDynDashboard"/);
 assert.match(apprenant,/id="statPercent"/);
 assert.ok(read("public/vitrine/tableau-membre.html").includes("sdu-member-universe"));
});
test("Accessibilite : filtrage et reduction du mouvement",()=>{
 const dom=new JSDOM(quest,{url:"https://mouvement-sde.org/soldier-quest",runScripts:"outside-only"});
 const w=dom.window,d=w.document;
 w.matchMedia=()=>({matches:false});
 w.eval(read("public/vitrine/sde-digital-universe.js"));
 d.dispatchEvent(new w.Event("DOMContentLoaded"));
 const filter=d.querySelector('[data-sdu-filter="priere"]');
 filter.click();
 assert.equal(filter.getAttribute("aria-pressed"),"true");
 assert.equal([...d.querySelectorAll("#quest-cards [data-sdu-category]")].filter(el=>!el.hidden).length,2);
 assert.equal(d.querySelector('[data-sdu-filter="tous"]').getAttribute("aria-pressed"),"false");
 const css=read("public/vitrine/sde-digital-universe.css");
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(css,/@media\(max-width:700px\)/);
 assert.match(css,/sdu-motion-paused/);
 dom.window.close();
});
test("Zones tactiles Quest et TV : consentement newsletter dans un label d’au moins 44 px",()=>{
 const shell=read("public/vitrine/sde-shell-public.js");
 const css=read("public/vitrine/sde-digital-universe.css");
 assert.match(shell,/class="sde-shell-consent"/);
 assert.match(shell,/name="consentement"/);
 assert.match(css,/body\.sde-universe-page \.sde-shell-newsletter label\.sde-shell-consent\s*\{[^}]*min-height:48px/s);
 assert.match(css,/body\.sde-universe-page \.sdu-filterbar button\s*\{min-height:46px!important\}/);
});
test("Soldier Quest desktop : hauteur réservée à l'intro avant chargement des polices",()=>{
 const css=read("public/vitrine/sde-digital-universe.css");
 assert.match(css,/@media\(min-width:1051px\)\s*\{\s*body\.sdu-quest-page \.sdu-quest-content>\.sdu-intro-band\s*\{[^}]*height:170px;min-height:170px/s);
});
test("Pôles, millésime et date TPA : les écrans suivent les références officielles",()=>{
 const doc=new JSDOM(home).window.document;
 const poles=[...doc.querySelectorAll("#poles .b-pole b")].map(x=>x.textContent.trim());
 assert.deepEqual(poles,["Réveil et Évangélisation","Impact Social et Humanitaire","Logistique et Organisation","Communication, Médias et Relations Extérieures","Formation, Développement et Entrepreneuriat"]);
 assert.match(home,/2026-12-18T20:00:00\+00:00/);
 assert.match(home,/© 2026 Mouvement/);
 for(const filename of ["public/vitrine/soldier-quest.html","public/vitrine/soldiers-tv.html","public/vitrine/sde-academy-parcours.html"]){
  assert.doesNotMatch(read(filename),/Conimencer|05 au 09 mai|08 MAI|20 sept\. 2026|contact@sde-mouvement\.org|07 00 00 00 00/);
 }
 const shell=read("public/vitrine/sde-shell-public.js");
 for(const code of ["REV","ISH","LO","CMR","FDE"])assert.ok(shell.includes(code+" — "),"Pôle manquant dans le menu historique : "+code);
 const m=documentDe("mouvement.html");
 assert.deepEqual([...m.querySelectorAll("#poles .b-pole b")].map(x=>x.textContent.trim()),poles,"mêmes libellés sur la page Mouvement");
});
test("Soutenir SDE : Wave en premier et aucun paiement non vérifié",()=>{
 const doc=documentDe("soutenir.html");
 const methods=[...doc.querySelectorAll('input[name="canal"]')].map(x=>x.value);
 assert.deepEqual(methods,["Wave","Orange Money","MTN MoMo","Moov Money"]);
 assert.equal(doc.querySelector('[data-canal="Wave"]').textContent,"En préparation");
 assert.ok(doc.getElementById("pay-liste").hasAttribute("hidden"),"aucun canal affiché sans confirmation du serveur");
 assert.match(doc.body.textContent,/Ce formulaire ne prélève aucune somme/);
});
test("Une navigation de portail 2027 partagée relie Quest, Campus, membre et cinq accès PWA",()=>{
 const pages={quest,academy:read("public/vitrine/sde-academy-parcours.html"),membre:read("public/vitrine/tableau-membre.html")};
 for(const [kind,source] of Object.entries(pages)){
  const d=new JSDOM(source,{url:"https://mouvement-sde.org/"+kind,runScripts:"outside-only"});
  d.window.eval(read("public/vitrine/sde-universe-navigation.js"));
  d.window.document.dispatchEvent(new d.window.Event("DOMContentLoaded"));
  assert.equal(d.window.document.querySelectorAll("[data-sdu-universe-nav] .sdu-cross-nav-group").length,4,kind);
  assert.ok(d.window.document.querySelector('[data-sdu-universe-nav] a[href="/mon-espace/academy"]'),kind);
  assert.ok(d.window.document.querySelector('[data-sdu-universe-nav] a[href="/soldiers-tv"]'),kind);
  if(kind==="academy")assert.equal(d.window.document.querySelectorAll(".sdu-private-bottom a").length,5);
  else assert.equal(d.window.document.querySelectorAll(".sdu-private-bottom a").length,0);
  d.window.close();
 }
});
test("Soldiers TV : retour au site, rubriques et agenda exportable sans direct fictif",()=>{
 const doc=new JSDOM(tv).window.document;
 assert.ok(doc.querySelector('.b-ariane a[href="/"]'),"retour à l'accueil");
 assert.ok(doc.querySelector('#rubriques a[href="/soldiers-voice"]'));
 assert.ok(doc.querySelector('#rubriques a[href="/mediatheque"]'));
 assert.ok(documentDe("programmes.html").querySelector('a[href="/api/agenda-public.ics"]'),"agenda public exportable");
 assert.ok(read("src/worker.js").includes('p === "/api/agenda-public.ics"'));
 assert.doesNotMatch(tv,/en direct|spectateurs/i,"aucun direct ni spectateur simulé");
});
test("Responsive PWA 2027 : carrousels tactiles, retour clavier, données Academy réelles",()=>{
 const css=read("public/vitrine/sde-digital-universe.css");
 assert.match(css,/grid-auto-flow:column/);
 assert.match(css,/scroll-snap-type:x mandatory/);
 assert.match(css,/body\.sdu-quest-page \.sdu-quest-sidebar\{display:none!important\}/);
 assert.match(css,/\.sdu-tv-subnav a/);
 assert.match(css,/\.sdu-private-bottom/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 const progress=read("public/vitrine/sde-academy-parcours.js");
 assert.match(progress,/const v=snapshot\.progress/);
 assert.match(progress,/text\("statPercent",v\.percentage/);
});
test("Quest desktop : notice stable avant injection du menu, polices locales dans la fiche",()=>{
 const quest=read("public/vitrine/soldier-quest.html");
 const note=quest.indexOf("Les validations, badges et données personnelles");
 const insertion=quest.indexOf('data-sdu-universe-nav data-context="quest"');
 assert.ok(note>=0&&insertion>=0&&note<insertion,"notice avant menu pour supprimer le saut au rendu");
 const css=read("public/vitrine/sde-digital-universe.css");
 assert.match(css,/body\.sdu-quest-page \.sdu-hero-aside \.sdu-title/);
 assert.match(css,/font-family:Georgia,"Times New Roman",serif!important/);
 assert.match(css,/body\.sdu-quest-page \.sdu-hero-aside :is\(ul,\.sdu-mini\)/);
});
test("TPA 2026 : fichier calendrier dédié et rappels 24 h et 1 h avant",()=>{
 const calendar=read("public/vitrine/tpa-2026.ics");
 const source=read("public/vitrine/programmes.html");
 assert.match(calendar,/BEGIN:VCALENDAR/);
 assert.match(calendar,/DTSTART:20261218T200000Z/);
 assert.match(calendar,/TRIGGER:-P1D/);
 assert.match(calendar,/TRIGGER:-PT1H/);
 assert.match(calendar,/END:VCALENDAR/);
 assert.ok(!source.includes('href="/vitrine/tpa-2026.ics"'),'édition terminée : plus d’ajout au calendrier');
 assert.ok(source.includes('href="/api/agenda-public.ics"'),"agenda public global conservé");
});
test("Quest desktop : texte et bouton du bandeau ne doivent jamais permuter",()=>{
 const css=read("public/vitrine/sde-digital-universe.css");
 assert.match(css,/body\.sdu-quest-page \.sdu-quest-content>\.sdu-intro-band\s*\{[^}]*display:grid!important/s);
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) minmax\(235px,270px\)!important/);
 assert.match(css,/\.sdu-intro-band>\.sdu-button\s*\{[^}]*max-width:270px/s);
});
