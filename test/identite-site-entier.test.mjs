import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const css=readFileSync('public/vitrine/sde-sitewide-2026.css','utf8');
const pages=['portail','programmes','mouvement','projets','rejoindre',
  'ressources','plus','academy','boutique','prieres','missions-humanitaires',
  'soldiers-voice','soldiers-award','temoignages','404','formulaire'];
const html=page=>readFileSync('public/vitrine/'+page+'.html','utf8');
import {estBraises,documentDe,CSS_BRAISES,sansModules} from './helpers/braises.mjs';
test('Identité SDE : les pages historiques portent la direction 2+3, les pages refaites le champ de braises',()=>{
 for(const page of pages){
  const source=html(page),doc=new JSDOM(source).window.document;
  if(estBraises(page)){
   const links=[...doc.querySelectorAll('head link[rel=stylesheet]')].map(el=>el.getAttribute('href')).filter(x=>x.startsWith('/vitrine/'));
   assert.deepEqual(sansModules(links).map(x=>x.split('?')[0])[0],'/vitrine/braises/braises.css',page);
   assert.ok(sansModules(links).every(x=>/braises\.css|sde-public-media\.css/.test(x)),page+' : aucune feuille de thème historique');
   assert.ok(doc.body.classList.contains('b-page'),page);
   assert.ok(!source.includes('SDE DIGITAL — MILITAIRE PREMIUM'),page);
   continue;
  }
  const links=[...doc.querySelectorAll('head link[rel=stylesheet]')].map(el=>el.getAttribute('href'));
  assert.equal(links.filter(x=>x.includes('sde-sitewide-2026.css')).length,1,page+' : infrastructure commune conservée');
  assert.equal(links.filter(x=>x.includes('sde-citadelle-celeste-2027.css')).length,1,page+' : thème unique 2+3');
  assert.ok(links.some(x=>x.includes('sde-citadelle-reference-v4.css')),page+' : socle Citadelle V4 conservé');
  assert.ok(links.some(x=>x.includes('sde-reference-maquette-2026.css')),page+' : maquette antérieure préservée dans le socle');
   assert.ok(links.at(-1).includes('sde-maquettes-integrales.css'),page+' : couche finale intégrale');
  for(const ancien of ['sde-fusion.css','sde-maquette-hero.css','sde-v5-complet.css','sde-six-maquettes-2027.css','sde-maquette.css','accueil-maquette.css'])
   assert.equal(links.filter(x=>x.includes(ancien)).length,0,page+' : ancienne couche '+ancien);
  assert.ok(doc.body.classList.contains('sde23-native'),page+' : identité actuelle sur le vrai body');
  assert.ok(!source.includes('SDE DIGITAL — MILITAIRE PREMIUM'),page);
 }
});
test('Identité SDE : routes publiques réelles couvertes et espaces privés non altérés',()=>{
  const worker=readFileSync('src/worker.js','utf8');
  const mapping={
    '/formulaire':'formulaire','/boutique':'boutique',
    '/mouvement':'mouvement','/programmes':'programmes',
    '/academy':'academy','/enseignements':'ressources',
    '/missions':'projets','/priere':'prieres','/contact':'contact','/rejoindre':'rejoindre',
    '/temoignages':'temoignages','/soldiers-voice':'soldiers-voice','/soldiers-award':'soldiers-award',
    '/missions-humanitaires':'missions-humanitaires','/rubriques':'plus'
  };
  for(const [route,page] of Object.entries(mapping)){
    assert.ok(worker.includes('"'+route+'": "/vitrine/'+page+'.html"'),route);
    assert.match(html(page),estBraises(page)?/braises\/braises\.css/:/sde-sitewide-2026\.css/,route);
  }
  assert.ok(worker.includes('assetPortail("/vitrine/portail.html")'));
  assert.ok(!css.includes('.ref-toolbar'),'Styles privés inchangés');
  assert.ok(!css.includes('#sde-operations-nav'),'Navigation admin inchangée');
});
test('Identité SDE : le grand titre des sections ne déborde plus du bandeau de 54px',()=>{
  assert.match(css,/main#contenu>section\.section \.tete-section\{/);
  assert.match(css,/display:flex!important;flex-direction:column!important/);
  assert.match(css,/background-size:auto!important/);
  assert.match(css,/grid-template-rows:none!important/);
  assert.match(css,/\.tete-section::before\{[\s\S]*?content:none!important/);
  assert.match(css,/\.tete-section h2\{[\s\S]*?white-space:normal!important/);
  assert.match(css,/\.tete-section \.chapo\{[\s\S]*?color:#e2e9df!important/);
  assert.match(css,/border:1px solid rgba\(215,181,103,\.66\)!important/);
});
test('Identité SDE : Agenda, Programmes, IN FIRE, parcours et pied de page cohérents',()=>{
  for(const part of ['section#infire','#infire .decompte-cel','.sde-further','.site-footer',
   '.sde-initiative-section','.sde-initiative-card','.m-panel','.m-band']){
    assert.ok(css.includes(part),part);
  }
  assert.match(css,/background:linear-gradient\(135deg,var\(--sde-forest-deep\)/);
  assert.match(css,/background:#fffdf8!important/);
  assert.match(css,/color:#fff8e7!important/);
  assert.match(css,/color:#f1d690!important/);
  assert.match(documentDe('programmes.html').getElementById('infire').textContent,/IN FIRE[\s\S]*2026/);
  assert.match(html('programmes'),/Les prochains rassemblements/);
  assert.match(html('portail'),/Mouvement SDE/);
  assert.match(CSS_BRAISES(),/\.b-pied \{/);
});
test('Identité SDE : formulaires et interactions préservés',()=>{
  for(const page of ['programmes','prieres','rejoindre','formulaire']){
    assert.match(html(page),/<(form|button)\b/i,page);
    assert.match(html(page),/<main\b/i,page);
  }
  assert.match(css,/body\.sde-subpage\[data-sde-page="formulaire"\]/);
  assert.match(css,/\.form-carte :is\(input,textarea,select\)/);
  assert.match(css,/\.sde-initiative-note/);
  assert.match(css,/\.rdv/);
});
test('Identité SDE : mobile lisible et animations désactivables',()=>{
  assert.match(css,/@media\(max-width:760px\)/);
  assert.match(css,/@media\(max-width:370px\)/);
  assert.match(css,/font-size:clamp\(1\.45rem,6vw,2rem\)/);
  assert.match(css,/@keyframes sde-site-countdown-reveal/);
  assert.match(css,/@keyframes sde-site-gold-glow/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css,/body\[data-motion="paused"\]/);
  assert.match(css,/#infire \.decompte-cel\{[\s\S]*?animation:none!important/);
});
