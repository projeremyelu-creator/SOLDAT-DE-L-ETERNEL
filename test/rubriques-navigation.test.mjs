import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {JSDOM} from "jsdom";

const read=path=>readFileSync(path,"utf8");
import {pageBraises} from "./helpers/braises.mjs";
test("Les deux adresses Plus et Rubriques aboutissent à la même page publique canonique",()=>{
 const worker=read("src/worker.js");
 assert.match(worker,/if \(p === "\/plus" && \(req\.method === "GET" \|\| req\.method === "HEAD"\)\)/);
 assert.match(worker,/location:url\.origin\+"\/rubriques"\+url\.search/);
 assert.match(worker,/"\/rubriques": "\/vitrine\/plus\.html"/);
 const doc=new JSDOM(read("public/vitrine/plus.html")).window.document;
 assert.equal(doc.querySelector('link[rel="canonical"]')?.href,"https://mouvement-sde.org/rubriques");
 assert.match(doc.title,/Rubriques/);
});
test("Le menu donne accès à toutes les rubriques et se referme proprement",async()=>{
 const p=await pageBraises("portail.html");
 try{
  const d=p.d,btn=d.getElementById("b-menu-bouton"),tiroir=d.getElementById("b-tiroir");
  const links=[...tiroir.querySelectorAll('a[href="/rubriques"]')];
  assert.equal(links.length,1);
  assert.match(links[0].textContent,/Toutes les rubriques/);
  btn.click();
  assert.equal(tiroir.hidden,false);
  assert.equal(btn.getAttribute("aria-expanded"),"true");
  tiroir.dispatchEvent(new p.w.KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
  assert.equal(tiroir.hidden,true,"Échap referme le menu");
  assert.equal(btn.getAttribute("aria-expanded"),"false");
 }finally{p.fermer();}
});
test("Les options de confidentialité et les références de cinq pôles restent disponibles",()=>{
 const noms=[
  ["pole-reveil","Réveil, évangélisation & missions"],
  ["pole-social","Impact social & humanitaire"],
  ["pole-logistique","Logistique & organisation"],
  ["pole-medias","Communication, médias & digital"],
  ["pole-formation","Formation & développement intégral"]
 ];
 for(const [slug,reference] of noms){
  const dom=new JSDOM(read("public/vitrine/"+slug+".html"));
  const doc=dom.window.document;
  assert.equal(doc.querySelector("form[data-pole-engager]")?.dataset.poleReference,reference);
  assert.ok(doc.querySelector('form[data-pole-engager] a[href="/confidentialite"]'));
  dom.window.close();
 }
});
