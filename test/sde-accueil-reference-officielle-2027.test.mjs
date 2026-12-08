import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {JSDOM} from "jsdom";
const read=p=>readFileSync(p,"utf8");
const html=read("public/vitrine/portail.html");
const css=read("public/vitrine/sde-accueil-officiel-2027.css");
const tpa=JSON.parse(read("public/vitrine/evenement-phare.json"));
const missions=read("public/vitrine/missions-humanitaires.html");
const page=()=>new JSDOM(html,{url:"https://mouvement-sde.org/"}).window.document;

test("La capture officielle remplace les anciens panneaux sans doublon",()=>{
 const d=page();
 assert.ok(d.body.classList.contains("sde-2027-reference"));
 assert.equal(d.querySelectorAll(".ap-hero").length,1);
 assert.equal(d.querySelectorAll("h1").length,1);
 assert.equal(d.querySelectorAll(".sde-premium-pillars").length,1);
 assert.equal(d.querySelectorAll(".sde-tpa-hero-card").length,1);
 assert.equal(d.querySelectorAll(".sde-rv").length,0,"ancienne scène immersive supprimée");
 assert.equal(d.querySelectorAll(".sde-master-access").length,0,"ancien panneau d'accès supprimé");
 assert.equal(d.querySelectorAll(".sde-rv-phone").length,0,"faux aperçu smartphone supprimé");
 assert.equal(d.querySelectorAll("[data-sde-real-map]").length,0,"carte géographique réelle dédiée à Missions");
 assert.equal(d.querySelectorAll('a[href="/academy"].sde-2027-academy-feature').length,1);
 assert.equal(d.querySelectorAll("#digital-universe").length,1,"les services existants restent accessibles en dessous");
 assert.ok(d.getElementById("reveil-des-nations"),"ancien lien d'ancrage fonctionne encore");
});

test("Accueil Citadelle : deux actions, texte biblique, film et TPA 2026 vérifiés",()=>{
 const d=page(),hero=d.querySelector(".ap-hero");
  assert.match(hero.querySelector("h1").textContent,/UN PEUPLE ALIGNÉ\s*POUR L’IMPACT\s*DU ROYAUME/i);
  assert.match(hero.querySelector(".sde-vision-wordmark").textContent,/SOLDATS DE L’ÉTERNEL/i);
  assert.equal(d.querySelectorAll(".sde-pixel-showcase").length,1,"La couverture reste dans le HTML initial");
 assert.match(hero.querySelector(".sde-citadel-verse").textContent,/Exode 33:14/);
 assert.deepEqual([...hero.querySelectorAll(".sde-citadel-actions a")].map(a=>a.getAttribute("href")),["/contact#rejoindre","/calendrier"]);
 assert.equal(hero.querySelector('a[data-film-link]').getAttribute("href"),"/mouvement#film");
 assert.equal(hero.querySelector(".sde-tpa-hero-card time").getAttribute("datetime"),tpa.debut);
 assert.equal(hero.querySelector(".sde-shell-event-register").getAttribute("href"),tpa.inscription);
 assert.equal(hero.querySelector("#sde-tpa-calendar").getAttribute("target"),"_blank");
 assert.ok(hero.querySelector("#ap-countdown"),"compte à rebours réel conservé");
 assert.doesNotMatch(hero.textContent,/\b(?:3[,.]7\s?k|visiteurs en ligne)\b/i);
});

test("Refonte 2+3 : quatre portes d'engagement explicites et la palette SDE restent vérifiables",()=>{
 const d=page();
 const acces=[...d.querySelectorAll(".sde-citadelle-quicknav-items a")];
 assert.deepEqual(acces.map(a=>a.getAttribute("href")),["/mouvement","/contact#rejoindre","/programmes#agenda","/portail"]);
 assert.deepEqual(acces.map(a=>a.querySelector("strong")?.textContent.trim()),["Découvrir","Rejoindre","Programmes","Portail"]);
 const refonte=read("public/vitrine/sde-shell-public.css");
 for(const token of ["--sde23-night:#0D1B38","--sde23-ivory:#FAF7F0","--sde23-gold:#D9A72E","--sde23-earth:#B74624","--sde23-green:#00644F","Cormorant Garamond","Manrope"])
  assert.ok(refonte.includes(token),token);
});

test("Refonte 2+3 : les pages autonomes et le dernier calque d'accueil reçoivent la même direction",()=>{
 const shell=read("public/vitrine/sde-shell-public.css");
 const finalLayer=read("public/vitrine/sde-citadelle-celeste-2027.css");
 const script=read("public/vitrine/sde-shell-public.js");
 for(const page of ["gouvernance","calendrier","reseau","transparence","soutenir"])
  assert.ok(read("public/vitrine/"+page+".html").includes("sde-shell-public.css"),page);
 assert.ok(shell.includes("body:has(.sde-hub-head)"));
 assert.ok(script.includes("sde-2plus3-fonts"));
 assert.match(finalLayer,/--sde-citadel-navy: #071226/);
 assert.match(finalLayer,/--sde-citadel-title: Cinzel/);
});

test("Prier Organiser Agir : trois cartes accessibles et toutes les destinations officielles",()=>{
 const d=page(),p=d.querySelector(".sde-2027-expressions");
 assert.match(p.querySelector("h2").textContent,/Prier\.\s*Organiser\.\s*Agir\./);
 const items=[...p.querySelectorAll(".sde-2027-pillar-link")];
 assert.deepEqual(items.map(a=>a.getAttribute("href")),["/priere","/gouvernance","/missions-humanitaires"]);
 for(const item of items){
  assert.ok(item.querySelector(".sde-2027-pillar-icon[aria-hidden] .sde-pillar-icon"));
  assert.ok(item.querySelector(".sde-2027-pillar-copy strong"));
  assert.ok(item.querySelector(".sde-2027-pillar-copy>span"));
 }
 const mapDoc=new JSDOM(missions).window.document;
 assert.ok(mapDoc.getElementById("sde-carte-missions"),"carte OpenStreetMap réelle maintenue sur Missions");
 assert.ok(mapDoc.querySelector("[data-sde-real-map]"));
 assert.ok(d.querySelector('a[href="/missions-humanitaires"]'));
});

test("Responsive PC/tablette/mobile, contraste, mouvement réduit et navigation partagée",()=>{
 const links=[...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(x=>x[1]);
 assert.ok(links.some(link=>/^\/vitrine\/sde-accueil-officiel-2027\.css\?v=[a-zA-Z0-9]+$/.test(link)),"charte officielle conservée");
 assert.ok(links.some(link=>/^\/vitrine\/sde-citadelle-reference-v4\.css\?v=[a-zA-Z0-9-]+$/.test(link)),"charte Citadelle V4 conservée comme base");
 assert.ok(links.some(link=>/^\/vitrine\/sde-reference-maquette-2026\.css\?v=[a-zA-Z0-9-]+$/.test(link)),"charte de référence 2026 conservée en base");
  assert.match(links.at(-1),/^\/vitrine\/sde-maquettes-integrales\.css\?v=[a-zA-Z0-9-]+$/,"la reproduction intégrale est la dernière couche versionnée");
 for(const required of [
  "@media(max-width:1000px)","@media(max-width:650px)","@media(max-width:800px)","@media(max-width:365px)",
  "@media(prefers-reduced-motion:reduce)","grid-template-columns:repeat(3,minmax(0,1fr))",
  "sde-shell-bottom","sde-shell-header","min-height:44px","-webkit-text-fill-color","#f9f2e7"
 ])assert.ok(css.includes(required),required);
 assert.ok(html.includes('sde-shell-public.js'),"menu mobile interactif réellement monté");
 assert.ok(!html.includes('sde-visuels-premium.js'),"ancien script carte/immersion inutile retiré");
 assert.ok(!html.includes('sde-reveil-immersif.js'),"ancien script Academy/film supprimé de l'accueil");
 assert.ok(!html.includes('sde-cartes-reelles.js'),"fonds cartographique chargé uniquement sur page Missions");
});

test("Parcours public : calendrier filtrable, échéances et destinations distinctes",()=>{
 const home=page();
 assert.equal(home.querySelector(".sde-flow-agenda-link").getAttribute("href"),"/calendrier");
 const contact=new JSDOM(read("public/vitrine/rejoindre.html")).window.document;
 assert.deepEqual([...contact.querySelectorAll(".sde-flow-choices a")].map(a=>a.getAttribute("href")),[
  "/calendrier","/contact?objet=Devenir%20membre#f-rejoindre","/portail"
 ]);
 assert.ok(contact.querySelector("#form-rejoindre select#f-objet"));
 const dom=new JSDOM(read("public/vitrine/calendrier.html"),{runScripts:"outside-only"});
 const {window}=dom, doc=window.document;
 window.Date.now=()=>Date.parse("2026-12-07T16:00:00Z");
 window.eval(read("public/vitrine/sde-parcours-agenda.js"));
 const visibles=()=>[...doc.querySelectorAll(".sde-flow-events article:not([hidden])")].map(x=>x.dataset.categorie);
 assert.deepEqual(visibles(),["rencontre","priere"]);
 assert.ok(doc.querySelector("#hub-calendar"),"calendrier mensuel conservé");
 const prieres=doc.querySelector('button[data-filtre="priere"]');
 prieres.click();
 assert.equal(prieres.getAttribute("aria-pressed"),"true");
 assert.deepEqual(visibles(),["priere"]);
 window.Date.now=()=>Date.parse("2026-12-19T00:00:00Z");
 doc.querySelector('button[data-filtre="tous"]').click();
 assert.deepEqual(visibles(),["priere"]);
 window.Date.now=()=>Date.parse("2027-01-16T00:00:00Z");
 doc.querySelector('button[data-filtre="tous"]').click();
 assert.deepEqual(visibles(),[]);
 assert.match(doc.querySelector(".sde-flow-status").textContent,/Aucun rendez-vous/);
 dom.window.close();
});
