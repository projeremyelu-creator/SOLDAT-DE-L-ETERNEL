import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {test} from "node:test";
import assert from "node:assert/strict";
import {assainirSite,bannierePourPage} from "../src/worker.js";
const require=createRequire(import.meta.url);

test("assainirSite filtre les champs et refuse les liens dangereux", () => {
  const r = assainirSite({
    contact: { email: "contact@mouvement-sde.org", telephone: "+225 07 78 68 95 73" },
    programmes: { liste: [
      { titre: "Holy Brunch", rythme: "Mensuel", texte: "x".repeat(900), lien: "javascript:alert(1)", image: "/vitrine/illus/prog-brunch.svg", secret: "non" },
      { titre: "", texte: "sans titre" },
      { titre: "IN FIRE", lien: "#infire", image: "https://evil.example/x.svg", feu: true }
    ] },
    banniere: { texte: "Bienvenue", lien: "//evil.example" }
  });
  assert.equal(r.contact.email, "contact@mouvement-sde.org");
  assert.equal(r.programmes.length, 2);
  assert.equal(r.programmes[0].texte.length, 400);
  assert.equal(r.programmes[0].lien, "");
  assert.equal(r.programmes[0].secret, undefined);
  assert.equal(r.programmes[1].image, "");
  assert.equal(r.programmes[1].lien, "#infire");
  assert.equal(r.banniere.lien, "");
});

test("assainirSite rejette e-mail et téléphone invalides, et gère l'absence de données", () => {
  assert.deepEqual(assainirSite({ contact: { email: "pas un mail", telephone: "abc" } }).contact, { email: "", telephone: "" });
  const vide = assainirSite({});
  assert.deepEqual(vide.programmes, []);
  assert.equal(vide.banniere.texte, "");
  assert.equal(assainirSite({ banniere: { texte: "Info", actif: false } }).banniere.texte, "");
});

function page(nom, site) {
  const {JSDOM}=require("jsdom");
  const d = new JSDOM(readFileSync("public/vitrine/" + nom + ".html", "utf8"), { url: "https://mouvement-sde.org/vitrine/" + nom, runScripts: "outside-only", pretendToBeVisual: true });
  d.window.fetch = async (u) => ({ ok: true, json: async () => (String(u).startsWith("/api/site") ? site : { evenements: [] }) });
  d.window.eval(readFileSync("public/vitrine/sde-contact-public.js", "utf8"));
  d.window.document.dispatchEvent(new d.window.Event("DOMContentLoaded"));
  return d;
}
const attendre = () => new Promise((r) => setTimeout(r, 30));

test("la page Contact affiche les coordonnées publiques configurées", async () => {
  const d = page("contact", { contact: { email: "contact@mouvement-sde.org", telephone: "+225 01 02 03 04 05" }, programmes: [{ titre: "Nouveau programme", libelle: "Participer" }] });
  await attendre();
  const doc = d.window.document;
  assert.equal(doc.querySelector("#c-mail").textContent, "contact@mouvement-sde.org");
  assert.equal(doc.querySelector("#c-tel").textContent, "+225 01 02 03 04 05");
  assert.equal(doc.querySelector("#c-mail").getAttribute("href"),"mailto:contact@mouvement-sde.org");
  assert.equal(doc.querySelector("#c-tel").getAttribute("href"),"tel:+2250102030405");
});

test("la page Programmes conserve les fiches officielles et un conteneur éditorial serveur",async()=>{
 const d=page("programmes",{});
 await attendre();
 assert.ok(d.window.document.querySelector(".programmes"));
 assert.ok(d.window.document.querySelector("#a-venir"));
});

test("affichage serveur : cartes et bannière sont échappées et complètes", async () => {
  const {htmlProgrammes, htmlBanniere} = await import("../src/worker.js");
  const h = htmlProgrammes([{ titre: 'A <b>"x"</b>', rythme: "Chaque jeudi", texte: "T", lien: "", libelle: "", image: "/vitrine/illus/prog-brunch.svg", feu: true }]);
  assert.match(h, /class="programme revele vu feu"/);
  assert.match(h, /A &lt;b&gt;&quot;x&quot;&lt;\/b&gt;/);
  assert.match(h, /href="\/contact#rejoindre" data-sujet=/);
  assert.match(h, /Participer/);
  assert.equal(htmlBanniere({ texte: "", lien: "" }), "");
  assert.match(htmlBanniere({ texte: "Info <i>", lien: "/x" }), /href="\/x"[^>]*>Info &lt;i&gt;<\/a>/);
});

test("La bannière éditoriale reste configurable sans doubler l'en-tête Programmes",()=>{
 const b={texte:"TRAVERSEE PROPHETIQUE ANNUELLE - TPA",lien:"/programmes#tpa-2026"};
 assert.equal(bannierePourPage("programmes",b),"","Aucun second bandeau au-dessus de l'agenda TPA");
 assert.match(bannierePourPage("contact",b,Date.parse("2026-12-17T00:00:00Z")),/site-banniere/,"Annonce à venir disponible sur Contact et archivée après sa date");
 assert.match(bannierePourPage("contact",b,Date.parse("2026-12-17T00:00:00Z")),/TRAVERSEE PROPHETIQUE/);
 assert.equal(bannierePourPage("contact",{texte:"",lien:""}),"");
});

test("une ancienne bannière n'est pas réinjectée après sa date",async()=>{
 const b={texte:"TRAVERSEE PROPHETIQUE ANNUELLE - TPA",lien:"/programmes#tpa-2026"};
 assert.equal(bannierePourPage("programmes",b,Date.parse("2026-12-17T00:00:00Z")),"");
 assert.equal(bannierePourPage("contact",b,Date.parse("2026-12-28T00:00:00Z")),"");
});
