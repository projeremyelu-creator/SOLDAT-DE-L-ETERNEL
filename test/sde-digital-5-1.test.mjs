import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import * as worker from '../src/worker.js';
const raw=f=>readFileSync(f,'utf8');
const doc=f=>new JSDOM(raw('public/vitrine/'+f+'.html')).window.document;
const now=Date.parse('2026-12-28T14:25:00Z');
test('SDE 5.1 : adhésion = demande, aspirant quatre mois, comité puis recrue, sans cotisation préalable',()=>{
 const d=doc('rejoindre'), t=d.querySelector('main').textContent;
 assert.match(t,/aspirant/i);assert.match(t,/quatre mois/i);assert.match(t,/entretien/i);assert.match(t,/comité/i);assert.match(t,/nouvelle recrue/i);
 assert.match(t,/1\s*000\s*FCFA/i);assert.match(t,/1er janvier 2027/i);assert.match(t,/pas.*cotisation|aucune cotisation/i);
 assert.ok(d.querySelector('.b-heros a[href="#formulaire-adhesion"]'));
 assert.equal(d.querySelector('form[data-b-engager] input[name="objet"]').value,'Devenir membre');
 assert.ok(d.getElementById('suivi'));
 assert.equal(doc('portail').querySelector('.b-heros .b-actions a').getAttribute('href'),'/rejoindre');
 assert.match(doc('connexion-unifiee').getElementById('panel-inscription').textContent,/ne vaut pas.*adhésion|ne confère pas.*statut/i);
});
test('Alpha 12 : programme et livret original avec accès Meet dans le PDF et formulaire préservé',()=>{
 const d=doc('aleph-12'),t=d.querySelector('main').textContent;
 assert.match(d.querySelector('h1').textContent,/ALPHA 12/);assert.doesNotMatch(t,/ALEPH 12|après validation du programme/i);
 assert.match(t,/Exode 33:14/);assert.match(t,/04 h 30.*05 h 30/s);assert.match(t,/20 h.*21 h 30/s);assert.match(t,/9 et 10 janvier/);
 assert.match(t,/9 matinales/);assert.match(t,/10 soirées/);
 assert.ok(d.querySelector('img[src="/vitrine/photos/alpha-12-logo-2027.webp"]'));assert.ok(existsSync('public/vitrine/photos/alpha-12-logo-2027.webp'));
 const liens=[...d.querySelectorAll('main a[href^="/contact?objet=Alpha%2012"]')];
 assert.equal(liens.length,2);
 for(const a of liens) assert.equal(a.getAttribute('href'),'/contact?objet=Alpha%2012#contact');
 assert.doesNotMatch(t,/demander le livret|recevoir le livret/i);
 const pdf='/vitrine/documents/alpha-12-2027.pdf';
 const lire=d.querySelector('#livret a[type="application/pdf"][target="_blank"]');
 const telecharger=d.querySelector('#livret a[download]');
 assert.equal(lire.getAttribute('href'),pdf);
 assert.equal(telecharger.getAttribute('href'),pdf);
 assert.match(telecharger.download,/\.pdf$/i);
 const fichier=readFileSync('public'+pdf);
 assert.equal(fichier.toString('ascii',0,5),'%PDF-');
 assert.ok(fichier.includes('/AcroForm'));
 assert.ok(fichier.includes('meet.google.com/'), 'Le PDF original contient les liens des rencontres');
 assert.equal(d.querySelector('#horaires a[type="application/pdf"]').getAttribute('href'),pdf+'#page=2');
 const couverture=d.querySelector('#livret img.b-alpha-couverture');
 assert.ok(existsSync('public'+couverture.getAttribute('src')));
 assert.match(doc('portail').querySelector('main a[href="/aleph-12"]').textContent,/livret/i);
 assert.ok(doc('contact').querySelector('form#contact[data-b-engager]'));
 const fiche=doc('programmes').querySelector('#alpha-12');
 assert.match(fiche.querySelector('a[href="/aleph-12"]').textContent,/livret et horaires/i);
 assert.ok(fiche.querySelector('button[data-b-participer="alpha-12-2027"]'));
 assert.doesNotMatch(d.querySelector('main').innerHTML,/meet\.google\.com/);
});
test('L’ancienne annonce TPA disparaît après la date, les nouvelles publications restent disponibles',()=>{
 const ancien={texte:'TRAVERSEE PROPHETIQUE ANNUELLE - TPA',lien:'/programmes#tpa-2026'};
 assert.equal(worker.bannierePourPage('contact',ancien,now),'');
 assert.match(worker.bannierePourPage('contact',ancien,Date.parse('2026-12-17T00:00Z')),/TPA/);
 assert.match(worker.bannierePourPage('contact',{texte:'TPA 2027 · 17 décembre 2027',lien:'/programmes'},now),/2027/);
 const s=worker.assainirSite({programmes:{liste:[{titre:'TRAVERSEE PROPHETIQUE ANNUELLE - TPA',texte:'Vendredi 18 Decembre 2026 à 20h00 sur Google Meet'},{titre:'Programme 2027',texte:'À venir'}]}},now);
 assert.deepEqual(s.programmes.map(p=>p.titre),['Programme 2027']);
 const d=doc('projets');
 const inf=[...d.querySelectorAll('.projet-carte')].find(e=>e.textContent.includes('IN FIRE 2026'));
 assert.match(inf.textContent,/Réalisé|Terminé/);assert.doesNotMatch(inf.textContent,/En cours|Organiser la conférence/);
 assert.notEqual(doc('soutenir').querySelector('#missions article img').getAttribute('src'),'/vitrine/infire-2026/affiche-officielle.webp');
});
test('Les quatre ancres cassées sont corrigées et l’ancien lien contribution mène au soutien',()=>{
 const shell=raw('public/vitrine/sde-shell-public.js');
 assert.doesNotMatch(shell,/\/#poles-accueil/);
 assert.ok(doc('mouvement').getElementById('poles'));
 const d=doc('projets');
 assert.ok(d.querySelector('a[href="/soutenir#formulaire"]'));assert.ok(doc('soutenir').getElementById('formulaire'));
 assert.equal(d.querySelectorAll('a[href="/programmes#programmes"]').length,0);
 assert.ok(doc('programmes').getElementById('a-venir'));
 assert.equal(doc('gouvernance').querySelectorAll('a[href="/mouvement#responsables"]').length,0);
 assert.ok(doc('mouvement').getElementById('leaders'));
});
test('La coordonnée administrable détermine à la fois le texte visible et le lien (sans changement de données)',()=>{
 assert.equal(typeof worker.lienContactPublic,'function');
 assert.deepEqual(worker.lienContactPublic('contact','contact@example.org'),{texte:'contact@example.org',href:'mailto:contact@example.org'});
 assert.deepEqual(worker.lienContactPublic('tel','002250778689573'),{texte:'002250778689573',href:'tel:+2250778689573'});
 const w=raw('src/worker.js');assert.match(w,/setAttribute\("href",\s*coord\.href\)/);
});
test('Même navigation, polices de titre et texte, appels explicites et mouvement non bloquant',()=>{
 const expected=['/mouvement','/programmes','/academy','/missions','/rejoindre','/contact'];
 for(const f of ['portail','rejoindre','academy','missions','aleph-12'].filter(x=>x!=='missions'&&x!=='academy')){
 const d=doc(f);assert.deepEqual([...d.querySelectorAll('header .b-nav a')].map(a=>a.getAttribute('href')),expected,f);
 }
 const script=raw('public/vitrine/sde-shell-public.js');for(const x of expected)assert.ok(script.includes('["'+x+'",'),x);
 assert.match(raw('public/vitrine/braises/braises.css'),/SDE DIGITAL 5\.1/);
 assert.ok(existsSync('public/vitrine/sde-design-5-1.css'));
 const css=raw('public/vitrine/sde-design-5-1.css');assert.match(css,/Cormorant Garamond/);assert.match(css,/Source Sans 3/);assert.match(css,/prefers-reduced-motion/);
 assert.match(raw('scripts/build-experience.mjs'),/sde-design-5-1\.css/);
});

test('ALPHA 12 : même logo officiel sur accueil, détail, agenda et projets',()=>{
 const logo='/vitrine/photos/alpha-12-logo-2027.webp';
 for(const n of ['portail','programmes','aleph-12','calendrier','projets']) assert.ok(doc(n).querySelector('img[src="'+logo+'"]'),n);
 const event=JSON.parse(raw('public/vitrine/braises/evenements.json')).evenements.find(e=>e.id==='alpha-12-2027');assert.equal(event.image,logo);
 assert.match(raw('frontend/operations.jsx'),/Alpha12Logo title=\{e.titre\}/);
 assert.match(raw('public/index.html'),/function logoAlpha12\(e\)/);
 assert.match(raw('public/index.html'),/\$\{logoAlpha12\(e\)\}/);
 assert.match(raw('public/vitrine/illus/prog-aleph12.svg'),/data:image\/webp;base64,/);
});

test('ALPHA 12 : affiche, intervenants et renvois vers les douze méditations du livret',()=>{
 const d=doc('aleph-12');
 assert.ok(d.querySelector('#livret a[href="#programme"]'));
 const zone=d.getElementById('programme');
 const image=zone.querySelector('figure img');
 const src=image.getAttribute('src');
 assert.ok(existsSync('public'+src));
 assert.equal(image.closest('a').getAttribute('href'),src);
 assert.equal(zone.querySelector('a[download]').getAttribute('href'),src);
 const jours=[...zone.querySelectorAll('.b-alpha-jours tbody tr')];
 const pages=[13,17,21,26,30,34,39,43,47,52,56,60];
 assert.equal(jours.length,pages.length);
 jours.forEach((jour,i)=>{
  assert.ok(jour.cells[0].textContent.includes(' '+(i+4)+' janvier'));
  assert.equal(jour.querySelector('a').getAttribute('href'),'/vitrine/documents/alpha-12-2027.pdf#page='+pages[i]);
  assert.equal(jour.cells.length,[5,6].includes(i)?2:3);
 });
 assert.match(jours[0].textContent,/Pas de matinale.*Jérémy G.*Ouverture/);
 assert.match(jours[4].textContent,/Victoire G.*Prophète Ra’a Elidad/);
 assert.match(jours[11].textContent,/Victoire G.*Jérémy G.*Clôture/);
 assert.match(zone.querySelector('.b-alpha-villes').textContent,/Washington, Trois-Rivières.*23 h 30 la veille/);
});
