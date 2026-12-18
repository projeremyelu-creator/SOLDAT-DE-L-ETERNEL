import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {JSDOM} from "jsdom";

const read = path => readFileSync(path,"utf8");
import {documentDe,CSS_BRAISES} from "./helpers/braises.mjs";
const PAGE_VERSETS="public/vitrine/academy.html";
test("Direction artistique : palette royale et hiérarchie typographique",()=>{
 const css=CSS_BRAISES();
 for(const color of ["#1e1330","#6b4fa0","#d4af37","#8b3a3a","#f6f1e7"])assert.ok(css.includes(color),color);
 assert.match(css,/\.b-h1 \{ font-size: clamp\(2\.75rem, 7\.2vw, 5\.5rem\)/);
 assert.match(css,/\.b-h2 \{ font-size: clamp\(2\.125rem, 4\.6vw, 3\.5rem\)/);
 assert.match(css,/\.b-surtitre \{[^}]*letter-spacing: \.08em/);
 const doc=documentDe("portail.html");
 assert.equal(doc.querySelectorAll("main .b-surtitre").length,1,"une seule ligne d'accroche, pas de capitales en cascade");
 assert.equal(doc.querySelectorAll(".b-heros .b-actions a").length,2,"deux destinations réelles");
});
test("Cinq pôles avec leurs emblèmes officiels et galerie lisible",()=>{
 const home=documentDe("portail.html"),css=CSS_BRAISES();
 const logos=[...home.querySelectorAll("#poles .b-pole img")];
 assert.deepEqual(logos.map(img=>img.getAttribute("src")),[1,2,3,4,5].map(n=>"/vitrine/illus/pole-"+n+".webp"));
 assert.ok(logos.every(img=>img.getAttribute("alt")===""&&img.closest("a").querySelector("b").textContent.length>10),"emblème décoratif, nom du pôle en texte");
 assert.match(css,/\.b-mosaique \{ display: grid;[^}]*grid-auto-flow: dense/);
 assert.match(css,/\.b-mosaique \.b-grand \{ grid-column: span 2; grid-row: span 2; \}/);
 assert.match(css,/\.b-mosaique figure::after \{[^}]*rgba\(20,12,32,\.88\)/,"voile sous les légendes");
});
test("Vidéos sans lecture automatique, icônes SVG, micro-interactions et réduction du mouvement",()=>{
 const tv=documentDe("soldiers-tv.html"),css=CSS_BRAISES();
 assert.ok(tv.querySelector("video[preload='none'][controls]:not([autoplay])"));
 assert.match(tv.getElementById("b-lecteur-desc").textContent,/sans son/);
 assert.ok(documentDe("portail.html").querySelector(".b-barre-bas svg"),"icônes SVG de navigation");
 assert.match(css,/\.b-lien-fleche:hover::after \{ transform: translateX\(3px\)/);
 assert.match(css,/prefers-reduced-motion: reduce/);
 assert.match(css,/\.b-decompte/);
});
test("Versets : seul un texte visible change par fondu toutes les sept secondes, la pause fonctionne",()=>{
 const dom=new JSDOM(read(PAGE_VERSETS),{
  url:"https://mouvement-sde.org/",runScripts:"outside-only",pretendToBeVisual:true
 });
 const w=dom.window,doc=w.document,intervals=[],timeouts=[];
 w.matchMedia=()=>({matches:false});
 w.fetch=async()=>({ok:false});
 w.setInterval=(fn,ms)=>{intervals.push({fn,ms});return intervals.length;};
 w.setTimeout=(fn,ms)=>{timeouts.push({fn,ms});return timeouts.length;};
 try{
  w.eval(read("public/vitrine/sde-versets.js"));
  doc.dispatchEvent(new w.Event("DOMContentLoaded"));
  const band=doc.querySelector(".sde-versets"),verse=band?.querySelector(".sde-verset");
  assert.ok(verse);
  assert.equal(band.querySelectorAll(".sde-verset").length,1);
  assert.equal(band.querySelectorAll(".sde-versets-piste").length,0);
  const initial=verse.querySelector("q").textContent;
  const timer=intervals.find(x=>x.ms===7000);
  assert.ok(timer,"rotation toutes les 7 secondes");
  timer.fn();
  assert.ok(verse.classList.contains("sde-verset-sortie"));
  const transition=timeouts.find(x=>x.ms===350);
  assert.ok(transition);
  transition.fn();
  assert.notEqual(verse.querySelector("q").textContent,initial);
  assert.equal(verse.classList.contains("sde-verset-sortie"),false);
  const pause=band.querySelector(".sde-versets-pause");
  assert.ok(pause.querySelector("svg"));
  pause.click();
  assert.equal(pause.getAttribute("aria-pressed"),"true");
  const avant=verse.querySelector("q").textContent;
  timer.fn();
  assert.equal(verse.querySelector("q").textContent,avant,"la pause stoppe la rotation");
 }finally{dom.window.close();}
});
test("Préférence de mouvement réduit : affichage statique au chargement",()=>{
 const dom=new JSDOM(read(PAGE_VERSETS),{
  url:"https://mouvement-sde.org/",runScripts:"outside-only",pretendToBeVisual:true
 });
 const w=dom.window,doc=w.document,timers=[];
 w.matchMedia=()=>({matches:true});
 w.fetch=async()=>({ok:false});
 w.setInterval=(fn,ms)=>{timers.push({fn,ms});return timers.length;};
 try{
  w.eval(read("public/vitrine/sde-versets.js"));
  doc.dispatchEvent(new w.Event("DOMContentLoaded"));
  const band=doc.querySelector(".sde-versets");
  assert.equal(band.querySelector(".sde-versets-pause").getAttribute("aria-pressed"),"true");
  const before=band.querySelector("q").textContent;
  timers.find(x=>x.ms===7000).fn();
  assert.equal(band.querySelector("q").textContent,before);
 }finally{dom.window.close();}
});
test("Champ de braises : la composition servie remplace réellement l'ancienne Citadelle",()=>{
 const html=read("public/vitrine/portail.html"),css=CSS_BRAISES();
 const doc=documentDe("portail.html");
 assert.ok(doc.querySelector(".b-heros canvas.b-braises"),"braises dans le vrai héros");
 assert.equal(doc.querySelectorAll(".b-heros .b-actions>a").length,2);
 assert.doesNotMatch(html,/Citadelle|sde-citadelle/);
 assert.match(css,/\.b-heros-fond \{[^}]*radial-gradient/);
 assert.match(css,/\.b-braises-actives \.b-braises-fixe \{ display: none; \}/,"image fixe de repli tant que l'animation n'est pas active");
 assert.match(css,/prefers-reduced-motion: reduce/);
});
