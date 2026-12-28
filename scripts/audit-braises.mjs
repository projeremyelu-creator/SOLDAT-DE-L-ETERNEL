/* Audit des pages publiques refaites (« Le champ de braises », data-sde-braises).
   Appelé par audit-public-mobile.mjs. Lecture seule : aucun formulaire n'est envoyé. */
export const ROUTES_BRAISES=['/','/mouvement','/programmes','/rejoindre','/contact','/soutenir','/soldiers-tv','/aleph-12'];

/* Exécuté dans le navigateur : autonome, sans dépendance au module. */
function relever(){
 const visible=el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();
  return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>0&&r.width>1&&r.height>1;};
 const rgba=c=>{const m=String(c||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;
  const x=m[1].split(/[ ,/]+/).map(Number);return x.slice(0,3).every(Number.isFinite)?[x[0],x[1],x[2],x[3]??1]:null;};
 const lum=c=>c.slice(0,3).reduce((v,z,i)=>{let n=z/255;n=n<=.04045?n/12.92:((n+.055)/1.055)**2.4;return v+n*[.2126,.7152,.0722][i];},0);
 const poser=(haut,bas)=>[0,1,2].map(i=>haut[i]*haut[3]+bas[i]*(1-haut[3])).concat(1);
 /* Fond réel : on remonte les ancêtres jusqu'à une couleur opaque. Image ou dégradé : non mesurable ici. */
 const fond=el=>{const couches=[];
  for(let n=el;n;n=n.parentElement){const s=getComputedStyle(n);
   const c=rgba(s.backgroundColor);
   if(s.backgroundImage!=='none')return null;
   if(c&&c[3]>0){couches.push(c);if(c[3]===1)break;}}
  let base=[255,255,255,1];
  for(const c of couches.reverse())base=poser(c,base);
  return base;};
 const pale=[];let mesures=0;
 for(const el of document.querySelectorAll('body *')){
  if(![...el.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim())||!visible(el)||el.closest('.b-sr,.b-piege,.b-evitement,figure,[aria-hidden="true"]'))continue;
  const s=getComputedStyle(el),fg=rgba(s.webkitTextFillColor)||rgba(s.color),bg=fond(el);
  if(!fg||!bg||fg[3]===0)continue;
  const a=lum(poser(fg,bg)),b=lum(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  const grand=parseFloat(s.fontSize)>=24||(parseFloat(s.fontSize)>=18.66&&Number(s.fontWeight)>=700);
  mesures++;
  if(ratio<(grand?3:4.5))pale.push({texte:el.textContent.trim().slice(0,45),ratio:+ratio.toFixed(2)});
 }
 /* Cible tactile : 44 px. Exception WCAG 2.5.8 : un lien placé au milieu d'une phrase. */
 const dansPhrase=el=>el.matches('a')&&getComputedStyle(el).display==='inline'&&
  [...el.parentElement.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim().length>3);
 const petites=innerWidth>390?[]:[...document.querySelectorAll('button,[role="button"],nav a,form input:not([type="hidden"]),form select,form textarea,form a')]
  .filter(el=>{const r=el.getBoundingClientRect();
   if(!visible(el)||el.closest('.b-piege,[aria-hidden="true"]')||r.right<=0||dansPhrase(el))return false;
   if(el.matches('input[type="checkbox"],input[type="radio"]')&&[...(el.labels||[])].some(l=>l.getBoundingClientRect().height>=44))return false;
   return r.width<44||r.height<44;})
  .map(el=>{const r=el.getBoundingClientRect();return {texte:(el.textContent||el.name||'').trim().slice(0,40),largeur:Math.round(r.width),hauteur:Math.round(r.height)};});
 const forms=[...document.querySelectorAll('main form')];
 return {
  titre:document.title,h1:document.querySelectorAll('h1').length,h1Visible:!!document.querySelector('h1')&&visible(document.querySelector('h1')),
  css:[...document.styleSheets].some(s=>(s.href||'').includes('/vitrine/braises/braises.css')),js:document.documentElement.classList.contains('b-js'),
  debordement:Math.max(0,document.documentElement.scrollWidth-innerWidth),
  images:[...document.querySelectorAll('main img')].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.getAttribute('src')),
  mesures,pale:pale.slice(0,8),petites:petites.slice(0,8),
  espace:!!document.querySelector('a[href="/portail"]'),pause:!!document.querySelector('[data-b-pause]'),
  barre:[...document.querySelectorAll('.b-barre-bas a')].filter(visible).length,
  nav:[...document.querySelectorAll('.b-nav a')].filter(visible).length,
  confidentialite:forms.every(f=>f.querySelector('a[href="/confidentialite"]')),
  formulaires:forms.length,
  consentement:!!document.querySelector('form[data-b-soutien] input[type="checkbox"]'),
  montants:document.querySelectorAll('form[data-b-soutien] input[name="montant"]').length,
  verbes:[...document.querySelectorAll('.b-verbes b')].map(b=>b.textContent.trim()),
  axes:[...document.querySelectorAll('#axes .six-axes h3')].map(b=>b.textContent.trim()),
  poles:document.querySelectorAll('a.b-pole').length,
  /* Une date passée n'est admise que présentée comme « Dernière édition ». */
  perimees:[...document.querySelectorAll('[data-b-prochaine]')].filter(n=>{const t=n.querySelector('time');
   return t&&!/^Dernière édition/.test(n.textContent.trim())&&Date.parse(t.getAttribute('datetime'))+15*864e5<Date.now();}).map(n=>n.textContent.trim()),
  cls:Math.round((window.__sdeLabMetrics?.cls||0)*1000)/1000,lcpMs:window.__sdeLabMetrics?.lcp||null
 };
}

const VERBES=['Rassembler et Unir','Former','Réveiller','Restaurer','Équiper','Envoyer'];
export async function auditerBraises({page,c,statut,issue,capture}){
 const ko=(d)=>issue(c.name,d,true);
 /* Descendre toute la page charge les images différées et joue les apparitions. */
 await page.evaluate(async()=>{
  const h=document.documentElement.scrollHeight;
  for(let y=0;y<h;y+=innerHeight*.7){scrollTo({top:y,behavior:'instant'});await new Promise(r=>setTimeout(r,120));}
  await new Promise(r=>setTimeout(r,2600));scrollTo({top:0,behavior:'instant'});await new Promise(r=>setTimeout(r,300));
 });
 if(capture)await page.screenshot({path:capture,fullPage:false,animations:'disabled'});
 const v=await page.evaluate(relever);
 if(statut!==200)ko('HTTP '+statut);
 if(!v.css||!v.js)ko('feuille de style ou script de la page non chargés');
 if(v.h1!==1||!v.h1Visible)ko('titre principal absent, multiple ou masqué');
 if(v.debordement>16)ko('débordement horizontal de '+v.debordement+' px');
 if(v.images.length)ko('images indisponibles : '+v.images.join(', '));
 if(v.mesures<20)ko('contrôle de contraste non concluant : '+v.mesures+' textes mesurés');
 if(v.pale.length)ko('contraste inférieur à WCAG AA : '+JSON.stringify(v.pale));
 if(v.petites.length)ko('zones tactiles inférieures à 44 px : '+JSON.stringify(v.petites));
 if(v.perimees.length)ko('date passée présentée comme prochaine : '+v.perimees.join(' | '));
 if(!v.espace||!v.pause)ko('accès à l’espace membre ou bouton de pause absent');
 if(!v.confidentialite)ko('formulaire sans lien de confidentialité');
 if(v.cls>.1)ko('décalage de mise en page (CLS) '+v.cls+', cible 0,10');
 if(c.width<700&&v.barre!==4)ko('barre mobile incomplète : '+v.barre+' liens');
 if(c.width>=1100&&v.nav!==5)ko('navigation principale incomplète : '+v.nav+' liens');
 if(c.path==='/'&&(v.poles!==5||v.verbes.join()!==VERBES.join()))ko('cinq pôles ou six verbes de la vision incomplets');
 if(c.path==='/mouvement'&&v.axes.join()!==VERBES.join())ko('six axes absents ou dans le désordre : '+v.axes.join(' | '));
 if(c.path==='/soutenir'&&(!v.consentement||v.montants<4))ko('montants ou consentement absents du formulaire de soutien');
 if(['/contact','/rejoindre'].includes(c.path)&&v.formulaires<1)ko('formulaire absent');
 if(c.width<700){
  const bouton=page.locator('#b-menu-bouton'),tiroir=page.locator('#b-tiroir');
  await bouton.click({timeout:4000});
  if(!(await tiroir.isVisible())||await bouton.getAttribute('aria-expanded')!=='true')ko('le menu mobile ne s’ouvre pas');
  await page.keyboard.press('Escape');
  if(await tiroir.isVisible())ko('Échap ne ferme pas le menu mobile');
 }
 console.log('BRAISES '+c.name+' '+JSON.stringify({mesures:v.mesures,cls:v.cls,lcpMs:v.lcpMs,debordement:v.debordement}));
 return v;
}
