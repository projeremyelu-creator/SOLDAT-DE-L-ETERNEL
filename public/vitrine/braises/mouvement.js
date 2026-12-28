/* SDE — « Le champ de braises » : mouvement au défilement (GSAP + ScrollTrigger + Lenis).
   Chargé par braises.js, après la page, et seulement si l'appareil et la connexion s'y prêtent.
   Règles : aucun texte masqué, rien ne change sous les yeux du visiteur au chargement,
   la pause et « réduire les animations » rendent la page à son état d'origine. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  /* Mobile : la barre d'adresse qui se replie ne recalcule pas toute la page. */
  ScrollTrigger.config({ ignoreMobileResize: true });

  var contexte = null, lenis = null, observateurs = [], versets = [];
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  /* Un élément déjà à l'écran n'est jamais modifié : pas de clignotement. */
  function aVenir(n) { return n.getBoundingClientRect().top > window.innerHeight; }

  /* ---------- Défilement fluide (souris et pavé tactile ; le doigt garde le défilement natif) ---------- */
  function battement(t) { if (lenis) lenis.raf(t * 1000); }
  function majArret() {
    if (!lenis) return;
    if (doc.body.classList.contains("b-tiroir-actif") || doc.querySelector("dialog[open]")) lenis.stop(); else lenis.start();
  }
  function fluide() {
    if (!window.Lenis || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    lenis = new window.Lenis({
      autoRaf: false, lerp: 0.11, anchors: true,
      prevent: function (n) { return !!(n.closest && n.closest("dialog, .b-tiroir")); }
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(battement);
    gsap.ticker.lagSmoothing(0);
    var o = new MutationObserver(majArret);
    o.observe(doc.body, { attributes: true, attributeFilter: ["class"] });
    $$("dialog").forEach(function (d) { o.observe(d, { attributes: true, attributeFilter: ["open"] }); });
    observateurs.push(o);
    majArret();
  }

  /* ---------- Versets : la lumière gagne le texte mot après mot ---------- */
  function decouper(bloc) {
    var mots = [], origine = [];
    Array.prototype.slice.call(bloc.childNodes).forEach(function (n) {
      if (n.nodeType !== 3 || !n.nodeValue.trim()) return;
      var f = doc.createElement("span"); f.className = "b-souffle";
      n.nodeValue.split(/([ \t\r\n]+)/).forEach(function (m) {
        if (!m) return;
        if (/^[ \t\r\n]+$/.test(m)) { f.appendChild(doc.createTextNode(m)); return; }
        var s = doc.createElement("span"); s.textContent = m; f.appendChild(s); mots.push(s);
      });
      bloc.replaceChild(f, n); origine.push([f, n]);
    });
    versets.push(origine);
    return mots;
  }
  function souffle() {
    $$("main .b-verset").filter(aVenir).forEach(function (v) {
      var mots = decouper(v);
      if (mots.length) gsap.fromTo(mots, { opacity: 0.35 }, { opacity: 1, ease: "none", stagger: 0.5,
        scrollTrigger: { trigger: v, start: "top 88%", end: "bottom 55%", scrub: 0.6 } });
    });
  }

  /* ---------- Les verbes de la vision : un trait d'or se tire sous chacun ---------- */
  function verbes() {
    $$("main .b-verbes li").filter(aVenir).forEach(function (li) {
      gsap.fromTo(li, { "--b-trait": 0 }, { "--b-trait": 1, ease: "none",
        scrollTrigger: { trigger: li, start: "top 85%", end: "bottom 55%", scrub: 0.6 } });
    });
  }

  /* ---------- Photos : légère profondeur dans leur cadre ---------- */
  function profondeur() {
    $$("main .b-mosaique").filter(aVenir).forEach(function (m) {
      m.classList.add("b-profondeur");
      $$("figure", m).forEach(function (f) {
        var ampleur = f.classList.contains("b-grand") || f.classList.contains("b-haut") ? 5 : 3.5;
        gsap.fromTo(f, { "--b-prof": -ampleur + "%" }, { "--b-prof": ampleur + "%", ease: "none",
          scrollTrigger: { trigger: f, start: "top bottom", end: "bottom top", scrub: true } });
      });
    });
  }

  /* La hauteur de page change (bandeau, agenda, images) : repères recalculés une fois stabilisée. */
  function surveillerHauteur() {
    if (!("ResizeObserver" in window)) return;
    var h = doc.body.offsetHeight, minuteur;
    var o = new ResizeObserver(function () {
      if (doc.body.offsetHeight === h) return;
      h = doc.body.offsetHeight; clearTimeout(minuteur);
      minuteur = setTimeout(function () { if (contexte) ScrollTrigger.refresh(); }, 200);
    });
    o.observe(doc.body); observateurs.push(o);
  }

  function demarrer() {
    if (contexte) return;
    contexte = gsap.context(function () { souffle(); verbes(); profondeur(); });
    fluide(); surveillerHauteur();
    root.classList.add("b-gsap");
  }
  function arreter() {
    if (!contexte) return;
    observateurs.forEach(function (o) { o.disconnect(); }); observateurs = [];
    if (lenis) { gsap.ticker.remove(battement); lenis.destroy(); lenis = null; }
    contexte.revert(); contexte = null;
    versets.forEach(function (o) { o.forEach(function (x) { if (x[0].parentNode) x[0].parentNode.replaceChild(x[1], x[0]); }); }); versets = [];
    $$(".b-profondeur").forEach(function (m) { m.classList.remove("b-profondeur"); });
    root.classList.remove("b-gsap");
  }

  var reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
  function etat(pause) { if (pause || reduit.matches) arreter(); else demarrer(); }
  if (reduit.addEventListener) reduit.addEventListener("change", function () { etat(root.classList.contains("b-mouvement-pause")); });
  window.SDEMouvement = { etat: etat };
  etat(root.classList.contains("b-mouvement-pause"));
})();
