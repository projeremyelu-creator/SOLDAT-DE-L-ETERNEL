import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const read=path=>readFileSync(path,'utf8');

test('Accueil premium : trois univers reliés aux vraies rubriques publiques',()=>{
 const html=read('public/vitrine/portail.html');
 const dom=new JSDOM(html,{url:'https://mouvement-sde.org/'});
 try{
  const doc=dom.window.document;
  const pillars=doc.querySelectorAll('.sde-premium-pillars-grid .sde-premium-pillar');
  assert.equal(pillars.length,3);
  assert.ok(doc.querySelector('.sde-premium-commandement a[href="/gouvernance"]'),"Lien organisation vers la gouvernance réelle");
  for(const [selector,label,path] of [
   ['.sde-premium-spiritualite','Vie de l’Esprit','/priere'],
   ['.sde-premium-commandement','Gouvernance & Ordre','/gouvernance'],
   ['.sde-premium-missions','Terrain & Compassion','/missions-humanitaires']
  ]){
   const panel=doc.querySelector(selector);
   assert.ok(panel,selector);
   assert.ok(panel.textContent.includes(label));
   assert.ok(panel.querySelector('a[href="'+path+'"]'),path);
  }
 assert.ok(doc.querySelector('.ap-hero'),"Nouvelle vitrine immersive préservée");
 assert.ok(doc.querySelector('.ap-agenda'),"Agenda dynamique préservé");
 assert.ok(doc.querySelector('.ap-indicateurs'),"Indicateurs vérifiés préservés");
  const actions=doc.querySelector('.ap-hero .ap-actions');
  assert.ok(actions,'Actions d’accueil présentes');
  assert.equal(actions.querySelectorAll('a').length,2,'deux accès officiels de la Citadelle');
  assert.deepEqual([...actions.querySelectorAll('a')].map(a=>a.getAttribute('href')),['/contact#rejoindre','/calendrier']);
  assert.ok(doc.querySelector('a[href="/contact#rejoindre"]'),"Accès à l'adhésion disponible");
  assert.ok(doc.querySelector('.sde-shell-event a[href="/programmes#tpa-2026"]'));
  assert.equal(doc.querySelectorAll('.sde-premium-pillars img[src="/vitrine/illus/tpa-2026.webp"]').length,0);
 }finally{dom.window.close()}
});

test('Charte publique : contraste et grilles responsive pour les trois univers',()=>{
 const css=read('public/vitrine/sde-premium-public.css');
 const site=read('public/vitrine/sde-sitewide-2026.css');
 for(const name of ['sde-premium-pillars','sde-premium-spiritualite','sde-premium-commandement','sde-premium-missions','sde-premium-pillars-grid'])assert.ok(css.includes(name),name);
 assert.match(css,/@media\(max-width:620px\)/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 for(const page of ['prieres','academy','ressources','missions-humanitaires','programmes','mouvement'])assert.ok(site.includes('data-sde-page="'+page+'"'),page);
 assert.ok(site.includes('--sde-page-accent'));
 assert.match(site,/@media\(max-width:680px\)/);
});

test('Poste de commandement : décisions en haut, accès autorisés et données réelles',()=>{
 const ops=read('frontend/operations.jsx');
 const start=ops.indexOf('function Command({portal})'),end=ops.indexOf('function EventCountdown(',start);
 assert.ok(start>0&&end>start);
 const command=ops.slice(start,end);
 assert.ok(command.includes('À traiter'));
 assert.ok(command.includes('Données synchronisées'));
 assert.ok(command.includes('d.indicateurs?.demandesAdhesion'));
 assert.ok(command.includes('portal.compte.niveau>=2&&<button type="button" onClick={()=>portal.selectionner(\'finance-direction\')'));
 assert.ok(command.includes("portal.selectionner('scanner')"));
 assert.ok(command.includes("portal.selectionner('academy-direction')"));
 assert.ok(command.indexOf('ref-command-focus')<command.indexOf('<OfficialTpaCard/>'));
 assert.equal(command.split('className="ref-priority"').length-1,1,'Aucune duplication des accès rapides');
});

test('Navigation privée : regroupements et cinq onglets dont Plus, sans extension des rôles',()=>{
 const src=read('frontend/reference-shell.jsx'),entry=read('frontend/experience.css');
 const ui=read('frontend/sde-premium-v2.css');
 assert.ok(src.includes('const entrySections=admin?'));
 assert.ok(src.includes('ref-nav-section'));
 assert.ok(src.includes("['pilotage','Accueil','home']"));
 assert.ok(src.includes("['carteqr','Ma carte QR','qr']"),"La carte QR reste accessible dans Plus sans remplacer les cinq accès");
 assert.ok(src.includes('<span>Plus</span>'));
 assert.ok(src.includes('account.niveau>=2'));
 assert.ok(entry.includes('@import "./sde-premium-v2.css"'));
 for(const name of ['ref-command-focus','ref-command-focus-head','ref-nav-section','sde-module-accent'])assert.ok(ui.includes(name),name);
 assert.ok(ui.includes('@media(max-width:620px)'));
 assert.ok(ui.includes('prefers-reduced-motion:reduce'));
});


test('Audit mobile : contrôler le hero premium et la TPA compacte sans affiche redondante',()=>{
 const audit=read('scripts/audit-public-mobile.mjs');
 assert.ok(audit.includes("'.ap-hero'"),'Le nouvel accueil doit être détecté');
 assert.ok(audit.includes("'.ap-hero-inner'"),'La hauteur réelle du nouvel accueil doit être mesurée');
 assert.ok(audit.includes(".sde-shell-event a"),"Le lien du bandeau TPA doit être vérifié");
 assert.ok(audit.includes("!row.premiumHome"),'Les hauteurs de l’ancienne maquette ne doivent pas s’imposer à la nouvelle');
 assert.ok(audit.includes("row.premiumHeroHeight>=280"),'Le nouvel accueil conserve un contrôle de hauteur');
 assert.ok(audit.includes("!row.tpaCompact||!row.tpaCompactVisible||row.tpaPosters!==0"),"Le bandeau compact absent ou doublé reste critique");
});

test('Les priorités des espaces SDE restent reliées aux vrais parcours',async()=>{
 const dashboard=read('frontend/operations.jsx').split('function Command({portal})')[1].split('function EventCountdown')[0];
 assert.ok(dashboard.indexOf('>À traiter</h2>')<dashboard.indexOf('<CommandPrograms'));
 assert.ok(dashboard.indexOf('<CommandPrograms')<dashboard.indexOf('sde-citadelle-command-launch'));
 assert.equal((dashboard.match(/<CommandPrograms/g)||[]).length,1);
 const temple=new JSDOM(read('public/vitrine/prieres.html'));
 try {
  const cards=[...temple.window.document.querySelectorAll('.sde-section-jumps-spiritualite .sde-temple-primary')];
  assert.deepEqual(cards.map(a=>a.getAttribute('href')),['#sujet-anonyme','#parcours']);
  for(const a of cards)assert.ok(temple.window.document.querySelector(a.getAttribute('href')));
 }finally{temple.window.close()}
 const campus=new JSDOM(read('public/vitrine/sde-academy-parcours.html'),{runScripts:'outside-only'});
 try {
  const w=campus.window;
  assert.equal(w.document.getElementById('studentPage').firstElementChild.id,'academyDynDashboard');
  let data={ok:true,resume:{reprendre:'SA-03'},progressions:{'SA-03':1}};
  w.fetch=async url=>({ok:url.endsWith('/tableau'),json:async()=>data});
  w.eval(read('public/vitrine/sde-academy-dynamique.js'));
  await w.SDEAcademyDyn.chargerTableau();
  const resume=()=>w.document.querySelector('#academyDynDashboard button[data-course]');
  assert.equal(resume().dataset.ongletCours,'lecons');
  assert.match(resume().textContent,/Reprendre mon cours/);
  data={...data,progressions:{'SA-03':0}};
  await w.SDEAcademyDyn.chargerTableau();
  assert.match(resume().textContent,/Commencer mon cours/);
  data={...data,progressions:{}};
  await w.SDEAcademyDyn.chargerTableau();
  assert.equal(resume(),null);
 }finally{campus.window.close()}
});


const homeContrastCss = readFileSync(new URL('../public/vitrine/sde-digital-5.css', import.meta.url), 'utf8');
const homeContrastHtml = readFileSync(new URL('../public/vitrine/portail.html', import.meta.url), 'utf8');
const homeTone = (name) => {
  const hex = homeContrastCss.match(new RegExp('--sde-home-' + name + ':\\s*#([0-9a-f]{6})\\b', 'i'))?.[1];
  assert.ok(hex, 'Couleur manquante : ' + name);
  return hex.match(/../g).map((c) => parseInt(c, 16));
};
const homeLuminance = (rgb) => rgb.map(c => c / 255)
  .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  .reduce((l, c, i) => l + c * [0.2126, 0.7152, 0.0722][i], 0);
const homeRatio = (a, b) => {
  const [lo, hi] = [homeLuminance(a), homeLuminance(b)].sort((x,y) => x-y);
  return (hi + 0.05) / (lo + 0.05);
};

test('accueil : les couples de couleurs corrigés atteignent les seuils AA', () => {
  for (const [foreground, background, threshold] of [
    ['ink','ivory',4.5], ['light','night',4.5], ['gold','night',4.5],
    ['ink','gold',4.5], ['edge','ivory',3], ['edge','night',3],
  ]) {
    assert.ok(homeRatio(homeTone(foreground), homeTone(background)) >= threshold,
      foreground + '/' + background + ' sous le seuil ' + threshold);
  }
});

test('accueil : même titre, image officielle et voile réservé aux écrans larges', () => {
  assert.match(homeContrastHtml, /id="titre-accueil"[^>]*>UN PEUPLE ALIGNÉ<br>POUR L’IMPACT<br><span>DU ROYAUME<\/span>/);
  assert.match(homeContrastHtml, /data-sde-original-image="\/vitrine\/maquettes\/citadelle-celeste-sde\.webp"/);
  assert.match(homeContrastCss, /@media\s*\(min-width:\s*721px\)\s*\{[^{}]*#titre-accueil[^{}]*::before\s*\{/);
});
