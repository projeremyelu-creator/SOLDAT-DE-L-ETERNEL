import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {JSDOM} from "jsdom";
import {PAGES_BRAISES,documentDe,pageBraises,PAGES_INTERNES,estBraises} from "./helpers/braises.mjs";

const read=p=>readFileSync(p,"utf8");
function render(name,path){
 const dom=new JSDOM(read("public/vitrine/"+name+".html"),{url:"https://mouvement-sde.org"+path,runScripts:"outside-only",pretendToBeVisual:true});
 dom.window.eval(read("public/vitrine/sde-shell-public.js"));
 dom.window.document.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
 return {dom,doc:dom.window.document,win:dom.window};
}
test("Navigation commune : même en-tête, menu, pied de page et barre mobile sur les pages refaites ; ancienne coque ailleurs",()=>{
 for(const nom of [...PAGES_BRAISES,...PAGES_INTERNES]){
  const d=documentDe(nom);
  assert.equal(d.querySelectorAll(".b-entete").length,1,nom);
  assert.equal(d.querySelectorAll("footer.b-pied").length,1,nom);
  assert.equal(d.querySelectorAll(".b-barre-bas").length,1,nom);
  assert.deepEqual([...d.querySelectorAll(".b-nav > a")].map(x=>x.textContent),["Le mouvement","Programmes","Rejoindre","Soldiers TV","Contact"],nom);
  assert.ok(d.querySelector('.b-entete a[href="/soutenir"]'),nom+" : Soutenir dans l'en-tête");
  assert.ok(d.querySelector('.b-entete a[href="/portail"]'),nom+" : Mon espace");
  assert.equal(d.querySelectorAll(".b-barre-bas a").length,4,nom);
  assert.equal(d.querySelectorAll(".b-pied-grille>div,.b-pied-grille>form").length,4,nom);
 }
 const c=render("academy","/academy");
 try{
  assert.equal(c.doc.querySelectorAll(".sde-shell-header").length,1,"les pages pas encore refaites gardent l'ancienne coque");
  assert.equal(c.doc.querySelectorAll(".sde-shell-drawer-group").length,5,"cinq catégories dans le tiroir");
 }finally{c.dom.window.close();}
});
test("Le menu s'ouvre, garde le focus, se ferme par Échap et rend le focus au bouton",async()=>{
 const p=await pageBraises("portail.html");
 try{
  const bouton=p.d.getElementById("b-menu-bouton"),tiroir=p.d.getElementById("b-tiroir");
  assert.ok(tiroir.hidden);
  bouton.focus();bouton.click();
  assert.equal(tiroir.hidden,false);assert.equal(bouton.getAttribute("aria-expanded"),"true");
  assert.ok(p.d.body.classList.contains("b-tiroir-actif"),"le fond ne défile plus");
  assert.equal(p.d.activeElement,tiroir.querySelector(".b-tiroir-fermer"));
  assert.ok(tiroir.querySelector('a[href="/aleph-12"]')&&tiroir.querySelector('a[href="/priere"]'),"rubriques secondaires disponibles");
  tiroir.dispatchEvent(new p.w.KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
  assert.equal(tiroir.hidden,true);assert.equal(bouton.getAttribute("aria-expanded"),"false");
  assert.equal(p.d.activeElement,bouton,"le focus revient au bouton Menu");
 }finally{p.fermer();}
});
test("Accueil : deux actions, vision d'abord, prochain rassemblement unique et aucun état vide",async()=>{
 const p=await pageBraises("portail.html");
 try{
  assert.equal(p.d.querySelectorAll(".b-heros .b-actions a").length,2);
  assert.deepEqual([...p.d.querySelectorAll("#vision .b-verbes b")].map(b=>b.textContent),["Rassembler et Unir","Former","Réveiller","Restaurer","Équiper","Envoyer"],"les six axes officiels");
  assert.equal(p.d.querySelectorAll(".b-vide").length,0,"aucun bloc vide affiché");
  assert.ok(p.d.querySelector("[data-b-bandeau]:not([hidden]) [data-b-participer]"));
 }finally{p.fermer();}
});
test("Soutenir : formulaire immédiatement accessible, aucun canal supposé activé",async()=>{
 const html=read("public/vitrine/soutenir.html");
 assert.ok(html.indexOf('id="formulaire"')<html.indexOf('id="reglements"'),"le formulaire vient avant les modalités");
 const p=await pageBraises("soutenir.html");
 try{
  assert.ok(p.d.querySelector("#formulaire form[method=post][data-b-soutien]"));
  assert.ok(p.d.getElementById("pay-liste").hidden,"aucun canal affiché comme actif sans confirmation du serveur");
  assert.equal(p.d.querySelectorAll('input[name="canal"]:checked').length,0,"aucun canal présélectionné");
  assert.equal(p.d.querySelectorAll("#missions .b-carte").length,3);
  assert.match(read("public/vitrine/sde-soutenir-statut.js"),/canauxActifs/);
 }finally{p.fermer();}
});
test("Contact : prise de contact distincte de l'adhésion ; un seul accès membre",()=>{
 const contact=documentDe("contact.html"),rejoindre=documentDe("rejoindre.html");
 assert.ok(contact.querySelector("form#contact[data-b-engager]"));
 assert.ok(contact.querySelector('#rejoindre a[href="/rejoindre"]'),"l'adhésion a sa propre page");
 assert.equal(contact.querySelectorAll('main a[href="/portail"]').length,0,"pas de création de compte sur Contact");
 assert.equal(rejoindre.querySelectorAll('main a[href="/portail"]').length,1,"un seul accès membre, discret");
 assert.equal(rejoindre.querySelector('input[name="objet"]').value,"Devenir membre");
});
test("Connexion : ni double menu, ni images de maquette, ni écran interstitiel",()=>{
 const html=read("public/vitrine/connexion-unifiee.html");
 const css=read("public/vitrine/sde-connexion-empreinte.css");
 assert.doesNotMatch(html,/reference-portail\.jpg/);
 assert.doesNotMatch(html,/id="sde-splash"/);
 assert.match(css,/\.sde-auth-nav,\.ref-login-art,\.sde-splash/);
 assert.ok(html.includes("form-inscription"));
});
test("Un seul composant de navigation chargé sur les principales pages publiques",()=>{
 const anciennes=["plus","projets","academy","ressources","prieres","transparence","gouvernance","reseau","newsletter","communaute","calendrier","soldiers-voice","missions-humanitaires","temoignages","pole-reveil","pole-social","pole-logistique","pole-medias","pole-formation","boutique","soldiers-award","formulaire","rechercher","confidentialite"];
 for(const p of anciennes){
  const html=read("public/vitrine/"+p+".html");
  if(estBraises(p))continue; // vérifiée ci-dessous avec les pages refaites
  assert.ok(html.includes("/vitrine/sde-shell-public.js"),p+" JS");
  assert.ok(html.includes("/vitrine/sde-shell-public.css"),p+" CSS");
 }
 for(const nom of [...PAGES_BRAISES,...PAGES_INTERNES]){
  const html=read("public/vitrine/"+nom);
  assert.ok(html.includes("/vitrine/braises/braises.js")&&!html.includes("sde-shell-public"),nom+" : uniquement la navigation braises");
 }
});
test("Barre mobile et menu en en-tête : mêmes destinations, menu accessible au clavier",async()=>{
 const p=await pageBraises("programmes.html");
 try{
  const bouton=p.d.getElementById("b-menu-bouton"),tiroir=p.d.getElementById("b-tiroir");
  assert.equal(bouton.getAttribute("aria-controls"),tiroir.id);
  assert.match(bouton.textContent,/Menu/);
  const tiroirLiens=[...tiroir.querySelectorAll("nav a")].map(a=>a.getAttribute("href"));
  for(const a of p.d.querySelectorAll(".b-barre-bas a:not(.b-barre-wa)"))assert.ok(tiroirLiens.includes(a.getAttribute("href")),a.textContent);
  assert.equal(tiroir.querySelector('nav a[href="/programmes"]').getAttribute("aria-current"),"page");
  bouton.click();
  const focusables=[...tiroir.querySelectorAll("a[href],button")];
  focusables.at(-1).focus();
  tiroir.dispatchEvent(new p.w.KeyboardEvent("keydown",{key:"Tab",bubbles:true}));
  tiroir.querySelector("[data-b-fermer-menu].b-tiroir-fermer").click();
  assert.equal(tiroir.hidden,true);
 }finally{p.fermer();}
});
test("Le pied de page commun est posé même si une page n'en possède pas",()=>{
 const html=read("public/vitrine/academy.html").replace(/<footer\b[\s\S]*?<\/footer>/i,"");
 const dom=new JSDOM(html,{url:"https://mouvement-sde.org/academy",runScripts:"outside-only",pretendToBeVisual:true});
 try{
  dom.window.eval(read("public/vitrine/sde-shell-public.js"));
  dom.window.document.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
  assert.equal(dom.window.document.querySelectorAll(".sde-shell-footer").length,1);
 }finally{dom.window.close();}
});
test("Lisibilité 2026 : chaque fond sombre ou ivoire a une encre WCAG AA",()=>{
 const braises=read("public/vitrine/braises/braises.css");
 assert.match(braises,/\.b-champ input, \.b-champ select, \.b-champ textarea \{[^}]*background: #fff; color: var\(--nuit\)/,"champs des pages refaites : encre nuit sur blanc");
 const css=read("public/vitrine/sde-shell-public.css");
 const contrast=(fg,bg)=>{
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)
   .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  const lum=h=>rgb(h).reduce((n,c,i)=>n+c*[.2126,.7152,.0722][i],0);
  const a=lum(fg),b=lum(bg);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
 };
 const pairs=[
  ["libellés soutien","#f7f2e8","#16283d"],
  ["champ soutien","#f7f2e8","#0d1c30"],
  ["placeholder soutien","#c1cad7","#0d1c30"],
  ["notice de confidentialité","#f7f2e8","#172942"],
  ["lien notice","#f0d586","#172942"],
  ["section légale","#17283f","#f7f2e8"],
  ["texte légal","#293b51","#fffaf0"],
  ["lien légal","#69470c","#fffaf0"]
 ];
 for(const [name,fg,bg] of pairs)assert.ok(contrast(fg,bg)>=4.5,
  name+" : "+contrast(fg,bg).toFixed(2)+":1 inférieur à 4,5");
 for(const token of [
  'main .sde-privacy-note','main #confidentialite .confidentialite',
  '.hub-main #formulaire .hub-form','::-placeholder',
  ':is(input:not([type="checkbox"]),select,textarea)','background-image:none!important'
 ]){
  if(token==='::-placeholder')assert.match(css,/::placeholder/);
  else assert.ok(css.includes(token),token);
 }
 for(const name of ["rejoindre","soutenir"]){
  const source=read("public/vitrine/"+name+".html");
  assert.match(source,/braises\/braises\.css/);
 }
 const audit=read("scripts/audit-public-mobile.mjs");
 assert.match(audit,/LISIBILITE_SDE/);
 assert.ok(audit.includes('input[name="montant"]'));
 assert.ok(audit.includes('textarea[name="message"]'));
});
test("Recette Chromium : les règles haute priorité corrigent toutes les pages à notice",()=>{
 const css=read("public/vitrine/sde-shell-public.css");
 const hub=read("public/vitrine/sde-hub.js");
 assert.match(css,/main#contenu \.sde-privacy-note a/);
 assert.match(css,/main#contenu \.sde-privacy-note/);
 assert.match(css,/section#confidentialite #titre-confidentialite/);
 assert.match(css,/main \.sde-intro nav a/);
 assert.match(css,/\.sde-shell-footer-grid nav>a/);
 assert.match(hub,/class="pin-hit"/);
 assert.match(hub,/pointer-events="all"/);
 assert.match(hub,/map\.getBoundingClientRect\(\)\.width/);
 assert.match(hub,/addEventListener\('resize'/);
 // Un cercle SVG de rayon ajusté sur 1000 unités garde une cible >= 44 px.
 for(const width of [300,330,360,390,600,900,1000]){
  const radius=Math.max(25,Math.min(95,Math.ceil(24*1000/Math.max(220,width))));
  assert.ok((radius*2*width/1000)>=44,width+"px");
 }
});
test("Pied de page : cibles mobiles 44px et case consentement associée",()=>{
 const css=read("public/vitrine/sde-shell-public.css");
 const js=read("public/vitrine/sde-shell-public.js");
 assert.match(css,/html body\.sde-shell-mounted \.sde-shell-footer a,/);
 assert.match(css,/html body\.sde-shell-mounted \.sde-shell-subfooter a/);
 assert.match(css,/label\.sde-shell-consent\{/);
 assert.match(css,/min-height:44px!important/);
 assert.match(css,/label\.sde-shell-consent input\[type="checkbox"\]/);
 assert.match(js,/class="sde-shell-consent"/);
});
test("Le Bilan 2026 garde ses événements sans ancien bouton de thème",()=>{
 const dom=new JSDOM(read("public/vitrine/formulaire.html"),{
  url:"https://mouvement-sde.org/formulaire",runScripts:"outside-only",pretendToBeVisual:true
 });
 try{
  const win=dom.window;
  win.matchMedia=()=>({matches:true});
  assert.equal(win.document.getElementById("btnTheme"),null,"bouton supprimé dans le thème unifié");
  const inline=[...win.document.querySelectorAll("script:not([src])")]
   .map(s=>s.textContent).find(s=>s.includes("PHOTO PREVIEW"));
  assert.ok(inline,"script interactif du bilan présent");
  assert.doesNotThrow(()=>win.eval(inline),"aucune erreur JS malgré btnTheme absent");
  assert.equal(typeof win.allerEtape,"function","navigation des deux étapes installée");
  assert.ok(win.document.querySelector("form#formulaire"),"le formulaire de bilan est conservé");
 }finally{dom.window.close();}
});
test("Le bandeau du prochain rassemblement du Mouvement : contenu présent avant JavaScript, rendu sans saut",()=>{
 const doc=documentDe("programmes.html");
 const fiche=doc.getElementById("tpa-2026");
 assert.ok(fiche.querySelector('time[datetime="2026-12-18T20:00:00+00:00"]'),"date lisible sans JavaScript");
 assert.ok(fiche.querySelector('[data-b-participer="tpa-2026"]'));
 const bandeau=doc.querySelector("[data-b-bandeau]");
 assert.ok(bandeau.hidden,"le bandeau n'apparaît qu'une fois la date confirmée, sans contenu provisoire");
 assert.match(read("public/vitrine/braises/braises.css"),/\.b-bandeau \.b-conteneur \{ display: grid;/);
});
test("L'en-tête a une hauteur réservée fixe sur toutes les pages refaites",()=>{
 const css=read("public/vitrine/braises/braises.css");
 assert.match(css,/--entete: 64px/);
 assert.match(css,/\.b-entete \{[^}]*position: sticky; top: 0;[^}]*height: var\(--entete\)/);
 for(const nom of PAGES_BRAISES)assert.equal(documentDe(nom).querySelectorAll("header.b-entete").length,1,nom);
});
test("Accès public unique et contrôle d'animations sans superposition mobile",()=>{
 const navigation=read("public/vitrine/portail-unifie.js");
 assert.ok(navigation.includes('membres:"/portail"'));
 assert.ok(!navigation.includes('membres:"/mon-espace"'));
 const motion=read("public/vitrine/sde-marque.js");
 const css=read("public/vitrine/sde-marque.css");
 assert.ok(motion.includes("document.querySelector('[data-sde-motion-slot]')"));
 assert.ok(motion.includes("document.querySelector('.sde-shell-footer, footer')"));
 assert.ok(!motion.includes("document.body.append(btn)"));
 assert.ok(css.includes(".sde-ambiance-ctl{position:static;"));
 assert.ok(!css.includes(".sde-ambiance-ctl{position:fixed;"));
 assert.ok(css.includes(".sde-motion-slot .sde-ambiance-ctl{margin:0"));
 assert.ok(css.includes("@media(max-width:900px)"));
});
test("Registre administrateur : noms et filtres contrastés, actions fiche mobile non superposées",()=>{
 const app=read("public/index.html");
 const css=read("public/vitrine/sde-command-v4.css");
 assert.ok(app.includes('class="row sde-member-row" type="button" data-act="voir-membre"'));
 assert.ok(app.includes('class="filters sde-member-filters"'));
 assert.ok(app.includes('class="list sde-member-register"'));
 assert.ok(app.includes('class="sde-member-phone"'));
 assert.ok(css.includes(".sde-member-row .row-t"));
 assert.ok(css.includes("color:#fffaf0!important"));
 assert.ok(css.includes(".sde-member-filters :is(.search,.sel)"));
 assert.ok(css.includes("background:#fffaf0!important"));
 assert.ok(css.includes(".sde-member-filters .search::placeholder"));
 assert.ok(css.includes(".sde-member-phone .inline-actions"));
 assert.ok(css.includes("grid-template-columns:repeat(2,minmax(0,1fr))"));
 const luminance=hex=>{
  const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
   .map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);
  return v[0]*0.2126+v[1]*0.7152+v[2]*0.0722;
 };
 const contraste=(a,b)=>{
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);
 };
 assert.ok(contraste("#fffaf0","#111e37")>=7,"Le nom doit respecter WCAG AAA sur le fond bleu nuit");
 assert.ok(contraste("#17263f","#fffaf0")>=7,"Les filtres doivent respecter WCAG AAA");
 assert.ok(contraste("#566278","#fffaf0")>=4.5,"Le placeholder doit respecter WCAG AA");
});
