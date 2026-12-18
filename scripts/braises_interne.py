#!/usr/bin/env python3
"""Pages internes « Le champ de braises » (refonte des pages secondaires, décembre 2026).

Chaque page garde son contenu, ses identifiants et ses formulaires (les scripts qui
envoient les demandes restent les mêmes). Seul l'habillage change : en-tête, menu,
pied de page et barre mobile communs aux pages refaites, palette et typographie
du système braises.

Les pages d'origine sont conservées dans scripts/braises-sources/ : le script part
toujours de ces sources, il peut donc être relancé sans rien abîmer.

Usage : python3 scripts/braises_interne.py
"""
import json
import re
import sys
from pathlib import Path

from bs4 import BeautifulSoup, NavigableString

sys.path.insert(0, str(Path(__file__).resolve().parent))
import braises_pages as bp  # noqa: E402

SOURCES = Path(__file__).resolve().parent / "braises-sources"

# fichier -> chemin public
PAGES = {
    "pole-reveil.html": "/pole-reveil",
    "pole-social.html": "/pole-social",
    "pole-logistique.html": "/pole-logistique",
    "pole-medias.html": "/pole-medias",
    "pole-formation.html": "/pole-formation",
    "prieres.html": "/priere",
    "aleph-12.html": "/aleph-12",
    "ressources.html": "/enseignements",
    "projets.html": "/missions",
    "missions-humanitaires.html": "/missions-humanitaires",
    "temoignages.html": "/temoignages",
    "mediatheque-publique.html": "/mediatheque",
    "plus.html": "/rubriques",
    "gouvernance.html": "/gouvernance",
    "transparence.html": "/transparence",
    "confidentialite.html": "/confidentialite",
    "rechercher.html": "/rechercher",
    "boutique.html": "/boutique",
    "calendrier.html": "/calendrier",
    "communaute.html": "/communaute",
    "reseau.html": "/reseau",
    "newsletter.html": "/newsletter",
    "soldiers-voice.html": "/soldiers-voice",
    "soldiers-award.html": "/soldiers-award",
}

# Mises à jour de contenu appliquées après conversion (faits confirmés par le mouvement).
RETOUCHES = {
    "calendrier.html": [
        ("<h3>ALEPH 12</h3>", "<h3>Alpha 12</h3>"),
        ("Découvrir ALEPH 12 →", "Découvrir Alpha 12 →"),
    ],
    "plus.html": [
        # La recherche de rubriques vivait dans l'ancien menu : elle est posée sur la page elle-même.
        ('<div class="sde-shell-directory-grid">',
         '<div class="b-champ b-filtre-rubriques"><label for="filtre-rubriques">Chercher une rubrique</label>'
         '<input type="search" id="filtre-rubriques" placeholder="Prière, Academy, dons…" autocomplete="off" data-b-filtre="#rubriques-grille">'
         '<p class="b-aide" role="status" aria-live="polite" data-b-filtre-statut></p></div>'
         '<div class="sde-shell-directory-grid" id="rubriques-grille">'),
    ],
    "projets.html": [
        # L'ancien lien menait vers une ancre disparue ; la contribution se fait sur la page Soutenir.
        ('href="/vitrine/rejoindre#contact"', 'href="/soutenir"'),
    ],
    "aleph-12.html": [
        # Aleph 12 s'appelle désormais Alpha 12 ; l'ancien logo violet et or n'est plus utilisé.
        ('<img class="b-heros-logo" src="/vitrine/photos/aleph-12-logo.webp" alt="" width="144" height="144">\n   ', ""),
        ("ALEPH 12 : La Présence de Dieu", "Alpha 12 : la présence de Dieu"),
        ('<span aria-current="page">ALEPH 12</span>', '<span aria-current="page">Alpha 12</span>'),
        ("Contacter le secrétariat pour ALEPH 12", "Contacter le secrétariat pour Alpha 12"),
    ],
}

# Scripts fonctionnels conservés tels quels (envoi des formulaires, médias publiés).
SCRIPTS_FONCTIONNELS = ["pole-page.js", "initiatives.js", "sde-academy-inscription.js",
                        "sde-media-archives.js", "sde-public-media.js", "subpage.js", "ressources-public.js",
                        "discovery.js", "sde-temoignages.js", "sde-cartes-reelles.js", "sde-hub.js",
                        "sde-public-directory.js", "sde-parcours-agenda.js", "sde-newsletter.js"]
CSS_FONCTIONNELS = ["sde-media-archives.css", "sde-public-media.css", "sde-cartes-reelles.css"]

EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u2700-\u27BF\u2190-\u21FF\u2660-\u2667]+")
SUFFIXE = " | Soldats de l'Éternel (SDE)"


def sans_emoji(texte):
    return EMOJI.sub("", texte).strip()


def titre_page(brut):
    base = re.split(r"\s+[|—–-]\s+", brut.strip())[0].strip()
    # Les moteurs coupent au-delà d'environ 70 caractères : suffixe court si besoin.
    return base + SUFFIXE if len(base + SUFFIXE) <= 70 else base + " | SDE"


def heros(soup, intro):
    """Transforme .sde-intro en héros braises (fil d'Ariane, titre, phrase, actions)."""
    h1 = intro.find("h1")
    titre = sans_emoji(h1.get_text(" ", strip=True)) if h1 else ""
    phrases = [p for p in intro.find_all("p", recursive=False) if "sde-kicker" not in (p.get("class") or [])]
    phrase = "".join(str(c) for c in phrases[0].contents) if phrases else ""
    sous_titre = intro.find("h2")
    kicker = intro.find("p", class_="sde-kicker")
    meta = f'<p class="b-meta b-heros-meta">{kicker.get_text(" ", strip=True)}</p>\n   ' if kicker else ""
    fil = ""
    crumbs = intro.find(class_="sde-crumbs")
    if crumbs:
        items = []
        for a in crumbs.find_all("a"):
            items.append(f'<li><a href="{a.get("href")}">{a.get_text(strip=True)}</a></li>')
        dernier = "".join(t for t in crumbs.find_all(string=True, recursive=False)).replace("·", "").strip()
        items.append(f'<li><span aria-current="page">{dernier or titre}</span></li>')
        fil = f'<nav class="b-ariane" aria-label="Fil d\'Ariane"><ol>{"".join(items)}</ol></nav>'
    logo = intro.find("img")
    image = ""
    if logo:
        image = f'<img class="b-heros-logo" src="{logo.get("src")}" alt="{logo.get("alt", "")}" width="144" height="144">\n   '
    actions = [a for a in intro.find_all("a") if not a.find_parent(class_="sde-crumbs")]
    boutons = "".join(f'<a class="b-btn b-btn--principal" href="{a.get("href")}">{sans_emoji(a.get_text(" ", strip=True)).replace("→", "").strip()}</a>' for a in actions)
    st = f'<p class="b-heros-sous-titre">{sous_titre.get_text(" ", strip=True)}</p>' if sous_titre else ""
    return f"""<section class="b-heros b-heros--page" data-surface="nuit" aria-labelledby="titre-page">
 <div class="b-heros-fond"></div><div class="b-braises-fixe"></div><canvas class="b-braises" aria-hidden="true"></canvas>
 <div class="b-conteneur">
  {fil}
  <div class="b-heros-contenu">
   {image}{meta}<h1 class="b-h1" id="titre-page">{titre}</h1>
   {st}<p class="b-heros-phrase">{phrase}</p>
   {f'<div class="b-actions">{boutons}</div>' if boutons else ''}
  </div>
 </div>
</section>"""


def surface(section):
    classes = section.get("class") or []
    if "sde-initiative-lead" in classes:
        return "nuit"
    if "sde-initiative-next" in classes or "sde-further" in classes:
        return "violet"
    if "sde-initiative-soft" in classes and not section.find("form"):
        return "nuit"
    return "cendre"


def heros_hub(soup, main):
    """Pages « hub » : fil d'Ariane en texte libre ou nav.hub-breadcrumb, puis .hub-hero."""
    hero = main.find(class_="hub-hero")
    liens = []
    nav = main.find(class_="hub-breadcrumb")
    zone = nav if nav else main
    for el in list(zone.children):
        if el is hero:
            break
        if getattr(el, "name", None) == "a":
            liens.append(f'<li><a href="{el.get("href")}">{el.get_text(strip=True)}</a></li>')
    titre = sans_emoji(hero.find("h1").get_text(" ", strip=True))
    accueil = '<li><a href="/">Accueil</a></li>'
    fil = ('<nav class="b-ariane" aria-label="Fil d\'Ariane"><ol>' + ("".join(liens) or accueil)
           + f'<li><span aria-current="page">{titre}</span></li></ol></nav>')
    kicker = hero.find(class_="hub-kicker")
    meta = f'<p class="b-meta b-heros-meta">{kicker.get_text(" ", strip=True).capitalize()}</p>\n   ' if kicker else ""
    lead = hero.find(class_="hub-lead")
    autres = "".join(f'<p class="b-heros-note">{p.decode_contents()}</p>' for p in hero.find_all("p") if p is not lead)
    return f"""<section class="b-heros b-heros--page" data-surface="nuit" aria-labelledby="titre-page">
 <div class="b-heros-fond"></div><div class="b-braises-fixe"></div><canvas class="b-braises" aria-hidden="true"></canvas>
 <div class="b-conteneur">
  {fil}
  <div class="b-heros-contenu">
   {meta}<h1 class="b-h1" id="titre-page">{titre}</h1>
   <p class="b-heros-phrase">{lead.decode_contents() if lead else ""}</p>{autres}
  </div>
 </div>
</section>"""


def habiller_hub(soup, main):
    hero = main.find(class_="hub-hero")
    contenu = []
    apres = False
    for el in list(main.children):
        if el is hero:
            apres = True
            continue
        if not apres or isinstance(el, NavigableString):
            continue
        contenu.append(el)
    for el in contenu:
        for h2 in el.find_all("h2") if hasattr(el, "find_all") else []:
            h2["class"] = (h2.get("class") or []) + ["b-h3-section"]
        for a in el.select(".hub-btn") if hasattr(el, "select") else []:
            a["class"] = (a.get("class") or []) + ["b-btn", "b-btn--principal"]
    corps = "".join(str(e) for e in contenu)
    return heros_hub(soup, main) + f'\n<section class="b-section b-prose" data-surface="cendre"><div class="b-conteneur hub-main">{corps}</div></section>'


def habiller(soup, main):
    if "hub-main" in (main.get("class") or []):
        return habiller_hub(soup, main)
    morceaux = []
    for el in list(main.children):
        if isinstance(el, NavigableString):
            continue
        classes = el.get("class") or []
        if "sde-intro" in classes:
            morceaux.append(heros(soup, el))
            continue
        if el.name == "nav":
            el["class"] = classes + ["b-sous-nav-liens"]
            for span in el.select(".sde-switcher-label"):
                span.decompose()
            morceaux.append(f'<div class="b-sous-nav" data-surface="cendre"><div class="b-conteneur">{el}</div></div>')
            continue
        if el.name in ("section", "div"):
            if "sde-media-anchor" in classes:
                morceaux.append(str(el))  # point d'ancrage des vidéos publiées
                continue
            el["class"] = classes + ["b-section"]
            el["data-surface"] = surface(el)
            for env in el.select(".enveloppe, .pg-block"):
                env["class"] = (env.get("class") or []) + ["b-conteneur"]
            if not el.select(".b-conteneur"):
                inner = soup.new_tag("div", attrs={"class": "b-conteneur"})
                for c in list(el.children):
                    inner.append(c.extract())
                el.append(inner)
            for h2 in el.find_all("h2"):
                h2["class"] = (h2.get("class") or []) + ["b-h2"]
            for k in el.select("p.sde-kicker, .tete-section .surtitre"):
                k.decompose()
            for c in el.select(".chapo"):
                c["class"] = (c.get("class") or []) + ["b-chapeau"]
            for a in el.select("a.bouton, .sde-projet-cta, .sde-lead-actions a"):
                a["class"] = (a.get("class") or []) + ["b-btn", "b-btn--principal"]
            for span in el.select(".sde-initiative-card > span:first-child"):
                if not sans_emoji(span.get_text()):
                    span.decompose()
            for h in el.find_all(["h2", "h3"]):
                for t in h.find_all(string=True):
                    if EMOJI.search(t):
                        t.replace_with(sans_emoji(t) if t.strip() else t)
            for a in el.select(".pg-btn, .sde-pole-cta"):
                a["class"] = (a.get("class") or []) + (["b-btn", "b-btn--principal"] if "plein" in a.get("class", []) or "sde-pole-cta" in a.get("class", []) else ["b-btn", "b-btn--secondaire"])
            for b in el.select(".sde-form-submit"):
                b["class"] = (b.get("class") or []) + ["b-btn", "b-btn--principal"]
            morceaux.append(str(el))
            continue
        morceaux.append(str(el))
    return "\n".join(morceaux)


def convertir(fichier, chemin):
    src = (SOURCES / fichier).read_text(encoding="utf-8")
    soup = BeautifulSoup(src, "html.parser")
    titre = titre_page(soup.title.get_text() if soup.title else fichier)
    desc = (soup.find("meta", attrs={"name": "description"}) or {}).get("content", "")
    og = (soup.find("meta", attrs={"property": "og:image"}) or {}).get("content", "")
    og = re.sub(r"^https?://[^/]+", "", og) or "/vitrine/photos/hero-sde-1280.jpg"
    extra = []
    for s in soup.find_all("script", attrs={"type": "application/ld+json"}):
        if s.get("id") != "sde-webpage-jsonld":
            extra.append(str(s))
    vus = set()
    for link in soup.find_all("link", rel="stylesheet"):
        nom = link.get("href", "").split("?")[0].rsplit("/", 1)[-1]
        if nom in CSS_FONCTIONNELS and nom not in vus:
            vus.add(nom)
            extra.append(f'<link rel="stylesheet" href="/vitrine/{nom}?v={bp.V}">')
    for script in soup.find_all("script", src=True):
        nom = script["src"].split("?")[0].rsplit("/", 1)[-1]
        if nom in SCRIPTS_FONCTIONNELS and nom not in vus:
            vus.add(nom)
            extra.append(f'<script defer src="/vitrine/{nom}?v={bp.V}"></script>')
    main = soup.find("main")
    corps = habiller(soup, main)
    p = {"fichier": fichier, "chemin": chemin, "titre": titre, "description": desc.replace('"', "&quot;"),
         "og": og, "tete_extra": "\n".join(extra) + "\n"}
    page_id = soup.body.get("data-sde-page", "") if soup.body else ""
    attr = f' data-sde-page="{page_id}"' if page_id else ""
    html = bp.tete(p) + "\n" + bp.entete(p).replace('<body class="b-page">', f'<body class="b-page b-page--interne"{attr}>', 1) + corps + "\n" + bp.pied(p)
    for avant, apres in RETOUCHES.get(fichier, []):
        if avant not in html:
            raise SystemExit(f"{fichier} : retouche introuvable : {avant[:60]}")
        html = html.replace(avant, apres)
    (bp.SORTIE / fichier).write_text(html, encoding="utf-8")
    print("écrit", fichier, len(html), "octets")


def main():
    for fichier, chemin in PAGES.items():
        convertir(fichier, chemin)


if __name__ == "__main__":
    main()
