/* Outils communs aux tests des pages « Le champ de braises » (refonte de décembre 2026). */
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

// jsdom est chargé à la demande : certains contrôles (refonte-sde-hybride) tournent sans dépendances installées.
const require = createRequire(import.meta.url);
const jsdom = () => require('jsdom');

export const PAGES_BRAISES = ['portail.html', 'mouvement.html', 'programmes.html', 'rejoindre.html', 'contact.html', 'soutenir.html', 'soldiers-tv.html'];
// Pages internes habillées par scripts/braises_interne.py (contenu et formulaires d'origine conservés).
export const PAGES_INTERNES = ['pole-reveil.html', 'pole-social.html', 'pole-logistique.html', 'pole-medias.html', 'pole-formation.html', 'prieres.html', 'aleph-12.html',
  'ressources.html', 'projets.html', 'missions-humanitaires.html', 'temoignages.html', 'mediatheque-publique.html', 'plus.html',
  'gouvernance.html', 'transparence.html', 'confidentialite.html', 'rechercher.html',
  'boutique.html', 'calendrier.html', 'communaute.html', 'reseau.html', 'newsletter.html', 'soldiers-voice.html', 'soldiers-award.html'];
export const ROUTES_BRAISES = {'/': 'portail.html', '/mouvement': 'mouvement.html', '/programmes': 'programmes.html', '/rejoindre': 'rejoindre.html', '/contact': 'contact.html', '/soutenir': 'soutenir.html', '/soldiers-tv': 'soldiers-tv.html'};
export const estBraises = (nom) => [...PAGES_BRAISES, ...PAGES_INTERNES].includes(String(nom).replace(/^.*\//, '').replace(/(\.html)?$/, '.html'));
export const lire = (nom) => readFileSync('public/vitrine/' + nom, 'utf8');
export const documentDe = (nom) => new (jsdom().JSDOM)(lire(nom)).window.document;
export const CSS_BRAISES = () => readFileSync('public/vitrine/braises/braises.css', 'utf8');
export const JS_BRAISES = () => readFileSync('public/vitrine/braises/braises.js', 'utf8');

/* Rassemblement daté loin dans le futur : les tests ne vieillissent pas avec le calendrier. */
export const rassemblement = (extra = {}) => ({id: 'tpa-2099', titre: 'Traversée Prophétique Annuelle 2099', sigle: 'TPA', debut: '2099-12-18T20:00:00+00:00', fin: '2099-12-18T23:59:00+00:00',
  lieu: 'En ligne · Google Meet', enLigne: true, lienEnLigne: '', resume: 'Une nuit de prière.', image: '/vitrine/illus/tpa-2026.webp', page: '/programmes#tpa-2026', ...extra});

/* Charge une page braises, simule le réseau et exécute braises.js.
   evenements : contenu de braises/evenements.json ; api : réponse de /api/public ;
   panne : toutes les requêtes échouent ; envois : reçoit les POST. */
export async function pageBraises(nom, {evenements = [rassemblement()], groupe = 'https://chat.whatsapp.com/test', api = [], panne = false, reponse = {ok: true, reference: 'SDE-1042'}, url} = {}) {
  const dom = new (jsdom().JSDOM)(lire(nom), {url: url || 'https://mouvement-sde.org/' + nom.replace(/\.html$/, '').replace(/^portail$/, ''), runScripts: 'outside-only', pretendToBeVisual: true});
  const w = dom.window, envois = [];
  w.matchMedia = () => ({matches: true, addEventListener() {}});
  w.fetch = async (u, opts = {}) => {
    if (panne) throw new Error('hors ligne');
    if (opts.method === 'POST') { envois.push({url: String(u), corps: JSON.parse(opts.body)}); return {ok: true, status: 200, json: async () => reponse}; }
    if (String(u).includes('evenements.json')) return {ok: true, json: async () => ({groupeWhatsApp: groupe, evenements})};
    if (String(u).includes('/api/public')) return {ok: true, json: async () => ({evenements: api})};
    return {ok: false, json: async () => ({})};
  };
  w.URL.createObjectURL = () => 'blob:calendrier';
  w.HTMLDialogElement && (w.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); });
  w.HTMLDialogElement && (w.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); });
  w.eval(JS_BRAISES());
  await new Promise((r) => setTimeout(r, 30));
  return {dom, w, d: w.document, envois, fermer: () => w.close()};
}

// Modules fonctionnels existants réutilisés tels quels par les pages refaites (vidéos transmises, globe de présence).
// Ce ne sont pas des thèmes : ils stylent uniquement leurs propres composants.
export const MODULES_CSS = ['/vitrine/sde-media-archives.css', '/vitrine/globe-sde.css', '/vitrine/sde-public-media.css', '/vitrine/sde-cartes-reelles.css'];
export const sansModules = liste => liste.filter(f => !MODULES_CSS.includes(f.split('?')[0]));
