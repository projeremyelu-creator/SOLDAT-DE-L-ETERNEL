import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {JSDOM} from "jsdom";

const read=path=>readFileSync(path,"utf8");
const objet="Traversée Prophétique Annuelle — TPA 2026";
const invitation="/contact?objet="+encodeURIComponent(objet)+"#rejoindre";
import {documentDe,pageBraises,rassemblement} from "./helpers/braises.mjs";
test("Premier affichage : la date TPA est présente avant JavaScript sur Programmes et sur l'accueil",()=>{
  const programmes=documentDe("programmes.html");
  const fiche=programmes.getElementById("tpa-2026");
  assert.ok(fiche.querySelector('time[datetime="2026-12-18T20:00:00+00:00"]'),"date statique avant JS");
  assert.doesNotMatch(fiche.querySelector("time").textContent,/--/);
  assert.match(fiche.textContent,/Événement terminé · édition 2026/);
  assert.ok(programmes.querySelector('#alpha-12 [data-b-participer="alpha-12-2027"]'));
  const accueil=documentDe("portail.html");
  assert.ok(accueil.querySelector("#rassemblements time[datetime='2026-12-18T20:00:00+00:00']"),"accueil : date TPA statique avant JavaScript");
  assert.ok(accueil.querySelector('#rassemblements a[href="/programmes#tpa-2026"]'));
  assert.ok(accueil.querySelector("[data-b-bandeau]").hidden,"aucun bandeau provisoire avant confirmation");
});
test("Un rassemblement à venir présente une inscription directe, confirmée immédiatement, sans fausse promesse",async()=>{
  const p=await pageBraises("programmes.html",{evenements:[rassemblement({id:"alpha-12-2027",titre:"Traversée Prophétique Annuelle 2099",lienEnLigne:""})]});
  try{
    p.d.querySelector('#alpha-12 [data-b-participer="alpha-12-2027"]').click();
    await new Promise(r=>setTimeout(r,20));
    const dlg=p.d.getElementById("b-dialogue-participer");
    assert.ok(dlg.hasAttribute("open"));
    assert.equal(dlg.querySelector("[data-b-dlg-titre]").textContent,"Traversée Prophétique Annuelle 2099");
    dlg.querySelector("#p-nom").value="Participant Démonstration";dlg.querySelector("#p-tel").value="+225 07 00 11 22 33";
    dlg.querySelector("form").dispatchEvent(new p.w.Event("submit",{bubbles:true,cancelable:true}));
    await new Promise(r=>setTimeout(r,20));
    assert.equal(p.envois[0].url,"/api/engager");
    assert.match(p.envois[0].corps.objet,/^Inscription — Traversée Prophétique Annuelle 2099$/);
    const conf=dlg.querySelector("[data-b-confirmation]");
    assert.equal(conf.hidden,false);
    assert.match(conf.textContent,/Le lien de la réunion est publié dans le groupe WhatsApp/,"sans lien Meet configuré, la confirmation le dit honnêtement");
    assert.ok(conf.querySelector('a[href="https://chat.whatsapp.com/test"]'));
    assert.ok(conf.querySelector('a[download$=".ics"]'),"ajout au calendrier");
    assert.doesNotMatch(p.d.body.textContent,/ne vaut pas confirmation/);
  }finally{p.fermer();}
});
test("Le formulaire de contact reconnaît une demande liée à la TPA et l'enregistre dans l'API existante",async()=>{
  const p=await pageBraises("contact.html",{url:"https://mouvement-sde.org"+invitation});
  try{
    const form=p.d.getElementById("contact");
    assert.equal(form.querySelector("#c-objet").value,"Participer à un rassemblement");
    assert.match(form.querySelector("#c-msg").value,/Traversée Prophétique Annuelle — TPA 2026/);
    form.querySelector('[name="nom"]').value="Participant Démonstration";
    form.querySelector('[name="tel"]').value="+2250700112233";
    form.dispatchEvent(new p.w.Event("submit",{bubbles:true,cancelable:true}));
    await new Promise(r=>setTimeout(r,20));
    assert.equal(p.envois[0]?.url,"/api/engager");
    assert.equal(p.envois[0].corps.objet,"Participer à un rassemblement");
    assert.equal(p.envois[0].corps.nom,"Participant Démonstration");
    assert.equal(p.d.getElementById("contact-confirmation").hidden,false);
  }finally{p.fermer();}
});
test("La bannière ne propose plus une ancienne conférence après décembre 2026",()=>{
  const jsx=read("frontend/experience.jsx");
  assert.match(jsx,/infire\.phase==='finished'&&tpa\.phase==='hidden'/);
  assert.match(jsx,/Retrouvez nos prochains rendez-vous et formations/);
  assert.match(jsx,/href="\/programmes#tpa-2026"/);
});
test("ALPHA 12 : fiche publique atteignable, horaires validés et modalités auprès du secrétariat",async()=>{
  const accueil=new JSDOM(read("public/vitrine/portail.html")).window;
  const agenda=new JSDOM(read("public/vitrine/programmes.html")).window;
  assert.ok(accueil.document.querySelector('#rassemblements a[href="/aleph-12"]'));
  assert.ok(agenda.document.querySelector('#alpha-12 a[href="/aleph-12"]'));
  assert.ok(!/\d{1,2}h\d{2}/.test(agenda.document.getElementById("alpha-12").textContent),"aucun horaire non confirmé pour Alpha 12");
  const {default:worker}=await import("../src/worker.js");
  const env={ASSETS:{fetch:async req=>{
    assert.equal(new URL(req.url).pathname,"/vitrine/aleph-12.html");
    return new Response(req.method==="HEAD"?null:read("public/vitrine/aleph-12.html"),{headers:{"content-type":"text/html"}});
  }}};
  for (const method of ["GET","HEAD"]){
    const response=await worker.fetch(new Request("https://mouvement-sde.org/aleph-12",{method}),env,{waitUntil(){}});
    assert.equal(response.status,200);
    if(method==="HEAD"){assert.equal(await response.text(),"");continue;}
    const fiche=new JSDOM(await response.text()).window;
    const document=fiche.document;
    assert.match(document.querySelector("h1").textContent,/ALPHA 12\s*:\s*La Présence de Dieu/);
    assert.deepEqual([...document.querySelectorAll("main time")].map(el=>el.dateTime),["2027-01-04","2027-01-15"]);
    assert.match(document.querySelector("main").textContent,/04 h 30.*05 h 30/s);
    assert.match(document.querySelector("main").textContent,/20 h 00.*21 h 30/s);
    assert.doesNotMatch(document.querySelector("main").innerHTML,/meet\.google\.com/i);
    const contact=document.querySelector('main a[href^="/contact"]');
    assert.equal(new URL(contact.href,"https://mouvement-sde.org").searchParams.get("objet"),"Alpha 12");
    fiche.close();
  }
  accueil.close();agenda.close();
});
