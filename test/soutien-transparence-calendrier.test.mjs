import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {JSDOM} from "jsdom";

const read=path=>readFileSync(path,"utf8");
const hub=read("public/vitrine/sde-hub.js");
const settle=()=>new Promise(resolve=>setTimeout(resolve,0));
const boot=(markup,url,payload,clock)=>{
 const dom=new JSDOM(markup,{url,runScripts:"outside-only",pretendToBeVisual:true});
 dom.window.fetch=async()=>({ok:true,json:async()=>payload});
 if(clock){
   const NaturalDate=dom.window.Date;
   dom.window.Date=class extends NaturalDate{
     constructor(...args){super(...(args.length?args:[clock]));}
     static now(){return NaturalDate.parse(clock);}
   };
 }
 dom.window.eval(hub);
 return dom;
};
import {documentDe,pageBraises} from "./helpers/braises.mjs";
test("Calendrier : blocage des liens dangereux, échappement du HTML, HTTPS autorisé",async()=>{
 const today="2027-01-05";
 const events=[
  {date:today,titre:'Programme <img src=x onerror=alert(1)>',lien:'javascript:alert(1)'},
  {date:today,titre:'Balise sur lien',lien:'/programmes?search=" onmouseover="alert(1)'},
  {date:today,titre:'Rencontre autorisée',lien:'https://meet.google.com/abc-defg-hij'},
  {date:today,titre:'Programme local',lien:'/programmes#tpa-2026'}
 ];
 const dom=boot('<div id="hub-calendar-title"></div><div id="hub-calendar"></div>',
  "https://mouvement-sde.org/calendrier",{evenements:events},today+"T12:00:00Z");
 await settle();
 const doc=dom.window.document;
 const links=[...doc.querySelectorAll("#hub-calendar .event a")];
 assert.equal(links.length,4);
 assert.equal(links[0].getAttribute("href"),"/programmes");
 assert.equal(links[1].getAttribute("href"),"/programmes");
 assert.equal(links[2].href,"https://meet.google.com/abc-defg-hij");
 assert.equal(links[3].getAttribute("href"),"/programmes#tpa-2026");
 assert.ok(links.every(link=>link.rel==="noopener noreferrer"));
 assert.equal(doc.querySelector("#hub-calendar img"),null,"Le titre CMS doit rester du texte sans HTML injecté");
 assert.match(links[0].textContent,/Programme <img/);
 dom.window.close();
});
test("Transparence : une publication approuvée remplace le message d'attente, sans HTML exécuté",async()=>{
 const markup=read("public/vitrine/transparence.html");
 const payload={rapports:[{periode:"2026-Q3",texte:"Bilan approuvé <img src=x onerror=alert(1)>"}]};
 const dom=boot(markup,"https://mouvement-sde.org/transparence",payload);
 await settle();
 const doc=dom.window.document;
 assert.equal(doc.querySelector("[data-sde-bilan-attente]"),null);
 const section=[...doc.querySelectorAll(".hub-section")].find(x=>/Bilans trimestriels publiés/.test(x.textContent));
 assert.ok(section);
 assert.match(section.textContent,/2026-Q3/);
 assert.match(section.textContent,/Bilan approuvé <img/);
 assert.equal(section.querySelector("img"),null);
 assert.ok(doc.querySelector('a[href="/confidentialite"]'));
 dom.window.close();
});
test("Transparence : sans données publiées, ne jamais inventer un bilan ou un montant",async()=>{
 const dom=boot(read("public/vitrine/transparence.html"),"https://mouvement-sde.org/transparence",{rapports:[]});
 await settle();
 assert.ok(dom.window.document.querySelector("[data-sde-bilan-attente]"));
 assert.equal(dom.window.document.querySelector(".hub-results"),null);
 dom.window.close();
});
test("Soutien : demande d'information et consentement, sans simulation de paiement",async()=>{
 const doc=documentDe("soutenir.html");
 assert.match(doc.body.textContent,/Paiement en ligne bientôt disponible/);
 assert.match(doc.body.textContent,/Orange Money/);
 const form=doc.querySelector("form[data-b-soutien][method=post]");
 assert.ok(form);
 assert.ok(form.querySelector("#s-accord"));
 assert.ok(form.querySelector('a[href="/confidentialite"]'));
 assert.equal(form.querySelector('[name="numeroCarte"],[name="numeroCompte"],[name="codeOtp"]'),null);
 assert.deepEqual([...form.querySelectorAll("#s-projet option")].map(o=>o.value).filter(v=>v!=="general").sort(),["in-fire-2027","missions-humanitaires","soldiers-academy"]);
 assert.ok(doc.querySelector('a[href="/transparence"]'));
 const p=await pageBraises("soutenir.html");
 try{
  const f=p.d.querySelector("form[data-b-soutien]");
  f.querySelector("#s-tel").value="+2250700112233";
  f.dispatchEvent(new p.w.Event("submit",{bubbles:true,cancelable:true}));
  await new Promise(r=>setTimeout(r,20));
  assert.equal(p.envois.length,0,"aucun envoi sans consentement");
  f.querySelector("#s-accord").checked=true;
  f.dispatchEvent(new p.w.Event("submit",{bubbles:true,cancelable:true}));
  await new Promise(r=>setTimeout(r,20));
  assert.equal(p.envois[0].url,"/api/sde-demarches");
  assert.equal(p.envois[0].corps.type,"soutien");
  assert.equal(p.envois[0].corps.consentement,true);
 }finally{p.fermer();}
});
