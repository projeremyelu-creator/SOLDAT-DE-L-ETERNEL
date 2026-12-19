/* Export SQL de la base D1 de production (lecture seule) vers d1.sql, pour les
   script de copie des comptes vers Clerk. D1 met les autres requêtes en attente
   pendant l'export : à lancer à une heure calme. Le fichier contient des données
   personnelles : il reste sur la machine qui l'exécute et n'est jamais publié. */
import {spawnSync} from 'node:child_process';
import {deploymentEnvironment} from '../deploy-cloudflare.mjs';
const env = deploymentEnvironment(process.env);
if (process.env.GITHUB_ACTIONS === 'true') for (const k of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_API_KEY']) if (env[k]) console.log('::add-mask::' + env[k]);
const r = spawnSync('npx', ['--yes', 'wrangler@4.154.0', 'd1', 'export', 'sde-digital', '--remote', '--output', process.argv[2] || 'd1.sql'], {env, stdio: 'inherit'});
process.exitCode = r.status ?? 1;
