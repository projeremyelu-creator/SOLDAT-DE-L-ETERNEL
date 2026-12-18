import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";
const { JSDOM } = createRequire(import.meta.url)("jsdom");
const read = (name) => readFileSync("public/vitrine/" + name, "utf8");
const pages = ["prieres", "temoignages", "soldiers-voice", "missions-humanitaires"];
const scripts = ["portail-unifie.js", "initiatives.js"].map(read);

const init = (page) => {
  const dom = new JSDOM(read(page + ".html"), {
    url: "https://mouvement-sde.org/vitrine/" + page,
    runScripts: "outside-only", pretendToBeVisual: true
  });
  const window = dom.window;
  scripts.forEach(code => window.eval(code));
  window.document.dispatchEvent(new window.Event("DOMContentLoaded"));
  return dom;
};
import {estBraises} from "./helpers/braises.mjs";
test("quatre pages autonomes avec URLs uniques, SEO et formulaire", () => {
  for(const page of pages) {
    const html = read(page + ".html");
    const dom = init(page), d = dom.window.document;
    assert.equal(d.body.dataset.sdePage, page);
    assert.ok(d.querySelector("h1"));
    assert.ok(d.querySelector('link[rel="manifest"]'));
    assert.equal(d.querySelector('link[rel="canonical"]')?.href, "https://mouvement-sde.org/" + ({prieres:"priere",temoignages:"temoignages","soldiers-voice":"soldiers-voice","missions-humanitaires":"missions-humanitaires"})[page]);
    assert.equal(d.querySelectorAll("form[data-sde-contact]").length, 1);
    assert.ok(html.includes(estBraises(page)?"/vitrine/braises/braises.css":"/vitrine/initiatives.css"));
    assert.ok(html.includes("/vitrine/pwa-public.js"));
    assert.ok(d.querySelector("#contenu"));
    dom.window.close();
  }
});
test("navigation commune disponible sur les quatre pages",()=>{
 for(const page of pages){const dom=init(page),d=dom.window.document;
 if(estBraises(page)){
  for(const route of ['/','/portail'])assert.ok(d.querySelector('header.b-entete a[href="'+route+'"]'),page+' '+route);
  assert.ok(d.querySelector('#b-tiroir a[href="/priere"]'),page+' : menu');
  assert.ok(d.querySelector('#b-menu-bouton[aria-controls="b-tiroir"]'));
  dom.window.close();continue;
 }
 for(const route of ['/','/portail','/priere'])assert.ok(d.querySelector('.site-header a[href="'+route+'"]'));
 const btn=d.querySelector('.site-burger');btn.click();assert.equal(btn.getAttribute('aria-expanded'),'true');dom.window.close();}
});
test("formulaires : confirmation du serveur indispensable ; aucune publication de témoignage", async () => {
  for(const page of pages) {
    const dom=init(page),w=dom.window,d=w.document;
    let calls=[];
    w.fetch=async(url,options)=>{
      calls.push({url,options});
      return {ok:true,json:async()=>({ok:true})};
    };
    const form=d.querySelector("form[data-sde-contact]");
    form.elements.nom.value="Personne exemple";
    form.elements.contact.value="contact@example.org";
    form.elements.accord.checked=true;
    form.dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));
    await new Promise(done=>setTimeout(done,10));
    assert.equal(calls.length,1,page);
    assert.equal(calls[0].url,"/api/engager");
    const payload=JSON.parse(calls[0].options.body);
    assert.equal(payload.nom,"Personne exemple");
    assert.equal(payload.email,"contact@example.org");
    assert.equal(payload.source,"mouvement-sde.org/vitrine/"+page);
    assert.ok(!Object.hasOwn(payload,"publier"),"aucune publication automatique");
    assert.equal(form.querySelector(".sde-form-feedback").dataset.state,"ok");
    dom.window.close();
  }
});
test("formulaires : refuser contact invalide et consentement absent",async()=>{
  const dom=init("prieres"),w=dom.window,d=w.document;
  let sent=0;
  w.fetch=async()=>{sent++;return {ok:true,json:async()=>({ok:true})};};
  const form=d.querySelector("form[data-sde-contact]");
  form.elements.nom.value="Exemple";
  form.elements.contact.value="incorrect";
  form.dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));
  await new Promise(done=>setTimeout(done,5));
  assert.equal(sent,0);
  assert.equal(form.querySelector(".sde-form-feedback").dataset.state,"error");
  dom.window.close();
});
test("prière anonyme : aucun nom ni contact et confirmation du serveur",async()=>{
  const dom=init("prieres"),w=dom.window,d=w.document;let sent;
  w.fetch=async(url,options)=>{sent={url,body:JSON.parse(options.body)};return{ok:true,json:async()=>({ok:true,message:"Sujet reçu anonymement."})}};
  const form=d.querySelector("form[data-sde-anonymous-prayer]");assert.ok(form);assert.equal(form.querySelector('[name="nom"], [name="email"], [name="contact"]'),null);
  form.elements.sujet.value="Paix dans ma famille";form.elements.accord.checked=true;
  form.dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));await new Promise(done=>setTimeout(done,10));
  assert.equal(sent.url,"/api/priere-anonyme");assert.equal(sent.body.sujet,"Paix dans ma famille");assert.equal(sent.body.accord,true);assert.match(form.querySelector(".sde-form-feedback").textContent,/anonyme/i);dom.window.close();
});
test("liens dans Plus, accueil, mega menu et sitemap",()=>{
  const plus=read("plus.html"),home=read("index.html"),nav=read("mpa-nav.js");
  const map=readFileSync("public/sitemap.xml","utf8");
  for(const page of pages){
    assert.ok(plus.includes('href="/'+(page==='prieres'?'priere':page)+'"'));
    assert.ok(home.includes("/vitrine/"+page));
    assert.ok(nav.includes("/vitrine/"+page));
    assert.ok(map.includes("/"+({prieres:"priere",temoignages:"temoignages","soldiers-voice":"soldiers-voice","missions-humanitaires":"missions-humanitaires"})[page]+"</loc>"));
  }
});
test("manifeste public PWA séparé de l'application privée",()=>{
  const config=JSON.parse(read("manifest.webmanifest"));
  assert.equal(config.scope,"/");
  assert.equal(config.start_url,"/");
  assert.equal(config.display,"standalone");
  assert.ok(config.icons.length>=2);
  assert.ok(!read("pwa-public.js").includes('serviceWorker.register("/sw.js"'));
});
