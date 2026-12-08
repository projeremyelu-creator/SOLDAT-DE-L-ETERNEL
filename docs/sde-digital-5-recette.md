# SDE DIGITAL 5.0 · Premium Experience

Base auditée : main à 60103c4. Les prototypes V1/V2 donnent l'architecture et les interactions de référence. Les planches originales et les illustrations du dépôt priment sur les monogrammes provisoires et les arrière-plans fictifs des prototypes. L'implantation n'embarque ni les pages de démonstration, ni leurs données, ni leurs modales simulées.

| Axe | Entrées réelles | Implantation |
| --- | --- | --- |
| Citadelle Céleste | `/`, `/calendrier`, `/contact#rejoindre` | Image originale et TPA préservés. Accès direct à l'adhésion, filtres et destinations réelles de l'agenda. |
| Command Center | `/administration`, `/mon-espace` | Coque native, mesures et agenda issus du serveur, boutons reliés au routeur existant, cartes informatives non focalisables. Aucun nouveau droit. |
| Soldiers Academy | `/academy`, `/academy-programme-24`, `/mon-espace/academy` | Recherche accent-indifférente combinée aux niveaux, annonce du résultat, 24 cours réels et accès pédagogique inchangés. |
| Temple Vivant | `/priere` | Illustration originale, accès directs tactiles, parcours anonyme et accompagnement distincts. |
| Design System | Public et privé | Palette V2, taille des cibles, focus visible, grille adaptative, réduction du mouvement. La feuille de compilation injecte les tokens une seule fois dans la dernière couche existante. |

## Contrats à préserver

- Le Worker reste seul responsable des accès. Le schéma D1, les rôles, les comptes, le stockage, les API et la configuration Cloudflare de production ne sont pas modifiés.
- Le plan original Citadelle, Command Center et Temple Vivant et le logo officiel restent aux mêmes emplacements. Aucun média des prototypes ne remplace les fichiers officiels.
- Le résultat visuel doit être comparé aux planches sur les trois catégories d'écran. Les métriques fictives ne sont jamais reproduites au pixel près avec des données réelles.
- La fusion de ce dépôt entraîne son déploiement de production. Ne pas fusionner sur la seule base d'une compilation verte.

## Recette

1. Compiler via `npm run build:experience` puis lancer `npm test`.
2. Avec Playwright disponible, exécuter `node scripts/recette-sde-digital-5.mjs`. Renseigner `SDE_CHROME_EXECUTABLE` si Chromium est installé séparément. Le navigateur utilise le Worker compilé, SQLite en mémoire et des comptes jetables. Les sorties réseau réelles sont bloquées. Le rapport et les captures sont placés dans `test/captures/sde-digital-5`.
3. En préproduction hébergée, utiliser uniquement des liaisons D1/KV de recette et des comptes dédiés, sans recopier de dossiers de production. Vérifier l'identité de la révision, les affiliations et les accès anonymes/membre/direction, les formulaires sur données fictives, les validations Academy, le retrait des droits, puis comparer les captures aux références. Une recette locale ou CI ne remplace pas ce contrôle hébergé.
4. Si la recette est validée, fusionner, surveiller le workflow Cloudflare, vérifier la révision publiée sur les deux domaines et refaire la recette en lecture seule. En cas de régression, restaurer la révision précédente sans opération sur les données.
