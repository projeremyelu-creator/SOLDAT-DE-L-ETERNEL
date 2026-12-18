import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const css=readFileSync('public/vitrine/sde-sitewide-2026.css','utf8');
const home=readFileSync('public/vitrine/portail.html','utf8');
const mouvement=readFileSync('public/vitrine/mouvement.html','utf8');
const missions=readFileSync('public/vitrine/projets.html','utf8');
const interaction=readFileSync('public/vitrine/organigramme-interactif.js','utf8');
const dom=s=>new JSDOM(s,{url:'https://mouvement-sde.org/mouvement',runScripts:'outside-only'});
import {documentDe,CSS_BRAISES} from './helpers/braises.mjs';
const braises=CSS_BRAISES();
test('Lisibilité : Accueil, slogan et verset sur fond nuit en encre cendre et or',()=>{
 const d=documentDe('portail.html');
 assert.equal(d.querySelector('.b-heros').getAttribute('data-surface'),'nuit');
 assert.match(braises,/\.b-heros \.b-h1 \{ color: var\(--cendre\); \}/);
 assert.match(braises,/\.b-heros \.b-h1 em \{[^}]*color: var\(--or\)/);
 assert.match(braises,/\.b-heros-verset \{[^}]*color: #e9dfc7/);
});
test('Lisibilité : citations, valeurs, axes, histoire, pôles et biographie selon leur surface',()=>{
 const d=documentDe('mouvement.html');
 for(const [id,surface] of [['identite','cendre'],['fondement','cendre'],['valeurs','cendre'],['histoire','nuit'],['leaders','cendre'],['poles','nuit'],['presence','nuit']])
  assert.equal(d.getElementById(id).getAttribute('data-surface'),surface,id);
 assert.match(braises,/\[data-surface="nuit"\][^}]*--texte: var\(--cendre\)/);
 assert.match(braises,/\[data-surface="cendre"\][^}]*--texte: var\(--nuit\)/);
 assert.match(braises,/\[data-surface="cendre"\] \.b-verset cite \{ color: var\(--braise\); \}/);
 assert.ok(d.getElementById('organigramme'));
});
test('Lisibilité : le pied de page reste contrasté sur toutes les pages',()=>{
 assert.match(braises,/\.b-pied \{ background: #140c20; color: #d9cfe6;/);
 assert.match(braises,/\.b-pied a \{ color: var\(--cendre\) !important; \}/);
 assert.match(braises,/\.b-pied h2 \{[^}]*color: var\(--or-clair\)/);
 for(const n of ['portail.html','mouvement.html'])assert.ok(documentDe(n).querySelector('footer.b-pied'),n);
 assert.match(missions,/<footer class="b-pied"/,'Projets : pied de page braises contrasté');
});
test('Missions : montants et message de trésorerie lisibles sur le fond vert',()=>{
 const doc=dom(missions).window.document;
 assert.equal(doc.querySelectorAll('#soutenir .montants li').length,4);
 assert.match(css,/#soutenir \.tete-section \.montants li\{/);
 assert.match(css,/color:#261445!important;-webkit-text-fill-color:#261445!important/);
 assert.match(css,/#soutenir \.enveloppe>div\[style\*="text-align:center"\]>p/);
});
test('Missions : IN FIRE et médiathèque ont des accès directs vers des pages existantes',()=>{
 const doc=dom(missions).window.document;
 const cards=[...doc.querySelectorAll('#projets .projet-carte')];
 assert.equal(cards.length,4);
 assert.equal(cards[0].querySelector('h3 a')?.getAttribute('href'),'/programmes#infire');
 assert.equal(cards[0].querySelector('.sde-projet-cta')?.getAttribute('href'),'/programmes#infire');
 assert.equal(cards[1].querySelector('h3 a')?.getAttribute('href'),'/enseignements');
 assert.equal(cards[1].querySelector('.sde-projet-cta')?.getAttribute('href'),'/enseignements');
 const worker=readFileSync('src/worker.js','utf8');
 assert.ok(worker.includes('"/programmes": "/vitrine/programmes.html"'));
 assert.ok(worker.includes('"/enseignements": "/vitrine/ressources.html"'));
 assert.match(css,/\.sde-projet-cta\{[\s\S]*?min-height:44px/);
 assert.match(css,/\.sde-projet-cta\):focus-visible/);
});
test('Organigramme : les 8 niveaux fonctionnent au clic, avec sélection unique',()=>{
 const d=dom(mouvement);try{
  const {window:w}=d,document=w.document;
  w.eval(interaction);
  document.dispatchEvent(new w.Event('DOMContentLoaded',{bubbles:true}));
  const nodes=[...document.querySelectorAll('#organigramme [data-org-node]')];
  assert.equal(nodes.length,8);
  assert.ok(nodes.every(n=>n.getAttribute('role')==='button'&&n.getAttribute('tabindex')==='0'));
  nodes[2].click();
  assert.equal(nodes[2].getAttribute('aria-pressed'),'true');
  assert.equal(nodes[0].getAttribute('aria-pressed'),'false');
  assert.match(document.querySelector('#sde-org-detail').textContent,/Pôle 1/);
  nodes[5].click();
  assert.equal(nodes[2].getAttribute('aria-pressed'),'false');
  assert.equal(nodes[5].getAttribute('aria-pressed'),'true');
  assert.match(document.querySelector('#sde-org-detail').textContent,/Pôle 4/);
 }finally{d.window.close()}
});
test('Organigramme : Entrée/Espace, retour vocal et mouvement réduit',()=>{
 const d=dom(mouvement);try{
  const {window:w}=d,document=w.document;
  w.eval(interaction);
  document.dispatchEvent(new w.Event('DOMContentLoaded'));
  const node=document.querySelector('#organigramme [data-org-node]');
  for(const key of ['Enter',' ']){
   node.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
   assert.equal(node.getAttribute('aria-pressed'),'true');
  }
  assert.ok(node.hasAttribute('aria-label'));
  assert.equal(document.getElementById('sde-org-detail').getAttribute('aria-live'),'polite');
  assert.match(css,/@keyframes sde-org-sparkle/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css,/body\[data-motion="paused"\]/);
 }finally{d.window.close()}
});
test('Modifications isolées : ni formulaires ni permissions privées modifiés',()=>{
 assert.ok(!css.includes('#sde-operations-nav'));
 assert.ok(!css.includes('.ref-toolbar'));
 const source=readFileSync('public/vitrine/mouvement.html','utf8');
 assert.match(source,/organigramme-interactif\.js/);
 assert.ok(source.includes('aria-pressed="false"'));
 assert.ok(missions.includes('Contacter la trésorerie'));
});
test('Les surfaces ajoutées au contrôle public sont compilées et leurs paires gardent au moins 4,5:1',()=>{
 const source=readFileSync('public/vitrine/sde-declinaisons-fonctionnelles-2027.css','utf8');
 const build=readFileSync('scripts/build-experience.mjs','utf8');
 assert.match(build,/readFileSync\(declinationCSSFile,'utf8'\)/);
 for(const selector of ['.sde-public-document-dark','.sde-2027-pillar-copy','.hub-calendar .day>strong','.sde-privacy-note a','.hub-form :is(input,textarea)::placeholder'])
   assert.ok(source.includes(selector),selector);
 const luminance=hex=>hex.match(/[a-f\d]{2}/gi).map(x=>parseInt(x,16)/255)
  .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
  .reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
 for(const [fore,back] of [['#253249','#fffdf8'],['#674814','#faf7f0'],['#faf6eb','#08172d'],['#faf4e8','#152737'],['#f3d18a','#172942'],['#49566c','#fffdf8']]){
  assert.ok(source.includes(fore),fore);
  const [a,b]=[luminance(fore),luminance(back)];
  assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,[fore,back]);
 }
 for(const file of ['academy-programme-24','verifier-attestation']){
  const doc=new JSDOM(readFileSync(`public/vitrine/${file}.html`,'utf8'));
  assert.ok(doc.window.document.body.classList.contains('sde-public-document-dark'),file);
  doc.window.close();
 }
});
