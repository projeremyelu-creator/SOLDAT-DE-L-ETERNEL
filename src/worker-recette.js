import application from './worker.js';
const HOTE = 'sde-digital5-recette.projeremyelu.workers.dev';
export default {
  async fetch(req, env, ctx) {
    if (env.SDE_RECETTE_HOST !== HOTE || new URL(req.url).hostname !== HOTE) {
      return new Response('Recette isolée : hôte non autorisé.', {status:404, headers:{'X-Robots-Tag':'noindex, nofollow'}});
    }
    const r = await application.fetch(req, env, ctx);
    const headers = new Headers(r.headers);
    headers.set('X-Robots-Tag','noindex, nofollow');
    headers.set('X-SDE-Environnement','recette');
    return new Response(r.body, {status:r.status,statusText:r.statusText,headers});
  }
};
