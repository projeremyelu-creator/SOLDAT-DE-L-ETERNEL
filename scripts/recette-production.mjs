// Recette externe en lecture seule : contrôle le véritable Worker déployé.
// Aucune authentification, aucun envoi de formulaire ni aucune écriture D1.
import {pathToFileURL} from 'node:url';

export const DOMAINES = Object.freeze([
  'https://mouvement-sde.org',
  'https://app.mouvement-sde.org'
]);

export const CONTROLES = Object.freeze([
  {path:'/',type:'accueil'},
  {path:'/connexion',type:'html-prive'},
  {path:'/mon-espace',type:'redirection-membre'},
  {path:'/administration',type:'redirection-admin'},
  {path:'/api/sante',type:'revision-worker'},
  {path:'/api/moi',type:'session-anonyme'},
  {path:'/api/notifications-status',type:'statut-admin-protege'},
  {path:'/vitrine/portail-direct.js',type:'script'},
  {path:'/vitrine/portail-direct.css',type:'style'},
  {path:'/vitrine/operations-assets/portail-operations.js',type:'marque-application'},
  {path:'/vitrine/sde-experience.css',type:'style-pilotage'},
  {path:'/vitrine/sde-sitewide-2026.css',type:'styles-site'},
  {path:'/formulaire',type:'page-publique'},
  {path:'/confidentialite',type:'page-publique'},
  {path:'/vitrine/infire-2026/chronogramme-officiel.pdf',type:'document-pdf'},
  {path:'/boutique',type:'page-publique'},
  {path:'/mouvement',type:'page-publique'},
  {path:'/programmes',type:'page-publique'},
  {path:'/academy',type:'page-publique'},
  {path:'/academy-programme-24',type:'academy-public'},
  {path:'/mon-espace/academy',type:'academy-redirection-membre'},
  {path:'/administration/academy',type:'academy-redirection-admin'},
  {path:'/mon-espace/enseignants',type:'academy-redirection-membre'},
  {path:'/api/soldiers-academy/ressources/etat',type:'academy-api-protegee'},
  {path:'/api/soldiers-academy/love-school',type:'academy-api-protegee'},
  {path:'/vitrine/sde-academy-parcours.js',type:'academy-script'},
  {path:'/api/soldiers-academy',type:'academy-api-protegee'},
  {path:'/api/soldiers-academy/cours/SA-01',type:'academy-api-protegee'},
  {path:'/enseignements',type:'page-publique'},
  {path:'/missions',type:'page-publique'},
  {path:'/priere',type:'page-publique'},
  {path:'/contact',type:'page-publique'},
  {path:'/temoignages',type:'page-publique'},
  {path:'/soldiers-voice',type:'page-publique'},
  {path:'/pole-reveil',type:'page-publique'},
  {path:'/pole-social',type:'page-publique'},
  {path:'/pole-logistique',type:'page-publique'},
  {path:'/pole-medias',type:'page-publique'},
  {path:'/pole-formation',type:'page-publique'},
  {path:'/missions-humanitaires',type:'page-publique'},
  {path:'/rubriques',type:'page-publique'},
  {path:'/soutenir',type:'page-publique'},
  {path:'/transparence',type:'page-publique'},
  {path:'/reseau',type:'page-publique'},
  {path:'/communaute',type:'page-publique'},
  {path:'/gouvernance',type:'page-publique'},
  {path:'/calendrier',type:'page-publique'},
  {path:'/rechercher',type:'page-publique'},
  {path:'/newsletter',type:'page-publique'},
  {path:'/mediatheque',type:'page-moderne'},
  {path:'/soldiers-tv',type:'page-moderne'},
  {path:'/soldier-quest',type:'page-moderne'},
]);

function verifierReponse(origine,controle,reponse,corps) {
  const type=(reponse.headers.get('content-type')||'').toLowerCase();
  const status=reponse.status;
  const lieu=reponse.headers.get('location');
  const erreur=message=>{throw Error(message+' (HTTP '+status+')')};

  if(controle.type==='accueil') {
    if(origine==='https://app.mouvement-sde.org') {
      if(status!==302)erreur('Le portail application doit rediriger un visiteur');
      const dest=new URL(lieu||'',origine);
      if(dest.origin!==origine||dest.pathname!=='/connexion')erreur('Redirection application inattendue');
    }else{
      if(status!==200||!type.includes('text/html'))erreur('Accueil public inaccessible ou non HTML');
      if(!/S\.?D\.?E\.?|Soldat De l[’']Éternel/i.test(corps))erreur('Accueil public inattendu');
    }
    return;
  }
  if(controle.type==='redirection-membre'||controle.type==='redirection-admin') {
    if(status!==302)erreur('Un visiteur non connecté ne doit pas lire la page privée');
    const dest=new URL(lieu||'',origine);
    const route=controle.type==='redirection-membre'?'/mon-espace':'/administration';
    if(dest.origin!==origine||dest.pathname!=='/connexion'||dest.searchParams.get('retour')!==route)
      erreur('Redirection privée incorrecte ou vers un autre domaine');
    return;
  }
  if(controle.type==='statut-admin-protege') {
    if(status!==403)erreur('Le statut des notifications doit être réservé au propriétaire');
    return;
  }
  if(controle.type==='revision-worker'){
    if(status!==200||!type.includes('application/json'))erreur('Diagnostic de révision Worker indisponible');
    let data;try{data=JSON.parse(corps)}catch{erreur('Diagnostic Worker non JSON')}
    const rev=String(data?.assetRevision||'');
    if(!/^[a-f0-9]{12}$/i.test(rev))erreur('Révision active du Worker non publiée (valeur : '+(rev||'absente').slice(0,64)+')');
    const expected=String(process.env.SDE_EXPECTED_REV||'').replace(/[^a-f0-9]/gi,'').slice(0,12);
    if(expected&&rev!==expected)erreur('Worker en production sur une autre révision ('+rev+' au lieu de '+expected+')');
    return;
  }
  if(controle.type==='session-anonyme') {
    if(status!==200||!type.includes('application/json'))erreur('API de session indisponible');
    let data;try{data=JSON.parse(corps)}catch{erreur('Réponse session non JSON')}
    if(data.connecte!==false)erreur('Session anonyme reconnue comme connectée');
    return;
  }

  if(controle.type==='academy-script'){
    if(status!==200||!/(?:javascript|ecmascript)/i.test(type))
      erreur('Script du parcours Soldiers Academy indisponible');
    if(!corps.includes('data-refresh-course-resources')||!corps.includes('actualiserRessourcesCours')||!corps.includes('chargerLoveSchool'))
      erreur('Ancienne interface Academy détectée : actualisation du cours absente');
    if(!corps.includes('lovePublicActif')||!corps.includes('data-love-public'))
      erreur('Filtres Love School Singles, Fiancés et Mariés absents du script publié');
    return;
  }
  if(controle.type==='academy-public'){
    if(status!==200||!type.includes('text/html'))erreur('Catalogue Academy public inaccessible');
    const cards=(corps.match(/class="course" data-level="[123]"/g)||[]).length;
    if(cards!==24||!/192 h/i.test(corps)||!/SA-01/.test(corps)||!/SA-24/.test(corps))
      erreur('Ancien catalogue ou cours incomplets : '+cards+' cartes au lieu de 24');
    return;
  }
  if(controle.type==='academy-redirection-membre'||controle.type==='academy-redirection-admin'){
    if(status!==302)erreur('Page Academy privée accessible sans session');
    const dest=new URL(lieu||'',origine);
    if(dest.origin!==origine||dest.pathname!=='/connexion'||dest.searchParams.get('retour')!==controle.path)
      erreur('Le retour direct Academy après connexion est perdu ou redirigé hors domaine');
    if(!/no-store/.test(reponse.headers.get('cache-control')||''))erreur('Redirection Academy mise en cache');
    if(!/noindex/i.test(reponse.headers.get('x-robots-tag')||''))erreur('Redirection Academy indexable');
    return;
  }
  if(controle.type==='academy-api-protegee'){
    if(status!==401||!type.includes('application/json'))
      erreur('API Academy accessible sans authentification ou réponse incohérente');
    let data;try{data=JSON.parse(corps)}catch{erreur('Réponse Academy non JSON')}
    if(data.ok!==false||/"(courses|course|reponses|score|certificates)"/.test(corps))
      erreur('Données de formation divulguées à un visiteur anonyme');
    if(!/no-store/.test(reponse.headers.get('cache-control')||''))
      erreur('Données de l’Academy potentiellement mises en cache');
    return;
  }
  if(status!==200)erreur('Ressource inaccessible');
  if(controle.type==='html-prive'){
    if(!type.includes('text/html'))erreur('Page connexion non HTML');
    if(!/connexion|mot de passe/i.test(corps))erreur('Formulaire de connexion introuvable');
    // La connexion doit être autonome : ni bannière événementielle, ni navigation publique.
    if(!corps.includes('id="form-connexion"')||!corps.includes('id="form-inscription"'))
      erreur('Formulaires de connexion et inscription manquants');
    if(/id=["']sde-event-root["']|class=["'][^"']*sde-auth-nav|class=["'][^"']*site-header/i.test(corps))
      erreur('Bandeau ou navigation publique encore présent sur la connexion');
    if(!/no-store/.test(reponse.headers.get('cache-control')||''))erreur('Formulaire de connexion mis en cache');
    if(!/noindex/i.test(reponse.headers.get('x-robots-tag')||''))erreur('Formulaire de connexion indexable');
  }
  if(controle.type==='marque-application'){
    if(!/javascript/i.test(type))erreur('Interface privée non servie en JavaScript');
    if(!corps.includes('SDE - MOUVEMENT'))erreur('Ancien bandeau détecté : la marque institutionnelle est absente du bundle');
  }
  if(controle.type==='style-pilotage'){
    if(!type.includes('text/css'))erreur('Styles du pilotage inaccessibles');
    if(!corps.includes('sde-feature-sheen')||!corps.includes('ref-feature'))
      erreur('Styles de contraste et animations du pilotage absents');
  }
  if(controle.type==='document-pdf'){
    if(!type.includes('application/pdf'))erreur('Document officiel non servi comme PDF');
    if(!corps.startsWith('%PDF-'))erreur('Signature PDF officielle absente');
  }
  if(controle.type==='page-moderne'){
    if(!type.includes('text/html'))erreur('Nouvelle rubrique publique non HTML');
    if(!corps.includes('/vitrine/sde-shell-public.css')&&!pageBraises(corps))erreur('En-tête et pied de page partagés non chargés');
    return;
  }
  if(controle.type==='page-publique'){
    if(!type.includes('text/html'))erreur('Page publique non HTML');
    if(!/\/vitrine\/(?:sde-sitewide-2026|sde-hub)\.css/.test(corps)&&!pageBraises(corps))erreur('Thème SDE absent sur la page');
  }
  if(controle.type==='styles-site'){
    if(!type.includes('text/css'))erreur('Thème SDE global non servi');
    if(!corps.includes('--sde-forest')||!corps.includes('sde-further')||!corps.includes('sde-site-countdown-reveal'))
      erreur('Thème vert-or ou animations manquants');
  }
  if(controle.type==='script'){
    if(!/javascript/i.test(type))erreur('Script privé sans type JavaScript');
    if(!corps.includes('sde-direct-tabs'))erreur('Script de navigation SDE absent');
  }
  if(controle.type==='style'){
    if(!type.includes('text/css'))erreur('Feuille de style absente');
    if(!corps.includes('sde-direct-menu-toggle'))erreur('Navigation mobile compacte absente');
  }
}

/* Pages refaites « Le champ de braises » (#408) : leur thème, leur en-tête et
   leur pied de page viennent de /vitrine/braises/braises.css et braises.js. */
export function pageBraises(corps){
 return /<html[^>]*\sdata-sde-braises="1"/.test(corps)&&
  /\/vitrine\/braises\/braises\.css/.test(corps)&&
  /\/vitrine\/braises\/braises\.js/.test(corps);
}

export async function recetteProduction({fetcher=fetch,domaines=DOMAINES,controles=CONTROLES,essais=3,timeoutMs=12000,attente=ms=>new Promise(r=>setTimeout(r,ms)),rapport=()=>{},revisionServeur=false}={}) {
  // En production, plusieurs workflows peuvent se terminer dans un ordre différent
  // de leurs commits. Contrôler la révision présente dans l'HTML réellement servi.
  let revisionCourante='';
  if(revisionServeur&&domaines.includes('https://mouvement-sde.org')){
    try{
      const response=await fetcher('https://mouvement-sde.org/',{method:'GET',redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(timeoutMs),headers:{accept:'text/html'}});
      if(response.status===200){
        const html=await response.text();
        revisionCourante=html.match(/\/_v\/([a-f0-9]{12})\/vitrine\/(?:portail-unifie|sde-experience)\.(?:js|css)/i)?.[1]||'';
      }
    }catch(error){console.warn('Révision publique indéterminée : vérification du commit prévu.',String(error?.name||'Erreur'));}
    const expected=String(process.env.SDE_EXPECTED_REV||'').replace(/[^a-f0-9]/gi,'').slice(0,12);
    if(revisionCourante&&expected&&revisionCourante!==expected)
      console.log('Révision en production : '+revisionCourante+' ; recette lancée depuis '+expected+'.');
  }
  const resultats=[];
  for(const origine of domaines){
    for(const controle of controles){
      // Le site charge les bundles via /_v/<sha>/ : vérifier le même actif
      // que celui réellement chargé par les navigateurs, pas une ancienne
      // réponse du cache Cloudflare sur l'URL non versionnée.
      const rev=revisionCourante||String(process.env.SDE_EXPECTED_REV||'').replace(/[^a-f0-9]/gi,'').slice(0,12);
      const controleVersionne=rev&&['marque-application','style-pilotage'].includes(controle.type);
      const chemin=controleVersionne?'/_v/'+rev+controle.path:controle.path;
      const url=origine+chemin;
      let detail='';
      let reussi=false;
      for(let i=0;i<essais&&!reussi;i++){
        try{
          const response=await fetcher(url,{
            method:'GET',redirect:'manual',cache:'no-store',
            signal:AbortSignal.timeout(timeoutMs),
            headers:{'accept':'text/html, application/json, text/css, text/javascript, */*'}
          });
          const corps=controle.type==='redirection-membre'||controle.type==='redirection-admin'||(controle.type==='accueil'&&origine==='https://app.mouvement-sde.org')||controle.type==='statut-admin-protege'||controle.type.startsWith('academy-redirection-')?'':await response.text();
          verifierReponse(origine,controle,response,corps);
          reussi=true;
        }catch(error){
          detail=String(error?.message||error).slice(0,240);
          if(i+1<essais)await attente(1000*(i+1));
        }
      }
      const resultat={domaine:origine,path:chemin,controle:controle.type,ok:reussi,...(!reussi?{erreur:detail}:{})};
      resultats.push(resultat);rapport(resultat);
    }
  }
  return {ok:resultats.every(r=>r.ok),reussis:resultats.filter(r=>r.ok).length,total:resultats.length,resultats};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const bilan=await recetteProduction({revisionServeur:true,rapport:r=>console.log((r.ok?'OK  ':'ÉCHEC ')+r.domaine+r.path+(r.ok?'':' : '+r.erreur))});
  console.log('Bilan recette production SDE : '+bilan.reussis+'/'+bilan.total+' contrôles réussis');
  if(!bilan.ok)process.exitCode=1;
}
