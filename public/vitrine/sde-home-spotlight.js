/* Mettre en avant un seul rendez-vous sur mobile, sans dupliquer les cartes. */
(() => {
 const slot=document.getElementById("sde-home-spotlight");
 const group=document.querySelector(".sde-pixel-showcase .sde-featured-dates");
 if(!slot||!group)return;
 const cards=[...group.querySelectorAll("[data-home-event-end]")].map(card=>{
  const anchor=document.createComment("emplacement du rendez-vous");
  card.before(anchor);
  return {card,anchor,end:Date.parse(card.dataset.homeEventEnd)};
 });
 const mobile=matchMedia("(max-width: 720px)");
 function positionner(){
  const now=Date.now();
  const next=mobile.matches?cards
   .filter(({end})=>Number.isFinite(end)&&end>now)
   .sort((a,b)=>a.end-b.end)[0]:undefined;
  for(const item of cards){
   if(Number.isFinite(item.end))item.card.hidden=item.end<=now;
   if(item!==next&&item.card.parentElement===slot)item.anchor.after(item.card);
  }
  if(next&&next.card.parentElement!==slot)slot.append(next.card);
  // Après la date d’un rendez-vous, la carte suivante reprend la mention « Prochain événement ».
  const premier=cards.filter(({card})=>!card.hidden).sort((a,b)=>a.end-b.end)[0];
  for(const {card} of cards)for(const e of card.querySelectorAll("[data-sde-next-eyebrow]"))e.hidden=card!==premier?.card;
 }
 positionner();
 mobile.addEventListener("change",positionner);
 window.addEventListener("pageshow",positionner);
})();
