/* Refonte « Le champ de braises » (décembre 2026) : contrat des pages publiques refaites.
   Remplace les contrats de l'ancienne coque publique pour ces huit pages. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const read = (f) => readFileSync(f, 'utf8');
import {PAGES_BRAISES, ROUTES_BRAISES as ROUTES_ATTENDUES} from './helpers/braises.mjs';
export {PAGES_BRAISES};
const doc = (name) => new JSDOM(read('public/vitrine/' + name)).window.document;

test('Braises : les huit pages portent le système autonome et aucune couche historique', () => {
  for (const name of PAGES_BRAISES) {
    const html = read('public/vitrine/' + name);
    assert.match(html, /<html lang="fr"[^>]*data-sde-braises="1"/, name);
    assert.match(html, /\/vitrine\/braises\/braises\.css\?v=/, name + ' CSS');
    assert.match(html, /\/vitrine\/braises\/braises\.js\?v=/, name + ' JS');
    for (const ancien of ['sde-shell-public', 'sde-citadelle', 'sde-maquettes-integrales', 'sde-reference-maquette', 'sde-whatsapp-widget', 'experience.css', 'sde-fusion'])
      assert.doesNotMatch(html, new RegExp(ancien), `${name} charge encore ${ancien}`);
  }
  const build = read('scripts/build-experience.mjs');
  assert.match(build, /data-sde-braises=\/i\.test\(html\)\) return html;/, 'le build ne réinjecte pas les anciens calques');
});

test('Braises : une seule navigation rendue côté serveur, identique partout', () => {
  const attendu = ['/mouvement', '/programmes', '/academy', '/missions', '/rejoindre', '/contact'];
  for (const name of PAGES_BRAISES) {
    const d = doc(name);
    const liens = [...d.querySelectorAll('.b-nav a')].map((a) => a.getAttribute('href'));
    assert.deepEqual(liens, attendu, name);
    assert.ok(d.querySelector('a.b-evitement[href="#contenu"]'), name + ' lien d\'évitement');
    assert.ok(d.getElementById('contenu'), name + ' cible #contenu');
    assert.equal(d.querySelectorAll('h1').length, 1, name + ' une seule h1');
    const barre = [...d.querySelectorAll('.b-barre-bas a')].map((a) => a.textContent.trim());
    assert.deepEqual(barre, ['Accueil', 'Agenda', 'Rejoindre', 'Soutenir'], name + ' barre mobile');
    assert.ok(d.querySelector('#site-banniere-slot'), name + ' emplacement de bannière');
    assert.ok(d.querySelector('[data-b-pause]'), name + ' bouton de pause des animations');
  }
});

test('Braises : chaque ancre interne mène à une section existante', () => {
  for (const name of PAGES_BRAISES) {
    const d = doc(name);
    for (const a of d.querySelectorAll('a[href^="#"]')) {
      const id = a.getAttribute('href').slice(1);
      if (id) assert.ok(d.getElementById(id), `${name} : #${id} introuvable`);
    }
  }
});

test('Braises : titres, descriptions et données structurées', () => {
  const titres = new Set();
  for (const name of PAGES_BRAISES) {
    const d = doc(name);
    assert.ok(d.title && d.title.length <= 70, name + ' titre');
    assert.ok(!titres.has(d.title), name + ' titre unique'); titres.add(d.title);
    assert.ok(d.querySelector('meta[name="description"]').content.length <= 170, name + ' description');
    const ld = JSON.parse(d.getElementById('sde-webpage-jsonld').textContent)['@graph'];
    assert.ok(ld.some((x) => x['@type'] === 'WebPage'), name + ' WebPage');
  }
  for (const name of ['portail.html', 'programmes.html']) {
    const g = JSON.parse(doc(name).getElementById('sde-jsonld-2026').textContent)['@graph'];
    assert.ok(g.every((e) => e['@type'] === 'Event' && e.isAccessibleForFree === true), name);
  }
});

test('Braises : formulaires POST, notice de confidentialité, champ piège invisible aux lecteurs d\'écran', () => {
  for (const name of PAGES_BRAISES) {
    const d = doc(name);
    for (const form of d.querySelectorAll('form')) {
      assert.equal(form.getAttribute('method'), 'post', `${name} formulaire sans POST`);
      assert.ok(form.querySelector('.sde-privacy-note a[href="/confidentialite"]'), `${name} : notice absente`);
      for (const piege of form.querySelectorAll('.b-piege')) {
        assert.equal(piege.getAttribute('aria-hidden'), 'true', name);
        assert.equal(piege.querySelector('input').getAttribute('tabindex'), '-1', name);
      }
      for (const champ of form.querySelectorAll('input:not([type=hidden]), select, textarea')) {
        if (champ.closest('.b-piege')) continue;
        const lie = champ.id && form.ownerDocument.querySelector(`label[for="${champ.id}"]`);
        assert.ok(lie || champ.closest('label') || champ.closest('fieldset'), `${name} : champ sans étiquette ${champ.outerHTML.slice(0, 60)}`);
      }
    }
  }
});

test('Braises : coordonnées uniques, libellés honnêtes, aucun texte de développement', () => {
  for (const name of PAGES_BRAISES) {
    const html = read('public/vitrine/' + name);
    assert.doesNotMatch(html, /infosoldatdeleternel@/, name + ' : un seul e-mail');
    assert.match(html, /mailto:infosoldat@gmail\.com/, name);
    assert.match(html, /tel:\+2250778689573/, name + ' : téléphone cliquable');
    for (const interdit of [/Faire un don/, /gemini generated/i, /chiffres décoratifs/, /lecteur fictif/, /S\.D\.E/, /Citadelle/, /Digital Universe/, /Royal Institutionnel/, /ne vaut pas confirmation/])
      assert.doesNotMatch(html, interdit, `${name} contient ${interdit}`);
  }
  assert.match(read('public/vitrine/contact.html'), /id="c-mail"[^>]*>|href="mailto:infosoldat@gmail\.com" id="c-mail"/, 'le secrétariat peut toujours mettre à jour l\'e-mail');
  const contact = doc('contact.html');
  assert.deepEqual([...contact.querySelectorAll('#c-objet option')].map((o) => o.value).filter(Boolean),
    ['Participer à un rassemblement', 'Rejoindre le mouvement', 'Demande de prière', 'Soutenir le mouvement', 'Autre question']);
});

test('Braises : jetons de couleur conformes WCAG AA par surface', () => {
  const css = read('public/vitrine/braises/braises.css');
  const var_ = (n) => css.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, 'i'))[1];
  const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const nuit = var_('nuit'), cendre = var_('cendre'), or = var_('or'), violet = var_('violet'), violetFonce = var_('violet-fonce');
  assert.ok(ratio(cendre, nuit) >= 4.5, 'texte cendre sur nuit');
  assert.ok(ratio(or, nuit) >= 4.5, 'or sur nuit');
  assert.ok(ratio(nuit, cendre) >= 4.5, 'texte nuit sur cendre');
  assert.ok(ratio(violetFonce, cendre) >= 4.5, 'liens violet foncé sur cendre');
  assert.ok(ratio('#ffffff', violet) >= 4.5, 'texte blanc sur violet');
  assert.ok(ratio(nuit, or) >= 4.5, 'bouton principal : nuit sur or');
  assert.match(css, /\[data-surface="cendre"\][^}]*--titre: var\(--nuit\)/, 'jamais d\'or en titre sur fond cendre');
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('Braises : les rassemblements passés disparaissent, l\'agenda fusionne l\'API publique', async () => {
  const evts = JSON.parse(read('public/vitrine/braises/evenements.json'));
  const dom = new JSDOM(read('public/vitrine/programmes.html'), {url: 'https://mouvement-sde.org/programmes', runScripts: 'outside-only', pretendToBeVisual: true});
  const w = dom.window;
  const passe = {...evts.evenements[0], id: 'passe', titre: 'Rassemblement passé', debut: '2020-01-01T10:00:00+00:00', fin: '2020-01-01T12:00:00+00:00'};
  const futur = {...evts.evenements[0], id: 'futur', titre: 'Rassemblement futur', debut: '2099-05-01T20:00:00+00:00', fin: '2099-05-01T22:00:00+00:00'};
  w.fetch = async (url) => ({ok: true, json: async () => String(url).includes('evenements.json')
    ? {groupeWhatsApp: evts.groupeWhatsApp, evenements: [passe, futur]}
    : {evenements: [{id: 'x', titre: 'Holy Brunch', type: 'Culte', date: '2099-06-10', heure: '10h00', lieu: 'Cocody'}]}});
  w.matchMedia = () => ({matches: true});
  w.eval(read('public/vitrine/braises/braises.js'));
  await new Promise((r) => setTimeout(r, 50));
  const titres = [...w.document.querySelectorAll('[data-b-agenda] h3')].map((h) => h.textContent);
  assert.deepEqual(titres, ['Rassemblement futur', 'Holy Brunch']);
  assert.equal(w.document.querySelector('[data-b-bandeau-titre]').textContent, 'Rassemblement futur');
  assert.equal(w.document.querySelector('[data-b-bandeau]').hidden, false);
  dom.window.close();
});

test('Braises : routes publiques et bannière administrable dans son emplacement', () => {
  const worker = read('src/worker.js');
  assert.match(worker, /"\/contact": "\/vitrine\/contact\.html"/);
  assert.match(worker, /"\/rejoindre": "\/vitrine\/rejoindre\.html"/);
  assert.match(worker, /r\.on\("#site-banniere-slot"/);
  assert.doesNotMatch(worker, /r\.on\("body", \{ element\(e\) \{ e\.prepend\(banniere/);
});

test('Braises : une demande de soutien accepte un numéro WhatsApp sans e-mail', async () => {
  const {sdeExpansionApi} = await import('../src/sde-expansion.js');
  const enregistrements = [];
  const env = {DB: {prepare: (sql) => ({bind: (...v) => ({run: async () => { enregistrements.push(v); return {}; }}), run: async () => ({})})}};
  const demande = (corps) => new Request('https://mouvement-sde.org/api/sde-demarches', {method: 'POST', headers: {'content-type': 'application/json', origin: 'https://mouvement-sde.org'}, body: JSON.stringify(corps)});
  const base = {type: 'soutien', projet: 'missions-humanitaires', montant: 10000, message: 'Je souhaite recevoir les modalités.', consentement: true};
  const ok = await sdeExpansionApi(demande({...base, tel: '+225 07 78 68 95 73'}), env);
  assert.equal(ok.status, 201);
  assert.match(enregistrements[0][7], /"telephone":"\+225 07 78 68 95 73"/);
  const sansContact = await sdeExpansionApi(demande(base), env);
  assert.equal(sansContact.status, 400);
  const court = await sdeExpansionApi(demande({...base, tel: '0707'}), env);
  assert.equal(court.status, 400);
});

test('Braises : motion design sobre, coupé par la pause et par « réduire les animations »', async () => {
  const css = read('public/vitrine/braises/braises.css');
  const motion = css.slice(css.indexOf('Motion design « sobre et majestueux »'));
  assert.ok(motion.length > 1000, 'couche de motion design présente');
  const bloc = motion.slice(motion.indexOf('@media (prefers-reduced-motion: no-preference)'), motion.indexOf('/* Pause demandée par le visiteur'));
  assert.match(bloc, /\.b-heros-contenu > \* \{ animation: b-monte/, 'entrée cinématique du héros');
  assert.match(bloc, /@view-transition \{ navigation: auto; \}/, 'transition entre les pages');
  assert.match(bloc, /@media \(hover: hover\) and \(pointer: fine\)/, 'survols réservés à la souris');
  assert.match(motion, /html\.b-mouvement-pause \*[^{]*\{ animation: none !important; \}/, 'la pause arrête toutes les animations');
  assert.match(motion, /html\.b-mouvement-pause \.b-btn\[data-chargement="1"\]::after \{ animation: b-tourne/, 'l\'indicateur d\'envoi reste visible');
  assert.doesNotMatch(bloc, /\.b-revele[^{]*\{[^}]*opacity:\s*0/, 'aucun texte masqué en attendant le défilement');
  assert.match(css.match(/@keyframes b-monte \{[^}]*\}/)[0], /opacity: \.01/, 'jamais d\'opacité nulle sur le titre principal');

  const dom = new JSDOM(read('public/vitrine/portail.html'), {url: 'https://mouvement-sde.org/', runScripts: 'outside-only', pretendToBeVisual: true});
  const w = dom.window;
  w.fetch = async () => ({ok: true, json: async () => ({evenements: []})});
  w.matchMedia = () => ({matches: false});
  w.eval(read('public/vitrine/braises/braises.js'));
  const preuves = [...w.document.querySelectorAll('.b-preuve > b')];
  assert.equal(preuves.length, 3);
  for (const b of preuves) {
    assert.equal(b.querySelector('.b-compteur').getAttribute('aria-hidden'), 'true', 'le chiffre qui défile est caché aux lecteurs d\'écran');
    assert.match(b.querySelector('.b-sr').textContent, /^\d+\+?$/, 'la valeur finale reste lue');
  }
  assert.ok(w.document.querySelector('.b-mosaique.b-cascade'), 'la mosaïque arrive en cascade');
  assert.equal(w.document.querySelector('.b-mosaique > figure:nth-child(3)').style.getPropertyValue('--b-i'), '2');
  dom.window.close();
});

test('Braises : GSAP et Lenis sont hébergés sur le site, à la version installée', () => {
  const sansCarte = (s) => s.replace(/\n?\/\/# sourceMappingURL=.*\n?/g, '').trim();
  for (const [copie, source] of [['gsap.min.js', 'gsap/dist/gsap.min.js'], ['ScrollTrigger.min.js', 'gsap/dist/ScrollTrigger.min.js'], ['lenis.min.js', 'lenis/dist/lenis.min.js']])
    assert.equal(sansCarte(read('public/vitrine/braises/lib/' + copie)), sansCarte(read('node_modules/' + source)), copie);
  for (const name of PAGES_BRAISES) assert.doesNotMatch(read('public/vitrine/' + name), /gsap|lenis/i, name + ' : aucun poids ajouté au chargement');
});

test('Braises : GSAP et Lenis respectent la pause, le mouvement réduit et les connexions limitées', async () => {
  const charge = async ({reduit = false, pause = false, conn = {}, souris = true} = {}) => {
    const dom = new JSDOM(read('public/vitrine/portail.html'), {url: 'https://mouvement-sde.org/', runScripts: 'outside-only', pretendToBeVisual: true});
    const w = dom.window;
    w.fetch = async () => ({ok: true, json: async () => ({evenements: []})});
    w.matchMedia = (q) => ({matches: /reduce/.test(q) ? reduit : souris, addEventListener() {}});
    Object.defineProperty(w.navigator, 'connection', {value: conn});
    Object.defineProperty(w.document, 'currentScript', {value: {src: 'https://mouvement-sde.org/_v/abc/vitrine/braises/braises.js'}});
    if (pause) w.localStorage.setItem('sde-animations-pause', '1');
    w.requestIdleCallback = (f) => f();
    w.eval(read('public/vitrine/braises/braises.js'));
    await new Promise((r) => setTimeout(r, 60));
    const liste = () => [...w.document.querySelectorAll('head script[src*="/_v/abc/"]')].map((s) => s.src.split('/braises/')[1]);
    const avant = liste(); w.dispatchEvent(new w.Event('scroll')); const apres = liste();
    dom.window.close(); return {avant, apres};
  };
  const socle = ['lib/gsap.min.js', 'lib/ScrollTrigger.min.js'];
  assert.deepEqual((await charge()).avant, [...socle, 'lib/lenis.min.js', 'mouvement.js'], 'souris : tout, page au repos');
  const tactile = await charge({souris: false});
  assert.deepEqual(tactile.avant, [], 'tactile : rien au chargement');
  assert.deepEqual(tactile.apres, [...socle, 'mouvement.js'], 'tactile : au premier geste, sans Lenis');
  for (const cas of [{reduit: true}, {pause: true}, {conn: {saveData: true}}, {conn: {effectiveType: '3g'}}])
    assert.deepEqual((await charge(cas)).apres, [], JSON.stringify(cas));
});

test('Braises : une date passée est toujours présentée comme « Dernière édition »', async () => {
  for (const name of ['portail.html', 'programmes.html'])
    assert.match(doc(name).querySelector('[data-b-prochaine="tpa"]').textContent, /^Dernière édition : 18 décembre 2026/, name);
  assert.ok(!doc('programmes.html').querySelector('[data-b-participer="tpa-2026"]'), 'plus d\'inscription à une édition terminée');
  const rendre = async (evenements) => {
    const dom = new JSDOM(read('public/vitrine/programmes.html'), {url: 'https://mouvement-sde.org/programmes', runScripts: 'outside-only', pretendToBeVisual: true});
    const w = dom.window;
    w.fetch = async (u) => ({ok: true, json: async () => ({evenements: String(u).includes('evenements.json') ? evenements : []})});
    w.matchMedia = () => ({matches: true});
    w.eval(read('public/vitrine/braises/braises.js'));
    await new Promise((r) => setTimeout(r, 50));
    const d = w.document, texte = (id) => d.querySelector('[data-b-prochaine="' + id + '"]').textContent;
    const vu = {tpa: texte('tpa'), alpha: texte('alpha-12'), bouton: d.querySelector('[data-b-participer="alpha-12-2027"]').hidden, bandeau: d.querySelector('[data-b-bandeau]').hidden};
    dom.window.close(); return vu;
  };
  const alpha = {id: 'alpha-12-2027', titre: 'Alpha 12', lieu: 'En ligne', plusieursJours: true};
  const passe = await rendre([{...alpha, debut: '2020-01-04T00:00:00+00:00', fin: '2020-01-15T23:59:00+00:00'}]);
  assert.equal(passe.alpha, 'Dernière édition : du 4 au 15 janvier 2020');
  assert.equal(passe.bouton, true); assert.equal(passe.bandeau, true);
  const futur = await rendre([{id: 'tpa-2099', titre: 'TPA', lieu: 'En ligne', debut: '2099-12-18T20:00:00+00:00', fin: '2099-12-18T23:59:00+00:00'}]);
  assert.match(futur.tpa, /^Vendredi 18 décembre 2099 · 20h00/, 'la prochaine date remplace la mention');
});

test('Braises : l\'audit mobile contrôle les huit pages refaites avec leurs propres critères', async () => {
  const {ROUTES_BRAISES} = await import('../scripts/audit-braises.mjs');
  assert.deepEqual([...ROUTES_BRAISES].sort(), Object.keys(ROUTES_ATTENDUES).sort());
  assert.equal(ROUTES_BRAISES.length, PAGES_BRAISES.length);
  const audit = read('scripts/audit-public-mobile.mjs');
  assert.match(audit, /ROUTES_BRAISES\.includes\(c\.path\)/);
  assert.match(audit, /page publique refaite remplacée par une ancienne version/);
});
