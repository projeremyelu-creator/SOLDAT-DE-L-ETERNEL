/* Le Worker, les vrais gabarits compilés et des sessions SQLite de test.
 * Tout le trafic Chromium est intercepté : aucune requête de production. */
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {extname, resolve, sep} from 'node:path';
import {fixture} from '../test/helpers/d1.mjs';
import worker from '../src/worker.js';
import {lectureDeRecetteAutorisee} from './recette-lecture-seule.mjs';

const out=process.env.SDE_QA_OUTPUT??'test/captures/sde-digital-5';
mkdirSync(out,{recursive:true});
const root=resolve('public');
const f=fixture();
f.account('soldat-recette','soldat');
f.account('direction-recette','admin');
f.account('contributeur-recette','contributeur');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.json':'application/json'};
f.env.ASSETS.fetch=async req=>{
  const path=resolve(root,'.'+new URL(req.url).pathname);
  if(!path.startsWith(root+sep)||!existsSync(path)||!mime[extname(path)])return new Response('Non disponible en recette',{status:404});
  return new Response(readFileSync(path),{headers:{'content-type':mime[extname(path)]}});
};
const domains=['https://mouvement-sde.org','https://app.mouvement-sde.org'];
const wait={waitUntil(p){void Promise.resolve(p).catch(()=>{});}};
const read=(url,cookie)=>worker.fetch(new Request(url,{
  headers:cookie?{cookie:'sde_s='+cookie}:{},
}),f.env,wait);
const cases=[
  {id:'citadelle',path:'/',origin:0,sel:'.ap-actions'},
  {id:'temple',path:'/priere',origin:0,sel:'[data-sde-anonymous-prayer]'},
  {id:'academy',path:'/academy',origin:0,sel:'.sde-2027-campus'},
  {id:'catalogue',path:'/academy-programme-24',origin:0,sel:'#sde5-course-query'},
  {id:'command',path:'/administration',origin:1,sel:'#sde-operations-panel .ref-command',cookie:'direction-recette'},
  {id:'membre',path:'/mon-espace',origin:1,sel:'.ref-toolbar',cookie:'soldat-recette'},
  {id:'campus',path:'/mon-espace/academy',origin:1,sel:'#studentPage',cookie:'soldat-recette'},
];
const retenus=process.env.SDE_QA_CASE?.split(',')??cases.map(({id})=>id);
const viewports=[{width:360,height:800},{width:390,height:844},{width:768,height:1024},{width:1440,height:900}].filter(v=>!process.env.SDE_QA_WIDTH||v.width===Number(process.env.SDE_QA_WIDTH));
const report={mode:'Worker local, SQLite en mémoire, réseau extérieur bloqué',roles:[],captures:[],erreurs:[]};
const browser=await chromium.launch({
  ...(process.env.SDE_CHROME_EXECUTABLE?{executablePath:process.env.SDE_CHROME_EXECUTABLE}:{}),
  headless:true,args:['--no-sandbox']
});
try {
  for(const domain of domains){
    for(const [path,cookie,attendu] of [
      ['/mon-espace',null,302],['/administration',null,302],
      ['/administration','soldat-recette',403],['/administration','contributeur-recette',200],
      ['/administration','direction-recette',200],['/mon-espace/academy','soldat-recette',200],
    ]){
      const r=await read(domain+path,cookie);
      assert.equal(r.status,attendu,domain+path);
      if(attendu===200||attendu===302)assert.match(r.headers.get('cache-control')??'',/private.*no-store/);
      report.roles.push({domain,path,role:cookie??'anonyme',status:r.status});
    }
  }
  for(const c of cases.filter(c=>retenus.includes(c.id)))for(const viewport of viewports){
    const nom=c.id+'-'+viewport.width;
    const context=await browser.newContext({viewport,locale:'fr-CI',reducedMotion:'reduce',serviceWorkers:'block'});
    try{
      await context.route('**/*',async route=>{
        const req=route.request(),u=new URL(req.url());
        const method=req.method(),body=req.postData();
        if(!domains.includes(u.origin)||u.pathname==='/api/connexion'||
           !lectureDeRecetteAutorisee({method,pathname:u.pathname,body})) return route.abort();
        const r=await worker.fetch(new Request(u.href,{
          method,headers:{...(c.cookie?{cookie:'sde_s='+c.cookie}:{}),
            origin:u.origin,'content-type':req.headers()['content-type']??'application/json'},
          ...(method==='POST'?{body}:{})
        }),f.env,wait);
        return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});
      });
      const page=await context.newPage();
      const erreurs=[];
      page.on('pageerror',e=>erreurs.push(e.message));
      page.setDefaultTimeout(12000);
      await page.clock.setFixedTime(new Date('2026-12-07T22:00:00Z'));
      const r=await page.goto(domains[c.origin]+c.path,{waitUntil:'domcontentloaded'});
      assert.equal(r.status(),200);
      try {await page.locator(c.sel).first().waitFor({state:'visible',timeout:12500})}
      catch(e) {
        const chemin=await page.evaluate(sel=>{
          let el=document.querySelector(sel), états=[];
          while(el){
            const style=getComputedStyle(el);
            états.push([el.tagName,el.id,el.className,style.display,style.visibility,Math.round(el.getBoundingClientRect().height)]);
            el=el.parentElement;
          }
          return états;
        },c.sel);
        throw Error(e.message+'\n'+JSON.stringify(chemin)+'\n'+JSON.stringify(erreurs));
      }
      const theme=await page.evaluate(()=>({
        couleurs:getComputedStyle(document.documentElement).getPropertyValue('--sde5-night').trim(),
        liens:document.querySelectorAll('link[href*="sde-maquettes-integrales.css"]').length,
        largeur:document.documentElement.scrollWidth,fenetre:innerWidth,
      }));
      assert.equal(theme.couleurs,'#081426');
      assert.equal(theme.liens,1);
      if(theme.largeur>theme.fenetre+2) {
        const deplacements=await page.evaluate(()=>[...document.querySelectorAll('body *')].map(e=>{
          const r=e.getBoundingClientRect();
          let bloque=false;
          for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){
            if(/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)&&a.getBoundingClientRect().right<=innerWidth+2){bloque=true;break;}
          }
          return [e.tagName,e.id,String(e.className?.baseVal??e.className),Math.round(r.right),Math.round(r.width),Math.round(r.left),bloque];
        }).filter(x=>x[3]>innerWidth+2&&x[4]&&x[0]!=='SCRIPT'&&!x[6]).sort((a,b)=>b[3]-a[3]).slice(0,15));
        throw Error('Débordement '+theme.largeur+'/'+theme.fenetre+' : '+JSON.stringify(deplacements));
      }
      if(c.id==='citadelle'){
        const actions=page.locator('.ap-actions a');
        assert.equal(await actions.count(),2);
        assert.deepEqual(await actions.evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['/contact#rejoindre','/calendrier']);
        for(const a of await actions.all())assert.ok((await a.boundingBox()).height>=44,'Cible tactile insuffisante');
        const spotlight=page.locator('#sde-home-spotlight article');
        assert.equal(await spotlight.count(),viewport.width<=720?1:0);
        if(viewport.width<=720)assert.match(await spotlight.innerText(),/TPA 2026/);
        assert.equal(await page.locator('[data-sde-original-image]').first().getAttribute('data-sde-original-image'),'/vitrine/maquettes/citadelle-celeste-sde.webp');
      }
      if(c.id==='temple'){
        assert.equal(await page.locator('.sde-section-jumps a:visible').count(),4);
        assert.equal(await page.locator('[data-sde-contact="prieres"]').count(),1);
      }
      if(c.id==='command'){
        await page.screenshot({path:resolve(out,nom+'.png'),animations:'disabled'});
        const lienAgenda=page.getByRole('button',{name:/^(Agenda|Agenda & inscriptions)$/}).filter({visible:true}).first();
        await lienAgenda.focus();
        await page.keyboard.press('Enter');
        await page.waitForURL(u=>u.searchParams.get('module')==='rendezvous');
      }
      if(c.id==='catalogue'){
        const visible=page.locator('#sde5-course-list .course:visible');
        assert.equal(await visible.count(),24);
        await page.locator('#sde5-course-query').fill('ephesiens');
        await page.locator('[data-course-count]').filter({hasText:/cours affiché/}).waitFor();
        const n=await visible.count();assert.ok(n>0&&n<24);
        await page.locator('#sde5-course-query').fill('aucun-module-de-recette');
        assert.equal(await visible.count(),0);
        await page.locator('#sde5-course-query').fill('');
        await page.locator('#cours [data-filter="1"]').click();
        assert.equal(await visible.count(),8);
        await page.locator('#cours [data-filter="all"]').click();
      }
      assert.deepEqual(erreurs,[]);
      if(c.id!=='command')await page.screenshot({path:resolve(out,nom+'.png'),animations:'disabled'});
      report.captures.push({nom,path:c.path,viewport,status:r.status,debordement:theme.largeur-theme.fenetre});
      console.log('OK',nom);
    } catch(e){report.erreurs.push({nom,erreur:e.message});console.error('ÉCHEC',nom,e.message)}
    finally{await context.close()}
  }
} finally {
  await browser.close();f.close();
  writeFileSync(resolve(out,'rapport.json'),JSON.stringify(report,null,2));
}
assert.equal(report.erreurs.length,0);
assert.equal(report.captures.length,cases.filter(c=>retenus.includes(c.id)).length*viewports.length);
