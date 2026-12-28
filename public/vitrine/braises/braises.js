/* SDE — « Le champ de braises » : comportements du site public.
   Menu, braises du héros, prochain rassemblement, agenda, formulaires.
   Aucune dépendance obligatoire (GSAP et Lenis : mouvement.js).
   Tout reste lisible et utilisable sans JavaScript. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var BASE = doc.currentScript && doc.currentScript.src ? doc.currentScript.src.replace(/[^\/]*$/, "") : "";
  root.classList.add("b-js");

  var WHATSAPP = "2250778689573";
  var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var PAUSE_CLE = "sde-animations-pause";
  function pauseActive() { try { return localStorage.getItem(PAUSE_CLE) === "1"; } catch (e) { return false; } }
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function el(tag, attrs, texte) {
    var n = doc.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === "class") n.className = attrs[k]; else n.setAttribute(k, attrs[k]); }
    if (texte != null) n.textContent = texte;
    return n;
  }
  if (pauseActive()) root.classList.add("b-mouvement-pause");

  /* ---------- Menu (tiroir) ---------- */
  var tiroir = $("#b-tiroir"), boutonMenu = $("#b-menu-bouton"), dernierFocus = null;
  function ouvrirMenu() {
    if (!tiroir) return;
    dernierFocus = doc.activeElement;
    tiroir.setAttribute("data-ouvert", "1"); tiroir.removeAttribute("hidden");
    doc.body.classList.add("b-tiroir-actif");
    if (boutonMenu) boutonMenu.setAttribute("aria-expanded", "true");
    var f = $(".b-tiroir-fermer", tiroir); if (f) f.focus();
  }
  function fermerMenu() {
    if (!tiroir) return;
    tiroir.removeAttribute("data-ouvert"); tiroir.setAttribute("hidden", "");
    doc.body.classList.remove("b-tiroir-actif");
    if (boutonMenu) boutonMenu.setAttribute("aria-expanded", "false");
    if (dernierFocus && dernierFocus.focus) dernierFocus.focus();
  }
  if (boutonMenu) boutonMenu.addEventListener("click", ouvrirMenu);
  $$("[data-b-fermer-menu]").forEach(function (b) { b.addEventListener("click", fermerMenu); });
  if (tiroir) {
    tiroir.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); fermerMenu(); return; }
      if (e.key !== "Tab") return;
      var f = $$("a[href], button:not([disabled])", tiroir).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && doc.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && doc.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    $$("a", tiroir).forEach(function (a) { a.addEventListener("click", function () { if (a.hash && a.pathname === location.pathname) fermerMenu(); }); });
  }

  /* ---------- Page courante dans la navigation ---------- */
  var chemin = location.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "").replace(/\/vitrine\//, "/") || "/";
  $$("[data-b-nav] a").forEach(function (a) {
    var cible = a.getAttribute("href").split("#")[0];
    if (cible === chemin) a.setAttribute("aria-current", "page");
  });

  /* ---------- GSAP et Lenis : après la page, sauf connexion ou appareil limités ---------- */
  var mouvementPrevu = false;
  function prevoirMouvement() {
    if (mouvementPrevu || !BASE || reduit) return;
    var conn = navigator.connection || {};
    if (conn.saveData || /(^|-)[23]g$/.test(conn.effectiveType || "") || (navigator.deviceMemory && navigator.deviceMemory < 4)) return;
    mouvementPrevu = true;
    var souris = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var fichiers = ["lib/gsap.min.js", "lib/ScrollTrigger.min.js"].concat(souris ? ["lib/lenis.min.js"] : [], "mouvement.js");
    function charger() {
      fichiers.forEach(function (f) { var s = el("script", { src: BASE + f }); s.async = false; doc.head.append(s); });
    }
    function pret() {
      /* Souris : page au repos. Tactile : au premier geste. */
      if (souris) { if (window.requestIdleCallback) requestIdleCallback(charger, { timeout: 2000 }); else setTimeout(charger, 300); return; }
      var gestes = ["scroll", "touchstart"];
      function geste() { gestes.forEach(function (g) { window.removeEventListener(g, geste); }); charger(); }
      gestes.forEach(function (g) { window.addEventListener(g, geste, { passive: true }); });
    }
    if (doc.readyState === "complete") pret(); else window.addEventListener("load", pret, { once: true });
  }

  /* ---------- Pause des animations ---------- */
  function majPause() {
    var p = pauseActive();
    root.classList.toggle("b-mouvement-pause", p);
    $$("[data-b-pause]").forEach(function (b) {
      b.setAttribute("aria-pressed", p ? "true" : "false");
      b.textContent = p ? "Relancer les animations" : "Mettre les animations en pause";
    });
    if (window.SDEBraises) window.SDEBraises.etat(p);
    if (window.SDEMouvement) window.SDEMouvement.etat(p); else if (!p) prevoirMouvement();
  }
  $$("[data-b-pause]").forEach(function (b) {
    b.addEventListener("click", function () {
      try { localStorage.setItem(PAUSE_CLE, pauseActive() ? "0" : "1"); } catch (e) { /* stockage indisponible */ }
      majPause();
    });
  });

  /* ---------- Braises du héros ---------- */
  (function braises() {
    var canvas = $(".b-braises");
    if (!canvas || reduit) return;
    var conn = navigator.connection || {};
    if (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "") || (navigator.deviceMemory && navigator.deviceMemory < 4)) return;
    var ctx = canvas.getContext("2d"); if (!ctx) return;
    var heros = canvas.parentElement, w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var points = [], visible = true, actif = !pauseActive(), souffle = { x: -999, y: -999, t: 0 }, raf = 0, dernier = 0;
    var COULEURS = ["212,175,55", "224,122,63", "242,178,92", "139,58,58"];
    function taille() {
      var r = heros.getBoundingClientRect(); w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(140, Math.max(50, w * h / 9000)));
      points = []; for (var i = 0; i < n; i++) points.push(nouveau(true));
    }
    function nouveau(partout) {
      return { x: Math.random() * w, y: partout ? h * (0.35 + Math.random() * 0.65) : h + 10, r: 0.6 + Math.random() * 2.1,
        vy: 0.12 + Math.random() * 0.38, vx: (Math.random() - 0.5) * 0.18, ph: Math.random() * 6.283, c: COULEURS[(Math.random() * COULEURS.length) | 0], vie: 0.4 + Math.random() * 0.6 };
    }
    function image(t) {
      raf = 0; if (!actif || !visible) return;
      var dt = Math.min(48, t - (dernier || t)); dernier = t;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      var attise = Math.max(0, 1 - (t - souffle.t) / 900);
      for (var i = 0; i < points.length; i++) {
        var p = points[i];
        var dx = p.x - souffle.x, dy = p.y - souffle.y, d2 = dx * dx + dy * dy, proche = attise > 0 && d2 < 26000 ? (1 - d2 / 26000) * attise : 0;
        p.y -= (p.vy + proche * 1.4) * dt * 0.06;
        p.x += (p.vx + Math.sin(t / 1400 + p.ph) * 0.12 + (proche ? dx / 900 : 0)) * dt * 0.06;
        var hauteur = p.y / h;
        if (p.y < h * 0.05 || p.x < -10 || p.x > w + 10) { points[i] = nouveau(false); continue; }
        var lueur = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t / 900 + p.ph))) * Math.min(1, hauteur * 1.6) * p.vie + proche * 0.6;
        var rr = p.r * (1 + proche);
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr * 5);
        g.addColorStop(0, "rgba(" + p.c + "," + Math.min(1, lueur) + ")");
        g.addColorStop(1, "rgba(" + p.c + ",0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, rr * 5, 0, 6.283); ctx.fill();
      }
      raf = requestAnimationFrame(image);
    }
    function relancer() { if (!raf && actif && visible) { dernier = 0; raf = requestAnimationFrame(image); } }
    taille();
    heros.classList.add("b-braises-actives");
    var minuteur; window.addEventListener("resize", function () { clearTimeout(minuteur); minuteur = setTimeout(taille, 200); }, { passive: true });
    function attiser(x, y) { var r = canvas.getBoundingClientRect(); souffle.x = x - r.left; souffle.y = y - r.top; souffle.t = performance.now(); }
    heros.addEventListener("pointermove", function (e) { attiser(e.clientX, e.clientY); }, { passive: true });
    heros.addEventListener("touchstart", function (e) { var t = e.touches[0]; if (t) attiser(t.clientX, t.clientY); }, { passive: true });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; relancer(); }).observe(heros);
    doc.addEventListener("visibilitychange", function () { visible = !doc.hidden; relancer(); });
    window.SDEBraises = { etat: function (pause) { actif = !pause; if (!actif) ctx.clearRect(0, 0, w, h); heros.classList.toggle("b-braises-actives", actif); relancer(); } };
    relancer();
  })();
  majPause();

  /* ---------- Révélation au défilement ---------- */
  (function () {
    /* Les grilles statiques sans révélation propre (pôles, projets, ressources) en reçoivent une. */
    $$("main .b-grille, main .b-fiche").forEach(function (g) {
      if (g.closest("[data-b-publications]") || g.closest(".b-revele") || g.querySelector(".b-revele")) return;
      g.classList.add("b-revele");
    });
    var CASCADES = ["b-grille", "b-mosaique", "b-preuves", "b-chronologie", "b-pays", "b-portes"];
    var cibles = $$(".b-revele");
    if (!cibles.length) return;
    cibles.forEach(function (c) {
      /* Grille révélée en bloc : ses éléments arrivent l'un après l'autre. */
      if (CASCADES.some(function (k) { return c.classList.contains(k); })) {
        c.classList.add("b-cascade");
        Array.prototype.forEach.call(c.children, function (x, i) { x.style.setProperty("--b-i", Math.min(i, 8)); });
      }
      /* Éléments révélés côte à côte (cartes, portes, leaders) : léger décalage entre voisins. */
      var voisins = c.parentElement ? Array.prototype.filter.call(c.parentElement.children, function (x) { return x.classList.contains("b-revele"); }) : [];
      if (voisins.length > 1 && !c.style.getPropertyValue("--b-i")) c.style.setProperty("--b-i", Math.min(voisins.indexOf(c), 5));
      $$(".b-verbes li", c).forEach(function (li, i) { li.style.setProperty("--b-v", i); });
    });
    function vu(c) {
      c.classList.add("b-vu");
      /* Fin de l'apparition : les survols redeviennent immédiats. */
      setTimeout(function () { c.classList.add("b-fini"); }, reduit ? 0 : 2200);
    }
    if (!("IntersectionObserver" in window) || reduit) { cibles.forEach(vu); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { vu(e.target); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    cibles.forEach(function (c) { io.observe(c); });
  })();

  /* ---------- Chiffres animés ---------- */
  /* Le chiffre réel est écrit dans la page : sans script, il s'affiche tel quel.
     Les lecteurs d'écran lisent toujours la valeur finale, jamais les valeurs intermédiaires. */
  (function compteurs() {
    var cibles = $$(".b-preuve > b, [data-b-compteur]");
    if (!cibles.length) return;
    function espaces(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f"); }
    var items = [];
    cibles.forEach(function (b) {
      var texte = b.textContent.trim(), m = /^(\D*?)(\d[\d\s\u202f]*)(\D*)$/.exec(texte);
      if (!m) return;
      var fin = Number(m[2].replace(/\D/g, ""));
      if (!fin) return;
      var visible = el("span", { class: "b-compteur", "aria-hidden": "true" }, texte);
      b.textContent = ""; b.append(visible, el("span", { class: "b-sr" }, texte));
      items.push({ b: b, span: visible, avant: m[1], apres: m[3], fin: fin, texte: texte });
    });
    if (!items.length) return;
    function jouer(x) {
      if (x.joue) return; x.joue = true;
      if (reduit || pauseActive()) return;
      /* Largeur réservée : le chiffre qui défile ne déplace pas la mise en page. */
      x.span.style.minWidth = x.span.getBoundingClientRect().width + "px";
      var duree = 1600 + Math.min(900, x.fin * 2), t0 = 0;
      function pas(t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - p, 4);
        x.span.textContent = x.avant + espaces(Math.round(x.fin * e)) + x.apres;
        if (p < 1 && !pauseActive()) requestAnimationFrame(pas);
        else { x.span.textContent = x.texte; x.span.classList.add("b-compteur-fini"); }
      }
      x.span.textContent = x.avant + "0" + x.apres;
      requestAnimationFrame(pas);
    }
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (!e.isIntersecting) return; items.forEach(function (x) { if (x.b === e.target) jouer(x); }); io.unobserve(e.target); });
    }, { threshold: 0.6 });
    items.forEach(function (x) { io.observe(x.b); });
  })();

  /* ---------- En-tête au défilement ---------- */
  (function () {
    var actif = false, attente = false;
    function maj() { attente = false; var a = (window.scrollY || root.scrollTop) > 12; if (a !== actif) { actif = a; root.classList.toggle("b-defile", a); } }
    window.addEventListener("scroll", function () { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
    maj();
  })();

  /* ---------- Dates ---------- */
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  function abidjan(d) { return new Date(d.getTime()); } /* Abidjan = UTC+0 toute l'année */
  function dateLongue(d) { d = abidjan(d); return JOURS[d.getUTCDay()] + " " + d.getUTCDate() + " " + MOIS[d.getUTCMonth()] + " " + d.getUTCFullYear(); }
  function heure(d) { d = abidjan(d); var m = d.getUTCMinutes(); return d.getUTCHours() + "h" + (m < 10 ? "0" : "") + m; }
  function quand(e) {
    var a = new Date(e.debut), b = new Date(e.fin || e.debut);
    if (e.plusieursJours) return "Du " + a.getUTCDate() + (a.getUTCMonth() === b.getUTCMonth() ? "" : " " + MOIS[a.getUTCMonth()]) + " au " + b.getUTCDate() + " " + MOIS[b.getUTCMonth()] + " " + b.getUTCFullYear();
    var t = dateLongue(a); return t.charAt(0).toUpperCase() + t.slice(1) + " · " + heure(a) + " (heure d'Abidjan)";
  }

  /* ---------- Rassemblements ---------- */
  var donnees = null;
  function chargerEvenements() {
    if (donnees) return donnees;
    donnees = fetch("/vitrine/braises/evenements.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : { evenements: [] }; })
      .catch(function () { return { evenements: [] }; })
      .then(function (d) {
        var maintenant = Date.now();
        d = d && typeof d === "object" ? d : {};
        d.passes = [];
        d.evenements = (Array.isArray(d.evenements) ? d.evenements : []).filter(function (e) {
          if (!e || typeof e !== "object" || !e.id || !e.titre || isNaN(Date.parse(e.debut))) return false;
          var fin = Date.parse(e.fin || e.debut); if (isNaN(fin)) fin = Date.parse(e.debut);
          if (fin <= maintenant) d.passes.push(e);
          return fin > maintenant;
        })
          .sort(function (a, b) { return new Date(a.debut) - new Date(b.debut); });
        return d;
      });
    return donnees;
  }

  function decompte(cible, e) {
    var debut = new Date(e.debut).getTime(), fin = new Date(e.fin || e.debut).getTime();
    var cases = {};
    ["jours", "heures", "minutes"].forEach(function (k) {
      var d = el("div"), b = el("b", null, "0"), s = el("span", null, k);
      d.append(b, s); cible.append(d); cases[k] = b;
    });
    var annonce = el("span", { class: "b-sr", "aria-live": "polite" }); cible.append(annonce);
    function maj() {
      var reste = debut - Date.now();
      if (reste <= 0) {
        cible.textContent = "";
        cible.append(el("b", { style: "font:600 1.5rem/1 var(--f-titre);color:#fff" }, Date.now() < fin ? "En cours maintenant" : "Terminé"));
        return false;
      }
      var j = Math.floor(reste / 86400000), h = Math.floor(reste / 3600000) % 24, m = Math.floor(reste / 60000) % 60;
      [["jours", j], ["heures", h], ["minutes", m]].forEach(function (c) {
        var b = cases[c[0]], v = String(c[1]);
        if (b.textContent === v) return;
        b.textContent = v;
        /* Chaque chiffre qui change tombe doucement à sa place. */
        b.classList.remove("b-tic"); void b.offsetWidth; b.classList.add("b-tic");
      });
      cible.setAttribute("aria-label", "Commence dans " + j + " jours, " + h + " heures et " + m + " minutes");
      return true;
    }
    if (maj()) { var iv = setInterval(function () { if (!maj()) clearInterval(iv); }, 30000); }
  }

  (function bandeau() {
    var zone = $("[data-b-bandeau]");
    if (!zone) return;
    zone.classList.add("b-bandeau--attente"); zone.hidden = false;
    chargerEvenements().then(function (d) {
      var e = d.evenements[0];
      zone.classList.remove("b-bandeau--attente");
      if (!e) { zone.setAttribute("data-b-vide", ""); zone.hidden = true; return; }
      $("[data-b-bandeau-titre]", zone).textContent = e.titre;
      $("[data-b-bandeau-quand]", zone).textContent = quand(e) + " · " + e.lieu;
      var c = $("[data-b-decompte]", zone); if (c) { c.textContent = ""; decompte(c, e); }
      var b = $("[data-b-participer]", zone); if (b) b.setAttribute("data-b-participer", e.id);
      zone.hidden = false;
    });
  })();

  /* Cartes de rassemblement : prochaine date réelle */
  chargerEvenements().then(function (d) {
    $$("[data-b-prochaine]").forEach(function (n) {
      var e = d.evenements.filter(function (x) { return x.id.indexOf(n.getAttribute("data-b-prochaine")) === 0; })[0];
      if (!e) {
        /* Rien à venir : la date passée est annoncée comme telle. */
        var p = d.passes.filter(function (x) { return x.id.indexOf(n.getAttribute("data-b-prochaine")) === 0; }).pop();
        if (!p || /^Dernière édition/.test(n.textContent.trim())) return;
        var j = quand(p).split(" · ")[0];
        n.textContent = "Dernière édition : " + j.charAt(0).toLowerCase() + j.slice(1);
        return;
      }
      n.textContent = "";
      n.append(el("time", { datetime: e.debut }, quand(e)));
    });
  });

  /* On ne s'inscrit plus à un rassemblement terminé. */
  chargerEvenements().then(function (d) {
    (d.passes || []).forEach(function (e) { $$('[data-b-participer="' + e.id + '"]').forEach(function (b) { b.hidden = true; }); });
  });

  /* ---------- Agenda (programmes) ---------- */
  (function agenda() {
    var liste = $("[data-b-agenda]");
    if (!liste) return;
    Promise.all([
      chargerEvenements(),
      fetch("/api/public", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { evenements: [] }; }).catch(function () { return { evenements: [] }; })
    ]).then(function (res) {
      var items = res[0].evenements.map(function (e) { return { phare: e, debut: new Date(e.debut), titre: e.titre, lieu: e.lieu, texte: e.resume, page: e.page }; });
      var titres = items.map(function (x) { return x.titre.toLowerCase(); });
      (res[1].evenements || []).forEach(function (e) {
        if (!/^\d{4}-\d\d-\d\d$/.test(e.date || "")) return;
        var jourPhare = items.some(function (x) { return x.debut.toISOString().slice(0, 10) === e.date; });
        if (jourPhare || titres.some(function (t) { return t.indexOf(String(e.titre || "").toLowerCase().slice(0, 12)) >= 0; })) return; /* doublon d'un rassemblement déjà présenté */
        var h = /^(\d{1,2})[h:](\d{2})?/.exec(e.heure || "");
        var d = new Date(e.date + "T" + (h ? ("0" + h[1]).slice(-2) + ":" + (h[2] || "00") : "12:00") + ":00Z");
        items.push({ debut: d, titre: e.titre, lieu: e.lieu || "Abidjan", texte: e.description, heure: !!h, type: e.type });
      });
      items.sort(function (a, b) { return a.debut - b.debut; });
      liste.textContent = "";
      if (!items.length) { liste.append(el("li", { class: "b-vide" }, "Aucun rassemblement public n'est annoncé pour le moment. Suivez la chaîne WhatsApp du mouvement pour être prévenu.")); return; }
      items.forEach(function (x) {
        var li = el("li", { class: "b-rdv" });
        var date = el("div", { class: "b-rdv-date" });
        date.append(el("b", null, String(x.debut.getUTCDate())), el("span", null, MOIS[x.debut.getUTCMonth()].slice(0, 4) + ". " + x.debut.getUTCFullYear()));
        var corps = el("div");
        corps.append(el("h3", null, x.titre));
        corps.append(el("p", null, (x.phare ? quand(x.phare) : dateLongue(x.debut) + (x.heure ? " · " + heure(x.debut) : "")) + (x.lieu ? " · " + x.lieu : "")));
        if (x.texte) corps.append(el("p", null, x.texte));
        var act = el("div", { class: "b-actions" });
        var bouton = el("button", { type: "button", class: "b-btn b-btn--principal", "data-b-participer": x.phare ? x.phare.id : "" }, "Je participe");
        if (!x.phare) bouton.setAttribute("data-b-titre", x.titre + " — " + dateLongue(x.debut));
        act.append(bouton);
        if (x.page && x.page.indexOf("/programmes") !== 0) act.append(el("a", { class: "b-btn b-btn--secondaire", href: x.page }, "Voir la fiche"));
        li.append(date, corps, act); liste.append(li);
      });
    });
  })();

  /* ---------- Envoi commun ---------- */
  function envoyer(url, corps) {
    return fetch(url, { method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin", body: JSON.stringify(corps) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok && d.ok !== false, d: d, statut: r.status }; }); });
  }
  function chargement(bouton, oui, texte) {
    if (!bouton) return;
    if (oui) { bouton.dataset.texte = bouton.textContent; bouton.textContent = texte || "Envoi en cours…"; bouton.disabled = true; bouton.setAttribute("data-chargement", "1"); }
    else { bouton.textContent = bouton.dataset.texte || bouton.textContent; bouton.disabled = false; bouton.removeAttribute("data-chargement"); }
  }
  function erreurChamp(champ, msg) {
    var zone = doc.getElementById(champ.id + "-erreur");
    champ.setAttribute("aria-invalid", msg ? "true" : "false");
    if (zone) zone.textContent = msg || "";
  }
  function telValide(v) { return String(v || "").replace(/\D/g, "").length >= 8; }
  function lienWhatsApp(texte) { return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(texte); }
  function echec(zone, message, texteWhatsApp) {
    zone.textContent = "";
    zone.setAttribute("data-etat", "erreur");
    zone.append(doc.createTextNode(message + " Vos informations sont conservées dans le formulaire. "));
    var a = el("a", { href: lienWhatsApp(texteWhatsApp), target: "_blank", rel: "noopener" }, "Envoyer plutôt sur WhatsApp");
    zone.append(a);
  }

  /* ---------- Fichier calendrier ---------- */
  function ics(e) {
    function f(d) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); }
    var debut = new Date(e.debut), fin = new Date(e.fin || (debut.getTime() + 2 * 3600000));
    var lignes = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mouvement SDE//FR", "BEGIN:VEVENT", "UID:" + e.id + "@mouvement-sde.org",
      "DTSTAMP:" + f(new Date()), "DTSTART:" + f(debut), "DTEND:" + f(fin), "SUMMARY:" + e.titre, "LOCATION:" + (e.lienEnLigne || e.lieu),
      "DESCRIPTION:" + (e.resume || "") + (e.lienEnLigne ? "\\nLien : " + e.lienEnLigne : ""), "URL:https://mouvement-sde.org" + (e.page || "/programmes"),
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:" + e.titre + " demain", "END:VALARM",
      "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:" + e.titre + " dans une heure", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"];
    return URL.createObjectURL(new Blob([lignes.join("\r\n")], { type: "text/calendar" }));
  }

  /* ---------- Inscription à un rassemblement (dialogue) ---------- */
  (function participation() {
    var dlg = $("#b-dialogue-participer");
    if (!dlg) return;
    var form = $("form", dlg), titre = $("[data-b-dlg-titre]", dlg), quandEl = $("[data-b-dlg-quand]", dlg), conf = $("[data-b-confirmation]", dlg), msg = $("[data-b-message]", dlg);
    var courant = null;
    function ouvrir(evt) {
      courant = evt; form.hidden = false; conf.hidden = true; msg.textContent = ""; msg.removeAttribute("data-etat");
      titre.textContent = evt.titre;
      quandEl.textContent = evt.debut ? quand(evt) + " · " + evt.lieu : "";
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
      var p = $("#p-nom", dlg); if (p) setTimeout(function () { p.focus(); }, 30);
    }
    doc.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-b-participer]") : null;
      if (!b) return;
      e.preventDefault();
      var id = b.getAttribute("data-b-participer");
      chargerEvenements().then(function (d) {
        var evt = d.evenements.filter(function (x) { return x.id === id; })[0];
        if (!evt) evt = { id: "rdv", titre: b.getAttribute("data-b-titre") || "Prochain rassemblement", lieu: "", enLigne: false };
        evt.groupe = d.groupeWhatsApp;
        ouvrir(evt);
      });
    });
    $$("[data-b-fermer-dialogue]", dlg).forEach(function (b) { b.addEventListener("click", function () { dlg.close ? dlg.close() : dlg.removeAttribute("open"); }); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var nom = $("#p-nom", form), tel = $("#p-tel", form), ville = $("#p-ville", form), piege = $("#p-site", form);
      erreurChamp(nom, nom.value.trim() ? "" : "Indiquez votre prénom et votre nom.");
      erreurChamp(tel, telValide(tel.value) ? "" : "Indiquez un numéro WhatsApp, par exemple +225 07 78 68 95 73.");
      if (!nom.value.trim()) { nom.focus(); return; }
      if (!telValide(tel.value)) { tel.focus(); return; }
      var bouton = $("button[type=submit]", form); chargement(bouton, true);
      var texte = "Inscription : " + courant.titre + ". " + nom.value.trim() + " · " + tel.value.trim() + (ville.value.trim() ? " · " + ville.value.trim() : "");
      envoyer("/api/engager", { objet: "Inscription — " + courant.titre, nom: nom.value.trim(), tel: tel.value.trim(), ville: ville.value.trim(),
        message: "Inscription au rassemblement : " + courant.titre + (courant.debut ? " (" + quand(courant) + ")" : ""), piege: piege.value, source: "mouvement-sde.org" + location.pathname })
        .then(function (x) {
          if (!x.ok) { echec(msg, (x.d && x.d.message) || "L'inscription n'a pas pu être envoyée.", texte); return; }
          form.hidden = true; conf.hidden = false;
          $("[data-b-conf-nom]", conf).textContent = nom.value.trim().split(" ")[0];
          var zone = $("[data-b-conf-actions]", conf); zone.textContent = "";
          var infos = $("[data-b-conf-infos]", conf);
          if (courant.enLigne) {
            infos.textContent = courant.lienEnLigne ? "Voici le lien de la réunion. Gardez-le : il sert le jour J." : "Le lien de la réunion est publié dans le groupe WhatsApp du mouvement avant le début.";
            if (courant.lienEnLigne) zone.append(el("a", { class: "b-btn b-btn--principal", href: courant.lienEnLigne, target: "_blank", rel: "noopener" }, "Rejoindre la réunion"));
            if (courant.groupe) zone.append(el("a", { class: "b-btn b-btn--secondaire", href: courant.groupe, target: "_blank", rel: "noopener" }, "Rejoindre le groupe WhatsApp"));
          } else {
            infos.textContent = courant.lieu ? "Rendez-vous : " + courant.lieu + "." : "Le secrétariat vous écrit sur WhatsApp avec les détails.";
          }
          if (courant.debut) zone.append(el("a", { class: "b-btn b-btn--secondaire", href: ics(courant), download: courant.id + ".ics" }, "Ajouter à mon calendrier"));
          if (x.d && x.d.reference) $("[data-b-conf-ref]", conf).textContent = "Référence de votre inscription : " + x.d.reference + ".";
          var h = $("h3", conf); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
        })
        .catch(function () { echec(msg, "La connexion a échoué.", texte); })
        .then(function () { chargement(bouton, false); });
    });
  })();

  /* ---------- Formulaires de contact et d'adhésion (/api/engager) ---------- */
  $$("form[data-b-engager]").forEach(function (form) {
    var msg = $("[data-b-message]", form), conf = doc.getElementById(form.getAttribute("data-b-confirmation"));
    var params = new URLSearchParams(location.search);
    var objetParam = params.get("objet");
    var choixObjet = $("[name=objet]", form);
    if (objetParam && choixObjet && choixObjet.tagName === "SELECT") {
      var ok = $$("option", choixObjet).some(function (o) { return o.value === objetParam; });
      if (!ok && /tpa|tpm|travers|rassembl|inscri|aleph|alpha|om[ée]ga|je[uû]ne|in fire|holy|brunch/i.test(objetParam)) choixObjet.value = "Participer à un rassemblement";
      else if (!ok && /membre|adh[ée]sion|rejoindre/i.test(objetParam)) choixObjet.value = "Rejoindre le mouvement";
      else if (!ok && /pri[èe]re|intercession/i.test(objetParam)) choixObjet.value = "Demande de prière";
      else if (!ok && /don|soutien|soutenir/i.test(objetParam)) choixObjet.value = "Soutenir le mouvement";
      var msgObjet = $("[name=message]", form);
      if (msgObjet && !msgObjet.value && !ok) msgObjet.value = "Au sujet de : " + objetParam + "\n";
      else if (ok) choixObjet.value = objetParam;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var premier = null;
      $$("[data-b-requis]", form).forEach(function (c) {
        var vide = c.type === "checkbox" ? !c.checked : !c.value.trim();
        var m = vide ? c.getAttribute("data-b-requis") : "";
        if (!m && c.type === "tel" && !telValide(c.value)) m = "Indiquez un numéro WhatsApp complet, par exemple +225 07 78 68 95 73.";
        if (!m && c.type === "email" && c.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.value)) m = "Indiquez une adresse e-mail valide, par exemple nom@gmail.com.";
        erreurChamp(c, m); if (m && !premier) premier = c;
      });
      if (premier) { premier.focus(); return; }
      var data = {}; $$("input, select, textarea", form).forEach(function (c) { if (c.name && c.type !== "checkbox") data[c.name] = c.value.trim(); });
      data.source = "mouvement-sde.org" + location.pathname;
      var bouton = $("button[type=submit]", form); chargement(bouton, true);
      var texte = (data.objet || "Message") + " — " + (data.nom || "") + " · " + (data.tel || "") + (data.message ? " · " + data.message : "");
      envoyer("/api/engager", data).then(function (x) {
        if (!x.ok) { echec(msg, (x.d && x.d.message) || "Votre demande n'a pas pu être envoyée.", texte); return; }
        form.hidden = true;
        if (conf) {
          conf.hidden = false;
          var r = $("[data-b-conf-ref]", conf); if (r && x.d.reference) r.textContent = "Référence de votre demande : " + x.d.reference + ". Elle vous permet d'en suivre l'état plus bas.";
          var h = $("h3", conf); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
        }
      }).catch(function () { echec(msg, "La connexion a échoué.", texte); })
        .then(function () { chargement(bouton, false); });
    });
  });

  /* ---------- Soutien (/api/sde-demarches) ---------- */
  (function soutien() {
    var form = $("form[data-b-soutien]");
    if (!form) return;
    var params = new URLSearchParams(location.search), resume = $("[data-b-resume]", form), msg = $("[data-b-message]", form);
    var montant = params.get("montant"), canal = params.get("canal"), projet = params.get("projet");
    if (montant) {
      var r = $('input[name=montant][value="' + montant.replace(/\D/g, "") + '"]', form);
      if (r) r.checked = true; else { var autre = $("input[name=montant][value=autre]", form); if (autre) autre.checked = true; $("#s-autre", form).value = montant.replace(/\D/g, ""); }
    }
    if (canal) { var c = $('input[name=canal][value="' + canal + '"]', form); if (c) c.checked = true; }
    if (projet) { var p = $("#s-projet", form); if (p) p.value = projet; }
    $$("[data-b-projet]").forEach(function (a) { a.addEventListener("click", function () { var p = $("#s-projet", form); if (p) { p.value = a.getAttribute("data-b-projet"); majResume(); } }); });
    function valeurMontant() {
      var m = $("input[name=montant]:checked", form);
      if (!m) return 0;
      return m.value === "autre" ? Number(($("#s-autre", form).value || "0").replace(/\D/g, "")) : Number(m.value);
    }
    function nomCanal() { var c = $("input[name=canal]:checked", form); return c ? c.value : ""; }
    function nomProjet() { var p = $("#s-projet", form); return p ? p.options[p.selectedIndex].text : ""; }
    function fcfa(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " FCFA"; }
    function majResume() {
      var autre = $("input[name=montant][value=autre]", form), zone = $("#s-autre-zone", form);
      if (zone) zone.hidden = !(autre && autre.checked);
      var m = valeurMontant(), c = nomCanal();
      resume.textContent = (m || c) ? "Vous avez choisi : " + nomProjet() + (m ? " · " + fcfa(m) : "") + (c ? " · " + c : "") : "";
    }
    form.addEventListener("change", majResume); form.addEventListener("input", majResume); majResume();
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var nom = $("#s-nom", form), tel = $("#s-tel", form), mail = $("#s-mail", form), accord = $("#s-accord", form);
      erreurChamp(tel, telValide(tel.value) ? "" : "Indiquez un numéro WhatsApp, par exemple +225 07 78 68 95 73 : les modalités y seront envoyées.");
      erreurChamp(mail, !mail.value || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail.value) ? "" : "Adresse e-mail invalide, par exemple nom@gmail.com.");
      erreurChamp(accord, accord.checked ? "" : "Votre accord est nécessaire pour que le secrétariat vous réponde.");
      var faux = [tel, mail, accord].filter(function (x) { return x.getAttribute("aria-invalid") === "true"; })[0];
      if (faux) { faux.focus(); return; }
      var m = valeurMontant(), c = nomCanal();
      var corps = { type: "soutien", nom: nom.value.trim(), email: mail.value.trim(), tel: tel.value.trim(), projet: $("#s-projet", form).value, montant: m,
        message: "Je souhaite recevoir les modalités pour soutenir « " + nomProjet() + " »" + (m ? " : " + fcfa(m) : "") + (c ? " par " + c : "") + ". WhatsApp : " + tel.value.trim() + ".",
        consentement: true, site_web: $("#s-site", form).value };
      var bouton = $("button[type=submit]", form); chargement(bouton, true);
      envoyer("/api/sde-demarches", corps).then(function (x) {
        if (!x.ok) { echec(msg, (x.d && x.d.message) || "La demande n'a pas pu être envoyée.", corps.message); return; }
        form.hidden = true; var conf = $("#s-confirmation"); conf.hidden = false;
        var h = $("h3", conf); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
      }).catch(function () { echec(msg, "La connexion a échoué.", corps.message); })
        .then(function () { chargement(bouton, false); });
    });
  })();

  /* ---------- Lettre d'information (pied de page) ---------- */
  $$("form[data-b-newsletter]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var champ = $("input[type=email]", form), sortie = $("[data-b-message]", form);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(champ.value.trim())) { sortie.textContent = "Indiquez une adresse e-mail valide."; champ.focus(); return; }
      var bouton = $("button", form); chargement(bouton, true, "…");
      envoyer("/api/sde-demarches", { type: "newsletter", email: champ.value.trim(), consentement: true, message: "Inscription à la lettre d'information" })
        .then(function (x) { sortie.textContent = x.ok ? "Merci. Confirmez votre inscription dans l'e-mail que vous allez recevoir." : ((x.d && x.d.message) || "L'inscription n'a pas pu être enregistrée."); if (x.ok) champ.value = ""; })
        .catch(function () { sortie.textContent = "La connexion a échoué. Réessayez plus tard."; })
        .then(function () { chargement(bouton, false); });
    });
  });

  /* ---------- Copier l'adresse (Yango, taxi) ---------- */
  $$("[data-b-copier]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-b-copier");
      var fin = function () { var x = b.textContent; b.textContent = "Adresse copiée"; setTimeout(function () { b.textContent = x; }, 2200); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(fin, function () { window.prompt("Copiez l'adresse :", t); });
      else window.prompt("Copiez l'adresse :", t);
    });
  });


  /* ---------- Publications de la médiathèque (Soldiers TV) ---------- */
  $$("[data-b-publications]").forEach(function (zone) {
    var categorie = zone.getAttribute("data-b-publications"), grille = $(".b-grille", zone);
    /* Un titre qui ressemble à un nom de fichier n'est jamais publié tel quel. */
    function titreBrut(t) { return /generated|^(img|vid|wa|dsc|pxl)[-_ ]?\d|\.(mp4|mov|jpe?g|png)$|[0-9a-f]{8}/i.test(t || "") || !/\s/.test(String(t || "").trim()); }
    fetch("/api/medias", { credentials: "omit", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : { medias: [] }; }).then(function (d) {
      var liste = (d.medias || []).filter(function (m) {
        return m && m.visibilite === "public" && /^[a-z0-9]{20}$/.test(m.id || "") && m.categorie === categorie &&
          (m.genre === "video" || m.genre === "image") && typeof m.titre === "string" && !titreBrut(m.titre);
      }).slice(0, 9);
      if (!liste.length) return;
      liste.forEach(function (m) {
        var lien = "/m/" + m.id + "/" + encodeURIComponent(m.nom);
        var a = el("article", { class: "b-carte" });
        if (m.genre === "video") { var v = el("video", { controls: "", preload: "none", playsinline: "", class: "b-carte-image" }); v.src = lien; v.setAttribute("aria-label", m.titre); a.append(v); }
        else { var i = el("img", { class: "b-carte-image", loading: "lazy", alt: m.titre }); i.src = lien; a.append(i); }
        var c = el("div", { class: "b-carte-corps" }); c.append(el("h3", null, m.titre));
        if (m.description) c.append(el("p", null, String(m.description).slice(0, 220)));
        a.append(c); grille.append(a);
      });
      zone.hidden = false;
    }).catch(function () { /* médiathèque indisponible : la section reste masquée */ });
  });

  /* ---------- Lecteur vidéo (Soldiers TV) ---------- */
  $$("[data-b-video]").forEach(function (b) {
    b.addEventListener("click", function () {
      var v = doc.getElementById(b.getAttribute("data-b-lecteur") || "b-lecteur-video"); if (!v) return;
      v.src = b.getAttribute("data-b-video"); if (b.getAttribute("data-b-affiche")) v.poster = b.getAttribute("data-b-affiche");
      $$("[data-b-video]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      var t = doc.getElementById("b-lecteur-titre"), d = doc.getElementById("b-lecteur-desc");
      if (t) t.textContent = b.getAttribute("data-b-titre"); if (d) d.textContent = b.getAttribute("data-b-desc");
      v.play && v.play().catch(function () { /* lecture refusée par le navigateur : l'utilisateur appuie sur lecture */ });
    });
  });
})();
