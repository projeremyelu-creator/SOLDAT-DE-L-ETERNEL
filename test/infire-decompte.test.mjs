import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const read=p=>readFileSync(p,'utf8');import {CSS_BRAISES,documentDe} from './helpers/braises.mjs';
test('IN FIRE : édition passée annoncée, braises de la page soumises au calme',()=>{
 const fiche=documentDe('programmes.html').getElementById('infire');
 assert.match(fiche.textContent,/Événement terminé/);
 assert.equal(fiche.querySelector('[data-b-decompte],[data-b-participer]'),null,'aucun compte à rebours ni inscription pour une édition passée');
 const braises=CSS_BRAISES();
 assert.match(braises,/prefers-reduced-motion: reduce/);
 assert.match(braises,/b-mouvement-pause/);
 const css=read('public/vitrine/infire-braises.css');
 assert.match(css,/prefers-reduced-motion:reduce\)\{\.decompte-braises\{display:none\}/);
 assert.match(css,/body\[data-motion="paused"\] \.decompte-braises\{display:none\}/);
 const js=read('public/vitrine/subpage.js');
 assert.match(js,/if\(counter&&!calm\(\)\)/,'les braises ne sont créées qu’en mouvement normal');
 assert.match(js,/if\(!calm\(\)&&el\.animate\)/,'le défilement des chiffres respecte le calme');
 assert.match(js,/IN FIRE 2026 s'est tenue/,'l’état après événement est conservé');
});
