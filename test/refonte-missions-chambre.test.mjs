import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const publicHtml=readFileSync('public/vitrine/projets.html','utf8');
const app=readFileSync('public/index.html','utf8');
const cssFile='public/vitrine/sde-declinaisons-fonctionnelles-2027.css';
const css=readFileSync(cssFile,'utf8');
const cats=['Santé et guérison','Famille','Travail et finances','Délivrance','Études','Ministère et mouvement','Nations','Autre'];
const src=app.slice(app.indexOf('function radarPriere(liste)'),app.indexOf('VUES.chambre = function'));
const radar=new Function('CATEGORIES_PRIERE','esc','nb','pluriel',src+';return radarPriere;')(cats,String,String,(n,s,p)=>n+' '+(n===1?s:p));
test('Missions : les trois entrées rapides et les huit programmes restent accessibles',()=>{
 const d=new JSDOM(publicHtml).window.document;
 const jumps=[...d.querySelectorAll('.missions-jumps a')].map(a=>a.getAttribute('href'));
 assert.deepEqual(jumps,['#engagement','#projets','#soutenir']);
 assert.equal(d.querySelectorAll('#engagement a.ticket').length,8);
 assert.equal(d.querySelectorAll('#projets .projet-carte').length,4);
 assert.equal(d.querySelectorAll('#soutenir .montants li').length,4);
 assert.equal(d.querySelector('.sde-page-actions a[href="/portail"]')?.textContent.trim(),'Mon portail SDE');
});
test('Radar : aucun aplat noir à zéro, huit catégories lisibles et aucune donnée fictive',()=>{
 const d=new JSDOM(radar([])).window.document;
 assert.equal(d.querySelectorAll('.rd-ring').length,4);
 assert.equal(d.querySelectorAll('.rd-ring:not([fill="none"])').length,0);
 assert.equal(d.querySelectorAll('.rd-lab').length,0,'libellés longs dans la légende, pas dans le SVG');
 assert.equal(d.querySelector('.rd-zone'),null);
 assert.equal(d.querySelector('.rd-list').children.length,8);
 assert.ok([...d.querySelectorAll('.rd-list strong')].every(e=>e.textContent==='0'));
 assert.match(d.querySelector('.rd-svg').getAttribute('aria-label'),/Famille : 0/);
});
test('Radar : valeurs réelles, marqueurs et légende correspondent aux requêtes',()=>{
 const d=new JSDOM(radar([{categorie:cats[0]},{categorie:cats[1]},{categorie:'catégorie ancienne'}])).window.document;
 assert.equal(d.querySelectorAll('.rd-zone').length,1);
 assert.deepEqual([...d.querySelectorAll('.rd-list strong')].map(e=>Number(e.textContent)),[1,1,0,0,0,0,0,1]);
 assert.equal(d.querySelectorAll('.rd-point').length,3);
});
test('Chambre Haute : style dédié au module, modes clair et sombre, branchement final',()=>{
 assert.match(app,/data-sde-view="\$\{esc\(S\.vue\)\}"/);
 assert.match(css,/\.view\[data-sde-view="chambre"\]/);
 assert.match(css,/\[data-theme="light"\] .*\[data-sde-view="chambre"\]/);
 assert.match(css,/\.rd-ring\s*\{[^}]*fill\s*:\s*none/);
 assert.match(css,/\[data-sde-page="projets"\] .*\.missions-jumps/);
});
