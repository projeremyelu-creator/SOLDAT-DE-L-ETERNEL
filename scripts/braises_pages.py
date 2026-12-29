#!/usr/bin/env python3
"""Génère les pages publiques « Le champ de braises » du site mouvement-sde.org.

Une seule source pour l'en-tête, le pied de page, la barre mobile et le dialogue
d'inscription : chaque page ne décrit que son contenu propre.

    python3 scripts/braises_pages.py

Les fichiers produits (public/vitrine/*.html) sont versionnés dans le dépôt.
"""
from pathlib import Path
import json
import re

RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / "public" / "vitrine"
SITE = "https://mouvement-sde.org"
V = "braises-1"
EMAIL = "infosoldat@gmail.com"
TEL_AFFICHE = "+225 07 78 68 95 73"
TEL_LIEN = "+2250778689573"
WA = "https://wa.me/2250778689573"
WA_CHAINE = "https://whatsapp.com/channel/0029Vb7BYdL3WHTVwJ0bwC0G"
WA_GROUPE = "https://chat.whatsapp.com/EoI9QvyDSqHGTfJzpa1rJT"
TIKTOK = "https://www.tiktok.com/@mouvement.sde"
FACEBOOK = "https://www.facebook.com/share/1GkJmWSyqj/"
ADRESSE = "Cocody Deux-Plateaux, Abidjan, Côte d'Ivoire"

NAV = [
    ("/mouvement", "Le mouvement"),
    ("/programmes", "Programmes"),
    ("/academy", "Formation"),
    ("/missions", "Missions"),
    ("/rejoindre", "Rejoindre"),
    ("/contact", "Contact"),
]

ICONES = {
    "accueil": '<path d="M3 10.5 12 3l9 7.5V21h-6.5v-6.5h-5V21H3z"/>',
    "agenda": '<path d="M4 5.5h16V21H4zM4 10h16M8.5 3v4M15.5 3v4"/>',
    "rejoindre": '<path d="M10 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8M3 21v-1.5a7 7 0 0 1 11.5-5.4M18.5 14v7M15 17.5h7"/>',
    "menu": '<path d="M4 7h16M4 12h16M4 17h16"/>',
    "soutenir": '<path d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.5a5.5 5.5 0 0 0 0-7.8Z"/>',
    "whatsapp": '<path d="M20 11.6a8.3 8.3 0 0 1-12.4 7.2L3.5 20l1.3-3.9A8.3 8.3 0 1 1 20 11.6z"/><path d="M9 8.4c.2-.5.5-.6.8-.6h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.5.9 1.3 1.7 2.3 2.2.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.2.4.4 0 .5-.1 1.1-.5 1.4-.5.4-1.3.7-2.3.4-1.3-.4-2.6-1.2-3.7-2.4-1-1.1-1.6-2.3-1.8-3.2-.2-.9 0-1.6.4-1.9z"/>',
}


def icone(nom, classe=""):
    return (f'<svg class="{classe}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">{ICONES[nom]}</svg>')


def tete(p):
    url = SITE + p["chemin"]
    image = SITE + p.get("og", "/vitrine/photos/hero-sde-1280.jpg")
    ld = [{
        "@context": "https://schema.org", "@type": "WebPage", "name": p["titre"], "url": url,
        "description": p["description"], "inLanguage": "fr",
        "isPartOf": {"@type": "WebSite", "name": "Mouvement SDE", "url": SITE},
    }]
    if p["chemin"] == "/":
        ld.append({
            "@context": "https://schema.org", "@type": "Organization",
            "name": "Mouvement Prophético-Apostolique Soldats de l'Éternel", "alternateName": "Mouvement SDE",
            "url": SITE, "logo": SITE + "/vitrine/logo-sde.png",
            "founder": [{"@type": "Person", "name": "Jérémy Octave GLAZAÏ"}, {"@type": "Person", "name": "Amy Berté GLAZAÏ"}],
            "foundingDate": "2014",
            "address": {"@type": "PostalAddress", "addressLocality": "Abidjan", "addressRegion": "Cocody Deux-Plateaux", "addressCountry": "CI"},
            "contactPoint": {"@type": "ContactPoint", "telephone": TEL_LIEN, "email": EMAIL, "contactType": "customer service", "availableLanguage": "French"},
            "sameAs": [TIKTOK, FACEBOOK, WA_CHAINE],
        })
    return f"""<!doctype html>
<html lang="fr" dir="ltr" data-sde-braises="1">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{p["titre"]}</title>
<meta name="description" content="{p["description"]}">
<meta name="theme-color" content="#1e1330">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Mouvement SDE">
<meta property="og:locale" content="fr_CI">
<meta property="og:title" content="{p["titre"]}">
<meta property="og:description" content="{p["description"]}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{p["titre"]}">
<meta name="twitter:description" content="{p["description"]}">
<meta name="twitter:image" content="{image}">
<link rel="icon" href="{p.get("icone", "/icone-192.png")}" type="image/png">
<link rel="apple-touch-icon" href="/icone-512.png">
<link rel="manifest" href="/vitrine/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Source+Sans+3:wght@400;600;700&display=swap">
<link rel="stylesheet" href="/vitrine/braises/braises.css?v={V}">
<script id="sde-webpage-jsonld" type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@graph": ld}, ensure_ascii=False)}</script>
<script defer src="/vitrine/braises/braises.js?v={V}"></script>
<script defer src="/vitrine/pwa-public.js?v={V}"></script>
{p.get("tete_extra", "")}</head>"""


def jsonld_evenements():
    """Données structurées Event des rassemblements à venir (source : braises/evenements.json)."""
    d = json.loads((SORTIE / "braises" / "evenements.json").read_text(encoding="utf-8"))
    graphe = []
    for e in d["evenements"]:
        ev = {"@type": "Event", "name": e["titre"], "startDate": e["debut"], "endDate": e.get("fin", e["debut"]),
              "eventStatus": "https://schema.org/EventScheduled", "description": e.get("resume", ""),
              "image": SITE + e.get("image", "/vitrine/logo-sde.png"), "url": SITE + e.get("page", "/programmes"),
              "isAccessibleForFree": True,
              "organizer": {"@type": "Organization", "name": "Mouvement SDE", "url": SITE}}
        if e.get("enLigne"):
            ev["eventAttendanceMode"] = "https://schema.org/OnlineEventAttendanceMode"
            ev["location"] = {"@type": "VirtualLocation", "url": SITE + e.get("page", "/programmes")}
        else:
            ev["eventAttendanceMode"] = "https://schema.org/OfflineEventAttendanceMode"
            ev["location"] = {"@type": "Place", "name": e.get("lieu", "Abidjan"), "address": {"@type": "PostalAddress", "addressLocality": "Abidjan", "addressCountry": "CI"}}
        graphe.append(ev)
    return '<script id="sde-jsonld-2026" type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": graphe}, ensure_ascii=False) + "</script>\n"


def entete(p):
    liens = "".join(f'<a href="{h}">{t}</a>' for h, t in NAV)
    liens_tiroir = "".join(f'<a href="{h}">{t}</a>' for h, t in [("/", "Accueil"), ("/soutenir", "Soutenir")] + NAV)
    return f"""<body class="b-page">
<a class="b-evitement" href="#contenu">Aller au contenu</a>
<div class="b-banniere" id="site-banniere-slot"></div>
<header class="b-entete">
 <div class="b-conteneur">
  <a class="b-logo" href="/" aria-label="Mouvement SDE, accueil"><img src="/vitrine/logo-96.webp" alt="" width="40" height="40"><span>Mouvement SDE<small>Soldats de l'Éternel</small></span></a>
  <nav class="b-nav" aria-label="Navigation principale" data-b-nav>{liens}</nav>
  <div class="b-entete-actions">
   <a class="b-lien-espace" href="/portail">Mon espace</a>
   <a class="b-btn b-btn--principal" href="/soutenir">Soutenir</a>
   <button class="b-menu-bouton" id="b-menu-bouton" type="button" aria-expanded="false" aria-controls="b-tiroir">{icone("menu")}Menu</button>
  </div>
 </div>
</header>
<div class="b-tiroir" id="b-tiroir" role="dialog" aria-modal="true" aria-label="Menu du site" hidden>
 <div class="b-tiroir-fond" data-b-fermer-menu></div>
 <div class="b-tiroir-panneau">
  <div class="b-tiroir-haut"><span class="b-logo"><img src="/vitrine/logo-96.webp" alt="" width="40" height="40"><span>Menu</span></span><button class="b-tiroir-fermer" type="button" data-b-fermer-menu>Fermer</button></div>
  <nav aria-label="Menu principal" data-b-nav>{liens_tiroir}</nav>
  <div class="b-tiroir-secondaire sde-shell-quick">
   <a href="/rubriques">Toutes les rubriques</a><a href="/soldiers-tv">Soldiers TV</a><a href="{WA}">WhatsApp du secrétariat</a><a href="/aleph-12">Alpha 12 · Jeûne et prière</a><a href="/album-infire">IN FIRE · Albums</a><a href="/academy">Soldiers Academy</a>
   <a href="/priere">Confier une prière</a><a href="/enseignements">Enseignements</a><a href="/mediatheque">Médiathèque</a><a href="/soldier-quest">Parcours d'engagement (Soldier Quest)</a><a href="/missions">Projets du mouvement</a><a href="/missions-humanitaires">Actions humanitaires</a><a href="/gouvernance">Gouvernance</a><a href="/transparence">Transparence</a>
  </div>
  <div class="b-actions"><a class="b-btn b-btn--principal" href="/soutenir">Soutenir le mouvement</a><a class="b-btn b-btn--secondaire" href="/portail">Mon espace membre</a></div>
 </div>
</div>
<main id="contenu">"""


def pied(p):
    return f"""</main>
<footer class="b-pied" aria-labelledby="pied-titre">
 <div class="b-conteneur">
  <h2 id="pied-titre" class="b-sr">Informations sur le Mouvement SDE</h2>
  <div class="b-pied-grille">
   <div class="b-pied-marque">
    <a class="b-logo" href="/"><img src="/vitrine/logo-96.webp" alt="" width="40" height="40" loading="lazy"><span>Mouvement SDE<small>Soldats de l'Éternel</small></span></a>
    <p>Mouvement prophético-apostolique interconfessionnel, né à Abidjan, présent dans six pays.</p>
    <p class="b-pied-verset">« Esprit, viens des quatre vents, souffle sur ces morts, et qu'ils revivent ! » — Ézéchiel 37:9</p>
   </div>
   <div>
    <h2>Le site</h2>
    <ul><li><a href="/mouvement">Le mouvement</a></li><li><a href="/programmes">Programmes et agenda</a></li><li><a href="/rejoindre">Rejoindre le mouvement</a></li><li><a href="/soldiers-tv">Soldiers TV</a></li><li><a href="/soutenir">Soutenir</a></li><li><a href="/rechercher">Rechercher</a></li></ul>
   </div>
   <div>
    <h2>Nous joindre</h2>
    <ul>
     <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
     <li><a href="tel:{TEL_LIEN}">{TEL_AFFICHE}</a></li>
     <li><a href="{WA}" target="_blank" rel="noopener noreferrer">WhatsApp du secrétariat</a></li>
     <li><a href="{WA_CHAINE}" target="_blank" rel="noopener noreferrer">Chaîne WhatsApp</a></li>
     <li><a href="{TIKTOK}" target="_blank" rel="noopener noreferrer">TikTok @mouvement.sde</a></li>
     <li><a href="{FACEBOOK}" target="_blank" rel="noopener noreferrer">Facebook</a></li>
    </ul>
   </div>
   <form class="b-newsletter" method="post" data-b-newsletter novalidate>
    <h2>Lettre d'information</h2>
    <label for="pied-email">Votre adresse e-mail</label>
    <div class="b-newsletter-ligne"><input id="pied-email" type="email" name="email" autocomplete="email" inputmode="email"><button class="b-btn b-btn--principal" type="submit">S'inscrire</button></div>
    <p class="sde-privacy-note">Une lettre par mois au plus. Votre adresse sert uniquement à l'envoyer ; désinscription en un clic. <a href="/confidentialite">Confidentialité</a>.</p>
    <p class="b-message-form" data-b-message role="status" aria-live="polite"></p>
   </form>
  </div>
  <div class="b-pied-bas">
   <span>© 2026 Mouvement Prophético-Apostolique Soldats de l'Éternel</span>
   <nav aria-label="Informations légales"><a href="/confidentialite">Confidentialité</a><a href="/transparence">Transparence</a><a href="/gouvernance">Éthique et signalement</a></nav>
   <button class="b-pied-pause" type="button" data-b-pause aria-pressed="false">Mettre les animations en pause</button>
  </div>
 </div>
</footer>
<a class="b-wa-flottant" href="{WA}" target="_blank" rel="noopener noreferrer">{icone("whatsapp")}Écrire sur WhatsApp</a>
<nav class="b-barre-bas" aria-label="Navigation rapide" data-b-nav>
 <a href="/">{icone("accueil")}Accueil</a>
 <a href="/programmes">{icone("agenda")}Agenda</a>
 <a href="/rejoindre">{icone("rejoindre")}Rejoindre</a>
 <a href="/soutenir">{icone("soutenir")}Soutenir</a>
 <button type="button" class="b-barre-plus" data-b-ouvrir-menu aria-controls="b-tiroir" aria-expanded="false">{icone("menu")}Plus</button>
</nav>
{DIALOGUE if p.get("dialogue") else ""}{p.get("pied_extra", "")}</body>
</html>
"""


DIALOGUE = f"""<dialog class="b-dialogue" id="b-dialogue-participer" aria-labelledby="b-dlg-titre" data-surface="cendre">
 <div class="b-dialogue-corps">
  <div class="b-dialogue-haut"><div><span class="b-surtitre b-garde">Inscription gratuite</span><h2 id="b-dlg-titre" data-b-dlg-titre>Prochain rassemblement</h2><p class="b-aide" data-b-dlg-quand></p></div><button class="b-dialogue-fermer" type="button" data-b-fermer-dialogue aria-label="Fermer">×</button></div>
  <form class="b-form" method="post" novalidate>
   <div class="b-champ"><label for="p-nom">Prénom et nom</label><input id="p-nom" name="nom" autocomplete="name" aria-describedby="p-nom-erreur" required><p class="b-erreur-champ" id="p-nom-erreur"></p></div>
   <div class="b-champ"><label for="p-tel">Numéro WhatsApp</label><input id="p-tel" name="tel" type="tel" autocomplete="tel" inputmode="tel" value="+225 " aria-describedby="p-tel-aide p-tel-erreur" required><p class="b-aide" id="p-tel-aide">Exemple : +225 07 78 68 95 73. Les rappels vous parviennent sur WhatsApp.</p><p class="b-erreur-champ" id="p-tel-erreur"></p></div>
   <div class="b-champ"><label for="p-ville">Ville ou commune <span class="b-obligatoire">(facultatif)</span></label><input id="p-ville" name="ville" autocomplete="address-level2" aria-describedby="p-ville-aide"><p class="b-aide" id="p-ville-aide">Exemple : Yopougon, Tunis, Rome.</p></div>
   <div class="b-piege" aria-hidden="true"><label for="p-site">Ne pas remplir</label><input id="p-site" name="site" tabindex="-1" autocomplete="off"></div>
   <p class="b-aide sde-privacy-note">Vos informations servent uniquement à vous inscrire et à vous envoyer les rappels. <a href="/confidentialite">Confidentialité</a>.</p>
   <button class="b-btn b-btn--principal" type="submit">Je participe</button>
   <p class="b-message-form" data-b-message role="status" aria-live="polite"></p>
  </form>
  <div class="b-confirmation" data-b-confirmation hidden>
   <h3>C'est noté, <span data-b-conf-nom></span>.</h3>
   <p data-b-conf-infos></p>
   <div class="b-actions" data-b-conf-actions></div>
   <p data-b-conf-ref></p>
   <button class="b-btn b-btn--secondaire" type="button" data-b-fermer-dialogue>Fermer</button>
  </div>
 </div>
</dialog>
"""


def bandeau():
    return """<section class="b-bandeau" data-b-bandeau aria-labelledby="bandeau-titre" hidden>
 <div class="b-conteneur">
  <span class="b-bandeau-etiquette">Prochain rassemblement</span>
  <div><h2 id="bandeau-titre" data-b-bandeau-titre></h2><p data-b-bandeau-quand></p></div>
  <div class="b-decompte" data-b-decompte role="timer"></div>
  <a class="b-btn b-btn--principal" href="/programmes#agenda" data-b-participer>Je participe</a>
 </div>
</section>"""


def heros_page(surtitre, titre, phrase, ariane, logo=None):
    image = (f'<img class="b-heros-logo" src="{logo[0]}" alt="{logo[1]}" width="256" height="256">\n   ' if logo else "")
    fil = "".join(f'<li><a href="{h}">{t}</a></li>' for h, t in ariane[:-1])
    return f"""<section class="b-heros b-heros--page" data-surface="nuit" aria-labelledby="titre-page">
 <div class="b-heros-fond"></div><div class="b-braises-fixe"></div><canvas class="b-braises" aria-hidden="true"></canvas>
 <div class="b-conteneur">
  <nav class="b-ariane" aria-label="Fil d'Ariane"><ol>{fil}<li><span aria-current="page">{ariane[-1][1]}</span></li></ol></nav>
  <div class="b-heros-contenu">
   <span class="b-surtitre">{surtitre}</span>
   {image}<h1 class="b-h1" id="titre-page">{titre}</h1>
   <p class="b-heros-phrase">{phrase}</p>
  </div>
 </div>
</section>"""


def suite(titre, texte, actions):
    boutons = "".join(f'<a class="b-btn {c}" href="{h}">{t}</a>' for h, t, c in actions)
    return f"""<section class="b-suite" data-surface="violet" aria-labelledby="suite-titre">
 <div class="b-conteneur"><h2 class="b-h2" id="suite-titre">{titre}</h2><p class="b-chapeau" style="margin:16px auto 0">{texte}</p><div class="b-actions">{boutons}</div></div>
</section>"""


POLES = [
    ("pole-reveil", "1", "REV", "Réveil et Évangélisation", "Prière, intercession, annonce de l'Évangile et missions."),
    ("pole-social", "2", "ISH", "Impact Social et Humanitaire", "Solidarité et accompagnement des personnes vulnérables."),
    ("pole-logistique", "3", "LO", "Logistique et Organisation", "Préparation des activités, coordination et accueil."),
    ("pole-medias", "4", "CMR", "Communication, Médias et Relations Extérieures", "Supports, réseaux, médias et relations du mouvement."),
    ("pole-formation", "5", "FDE", "Formation, Développement et Entrepreneuriat", "Formation biblique, caractère et préparation au service."),
]


def grille_poles(niveau="h3"):
    cartes = "".join(
        f'<a class="b-pole" href="/{slug}" data-pole="{n}"><img src="/vitrine/illus/pole-{n}.webp" alt="" width="64" height="64" loading="lazy">'
        f'<small>Pôle {n} · {code}</small><b>{nom}</b><span>{desc}</span></a>' for slug, n, code, nom, desc in POLES)
    return f'<div class="b-grille b-grille--5">{cartes}</div>'


# ---------------------------------------------------------------------------
# Page d'accueil
# ---------------------------------------------------------------------------
ACCUEIL = {
    "fichier": "portail.html", "chemin": "/", "dialogue": True, "evenements": True,
    "titre": "Un réveil se lève | Soldats de l'Éternel (SDE)",
    "description": "Mouvement prophético-apostolique interconfessionnel né à Abidjan sur Ézéchiel 37 : rassembler, former, réveiller et envoyer une génération dans six pays.",
    "corps": f"""
<section class="b-heros" data-surface="nuit" aria-labelledby="titre-accueil">
 <div class="b-heros-fond"></div><div class="b-braises-fixe"></div><canvas class="b-braises" aria-hidden="true"></canvas>
 <div class="b-conteneur">
  <div class="b-heros-contenu">
   <img class="b-heros-logo" src="/vitrine/logo-sde.webp" alt="" width="88" height="88" fetchpriority="high">
   <span class="b-surtitre b-garde">Mouvement SDE · Ézéchiel 37</span>
   <h1 class="b-h1" id="titre-accueil">Un réveil se lève. <em>Levez-vous avec lui.</em></h1>
   <p class="b-heros-phrase">Les Soldats de l'Éternel : un mouvement interconfessionnel né à Abidjan, présent dans six pays, pour rassembler, former, réveiller et envoyer une génération.</p>
   <div class="b-actions"><a class="b-btn b-btn--principal" href="/rejoindre">Devenir aspirant</a><a class="b-btn b-btn--secondaire" href="#rassemblements">Prochain rassemblement</a></div>
   <p class="b-heros-verset">« Esprit, viens des quatre vents, souffle sur ces morts, et qu'ils revivent ! »<b>Ézéchiel 37:9</b></p>
  </div>
 </div>
</section>
{bandeau()}
<section class="b-section" id="vision" data-surface="cendre" aria-labelledby="titre-vision">
 <div class="b-conteneur b-vision">
  <div class="b-revele">
   <span class="b-surtitre">La vision</span>
   <h2 class="b-h2" id="titre-vision">Des ossements desséchés qui se lèvent en armée.</h2>
   <div class="b-texte" style="margin-top:24px">
    <p class="b-chapeau">En 2014, la vision d'Ézéchiel 37 devient un appel : là où tout semble sans vie, l'Esprit de Dieu souffle, et un peuple se tient debout.</p>
    <p>SDE rassemble des croyants de différentes Églises et dénominations. Ce n'est pas une église : c'est une plateforme au service du Corps de Christ, enracinée dans la Parole, la prière et le service.</p>
   </div>
   <blockquote class="b-verset" style="margin:32px 0 0">« Et ils reprirent vie, et ils se tinrent sur leurs pieds : c'était une armée nombreuse, très nombreuse. »<cite>Ézéchiel 37:10</cite></blockquote>
  </div>
  <div class="b-revele">
   <ol class="b-verbes">
    <li><div><b>Rassembler et Unir</b><span>Unir des croyants de toutes les Églises autour de Jésus-Christ.</span></div></li>
    <li><div><b>Former</b><span>Enraciner des disciples dans la Parole avec Soldiers Academy et la Love School.</span></div></li>
    <li><div><b>Réveiller</b><span>Ranimer la flamme de l'Esprit par la prière et l'intercession.</span></div></li>
    <li><div><b>Restaurer</b><span>Guérir, relever et rétablir les personnes et les familles.</span></div></li>
    <li><div><b>Équiper</b><span>Armer chaque soldat pour le combat spirituel et le service.</span></div></li>
    <li><div><b>Envoyer</b><span>Servir les familles, les villes et les nations par l'Évangile et l'amour.</span></div></li>
   </ol>
   <p class="b-mention">Un mouvement, pas une église : vous gardez votre assemblée locale.</p>
   <p style="margin-top:24px"><a class="b-lien-fleche" href="/mouvement">Lire toute la vision</a></p>
  </div>
 </div>
</section>
<section class="b-section" id="visages" data-surface="nuit" aria-labelledby="titre-visages">
 <div class="b-conteneur">
  <div class="b-entete-section b-revele"><span class="b-surtitre">Les visages</span><h2 class="b-h2" id="titre-visages">La foi devient présence.</h2><p class="b-chapeau">Prière, louange, imposition des mains, dons aux familles : le mouvement se vit d'abord avec des personnes.</p></div>
  <div class="b-mosaique b-revele">
   <figure class="b-grand"><img src="/vitrine/photos/hero-sde-1280.webp" alt="Les soldats du mouvement réunis devant l'estrade aux couleurs bleu et or" width="1280" height="853" loading="lazy"><figcaption>La famille SDE réunie à Abidjan</figcaption></figure>
   <figure class="b-haut"><img src="/vitrine/photos/intercession.jpg" alt="Une servante en prière, les yeux fermés" width="600" height="900" loading="lazy"><figcaption>Intercession</figcaption></figure>
   <figure><img src="/vitrine/photos/imposition.jpg" alt="Imposition des mains pendant un culte" width="900" height="600" loading="lazy"><figcaption>Imposition des mains</figcaption></figure>
   <figure><img src="/vitrine/photos/chorale.jpg" alt="Les chantres du mouvement en tenue blanche et orange" width="900" height="599" loading="lazy"><figcaption>Soldiers Voice</figcaption></figure>
   <figure><img src="/vitrine/photos/orphelinat.jpg" alt="Remise de dons aux enfants d'un orphelinat de Daloa" width="729" height="900" loading="lazy"><figcaption>Orphelinat de Daloa</figcaption></figure>
   <figure class="b-large"><img src="/vitrine/photos/veuves.jpg" alt="Les veuves d'Abidjan reçoivent des vivres" width="900" height="543" loading="lazy"><figcaption>Veuves d'Abidjan</figcaption></figure>
   <figure><img src="/vitrine/photos/communion.jpg" alt="Repas fraternel entre membres du mouvement" width="900" height="600" loading="lazy"><figcaption>Holy Brunch</figcaption></figure>
  </div>
  <div class="b-preuves b-revele">
   <div class="b-preuve"><b>25+</b><span>orphelins de Daloa soutenus par des dons</span></div>
   <div class="b-preuve"><b>10+</b><span>veuves d'Abidjan accompagnées</span></div>
   <div class="b-preuve"><b>6</b><span>pays : Côte d'Ivoire, Tunisie, Burkina Faso, Italie, Canada, États-Unis</span></div>
  </div>
 </div>
</section>
<section class="b-section" id="leaders" data-surface="cendre" aria-labelledby="titre-leaders">
 <div class="b-conteneur">
  <div class="b-entete-section b-revele"><span class="b-surtitre">Les leaders</span><h2 class="b-h2" id="titre-leaders">Un même appel, une même vision.</h2></div>
  <div class="b-leaders">
   <article class="b-leader b-revele"><img src="/vitrine/photos/jeremy-glazai.jpg" alt="Portrait de Jérémy l'Élu" width="192" height="192" loading="lazy"><div><h3>Jérémy l'Élu</h3><p class="b-meta">Serviteur de DIEU · Cofondateur et leader</p><p>Enseignant de la Parole, auteur et conférencier, il porte la direction spirituelle du mouvement et l'un des messages de la conférence IN FIRE.</p></div></article>
   <article class="b-leader b-revele"><img src="/vitrine/photos/amy-glazai.jpg" alt="Portrait d'Amy Berté GLAZAÏ" width="192" height="192" loading="lazy"><div><h3>Amy Berté GLAZAÏ</h3><p class="b-meta">Servante de DIEU · Cofondatrice et co-leader</p><p>Co-visionnaire du mouvement, elle conduit l'œuvre aux côtés de son époux et veille sur la coordination de la mission dans les nations.</p></div></article>
  </div>
  <p style="margin-top:32px"><a class="b-lien-fleche" href="/mouvement#leaders">Découvrir leur parcours</a></p>
 </div>
</section>
<section class="b-section" id="rassemblements" data-surface="nuit" aria-labelledby="titre-rassemblements">
 <div class="b-conteneur">
  <div class="b-entete-section b-revele"><span class="b-surtitre">Les rassemblements</span><h2 class="b-h2" id="titre-rassemblements">Des rendez-vous pour rallumer le feu.</h2><p class="b-chapeau">En ligne ou à Abidjan, chaque rassemblement est ouvert à tous, gratuitement.</p></div>
  <div class="b-grille b-grille--3">
   <article class="b-carte b-revele"><img class="b-carte-image" src="/vitrine/infire-2026/affiche-officielle.webp" alt="Affiche officielle d'IN FIRE 2026" width="640" height="400" loading="lazy"><div class="b-carte-corps"><p class="b-meta">Conférence internationale · chaque année</p><h3>IN FIRE</h3><p>Le grand rassemblement annuel pour le réveil spirituel des nations. Dernière édition : 31 octobre 2026, Église MADEG, Cocody.</p><a class="b-lien-fleche" href="/album-infire">Revivre IN FIRE</a></div></article>
   <article class="b-carte b-revele"><img class="b-carte-image" src="/vitrine/illus/tpa-2026-mobile.webp" srcset="/vitrine/illus/tpa-2026-mobile.webp 480w, /vitrine/illus/tpa-2026.webp 900w" sizes="(max-width: 899px) 92vw, 380px" alt="Affiche de la Traversée Prophétique Annuelle 2026" width="640" height="400" loading="lazy" decoding="async"><div class="b-carte-corps"><p class="b-meta" data-b-prochaine="tpa">Dernière édition : <time datetime="2026-12-18T20:00:00+00:00">18 décembre 2026</time> · en ligne</p><h3>Traversée Prophétique Annuelle (TPA)</h3><p>Une nuit de prière et de consécration pour passer d'une année à l'autre dans la foi.</p><a class="b-lien-fleche" href="/programmes#tpa-2026">Voir la fiche</a></div></article>
   <article class="b-carte b-revele"><img class="b-carte-image b-alpha-card-logo" src="/vitrine/photos/alpha-12-logo-2027.webp" alt="Logo officiel ALPHA 12" width="768" height="768" loading="lazy"><div class="b-carte-corps"><p class="b-meta" data-b-prochaine="alpha-12"><time datetime="2027-01-04">Du 4 au 15 janvier 2027</time></p><h3>Alpha 12 et Oméga 12</h3><p>Douze jours de jeûne et de prière pour ouvrir l'année, et douze pour la fermer.</p><a class="b-lien-fleche" href="/aleph-12">Livret et horaires</a></div></article>
  </div>
  <p style="margin-top:32px"><a class="b-btn b-btn--secondaire" href="/programmes#agenda">Tout l'agenda</a></p>
 </div>
</section>
<section class="b-section" id="poles" data-surface="cendre" aria-labelledby="titre-poles">
 <div class="b-conteneur">
  <div class="b-entete-section b-revele"><span class="b-surtitre">Les cinq pôles</span><h2 class="b-h2" id="titre-poles">Chaque soldat trouve sa place.</h2><p class="b-chapeau">Le mouvement s'organise en cinq pôles. Chacun accueille vos dons, vos talents et votre temps.</p></div>
  {grille_poles()}
 </div>
</section>
<section class="b-section" id="engagement" data-surface="nuit" aria-labelledby="titre-engagement">
 <div class="b-conteneur">
  <div class="b-entete-section b-entete-section--centre b-revele"><span class="b-surtitre">Votre place</span><h2 class="b-h2" id="titre-engagement">Rejoindre, prier, soutenir.</h2></div>
  <div class="b-portes">
   <div class="b-porte b-revele"><h3>Rejoindre le mouvement</h3><p>Devenez Soldat de l'Éternel et servez dans un pôle, sans quitter votre assemblée locale.</p><a class="b-btn b-btn--principal" href="/rejoindre">Rejoindre le mouvement</a></div>
   <div class="b-porte b-revele"><h3>Prier avec nous</h3><p>Confiez un sujet de prière ou rejoignez la chaîne d'intercession du mouvement.</p><a class="b-btn b-btn--secondaire" href="/priere">Rejoindre la chaîne de prière</a><a class="b-lien-fleche" href="/temoignages">Lire les témoignages</a></div>
   <div class="b-porte b-revele"><h3>Soutenir la mission</h3><p>IN FIRE, missions humanitaires, Soldiers Academy : recevez les modalités de soutien sur WhatsApp.</p><a class="b-btn b-btn--secondaire" href="/soutenir">Soutenir le mouvement</a></div>
  </div>
 </div>
</section>""",
}

# ---------------------------------------------------------------------------
# Le mouvement
# ---------------------------------------------------------------------------
MOUVEMENT = {
    "fichier": "mouvement.html", "chemin": "/mouvement",
    "pied_extra": f'<script defer src="/vitrine/organigramme-interactif.js?v={V}"></script>\n',
    "titre": "Le mouvement : vision et leaders | Soldats de l'Éternel (SDE)",
    "description": "Vision d'Ézéchiel 37, histoire depuis 2014, leaders, cinq pôles et six points SDE dans le monde : découvrez le Mouvement des Soldats de l'Éternel.",
    "corps": heros_page("Le mouvement", "Un mouvement. Une vision. Une mission.",
                        "Mouvement chrétien prophético-apostolique interconfessionnel, fondé à Abidjan, au service du réveil spirituel des nations.",
                        [("/", "Accueil"), ("/mouvement", "Le mouvement")]) + f"""
<section class="b-section" id="identite" data-surface="cendre" aria-labelledby="titre-identite">
 <div class="b-conteneur b-deux-colonnes">
  <div class="b-revele"><span class="b-surtitre">Notre identité</span><h2 class="b-h2" id="titre-identite">Une plateforme au service du Corps de Christ.</h2></div>
  <div class="b-texte b-revele">
   <p class="b-chapeau">SDE rassemble des croyants de différentes Églises et dénominations. Ce n'est pas une église : chacun garde son assemblée locale.</p>
   <p><strong>Notre vision.</strong> Voir se lever une génération de soldats, hommes et femmes enracinés dans la Parole, engagés dans la prière et le service, et envoyés pour impacter les nations par l'Évangile et l'amour.</p>
   <p><strong>Notre mission.</strong> Rassembler et unir, former, réveiller, restaurer, équiper et envoyer des hommes et des femmes pour l'accomplissement du dessein éternel de Dieu dans les familles, les villes et les nations.</p>
  </div>
 </div>
</section>
<section class="b-section" id="film" data-surface="nuit" aria-labelledby="titre-film">
 <div class="b-conteneur b-deux-colonnes">
  <div class="b-revele"><h2 class="b-h2" id="titre-film">Le mouvement en deux minutes</h2><p class="b-chapeau" style="margin-top:16px">Le Soldat intégral, les pôles, le leadership et les soldats engagés : le film de présentation officiel.</p></div>
  <figure class="b-lecteur" style="margin:0">
   <video controls preload="none" playsinline poster="/vitrine/media/presentation-sde-affiche.webp" width="1280" height="720" aria-describedby="film-description"><source src="/vitrine/media/presentation-sde.mp4" type="video/mp4">Votre navigateur ne lit pas cette vidéo. <a href="/vitrine/media/presentation-sde.mp4">Télécharger le film (MP4)</a>.</video>
   <figcaption id="film-description"><p>Film de présentation du Mouvement SDE (2 min 04) : le Soldat intégral — spirituellement fort, missionnellement engagé, humainement équilibré, socialement utile, professionnellement compétent — puis les responsables et les groupes de soldats. La vidéo démarre uniquement à votre demande.</p></figcaption>
  </figure>
 </div>
</section>
<section class="b-section" id="fondement" data-surface="cendre" aria-labelledby="titre-fondement">
 <div class="b-conteneur b-deux-colonnes">
  <div class="b-revele"><span class="b-surtitre">Ézéchiel 37</span><h2 class="b-h2" id="titre-fondement">Le texte fondateur.</h2><p class="b-chapeau" style="margin-top:16px">Dieu conduit le prophète dans une vallée pleine d'ossements desséchés. À sa parole, l'Esprit souffle, les os se rejoignent et un peuple se tient debout. C'est l'image du réveil que porte le mouvement depuis 2014.</p></div>
  <div class="b-revele">
   <blockquote class="b-verset">« Esprit, viens des quatre vents, souffle sur ces morts, et qu'ils revivent ! »<cite>Ézéchiel 37:9</cite></blockquote>
   <blockquote class="b-verset" style="margin-top:32px">« Souffre avec moi, comme un bon soldat de Jésus-Christ. »<cite>2 Timothée 2:3</cite></blockquote>
  </div>
 </div>
</section>
<section class="b-section" id="valeurs" data-surface="cendre" aria-labelledby="titre-axes">
 <div class="b-conteneur" id="axes">
  <div class="b-entete-section b-revele"><h2 class="b-h2" id="titre-axes">Six axes pour former un soldat.</h2><p class="b-chapeau">Jésus-Christ au centre, la Bible comme fondement, la prière persévérante, la formation des disciples, la fraternité et la solidarité.</p></div>
  <ol class="b-chronologie six-axes b-revele">
   <li><h3>Rassembler et Unir</h3><p>Réunir les croyants autour de Jésus-Christ, au-delà des dénominations</p></li>
   <li><h3>Former</h3><p>Enraciner dans la Parole</p></li>
   <li><h3>Réveiller</h3><p>Ranimer la flamme de l'Esprit</p></li>
   <li><h3>Restaurer</h3><p>Guérir, relever, rétablir</p></li>
   <li><h3>Équiper</h3><p>Armer pour le combat</p></li>
   <li><h3>Envoyer</h3><p>Partir vers les nations</p></li>
  </ol>
  <h3 class="b-h3" style="margin:48px 0 16px">Nos valeurs</h3>
  <ul class="b-valeurs"><li>Jésus-Christ</li><li>L'amour</li><li>La sainteté</li><li>L'honneur</li><li>Le service</li><li>L'excellence</li><li>La discipline</li><li>L'unité</li><li>La compassion</li><li>L'intégrité</li><li>L'impact</li><li>La redevabilité</li></ul>
 </div>
</section>
<section class="b-section" id="histoire" data-surface="nuit" aria-labelledby="titre-histoire">
 <div class="b-conteneur">
  <div class="b-entete-section b-revele"><span class="b-surtitre">Notre histoire</span><h2 class="b-h2" id="titre-histoire">D'un foyer de prière à six nations.</h2><p class="b-chapeau">La vision est reçue en 2014. Depuis, le mouvement grandit par étapes.</p></div>
  <ol class="b-chronologie b-revele">
   <li><h3>La prière</h3><p>Quelques personnes se réunissent dans un foyer pour chercher la face de Dieu. Une flamme s'allume.</p></li>
   <li><h3>La communauté</h3><p>Une famille spirituelle se forme autour de la Parole ; les premiers soldats s'engagent.</p></li>
   <li><h3>La structure</h3><p>Des responsables sont établis, les pôles naissent, des règles de vie commune guident le mouvement.</p></li>
   <li><h3>La formation</h3><p>Soldiers Academy et la Love School forment des disciples et des leaders.</p></li>
   <li><h3>Le service</h3><p>Missions humanitaires, actions solidaires, accompagnement des familles : la foi devient action.</p></li>
   <li><h3>L'expansion</h3><p>Des points SDE s'ouvrent en Côte d'Ivoire, en Tunisie, au Burkina Faso, en Italie, au Canada et aux États-Unis.</p></li>
  </ol>
 </div>
</section>
<section class="b-section sde-roadmap" id="roadmap-sde" data-surface="violet" aria-labelledby="roadmap-title">
  <div class="b-conteneur sde-roadmap-wrap">
    <header class="b-entete-section sde-roadmap-heading">
            <h2 class="b-h2" id="roadmap-title">Feuille de route 2026–2028</h2>
      <p class="b-chapeau">Des fondations à Abidjan à l’horizon des nations. Sélectionnez une année pour explorer nos objectifs.</p>
    </header>
    <div class="sde-roadmap-timeline" role="group" aria-label="Choisir une année de la feuille de route">
      <svg class="sde-roadmap-axis" viewBox="0 0 600 12" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs><linearGradient id="sde-roadmap-gold"><stop offset="0%" stop-color="#F3E5AB"/><stop offset="50%" stop-color="#D4AF37"/><stop offset="100%" stop-color="#997A15"/></linearGradient></defs>
        <line x1="0" y1="6" x2="600" y2="6" class="sde-roadmap-track"/>
        <line id="roadmap-progress-line" x1="0" y1="6" x2="0" y2="6" class="sde-roadmap-progress"/>
      </svg>
      <button class="sde-roadmap-year is-active" type="button" data-roadmap-year="2026" aria-pressed="true" aria-controls="roadmap-card"><span class="sde-roadmap-circle">2026</span><span class="sde-roadmap-year-label">Fondations</span></button>
      <button class="sde-roadmap-year" type="button" data-roadmap-year="2027" aria-pressed="false" aria-controls="roadmap-card"><span class="sde-roadmap-circle">2027</span><span class="sde-roadmap-year-label">Formation</span></button>
      <button class="sde-roadmap-year" type="button" data-roadmap-year="2028" aria-pressed="false" aria-controls="roadmap-card"><span class="sde-roadmap-circle">2028</span><span class="sde-roadmap-year-label">Envoi</span></button>
    </div>
    <div class="sde-roadmap-card" id="roadmap-card">
      <div class="sde-roadmap-vision">
        <span class="sde-roadmap-status" id="rm-status" role="status" aria-live="polite">Phase actuelle · 2026</span>
        <h3 id="rm-title">2026 · Structurer, réveiller et digitaliser</h3>
        <p id="rm-desc">Structurer les cinq pôles, développer le portail des membres et ancrer les grands rendez-vous du mouvement.</p>
        <span class="sde-roadmap-verbs-label">Verbes directeurs</span>
        <strong id="rm-verbs">Réveiller · Restaurer · Organiser</strong>
      </div>
      <div class="sde-roadmap-milestones" id="rm-milestones">
        <article><span>Rassemblements</span><h4>IN FIRE &amp; TPA 2026</h4><p>IN FIRE, le 31 octobre 2026, et Traversée Prophétique Annuelle, le 18 décembre 2026.</p></article>
        <article><span>Gouvernance</span><h4>Portail &amp; cinq pôles</h4><p>Développer les cartes de membre et la coordination des pôles REV, ISH, LO, CMR et FDE.</p></article>
        <article><span>Réseau</span><h4>Liens entre les nations</h4><p>Renforcer les échanges entre Abidjan et les membres présents dans d’autres pays.</p></article>
      </div>
    </div>
    <p class="sde-roadmap-note">Cette feuille de route présente des objectifs. Leur réalisation et leurs résultats seront communiqués au fil des projets.</p>
  </div>
</section>
<section class="b-section" id="leaders" data-surface="cendre" aria-labelledby="titre-leaders">
 <div class="b-conteneur">
  <div class="b-entete-section b-revele"><span class="b-surtitre">Le couple leader</span><h2 class="b-h2" id="titre-leaders">Jérémy Octave et Amy Berté GLAZAÏ</h2><p class="b-chapeau">Mari et femme, ils ont cofondé le mouvement et le conduisent ensemble depuis Abidjan.</p></div>
  <div class="b-leaders">
   <article class="b-leader b-revele" id="bio-jeremy"><img src="/vitrine/photos/jeremy-glazai.jpg" alt="Portrait de Jérémy l'Élu" width="192" height="192" loading="lazy"><div>
    <h3>Jérémy l'Élu</h3><p class="b-meta">Serviteur de DIEU · Cofondateur et leader du mouvement</p>
    <p>Jérémy Octave GLAZAÏ, que beaucoup connaissent sous le nom de « Jérémy l'Élu », est enseignant de la Parole. Leader, professionnel de santé, auteur et conférencier, il conduit les grands projets et programmes du mouvement.</p>
    <p>Son enseignement, christocentrique, unit la rigueur exégétique à la déclaration prophétique : autorité spirituelle, discernement des esprits, intercession et gouvernement du Royaume. Il est l'auteur, entre autres, de <cite>Le Pouvoir de la femme</cite> et de <cite>L'Œil du Soldat : le discernement des esprits</cite>.</p>
   </div></article>
   <article class="b-leader b-revele" id="bio-amy"><img src="/vitrine/photos/amy-glazai.jpg" alt="Portrait d'Amy Berté GLAZAÏ" width="192" height="192" loading="lazy"><div>
    <h3>Amy Berté GLAZAÏ</h3><p class="b-meta">Servante de DIEU · Cofondatrice et co-leader</p>
    <p>Co-visionnaire du mouvement, elle porte avec son époux la vision de l'armée relevée d'Ézéchiel 37. Son ministère accompagne la vie du mouvement : écoute de la voix de Dieu, discernement et édification des croyants.</p>
    <p>Secrétaire générale et trésorière générale, elle assure la coordination, la gestion des ressources et le lien entre la direction, les pôles et les points SDE dans les nations.</p>
   </div></article>
  </div>
  <p class="b-alerte" style="margin-top:40px"><strong>Inviter le couple leader</strong>Pour une prédication, une conférence ou une rencontre, écrivez au secrétariat : <a href="mailto:{EMAIL}">{EMAIL}</a> ou sur <a href="{WA}" target="_blank" rel="noopener noreferrer">WhatsApp</a>.</p>
 </div>
</section>
<section class="b-section" id="poles" data-surface="nuit" aria-labelledby="titre-poles">
 <div class="b-conteneur">
  <div class="b-entete-section b-revele"><span class="b-surtitre">Organisation</span><h2 class="b-h2" id="titre-poles">Cinq pôles pour servir.</h2><p class="b-chapeau">Une direction apostolique, cinq pôles opérationnels et des points SDE dans les nations.</p></div>
  {grille_poles()}
  <div class="b-organigramme b-revele" id="organigramme" aria-labelledby="titre-organigramme">
   <h3 class="b-h3" id="titre-organigramme">Comment le mouvement est structuré</h3>
   <div class="organigramme">
    <div class="b-orga-niveau"><div class="b-orga-carte" role="button" tabindex="0" aria-pressed="false" data-org-node="1"><small>DIR</small><h4>Couple leader</h4><p>Jérémy Octave et Amy Berté GLAZAÏ · direction apostolique</p></div></div>
    <div class="b-orga-niveau"><div class="b-orga-carte" role="button" tabindex="0" aria-pressed="false" data-org-node="1"><small>SG</small><h4>Secrétariat général</h4><p>Coordination, administration et trésorerie</p></div></div>
    <div class="b-orga-niveau b-orga-branche">
     <div class="b-orga-carte" role="button" tabindex="0" aria-pressed="false" data-org-node="1"><small>REV</small><h4>Pôle 1</h4><p>Réveil et Évangélisation</p></div>
     <div class="b-orga-carte" role="button" tabindex="0" aria-pressed="false" data-org-node="1"><small>ISH</small><h4>Pôle 2</h4><p>Impact Social et Humanitaire</p></div>
     <div class="b-orga-carte" role="button" tabindex="0" aria-pressed="false" data-org-node="1"><small>LO</small><h4>Pôle 3</h4><p>Logistique et Organisation</p></div>
     <div class="b-orga-carte" role="button" tabindex="0" aria-pressed="false" data-org-node="1"><small>CMR</small><h4>Pôle 4</h4><p>Communication, Médias et Relations Extérieures</p></div>
     <div class="b-orga-carte" role="button" tabindex="0" aria-pressed="false" data-org-node="1"><small>FDE</small><h4>Pôle 5</h4><p>Formation, Développement et Entrepreneuriat</p></div>
    </div>
    <div class="b-orga-niveau"><div class="b-orga-carte" role="button" tabindex="0" aria-pressed="false" data-org-node="1"><small>PTS</small><h4>Points SDE</h4><p>6 nations · Côte d'Ivoire, Tunisie, Burkina Faso, Italie, Canada, États-Unis</p></div></div>
   </div>
   <p class="sde-org-detail b-aide" id="sde-org-detail" role="status" aria-live="polite">Sélectionnez un niveau de l'organigramme pour découvrir son rôle.</p>
  </div>
  <p style="margin-top:32px"><a class="b-lien-fleche" href="/gouvernance">Gouvernance et règles de vie commune</a></p>
 </div>
</section>
<section class="b-section" id="presence" data-surface="nuit" aria-labelledby="titre-presence">
 <div class="b-conteneur">
  <div class="b-entete-section b-revele"><span class="b-surtitre">Présence internationale</span><h2 class="b-h2" id="titre-presence">Six points SDE dans le monde.</h2><p class="b-chapeau">Le siège est à Abidjan. Chaque point SDE rassemble les soldats de son pays pour la prière, la formation et la mission.</p></div>
  <div class="carte-monde b-revele" aria-label="Carte de la présence internationale SDE">
        <svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Carte du monde montrant les 6 points SDE">
          <rect width="800" height="400" fill="#1e1330" rx="12"/>
          <g class="continents" opacity=".6">
            <path class="pays" d="M80,60 L160,45 L200,70 L210,100 L230,120 L210,150 L195,170 L170,175 L140,160 L110,170 L90,150 L70,120 L60,90Z"/>
            <path class="pays" d="M140,160 L170,175 L175,195 L165,210 L155,215 L145,200 L130,180Z"/>
            <path class="pays" d="M155,215 L175,210 L200,220 L215,250 L220,290 L210,330 L190,360 L170,370 L155,350 L145,310 L140,270 L145,240Z"/>
            <path class="pays" d="M370,55 L410,48 L430,55 L445,70 L440,90 L425,100 L410,95 L395,100 L380,90 L370,75Z"/>
            <path class="pays" d="M370,130 L410,120 L440,130 L460,160 L465,200 L460,240 L445,270 L430,290 L410,300 L390,295 L375,275 L365,240 L360,200 L365,160Z"/>
            <path class="pays" d="M450,45 L520,35 L600,40 L660,55 L700,80 L710,120 L690,150 L650,160 L600,155 L550,140 L510,120 L480,100 L460,80 L450,60Z"/>
            <path class="pays" d="M620,240 L680,230 L720,250 L730,280 L710,310 L670,315 L640,300 L620,270Z"/>
          </g>
          <g class="zones-sde"><ellipse class="pays-sde" cx="405" cy="165" rx="30" ry="25" opacity=".5"/></g>
          <g class="pin" data-pays="Côte d'Ivoire" data-info="Siège · Abidjan, Cocody Deux-Plateaux" data-tag="PT-01 · SIÈGE" data-tel="+225 07 78 68 95 73"><circle class="halo" cx="383" cy="172" r="6"/><circle class="pt" cx="383" cy="172"/><text x="383" y="162">CI</text></g>
          <g class="pin" data-pays="Tunisie" data-info="Point SDE · Tunis" data-tag="PT-02 · Maghreb" data-tel="infosoldat@gmail.com"><circle class="halo" cx="400" cy="120" r="6"/><circle class="pt" cx="400" cy="120"/><text x="400" y="110">TN</text></g>
          <g class="pin" data-pays="Burkina Faso" data-info="Point SDE · Ouagadougou" data-tag="PT-03 · Sahel" data-tel="infosoldat@gmail.com"><circle class="halo" cx="376" cy="155" r="6"/><circle class="pt" cx="376" cy="155"/><text x="376" y="145">BF</text></g>
          <g class="pin" data-pays="Italie" data-info="Point SDE · Rome" data-tag="PT-04 · Europe sud" data-tel="infosoldat@gmail.com"><circle class="halo" cx="415" cy="85" r="6"/><circle class="pt" cx="415" cy="85"/><text x="415" y="75">IT</text></g>
          <g class="pin" data-pays="Canada" data-info="Point SDE · Trois-Rivières" data-tag="PT-05 · Amérique nord" data-tel="infosoldat@gmail.com"><circle class="halo" cx="155" cy="75" r="6"/><circle class="pt" cx="155" cy="75"/><text x="155" y="65">CA</text></g>
          <g class="pin" data-pays="États-Unis" data-info="Point SDE · Washington, D.C." data-tag="PT-06 · Amérique nord" data-tel="infosoldat@gmail.com"><circle class="halo" cx="150" cy="115" r="6"/><circle class="pt" cx="150" cy="115"/><text x="150" y="105">US</text></g>
          <g stroke="var(--or)" stroke-width=".6" stroke-dasharray="4 3" opacity=".35" fill="none">
            <line x1="383" y1="172" x2="400" y2="120"/><line x1="383" y1="172" x2="376" y2="155"/><line x1="383" y1="172" x2="415" y2="85"/><line x1="383" y1="172" x2="155" y2="75"/><line x1="383" y1="172" x2="150" y2="115"/>
          </g>
        </svg>
        <div class="pin-tooltip" id="pin-tooltip"></div>
      </div>
  <ul class="b-pays b-revele">
   <li><b>Côte d'Ivoire</b><span>Siège · Abidjan, Cocody Deux-Plateaux</span></li>
   <li><b>Tunisie</b><span>Point SDE · Tunis</span></li>
   <li><b>Burkina Faso</b><span>Point SDE · Ouagadougou</span></li>
   <li><b>Italie</b><span>Point SDE · Rome</span></li>
   <li><b>Canada</b><span>Point SDE · Trois-Rivières</span></li>
   <li><b>États-Unis</b><span>Point SDE · Washington D.C.</span></li>
  </ul>
  <p style="margin-top:24px">Pour joindre un point SDE : <a href="mailto:{EMAIL}">{EMAIL}</a> · <a href="tel:{TEL_LIEN}">{TEL_AFFICHE}</a></p>
 </div>
</section>
""" + suite("Prêt à vous lever ?", "Rejoignez les Soldats de l'Éternel et trouvez votre place dans un pôle.",
            [("/rejoindre", "Rejoindre le mouvement", "b-btn--principal"), ("/programmes", "Voir les rassemblements", "b-btn--secondaire")]),
}

# ---------------------------------------------------------------------------
# Programmes
# ---------------------------------------------------------------------------
PROGRAMMES = {
    "fichier": "programmes.html", "chemin": "/programmes", "dialogue": True, "evenements": True,
    "titre": "Programmes et agenda | Soldats de l'Éternel (SDE)",
    "description": "Agenda des rassemblements du Mouvement SDE : Traversée Prophétique Annuelle, IN FIRE, Alpha 12 et Oméga 12, Holy Brunch, Holy Day. Inscription gratuite.",
    "og": "/vitrine/illus/tpa-2026.webp",
    "corps": heros_page("Programmes et agenda", "Des rendez-vous pour rallumer le feu.",
                        "Tous les rassemblements sont gratuits et ouverts à tous. Inscrivez-vous en une minute et recevez les rappels sur WhatsApp.",
                        [("/", "Accueil"), ("/programmes", "Programmes")]) + f"""
{bandeau()}
<section class="b-section" id="agenda" data-surface="cendre" aria-labelledby="titre-agenda">
 <div class="b-conteneur">
  <div class="b-entete-section"><span class="b-surtitre">Agenda</span><h2 class="b-h2" id="titre-agenda">Les prochains rassemblements</h2><p class="b-chapeau">Heures d'Abidjan (GMT). Les rassemblements passés disparaissent automatiquement.</p></div>
  <ul class="b-agenda" data-b-agenda aria-live="polite"><li class="b-vide">Chargement de l'agenda…</li></ul>
  <div class="b-actions" style="margin-top:24px"><a class="b-btn b-btn--secondaire" href="webcal://mouvement-sde.org/api/agenda-public.ics">S'abonner à l'agenda</a><a class="b-btn b-btn--secondaire" href="/api/agenda-public.ics">Télécharger l'agenda (.ics)</a><a class="b-btn b-btn--secondaire" href="/calendrier">Calendrier du mois</a><a class="b-btn b-btn--secondaire" href="{WA_CHAINE}" target="_blank" rel="noopener noreferrer">Suivre la chaîne WhatsApp</a></div>
 </div>
</section>
<section class="b-section" id="a-venir" data-surface="violet" aria-labelledby="titre-a-venir">
 <div class="b-conteneur">
  <div class="b-entete-section"><h2 class="b-h2" id="titre-a-venir">Les programmes à venir</h2><p class="b-chapeau">Les dates, les lieux et les détails de ces programmes vous seront communiqués très bientôt. Touchez un programme pour découvrir comment il se déroule.</p></div>
  <ul class="b-grille b-grille--3 b-a-venir">
   <li class="b-carte"><details>
    <summary><span class="b-statut">Bientôt</span><h3>Actions sociales et humanitaires</h3><p>Soutien aux veuves et aux orphelins.</p><span class="b-a-venir-plus" aria-hidden="true"></span></summary>
    <div class="b-a-venir-fiche"><p>Le mouvement partage l'amour de Dieu par des gestes concrets, au plus près des veuves et des orphelins.</p><h4>Comment ça se passe</h4><ol><li>Nous recueillons des vivres, des produits non alimentaires et des dons en argent.</li><li>Les équipes préparent l'action avec les responsables du mouvement.</li><li>Nous allons à la rencontre des familles pour remettre les dons, écouter et prier.</li></ol><ul class="b-faits"><li><b>Format</b><span>En présentiel</span></li><li><b>Pour qui</b><span>Tous ceux qui veulent donner ou servir</span></li><li><b>Date</b><span>Communiquée très bientôt</span></li></ul><a class="b-lien-fleche" href="/soutenir">Soutenir cette action</a></div>
   </details></li>
   <li class="b-carte"><details>
    <summary><span class="b-statut">Bientôt</span><h3>Séminaires de Connaissances Spirituelles Christocentriques</h3><p>Des enseignements centrés sur Christ pour grandir dans la connaissance de la Parole.</p><span class="b-a-venir-plus" aria-hidden="true"></span></summary>
    <div class="b-a-venir-fiche"><p>Des séminaires pour approfondir les réalités spirituelles à la lumière des Écritures, avec Jésus-Christ au centre.</p><h4>Comment ça se passe</h4><ol><li>Un thème est annoncé pour chaque séminaire.</li><li>L'enseignement s'appuie sur la Parole de Dieu.</li><li>Un temps est prévu pour les questions et la prière.</li></ol><ul class="b-faits"><li><b>Format</b><span>En ligne</span></li><li><b>Pour qui</b><span>Croyants désireux de grandir dans la Parole</span></li><li><b>Date</b><span>Communiquée très bientôt</span></li></ul></div>
   </details></li>
   <li class="b-carte"><details>
    <summary><span class="b-statut">Bientôt</span><h3>Traversée Prophétique Mensuelle</h3><p>Chaque mois, un temps de prière et de consécration.</p><span class="b-a-venir-plus" aria-hidden="true"></span></summary>
    <div class="b-a-venir-fiche"><p>La TPM est le rendez-vous mensuel du mouvement pour entrer dans le mois avec Dieu.</p><h4>Comment ça se passe</h4><ol><li>Nous nous retrouvons en ligne pour prier ensemble.</li><li>La Parole est partagée pour édifier et orienter.</li><li>Nous consacrons à Dieu le mois qui s'ouvre.</li></ol><ul class="b-faits"><li><b>Format</b><span>En ligne, chaque mois</span></li><li><b>Pour qui</b><span>Ouvert à tous</span></li><li><b>Date</b><span>Communiquée très bientôt</span></li></ul></div>
   </details></li>
   <li class="b-carte"><details>
    <summary><span class="b-statut">Bientôt</span><h3>Traversée Prophétique Annuelle</h3><p>Passer d'une année à l'autre dans la prière et la foi.</p><span class="b-a-venir-plus" aria-hidden="true"></span></summary>
    <div class="b-a-venir-fiche"><p>La TPA est une soirée de prière, de consécration et de communion pour terminer l'année dans la foi et entrer dans la suivante avec une parole.</p><h4>Comment ça se passe</h4><ol><li>Nous rendons grâce pour l'année traversée.</li><li>Nous prions et recevons la Parole.</li><li>Nous consacrons à Dieu l'année nouvelle.</li></ol><ul class="b-faits"><li><b>Format</b><span>En ligne, une fois par an</span></li><li><b>Pour qui</b><span>Ouvert à tous</span></li><li><b>Date</b><span>Communiquée très bientôt</span></li></ul><a class="b-lien-fleche" href="#tpa-2026">Revoir l'édition 2026</a></div>
   </details></li>
   <li class="b-carte"><details>
    <summary><span class="b-statut">Bientôt</span><h3>Chambre Haute</h3><p>Persévérer ensemble dans la prière et l'intercession.</p><span class="b-a-venir-plus" aria-hidden="true"></span></summary>
    <div class="b-a-venir-fiche"><p>« Tous, d'un commun accord, persévéraient dans la prière » (Actes 1.14). La Chambre Haute rassemble les Soldats autour de l'intercession.</p><h4>Comment ça se passe</h4><ol><li>Un sujet de prière est proposé.</li><li>Nous prions d'un commun accord.</li><li>Nous portons les requêtes confiées au mouvement.</li></ol><ul class="b-faits"><li><b>Format</b><span>Communiqué très bientôt</span></li><li><b>Pour qui</b><span>Ceux qui veulent prier et intercéder</span></li><li><b>Date</b><span>Communiquée très bientôt</span></li></ul></div>
   </details></li>
   <li class="b-carte"><details>
    <summary><span class="b-statut">Bientôt</span><h3>Holy Brunch</h3><p>Une sortie détente entre nous pour échanger et débattre.</p><span class="b-a-venir-plus" aria-hidden="true"></span></summary>
    <div class="b-a-venir-fiche"><p>Le Holy Brunch est une sortie détente entre nous, pour fortifier les liens et débattre de sujets et de thèmes d'actualité.</p><h4>Comment ça se passe</h4><ol><li>Nous nous retrouvons dans un cadre convivial.</li><li>Un sujet ou un thème d'actualité est lancé.</li><li>Chacun prend la parole et le débat s'ouvre, dans le respect et la bonne humeur.</li></ol><ul class="b-faits"><li><b>Format</b><span>En présentiel, en sortie</span></li><li><b>Pour qui</b><span>Les Soldats et leurs invités</span></li><li><b>Date</b><span>Communiquée très bientôt</span></li></ul></div>
   </details></li>
   <li class="b-carte"><details>
    <summary><span class="b-statut">Bientôt</span><h3>Holy Talk</h3><p>Une causerie-débat christocentrique en ligne.</p><span class="b-a-venir-plus" aria-hidden="true"></span></summary>
    <div class="b-a-venir-fiche"><p>Le Holy Talk est une causerie-débat christocentrique en ligne, sur des thèmes chrétiens et des faits de société.</p><h4>Comment ça se passe</h4><ol><li>Un thème chrétien ou un fait de société est présenté.</li><li>Les participants échangent et débattent.</li><li>La discussion est éclairée par la Parole, avec Christ au centre.</li></ol><ul class="b-faits"><li><b>Format</b><span>En ligne</span></li><li><b>Pour qui</b><span>Ouvert à tous</span></li><li><b>Date</b><span>Communiquée très bientôt</span></li></ul></div>
   </details></li>
   <li class="b-carte"><details>
    <summary><span class="b-statut">Bientôt</span><h3>Arbre de Noël</h3><p>Un temps de joie et de partage pour les enfants.</p><span class="b-a-venir-plus" aria-hidden="true"></span></summary>
    <div class="b-a-venir-fiche"><p>L'Arbre de Noël réunit les enfants pour célébrer la naissance de Jésus-Christ dans la joie.</p><h4>Comment ça se passe</h4><ol><li>Nous accueillons les enfants dans une ambiance de fête.</li><li>Nous leur racontons la naissance du Sauveur.</li><li>Nous partageons un moment de joie avec eux.</li></ol><ul class="b-faits"><li><b>Format</b><span>En présentiel, à la période de Noël</span></li><li><b>Pour qui</b><span>Les enfants</span></li><li><b>Date</b><span>Communiquée très bientôt</span></li></ul></div>
   </details></li>
   <li class="b-carte"><details>
    <summary><span class="b-statut">Bientôt</span><h3>Les Awards des Soldats</h3><p>Honorer ceux qui servent et se féliciter les uns les autres.</p><span class="b-a-venir-plus" aria-hidden="true"></span></summary>
    <div class="b-a-venir-fiche"><p>Les Awards des Soldats récompensent ceux qui travaillent dans le mouvement et nous donnent l'occasion de nous féliciter les uns les autres.</p><h4>Comment ça se passe</h4><ol><li>Les Soldats distingués sont présentés.</li><li>Les récompenses sont remises.</li><li>Nous célébrons ensemble le service rendu à Dieu.</li></ol><ul class="b-faits"><li><b>Format</b><span>Communiqué très bientôt</span></li><li><b>Pour qui</b><span>Tous les Soldats de l'Éternel</span></li><li><b>Date</b><span>Communiquée très bientôt</span></li></ul><a class="b-lien-fleche" href="/soldiers-award">Découvrir le Soldier's Award</a></div>
   </details></li>
   <li class="b-carte"><details>
    <summary><span class="b-statut">Bientôt</span><h3>IN FIRE</h3><p>Un programme de prière et de réveil pour les nations.</p><span class="b-a-venir-plus" aria-hidden="true"></span></summary>
    <div class="b-a-venir-fiche"><p>IN FIRE est la conférence internationale annuelle du mouvement : un programme de prière et de réveil pour les nations.</p><h4>Comment ça se passe</h4><ol><li>Nous nous rassemblons pour la louange et la prière.</li><li>Des orateurs apportent la Parole.</li><li>Nous intercédons pour le réveil spirituel des nations.</li></ol><ul class="b-faits"><li><b>Format</b><span>En présentiel, une fois par an</span></li><li><b>Pour qui</b><span>Ouvert à tous</span></li><li><b>Date</b><span>Communiquée très bientôt</span></li></ul><a class="b-lien-fleche" href="/album-infire">Revivre IN FIRE en images</a></div>
   </details></li>
   <li class="b-carte"><details>
    <summary><span class="b-statut">Bientôt</span><h3>Oméga 12</h3><p>Douze jours de jeûne et de prière pour fermer l'année.</p><span class="b-a-venir-plus" aria-hidden="true"></span></summary>
    <div class="b-a-venir-fiche"><p>Alpha 12 ouvre l'année, Oméga 12 la ferme : douze jours pour remercier Dieu de l'année traversée et se préparer à celle qui vient.</p><h4>Comment ça se passe</h4><ol><li>Nous jeûnons et prions pendant douze jours.</li><li>Nous rendons grâce pour l'année écoulée.</li><li>Nous confions à Dieu l'année à venir.</li></ol><ul class="b-faits"><li><b>Format</b><span>Douze jours, en fin d'année</span></li><li><b>Pour qui</b><span>Ouvert à tous</span></li><li><b>Date</b><span>Communiquée très bientôt</span></li></ul><a class="b-lien-fleche" href="#alpha-12">Voir Alpha 12</a></div>
   </details></li>
  </ul>
  <div class="b-actions" style="margin-top:32px"><a class="b-btn b-btn--principal" href="https://whatsapp.com/channel/0029Vb7BYdL3WHTVwJ0bwC0G" target="_blank" rel="noopener noreferrer">Être informé sur la chaîne WhatsApp</a></div>
 </div>
</section>
<section class="b-section" data-surface="nuit" aria-labelledby="titre-fiches">
 <div class="b-conteneur">
  <div class="b-entete-section"><span class="b-surtitre">Les rassemblements</span><h2 class="b-h2" id="titre-fiches">Ce que vous allez vivre</h2></div>
  <article class="b-fiche" id="tpa-2026" aria-labelledby="titre-tpa">
   <a id="tpa-affiche" href="/vitrine/illus/tpa-2026.webp" aria-label="Ouvrir l'affiche officielle de la TPA 2026 en grand"><img src="/vitrine/illus/tpa-2026-mobile.webp" srcset="/vitrine/illus/tpa-2026-mobile.webp 480w, /vitrine/illus/tpa-2026.webp 900w" sizes="(max-width: 899px) 92vw, 480px" alt="Affiche officielle de la Traversée Prophétique Annuelle 2026" width="640" height="480" loading="lazy" decoding="async"></a>
   <div class="b-texte">
    <p class="b-statut">Événement terminé · édition 2026</p>
    <p class="b-meta" data-b-prochaine="tpa">Dernière édition : <time datetime="2026-12-18T20:00:00+00:00">18 décembre 2026</time></p>
    <h3 class="b-h2" id="titre-tpa">Traversée Prophétique Annuelle (TPA)</h3>
    <p>Une nuit de prière, de consécration et de communion pour terminer l'année dans la foi et entrer dans la suivante avec une parole.</p>
    <ul class="b-faits"><li><b>Où</b><span>En ligne, sur Google Meet</span></li><li><b>Pour qui</b><span>Ouvert à tous, gratuit</span></li><li><b>Prochaine édition</b><span>Date annoncée sur la chaîne WhatsApp</span></li></ul>
    <div class="b-actions"><a class="b-btn b-btn--secondaire" href="{WA_GROUPE}" target="_blank" rel="noopener noreferrer">Groupe WhatsApp</a></div>
   </div>
  </article>
  <article class="b-fiche b-fiche--inverse" id="infire" aria-labelledby="titre-infire">
   <img src="/vitrine/infire-2026/affiche-officielle.webp" alt="Affiche officielle de la conférence IN FIRE 2026" width="640" height="480" loading="lazy">
   <div class="b-texte">
    <p class="b-statut">Événement terminé · édition 2026</p>
    <p class="b-meta">Conférence internationale annuelle</p>
    <h3 class="b-h2" id="titre-infire">IN FIRE</h3>
    <p>Le grand rassemblement du mouvement pour le réveil spirituel des nations. L'édition 2026 s'est tenue le 31 octobre à l'Église MADEG, Cocody Deux-Plateaux Agban, avec Jérémy l'Élu et Samuel ZEREOUE.</p>
    <ul class="b-faits"><li><b>Prochaine édition</b><span>IN FIRE 2027, date annoncée sur la chaîne WhatsApp</span></li><li><b>Lieu habituel</b><span>Cocody Deux-Plateaux, Abidjan</span></li></ul>
    <div class="b-actions"><a class="b-btn b-btn--principal" href="/album-infire">Revivre IN FIRE en images</a><button class="b-btn b-btn--secondaire" type="button" data-b-copier="Église MADEG, Cocody Deux-Plateaux Agban, Abidjan">Copier l'adresse pour Yango</button></div>
   </div>
  </article>
  <article class="b-fiche" id="alpha-12" aria-labelledby="titre-alpha">
   <img class="b-alpha-card-logo" src="/vitrine/photos/alpha-12-logo-2027.webp" alt="Logo officiel ALPHA 12" width="768" height="768" loading="lazy">
   <div class="b-texte">
    <p class="b-meta" data-b-prochaine="alpha-12"><time datetime="2027-01-04">Du 4 au 15 janvier 2027</time></p>
    <h3 class="b-h2" id="titre-alpha">Alpha 12 et Oméga 12</h3>
    <p>Douze jours de jeûne et de prière pour ouvrir l'année (Alpha 12) et douze pour la fermer (Oméga 12). Le livret interactif 2027 vous accompagne chaque jour autour du thème « La Présence de Dieu » (Exode 33:14).</p>
    <div class="b-actions"><button class="b-btn b-btn--principal" type="button" data-b-participer="alpha-12-2027">Je participe</button><a class="b-btn b-btn--secondaire" href="/aleph-12">Livret et horaires</a></div>
   </div>
  </article>
  <article class="b-fiche b-fiche--inverse" id="rencontres" aria-labelledby="titre-rencontres">
   <img src="/vitrine/photos/communion.jpg" alt="Repas fraternel entre membres du mouvement" width="640" height="480" loading="lazy">
   <div class="b-texte">
    <p class="b-meta">Tout au long de l'année</p>
    <h3 class="b-h2" id="titre-rencontres">Holy Brunch, Holy Day et Traversée Prophétique Mensuelle</h3>
    <p>Des rencontres fraternelles autour de la Parole, et chaque mois une Traversée Prophétique Mensuelle (TPM) en ligne pour prier ensemble.</p>
    <div class="b-actions"><a class="b-btn b-btn--secondaire" href="/rejoindre?objet=Participer%20%C3%A0%20un%20rassemblement">Être prévenu des prochaines dates</a></div>
   </div>
  </article>
  <article class="b-fiche" id="academy" aria-labelledby="titre-academy">
   <img src="/vitrine/illus/livre-academy.webp" alt="Bible ouverte" width="640" height="480" loading="lazy">
   <div class="b-texte">
    <p class="b-meta">Formation</p>
    <h3 class="b-h2" id="titre-academy">Soldiers Academy et Love School</h3>
    <p>Des parcours pour enraciner les disciples dans la Parole, former le caractère et préparer au service.</p>
    <div class="b-actions"><a class="b-btn b-btn--secondaire" href="/academy">Découvrir les formations</a></div>
   </div>
  </article>
 </div>
</section>
<section class="b-section b-admin" data-surface="cendre" aria-labelledby="titre-annonces">
 <div class="b-conteneur"><div class="b-entete-section"><span class="b-surtitre">Annonces</span><h2 class="b-h2" id="titre-annonces">Autres annonces du secrétariat</h2></div><div class="programmes"></div></div>
</section>
""" + suite("Une question sur un rassemblement ?", "Le secrétariat répond sur WhatsApp, en général dans la journée.",
            [(WA, "Écrire au secrétariat", "b-btn--principal"), ("/rejoindre", "Rejoindre le mouvement", "b-btn--secondaire")]),
}

# ---------------------------------------------------------------------------
# Rejoindre (adhésion) — servi sur /rejoindre
# Contact — servi sur /contact
# ---------------------------------------------------------------------------
PROGRAMMES_ADHESION = ["Traversée Prophétique Mensuelle", "IN FIRE", "Soldiers Academy", "Holy Talk & Holy Day", "Missions & actions solidaires", "Holy Brunch", "Alpha 12"]
POLES_ADHESION = ["Réveil, évangélisation & missions", "Impact social & humanitaire", "Logistique & organisation", "Communication, médias & digital", "Formation & développement intégral"]


POLES_LIBELLES = {
    "Réveil, évangélisation & missions": "Pôle 1 · REV — Réveil et évangélisation",
    "Impact social & humanitaire": "Pôle 2 · ISH — Impact social et humanitaire",
    "Logistique & organisation": "Pôle 3 · LO — Logistique et organisation",
    "Communication, médias & digital": "Pôle 4 · CMR — Communication, médias et relations extérieures",
    "Formation & développement intégral": "Pôle 5 · FDE — Formation, développement et entrepreneuriat",
}


def options(liste, vide):
    # La valeur envoyée reste celle que l'API connaît ; le libellé affiche le nom officiel.
    return f'<option value="">{vide}</option>' + "".join(f'<option value="{x}">{POLES_LIBELLES.get(x, x)}</option>' for x in liste)


REJOINDRE = {
    "fichier": "rejoindre.html", "chemin": "/rejoindre",
    "titre": "Rejoindre le mouvement | Soldats de l'Éternel (SDE)",
    "description": "Découvrez le parcours d’adhésion SDE : accueil comme aspirant, quatre mois de formation, entretien et validation.",
    "pied_extra": f'<script defer src="/vitrine/sde-suivi-demande.js?v={V}"></script>\n',
    "corps": heros_page("Rejoindre", "Devenez Soldat de l'Éternel.",
                        "Vous commencez comme aspirant, puis grandissez et servez au sein du mouvement. Vous gardez votre assemblée locale.",
                        [("/", "Accueil"), ("/rejoindre", "Rejoindre")]) + f"""
<section class="b-section" id="rejoindre" data-surface="cendre" aria-labelledby="titre-rejoindre">
 <div class="b-conteneur b-deux-colonnes">
  <div>
   <span class="b-surtitre">Demande d'adhésion</span>
   <h2 class="b-h2" id="titre-rejoindre">Votre parcours en 5 étapes.</h2>
   <ol class="b-verbes b-parcours-aspirant" id="parcours-aspirant" style="margin-top:32px">
    <li><div><b>Découvrez</b><span>Participez aux rencontres ouvertes et découvrez la vision du mouvement.</span></div></li>
    <li><div><b>Devenez aspirant</b><span>Envoyez votre demande. Le secrétariat vous contacte pour vous accueillir et vous orienter.</span></div></li>
    <li><div><b>Grandissez pendant quatre mois</b><span>Participez aux programmes, inscrivez-vous et suivez la formation de base à <a href="/academy">Soldiers Academy</a>.</span></div></li>
    <li><div><b>Rencontrez le comité</b><span>Après validation des étapes, un entretien permet au comité d’examiner votre parcours.</span></div></li>
    <li><div><b>Devenez nouvelle recrue</b><span>La validation du comité confirme votre admission. Vous pouvez alors poursuivre votre engagement et servir selon votre orientation.</span></div></li>
   </ol>
   <div class="b-alerte b-adhesion-regles" role="note"><strong>Cotisations et solidarité</strong><p>Pas de cotisation obligatoire pour les aspirants. À compter du 1er janvier 2027, la cotisation mensuelle est de 1 000 FCFA après validation comme nouvelle recrue. L’assistance sociale obligatoire est réservée aux membres à jour de cotisations ; une aide volontaire peut toutefois être accordée aux aspirants.</p></div>
   <p class="b-aide" style="margin-top:24px">Déjà membre ? <a href="/portail">Ouvrir mon espace</a>.</p>
  </div>
  <div>
   <form class="b-form" method="post" data-b-engager data-b-confirmation="adhesion-confirmation" novalidate aria-labelledby="titre-rejoindre">
    <input type="hidden" name="objet" value="Devenir membre">
    <div class="b-champ"><label for="a-nom">Prénom et nom</label><input id="a-nom" name="nom" autocomplete="name" data-b-requis="Indiquez votre prénom et votre nom." aria-describedby="a-nom-erreur"><p class="b-erreur-champ" id="a-nom-erreur"></p></div>
    <div class="b-ligne">
     <div class="b-champ"><label for="a-tel">Numéro WhatsApp</label><input id="a-tel" name="tel" type="tel" inputmode="tel" autocomplete="tel" value="+225 " data-b-requis="Indiquez votre numéro WhatsApp." aria-describedby="a-tel-aide a-tel-erreur"><p class="b-aide" id="a-tel-aide">Exemple : +225 07 78 68 95 73</p><p class="b-erreur-champ" id="a-tel-erreur"></p></div>
     <div class="b-champ"><label for="a-mail">Adresse e-mail</label><input id="a-mail" name="email" type="email" inputmode="email" autocomplete="email" data-b-requis="Indiquez votre adresse e-mail." aria-describedby="a-mail-erreur"><p class="b-erreur-champ" id="a-mail-erreur"></p></div>
    </div>
    <div class="b-champ"><label for="a-ville">Ville ou commune</label><input id="a-ville" name="ville" autocomplete="address-level2" data-b-requis="Indiquez votre ville ou commune." aria-describedby="a-ville-aide a-ville-erreur"><p class="b-aide" id="a-ville-aide">Exemple : Yopougon, Tunis, Rome</p><p class="b-erreur-champ" id="a-ville-erreur"></p></div>
    <div class="b-ligne">
     <div class="b-champ"><label for="a-pole">Pôle qui vous attire</label><select id="a-pole" name="pole" data-b-requis="Choisissez un pôle." aria-describedby="a-pole-erreur">{options(POLES_ADHESION, "Choisir un pôle")}</select><p class="b-erreur-champ" id="a-pole-erreur"></p></div>
     <div class="b-champ"><label for="a-programme">Programme qui vous intéresse</label><select id="a-programme" name="programme" data-b-requis="Choisissez un programme." aria-describedby="a-programme-erreur">{options(PROGRAMMES_ADHESION, "Choisir un programme")}</select><p class="b-erreur-champ" id="a-programme-erreur"></p></div>
    </div>
    <div class="b-champ"><label for="a-motivation">Pourquoi voulez-vous rejoindre le mouvement ?</label><textarea id="a-motivation" name="motivation" maxlength="2000" data-b-requis="Écrivez quelques mots sur votre motivation." aria-describedby="a-motivation-erreur"></textarea><p class="b-erreur-champ" id="a-motivation-erreur"></p></div>
    <div class="b-piege" aria-hidden="true"><label for="a-site">Ne pas remplir</label><input id="a-site" name="piege" tabindex="-1" autocomplete="off"></div>
    <label class="b-case" for="a-accord"><input id="a-accord" type="checkbox" data-b-requis="Votre accord est nécessaire pour que le secrétariat vous réponde." aria-describedby="a-accord-erreur"><span class="sde-privacy-note">J'accepte que le Mouvement SDE utilise ces informations pour répondre à ma demande.</span></label>
    <p class="b-aide sde-privacy-note" id="confidentialite">Vos informations sont enregistrées dans la base de données du Mouvement SDE, réservée au secrétariat. Vous pouvez demander l'accès, la rectification ou l'effacement à tout moment (<a href="/confidentialite">politique de confidentialité</a>).</p>
    <p class="b-erreur-champ" id="a-accord-erreur"></p>
    <button class="b-btn b-btn--principal" type="submit">Envoyer ma demande</button>
    <p class="b-message-form" data-b-message role="status" aria-live="polite"></p>
   </form>
   <div class="b-confirmation" id="adhesion-confirmation" hidden>
    <h3>Votre demande est envoyée.</h3>
    <p>Le secrétariat vous contactera sur WhatsApp. Cette demande n’est pas une validation comme nouvelle recrue. En attendant, suivez la vie du mouvement sur la chaîne WhatsApp.</p>
    <p data-b-conf-ref></p>
    <div class="b-actions"><a class="b-btn b-btn--principal" href="{WA_CHAINE}" target="_blank" rel="noopener noreferrer">Suivre la chaîne WhatsApp</a><a class="b-btn b-btn--secondaire" href="/programmes">Voir les rassemblements</a></div>
   </div>
  </div>
 </div>
</section>
<section class="b-section b-section--serree" id="suivi" data-surface="nuit" aria-labelledby="titre-suivi">
 <div class="b-conteneur b-deux-colonnes">
  <div><span class="b-surtitre">Suivi</span><h2 class="b-h2" id="titre-suivi">Où en est ma demande ?</h2><p class="b-chapeau" style="margin-top:16px">Saisissez la référence reçue et les 4 derniers chiffres de votre téléphone.</p></div>
  <form class="b-form" id="form-suivi" method="post" novalidate>
   <div class="b-ligne">
    <div class="b-champ"><label for="s-ref">Référence</label><input id="s-ref" inputmode="numeric" autocomplete="off" aria-describedby="s-ref-aide"><p class="b-aide" id="s-ref-aide">Exemple : 1042</p></div>
    <div class="b-champ"><label for="s-contact">4 derniers chiffres ou e-mail</label><input id="s-contact" autocomplete="off"></div>
   </div>
   <p class="b-aide sde-privacy-note">Le suivi n'affiche que l'état de la demande, jamais vos données. <a href="/confidentialite">Confidentialité</a>.</p>
   <button class="b-btn b-btn--principal" type="submit">Vérifier</button>
   <div id="suivi-res" class="b-message-form" role="status" aria-live="polite"></div>
  </form>
 </div>
</section>
""" + suite("Une question avant de vous engager ?", "Écrivez au secrétariat : nous répondons volontiers.",
            [("/contact", "Contacter le secrétariat", "b-btn--principal"), (WA, "WhatsApp", "b-btn--secondaire")]),
}

CONTACT = {
    "fichier": "contact.html", "chemin": "/contact",
    "titre": "Contact et secrétariat | Soldats de l'Éternel (SDE)",
    "description": "Écrire au secrétariat du Mouvement SDE : WhatsApp, téléphone, e-mail et adresse à Cocody Deux-Plateaux, Abidjan. Réponse en général sous 48 heures.",
    "pied_extra": f'<script defer src="/vitrine/sde-suivi-demande.js?v={V}"></script>\n',
    "corps": heros_page("Contact", "Écrire au secrétariat.",
                        "WhatsApp est le moyen le plus rapide. Le secrétariat répond en général dans la journée, et toujours sous 48 heures.",
                        [("/", "Accueil"), ("/contact", "Contact")]) + f"""
<section class="b-section" id="coordonnees" data-surface="cendre" aria-labelledby="titre-coordonnees">
 <div class="b-conteneur b-deux-colonnes">
  <div>
   <span class="b-surtitre">Coordonnées</span>
   <h2 class="b-h2" id="titre-coordonnees">Nous joindre</h2>
   <ul class="b-coords" style="margin-top:32px">
    <li><b>WhatsApp et téléphone</b><a href="tel:{TEL_LIEN}" id="c-tel">{TEL_AFFICHE}</a></li>
    <li><b>E-mail</b><a href="mailto:{EMAIL}" id="c-mail">{EMAIL}</a></li>
    <li><b>Siège</b><span>{ADRESSE}</span></li>
   </ul>
   <div class="b-actions" style="margin-top:24px"><a class="b-btn b-btn--principal" href="{WA}" target="_blank" rel="noopener noreferrer">Écrire sur WhatsApp</a><button class="b-btn b-btn--secondaire" type="button" data-b-copier="{ADRESSE}">Copier l'adresse pour Yango</button></div>
   <h3 class="b-h3" style="margin-top:40px">Suivre le mouvement</h3>
   <ul class="b-liste-puces b-reseaux" style="margin-top:16px">
    <li><a href="{WA_CHAINE}" target="_blank" rel="noopener noreferrer">Chaîne WhatsApp du mouvement</a></li>
    <li><a href="{WA_GROUPE}" target="_blank" rel="noopener noreferrer">Groupe WhatsApp des rassemblements</a></li>
    <li><a href="{WA}" target="_blank" rel="noopener noreferrer">Discussion WhatsApp avec le secrétariat</a></li>
    <li><a href="{TIKTOK}" target="_blank" rel="noopener noreferrer">TikTok @mouvement.sde</a></li>
    <li><a href="{FACEBOOK}" target="_blank" rel="noopener noreferrer">Page Facebook</a></li>
   </ul>
   <p class="b-alerte" id="rejoindre" style="margin-top:32px"><strong>Vous voulez devenir membre ?</strong>La demande d'adhésion a sa propre page : <a href="/rejoindre">rejoindre le mouvement</a>.</p>
  </div>
  <div>
   <form class="b-form" id="contact" method="post" data-b-engager data-b-confirmation="contact-confirmation" novalidate aria-labelledby="titre-formulaire">
    <h2 class="b-h3" id="titre-formulaire">Envoyer un message</h2>
    <div class="b-champ"><label for="c-objet">Votre demande</label><select id="c-objet" name="objet" data-b-requis="Choisissez l'objet de votre demande." aria-describedby="c-objet-erreur">
     <option value="">Choisir</option><option>Participer à un rassemblement</option><option>Rejoindre le mouvement</option><option>Demande de prière</option><option>Soutenir le mouvement</option><option>Autre question</option>
    </select><p class="b-erreur-champ" id="c-objet-erreur"></p></div>
    <div class="b-champ"><label for="c-nom">Prénom et nom</label><input id="c-nom" name="nom" autocomplete="name" data-b-requis="Indiquez votre prénom et votre nom." aria-describedby="c-nom-erreur"><p class="b-erreur-champ" id="c-nom-erreur"></p></div>
    <div class="b-ligne">
     <div class="b-champ"><label for="c-tel-form">Numéro WhatsApp</label><input id="c-tel-form" name="tel" type="tel" inputmode="tel" autocomplete="tel" value="+225 " data-b-requis="Indiquez votre numéro WhatsApp." aria-describedby="c-tel-form-aide c-tel-form-erreur"><p class="b-aide" id="c-tel-form-aide">Exemple : +225 07 78 68 95 73</p><p class="b-erreur-champ" id="c-tel-form-erreur"></p></div>
     <div class="b-champ"><label for="c-mail-form">E-mail <span class="b-obligatoire">(facultatif)</span></label><input id="c-mail-form" name="email" type="email" inputmode="email" autocomplete="email"></div>
    </div>
    <div class="b-champ"><label for="c-msg">Message</label><textarea id="c-msg" name="message" maxlength="2000" data-b-requis="Écrivez votre message." aria-describedby="c-msg-erreur"></textarea><p class="b-erreur-champ" id="c-msg-erreur"></p></div>
    <div class="b-piege" aria-hidden="true"><label for="c-site">Ne pas remplir</label><input id="c-site" name="piege" tabindex="-1" autocomplete="off"></div>
    <p class="b-aide sde-privacy-note">Vos informations servent uniquement à vous répondre et ne sont jamais publiées. <a href="/confidentialite">Confidentialité</a>.</p>
    <button class="b-btn b-btn--principal" type="submit">Envoyer</button>
    <p class="b-message-form" data-b-message role="status" aria-live="polite"></p>
   </form>
   <div class="b-confirmation" id="contact-confirmation" hidden>
    <h3>Message envoyé.</h3>
    <p>Le secrétariat vous répond sur WhatsApp, en général dans la journée et toujours sous 48 heures.</p>
    <p data-b-conf-ref></p>
   </div>
  </div>
 </div>
</section>
<section class="b-section" id="faq" data-surface="nuit" aria-labelledby="titre-faq">
 <div class="b-conteneur b-deux-colonnes">
  <div><span class="b-surtitre">Questions fréquentes</span><h2 class="b-h2" id="titre-faq">Avant de nous rejoindre</h2></div>
  <div class="b-faq">
   <details><summary>Dois-je quitter mon église ?</summary><div><p>Non. SDE est un mouvement interconfessionnel, pas une église. Vous gardez votre assemblée locale et servez avec le mouvement en plus.</p></div></details>
   <details><summary>Les rassemblements sont-ils payants ?</summary><div><p>Non. La TPA, Alpha 12, Oméga 12, IN FIRE et les rencontres sont gratuits et ouverts à tous.</p></div></details>
   <details><summary>Je ne suis pas à Abidjan. Puis-je participer ?</summary><div><p>Oui. Beaucoup de rassemblements ont lieu en ligne, et des points SDE existent à Tunis, Ouagadougou, Rome, Trois-Rivières et Washington D.C.</p></div></details>
   <details><summary>Comment suivre ma demande ?</summary><div><p>Avec la référence reçue après l'envoi, sur la page <a href="/rejoindre#suivi">Rejoindre</a>.</p></div></details>
   <details><summary>Que faites-vous de mes informations ?</summary><div><p>Elles servent uniquement à vous répondre et ne sont jamais publiées. Voir la <a href="/confidentialite">politique de confidentialité</a>.</p></div></details>
  </div>
 </div>
</section>
""",
}

# ---------------------------------------------------------------------------
# Soutenir
# ---------------------------------------------------------------------------
SOUTENIR = {
    "fichier": "soutenir.html", "chemin": "/soutenir",
    "pied_extra": f'<script defer src="/vitrine/sde-soutenir-statut.js?v={V}"></script>\n',
    "titre": "Soutenir le mouvement | Soldats de l'Éternel (SDE)",
    "description": "Soutenez IN FIRE, les missions humanitaires ou Soldiers Academy : choisissez une mission et recevez les modalités Wave, Orange Money, MTN ou Moov sur WhatsApp.",
    "og": "/vitrine/photos/veuves.jpg",
    "corps": heros_page("Soutenir", "Soutenir la mission.",
                        "Choisissez une mission et un montant : le secrétariat vous envoie sur WhatsApp le numéro de paiement vérifié et la référence à indiquer.",
                        [("/", "Accueil"), ("/soutenir", "Soutenir")]) + f"""
<section class="b-section" id="missions" data-surface="cendre" aria-labelledby="titre-missions">
 <div class="b-conteneur">
  <div class="b-entete-section"><span class="b-surtitre">Les missions</span><h2 class="b-h2" id="titre-missions">Ce que votre soutien rend possible</h2></div>
  <div class="b-grille b-grille--3">
   <article class="b-carte"><img class="b-carte-image" src="/vitrine/photos/hero-sde-640.webp" alt="Participants à un rassemblement SDE" width="640" height="426" loading="lazy"><div class="b-carte-corps"><h3>IN FIRE 2027</h3><p>Accueil, sonorisation et organisation de la prochaine conférence internationale.</p><a class="b-lien-fleche" href="#formulaire" data-b-projet="in-fire-2027">Soutenir IN FIRE</a></div></article>
   <article class="b-carte"><img class="b-carte-image" src="/vitrine/photos/veuves.jpg" alt="" width="640" height="400" loading="lazy"><div class="b-carte-corps"><h3>Missions humanitaires</h3><p>Vivres et accompagnement pour les veuves d'Abidjan et les orphelins de Daloa.</p><a class="b-lien-fleche" href="#formulaire" data-b-projet="missions-humanitaires">Soutenir les missions</a></div></article>
   <article class="b-carte"><img class="b-carte-image" src="/vitrine/illus/livre-academy.webp" alt="" width="640" height="400" loading="lazy"><div class="b-carte-corps"><h3>Soldiers Academy</h3><p>Formation des disciples et des responsables du mouvement.</p><a class="b-lien-fleche" href="#formulaire" data-b-projet="soldiers-academy">Soutenir la formation</a></div></article>
  </div>
 </div>
</section>
<section class="b-section" id="formulaire" data-surface="cendre" aria-labelledby="titre-formulaire" style="padding-top:0">
 <div class="b-conteneur b-deux-colonnes">
  <div>
   <span class="b-surtitre">Recevoir les modalités</span>
   <h2 class="b-h2" id="titre-formulaire">Votre soutien en trois étapes</h2>
   <ol class="b-verbes" style="margin-top:32px">
    <li><div><b>Vous choisissez</b><span>Une mission, un montant et votre moyen de paiement.</span></div></li>
    <li><div><b>Vous recevez</b><span>Sur WhatsApp, le numéro de paiement vérifié et une référence.</span></div></li>
    <li><div><b>Vous payez</b><span>Depuis votre téléphone, en indiquant la référence.</span></div></li>
   </ol>
   <p class="b-alerte" style="margin-top:32px"><strong>Paiement en ligne bientôt disponible</strong>Ce formulaire ne prélève aucune somme. Pour votre sécurité, payez uniquement au numéro envoyé par le secrétariat.</p>
  </div>
  <div>
   <form class="b-form" method="post" data-b-soutien novalidate aria-labelledby="titre-formulaire">
    <div class="b-champ"><label for="s-projet">Mission</label><select id="s-projet" name="projet"><option value="general">Soutien général du mouvement</option><option value="in-fire-2027">IN FIRE 2027</option><option value="missions-humanitaires">Missions humanitaires</option><option value="soldiers-academy">Soldiers Academy</option></select></div>
    <fieldset class="b-montants"><legend>Montant envisagé</legend>
     <label class="b-choix"><input type="radio" name="montant" value="5000"><span>5 000 FCFA</span></label>
     <label class="b-choix"><input type="radio" name="montant" value="10000"><span>10 000 FCFA</span></label>
     <label class="b-choix"><input type="radio" name="montant" value="25000"><span>25 000 FCFA</span></label>
     <label class="b-choix"><input type="radio" name="montant" value="autre"><span>Autre montant</span></label>
    </fieldset>
    <div class="b-champ" id="s-autre-zone" hidden><label for="s-autre">Autre montant (FCFA)</label><input id="s-autre" inputmode="numeric" autocomplete="off" aria-describedby="s-autre-aide"><p class="b-aide" id="s-autre-aide">Exemple : 15000</p></div>
    <fieldset class="b-canaux"><legend>Moyen de paiement</legend>
     <label class="b-choix"><input type="radio" name="canal" value="Wave"><span>Wave</span></label>
     <label class="b-choix"><input type="radio" name="canal" value="Orange Money"><span>Orange Money</span></label>
     <label class="b-choix"><input type="radio" name="canal" value="MTN MoMo"><span>MTN MoMo</span></label>
     <label class="b-choix"><input type="radio" name="canal" value="Moov Money"><span>Moov Money</span></label>
    </fieldset>
    <p class="b-resume" data-b-resume aria-live="polite"></p>
    <div class="b-champ"><label for="s-nom">Prénom et nom <span class="b-obligatoire">(facultatif)</span></label><input id="s-nom" autocomplete="name"></div>
    <div class="b-champ"><label for="s-tel">Numéro WhatsApp</label><input id="s-tel" type="tel" inputmode="tel" autocomplete="tel" value="+225 " aria-describedby="s-tel-aide s-tel-erreur"><p class="b-aide" id="s-tel-aide">Les modalités y seront envoyées. Exemple : +225 07 78 68 95 73</p><p class="b-erreur-champ" id="s-tel-erreur"></p></div>
    <div class="b-champ"><label for="s-mail">E-mail <span class="b-obligatoire">(facultatif, pour le reçu)</span></label><input id="s-mail" type="email" inputmode="email" autocomplete="email" aria-describedby="s-mail-erreur"><p class="b-erreur-champ" id="s-mail-erreur"></p></div>
    <div class="b-piege" aria-hidden="true"><label for="s-site">Ne pas remplir</label><input id="s-site" tabindex="-1" autocomplete="off"></div>
    <label class="b-case" for="s-accord"><input id="s-accord" type="checkbox" aria-describedby="s-accord-erreur"><span class="sde-privacy-note">J'accepte que le Mouvement SDE utilise ces informations pour m'envoyer les modalités (<a href="/confidentialite">confidentialité</a>).</span></label>
    <p class="b-erreur-champ" id="s-accord-erreur"></p>
    <button class="b-btn b-btn--principal" type="submit">Recevoir les modalités</button>
    <p class="b-message-form" data-b-message role="status" aria-live="polite"></p>
   </form>
   <div class="b-confirmation" id="s-confirmation" hidden>
    <h3>Merci pour votre générosité.</h3>
    <p>Vous recevrez sur WhatsApp le numéro de paiement vérifié et la référence à indiquer. Aucune somme n'a été prélevée.</p>
    <div class="b-actions"><a class="b-btn b-btn--secondaire" href="/transparence">Comment les dons sont utilisés</a></div>
   </div>
  </div>
 </div>
</section>
<section class="b-section b-section--serree" id="transparence" data-surface="nuit" aria-labelledby="titre-transparence">
 <div class="b-conteneur b-deux-colonnes">
  <div><span class="b-surtitre">Transparence</span><h2 class="b-h2" id="titre-transparence">Chaque don est confirmé et suivi.</h2></div>
  <div>
   <h3 class="b-h3" id="reglements" style="margin-bottom:16px">Moyens de paiement</h3>
   <ul class="b-liste-puces pay-liste" id="pay-liste" hidden><li><span>Wave</span> · <span class="pay-etat" data-canal="Wave">En préparation</span></li><li><span>Orange Money</span> · <span class="pay-etat" data-canal="Orange Money">En préparation</span></li><li><span>MTN Mobile Money</span> · <span class="pay-etat" data-canal="MTN Mobile Money">En préparation</span></li><li><span>Moov Money</span> · <span class="pay-etat" data-canal="Moov Money">En préparation</span></li></ul>
   <p class="b-aide" id="pay-note">Le paiement en ligne est en préparation. Le secrétariat vous communique les modalités vérifiées.</p>
  </div>
  <ul class="b-liste-puces" id="recus"><li>Aucun reçu n'est émis tant qu'un don n'est pas confirmé ; un reçu suit chaque paiement confirmé.</li><li>Les sommes collectées sont publiées après vérification, mission par mission.</li><li>Le secrétariat n'utilise que des numéros de paiement au nom du mouvement.</li><li><a href="/transparence">Lire nos engagements de transparence</a></li></ul>
 </div>
</section>
""",
}

# ---------------------------------------------------------------------------
# Soldiers TV
# ---------------------------------------------------------------------------
SOLDIERS_TV = {
    "fichier": "soldiers-tv.html", "chemin": "/soldiers-tv",
    "titre": "Soldiers TV, les vidéos | Soldats de l'Éternel (SDE)",
    "description": "Soldiers TV, les vidéos du Mouvement SDE : présentation du mouvement, IN FIRE, enseignements, louange avec Soldiers Voice et témoignages.",
    "og": "/vitrine/sde-presentation-2026-affiche.jpg",
    "icone": "/vitrine/logo-soldiers-tv.png",
    "corps": heros_page("Soldiers TV", "Soldiers TV, <em>voir le feu se répandre.</em>",
                        "Présentation du mouvement, IN FIRE, enseignements et louange : la chaîne vidéo officielle des Soldats de l'Éternel.",
                        [("/", "Accueil"), ("/soldiers-tv", "Soldiers TV")],
                        logo=("/vitrine/logo-soldiers-tv.png", "Logo Soldiers TV, chaîne du Mouvement SDE")) + """
<section class="b-section" id="a-la-une" data-surface="cendre" aria-labelledby="titre-une">
 <div class="b-conteneur">
  <div class="b-entete-section"><span class="b-surtitre">À la une</span><h2 class="b-h2" id="titre-une">Une parole, une vision, une mission</h2></div>
  <div class="b-lecteur">
   <figure style="margin:0">
    <video id="b-lecteur-video" controls preload="none" playsinline poster="/vitrine/sde-presentation-2026-affiche.jpg" width="1280" height="720" src="/vitrine/sde-presentation-2026.mp4">Votre navigateur ne lit pas cette vidéo.</video>
    <figcaption><strong id="b-lecteur-titre">Le Mouvement SDE en 73 secondes</strong><p id="b-lecteur-desc">La vision, l'organisation et la mission du mouvement. Vidéo sans son.</p></figcaption>
   </figure>
   <div>
    <h3 class="b-h3" style="margin-bottom:16px">Choisir une vidéo</h3>
    <div class="b-liste-lecture">
     <button type="button" aria-pressed="true" data-b-video="/vitrine/sde-presentation-2026.mp4" data-b-affiche="/vitrine/sde-presentation-2026-affiche.jpg" data-b-titre="Le Mouvement SDE en 73 secondes" data-b-desc="La vision, l'organisation et la mission du mouvement. Vidéo sans son."><span class="b-icone-lecture" aria-hidden="true">▶</span><span>Présentation du mouvement<small>1 min 13</small></span></button>
     <button type="button" aria-pressed="false" data-b-video="/vitrine/media/infire-teaser.mp4" data-b-affiche="/vitrine/illus/infire-banniere.webp" data-b-titre="IN FIRE · bande-annonce" data-b-desc="La conférence internationale annuelle pour le réveil spirituel des nations."><span class="b-icone-lecture" aria-hidden="true">▶</span><span>IN FIRE · bande-annonce<small>Conférence internationale</small></span></button>
    </div>
   </div>
  </div>
 </div>
</section>
<section class="b-section" id="rubriques" data-surface="nuit" aria-labelledby="titre-rubriques">
 <div class="b-conteneur">
  <div class="b-entete-section"><span class="b-surtitre">La médiathèque</span><h2 class="b-h2" id="titre-rubriques">Explorer</h2></div>
  <div class="b-grille b-grille--3">
   <article class="b-carte"><img class="b-carte-image" src="/vitrine/illus/livre-academy.webp" alt="" width="640" height="400" loading="lazy"><div class="b-carte-corps"><h3>Enseignements</h3><p>Messages, livres et ressources de formation.</p><a class="b-lien-fleche" href="/enseignements">Consulter</a></div></article>
   <article class="b-carte"><img class="b-carte-image" src="/vitrine/albums/infire/2025/infire-2025-01.webp" alt="" width="640" height="400" loading="lazy"><div class="b-carte-corps"><h3>IN FIRE en images</h3><p>Les albums des précédentes éditions.</p><a class="b-lien-fleche" href="/album-infire">Voir les albums</a></div></article>
   <article class="b-carte"><img class="b-carte-image" src="/vitrine/photos/chorale.jpg" alt="" width="640" height="400" loading="lazy"><div class="b-carte-corps"><h3>Soldiers Voice</h3><p>La louange du mouvement.</p><a class="b-lien-fleche" href="/soldiers-voice">Écouter</a></div></article>
  </div>
  <div data-b-publications="Soldiers TV" hidden><h3 class="b-h3" style="margin:48px 0 24px">Nouvelles vidéos</h3><div class="b-grille b-grille--3"></div></div>
  <p style="margin-top:32px"><a class="b-btn b-btn--secondaire" href="/mediatheque">Toute la médiathèque</a></p>
 </div>
</section>
""" + suite("Ne manquez aucune vidéo.", "Les nouvelles vidéos sont annoncées sur la chaîne WhatsApp et sur TikTok.",
            [(WA_CHAINE, "Suivre la chaîne WhatsApp", "b-btn--principal"), (TIKTOK, "TikTok @mouvement.sde", "b-btn--secondaire")]),
}

PAGES = [ACCUEIL, MOUVEMENT, PROGRAMMES, REJOINDRE, CONTACT, SOUTENIR, SOLDIERS_TV]

# Vidéos transmises par le secrétariat : le module existant ne les affiche que si le fichier est réellement en ligne.
MEDIAS_TRANSMIS = (f'<link rel="stylesheet" href="/vitrine/sde-media-archives.css?v={V}">\n'
                   f'<script defer src="/vitrine/sde-media-archives.js?v={V}"></script>\n')
for _p in (ACCUEIL, SOLDIERS_TV):
    _p["tete_extra"] = _p.get("tete_extra", "") + MEDIAS_TRANSMIS
# Feuille de route 2026–2028 : même script que l'ancienne page, styles dans braises.css.
MOUVEMENT["tete_extra"] = MOUVEMENT.get("tete_extra", "") + f'<script defer src="/vitrine/sde-roadmap.js?v={V}"></script>\n'
# Globe interactif de la présence internationale, avec la carte SVG comme repli sans JavaScript.
MOUVEMENT["tete_extra"] += (f'<link rel="stylesheet" href="/vitrine/globe-sde.css?v={V}">\n'
                            f'<script defer src="/vitrine/globe-sde.js?v={V}"></script>\n')


def main():
    for p in PAGES:
        if p.get("evenements"):
            p["tete_extra"] = p.get("tete_extra", "") + jsonld_evenements()
        html = tete(p) + "\n" + entete(p) + p["corps"] + "\n" + pied(p)
        # Une seule ligne d'accroche par page : les sur-titres de section sont retirés,
        # le titre de chaque section suffit (constat F52, pas de capitales en cascade).
        html = re.sub(r'<span class="b-surtitre">[^<]*</span>\s*', "", html)
        (SORTIE / p["fichier"]).write_text(html, encoding="utf-8")
        print("écrit", p["fichier"], len(html), "octets")


if __name__ == "__main__":
    main()
