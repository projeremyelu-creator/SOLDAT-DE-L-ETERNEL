(() => {
  const section = document.querySelector('.sde-flow-featured');
  if (!section) return;
  const filtres = section.querySelector('.sde-flow-filters');
  const boutons = [...filtres.querySelectorAll('button[data-filtre]')];
  const cartes = [...section.querySelectorAll('[data-categorie]')];
  const statut = section.querySelector('[role=status]');
  function afficher(filtre) {
    const maintenant = Date.now();
    let nombre = 0;
    for (const carte of cartes) {
      const fin = Date.parse(carte.dataset.fin);
      const passee = Number.isFinite(fin) && fin <= maintenant;
      carte.hidden = passee || (filtre !== 'tous' && carte.dataset.categorie !== filtre);
      if (!carte.hidden) nombre++;
    }
    for (const bouton of boutons) bouton.setAttribute('aria-pressed', String(bouton.dataset.filtre === filtre));
    statut.textContent = nombre ? nombre + (nombre > 1 ? ' événements à la une' : ' événement à la une') : 'Aucun rendez-vous à la une pour ce filtre. Consultez le calendrier ci-dessous.';
  }
  for (const bouton of boutons) bouton.addEventListener('click', () => afficher(bouton.dataset.filtre));
  filtres.hidden = false;
  afficher('tous');
})();
