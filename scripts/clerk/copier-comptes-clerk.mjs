/* Copie des comptes SDE vers Clerk.
   ──────────────────────────────────────────────────────────────────────────────
   Entrée : l'export SQL de D1, produit (lecture seule) par
     node scripts/clerk/exporter-d1.mjs d1.sql
   Pour chaque compte, un utilisateur Clerk est préparé :
     - external_id = clé du compte SDE (adresse e-mail, ou <matricule>@membre.sde.invalid
       pour les comptes sans e-mail) : c'est ce lien qui rattache la connexion au compte ;
     - adresse e-mail (marquée vérifiée) sauf pour les comptes sans e-mail ;
     - nom d'utilisateur = matricule, pour se connecter « matricule + mot de passe » ;
     - empreinte du mot de passe actuel (PBKDF2-SHA256) : le membre garde son mot de passe.
       Clerk recalcule l'empreinte à sa première connexion.
   Par défaut : ESSAI À BLANC (aucun appel à Clerk). --appliquer et CLERK_SECRET_KEY pour créer.
   --seulement=<matricule ou e-mail> pour ne copier qu'un compte (à faire en premier, pour vérifier
   que son mot de passe fonctionne chez Clerk). Un compte déjà présent chez Clerk (même external_id)
   est laissé tel quel. Aucun compte SDE n'est modifié ni supprimé.

   Usage :
     node scripts/clerk/copier-comptes-clerk.mjs d1.sql
     CLERK_SECRET_KEY=… node scripts/clerk/copier-comptes-clerk.mjs d1.sql --appliquer --seulement=123456 */
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';

/* L'export SQL de D1 est rechargé dans une base SQLite en mémoire, sur la machine qui exécute le script. */
export function ouvrirExport(cheminSql) {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(cheminSql, 'utf8'));
  return db;
}

const DOMAINE_INTERNE = 'membre.sde.invalid';
const API = 'https://api.clerk.com/v1';
const estInterne = (email) => String(email || '').toLowerCase().endsWith('@' + DOMAINE_INTERNE);
const b64urlVersB64 = (s) => { const t = String(s).replace(/-/g, '+').replace(/_/g, '/'); return t + '='.repeat((4 - (t.length % 4)) % 4); };

/* « pbkdf2$100000$<sel>$<empreinte> » (base64url, SHA-256, 32 octets)
   → « pbkdf2_sha256$100000$<sel>$<empreinte> » (base64), format attendu par Clerk. */
export function empreintePourClerk(mdp) {
  const [type, iter, sel, h] = String(mdp || '').split('$');
  if (type !== 'pbkdf2' || !/^\d+$/.test(iter || '') || !sel || !h) return null;
  return `pbkdf2_sha256$${iter}$${b64urlVersB64(sel)}$${b64urlVersB64(h)}`;
}

/* Clerk : 4 à 64 caractères, lettres, chiffres, « - » et « _ ». */
export function nomUtilisateur(matricule) {
  const m = String(matricule || '').trim();
  return /^[A-Za-z0-9_-]{4,64}$/.test(m) ? m : null;
}

export function utilisateurClerk(compte) {
  const morceaux = String(compte.nom || '').trim().split(/\s+/).filter(Boolean);
  const nom = morceaux.length > 1 ? morceaux.pop() : '';
  const corps = {
    external_id: String(compte.email).toLowerCase(),
    first_name: morceaux.join(' ') || nom || 'Membre',
    last_name: morceaux.length ? nom : '',
    public_metadata: {matricule: compte.matricule || null},
  };
  if (!estInterne(compte.email)) corps.email_address = [String(compte.email).toLowerCase()];
  const u = nomUtilisateur(compte.matricule);
  if (u) corps.username = u;
  const digest = empreintePourClerk(compte.mdp);
  if (digest) { corps.password_digest = digest; corps.password_hasher = 'pbkdf2_sha256'; }
  else corps.skip_password_requirement = true;
  const remarques = [];
  if (estInterne(compte.email)) remarques.push('sans e-mail');
  if (!u) remarques.push('matricule inutilisable comme nom d’utilisateur');
  if (!digest) remarques.push(compte.activation ? 'code d’activation en attente, pas de mot de passe' : 'pas de mot de passe');
  if (estInterne(compte.email) && !u) remarques.push('⚠ aucun moyen de connexion : à traiter à la main');
  return {corps, remarques};
}

export function lireComptes(db, seulement) {
  let comptes = db.prepare('SELECT email, nom, role, matricule, mdp, activation FROM comptes ORDER BY email').all();
  let temp = new Set();
  try { temp = new Set(db.prepare('SELECT email FROM comptes_mdp_temp').all().map((r) => r.email)); } catch { /* table absente */ }
  if (seulement) comptes = comptes.filter((c) => c.email.toLowerCase() === seulement.toLowerCase() || String(c.matricule || '').toUpperCase() === seulement.toUpperCase());
  return comptes.map((c) => ({...c, mdpTemporaire: temp.has(c.email)}));
}

async function appel(cle, chemin, options = {}) {
  for (let essai = 0; essai < 4; essai += 1) {
    const r = await fetch(API + chemin, {...options, headers: {authorization: `Bearer ${cle}`, 'content-type': 'application/json'}});
    if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 2000 * (essai + 1))); continue; }
    const corps = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((corps.errors?.[0]?.long_message || corps.errors?.[0]?.message || 'Erreur Clerk') + ` (${r.status})`);
    return corps;
  }
  throw new Error('Clerk limite les appels : réessayez plus tard.');
}

if (process.argv[1] && process.argv[1].endsWith('copier-comptes-clerk.mjs')) {
  const fichier = process.argv[2];
  if (!fichier) { console.error('Indiquez le fichier d’export D1 (d1.sql).'); process.exit(2); }
  const seulement = (process.argv.find((a) => a.startsWith('--seulement=')) || '').split('=')[1];
  const comptes = lireComptes(ouvrirExport(fichier), seulement);
  const prepares = comptes.map((c) => ({c, ...utilisateurClerk(c)}));
  const compter = (f) => prepares.filter(f).length;
  console.log(`${prepares.length} compte(s) : ${compter((x) => !estInterne(x.c.email))} avec e-mail, ${compter((x) => estInterne(x.c.email))} sans e-mail, ${compter((x) => x.corps.password_digest)} avec mot de passe, ${compter((x) => x.c.mdpTemporaire)} avec mot de passe temporaire.`);
  for (const x of prepares.filter((p) => p.remarques.some((r) => r.startsWith('⚠')))) console.log(`  ⚠ ${x.c.matricule || '(sans matricule)'} — ${x.remarques.join(', ')}`);
  if (!process.argv.includes('--appliquer')) { console.log('\nEssai à blanc terminé : aucun compte n’a été créé chez Clerk.'); process.exit(0); }
  const cle = process.env.CLERK_SECRET_KEY;
  if (!cle) { console.error('CLERK_SECRET_KEY manquant.'); process.exit(2); }
  let crees = 0, deja = 0; const echecs = [];
  for (const x of prepares) {
    try {
      const existants = await appel(cle, '/users?external_id=' + encodeURIComponent(x.corps.external_id));
      if (Array.isArray(existants) && existants.length) { deja += 1; continue; }
      await appel(cle, '/users', {method: 'POST', body: JSON.stringify(x.corps)});
      crees += 1;
      await new Promise((ok) => setTimeout(ok, 150));
    } catch (e) { echecs.push(`${x.c.matricule || '(sans matricule)'} : ${e.message}`); }
  }
  console.log(`Créés : ${crees} · déjà chez Clerk : ${deja} · échecs : ${echecs.length}`);
  for (const e of echecs) console.log('  ✗ ' + e);
  process.exit(echecs.length ? 1 : 0);
}
