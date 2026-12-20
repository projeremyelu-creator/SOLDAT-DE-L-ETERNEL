/* Clerk : le vrai Worker est exécuté sur une base SQLite à la place de D1, et la
   connexion Clerk est vérifiée avec une clé RSA générée pour l'essai.
   Aucun appel réseau : l'API Clerk est simulée. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker from '../src/worker.js';
import {frontendApiDepuisCle, verifierJetonClerk} from '../src/auth-clerk.js';
import {writeFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {ouvrirExport, empreintePourClerk, utilisateurClerk, lireComptes} from '../scripts/clerk/copier-comptes-clerk.mjs';

const FAPI = 'clerk.exemple-sde.test';
const PK = 'pk_test_' + Buffer.from(FAPI + '$').toString('base64');
const b64url = (b) => Buffer.from(b).toString('base64url');

async function cles() {
  const paire = await crypto.subtle.generateKey({name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256'}, true, ['sign', 'verify']);
  const spki = Buffer.from(await crypto.subtle.exportKey('spki', paire.publicKey)).toString('base64');
  return {paire, pem: `-----BEGIN PUBLIC KEY-----\n${spki.match(/.{1,64}/g).join('\n')}\n-----END PUBLIC KEY-----`};
}
async function jeton(paire, champs = {}) {
  const t = Math.floor(Date.now() / 1000);
  const h = b64url(JSON.stringify({alg: 'RS256', typ: 'JWT', kid: 'ins_essai'}));
  const p = b64url(JSON.stringify({iss: `https://${FAPI}`, azp: 'https://mouvement-sde.org', sub: 'user_essai1', iat: t, nbf: t - 1, exp: t + 60, sid: 'sess_1', ...champs}));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', paire.privateKey, new TextEncoder().encode(h + '.' + p));
  return h + '.' + p + '.' + b64url(new Uint8Array(sig));
}

/* Même base d'essai que test/helpers/d1.mjs, avec first(colonne) comme D1. */
function fixtureD1(extra = {}) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync('schema.sql', 'utf8'));
  const stmt = (q, args = []) => ({
    bind: (...a) => stmt(q, a),
    first: async (col) => { const r = sql.prepare(q).get(...args) ?? null; return col === undefined ? r : (r ? r[col] ?? null : null); },
    all: async () => ({results: sql.prepare(q).all(...args)}),
    run: async () => ({meta: {changes: sql.prepare(q).run(...args).changes}}),
    exec: () => /^\s*(SELECT|WITH)/i.test(q) ? {results: sql.prepare(q).all(...args)} : {meta: {changes: sql.prepare(q).run(...args).changes}},
  });
  const db = {prepare: (q) => stmt(q), batch: async (list) => { sql.exec('BEGIN'); try { const r = list.map((x) => x.exec()); sql.exec('COMMIT'); return r; } catch (e) { sql.exec('ROLLBACK'); throw e; } }};
  const pageConnexion = readFileSync('public/vitrine/connexion-unifiee.html', 'utf8');
  const ASSETS = {fetch: async (req) => new URL(req.url || req).pathname.includes('connexion-unifiee') ? new Response(pageConnexion, {headers: {'content-type': 'text/html; charset=utf-8'}}) : new Response('asset')};
  const env = {PROPRIETAIRES: 'owner@example.org', DB: db, ASSETS, ...extra};
  const pending = [];
  const ctx = {waitUntil: (p) => pending.push(p)};
  async function call(path, cookie = null, method = 'GET', data) {
    const r = await worker.fetch(new Request('https://mouvement-sde.org' + path, {method, headers: {...(cookie ? {cookie} : {}), 'content-type': 'application/json', origin: 'https://mouvement-sde.org'}, ...(data !== undefined ? {body: JSON.stringify(data)} : {})}), env, ctx);
    await Promise.allSettled(pending.splice(0));
    const texte = await r.text();
    let body; try { body = JSON.parse(texte); } catch { body = texte; }
    return {status: r.status, body, headers: r.headers, cookie: (r.headers.get('set-cookie') || '').split(';')[0]};
  }
  return {db, env, call, close: async () => sql.close()};
}

/* API Clerk simulée : profils par identifiant, journal des appels. */
function simulerClerk(profils) {
  const appels = [];
  const vrai = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    const u = String(url);
    if (!u.startsWith('https://api.clerk.com/v1/users/')) return vrai(url, options);
    assert.equal(options.headers.authorization, 'Bearer sk_test_essai');
    const id = decodeURIComponent(u.split('/').pop());
    appels.push({methode: options.method || 'GET', id, corps: options.body ? JSON.parse(options.body) : null});
    if (!profils[id]) return new Response('{}', {status: 404});
    if (options.method === 'PATCH') Object.assign(profils[id], JSON.parse(options.body));
    return Response.json(profils[id]);
  };
  return {appels, retablir: () => { globalThis.fetch = vrai; }};
}
const profil = (id, {email = null, verifie = true, externe = null, username = null, prenom = 'Awa', nom = 'Koné'} = {}) => ({
  id, external_id: externe, username, first_name: prenom, last_name: nom,
  primary_email_address_id: email ? 'idn_1' : null,
  email_addresses: email ? [{id: 'idn_1', email_address: email, verification: {status: verifie ? 'verified' : 'unverified'}}] : [],
});

test('Sans Clerk, l’inscription et la connexion par e-mail ou par matricule fonctionnent comme avant', async () => {
  const f = fixtureD1();
  try {
    const insc = await f.call('/api/inscription', null, 'POST', {nom: 'Kouadio', prenoms: 'Mariam', email: 'mariam@example.org', telephone: '+2250700000000', motDePasse: 'motDePasseUniqueLong2026', consentement: 'oui'});
    assert.equal(insc.status, 200, JSON.stringify(insc.body));
    assert.match(insc.body.matricule, /^\d{6}$/);
    const moi = await f.call('/api/moi', insc.cookie);
    assert.equal(moi.body.connecte, true); assert.equal(moi.body.matricule, insc.body.matricule);
    const fiche = JSON.parse(await f.db.prepare("SELECT data FROM docs WHERE parent = 'membres'").first('data'));
    assert.equal(fiche.source, 'inscription'); assert.equal(fiche.via, undefined);
    for (const identifiant of ['mariam@example.org', insc.body.matricule])
      assert.equal((await f.call('/api/connexion', null, 'POST', {email: identifiant, motDePasse: 'motDePasseUniqueLong2026'})).status, 200, identifiant);
    assert.equal((await f.call('/api/connexion', null, 'POST', {email: 'mariam@example.org', motDePasse: 'faux-mot-de-passe'})).status, 401);
    assert.equal((await f.call('/api/inscription', null, 'POST', {nom: 'X', prenoms: 'Y', email: 'mariam@example.org', motDePasse: 'autreMotDePasse2026', consentement: 'oui'})).status, 409);
  } finally { await f.close(); }
});

test('Clerk inactif sans clés : aucun changement visible', async () => {
  const f = await fixtureD1();
  try {
    const c = await f.call('/api/auth/config');
    assert.deepEqual(c.body, {clerk: false, publishableKey: null, frontendApi: null, connexionAncienne: true});
    assert.ok(!c.headers.get('content-security-policy').includes('clerk'));
    const s = await f.call('/api/auth/clerk/session', null, 'POST', {jeton: 'x.y.z'});
    assert.equal(s.status, 503);
    const page = await f.call('/connexion');
    assert.equal(page.status, 200);
    assert.ok(!page.body.includes('sde-clerk.js'), 'page de connexion identique sans Clerk');
  } finally { await f.close(); }
});

test('Clerk : clé publique et vérification du jeton (signature, durée, origine)', async () => {
  assert.equal(frontendApiDepuisCle(PK), FAPI);
  assert.equal(frontendApiDepuisCle('pk_live_!!'), null);
  const {paire, pem} = await cles();
  const env = {CLERK_PUBLISHABLE_KEY: PK, CLERK_SECRET_KEY: 'sk', CLERK_JWT_KEY: pem};
  assert.equal((await verifierJetonClerk(await jeton(paire), env)).sub, 'user_essai1');
  assert.equal(await verifierJetonClerk(await jeton(paire, {exp: Math.floor(Date.now() / 1000) - 60}), env), null, 'expiré');
  assert.equal(await verifierJetonClerk(await jeton(paire, {azp: 'https://pirate.example'}), env), null, 'autre origine');
  assert.equal(await verifierJetonClerk(await jeton(paire, {iss: 'https://clerk.pirate.example'}), env), null, 'autre émetteur');
  const autre = await cles();
  assert.equal(await verifierJetonClerk(await jeton(autre.paire), env), null, 'signature étrangère');
  const j = await jeton(paire); const [h, , s] = j.split('.');
  const falsifie = h + '.' + b64url(JSON.stringify({sub: 'user_autre', exp: 9e9, iss: `https://${FAPI}`})) + '.' + s;
  assert.equal(await verifierJetonClerk(falsifie, env), null, 'contenu modifié');
});

test('Clerk : comptes existants retrouvés (external_id, e-mail vérifié), nouveau compte, jamais par simple nom d’utilisateur', async () => {
  const {paire, pem} = await cles();
  const f = await fixtureD1({CLERK_PUBLISHABLE_KEY: PK, CLERK_SECRET_KEY: 'sk_test_essai', CLERK_JWT_KEY: pem});
  const profils = {
    user_matricule: profil('user_matricule', {externe: '123456@membre.sde.invalid', username: '123456'}),
    user_email: profil('user_email', {email: 'awa@example.org'}),
    user_neuf: profil('user_neuf', {email: 'neuf@example.org', prenom: 'Paul', nom: 'Yao'}),
    user_usurpe: profil('user_usurpe', {username: '123456'}),
    user_nonverifie: profil('user_nonverifie', {email: 'awa@example.org', verifie: false}),
  };
  const clerk = simulerClerk(profils);
  try {
    await f.db.prepare("INSERT INTO comptes (email, id, nom, role, matricule) VALUES ('123456@membre.sde.invalid', 'u_m', 'Membre sans e-mail', 'soldat', '123456')").run();
    await f.db.prepare("INSERT INTO comptes (email, id, nom, role, matricule) VALUES ('awa@example.org', 'u_a', 'Awa Koné', 'admin', '654321')").run();
    const config = await f.call('/api/auth/config');
    assert.equal(config.body.clerk, true);
    assert.equal(config.body.frontendApi, FAPI);
    assert.match(config.headers.get('content-security-policy'), new RegExp(`script-src [^;]*https://${FAPI.replace(/\./g, '\\.')}`));
    const page = await f.call('/connexion');
    assert.match(page.body, new RegExp(`<script defer src="/vitrine/sde-clerk.js" data-cle="${PK.replace(/[+/=]/g, '\\$&')}" data-fapi="${FAPI.replace(/\./g, '\\.')}" data-ancienne="1"></script></head>`));
    assert.ok(page.body.includes('id="form-connexion"'), 'ancien formulaire toujours présent pendant la transition');

    // 1. Membre sans e-mail, copié chez Clerk avec external_id = clé du compte SDE
    const a = await f.call('/api/auth/clerk/session', null, 'POST', {jeton: await jeton(paire, {sub: 'user_matricule'})});
    assert.equal(a.status, 200, JSON.stringify(a.body));
    assert.equal(a.body.matricule, '123456');
    const moiA = await f.call('/api/moi', a.cookie);
    assert.equal(moiA.body.connecte, true); assert.equal(moiA.body.email, '', 'identifiant interne jamais affiché');
    // Deuxième connexion : le lien enregistré suffit, sans appel à l'API Clerk
    const avant = clerk.appels.length;
    assert.equal((await f.call('/api/auth/clerk/session', null, 'POST', {jeton: await jeton(paire, {sub: 'user_matricule'})})).status, 200);
    assert.equal(clerk.appels.length, avant);

    // 2. Compte avec e-mail vérifié par Clerk ; le rôle d'administrateur est conservé
    const b = await f.call('/api/auth/clerk/session', null, 'POST', {jeton: await jeton(paire, {sub: 'user_email'})});
    assert.equal(b.status, 200);
    assert.equal((await f.call('/api/moi', b.cookie)).body.role, 'admin');
    assert.equal(profils.user_email.external_id, 'awa@example.org', 'external_id posé chez Clerk');

    // 3. Nom d'utilisateur égal à un matricule, sans external_id : refusé
    const c = await f.call('/api/auth/clerk/session', null, 'POST', {jeton: await jeton(paire, {sub: 'user_usurpe'})});
    assert.equal(c.status, 404); assert.equal(c.body.inscriptionPossible, false);
    // E-mail non vérifié : aucun rattachement
    assert.equal((await f.call('/api/auth/clerk/session', null, 'POST', {jeton: await jeton(paire, {sub: 'user_nonverifie'})})).status, 404);

    // 4. Nouvelle personne : il faut son consentement, puis compte membre + matricule
    const d1 = await f.call('/api/auth/clerk/session', null, 'POST', {jeton: await jeton(paire, {sub: 'user_neuf'})});
    assert.equal(d1.status, 404); assert.equal(d1.body.inscriptionPossible, true);
    const d2 = await f.call('/api/auth/clerk/session', null, 'POST', {jeton: await jeton(paire, {sub: 'user_neuf'}), inscription: {consentement: true, telephone: '+2250102030405'}});
    assert.equal(d2.status, 200, JSON.stringify(d2.body));
    assert.equal(d2.body.nouveau, true); assert.match(d2.body.matricule, /^\d{6}$/);
    const compte = await f.db.prepare("SELECT nom, role, mdp FROM comptes WHERE email = 'neuf@example.org'").first();
    assert.deepEqual({...compte}, {nom: 'Paul YAO', role: 'soldat', mdp: null});

    // 5. Jeton invalide
    assert.equal((await f.call('/api/auth/clerk/session', null, 'POST', {jeton: 'abc.def.ghi'})).status, 401);
  } finally { clerk.retablir(); await f.close(); }
});

test('Clerk seul : l’ancienne connexion par mot de passe est fermée sur demande', async () => {
  const {pem} = await cles();
  const f = await fixtureD1({CLERK_PUBLISHABLE_KEY: PK, CLERK_SECRET_KEY: 'sk_test_essai', CLERK_JWT_KEY: pem, CONNEXION_CLERK_SEULE: 'oui'});
  try {
    assert.equal((await f.call('/api/connexion', null, 'POST', {email: 'a@example.org', motDePasse: 'xxxxxxxx'})).status, 410);
    assert.equal((await f.call('/api/auth/config')).body.connexionAncienne, false);
  } finally { await f.close(); }
});

/* ───────── copie des données et des comptes (à partir d'un export D1) ───────── */
async function empreinteSde(mdp, iter = 100000) {
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp), 'PBKDF2', false, ['deriveBits']);
  const h = new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: iter}, cle, 256));
  return `pbkdf2$${iter}$${b64url(sel)}$${b64url(h)}`;
}
/* Export D1 simulé : même forme que « wrangler d1 export » (CREATE puis INSERT). */
async function exportD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync('schema.sql', 'utf8'));
  db.exec('CREATE TABLE IF NOT EXISTS comptes_mdp_temp (email TEXT PRIMARY KEY,expire INTEGER NOT NULL,cree INTEGER NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS engagements_essai (id INTEGER PRIMARY KEY AUTOINCREMENT, note TEXT, cree INTEGER)');
  const ins = db.prepare('INSERT INTO comptes (email, id, nom, role, cree, mdp, matricule, activation) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  ins.run('awa@example.org', 'u_a', 'Awa Koné', 'admin', 1700000000000, await empreinteSde('MotDePasseAwa2026'), '654321', null);
  ins.run('123456@membre.sde.invalid', 'u_m', 'Jean Kouassi Yao', 'soldat', 1700000000001, await empreinteSde('TEMP-ABCD-EFGH', 60000), '123456', null);
  ins.run('attente@example.org', 'u_t', 'Paul', 'attente', '', null, 'SDE-CI-0042', 'hash|1');
  db.prepare('INSERT INTO comptes_mdp_temp VALUES (?, ?, ?)').run('123456@membre.sde.invalid', 1800000000000, 1700000000000);
  db.prepare("INSERT INTO docs (path, parent, id, data, version, maj) VALUES ('membres/m1', 'membres', 'm1', ?, 3, 1700000000000)").run(JSON.stringify({nom: 'KONE', matricule: '654321', citation: "L'Éternel"}));
  db.prepare('INSERT INTO engagements_essai (note, cree) VALUES (?, ?)').run('a', 1);
  db.prepare('INSERT INTO engagements_essai (note, cree) VALUES (?, ?)').run('b', 2);
  const lignes = ['PRAGMA defer_foreign_keys=TRUE;'];
  for (const o of db.prepare("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY CASE type WHEN 'table' THEN 0 ELSE 1 END").all()) {
    lignes.push(o.sql + ';');
    if (o.type !== 'table') continue;
    for (const r of db.prepare(`SELECT * FROM "${o.name}"`).all()) {
      const v = Object.values(r).map((x) => x === null ? 'NULL' : typeof x === 'number' ? String(x) : "'" + String(x).replace(/'/g, "''") + "'");
      lignes.push(`INSERT INTO "${o.name}" (${Object.keys(r).map((k) => '"' + k + '"').join(',')}) VALUES(${v.join(',')});`);
    }
  }
  const chemin = join(mkdtempSync(join(tmpdir(), 'sde-d1-')), 'd1.sql');
  writeFileSync(chemin, lignes.join('\n'));
  return chemin;
}

test('Copie des comptes vers Clerk : mot de passe conservé, matricule comme identifiant, comptes sans e-mail', async () => {
  const chemin = await exportD1();
  const comptes = lireComptes(ouvrirExport(chemin));
  const parMat = Object.fromEntries(comptes.map((c) => [c.matricule, utilisateurClerk(c)]));
  const awa = parMat['654321'].corps;
  assert.deepEqual(awa.email_address, ['awa@example.org']);
  assert.equal(awa.username, '654321'); assert.equal(awa.external_id, 'awa@example.org');
  assert.equal(awa.password_hasher, 'pbkdf2_sha256');
  // L'empreinte convertie redonne bien le mot de passe : même calcul PBKDF2-SHA256
  const [, iter, sel, h] = awa.password_digest.split('$');
  const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode('MotDePasseAwa2026'), 'PBKDF2', false, ['deriveBits']);
  const calc = Buffer.from(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: Buffer.from(sel, 'base64'), iterations: Number(iter)}, cle, 256)).toString('base64');
  assert.equal(calc, h);
  const sansEmail = parMat['123456'];
  assert.equal(sansEmail.corps.email_address, undefined);
  assert.equal(sansEmail.corps.external_id, '123456@membre.sde.invalid');
  assert.match(sansEmail.corps.password_digest, /^pbkdf2_sha256\$60000\$/);
  assert.equal(comptes.find((c) => c.matricule === '123456').mdpTemporaire, true);
  const attente = parMat['SDE-CI-0042'];
  assert.equal(attente.corps.skip_password_requirement, true);
  assert.equal(attente.corps.username, 'SDE-CI-0042');
  assert.equal(empreintePourClerk('autre$1$2$3'), null);
  assert.equal(lireComptes(ouvrirExport(chemin), '123456').length, 1);
});

/* ───────── écran Clerk dans la page de connexion (navigateur simulé) ───────── */
import {JSDOM} from 'jsdom';
function ecranClerk({echecChargement = false, reponses = {}} = {}) {
  const dom = new JSDOM(readFileSync('public/vitrine/connexion-unifiee.html', 'utf8'), {url: 'https://mouvement-sde.org/connexion?retour=%2Fadministration', runScripts: 'outside-only'});
  const w = dom.window, appels = [], etat = {destination: null, deconnecte: false, monte: false};
  w.fetch = async (path, opts = {}) => {
    appels.push({path, corps: opts.body ? JSON.parse(opts.body) : null});
    const r = (reponses[path] || [])[appels.filter((a) => a.path === path).length - 1] || {status: 200, body: {ok: true}};
    return {ok: r.status < 400, status: r.status, json: async () => r.body};
  };
  const Clerk = {session: null, ecouteur: null, load: async () => {}, addListener(f) { this.ecouteur = f; },
    mountSignIn(el) { etat.monte = true; el.textContent = 'écran Clerk'; }, signOut: async () => { etat.deconnecte = true; Clerk.session = null; }};
  const ajouter = w.document.head.append.bind(w.document.head);
  w.document.head.append = (el) => {
    if (el.tagName === 'SCRIPT' && String(el.src).startsWith('https://' + FAPI + '/')) {
      etat.scriptClerk = el.src; etat.cle = el.dataset.clerkPublishableKey;
      setTimeout(() => { if (echecChargement) el.onerror(); else { w.Clerk = Clerk; el.onload(); } }, 0);
      return;
    }
    ajouter(el);
  };
  w.eval(readFileSync('public/vitrine/sde-clerk.js', 'utf8'));
  w.SDEClerk.aller = (d) => { etat.destination = d; };
  const demarre = w.SDEClerk.demarrer({publishableKey: PK, frontendApi: FAPI, connexionAncienne: true}, true);
  const connecter = async () => { Clerk.session = {getToken: async () => 'jeton-clerk'}; Clerk.ecouteur({session: Clerk.session}); await new Promise((r) => setTimeout(r, 20)); };
  return {w, d: w.document, appels, etat, demarre, connecter, fermer: () => w.close()};
}

test('Écran Clerk : affiché au-dessus de l’ancien formulaire, connexion puis ouverture de l’espace', async () => {
  const e = ecranClerk({reponses: {'/api/moi': [{status: 200, body: {connecte: true, niveau: 2}}]}});
  try {
    await e.demarre;
    assert.equal(e.etat.scriptClerk, `https://${FAPI}/npm/@clerk/clerk-js@5/dist/clerk.browser.js`);
    assert.equal(e.etat.cle, PK);
    assert.ok(e.etat.monte, 'écran de connexion Clerk monté');
    assert.ok(e.d.querySelector('details.sde-clerk-ancienne #form-connexion'), 'ancien formulaire replié mais disponible');
    assert.equal(e.appels.length, 0, 'aucune requête avant la connexion');
    await e.connecter();
    assert.deepEqual(e.appels[0], {path: '/api/auth/clerk/session', corps: {jeton: 'jeton-clerk'}});
    assert.ok(e.etat.deconnecte, 'session Clerk du navigateur refermée');
    assert.equal(e.etat.destination, '/administration');
  } finally { e.fermer(); }
});

test('Écran Clerk : nouvelle personne → consentement demandé avant la création du compte', async () => {
  const e = ecranClerk({reponses: {'/api/auth/clerk/session': [{status: 404, body: {ok: false, code: 'aucun_compte', inscriptionPossible: true}}, {status: 200, body: {ok: true, nouveau: true, matricule: '482913'}}], '/api/moi': [{status: 200, body: {connecte: true, niveau: 0}}]}});
  try {
    await e.demarre; await e.connecter();
    const form = e.d.querySelector('#sde-clerk-ecran form');
    assert.ok(form, 'formulaire de création affiché');
    assert.ok(form.querySelector('a[href="/confidentialite"]'));
    assert.equal(e.etat.deconnecte, false, 'session Clerk gardée tant que le compte n’est pas créé');
    form.elements.consentement.checked = true; form.elements.telephone.value = '+2250700000000';
    form.dispatchEvent(new e.w.Event('submit', {bubbles: true, cancelable: true}));
    await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(e.appels[1].corps, {jeton: 'jeton-clerk', inscription: {consentement: true, telephone: '+2250700000000'}});
    assert.equal(e.etat.destination, '/mon-espace');
    assert.match(e.d.getElementById('sde-clerk-message').textContent, /482913/);
  } finally { e.fermer(); }
});

test('Écran Clerk : si Clerk ne se charge pas, l’ancien formulaire reste utilisable', async () => {
  const e = ecranClerk({echecChargement: true});
  try {
    await e.demarre;
    assert.match(e.d.getElementById('sde-clerk-message').textContent, /ancienne connexion/);
    assert.equal(e.d.getElementById('form-connexion').closest('.access-card').hidden, false);
    assert.equal(e.d.querySelector('details.sde-clerk-ancienne').open, true, 'ancien formulaire déplié');
  } finally { e.fermer(); }
});
