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
import {documentDe,CSS_BRAISES,sansModules,estBraises} from "./helpers/braises.mjs";
test("L'accueil refait remplace les anciens panneaux sans doublon",()=>{
 const d=page();
 assert.ok(d.body.classList.contains("b-page"));
 assert.equal(d.querySelectorAll(".b-heros").length,1);
 assert.equal(d.querySelectorAll("h1").length,1);
 for(const ancien of [".ap-hero",".sde-premium-pillars",".sde-tpa-hero-card",".sde-rv",".sde-master-access",".sde-rv-phone","[data-sde-real-map]","#digital-universe"])
  assert.equal(d.querySelectorAll(ancien).length,0,"ancien panneau encore présent : "+ancien);
 assert.ok(d.querySelector('#b-tiroir a[href="/academy"]'),"Soldiers Academy reste accessible");
});
test("Accueil : deux actions, texte biblique, film joignable et rassemblement vérifié",()=>{
 const d=page(),hero=d.querySelector(".b-heros");
 assert.match(hero.querySelector("h1").textContent,/Un réveil se lève/);
 assert.match(hero.textContent,/Ézéchiel 37:9/);
 assert.deepEqual([...hero.querySelectorAll(".b-actions a")].map(a=>a.getAttribute("href")),["#vision","#rassemblements"]);
 assert.ok(documentDe("mouvement.html").getElementById("film"),"le film est sur la page Mouvement");
 assert.equal(d.querySelector('#rassemblements time').getAttribute("datetime"),tpa.debut);
 assert.ok(d.querySelector("[data-b-bandeau] [data-b-decompte]"),"compte à rebours réel conservé");
 assert.doesNotMatch(hero.textContent,/\b(?:3[,.]7\s?k|visiteurs en ligne)\b/i);
});
test("Trois portes d'engagement explicites et la palette SDE vérifiable",()=>{
 const d=page();
 const portes=[...d.querySelectorAll("#engagement .b-porte")];
 assert.deepEqual(portes.map(p=>p.querySelector("h3").textContent),["Rejoindre le mouvement","Prier avec nous","Soutenir la mission"]);
 assert.deepEqual(portes.map(p=>p.querySelector(".b-btn").getAttribute("href")),["/rejoindre","/priere","/soutenir"]);
 const css=CSS_BRAISES();
 for(const token of ["--nuit: #1e1330","--violet: #6b4fa0","--or: #d4af37","--braise: #8b3a3a","--cendre: #f6f1e7","Cormorant Garamond","Source Sans 3"])assert.ok(css.includes(token),token);
});
test("Refonte 2+3 : les pages autonomes et le dernier calque d'accueil reçoivent la même direction",()=>{
 const shell=read("public/vitrine/sde-shell-public.css");
 const finalLayer=read("public/vitrine/sde-citadelle-celeste-2027.css");
 const script=read("public/vitrine/sde-shell-public.js");
 assert.ok(read("public/vitrine/soutenir.html").includes("braises/braises.css"),"Soutenir suit la refonte");
 for(const page of ["gouvernance","calendrier","reseau","transparence"])
  assert.ok(read("public/vitrine/"+page+".html").includes(estBraises(page)?"braises/braises.css":"sde-shell-public.css"),page);
 assert.ok(shell.includes("body:has(.sde-hub-head)"));
 assert.ok(script.includes("sde-2plus3-fonts"));
 assert.match(finalLayer,/--sde-citadel-navy: #071226/);
 assert.match(finalLayer,/--sde-citadel-title: Cinzel/);
});
test("Prier, organiser, agir : destinations officielles accessibles depuis l'accueil",()=>{
 const d=page();
 for(const r of ["/priere","/gouvernance","/missions-humanitaires"])assert.ok(d.querySelector('a[href="'+r+'"]'),r);
 const mapDoc=new JSDOM(missions).window.document;
 assert.ok(mapDoc.getElementById("sde-carte-missions"),"carte OpenStreetMap réelle maintenue sur Missions");
 assert.ok(mapDoc.querySelector("[data-sde-real-map]"));
});
test("Responsive PC/tablette/mobile, contraste, mouvement réduit et navigation partagée",()=>{
 const links=sansModules([...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(x=>x[1]).filter(l=>l.startsWith("/vitrine/")));
 assert.equal(links.length,1,"une seule feuille de thème");assert.match(links[0],/^\/vitrine\/braises\/braises\.css\?v=[a-zA-Z0-9-]+$/);
 const b=CSS_BRAISES();
 for(const required of ["@media (min-width: 900px)","@media (max-width: 899px)","@media (max-width: 599px)","@media (min-width: 720px)","prefers-reduced-motion: reduce","min-height: 44px","min-height: 48px",":focus-visible",".b-barre-bas"])
  assert.ok(b.includes(required),required);
 assert.ok(html.includes("braises/braises.js"),"menu mobile interactif réellement monté");
 for(const ancien of ["sde-visuels-premium.js","sde-reveil-immersif.js","sde-cartes-reelles.js","sde-shell-public.js"])assert.ok(!html.includes(ancien),ancien);
});
test("Parcours public : calendrier filtrable, échéances et destinations distinctes",()=>{
 const home=page();
 assert.ok(home.querySelector('a[href="/programmes#agenda"]'),"agenda depuis l'accueil");
 assert.ok(documentDe("programmes.html").querySelector('a[href="/calendrier"]'),"calendrier mensuel depuis l'agenda");
 const contact=documentDe("contact.html"),rejoindre=documentDe("rejoindre.html");
 assert.ok(contact.querySelector("form#contact select#c-objet"),"contact : objet de la demande");
 assert.ok(contact.querySelector('a[href="/rejoindre"]')&&rejoindre.querySelector('a[href="/portail"]'),"destinations distinctes : contact, adhésion, espace membre");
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
