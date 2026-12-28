import app from '../src/worker.js';
import { FICHIERS, REGLES } from './genere/fichiers.js';
export { Annuaire, Compte } from '../src/worker.js';

const ASSETS = {
  async fetch(req) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 });
    const f = FICHIERS.get(new URL(req.url).pathname) || FICHIERS.get('/index.html');
    const h = { ...REGLES, 'Content-Type': f.type, ETag: f.marque, 'Cache-Control': 'public, max-age=0, must-revalidate' };
    if ((req.headers.get('If-None-Match') || '').includes(f.marque)) return new Response(null, { status: 304, headers: h });
    return new Response(req.method === 'HEAD' ? null : f.corps, { headers: h });
  },
};
export default { ...app, fetch: (req, env, ctx) => app.fetch(req, { ...env, ASSETS }, ctx) };
