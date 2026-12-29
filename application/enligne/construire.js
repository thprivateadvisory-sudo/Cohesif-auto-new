// Prépare une mise en ligne où les écrans sont rangés dans le Worker lui-même.
// Utile quand l'envoi de fichiers statiques n'est pas possible. Usage : npm run deploy:integre
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, extname } from 'node:path';
const ici = import.meta.dirname, racine = join(ici, '..'), pub = join(racine, 'public'), sortie = join(ici, 'genere');
const TYPES = { '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const tous = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? tous(p) : [p]; });
rmSync(sortie, { recursive: true, force: true }); mkdirSync(sortie);
const f = tous(pub).filter((p) => !p.endsWith('_headers')).map((p, i) => {
  const type = TYPES[extname(p)]; if (!type) throw new Error('Type inconnu : ' + p);
  copyFileSync(p, join(sortie, `f${i}.bin`));
  return { i, chemin: '/' + relative(pub, p), type, marque: createHash('sha256').update(readFileSync(p)).digest('hex').slice(0, 16) };
});
// Chaque mise en ligne a sa version : les téléphones prennent tous les fichiers ensemble.
const sw = f.find((x) => x.chemin === '/sw.js'), version = createHash('sha256').update(f.map((x) => x.marque).join()).digest('hex').slice(0, 10);
writeFileSync(join(sortie, `f${sw.i}.bin`), readFileSync(join(pub, 'sw.js'), 'utf8').replace("V = 'dev'", `V = '${version}'`)); sw.marque = version;
const regles = Object.fromEntries(readFileSync(join(pub, '_headers'), 'utf8').split('\n').filter((l) => /^\s+\S/.test(l)).map((l) => { const k = l.indexOf(':'); return [l.slice(0, k).trim(), l.slice(k + 1).trim()]; }));
writeFileSync(join(sortie, 'fichiers.js'), f.map((x) => `import f${x.i} from './f${x.i}.bin';`).join('\n') + `\nexport const REGLES = ${JSON.stringify(regles)};\nexport const FICHIERS = new Map([${f.map((x) => `[${JSON.stringify(x.chemin)}, { corps: f${x.i}, type: ${JSON.stringify(x.type)}, marque: '"${x.marque}"' }]`).join(', ')}]);\n`);
// Même réglage que wrangler.jsonc, sans « assets ».
const conf = JSON.parse(readFileSync(join(racine, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
delete conf.assets; conf.main = 'entree.js'; conf.rules = [{ type: 'Data', globs: ['**/*.bin'], fallthrough: true }];
writeFileSync(join(ici, 'wrangler.json'), JSON.stringify(conf, null, 2));
console.log(f.length + ' fichiers intégrés');
