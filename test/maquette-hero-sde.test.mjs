import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const read=path=>readFileSync(path,'utf8');
const home=read('public/vitrine/portail.html');
const soutien=read('public/vitrine/soutenir.html');
const source=read('public/vitrine/sde-don-intention.js');
const tpa=JSON.parse(read('public/vitrine/evenement-phare.json'));
import {documentDe,pageBraises,CSS_BRAISES} from './helpers/braises.mjs';
test('Accueil : héros et prochain rassemblement unique, routes réelles préservées',()=>{
 const d=documentDe('portail.html');
 assert.equal(d.querySelectorAll('[data-b-bandeau]').length,1);
 assert.equal(d.querySelectorAll('[data-b-decompte]').length,1);
 assert.equal(d.querySelector('#rassemblements time')?.getAttribute('datetime'),tpa.debut);
 assert.ok(d.querySelector('a[href="/programmes#agenda"]'));
 assert.ok(d.querySelector('a[href="/rejoindre"]'),"Le parcours d’adhésion reste disponible");
 assert.ok(d.querySelector('a[href="/portail"]'));
 assert.equal(d.querySelectorAll('#poles a.b-pole img').length,5);
 assert.equal(d.querySelectorAll('.sde-member-demo').length,0,'aucune fausse carte membre');
 assert.equal(d.querySelectorAll('a[href="/login"]').length,0);
 assert.equal(d.querySelectorAll('a[href^="mailto:contact@mouvement-sde.org"]').length,0);
});
test('Vraies photos du mouvement et aucune ancienne maquette chargée',()=>{
 assert.ok(existsSync('public/vitrine/photos/hero-sde-1280.webp'));
 const d=documentDe('portail.html');
 assert.ok(d.querySelector('#visages img[src="/vitrine/photos/hero-sde-1280.webp"]'),'photo de la famille SDE');
 assert.match(CSS_BRAISES(),/\.b-heros-fond \{[^}]*linear-gradient/,'aube chaleureuse du héros');
 assert.doesNotMatch(home,/(?:sde-fusion|sde-v5-complet|sde-six-maquettes-2027|sde-maquette-hero|accueil-maquette|sde-citadelle-celeste-2027)\.css/);
});
test('Soutenir : montant et canal s’actualisent sans paiement fictif',async()=>{
 const p=await pageBraises('soutenir.html');
 try{
  const d=p.d,form=d.querySelector('form[data-b-soutien]');
  const choix=[...form.querySelectorAll('input[name="montant"]')];
  assert.equal(choix.length,4);
  choix[2].checked=true;form.dispatchEvent(new p.w.Event('change',{bubbles:true}));
  assert.match(d.querySelector('[data-b-resume]').textContent,/25 000 FCFA/);
  form.querySelector('input[name="canal"][value="Orange Money"]').checked=true;form.dispatchEvent(new p.w.Event('change',{bubbles:true}));
  assert.match(d.querySelector('[data-b-resume]').textContent,/Orange Money/);
  choix[3].checked=true;form.querySelector('#s-autre').value='7250';form.dispatchEvent(new p.w.Event('input',{bubbles:true}));
  assert.equal(form.querySelector('#s-autre-zone').hidden,false);
  assert.match(d.querySelector('[data-b-resume]').textContent,/7 250 FCFA/);
  assert.match(d.body.textContent,/Ce formulaire ne prélève aucune somme/);
 }finally{p.fermer();}
});
test('Soutenir : le choix fait ailleurs est conservé et la demande confirme seulement une intention',async()=>{
 const p=await pageBraises('soutenir.html',{url:'https://mouvement-sde.org/soutenir?montant=25000&canal=Wave&projet=missions-humanitaires#formulaire'});
 try{
  const d=p.d;
  assert.match(d.querySelector('[data-b-resume]').textContent,/Missions humanitaires · 25 000 FCFA · Wave/);
  const form=d.querySelector('form[data-b-soutien]');
  form.querySelector('#s-tel').value='+225 07 78 68 95 73';form.querySelector('#s-accord').checked=true;
  form.dispatchEvent(new p.w.Event('submit',{bubbles:true,cancelable:true}));
  await new Promise(r=>setTimeout(r,20));
  assert.equal(p.envois[0].url,'/api/sde-demarches');
  assert.equal(p.envois[0].corps.montant,25000);
  assert.match(d.getElementById('s-confirmation').textContent,/Aucune somme n'a été prélevée/);
 }finally{p.fermer();}
});
test('Rassemblement : fichier calendrier avec rappels, cohérent avec la fiche centrale',async()=>{
 const p=await pageBraises('programmes.html',{evenements:[{...tpa,id:'tpa-2026',titre:tpa.titre,debut:'2099-12-18T20:00:00+00:00',fin:'2099-12-18T23:00:00+00:00',enLigne:true,lieu:tpa.lieu}]});
 try{
  const ics=read('public/vitrine/tpa-2026.ics');
  assert.match(ics,/TRIGGER:-P1D/);assert.match(ics,/TRIGGER:-PT1H/);
  assert.ok(p.d.querySelector('a[href="/api/agenda-public.ics"]'),"l'agenda général reste proposé ; la TPA 2026 est terminée");
  assert.match(read('public/vitrine/braises/braises.js'),/TRIGGER:-P1D[\s\S]*TRIGGER:-PT1H/,'le calendrier généré après inscription porte les deux rappels');
  assert.match(p.d.querySelector('[data-b-decompte]').getAttribute('aria-label'),/Commence dans \d+ jours/);
 }finally{p.fermer();}
});
test('SDE 2+3 : hero typographique adaptatif à 960 et 390 pixels',()=>{
 const css=read('public/vitrine/sde-citadelle-celeste-2027.css');
 assert.match(css,/\.ap-hero h1#titre-accueil\s*\{/);
 assert.match(css,/clamp\(4rem,6\.2vw,7\.1rem\)/);
 assert.match(css,/@media\(max-width:960px\)/);
 assert.match(css,/@media\(max-width:390px\)/);
 assert.match(css,/clamp\(2\.8rem,10vw,3\.7rem\)/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});
test('Accueil : trois portes et Soldiers Academy remplacent les anciens chemins',()=>{
 const d=documentDe('portail.html');
 assert.equal(d.querySelectorAll('section.sde-master-access,.sde-2027-expressions').length,0,'anciennes sections supprimées');
 const portes=[...d.querySelectorAll('#engagement .b-porte .b-btn')].map(a=>a.getAttribute('href'));
 assert.deepEqual(portes,['/rejoindre','/priere','/soutenir']);
 assert.ok(d.querySelector('#b-tiroir a[href="/academy"]'));
 assert.match(CSS_BRAISES(),/\.b-portes \{ display: grid;/);
});
