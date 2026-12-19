/* Connexion par Clerk
   ──────────────────────────────────────────────────────────────────────────────
   Clerk vérifie l'identité (mot de passe, e-mail, réinitialisation, sécurité).
   Le Worker garde sa propre session (cookie HTTP-only « sde_s ») : après une
   connexion Clerk réussie, la page envoie le jeton de session Clerk à
   POST /api/auth/clerk/session ; le Worker le vérifie (signature RS256, durée,
   origine), retrouve le compte SDE correspondant et ouvre la session habituelle.
   Tout le reste du site (rôles, matricules, espaces privés, empreinte) est inchangé.

   Rien n'est actif tant que CLERK_PUBLISHABLE_KEY et CLERK_SECRET_KEY ne sont pas
   configurés dans Cloudflare. Réglages :
     CLERK_PUBLISHABLE_KEY  (variable)  clé publique pk_live_… / pk_test_…
     CLERK_SECRET_KEY       (secret)    clé secrète sk_live_… (API Clerk côté serveur)
     CLERK_JWT_KEY          (secret, facultatif) clé publique PEM, sinon lue sur le JWKS de Clerk
     CLERK_ORIGINES         (variable, facultatif) origines autorisées, séparées par des virgules
     CONNEXION_CLERK_SEULE  (variable, facultatif) « oui » : l'ancienne connexion par mot de passe est fermée

   Correspondance compte Clerk ↔ compte SDE (table comptes_clerk) :
     1. lien déjà enregistré (identifiant Clerk « user_… ») ;
     2. sinon external_id du compte Clerk = clé du compte SDE (posé par la copie des comptes) ;
     3. sinon adresse e-mail principale VÉRIFIÉE par Clerk = adresse du compte SDE ;
     4. sinon, si la personne vient de s'inscrire et a donné son consentement,
        création d'un compte « soldat » avec matricule, comme l'inscription actuelle.
   Le nom d'utilisateur Clerk n'est jamais utilisé seul pour retrouver un compte :
   n'importe qui pourrait en choisir un égal au matricule d'un autre membre. */

const ORIGINES_DEFAUT = ["https://mouvement-sde.org", "https://www.mouvement-sde.org", "https://app.mouvement-sde.org"];
const API_CLERK = "https://api.clerk.com/v1";
const MARGE_S = 5;

const json = (corps, status = 200, entetes = {}) => Response.json(corps, { status, headers: { "cache-control": "private, no-store", ...entetes } });
const echec = (code, message, status = 400) => json({ ok: false, code, message }, status);

const b64urlEnOctets = (s) => {
  const t = String(s).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(t + "=".repeat((4 - (t.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const b64urlEnTexte = (s) => new TextDecoder().decode(b64urlEnOctets(s));

/* pk_live_Y2xlcmsubW91dmVtZW50LXNkZS5vcmck → clerk.mouvement-sde.org */
export function frontendApiDepuisCle(cle) {
  const m = String(cle || "").match(/^pk_(?:live|test)_([A-Za-z0-9+/=_-]+)$/);
  if (!m) return null;
  try {
    const hote = b64urlEnTexte(m[1]).replace(/\$$/, "");
    return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(hote) ? hote.toLowerCase() : null;
  } catch { return null; }
}

export function clerkConfigure(env) {
  return !!(env.CLERK_PUBLISHABLE_KEY && env.CLERK_SECRET_KEY && frontendApiDepuisCle(env.CLERK_PUBLISHABLE_KEY));
}
export function connexionClerkSeule(env) {
  return clerkConfigure(env) && String(env.CONNEXION_CLERK_SEULE || "").toLowerCase() === "oui";
}
const origines = (env) => (env.CLERK_ORIGINES ? String(env.CLERK_ORIGINES).split(/[\s,]+/).filter(Boolean) : ORIGINES_DEFAUT);

/* Domaines à autoriser dans la politique de sécurité (CSP) de la page de connexion. */
export function domainesCsp(env) {
  const fapi = clerkConfigure(env) ? frontendApiDepuisCle(env.CLERK_PUBLISHABLE_KEY) : null;
  if (!fapi) return null;
  return { script: [`https://${fapi}`, "https://challenges.cloudflare.com"], connect: [`https://${fapi}`], frame: [`https://${fapi}`, "https://challenges.cloudflare.com"], img: ["https://img.clerk.com"] };
}

/* Page de connexion : quand Clerk est activé, le Worker y ajoute le script de l'écran Clerk,
   avec la clé publique en attributs (aucun script en ligne, aucune requête de plus). */
const attr = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
export function pageConnexionClerk(html, env) {
  const fapi = frontendApiDepuisCle(env.CLERK_PUBLISHABLE_KEY);
  if (!fapi || !html.includes("</head>")) return html;
  const balise = `<script defer src="/vitrine/sde-clerk.js" data-cle="${attr(env.CLERK_PUBLISHABLE_KEY)}" data-fapi="${attr(fapi)}" data-ancienne="${connexionClerkSeule(env) ? "0" : "1"}"></script>`;
  return html.replace("</head>", balise + "</head>");
}

/* ───────── vérification du jeton de session Clerk ───────── */
const cacheCles = { jwks: null, lu: 0, pem: new Map() };
async function clePem(pem) {
  if (cacheCles.pem.has(pem)) return cacheCles.pem.get(pem);
  const corps = String(pem).replace(/-----[^-]+-----/g, "").replace(/\\n/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(corps), (c) => c.charCodeAt(0));
  const cle = await crypto.subtle.importKey("spki", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  cacheCles.pem.set(pem, cle);
  return cle;
}
async function cleJwks(fapi, kid, forcer = false) {
  if (forcer || !cacheCles.jwks || Date.now() - cacheCles.lu > 3600e3) {
    const r = await fetch(`https://${fapi}/.well-known/jwks.json`, { headers: { accept: "application/json" } });
    if (!r.ok) throw new Error("jwks");
    cacheCles.jwks = (await r.json()).keys || [];
    cacheCles.lu = Date.now();
  }
  const jwk = cacheCles.jwks.find((k) => k.kid === kid && k.kty === "RSA");
  if (!jwk) {
    if (!forcer) return cleJwks(fapi, kid, true);
    return null;
  }
  return crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
}

export async function verifierJetonClerk(jeton, env, maintenant = Date.now()) {
  const fapi = frontendApiDepuisCle(env.CLERK_PUBLISHABLE_KEY);
  const parts = String(jeton || "").split(".");
  if (parts.length !== 3 || !fapi) return null;
  let entete, charge;
  try { entete = JSON.parse(b64urlEnTexte(parts[0])); charge = JSON.parse(b64urlEnTexte(parts[1])); } catch { return null; }
  if (entete.alg !== "RS256") return null;
  const cle = env.CLERK_JWT_KEY ? await clePem(env.CLERK_JWT_KEY) : await cleJwks(fapi, entete.kid);
  if (!cle) return null;
  const valide = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cle, b64urlEnOctets(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!valide) return null;
  const t = Math.floor(maintenant / 1000);
  if (typeof charge.exp !== "number" || charge.exp + MARGE_S < t) return null;
  if (typeof charge.nbf === "number" && charge.nbf - MARGE_S > t) return null;
  if (charge.iss && charge.iss !== `https://${fapi}`) return null;
  if (charge.azp && !origines(env).includes(charge.azp)) return null;
  if (charge.sts === "pending") return null;
  if (typeof charge.sub !== "string" || !/^user_[A-Za-z0-9]+$/.test(charge.sub)) return null;
  return charge;
}

/* ───────── API Clerk côté serveur ───────── */
async function apiClerk(env, chemin, options = {}) {
  const r = await fetch(API_CLERK + chemin, {
    ...options,
    headers: { authorization: `Bearer ${env.CLERK_SECRET_KEY}`, "content-type": "application/json", accept: "application/json", ...(options.headers || {}) },
  });
  if (!r.ok) { const e = new Error("clerk_" + r.status); e.status = r.status; throw e; }
  return r.json();
}
function emailVerifie(utilisateurClerk) {
  const principal = (utilisateurClerk.email_addresses || []).find((e) => e.id === utilisateurClerk.primary_email_address_id);
  return principal && principal.verification && principal.verification.status === "verified" ? String(principal.email_address).trim().toLowerCase() : null;
}

export async function assurerTableLiens(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS comptes_clerk (clerkId TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, lie INTEGER NOT NULL)").run();
}

/* Routes Clerk. `s` fournit les fonctions du Worker : ouvrirSession, proprietaires,
   creerCompte (inscription d'un nouveau membre), bloque, compter, ip. */
export async function clerkApi(req, env, u, s) {
  const p = new URL(req.url).pathname;
  if (p === "/api/auth/config" && req.method === "GET") {
    const actif = clerkConfigure(env);
    return json({ clerk: actif, publishableKey: actif ? env.CLERK_PUBLISHABLE_KEY : null, frontendApi: actif ? frontendApiDepuisCle(env.CLERK_PUBLISHABLE_KEY) : null, connexionAncienne: !connexionClerkSeule(env) });
  }
  if (p !== "/api/auth/clerk/session") return null;
  if (req.method !== "POST") return echec("methode", "POST uniquement.", 405);
  if (!clerkConfigure(env)) return echec("clerk_inactif", "La connexion Clerk n’est pas encore activée.", 503);
  const ip = s.ip(req);
  if (await s.bloque("clerk:" + ip, 40)) return echec("rate_limited", "Trop d’essais : patientez un quart d’heure.", 429);
  const b = await req.json().catch(() => ({}));
  const jeton = String(b.jeton || (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""));
  const charge = await verifierJetonClerk(jeton, env).catch(() => null);
  if (!charge) { await s.compter("clerk:" + ip); return echec("jeton", "Votre connexion n’a pas pu être vérifiée. Reconnectez-vous.", 401); }
  await assurerTableLiens(env);
  const props = s.proprietaires();
  const existe = async (email) => props.includes(email) || !!(await env.DB.prepare("SELECT 1 AS ok FROM comptes WHERE email = ?").bind(email).first());

  let email = null, nouveau = false, matricule = "";
  const lien = await env.DB.prepare("SELECT email FROM comptes_clerk WHERE clerkId = ?").bind(charge.sub).first();
  if (lien && (await existe(lien.email))) email = lien.email;
  else if (lien) await env.DB.prepare("DELETE FROM comptes_clerk WHERE clerkId = ?").bind(charge.sub).run();

  let profil = null;
  if (!email) {
    try { profil = await apiClerk(env, "/users/" + encodeURIComponent(charge.sub)); }
    catch { return echec("clerk_indisponible", "Le service de connexion ne répond pas. Réessayez dans un instant.", 502); }
    const externe = String(profil.external_id || "").trim().toLowerCase();
    const verifie = emailVerifie(profil);
    if (externe && (await existe(externe))) email = externe;
    else if (verifie && (await existe(verifie))) email = verifie;
    else if (b.inscription && (b.inscription.consentement === true || b.inscription.consentement === "oui")) {
      if (!verifie) return echec("email_requis", "Pour créer un compte, confirmez d’abord votre adresse e-mail. Les comptes par matricule sont créés par l’administration.", 400);
      const cree = await s.creerCompte({ email: verifie, prenoms: profil.first_name, nom: profil.last_name, telephone: b.inscription.telephone, ip });
      if (!cree.ok) return echec(cree.code || "inscription", cree.message || "Inscription impossible.", cree.status || 400);
      email = verifie; nouveau = true; matricule = cree.matricule || "";
    } else {
      return json({ ok: false, code: "aucun_compte", message: "Aucun compte SDE n’est relié à cette identité. Créez votre compte membre, ou demandez au secrétariat de relier votre matricule.", inscriptionPossible: !!verifie }, 404);
    }
    // Lien durable des deux côtés (best effort pour Clerk : la session SDE n'en dépend pas).
    await env.DB.prepare("INSERT INTO comptes_clerk (clerkId, email, lie) VALUES (?, ?, ?) ON CONFLICT(clerkId) DO UPDATE SET email = excluded.email, lie = excluded.lie").bind(charge.sub, email, Date.now()).run()
      .catch(async () => {
        // Un autre compte Clerk était relié à ce compte SDE : le nouveau lien le remplace.
        await env.DB.batch([
          env.DB.prepare("DELETE FROM comptes_clerk WHERE email = ?").bind(email),
          env.DB.prepare("INSERT INTO comptes_clerk (clerkId, email, lie) VALUES (?, ?, ?)").bind(charge.sub, email, Date.now()),
        ]);
      });
    if (String(profil.external_id || "").toLowerCase() !== email) {
      try { await apiClerk(env, "/users/" + encodeURIComponent(charge.sub), { method: "PATCH", body: JSON.stringify({ external_id: email }) }); } catch { /* sans effet sur la session */ }
    }
  }
  if (!matricule) { const c = await env.DB.prepare("SELECT matricule FROM comptes WHERE email = ?").bind(email).first(); matricule = (c && c.matricule) || ""; }
  return json({ ok: true, nouveau, matricule, changerMotDePasse: false }, 200, { "set-cookie": await s.ouvrirSession(email) });
}
