import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
export function RefIcon({name}){const p={home:'M3 10 12 3l9 7M5 9v12h5v-7h4v7h5V9',members:'M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',qr:'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h2v2h-2zM19 15h2v6h-6v-2',money:'M12 2v20M17 5H9a4 4 0 0 0 0 8h6a4 4 0 0 1 0 8H5',mission:'M4 21V3M4 4h14l-3 5 3 5H4',academy:'m2 9 10-5 10 5-10 5-10-5M6 11v7c4 3 8 3 12 0v-7M22 9v9',communication:'m3 10 16-6v16L3 14v-4M7 15v6h3l-1-5',settings:'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8M9 3l-1 3-3 1-2 3 2 2-1 3 2 3 3-1 2 3h3l1-3 3-1 2-3-2-2 1-3-2-3-3 1-2-3H9',exit:'M10 17l5-5-5-5m5 5H3m11-8h6a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-6',search:'m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',menu:'M3 6h18M3 12h18M3 18h18',check:'m4 12 5 5L20 5',urgent:'M12 8v5M12 17v1M12 2 2 21h20L12 2'};return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={p[name]||p.home}/></svg>}
function Avatar({account}){const photo=typeof account.photo==='string'&&/^(https:\/\/|\/_blob\/|data:image\/)/.test(account.photo)?account.photo:'';return <span className="ref-avatar">{photo?<img src={photo} alt=""/>:String(account.nom||'SDE').trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('')}</span>}
function SessionExit(){
 const [pending,setPending]=useState(false),[error,setError]=useState('');
 const leave=async()=>{
  if(pending)return;
  setPending(true);setError('');
  try{
   const response=await fetch('/api/deconnexion',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}'});
   if(!response.ok||(await response.json()).ok!==true)throw Error('Déconnexion non confirmée');
   window.location.replace('/connexion');
  }catch{
   setPending(false);setError('Impossible de vous déconnecter. Réessayez.');
  }
 };
 return <div className="ref-session-exit"><button type="button" onClick={leave} disabled={pending}><RefIcon name="exit"/><span>{pending?'Déconnexion…':'Se déconnecter'}</span></button>{error&&<p role="status">{error}</p>}</div>;
}
const PALETTES=[['tactique','SDE officiel · Bleu nuit · Ivoire · Or'],['contraste','Accessibilité · Contraste renforcé']];
/* Charte unifiée 2026 : seul le bleu nuit/ivoire/or est global ; les deux options conservent ces teintes. */
function paletteInitiale(){try{const p=localStorage.getItem('sde-private-palette');if(localStorage.getItem('sde-private-palette-version')!=='night-ivory-gold-01'){localStorage.setItem('sde-private-palette-version','night-ivory-gold-01');return 'tactique'}return PALETTES.some(([id])=>id===p)?p:'tactique'}catch{return 'tactique'}}
export function ReferenceChrome({portal,current}){
 const account=portal.compte,admin=location.pathname==='/administration',header=document.getElementById('sde-operations-nav'),sidebar=document.getElementById('sde-reference-sidebar');
 const [search,setSearch]=useState(false),[query,setQuery]=useState(''),[mobile,setMobile]=useState(false),[palette,setPalette]=useState(paletteInitiale),[paletteOpen,setPaletteOpen]=useState(false),input=useRef(null),trigger=useRef(null);
 useEffect(()=>{document.documentElement.setAttribute('data-sde-palette',palette);try{localStorage.setItem('sde-private-palette-v2',palette);localStorage.setItem('sde-private-palette',palette)}catch{}},[palette]);
 useEffect(()=>{if(search)input.current?.focus();const key=e=>{if(e.key==='Escape'&&(search||mobile||paletteOpen)){setSearch(false);setMobile(false);setPaletteOpen(false);trigger.current?.focus()}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)},[search,mobile,paletteOpen]);
 const go=m=>{setMobile(false);setSearch(false);setPaletteOpen(false);portal.selectionner(m,{userInitiated:true})};
 // Le bouton Rubriques existe dans le portail historique : il ouvre le même
 // tiroir que Plus. Son ancien panneau était masqué par le thème premium.
 useEffect(()=>{
  const button=document.getElementById('sde-direct-menu-toggle');
  if(!button)return;
  const open=()=>setMobile(v=>!v);
  button.addEventListener('click',open);
  return()=>button.removeEventListener('click',open);
 },[]);
 useEffect(()=>{
  const button=document.getElementById('sde-direct-menu-toggle');
  if(button){
   button.setAttribute('aria-expanded',String(mobile));
   button.textContent=mobile?'Masquer les rubriques':'Afficher les rubriques';
  }
  document.getElementById('sde-direct-tabs')?.classList.remove('sde-direct-tabs-open');
 },[mobile]);
 useEffect(()=>{
  if(!mobile)return;
  const previous=document.body.style.overflow;
  document.body.style.overflow='hidden';
  return()=>{document.body.style.overflow=previous};
 },[mobile]);
 const FAM={'rendezvous':'mis','suivi-poles':'mis','site-public':'mis','academy-direction':'spi','portevoix':'spi','bibliotheque':'spi','academie':'spi','priere':'spi'};const famOf=m=>FAM[m]||'cmd';
 const entries=admin?[['centre-command','Tous les modules','menu'],['pilotage','Vue générale','home'],['adhesions','Adhésions','members'],['annuaire','Membres','members'],...(account.niveau>=3?[['membres','Fiches et voyants','members']]:[]),['anniversaires','Anniversaires','bell'],['scanner','Pointages & QR','qr'],['rendezvous','Agenda & inscriptions','mission'],...(['agenda','secretariat'].filter(m=>[...document.querySelectorAll('#sde-direct-tabs [data-module]')].some(b=>b.dataset.module===m&&!b.disabled)).map(m=>[m,m==='agenda'?'Gestion de l’agenda':'Décisions & secrétariat',m==='agenda'?'mission':'check'])),...(account.niveau>=2?[['finance-direction','Finances','money']]:[]),['suivi-poles','Pôles','mission'],['academy-direction','Soldiers Academy','academy'],['portevoix','Communication','communication'],['bibliotheque','Ressources','academy'],...(account.niveau>=2?[['site-public','Programmes','mission']]:[]),['gestion','Paramètres','settings']]:[['centre-membre','Tous mes services','menu'],['espace-soldat','Mon tableau de bord','home'],['synthese','Synthèse de mon activité','home'],['espace','Mon profil','members'],['carteqr','Ma carte QR','qr'],['rendezvous','Mon agenda','mission'],['academie','Soldiers Academy','academy'],['contributions','Mes cotisations','money'],['priere','Mes prières','communication'],['bibliotheque','Ressources','mission']];
 const entrySections=admin?{
  'centre-command':'Vue d’ensemble',
  'adhesions':'Membres et présences',
  'rendezvous':'Programmes et finances',
  'secretariat':'Gouvernance et décisions',
  'suivi-poles':'Pôles et missions',
  'academy-direction':'Formation et communication',
  'gestion':'Paramètres'
 }:{
  'centre-membre':'Mon accueil',
  'espace':'Ma carte et mon profil',
  'rendezvous':'Vie communautaire',
  'academie':'Formation',
  'contributions':'Finances personnelles',
  'priere':'Prière et ressources'
 };
 // Quatre raccourcis mobiles + « Plus » : Academy, Agenda et Profil restent sous contrôle du routeur et des permissions existantes.
 // Les responsables sans habilitation financière gardent Pointages à la place de Finances.
 const tabs=admin
  ?[['pilotage','Accueil','home'],['annuaire','Membres','members'],['rendezvous','Agenda','mission'],account.niveau>=2?['finance-direction','Finances','money']:['scanner','Pointages','qr']]
  :[['espace-soldat','Accueil','home'],['academie','Academy','academy'],['rendezvous','Agenda','mission'],['espace','Profil','members']];
 const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const options=[...new Map(entries.map(([module,title])=>[module,{module,title}])).values()].filter(x=>fold(x.title+' '+x.module).includes(fold(query)));
 const activeLabel=entries.find(([m])=>m===current)?.[1]||'Espace de pilotage';
 const selected=(m)=>m===current||(m==='espace-soldat'&&current==='synthese')||(m==='academy-direction'&&current==='academie')||(m==='finance-direction'&&current==='finances');
 const tabbar=createPortal(<nav className="ref-tabbar" aria-label="Navigation rapide">{tabs.map(([m,l,i])=><button key={m} onClick={()=>go(m)} aria-current={selected(m)||(m==='espace-soldat'&&current==='synthese')?'page':undefined}><RefIcon name={i}/><span>{l}</span></button>)}<button type="button" onClick={()=>setMobile(true)} aria-label="Afficher toutes les rubriques" aria-haspopup="dialog" aria-expanded={mobile} aria-controls={admin?"ref-accessible-sidebar":"ref-mobile-menu"}><RefIcon name="menu"/><span>Plus</span></button></nav>,document.body);
 return <>{tabbar}{header&&createPortal(<header className="ref-toolbar ops-top-nav" aria-label={admin?'En-tête de l’administration SDE':'En-tête de l’espace membre SDE'}><div className="ref-digital-identity ref-brand-compact"><img src="/vitrine/logo-96.webp" alt="" width="36" height="36"/><span className="ref-brand-caption"><strong>SDE - MOUVEMENT</strong><small>{admin?'Administration':'Espace membre'}</small></span></div>{admin&&<span className="sde-cc-current-module" aria-label="Rubrique actuelle">{activeLabel}</span>}<div className="ref-toolbar-actions"><button type="button" className="ref-palette-trigger" onClick={()=>{setPaletteOpen(v=>!v);setSearch(false)}} aria-label="Choisir l’apparence de mon espace" aria-expanded={paletteOpen} aria-controls="ref-palette-menu" title="Apparence de mon espace"><RefIcon name="settings"/><span>Apparence</span></button><button type="button" ref={trigger} onClick={()=>{setSearch(!search);setPaletteOpen(false)}} aria-label="Rechercher une rubrique" title="Rechercher une rubrique" aria-expanded={search}><RefIcon name="search"/></button><button type="button" onClick={()=>go('preferences')} aria-label="Notifications et rappels" title="Notifications et rappels"><RefIcon name="bell"/></button>{admin&&<button type="button" className="ref-account" aria-label={'Ouvrir mon compte : '+(account.nom||'Administrateur')} title="Mon compte" onClick={()=>{const control=document.getElementById('btn-compte')||document.getElementById('btn-reglages');control?.click()}}><span className="ref-account-copy"><small>{account.niveau>=2?'Administrateur':'Responsable'}</small><strong>{account.nom||'Mon compte'}</strong></span><Avatar account={account}/></button>}</div>{paletteOpen&&<div id="ref-palette-menu" className="ref-palette-menu" role="group" aria-label="Choisir la palette graphique"><strong>Apparence de mon espace</strong><p>Choisissez votre style. Vos données restent inchangées.</p>{PALETTES.map(([id,label])=><button key={id} type="button" className={'ref-palette-option ref-palette-'+id} aria-pressed={palette===id} onClick={()=>{setPalette(id);setPaletteOpen(false)}}><span className="ref-palette-swatch" aria-hidden="true"/><span>{label}</span>{palette===id&&<span className="ref-palette-check" aria-hidden="true">✓</span>}</button>)}</div>}{search&&<div className="ref-switcher" role="dialog" aria-label="Rechercher une rubrique"><label>Rechercher<input ref={input} type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Membres, formations, prières…"/></label><button className="ref-switch-close" onClick={()=>setSearch(false)}>Fermer</button><div>{options.map(o=><button key={o.module} onClick={()=>go(o.module)}>{o.title}</button>)}{!options.length&&<p role="status">Aucune rubrique correspondante.</p>}</div></div>}</header>,header)}{sidebar&&createPortal(<aside id="ref-accessible-sidebar" aria-label={admin?'Navigation administrative SDE':'Navigation membre SDE'} className={'ref-sidebar'+(admin?'':' ref-member-sidebar')+(admin&&mobile?' is-open':'')}>{admin&&<button type="button" className="ref-legacy-close" onClick={()=>setMobile(false)} aria-label="Fermer les rubriques">× Fermer</button>}<a href="/" aria-label="Accueil SDE"><span className="ref-gold-brand" role="img" aria-label={admin?'S.D.E Administration':'S.D.E Espace membre'}/></a><nav aria-label={admin?'Menu du poste de commandement':'Menu de mon espace membre'}>{entries.map(([module,label,icon])=><React.Fragment key={module}>{entrySections[module]&&<span className="ref-nav-section">{entrySections[module]}</span>}<button type="button" data-fam={famOf(module)} onClick={()=>go(module)} aria-current={selected(module)?'page':undefined}><RefIcon name={icon}/><span>{label}</span></button></React.Fragment>)}</nav><SessionExit/>{admin&&<p className="ref-quote">« Des outils au service d’une vision éternelle. »</p>}<a className="ref-member-link" href={admin?'/mon-espace':'/'}>{admin?'Mon espace membre ↗':'Site public ↗'}</a></aside>,sidebar)}{admin&&mobile&&createPortal(<button type="button" className="ref-admin-scrim" aria-label="Fermer les rubriques" onClick={()=>setMobile(false)}/>,document.body)}{!admin&&mobile&&createPortal(<div className="ref-mobile-shade" onClick={e=>{if(e.target===e.currentTarget)setMobile(false)}}><section id="ref-mobile-menu" className="ref-mobile-drawer" role="dialog" aria-modal="true" aria-label="Toutes les rubriques SDE"><header><h2>Toutes les rubriques</h2><button type="button" aria-label="Fermer les rubriques" onClick={()=>setMobile(false)}>Fermer ×</button></header><nav aria-label="Choisir une rubrique">{entries.map(([module,label,icon])=><React.Fragment key={module}>{entrySections[module]&&<span className="ref-nav-section">{entrySections[module]}</span>}<button type="button" data-fam={famOf(module)} aria-current={selected(module)?'page':undefined} onClick={()=>go(module)}><RefIcon name={icon}/><span>{label}</span><span aria-hidden="true">›</span></button></React.Fragment>)}</nav><SessionExit/><div className="ref-mobile-event"><strong>TPA 2026 · Traversée Prophétique Annuelle</strong><span>Vendredi 18 décembre 2026 · 20h · Google Meet</span><a href="/programmes#tpa-2026" onClick={()=>setMobile(false)}>Voir l’affiche et le programme →</a></div><a className="ref-mobile-public" href="/programmes" onClick={()=>setMobile(false)}>Tous les programmes publics ↗</a></section></div>,document.body)}</>;
}
