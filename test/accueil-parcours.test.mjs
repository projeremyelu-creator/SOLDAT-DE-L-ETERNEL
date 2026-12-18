/* Parcours de l'accueil (portail.html), réécrit pour la refonte « Le champ de braises ».
   Mêmes exigences qu'avant : un prochain rassemblement fiable, des replis honnêtes,
   aucune injection HTML, aucun chiffre inventé. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {documentDe, pageBraises, rassemblement} from './helpers/braises.mjs';

const officiels = JSON.parse(readFileSync('public/vitrine/braises/evenements.json', 'utf8'));
const bandeau = (d) => d.querySelector('[data-b-bandeau]');
const titreBandeau = (d) => d.querySelector('[data-b-bandeau-titre]').textContent;

test('Accueil : le prochain rassemblement vient de la source unique et du même JSON-LD', () => {
  const d = documentDe('portail.html');
  const graphe = JSON.parse(d.getElementById('sde-jsonld-2026').textContent)['@graph'];
  assert.deepEqual(graphe.map((e) => e.startDate), officiels.evenements.map((e) => e.debut));
  assert.equal(d.querySelectorAll('img[src="/vitrine/illus/tpa-2026.webp"][fetchpriority]').length, 0, 'aucune affiche lourde préchargée');
  assert.ok(d.querySelector('[data-b-bandeau] [data-b-participer]'), 'le bandeau porte l\'inscription');
  assert.equal(bandeau(d).hidden, true, 'le bandeau reste masqué tant que la date n\'est pas confirmée par le script');
});

test('Accueil : le rassemblement le plus proche passe en premier, les passés sont ignorés', async () => {
  const p = await pageBraises('portail.html', {evenements: [
    rassemblement({id: 'plus-tard', titre: 'Plus tard', debut: '2099-12-30T20:00:00+00:00', fin: '2099-12-30T22:00:00+00:00'}),
    rassemblement({id: 'passe', titre: 'Déjà passé', debut: '2020-01-01T20:00:00+00:00', fin: '2020-01-01T22:00:00+00:00'}),
    rassemblement({id: 'proche', titre: 'Rencontre SDE', debut: '2098-10-31T08:30:00+00:00', fin: '2098-10-31T12:00:00+00:00', lieu: 'Abidjan', enLigne: false})
  ]});
  try {
    assert.equal(titreBandeau(p.d), 'Rencontre SDE');
    assert.match(p.d.querySelector('[data-b-bandeau-quand]').textContent, /^Vendredi 31 octobre 2098 · 8h30 \(heure d'Abidjan\) · Abidjan$/);
    assert.equal(p.d.querySelector('[data-b-bandeau] [data-b-participer]').getAttribute('data-b-participer'), 'proche');
    assert.equal(bandeau(p.d).hidden, false);
    assert.match(p.d.querySelector('[data-b-decompte]').getAttribute('aria-label'), /^Commence dans \d+ jours, \d+ heures et \d+ minutes$/);
  } finally { p.fermer(); }
});

for (const [nom, evenements, options] of [
  ['dates passées', [rassemblement({debut: '2020-01-01T10:00:00+00:00', fin: '2020-01-01T12:00:00+00:00'})], {}],
  ['date impossible', [rassemblement({debut: '2099-02-30Tpas-une-heure', fin: ''})], {}],
  ['date absente', [rassemblement({debut: null, fin: null})], {}],
  ['aucun événement', [], {}],
  ['entrée invalide', [null, 'texte', 42], {}],
  ['panne réseau', [], {panne: true}]
]) test('Accueil : repli utile pour ' + nom, async () => {
  const p = await pageBraises('portail.html', {evenements, ...options});
  try {
    assert.equal(bandeau(p.d).hidden, true, 'aucun bandeau vide ou trompeur');
    assert.ok(p.d.querySelector('a[href="#vision"]'), 'la découverte de la vision reste disponible');
    assert.ok(p.d.querySelector('#rassemblements a[href="/programmes#agenda"]'), 'l\'agenda reste joignable');
    assert.doesNotMatch(p.d.body.textContent, /undefined|NaN|\bnull\b/);
  } finally { p.fermer(); }
});

test('Accueil : un rassemblement en cours reste affiché avec un message honnête', async () => {
  const debut = new Date(Date.now() - 3600e3).toISOString(), fin = new Date(Date.now() + 3600e3).toISOString();
  const p = await pageBraises('portail.html', {evenements: [rassemblement({debut, fin})]});
  try {
    assert.equal(bandeau(p.d).hidden, false);
    assert.match(p.d.querySelector('[data-b-decompte]').textContent, /En cours maintenant/);
  } finally { p.fermer(); }
});

test('Accueil : les titres restent du texte, jamais du HTML', async () => {
  const p = await pageBraises('portail.html', {evenements: [rassemblement({titre: '<img src=x onerror=alert(1)>'})]});
  try {
    assert.equal(titreBandeau(p.d), '<img src=x onerror=alert(1)>');
    assert.equal(p.d.querySelector('[data-b-bandeau-titre] img'), null);
  } finally { p.fermer(); }
});

test('Accueil : seuls des chiffres vérifiés sont affichés, aucun indicateur ni compteur décoratif', () => {
  const html = readFileSync('public/vitrine/portail.html', 'utf8');
  const d = documentDe('portail.html');
  assert.deepEqual([...d.querySelectorAll('.b-preuve b')].map((b) => b.textContent), ['25+', '10+', '6']);
  assert.match(d.querySelector('.b-preuves').textContent, /orphelins de Daloa[\s\S]*veuves d'Abidjan[\s\S]*Côte d'Ivoire, Tunisie, Burkina Faso, Italie, Canada, États-Unis/);
  assert.doesNotMatch(html, /\/api\/impact|en ligne maintenant|visites aujourd'hui|sde-compteur/);
});

test('Accueil : Alpha 12 est présenté à côté de la TPA, avec sa fiche', () => {
  const d = documentDe('portail.html');
  const cartes = [...d.querySelectorAll('#rassemblements .b-carte h3')].map((h) => h.textContent);
  assert.deepEqual(cartes, ['IN FIRE', 'Traversée Prophétique Annuelle (TPA)', 'Alpha 12 et Oméga 12']);
  assert.ok(d.querySelector('#rassemblements a[href="/aleph-12"]'));
  assert.ok(d.querySelector('[data-b-prochaine="alpha-12"]'));
});

test('Accueil : une seule annonce du prochain rassemblement, sur mobile comme sur ordinateur', () => {
  const d = documentDe('portail.html');
  assert.equal(d.querySelectorAll('[data-b-bandeau]').length, 1);
  assert.equal(d.querySelectorAll('#prochain-rendez-vous, .ap-upcoming, .sde-citadel-tpa').length, 0);
});
