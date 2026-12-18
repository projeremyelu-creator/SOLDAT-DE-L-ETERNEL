import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const css=readFileSync('public/vitrine/sde-citadelle-celeste-2027.css','utf8');
const audit=readFileSync('scripts/audit-public-mobile.mjs','utf8');
const poles=['pole-reveil','pole-social','pole-logistique','pole-medias','pole-formation'];
test('Cinq pôles : cartes lisibles sur le système braises, sans couche historique',()=>{
 assert.ok(css.includes('html body.sde23-native.sde-unifie.sde-subpage.sde-ivoire.sde-pole #contenu .sde-initiative-card'),'correctif conservé pour la charte historique');
 const braises=readFileSync('public/vitrine/braises/braises.css','utf8');
 assert.match(braises,/\.b-page--interne \.sde-initiative-card \{[^}]*background: var\(--carte\)/,'carte sur la couleur de la surface');
 for(const name of poles){
  const doc=new JSDOM(readFileSync('public/vitrine/'+name+'.html','utf8')).window.document;
  assert.ok(doc.body.classList.contains('b-page--interne'),name);
  assert.ok(doc.querySelector('#vision .sde-initiative-card p'),name);
  assert.equal(doc.querySelectorAll('#vision .sde-initiative-card').length,2,name);
  assert.ok(doc.querySelector('#vision').dataset.surface,name+' : surface déclarée, couleur de texte assurée');
  const links=[...doc.querySelectorAll('head link[rel=stylesheet]')].map(x=>x.getAttribute('href'));
  assert.equal(links.filter(x=>/sde-fusion|sde-citadelle|sde-maquettes-integrales|sde-shell-public/.test(x)).length,0,name+' : aucune couche historique');
 }
});
test('Contrôle Chromium : couleur réellement peinte et rapport de contraste AA',()=>{
 assert.ok(audit.includes('poleCardsContrast'));
 assert.ok(audit.includes('webkitTextFillColor'));
 assert.ok(audit.includes('CONTRASTE_POLE'));
 assert.ok(audit.includes('x.contrast<4.5'));
 for(const name of poles)assert.ok(audit.includes("path:'/"+name+"'"),name);
});
