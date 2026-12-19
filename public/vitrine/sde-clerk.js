/* Écran de connexion Clerk sur la page de connexion du mouvement.
   Chargé par portail-connexion.js seulement si /api/auth/config indique que Clerk est activé.
   Déroulé : Clerk vérifie l'identité → la page envoie le jeton Clerk au serveur SDE
   (POST /api/auth/clerk/session) → le serveur ouvre la session SDE habituelle
   (cookie HTTP-only) → la session Clerk du navigateur est refermée, la session SDE fait foi. */
(() => {
 "use strict";
 const FR = {
  locale: "fr-FR",
  formButtonPrimary: "Continuer",
  formFieldLabel__emailAddress: "Adresse e-mail",
  formFieldLabel__emailAddress_username: "E-mail ou matricule",
  formFieldLabel__username: "Matricule",
  formFieldLabel__password: "Mot de passe",
  formFieldLabel__firstName: "Prénoms",
  formFieldLabel__lastName: "Nom",
  formFieldAction__forgotPassword: "Mot de passe oublié ?",
  formFieldInputPlaceholder__emailAddress_username: "Votre e-mail ou votre matricule",
  dividerText: "ou",
  footerActionLink__useAnotherMethod: "Utiliser une autre méthode",
  signIn: {
   start: { title: "Connexion au mouvement SDE", subtitle: "Accédez à votre espace membre", actionText: "Pas encore de compte ?", actionLink: "Créer mon compte" },
   password: { title: "Saisissez votre mot de passe", subtitle: "pour continuer vers votre espace", actionLink: "Utiliser une autre méthode" },
   forgotPasswordAlternativeMethods: { title: "Mot de passe oublié ?", label__alternativeMethods: "Ou connectez-vous autrement :", blockButton__resetPassword: "Réinitialiser mon mot de passe" },
   resetPassword: { title: "Nouveau mot de passe", formButtonPrimary: "Enregistrer" },
   emailCode: { title: "Vérifiez votre e-mail", subtitle: "pour continuer vers votre espace", formTitle: "Code de vérification", resendButton: "Renvoyer le code" }
  },
  signUp: {
   start: { title: "Créer mon compte membre", subtitle: "Rejoignez le mouvement Soldats de l'Éternel", actionText: "Déjà un compte ?", actionLink: "Se connecter" },
   emailCode: { title: "Vérifiez votre e-mail", subtitle: "Saisissez le code reçu", formTitle: "Code de vérification", resendButton: "Renvoyer le code" }
  }
 };
 const retour = () => {
  const r = new URL(location.href).searchParams.get("retour");
  return ["/administration", "/mon-espace", "/administration/academy", "/mon-espace/academy", "/mon-espace/enseignants", "/administration/enseignants"].includes(r) ? r : "/portail";
 };
 const aller = (destination) => (window.SDEClerk && window.SDEClerk.aller ? window.SDEClerk.aller : (d) => location.assign(d))(destination);
 const charger = (src, cle) => new Promise((ok, ko) => {
  const s = document.createElement("script");
  s.src = src; s.async = true; s.crossOrigin = "anonymous";
  s.dataset.clerkPublishableKey = cle;
  s.onload = ok; s.onerror = () => ko(new Error("clerk-js"));
  document.head.append(s);
 });

 async function demarrer(config, legacy) {
  const zone = document.createElement("section");
  zone.id = "sde-clerk"; zone.className = "access-card"; zone.setAttribute("aria-labelledby", "sde-clerk-titre");
  zone.innerHTML = '<h2 id="sde-clerk-titre" style="margin:0 0 12px">Connexion sécurisée</h2><div id="sde-clerk-ecran"></div><p class="access-message" id="sde-clerk-message" role="status" aria-live="polite"></p>';
  const carte = document.querySelector(".access-card");
  (carte?.parentElement || document.querySelector("main") || document.body).insertBefore(zone, carte || null);
  const message = zone.querySelector("#sde-clerk-message");
  const dire = (t, ok) => { message.textContent = t; message.dataset.state = ok ? "success" : ""; };
  let replie = null;
  if (carte) {
   if (config.connexionAncienne) {
    // Transition : l'ancien formulaire reste accessible, replié, pour les comptes pas encore passés chez Clerk.
    const details = document.createElement("details");
    details.className = "sde-clerk-ancienne";
    details.innerHTML = "<summary style=\"cursor:pointer;margin:18px 0 10px;color:#edd089;font-weight:700\">Ancienne connexion (matricule et mot de passe)</summary>";
    carte.parentElement.insertBefore(details, carte); details.append(carte); replie = details;
   } else carte.hidden = true;
  }
  try {
   await charger(`https://${config.frontendApi}/npm/@clerk/clerk-js@5/dist/clerk.browser.js`, config.publishableKey);
   await window.Clerk.load({ localization: FR });
  } catch (_) {
   dire("Le nouvel écran de connexion ne s'est pas chargé. " + (config.connexionAncienne ? "Utilisez l'ancienne connexion ci-dessous." : "Vérifiez votre réseau et rechargez la page."));
   if (replie) replie.open = true; else if (legacy && carte) carte.hidden = false;
   return;
  }
  const Clerk = window.Clerk;
  let enCours = false;
  async function echanger(inscription) {
   if (enCours || !Clerk.session) return;
   enCours = true; dire("Vérification de votre compte…");
   try {
    const jeton = await Clerk.session.getToken();
    const r = await fetch("/api/auth/clerk/session", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton, ...(inscription ? { inscription } : {}) }) });
    const res = await r.json().catch(() => ({}));
    if (r.status === 404 && res.code === "aucun_compte") { proposerInscription(res); return; }
    if (!r.ok || res.ok !== true) { dire(res.message || "Connexion impossible. Réessayez."); return; }
    dire(res.nouveau ? "Votre compte membre est créé" + (res.matricule ? " (matricule : " + res.matricule + ")" : "") + ". Ouverture de votre espace…" : "Connexion établie. Ouverture de votre espace…", true);
    // La session SDE (cookie HTTP-only) fait foi : la session Clerk du navigateur est refermée.
    try { await Clerk.signOut(); } catch (_) {}
    const me = await (await fetch("/api/moi", { credentials: "same-origin", cache: "no-store" })).json().catch(() => ({}));
    const destination = res.nouveau ? "/mon-espace" : retour();
    if (destination.startsWith("/administration") && !(me.niveau >= 1)) { aller("/mon-espace"); return; }
    aller(destination);
   } catch (_) { dire("Connexion impossible. Vérifiez votre réseau et réessayez."); }
   finally { enCours = false; }
  }
  function proposerInscription(res) {
   const ecran = zone.querySelector("#sde-clerk-ecran");
   if (!res.inscriptionPossible) {
    dire(res.message || "Aucun compte SDE n'est relié à cette identité.");
    const autre = document.createElement("button"); autre.type = "button"; autre.className = "access-submit"; autre.textContent = "Utiliser un autre compte";
    autre.addEventListener("click", async () => { await Clerk.signOut(); aller(location.pathname + location.search); });
    ecran.replaceChildren(autre); return;
   }
   dire("");
   const f = document.createElement("form");
   f.className = "access-panel"; f.method = "post";
   f.innerHTML = '<p>Votre identité est vérifiée. Il reste à créer votre fiche de membre SDE.</p>'
    + '<label>Téléphone (facultatif)<input name="telephone" type="tel" autocomplete="tel" maxlength="30"></label>'
    + '<label style="display:flex;gap:10px;align-items:flex-start;font-weight:400"><input type="checkbox" name="consentement" required style="width:auto;min-height:auto;margin-top:4px"> J’accepte que mes informations soient utilisées pour la vie du mouvement, selon la <a href="/confidentialite">politique de confidentialité</a>.</label>'
    + '<p class="sde-privacy-note">Vos données restent au mouvement. <a href="/confidentialite">Politique de confidentialité</a></p>'
    + '<button class="access-submit" type="submit">Créer mon compte membre</button>';
   f.addEventListener("submit", (e) => { e.preventDefault(); if (!f.reportValidity()) return; echanger({ consentement: true, telephone: f.elements.telephone.value }); });
   ecran.replaceChildren(f);
  }
  Clerk.addListener(({ session }) => { if (session) echanger(); });
  if (Clerk.session) echanger();
  else Clerk.mountSignIn(zone.querySelector("#sde-clerk-ecran"), { withSignUp: true, routing: "virtual" });
 }
 window.SDEClerk = { demarrer };
 /* Démarrage : le serveur n'ajoute ce script à la page de connexion que si Clerk est activé. */
 const moi = document.currentScript;
 const config = moi && moi.dataset.cle && moi.dataset.fapi ? { publishableKey: moi.dataset.cle, frontendApi: moi.dataset.fapi, connexionAncienne: moi.dataset.ancienne !== "0" } : null;
 if (config) {
  const lancer = () => demarrer(config, config.connexionAncienne);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", lancer, { once: true }); else lancer();
 }
})();
