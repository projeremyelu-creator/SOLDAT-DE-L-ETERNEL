import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const html=readFileSync('public/vitrine/programmes.html','utf8');
const css=readFileSync('public/vitrine/ivoire-pages.css','utf8');
const js=readFileSync('public/vitrine/subpage.js','utf8');
const doc=new JSDOM(html).window.document;
import {pageBraises,rassemblement,CSS_BRAISES} from './helpers/braises.mjs';
test('Agenda public : section, titre, fiches des rassemblements et archive IN FIRE',()=>{
  const agenda=doc.querySelector('section#agenda');
  assert.ok(agenda,'section Agenda présente');
  assert.equal(agenda.querySelector('h2')?.textContent,'Les prochains rassemblements');
  assert.ok(agenda.querySelector('ul[data-b-agenda][aria-live="polite"]'));
  const fiches=[...doc.querySelectorAll('article.b-fiche')].map(a=>a.id);
  assert.deepEqual(fiches,['tpa-2026','infire','alpha-12','rencontres','academy']);
  assert.match(doc.getElementById('rencontres').textContent,/Traversée Prophétique Mensuelle/);
  assert.match(doc.getElementById('academy').textContent,/Soldiers Academy/);
  assert.ok(doc.querySelector('#infire a[href="/album-infire"]'));
  assert.deepEqual([...doc.querySelectorAll('#alpha-12 time')].map(t=>t.dateTime),['2027-01-04']);
  assert.ok(doc.querySelector('#alpha-12 a[href="/aleph-12"]'));
});
test('Agenda public : mêmes classes sur toutes les cartes, styles locaux',()=>{
  const cards=[...doc.querySelectorAll('#agenda-liste > article')];
  assert.ok(cards.every(c=>c.classList.contains('programme')&&c.classList.contains('rdv')&&c.classList.contains('revele')));
  const section=css.slice(css.indexOf('Page Programmes — Agenda : cartes harmonisées'));
  assert.ok(section.length>4500);
  assert.match(section,/body\.sde-ivoire\[data-sde-page="programmes"\] #agenda \.programme\.rdv/);
  assert.match(section,/body\.sde-ivoire\[data-sde-page="programmes"\] #agenda \.rdv-actions :is\(a,button\)/);
  assert.match(section,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(section,/@media\(max-width:600px\)/);
});
test('Agenda public : calendrier exportable, dates et lieu IN FIRE non altérés',()=>{
  const b=readFileSync('public/vitrine/braises/braises.js','utf8');
  assert.match(b,/function ics\(e\)/);
  assert.ok(doc.querySelector('a[href="/api/agenda-public.ics"]'));
  assert.match(doc.getElementById('infire').textContent,/31 octobre/);
  assert.match(html,/Église MADEG/);
});
test('Agenda public : navigation accessible et animations désactivables',()=>{
  const c=CSS_BRAISES();
  assert.match(c,/scroll-padding-top/);
  assert.match(c,/min-height: 44px/);
  assert.match(c,/focus-visible/);
  assert.match(c,/prefers-reduced-motion: reduce/);
  assert.match(c,/b-mouvement-pause/);
  assert.ok(doc.querySelector('a.b-evitement[href="#contenu"]'));
});
test('Arrière-plan agenda : vert treillis, relief discret et titres clairs',()=>{
  const section=css.slice(css.indexOf('Page Programmes — Agenda : cartes harmonisées'));
  assert.match(section,/background:linear-gradient\(135deg,#1c0f33 0%,#301958 52%,#1b0e31 100%\)!important/);
  assert.match(section,/#agenda::before/);
  assert.match(section,/#agenda::after/);
  assert.match(section,/pointer-events:none/);
  assert.match(section,/\.tete-section h2\{[\s\S]*?color:#fdf6e5!important/);
  assert.match(section,/\.tete-section \.chapo\{[\s\S]*?color:#e0e9de!important/);
  assert.match(section,/\.programme\.rdv\{[\s\S]*?background:#fffdf8!important/);
});
test('Agenda : la liste dynamique garde les dates officielles, sans doublon ni rendez-vous passé',async()=>{
  const p=await pageBraises('programmes.html',{
    evenements:[rassemblement({id:'tpa',titre:'TPA',debut:'2099-12-18T20:00:00+00:00',fin:'2099-12-18T23:00:00+00:00'}),rassemblement({id:'alpha',titre:'Alpha 12 · Jeûne et prière',debut:'2100-01-04T00:00:00+00:00',fin:'2100-01-15T23:59:00+00:00',plusieursJours:true})],
    api:[{id:'a',titre:'Une rencontre',date:'2099-12-12',type:'Conférence'},{id:'aleph-doublon',titre:'ALEPH 12',date:'2100-01-04',type:'Prière et intercession'}]
  });
  try{
    const titres=[...p.d.querySelectorAll('[data-b-agenda] h3')].map(h=>h.textContent);
    assert.deepEqual(titres,['Une rencontre','TPA','Alpha 12 · Jeûne et prière']);
    assert.match(p.d.querySelectorAll('[data-b-agenda] li')[2].textContent,/Du 4 au 15 janvier 2100/);
    assert.ok(p.d.querySelector('#infire a[href="/album-infire"]'));
  }finally{p.fermer();}
});
