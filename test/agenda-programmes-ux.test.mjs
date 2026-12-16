import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const html=readFileSync('public/vitrine/programmes.html','utf8');
const css=readFileSync('public/vitrine/ivoire-pages.css','utf8');
const js=readFileSync('public/vitrine/subpage.js','utf8');
const doc=new JSDOM(html).window.document;

test('Agenda public : cartes, titres et filtres conservés',()=>{
  const agenda=doc.querySelector('section#agenda');
  assert.ok(agenda,'section Agenda présente');
  assert.equal(agenda.querySelector('h2')?.textContent,'Les prochains rendez-vous');
  assert.equal(agenda.querySelectorAll('#agenda-filtres button[data-filtre]').length,4);
  const cards=[...agenda.querySelectorAll('#agenda-liste .programme.rdv')];
  assert.equal(cards.length,4);
  assert.deepEqual(cards.map(c=>c.dataset.type),['Prière','Prière','Prière','Formation']);
  assert.equal(cards[0].id,'tpa-2026');
  assert.equal(cards[1].id,'aleph-12-agenda');
  assert.match(cards[2].textContent,/Traversée Prophétique Mensuelle/);
  assert.match(cards[3].textContent,/Soldiers Academy/);
  assert.doesNotMatch(agenda.querySelector('#agenda-liste').textContent,/IN FIRE/);
  assert.ok(agenda.querySelector('a[href="#infire"]'));
  assert.ok(doc.querySelector('#infire a[href="/album-infire"]'));
  assert.deepEqual([...cards[1].querySelectorAll('time')].map(t=>t.dateTime),['2027-01-04','2027-01-15']);
  assert.equal(cards[1].querySelector('a').getAttribute('href'),'/alpha-12');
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

test('Agenda public : filtres, bouton calendrier et dates non altérés',()=>{
  assert.match(js,/function setupProgrammes\(\)/);
  assert.match(js,/buttons\?\.addEventListener\("click"/);
  assert.match(js,/list\?\.querySelectorAll\("\.rdv"\)/);
  assert.match(js,/button\.dataset\.ics/);
  assert.match(doc.querySelector("#infire time").textContent,/31 octobre 2026/);
  assert.match(html,/Église MADEG/);
  assert.doesNotMatch(html,/data-ics="infire"/);
});

test('Agenda public : navigation accessible et animations désactivables',()=>{
  const section=css.slice(css.indexOf('Page Programmes — Agenda : cartes harmonisées'));
  assert.match(section,/scroll-margin-top/);
  assert.match(section,/min-height:44px/);
  assert.match(section,/focus-visible/);
  assert.match(section,/@media\(prefers-reduced-motion:reduce\)/);
  assert.match(section,/body\[data-motion=paused\]/);
  assert.ok(doc.querySelector('a.skip[href="#contenu"]'));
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

test('Agenda : la liste dynamique garde les dates officielles, les filtres et les archives',async()=>{
  const dom=new JSDOM(html,{url:'https://mouvement-sde.org/programmes',runScripts:'outside-only'});
  const w=dom.window;
  const DateNative=w.Date;
  w.Date=class extends DateNative{
    constructor(...args){super(...(args.length?args:['2026-12-05T12:00:00Z']));}
    static now(){return DateNative.parse('2026-12-05T12:00:00Z');}
  };
  w.fetch=async()=>({ok:true,json:async()=>({evenements:[
    {id:'a',titre:'Une rencontre',date:'2026-12-12',type:'Conférence'},
    {id:'aleph-doublon',titre:'ALEPH 12',date:'2027-01-04',type:'Prière et intercession'},
    {id:'infire-2026',titre:'IN FIRE 2026',date:'2026-10-31',type:'Conférence'}
  ]})});
  try{
    w.eval(js);
    await new Promise(r=>setTimeout(r,30));
    const d=w.document, cards=[...d.querySelectorAll('#agenda-liste > article')];
    assert.deepEqual(cards.slice(0,3).map(c=>c.id||c.querySelector('h3').textContent),['Une rencontre','tpa-2026','aleph-12-agenda']);
    assert.equal(cards.length,5);
    d.querySelector('button[data-filtre="Prière"]').click();
    assert.equal(cards[0].hidden,true);
    assert.equal(cards[2].hidden,false);
    assert.ok(d.querySelector('#infire a[href="/album-infire"]'));
  }finally{w.close();}
});

test('Alpha 12 : horaires publics validés et accès par le secrétariat',()=>{
  const page=new JSDOM(readFileSync('public/vitrine/alpha-12.html','utf8')).window.document;
  const schedule=page.querySelector('ul[aria-labelledby="horaires-alpha-12"]');
  assert.ok(schedule);
  assert.deepEqual([...schedule.querySelectorAll('time')].map(t=>t.dateTime),['04:30','05:30','20:00','21:30']);
  const [morning,evening]=[...schedule.children].map(li=>li.textContent);
  assert.match(morning,/9 matinales.*du 5 au 8 et du 11 au 15 janvier/);
  assert.match(evening,/10 soirées.*du 4 au 8 et du 11 au 15 janvier/);
  assert.match(schedule.nextElementSibling.textContent,/Abidjan.*Pas de rencontre en ligne les 9 et 10 janvier/);
  const cta=page.querySelector('main .pg-actions a');
  assert.equal(cta.getAttribute('href'),'/contact?objet=Alpha%2012#rejoindre');
  assert.ok(!page.querySelector('main a[href*="meet.google.com"]'),'aucun lien de réunion publié');
  assert.ok(page.querySelector('main img[src="/vitrine/photos/alpha-12-logo.webp"]'));
});
