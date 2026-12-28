import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {test} from "node:test";
import assert from "node:assert/strict";
const {JSDOM}=createRequire(import.meta.url)("jsdom");
const read=p=>readFileSync(p,"utf8");
const home=read("public/vitrine/index.html");
const scripts=["portail-unifie.js","subpage.js","discovery.js"].map(s=>[s,read("public/vitrine/"+s)]);
const pages={
  mouvement:["mouvement","axes","histoire","presence","responsables","poles"],
  programmes:["agenda","programmes","infire"],
  ressources:["ressources","galerie"],
  rejoindre:["rejoindre","membres","faq","confidentialite"],
  projets:["engagement","projets","soutenir"],
  plus:[]
};
const normalize=t=>t.replace(/\s+/g," ").trim();
function dom(page) {
  const doc=read("public/vitrine/"+page+".html");
  const d=new JSDOM(doc,{url:"https://mouvement-sde.org/vitrine/"+page,runScripts:"outside-only",pretendToBeVisual:true});
  d.window.fetch=async()=>({ok:true,json:async()=>({evenements:[]})});
  for(const [name,code] of scripts) {
    if(name==="subpage.js"&&page==="plus")continue;
    d.window.eval(code);
  }
  d.window.document.dispatchEvent(new d.window.Event("DOMContentLoaded"));
  return d;
}
import {estBraises,documentDe,pageBraises} from "./helpers/braises.mjs";
const anciennes=Object.keys(pages).filter(p=>!estBraises(p));
test("MPA: URLs HTML distinctes avec titre et URL canonique",()=>{
  const canonical=new Set();
  const routes={mouvement:"mouvement",programmes:"programmes",ressources:"enseignements",rejoindre:"rejoindre",projets:"missions",plus:"rubriques"};
  for(const page of Object.keys(pages)) {
    let url;
    if(estBraises(page)){
      const document=documentDe(page+".html");
      assert.ok(document.querySelector("main#contenu h1"),page);
      assert.equal(document.querySelectorAll(".b-nav").length,1,page);
      url=document.querySelector('link[rel="canonical"]')?.href;
    }else{
      const d=dom(page),document=d.window.document;
      assert.equal(document.body.dataset.sdePage,page);
      assert.ok(document.querySelector("main#contenu h1"));
      assert.equal(document.querySelectorAll(".site-menu").length,1);
      url=document.querySelector('link[rel="canonical"]')?.href;
      d.window.close();
    }
    assert.equal(url,"https://mouvement-sde.org/"+routes[page]);
    canonical.add(url);
  }
  assert.equal(documentDe("contact.html").querySelector('link[rel="canonical"]').href,"https://mouvement-sde.org/contact");
  assert.equal(canonical.size,6);
});
test("MPA: groupes publics et portail unique depuis l'en-tête et le menu",async()=>{
 const p=await pageBraises("rejoindre.html");
 try{
  const doc=p.d;
  for(const route of ["/","/mouvement","/programmes","/academy","/enseignements","/missions","/priere","/portail"])
    assert.ok(doc.querySelector('.b-entete a[href="'+route+'"], #b-tiroir a[href="'+route+'"]'),route);
  const btn=doc.getElementById("b-menu-bouton");assert.equal(btn.getAttribute("aria-controls"),"b-tiroir");
  btn.click();assert.equal(btn.getAttribute("aria-expanded"),"true");
  doc.querySelector("#b-tiroir [data-b-fermer-menu].b-tiroir-fermer").click();assert.equal(btn.getAttribute("aria-expanded"),"false");
 }finally{p.fermer();}
});
test("MPA: les sections éditoriales existantes sont reprises sans altérer leurs textes",()=>{
  const source=new JSDOM(home).window.document;
  for(const [name,ids] of Object.entries(pages)){
    // Les pages refaites en décembre 2026 portent un texte réécrit : leurs sections sont vérifiées par leur propre contrat.
    if(estBraises(name)){
      const t=documentDe(name+".html");
      const attendues={mouvement:["identite","histoire","presence","leaders","poles"],programmes:["agenda","tpa-2026","infire"],rejoindre:["rejoindre","suivi"]}[name];
      for(const id of attendues)assert.ok(t.getElementById(id),name+"/"+id);
      continue;
    }
    const target=new JSDOM(read("public/vitrine/"+name+".html")).window.document;
    for(const id of ids){
      const a=source.getElementById(id),b=target.getElementById(id);
      assert.ok(a&&b,name+"/"+id);
      if(id==='membres'){
        // Les coordonnées sont désormais regroupées dans le pied de page Contact.
        assert.match(b.textContent,/Créer mon compte|Mon Portail/i);
        assert.equal(b.querySelectorAll('.carte-acces').length,1,'un seul portail public');
        assert.ok(target.querySelector('a[href="mailto:infosoldat@gmail.com"]'));
      }else if(name==="programmes"&&id==="agenda"){
        // La TPA comporte un accès direct à l'affiche et sa date détaillée ;
        // la prose originale reste rigoureusement identique.
        const preserved=b.cloneNode(true);
        const extras=[...preserved.querySelectorAll('[data-sde-tpa-extra]')];
        assert.equal(extras.length,2,"Date et lien de l'affiche TPA attendus");
        extras.forEach(element=>element.remove());
        const modalites=preserved.querySelector("#tpa-modalites");
        const aleph=preserved.querySelector("#aleph-12-agenda");
        assert.match(modalites?.textContent??"",/ne vaut pas confirmation/);
        assert.ok(aleph?.querySelector('a[href="/aleph-12"]'));
        modalites.remove();
        aleph.remove();
        preserved.querySelector('p:has(a[href="#infire"])')?.remove();
        const historique=a.cloneNode(true);
        const archive=[...historique.querySelectorAll('#agenda-liste .rdv')].find(c=>/IN FIRE 2026/.test(c.querySelector("h3")?.textContent||""));
        assert.ok(archive);
        archive.remove();
        assert.equal(normalize(preserved.textContent),normalize(historique.textContent),name+"/"+id);
      }else if(name==="ressources"&&id==="ressources"){
        // Les six publications héritées sont conservées à l'identique ;
        // seul le PDF officiel ajouté et le compteur sont nouveaux.
        const copie=b.cloneNode(true);
        const officiel=copie.querySelector('[data-sde-officiel="chronogramme-infire"]');
        assert.ok(officiel,"document téléchargeable officiel");
        officiel.remove();
        copie.querySelector("#res-compteur").textContent="6 ressources";
        assert.equal(normalize(copie.textContent),normalize(a.textContent),name+"/"+id);
      }else if(name==="rejoindre"&&id==="confidentialite"){
        // Lien utile vers la politique détaillée, sans modifier le texte légal originel.
        const preserved=b.cloneNode(true);
        const link=preserved.querySelector('a[href="/confidentialite"]');
        assert.ok(link,"Lien vers la politique détaillée requis");
        link.closest("p")?.remove();
        assert.equal(normalize(preserved.textContent),normalize(a.textContent),name+"/"+id);
      }else if(name==="rejoindre"&&id==="rejoindre"){
        // Le texte d'accueil a été clarifié : le contact ne crée pas de compte.
        assert.match(b.textContent,/ne crée pas de compte/i);
        assert.ok(target.querySelector('a[href="/portail?mode=inscription"]'));
        assert.ok(b.querySelector('form#form-rejoindre'));
        assert.ok(b.querySelector('[name="pole"]'));
        assert.ok(b.querySelector('#f-objet'));
      }else if(name==="programmes"&&id==="programmes"){
        // La prose d'origine est préservée ; seul le CTA TPA est ajouté.
        const preserved=b.cloneNode(true);
        const signup=preserved.querySelector(".sde-tpa-inscription");
        assert.ok(signup,"Le CTA TPA doit figurer sur la fiche du programme");
        assert.match(signup.getAttribute("href"),/^\/contact\?objet=/);
        signup.remove();
        const aleph=preserved.querySelector('article:has(a[href="/aleph-12"])');
        const ancienAleph=a.querySelector('article:has(img[src="/vitrine/illus/prog-aleph12.svg"])');
        assert.match(aleph?.textContent??"",/4 au 15 janvier 2027/);
        assert.ok(ancienAleph);
        aleph.replaceWith(ancienAleph.cloneNode(true));
        assert.equal(normalize(preserved.textContent),normalize(a.textContent),name+"/"+id);
      }else if(name==="programmes"&&id==="infire"){
        // Après la date officielle, la fiche devient une archive : plus de
        // confirmation de venue ni de calendrier passé, mais les documents restent accessibles.
        assert.match(b.textContent,/Événement terminé/);
        assert.equal(b.querySelector("#f-venue"),null);
        assert.ok(b.querySelector('a[href="/album-infire"]'));
        assert.ok(b.querySelector('a[href="/vitrine/infire-2026/chronogramme-officiel.pdf"]'));
      }else if(name==="projets"&&id==="projets"){
        // Les textes d'origine sont inchangés ; seuls deux CTA de navigation
        // explicites ont été ajoutés aux cartes IN FIRE et Médiathèque.
        const editable=b.cloneNode(true);
        const links=[...editable.querySelectorAll(".sde-projet-cta")];
        assert.equal(links.length,2,"Deux liens directs attendus sur les projets");
        for(const link of links)link.remove();
        assert.equal(normalize(editable.textContent),normalize(a.textContent).replace("En cours IN FIRE 2026 Organiser la conférence internationale du 31 octobre 2026 à Abidjan : lieu, orateurs, logistique, communication et accueil.","Réalisé IN FIRE 2026 Conférence internationale tenue le 31 octobre 2026 à Abidjan. Retrouvez le programme et les archives de cette édition."),name+"/"+id);
      }else if(name==="mouvement"&&id==="mouvement"){
        // Seule la formulation doctrinale des six axes change sur la page publique.
        const ancienne=normalize(a.textContent);
        const nouvelle=ancienne.replace(
          "Réveiller, restaurer, former, équiper et envoyer",
          "Rassembler et unir, former, réveiller, restaurer, équiper et envoyer"
        );
        assert.notEqual(ancienne,nouvelle,"la version source contenait bien cinq actions");
        assert.equal(normalize(b.textContent),nouvelle,name+"/"+id);
      }else if(name==="mouvement"&&id==="axes"){
        // Nouvelle décision officielle : le chapitre « Parcours » comporte six
        // axes, pas cinq, dans l'ordre approuvé par le Mouvement.
        const titres=[...b.querySelectorAll('ol.six-axes > li h3')].map(el=>el.textContent.trim());
        assert.deepEqual(titres,["Rassembler et Unir","Former","Réveiller","Restaurer","Équiper","Envoyer"]);
        assert.match(b.textContent,/Six axes pour former un soldat/);
        assert.equal(a.querySelectorAll('ol > li').length,5,"ancienne version source");
      }else if(name==="projets"){assert.equal(normalize(b.textContent),normalize(a.textContent).replace("ALEPH 12","ALPHA 12"),name+"/"+id);}
      else assert.equal(normalize(b.textContent),normalize(a.textContent),name+"/"+id);
      if(name==="projets"&&id==="engagement"){
        assert.equal(b.querySelectorAll('img[src="/vitrine/photos/alpha-12-logo-2027.webp"]').length,1,"nouveau logo officiel uniquement");
        assert.equal(b.querySelectorAll('img:not([src="/vitrine/photos/alpha-12-logo-2027.webp"])').length,a.querySelectorAll("img").length,name+"/"+id+" autres images");
      }else assert.equal(b.querySelectorAll("img").length,a.querySelectorAll("img").length,name+"/"+id+" images");
      if(!(name==="programmes"&&id==="infire"))
        assert.equal(b.querySelectorAll("form").length,a.querySelectorAll("form").length,name+"/"+id+" forms");
    }
  }
});
test("MPA: le formulaire d'adhésion garde les champs attendus par la même API",()=>{
  const form=documentDe("rejoindre.html").querySelector("form[data-b-engager]");
  assert.ok(form);
  assert.deepEqual([...form.elements].map(x=>x.getAttribute("name")).filter(Boolean),["objet","nom","tel","email","ville","pole","programme","motivation","piege"]);
  assert.ok(read("public/vitrine/braises/braises.js").includes('envoyer("/api/engager", data)'));
  assert.ok(read("src/worker.js").includes('objet === "Devenir membre"'),"les règles d'adhésion du serveur s'appliquent");
});
test("MPA: recherche et galerie restent utilisables sur la page ressources",()=>{
  const d=dom("ressources"),document=d.window.document;
  const input=document.querySelector("#sde-search-ressources");
  assert.ok(input);
  input.value="révélation";
  input.dispatchEvent(new d.window.Event("input",{bubbles:true}));
  assert.ok([...document.querySelectorAll("#ressources-grille .ressource-carte")].some(c=>!c.hidden));
  const first=document.querySelector(".galerie-ouvrir");
  assert.ok(first);
  first.click();
  assert.equal(document.querySelector(".sde-modal").getAttribute("aria-hidden"),"false");
  document.querySelector(".sde-modal-close").click();
  assert.equal(document.querySelector(".sde-modal").getAttribute("aria-hidden"),"true");
  d.window.close();
});
test("Enseignements : les ressources publiées sont téléchargeables directement",async()=>{
  const d=new JSDOM(read("public/vitrine/ressources.html"),{url:"https://mouvement-sde.org/enseignements",runScripts:"outside-only",pretendToBeVisual:true});
  d.window.fetch=async()=>({ok:true,json:async()=>({ressources:[{id:"livre",titre:"Livre SDE",type:"livre",auteur:"Jérémy l’Élu",description:"Enseignement",telechargement:"/api/ressources-publiques/livre/telecharger",lien:""}]})});
  d.window.eval(read("public/vitrine/ressources-public.js"));d.window.document.dispatchEvent(new d.window.Event("DOMContentLoaded"));await new Promise(done=>setTimeout(done,5));
  const card=d.window.document.querySelector("#ressources-grille .ressource-carte:not([data-sde-officiel])");assert.equal(card.querySelector("h3").textContent,"Livre SDE");
  assert.equal(card.querySelector(".res-download").getAttribute("href"),"/api/ressources-publiques/livre/telecharger");assert.match(d.window.document.getElementById("res-compteur").textContent,/2 ressources/);d.window.close();
});
test("MPA: programmation — agenda futur et archive IN FIRE présents",()=>{
  const document=documentDe("programmes.html");
  assert.equal(document.querySelector("#f-venue"),null);
  assert.ok(document.querySelector("[data-b-agenda]"));
  assert.ok(document.querySelector('#infire a[href="/album-infire"]'));
  assert.match(document.getElementById("infire").textContent,/31 octobre/);
});
test("MPA: base CSS mutualisée plutôt que dupliquée sur six HTML",()=>{
  const source=new JSDOM(home).window.document;
  const fromHome=source.querySelector("style")?.textContent;
  // Le DOM normalise CRLF en LF dans une balise <style>; comparer le
  // contenu CSS, indépendamment des fins de ligne de l'hôte de tests.
  assert.equal(read("public/vitrine/mpa-base.css").replace(/\r\n/g,"\n"),fromHome?.replace(/\r\n/g,"\n"));
  for(const name of Object.keys(pages)){
    const html=read("public/vitrine/"+name+".html");
    assert.ok(html.includes(estBraises(name)?"/vitrine/braises/braises.css":"/vitrine/portail-subpage.css"),name);
    assert.ok(!html.includes("<style>"),"CSS dupliqué sur "+name);
  }
});
test("MPA: galerie média conserve photo précédente et suivante",()=>{
  const d=dom("ressources"),document=d.window.document;
  document.querySelector(".galerie-ouvrir").click();
  const before=document.querySelector(".sde-modal img").src;
  document.querySelector(".sde-modal-next").click();
  const after=document.querySelector(".sde-modal img").src;
  assert.notEqual(before,after);
  document.querySelector(".sde-modal-prev").click();
  assert.equal(document.querySelector(".sde-modal img").src,before);
  document.querySelector(".sde-modal-close").click();
  d.window.close();
});
test("MPA: formulaire d'adhésion envoyé à /api/engager (simulation hors production)",async()=>{
  const p=await pageBraises("rejoindre.html");
  try{
    const form=p.d.querySelector("form[data-b-engager]");
    const remplir={nom:"Test Usage",tel:"+2250700000000",email:"test@exemple.ci",ville:"Abidjan",pole:"Impact social & humanitaire",programme:"IN FIRE",motivation:"Servir."};
    for(const [k,v] of Object.entries(remplir))form.querySelector('[name="'+k+'"]').value=v;
    form.querySelector("#a-accord").checked=true;
    form.dispatchEvent(new p.w.Event("submit",{bubbles:true,cancelable:true}));
    await new Promise(r=>setTimeout(r,20));
    assert.equal(p.envois[0]?.url,"/api/engager");
    assert.equal(p.envois[0].corps.objet,"Devenir membre");
    assert.equal(p.envois[0].corps.ville,"Abidjan");
    assert.equal(p.d.getElementById("adhesion-confirmation").hidden,false);
    assert.match(p.d.getElementById("adhesion-confirmation").textContent,/SDE-1042/);
  }finally{p.fermer();}
});
test("MPA: pages sensibles absentes du sitemap et pages publiques ajoutées",()=>{
  const map=read("public/sitemap.xml");
  for(const page of Object.keys(pages))assert.ok(map.includes("/"+({mouvement:"mouvement",programmes:"programmes",ressources:"enseignements",rejoindre:"contact",projets:"missions",plus:"rubriques"})[page]+"</loc>"),page);
  assert.ok(!map.includes("/vitrine/engagements"));
  assert.ok(!map.includes("app.mouvement-sde.org"));
  assert.ok(!map.includes("/vitrine/formulaire"));
});
test("MPA: les pages historiques continuent à charger la nouvelle navigation",()=>{
  for(const p of ["index","academy","formulaire","engagements"]){
    const h=read("public/vitrine/"+p+".html");
    assert.ok(h.includes(p==="index"?"mpa-nav.js":"portail-unifie.js"),p);
    assert.ok(h.includes(p==="index"?"mpa.css":"portail-unifie.css"),p);
  }
});
test("MPA: la barre basse est réservée au mobile et le méga-menu au PC",()=>{
  const css=read("public/vitrine/mpa.css");
  assert.ok(css.includes("body.sde-portal .nav-mobile.sde-global-nav { display:none !important; }"),"barre mobile masquée sur grand écran");
  assert.ok(css.includes("body.sde-portal .sde-mega-nav { display:flex !important; }"),"méga-menu affiché sur PC");
  assert.ok(css.includes("body.sde-portal .sde-mega-nav { display:none !important; }"),"méga-menu masqué sur mobile");
  assert.ok(css.includes("body.sde-portal .sde-global-nav { display:block !important; }"),"barre présente sur mobile");
  assert.ok(css.includes('.sde-mega:not([open]) > .sde-mega-panel { display:none !important; }'),"panneau fermé masqué sur PC");
});
test("MPA: le menu commun répond à Échap et rend le focus au bouton",async()=>{
 const p=await pageBraises("mouvement.html");
 try{
  const btn=p.d.getElementById("b-menu-bouton"),tiroir=p.d.getElementById("b-tiroir");
  btn.focus();btn.click();assert.equal(tiroir.dataset.ouvert,"1");
  tiroir.querySelector("nav a").focus();
  tiroir.dispatchEvent(new p.w.KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
  assert.equal(tiroir.dataset.ouvert,undefined);assert.equal(p.d.activeElement,btn);
 }finally{p.fermer();}
});
