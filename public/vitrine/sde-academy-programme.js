/* Catalogue officiel : combinaison de la recherche V2 et des filtres par niveau.
 * Aucun accès privé, stockage ou chargement de données supplémentaire. */
const catalogue=document.getElementById('cours');
if(catalogue){
  const filtres=[...catalogue.querySelectorAll('[data-filter]')];
  const cours=[...catalogue.querySelectorAll('.course')];
  const recherche=catalogue.querySelector('#sde5-course-query');
  const resultat=catalogue.querySelector('[data-course-count]');
  const simplifier=(texte)=>texte.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr').trim();
  const index=new Map(cours.map(c=>[c,simplifier(c.textContent)]));
  let niveau=filtres.find(b=>b.getAttribute('aria-pressed')==='true')?.dataset.filter??'all';
  function actualiser(){
    const mots=(simplifier(recherche?.value??'')).split(/\s+/).filter(Boolean);
    let visibles=0;
    for(const c of cours){
      c.hidden=(niveau!=='all'&&c.dataset.level!==niveau)||!mots.every(m=>index.get(c).includes(m));
      if(!c.hidden)visibles++;
    }
    if(resultat)resultat.textContent=visibles===0?'Aucun cours trouvé. Modifiez la recherche ou le niveau.':
      visibles===1?'1 cours affiché':`${visibles} cours affichés`;
  }
  for(const filtre of filtres)filtre.addEventListener('click',()=>{
    niveau=filtre.dataset.filter;
    for(const b of filtres)b.setAttribute('aria-pressed',String(b===filtre));
    actualiser();
  });
  if(recherche){
    recherche.addEventListener('input',actualiser);
    recherche.closest('.sde5-course-search').hidden=false;
  }
  actualiser();
}
