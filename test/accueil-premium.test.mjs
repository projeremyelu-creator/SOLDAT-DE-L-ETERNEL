import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const lire=f=>readFileSync(f,'utf8');
const html=lire('public/vitrine/portail.html');
const worker=lire('src/worker.js');
const phare=JSON.parse(lire('public/vitrine/evenement-phare.json'));

import {documentDe,pageBraises,CSS_BRAISES,sansModules} from './helpers/braises.mjs';
test('Accueil : prière et témoignages publiés sur leurs pages validées, sans publication automatique ni contenu inventé',()=>{
 const d=documentDe('portail.html');
 assert.ok(d.querySelector('#engagement a[href="/priere"]'),'prière : page dédiée avec son formulaire');
 assert.ok(d.querySelector('#engagement a[href="/temoignages"]'),'témoignages : page des textes validés');
 assert.doesNotMatch(d.getElementById('engagement').innerHTML,/<blockquote/,'aucun témoignage rédigé à la place des membres');
 assert.ok(d.querySelector('#leaders img[src="/vitrine/photos/jeremy-glazai.jpg"]'));
 assert.ok(d.querySelector('#leaders img[src="/vitrine/photos/amy-glazai.jpg"]'));
 assert.equal(d.querySelectorAll('video[autoplay], audio').length,0,'aucun son ni vidéo automatique');
});
test('Accueil : huit sections dans l’ordre retenu par la refonte',()=>{
 const repères=[['en-tête','class="b-entete"'],['1 héros','class="b-heros"'],['2 prochain rassemblement','data-b-bandeau'],['3 vision','id="vision"'],['4 visages','id="visages"'],
  ['5 leaders','id="leaders"'],['6 rassemblements','id="rassemblements"'],['7 pôles','id="poles"'],['8 rejoindre, prier, soutenir','id="engagement"'],['pied de page','class="b-pied"']];
 let précédent=-1;
 for(const [nom,clé] of repères){const position=html.indexOf(clé);assert.ok(position>précédent,`${nom} absent ou hors ordre`);précédent=position;}
 assert.equal(documentDe('portail.html').querySelectorAll('main > section').length,8);
});
test('Accueil : en-tête avec logo, navigation, Mon espace et Soutenir',()=>{
 const d=documentDe('portail.html'),h=d.querySelector('header.b-entete');
 assert.ok(h.querySelector('a.b-logo[href="/"] img[src="/vitrine/logo-96.webp"]'));
 assert.equal(h.querySelectorAll('.b-nav a').length,5);
 assert.ok(h.querySelector('a[href="/portail"]')&&h.querySelector('a.b-btn[href="/soutenir"]')&&h.querySelector('#b-menu-bouton'));
 assert.ok(d.querySelector('.b-pied a[href="/rechercher"]'),'la recherche reste joignable depuis le pied de page');
});
test('Accueil : héros champ de braises, deux accès, Ézéchiel 37 et une seule annonce du prochain rassemblement',()=>{
 const d=documentDe('portail.html'),hero=d.querySelector('.b-heros');
 assert.equal(hero.querySelectorAll('h1').length,1);
 assert.match(hero.querySelector('h1').textContent,/Un réveil se lève/);
 assert.ok(hero.querySelector('canvas.b-braises[aria-hidden="true"]')&&hero.querySelector('.b-braises-fixe'),'braises animées avec repli fixe');
 assert.equal(hero.querySelectorAll('.b-actions a').length,2);
 assert.match(hero.textContent,/Ézéchiel 37:9/);
 assert.ok(hero.querySelector('img[src="/vitrine/logo-sde.webp"]'),'logo officiel');
 assert.equal((html.match(/<link rel="preload" as="image"/g)||[]).length,0,'aucune affiche préchargée');
 assert.ok(!html.includes('infire-takeover')&&!html.includes('sde-event-root'),'aucun second bloc d’annonce');
 assert.equal(d.querySelectorAll('[data-b-bandeau]').length,1);
});
test('Accueil : la source des rassemblements alimente l’accueil sans valeur divergente',()=>{
 const evts=JSON.parse(lire('public/vitrine/braises/evenements.json')).evenements;
 const tpa=evts.find(e=>e.id===phare.id);
 assert.equal(tpa.debut,phare.debut,'même date que la fiche centrale');
 assert.ok(html.includes('datetime="'+phare.debut+'"'),'date et heure TPA vérifiées');
 assert.ok(html.includes('href="'+tpa.page+'"'),'fiche du rassemblement');
 for(const e of evts)assert.ok(existsSync('public'+e.image),'image présente : '+e.image);
 assert.ok(existsSync('public/vitrine/photos/hero-sde-1280.webp'),'photo de la famille SDE');
});
test('Accueil : cinq pôles, missions réelles, galerie de vraies photos, aucun contenu inventé',()=>{
 const d=documentDe('portail.html');
 const poles=[...d.querySelectorAll('#poles a.b-pole')].map(a=>a.getAttribute('href'));
 assert.deepEqual(poles,['/pole-reveil','/pole-social','/pole-logistique','/pole-medias','/pole-formation']);
 const photos=[...d.querySelectorAll('#visages .b-mosaique img')];
 assert.ok(photos.length>=6);
 for(const img of photos){assert.ok(img.alt.length>10,'texte alternatif descriptif');assert.ok(existsSync('public'+img.getAttribute('src')),img.getAttribute('src'));}
 assert.ok(!/avatar|portrait-generique|stock/i.test(d.getElementById('visages').innerHTML));
});
test('Accueil premium : indicateurs issus de /api/impact, agrégats seulement, aucune donnée personnelle',()=>{
 assert.match(worker,/p === "\/api\/impact" && req\.method === "GET"/);
 const fonction=worker.slice(worker.indexOf('async function apiImpact'),worker.indexOf('async function apiImpact')+1600);
 const champs=[...fonction.matchAll(/^\s+(\w+):/gm)].map(m=>m[1]);
 for(const interdit of ['email','telephone','nom','prenom','adresse','mot_de_passe','hash'])assert.ok(!champs.includes(interdit),interdit);
 for(const attendu of ['membresActifs','pays','formations','missionsEnCours','rendezVousAVenir'])assert.ok(fonction.includes(attendu),attendu);
 assert.match(fonction,/prive !== true/,'les rendez-vous privés ne sont pas comptés');
 assert.match(fonction,/cache-control/);
 const script=lire('public/vitrine/sde-accueil-premium.js');
 assert.ok(!script.includes('innerHTML'),'texte brut uniquement');
 assert.ok(script.includes('Number(d[t[0]]) > 0'),'les valeurs nulles ne sont pas affichées');
});
test('Accueil : le système braises remplace réellement les anciennes feuilles, sans script en ligne',()=>{
 const feuilles=[...html.matchAll(/<link rel="stylesheet" href="([^\"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(sansModules(feuilles.filter(f=>f.startsWith('/vitrine/'))).map(f=>f.split('?')[0]),['/vitrine/braises/braises.css'],'une seule feuille de thème');
 for(const ancien of ['sde-fusion.css','sde-citadelle','sde-reference-maquette','sde-maquettes-integrales','sde-accueil-premium.css','accueil-maquette.css'])
  assert.ok(!html.includes(ancien),'ancienne feuille encore chargée : '+ancien);
 const inline=[...html.matchAll(/<script[^>]*>/g)].filter(([tag])=>!tag.includes('src=')&&!tag.includes('application/ld+json'));
 assert.equal(inline.length,0,'CSP : aucun script en ligne');
 const css=CSS_BRAISES();
 for(const jeton of ['--nuit: #1e1330','--violet: #6b4fa0','--or: #d4af37','--braise: #8b3a3a','--cendre: #f6f1e7'])assert.ok(css.includes(jeton),jeton);
});
test('Accueil premium : identifiants uniques et un seul h1',()=>{
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
 const doublons=ids.filter((id,i)=>ids.indexOf(id)!==i);
 assert.deepEqual([...new Set(doublons)],[]);
 assert.equal((html.match(/<h1[\s>]/g)||[]).length,1);
});
test('/api/impact : totaux calculés sur de vraies fiches, doublons de pays fusionnés, rien de privé exposé',async()=>{
 const {default:app}=await import('../src/worker.js');
 const futur='2099-01-01';
 const data={
  membres:[{id:'m1',data:{nom:'Secret',email:'a@b.c',actif:true}},{id:'m2',data:{nom:'X',actif:false}},{id:'m3',data:{nom:'Y'}}],
  garnisons:[{id:'g1',data:{pays:"Côte d'Ivoire"}},{id:'g2',data:{pays:" côte d'ivoire "}},{id:'g3',data:{pays:'Bénin'}},{id:'g4',data:{}}],
  formations:[{id:'f1',data:{}}],
  projets:[{id:'p1',data:{statut:'En cours'}},{id:'p2',data:{statut:'Terminé'}}],
  evenements:[{id:'e1',data:{date:futur,type:'Conférence'}},{id:'e2',data:{date:futur,type:'Conférence',prive:true}},{id:'e3',data:{date:'2000-01-01',type:'Conférence'}},{id:'e4',data:{date:futur,type:'Réunion interne'}}]
 };
 const env={DB:{prepare:()=>({bind:(parent)=>({all:async()=>({results:(data[parent]||[]).map(x=>({id:x.id,data:JSON.stringify(x.data)}))})})})},ASSETS:{fetch:async()=>new Response('x')}};
 const res=await app.fetch(new Request('https://mouvement-sde.org/api/impact'),env,{waitUntil(){}});
 assert.equal(res.status,200);
 assert.match(res.headers.get('cache-control'),/max-age=300/);
 const body=await res.json();
 assert.deepEqual({...body,majLe:undefined},{ok:true,membresActifs:2,pays:2,formations:1,missionsEnCours:1,rendezVousAVenir:1,majLe:undefined});
 assert.ok(!JSON.stringify(body).match(/Secret|a@b\.c/));
});
test('Stabilité du titre avant chargement de la police : police de secours proche et hauteur du héros réservée',()=>{
 const css=CSS_BRAISES();
 assert.match(css,/--f-titre: "Cormorant Garamond", "SDE Titre Repli", Georgia/);
 assert.match(css,/font-family: "SDE Titre Repli";[^}]*size-adjust: 91\.7%/,'police d’attente ajustée à la largeur de la vraie');
 assert.match(css,/\.b-bandeau\[hidden\]:not\(\[data-b-vide\]\) \{ display: block !important; \}/,'place du bandeau réservée avant le script');
 assert.match(css,/\.b-heros \{[^}]*min-height: calc\(100svh - var\(--entete\) - var\(--barre-bas\)\)/);
 assert.match(html,/family=Cormorant\+Garamond[^"]*display=swap/);
 assert.ok(html.includes('id="titre-accueil"'));
});
test('Stabilité de la vitrine à 1024 px : colonnes ancrées pendant le chargement des polices',()=>{
 const css=lire('public/vitrine/sde-accueil-premium.css');
 const anchor=css.slice(css.indexOf('Tablette paysage 1000–1099px'));
 assert.ok(anchor.startsWith('Tablette paysage 1000–1099px'));
 assert.match(anchor,/@media \(min-width:1000px\) and \(max-width:1099px\)/);
 assert.match(anchor,/\.ap-hero \.ap-hero-inner\{\s*align-items:start;/);
 assert.match(anchor,/\.ap-hero \.ap-hero-copy,\s*\.ap-hero \.ap-poster\{\s*align-self:start;/);
 assert.match(anchor,/\.ap-hero \.ap-hero-copy \.ap-lead\{\s*min-height:calc\(1\.65em \* 4\)/);
});
test('Compte à rebours : cases de largeur fixe et chiffres tabulaires, sans saut à chaque minute',()=>{
 const css=CSS_BRAISES();
 assert.match(css,/\.b-decompte \{[^}]*font-variant-numeric: tabular-nums/);
 assert.match(css,/\.b-decompte div \{[^}]*min-width: 52px/);
 assert.match(html,/data-b-decompte role="timer"/);
});
test('Programmes à venir : onze fiches « Bientôt » dépliables avec leur déroulement',()=>{
 const p=lire('public/vitrine/programmes.html');
 const zone=p.slice(p.indexOf('id="a-venir"'),p.indexOf('id="titre-fiches"'));
 assert.equal((zone.match(/<details>/g)||[]).length,11);
 assert.equal((zone.match(/>Bientôt</g)||[]).length,11);
 assert.equal((zone.match(/Comment ça se passe/g)||[]).length,11);
});
