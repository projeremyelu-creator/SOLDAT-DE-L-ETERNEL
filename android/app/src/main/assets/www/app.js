(function () {
  var SITE = "https://mouvement-sde.org";
  var hasBridge = typeof window.SDEApp !== "undefined";
  function openUrl(u) { if (hasBridge) SDEApp.open(u); else location.href = u; }

  /* ---------- Onglets ---------- */
  var history = ["accueil"];
  function show(v, push) {
    document.querySelectorAll(".view").forEach(function (s) { s.classList.toggle("active", s.id === "v-" + v); });
    document.querySelectorAll(".tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.v === v); });
    window.scrollTo(0, 0);
    if (push !== false && history[history.length - 1] !== v) history.push(v);
    try { sessionStorage.setItem("sde-tab", v); } catch (e) {}
  }
  document.querySelectorAll(".tabs button").forEach(function (b) {
    b.addEventListener("click", function () { show(b.dataset.v); });
  });
  window.sdeBack = function () {
    if (history.length > 1) { history.pop(); show(history[history.length - 1], false); return "handled"; }
    return "exit";
  };
  try { var t = sessionStorage.getItem("sde-tab"); if (t) show(t, false); } catch (e) {}

  /* ---------- Liens vers le site ---------- */
  document.querySelectorAll("[data-site]").forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); openUrl(SITE + a.dataset.site); });
  });

  /* ---------- Braises ---------- */
  var em = document.querySelector(".embers");
  for (var i = 0; i < 22; i++) {
    var s = document.createElement("i");
    s.style.left = Math.random() * 100 + "%";
    s.style.setProperty("--dx", (Math.random() * 80 - 40) + "px");
    s.style.animationDuration = (7 + Math.random() * 9) + "s";
    s.style.animationDelay = (-Math.random() * 14) + "s";
    var z = 2 + Math.random() * 4; s.style.width = s.style.height = z + "px";
    em.appendChild(s);
  }

  /* ---------- Agenda (heure d'Abidjan = UTC) ---------- */
  var EVENTS = [
    { id: "tpa", tag: "En ligne · Google Meet · Gratuit", title: "Traversée Prophétique Annuelle 2026",
      start: "2026-12-18T20:00:00Z", end: "2026-12-19T01:00:00Z",
      when: "Vendredi 18 décembre 2026 · 20h00 (heure d'Abidjan)",
      text: "Passer ensemble d'une année à l'autre dans la présence de Dieu. Inscription gratuite.",
      cta: "S'inscrire", link: "/programmes", fire: false },
    { id: "aleph", tag: "Jeûne & prière · 12 jours", title: "ALEPH 12 — La Présence de Dieu",
      start: "2027-01-04T00:00:00Z", end: "2027-01-15T23:59:00Z",
      when: "Du 4 au 15 janvier 2027",
      text: "Douze jours pour ouvrir l'année 2027 sous le signe d'Exode 33.14.",
      cta: "Rejoindre ALEPH 12", link: "/aleph-12", fire: true }
  ];
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function card(ev, withCount) {
    var now = Date.now(), st = Date.parse(ev.start), en = Date.parse(ev.end);
    var live = now >= st && now <= en, past = now > en;
    var h = '<article class="event' + (ev.fire ? " fire" : "") + (past ? " past" : "") + '">' +
      '<span class="tag">' + (live ? "● En cours" : past ? "Terminé" : ev.tag) + '</span>' +
      '<h3>' + ev.title + '</h3><div class="when">' + ev.when + '</div><p>' + ev.text + '</p>';
    if (withCount && !live && !past) h += '<div class="count" data-t="' + st + '"><div><b>--</b><small>jours</small></div><div><b>--</b><small>heures</small></div><div><b>--</b><small>min</small></div><div><b>--</b><small>sec</small></div></div>';
    if (!past) h += '<a class="btn gold" data-link="' + ev.link + '">' + ev.cta + '</a>';
    return h + '</article>';
  }
  var upcoming = EVENTS.filter(function (e) { return Date.parse(e.end) >= Date.now(); });
  var ne = document.getElementById("next-event");
  if (upcoming.length) ne.innerHTML = '<h2 class="sec">À la une</h2>' + card(upcoming[0], true);
  document.getElementById("events").innerHTML = EVENTS.map(function (e) { return card(e, true); }).join("");
  document.querySelectorAll("[data-link]").forEach(function (a) {
    a.addEventListener("click", function () { openUrl(SITE + a.dataset.link); });
  });
  function tick() {
    document.querySelectorAll(".count").forEach(function (c) {
      var d = Math.max(0, +c.dataset.t - Date.now()) / 1000, b = c.querySelectorAll("b");
      b[0].textContent = Math.floor(d / 86400); b[1].textContent = pad(Math.floor(d % 86400 / 3600));
      b[2].textContent = pad(Math.floor(d % 3600 / 60)); b[3].textContent = pad(Math.floor(d % 60));
    });
  }
  tick(); setInterval(tick, 1000);

  /* ---------- Parole du jour (Louis Segond 1910) ---------- */
  var V = [
    ["Esprit, viens de tes quatre vents, souffle sur ces morts, et qu'ils revivent !", "Ézéchiel 37.9"],
    ["Je mettrai mon esprit en vous, et vous vivrez.", "Ézéchiel 37.14"],
    ["Je marcherai moi-même avec toi, et je te donnerai du repos.", "Exode 33.14"],
    ["Je puis tout par celui qui me fortifie.", "Philippiens 4.13"],
    ["Persévérez dans la prière, veillez-y avec actions de grâces.", "Colossiens 4.2"],
    ["Revêtez-vous de toutes les armes de Dieu, afin de pouvoir tenir ferme contre les ruses du diable.", "Éphésiens 6.11"],
    ["Souffre avec moi, comme un bon soldat de Jésus-Christ.", "2 Timothée 2.3"],
    ["Ce n'est ni par la puissance ni par la force, mais c'est par mon esprit, dit l'Éternel des armées.", "Zacharie 4.6"],
    ["Mais vous recevrez une puissance, le Saint-Esprit survenant sur vous, et vous serez mes témoins.", "Actes 1.8"],
    ["L'Éternel est ma lumière et mon salut : de qui aurais-je crainte ?", "Psaume 27.1"],
    ["Fortifiez-vous dans le Seigneur, et par sa force toute-puissante.", "Éphésiens 6.10"],
    ["N'éteignez pas l'Esprit.", "1 Thessaloniciens 5.19"]
  ];
  var day = Math.floor(Date.now() / 86400000), v = V[day % V.length];
  document.getElementById("daily-text").textContent = "« " + v[0] + " »";
  document.getElementById("daily-ref").textContent = v[1] + " (LSG)";
  document.getElementById("share-verse").addEventListener("click", function () {
    var txt = "« " + v[0] + " » — " + v[1] + "\n\nMouvement Prophético-Apostolique Soldats de l'Éternel (SDE)\nhttps://mouvement-sde.org";
    if (hasBridge) SDEApp.share(txt); else if (navigator.share) navigator.share({ text: txt });
  });
  document.getElementById("share-app").addEventListener("click", function () {
    var txt = "Découvrez le Mouvement Prophético-Apostolique Soldats de l'Éternel (SDE) — Discipline · Unité · Impact\nhttps://mouvement-sde.org";
    if (hasBridge) SDEApp.share(txt); else if (navigator.share) navigator.share({ text: txt });
  });
  if (hasBridge) document.getElementById("ver").textContent = SDEApp.version();
})();
