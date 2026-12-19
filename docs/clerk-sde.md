# Connexion par Clerk — mouvement-sde.org

Ce document décrit le branchement préparé, ce qui reste à régler et l'ordre de mise en route.
**Rien ne change en production tant que les clés Clerk ne sont pas ajoutées** : sans elles,
la connexion actuelle reste la seule. La base de données reste Cloudflare D1.

## 1. Ce qui existe aujourd'hui

- **Connexion maison** (`src/worker.js`) : e-mail **ou matricule** + mot de passe (PBKDF2-SHA256),
  session dans le cookie HTTP-only `sde_s` (30 jours), inscription libre avec matricule à 6 chiffres,
  codes d'activation et mots de passe temporaires remis par l'administration, empreinte digitale (passkeys).
- **Comptes sans e-mail** : clé interne `<matricule>@membre.sde.invalid`, connexion par matricule seul.
- **Données** : Cloudflare D1 `sde-digital` et KV `FICHIERS`. Elles ne bougent pas.

## 2. Ce que fait le branchement

- Clerk vérifie l'identité (mot de passe, e-mail, mot de passe oublié par e-mail, protection contre les robots).
- Après la connexion Clerk, la page envoie le jeton Clerk à `POST /api/auth/clerk/session`.
  Le Worker vérifie la signature (RS256), la durée, l'émetteur et l'origine, retrouve le compte SDE,
  puis ouvre **la même session `sde_s` qu'aujourd'hui**. Rôles, matricules, espaces privés, empreinte : inchangés.
- La session Clerk du navigateur est refermée aussitôt : la session SDE fait foi (déconnexion inchangée).
- Rattachement d'un compte Clerk à un compte SDE, dans cet ordre :
  1. lien déjà enregistré (table `comptes_clerk`, créée automatiquement) ;
  2. `external_id` du compte Clerk = clé du compte SDE (posé par la copie des comptes) ;
  3. adresse e-mail principale **vérifiée par Clerk** = adresse du compte SDE ;
  4. sinon, nouvelle personne : création d'un compte « soldat » avec matricule, après consentement.
  Le nom d'utilisateur Clerk n'est **jamais** utilisé seul : n'importe qui pourrait choisir le matricule d'un autre.
- L'écran Clerk n'est ajouté à `/connexion` que si Clerk est configuré. Pendant la transition, l'ancien
  formulaire reste disponible, replié sous l'écran Clerk, jusqu'à `CONNEXION_CLERK_SEULE = oui`.
- Si l'écran Clerk ne se charge pas (réseau), l'ancien formulaire se déplie.

## 3. Réglages à faire (par Soldat)

### Clerk (tableau de bord Clerk)
1. Créer le compte et l'application « Mouvement SDE », instance **Production**, domaine `mouvement-sde.org`.
2. Ajouter chez Cloudflare (DNS) les enregistrements CNAME demandés par Clerk (`clerk.`, `accounts.`, `clkmail.`…),
   **en « DNS seulement » (nuage gris)**, puis attendre la validation et les certificats.
3. *User & authentication* :
   - **Username : activé**, utilisable pour se connecter (le matricule sert de nom d'utilisateur) ;
   - **Email : activé, facultatif** (les membres sans e-mail n'en ont pas), **vérification obligatoire à l'inscription** ;
   - **Password : activé**. Téléphone/SMS : selon la décision (voir §5).
4. *Allowed origins* : `https://mouvement-sde.org`, `https://app.mouvement-sde.org`.
5. Relever la **Publishable key** (`pk_live_…`) et la **Secret key** (`sk_live_…`).

### Cloudflare (Worker `sde` → Paramètres → Variables et secrets)
Les ajouter **en mode chiffré (« Secret »)** : à chaque fusion, le déploiement automatique efface
les variables en clair ajoutées dans le tableau de bord, mais garde les secrets.
- `CLERK_PUBLISHABLE_KEY` = `pk_live_…`
- `CLERK_SECRET_KEY` = `sk_live_…` (jamais dans le code ni dans une conversation)
- Plus tard : `CONNEXION_CLERK_SEULE` = `oui`

Sécurité : les comptes propriétaire et administrateurs sont retrouvés par leur e-mail vérifié chez Clerk ;
activer la double vérification (MFA) de Clerk pour ces comptes est recommandé.

### GitHub (secrets du dépôt)
- `CLERK_SECRET_KEY`, pour l'action manuelle de copie des comptes.

## 4. Ordre de mise en route

1. Fusionner la demande (aucun effet visible tant que les clés ne sont pas ajoutées).
2. Action GitHub **« Copier les comptes vers Clerk (manuel) »**, étape `essai-a-blanc` : lit D1, n'écrit rien,
   compte les comptes (avec ou sans e-mail, avec ou sans mot de passe) et signale ceux sans moyen de connexion.
   D1 est brièvement mise en attente pendant l'export : la lancer à une heure calme.
3. Étape `copier-un-compte-clerk` avec **un compte d'essai** : vérifier qu'il se connecte chez Clerk avec son mot de passe actuel.
4. Étape `copier-comptes-clerk` (tous les comptes ; ceux déjà présents chez Clerk sont laissés tels quels).
5. Ajouter les clés Clerk dans Cloudflare → l'écran Clerk apparaît sur `/connexion`, l'ancien formulaire reste replié.
6. Quand tout le monde passe par Clerk : `CONNEXION_CLERK_SEULE = oui`.

## 5. Décisions ouvertes

- **Comptes sans e-mail** : connexion Clerk par *matricule + mot de passe* (gratuit, proposé), ou par numéro de téléphone (SMS, souvent payant).
  Sans e-mail, le mot de passe oublié passe toujours par l'administration (réinitialisation dans le tableau de bord Clerk).
- **Mots de passe temporaires** (remis par l'administration, à changer à la 1re connexion) : Clerk ne force pas ce changement.
  Proposé : les copier tels quels et demander aux membres concernés de le changer depuis leur profil Clerk.
- **Comptes en attente d'activation** (sans mot de passe) : créés chez Clerk sans mot de passe ; l'administration leur en donne un.
- **Offre Clerk** : l'offre gratuite couvre largement le nombre de membres actuel ; options payantes (SMS, MFA avancée) à décider.
- **Langue** : l'écran Clerk est traduit en français pour les textes principaux ; quelques messages rares peuvent rester en anglais.

## 6. Points à vérifier en conditions réelles

- Le format d'empreinte `pbkdf2_sha256` accepté par Clerk (sel et empreinte en base64) : à confirmer avec le compte d'essai (étape 3).
- L'affichage de l'écran Clerk sur téléphone, une fois le domaine `clerk.mouvement-sde.org` validé.
