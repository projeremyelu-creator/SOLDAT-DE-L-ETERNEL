import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const read=path=>readFileSync(path,'utf8');
const portal=read('public/vitrine/portail-direct.js');
const command=read('public/vitrine/sde-command-v4.js');
const css=read('public/vitrine/sde-command-v4.css');

async function simulate(path,level,stats=null){
 const ids=['accueil','synthese','membres','scanner','finances','garnisons','academie','portevoix','chambre','agenda','arsenal','priere'];
 const nodes=ids.map((id,i)=>'<button type="button" data-vue="'+id+'"'+(i===0?' aria-current="page" class="on"':'')+'>'+id+'</button>').join('');
 const html='<html><body><button id="btn-reglages">Réglages</button><button id="btn-compte">Mon compte</button><div class="shell"><nav id="nav">'+nodes+'</nav><main id="main" tabindex="-1"><h1>Dashboard</h1></main></div></body></html>';
 const dom=new JSDOM(html,{url:'https://mouvement-sde.org/'+path,runScripts:'outside-only'});
 const w=dom.window;
 w.fetch=async(url)=>({ok:true,json:async()=>url==='/api/tableau-de-bord'?stats||{}:({connecte:true,niveau:level,role:level?'admin':'soldat',membreId:'test'})});
 w.matchMedia=()=>({matches:true});
 w.HTMLElement.prototype.scrollIntoView=function(){this.dataset.scrolled='true'};
 w.eval(portal);w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
 for(let i=0;i<20&&!w.SDEPortal;i++)await new Promise(r=>setTimeout(r,10));
 assert.ok(w.SDEPortal);
 w.eval(command);
 w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
 return dom;
}
test('Administrateur : grille opérationnelle réelle, barre à 5 onglets et navigation directe',async()=>{
 const dom=await simulate('administration',2),d=dom.window.document;
 try{
  assert.equal(d.querySelectorAll('#sde-command-v4 .sde-command-v4-item').length,8);
  const bottom=d.querySelector('.sde-command-v4-bottom');
  assert.deepEqual([...bottom.querySelectorAll('button')].map(x=>x.textContent),['Accueil','Membres','Agenda','Finances','Plus']);
  const finances=d.querySelector('#sde-command-v4 [data-module="finances"]');
  assert.ok(finances);
  finances.click();
  assert.equal(new URL(dom.window.location.href).searchParams.get('module'),'finances');
  assert.equal(finances.getAttribute('aria-current'),'page');
  bottom.querySelector('[data-module="plus"]').click();
  assert.equal(d.querySelector('#sde-direct-menu-toggle').getAttribute('aria-expanded'),'true');
 }finally{dom.window.close()}
});
test('Responsable : finances invisibles, onglet Pôles et accès métier conservés',async()=>{
 const dom=await simulate('administration',1),d=dom.window.document;
 try{
  assert.equal(d.querySelector('#sde-command-v4 [data-module="finances"]'),null);
  const bottom=d.querySelector('.sde-command-v4-bottom');
  assert.ok(bottom.querySelector('[data-module="garnisons"]'));
  assert.equal(bottom.querySelectorAll('button').length,5);
  assert.equal(d.querySelectorAll('#sde-command-v4 .sde-command-v4-item').length,7);
 }finally{dom.window.close()}
});
test('Simple membre : aucun panneau de commandement administratif',async()=>{
 const dom=await simulate('mon-espace',0),d=dom.window.document;
 try{
  assert.equal(d.querySelector('#sde-command-v4'),null);
  assert.equal(d.querySelector('.sde-command-v4-bottom'),null);
 }finally{dom.window.close()}
});
test('Les assets 4.0 sont chargés une seule fois et les états responsive sont pris en charge',()=>{
 const html=read('public/index.html');
 for(const asset of ['sde-command-v4.js','sde-command-v4.css'])
  assert.equal(html.split('/vitrine/'+asset).length-1,1,asset);
 assert.ok(css.includes('grid-auto-flow:column'));
 assert.ok(css.includes('env(safe-area-inset-bottom)'));
 assert.ok(css.includes('prefers-reduced-motion:reduce'));
 assert.ok(css.includes('[aria-current=page]'));
 assert.equal((css.match(/\{/g)||[]).length,(css.match(/\}/g)||[]).length);
});

test('Maquette direction : métriques réelles visibles même sans taux de présence',async()=>{
 const stats={indicateurs:{membresActifs:21,presence:{taux:null},intercessions:4},total:{evenements:6}};
 const dom=await simulate('administration',2,stats),d=dom.window.document;
 try{
  await new Promise(resolve=>setTimeout(resolve,0));
  const panel=d.querySelector('.sde-command-v4-insights');
  assert.ok(panel,'panneau d indicateurs authentifié présent');
  assert.equal(panel.hidden,false,'les autres indicateurs restent visibles');
  assert.deepEqual([...panel.querySelectorAll('strong')].map(x=>x.textContent),['21','—','4','6']);
  assert.match(panel.textContent,/Donnée non renseignée/);
  assert.doesNotMatch(panel.textContent,/0%/,'aucune présence fictive');
 }finally{dom.window.close();}
});
test('Maquette direction : un vrai taux nul est affiché à 0 %, et membre n a jamais le panneau',async()=>{
 const stats={indicateurs:{membresActifs:0,presence:{taux:0},intercessions:0},total:{evenements:0}};
 const dom=await simulate('administration',1,stats);
 try{
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(dom.window.document.querySelectorAll('.sde-command-v4-insight').length,4);
  assert.match(dom.window.document.querySelector('.sde-command-v4-insights').textContent,/0%/);
 }finally{dom.window.close();}
 const membre=await simulate('mon-espace',0,stats);
 try{assert.equal(membre.window.document.querySelector('.sde-command-v4-insights'),null);}
 finally{membre.window.close();}
});


test('Chaque fiche individuelle du registre a le modèle accessible SDE 2027',()=>{
 const html=read('public/index.html');
 const css=read('public/vitrine/sde-command-v4.css');
 const start=html.indexOf('function ficheMembre(id) {');
 const stop=html.indexOf('const ouvrirMembre =',start);
 assert.ok(start>=0&&stop>start,'fonction réelle des fiches membres conservée');
 const profile=html.slice(start,stop);
 assert.ok(profile.includes('class="sde-member-profile"'));
 assert.ok(profile.includes('aria-label="Dossier individuel du membre"'));
 assert.ok(profile.includes('</section>'));
 for(const part of ['blocVoyants(m)','blocAssiduite(m)','blocParcours(m)','cotis','data-act="copier-val"','data-act="voir-garnison"']){
  if(part==='data-act="voir-garnison"')assert.ok(profile.includes('data-act="voir-garnison"'),part);
  else assert.ok(profile.includes(part),part);
 }
 assert.match(html,/sde-command-v4\.css\?v=[a-zA-Z0-9_-]+/,'feuille privée versionnée, même après la compilation');
 for(const token of [
  '#sheet:has(.sde-member-profile)',
  '.sde-member-profile .sde-member-phone',
  '.sde-member-profile .kv dd',
  '.sde-member-profile .cot-mois',
  '.sde-member-register .sde-member-row',
  '.sde-member-filters .sel',
  '@media(max-width:390px)',
  'prefers-reduced-motion:reduce',
  'env(safe-area-inset-bottom'
 ])assert.ok(css.includes(token),token);
 assert.ok(css.includes('background:#fffaf0!important'),'champ clair et lisible');
 assert.ok(css.includes('color:#fff9ef!important'),'texte ivoire sur fond sombre');
 assert.equal((css.match(/\\{/g)||[]).length,(css.match(/\\}/g)||[]).length,'accolades CSS équilibrées');
});

test('Suivi des membres : la veille reste réservée au propriétaire et exclue du cache et du contexte IA',()=>{
 const app=read('public/index.html'), worker=read('src/worker.js'), menu=read('frontend/reference-shell.jsx');
 assert.match(worker,/path: "suivi", read: "owner", write: "owner"/);
 assert.match(app,/const peutLireVeille = \(\) => S\.estProprio === true && !!S\.db && !S\.horsLigne/);
 assert.match(app,/if \(peutLireVeille\(\)\) suivre\("suivi"/);
 assert.match(menu,/account\.niveau>=3\?\[\['membres','Fiches et voyants'/);
 assert.doesNotMatch(app.match(/const CHAMPS_CACHE = \[.*?\];/)[0],/"suivi"/);
 assert.match(app,/delete d\.suivi;/);
 const fiche=app.slice(app.indexOf('function ficheIA(m)'),app.indexOf('function financesIA()'));
 assert.doesNotMatch(fiche,/v\.sante|v\.global|suiviDe|accompagnementPrevu|prochainSuivi/);
});

test('Voyant de santé : niveaux nommés, choix sans écriture, puis enregistrement explicite et ciblé',async()=>{
 const app=read('public/index.html'), start=app.indexOf('function ouvrirVeilleRapide(mid, k)'),stop=app.indexOf('/* Réglages de la veille',start);
 const code=app.slice(start,stop);
 assert.ok(start>0&&stop>start);
 assert.doesNotMatch(app,/"veille-choisir"/);
 const saves=[];
 let modal,editable=false;
 const controls=Function('ctx',`with(ctx){${code};return {ouvrirVeilleRapide,enregistrerVeilleRapide}}`)({
  peutModifierVeille:()=>editable, membre:id=>({id}),
  dimsSante:()=>[['physique','Santé physique'],['moral','Moral et émotionnel']],
  suiviDe:()=>({physique:{n:1,note:'Note fictive'},moral:{n:2}}),
  niveauVeille:x=>[0,1,2,3,4].includes(Number(x))?Number(x):0,
  $:()=>({hidden:true}),document:{querySelector:()=>null},
  avatar:()=>'',esc:v=>String(v),nomUsuel:()=> 'Membre fictif',
  ordreVeille:[0,1,2,3,4],NIV_CLS:['off','g','y','o','r'],
  NIV_SANTE:['Non évalué','Stable','À suivre','Soutien prioritaire','Suivi urgent'],
  led:()=>'',champ:(id,label,input)=>input,zone:(id,name,value)=>`<textarea name="${name}">${value}</textarea>`,
  pied:x=>`<button type="submit">${x}</button>`,ouvrir:x=>{modal=x},
  S:{me:{id:'fictif'}},aujourdhui:()=> '2026-12-05',
  ecrire:async cb=>{await cb();return true},upsert:async(path,data)=>saves.push({path,data}),fermer:()=>{}
 });
 controls.ouvrirVeilleRapide('m1','physique');
 assert.equal(modal,undefined,'pas de formulaire sans habilitation');
 editable=true;
 controls.ouvrirVeilleRapide('m1','physique');
 const {window:w}=new JSDOM(modal.html);
 try{
  const form=w.document.querySelector('form');
  assert.equal(form.querySelectorAll('input[name="niveau"]').length,5);
  assert.equal(form.querySelector('input:checked').value,'1');
  for(const label of ['Non évalué','Stable','À suivre','Soutien prioritaire','Suivi urgent'])
   assert.ok(form.textContent.includes(label),label);
  form.querySelector('input[value="3"]').click();
  assert.equal(saves.length,0);
  await modal.onSubmit(new w.FormData(form),form);
  assert.equal(saves.length,1);
  assert.equal(saves[0].path,'suivi/m1');
  assert.deepEqual(saves[0].data.physique,{n:3,note:'Note fictive'});
  assert.ok(!Object.hasOwn(saves[0].data,'moral'),'ne pas écraser un autre voyant');
  assert.equal(Object.values(saves[0].data.historique)[0].niveaux.moral,2);
 }finally{w.close();}
});


test('Command Center 2027 : graphique réel filtrable et synthèses sans chiffres inventés',async()=>{
 const frequentation=Array.from({length:8},(_,i)=>({date:'2026-11-0'+(i+1),titre:'Rencontre '+(i+1),presents:i,retards:0,absents:2,excuses:1}));
 const dom=await simulate('administration',2,{indicateurs:{membresActifs:0},frequentation,academie:{inscriptions:0,certifies:0},missions:{actifs:2}});
 try{
  await new Promise(resolve=>setTimeout(resolve,0));
  const d=dom.window.document,a=d.querySelector('.sde-command-v4-analytics');
  assert.equal(a.hidden,false);
  assert.equal(a.querySelectorAll('.sde-command-v4-chart-row').length,5);
  assert.equal(a.querySelectorAll('tbody tr').length,5);
  const select=a.querySelector('select');select.value='10';select.dispatchEvent(new dom.window.Event('change'));
  assert.equal(a.querySelectorAll('tbody tr').length,8);
  assert.deepEqual([...a.querySelector('tbody tr').querySelectorAll('td')].map(x=>x.textContent),['0','0','2','1']);
  assert.match(a.textContent,/Soldiers Academy/);
  assert.match(a.textContent,/Missions & Impact/);
  assert.deepEqual([...a.querySelectorAll('dd')].map(x=>x.textContent),['0','0','2']);
  assert.doesNotMatch(a.textContent,/Modules attendus/);
 }finally{dom.window.close()}
});
test('Command Center 2027 : aucune courbe de démonstration en absence de pointage',async()=>{
 const dom=await simulate('administration',1,{frequentation:[],academie:{},missions:{}});
 try{
  await new Promise(resolve=>setTimeout(resolve,0));
  const d=dom.window.document,a=d.querySelector('.sde-command-v4-analytics');
  assert.equal(a.querySelectorAll('.sde-command-v4-chart-row').length,0);
  assert.match(a.textContent,/Aucun pointage disponible/);
  assert.equal(a.querySelector('select').disabled,true);
  assert.equal(a.querySelector('details').hidden,true);
  assert.equal(d.querySelector('.sde-command-v4-insights').hidden,true);
  assert.equal(d.querySelector('#sde-command-v4 [data-module="finances"]'),null);
 }finally{dom.window.close()}
});
