import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {JSDOM} from "jsdom";

const read=p=>readFileSync(p,"utf8");
import {documentDe,pageBraises,rassemblement} from "./helpers/braises.mjs";
test("Accueil : TPA compacte sans image préchargée et verset présent avant l'exécution de JavaScript",()=>{
 const s=read("public/vitrine/portail.html");
 const doc=documentDe("portail.html");
 assert.equal(doc.querySelector('link[rel="preload"][as="image"]'),null,"aucune grande affiche préchargée");
 const verset=doc.querySelector(".b-heros .b-heros-verset");
 assert.ok(verset,"verset écrit dans la page, visible sans JavaScript");
 assert.match(verset.textContent,/Ézéchiel 37:9/);
 assert.equal(doc.querySelector("main").id,"contenu");
 assert.ok(doc.querySelector('#rassemblements a[href="/programmes#tpa-2026"]'),"l'accueil mène à la fiche TPA");
 assert.ok(doc.querySelector('[data-b-bandeau] [data-b-participer]'),"le bandeau propose l'inscription");
 assert.doesNotMatch(s,/rel="preload" as="image" href="\/vitrine\/illus\/infire-banniere\.webp"/);
});
test("Le bandeau du rassemblement s'affiche à sa place réservée sans ajouter de section dans le flux",async()=>{
 const p=await pageBraises("portail.html",{evenements:[rassemblement({id:"tpa-2026",titre:"Traversée Prophétique Annuelle 2099"})]});
 try{
  const d=p.d,main=d.querySelector("main");
  const enfants=main.children.length;
  const bandeau=d.querySelector("[data-b-bandeau]");
  assert.equal(bandeau.hidden,false,"bandeau visible pour un rassemblement confirmé");
  assert.equal(main.children.length,enfants,"aucune section ajoutée");
  assert.equal(d.querySelectorAll("[data-b-bandeau]").length,1);
  assert.equal(bandeau.previousElementSibling,d.querySelector(".b-heros"));
  assert.match(bandeau.textContent,/Traversée Prophétique Annuelle 2099/);
  const pause=d.querySelector("[data-b-pause]");
  pause.click();
  assert.equal(pause.getAttribute("aria-pressed"),"true","les animations se mettent en pause");
 }finally{p.fermer();}
});
test("Les styles conservent exactement la même hauteur avant et après insertion",()=>{
 const s=read("public/vitrine/sde-versets.css");
 assert.match(s,/body\.sde-accueil-maquette \.sde-versets-slot,\s*body\.sde-accueil-maquette \.sde-versets\s*\{[\s\S]*?height:88px;[\s\S]*?min-height:88px;[\s\S]*?max-height:88px;/);
});
