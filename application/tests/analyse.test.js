import test from 'node:test';
import assert from 'node:assert/strict';
import { analyser } from '../public/analyse.js';

// Moteur de synthèse : une explosion par cylindre, du bruit, et au choix un cylindre faible, un claquement ou un sifflement.
let g = 1; const alea = () => { g = (g * 16807) % 2147483647; return g / 1073741823.5 - 1; };
function moteur({ tr = 820, cyl = 4, s = 10, faible = 1, claque = 0, siffle = 0, sr = 48000 }) {
  const x = new Float32Array(sr * s), pas = sr * 120 / tr / cyl; g = 7;
  for (let k = 0; k * pas < x.length; k++) { const a = (k % cyl === 0 ? faible : 1) * (1 + 0.08 * alea()), d = Math.round(k * pas + alea() * 0.01 * pas); for (let i = 0; i < 1400 && d + i < x.length; i++) if (d + i >= 0) x[d + i] += a * 0.25 * Math.exp(-i / 260) * (Math.sin(2 * Math.PI * 140 * i / sr) + 0.7 * alea()); }
  if (claque) for (let d = 0; d < x.length; d += sr * 120 / tr) for (let i = 0; i < 200 && Math.round(d) + i < x.length; i++) x[Math.round(d) + i] += claque * Math.exp(-i / 30) * Math.sin(2 * Math.PI * 4200 * i / sr);
  for (let i = 0; i < x.length; i++) x[i] += 0.012 * alea() + siffle * Math.sin(2 * Math.PI * 2350 * i / sr);
  return x;
}
for (const [tr, cyl] of [[720, 4], [820, 4], [1050, 4], [850, 3], [700, 6]]) test(`régime ${tr} tr/min, ${cyl} cylindres`, () => { const r = analyser(moteur({ tr, cyl }), 48000, { cylindres: cyl }); assert.ok(Math.abs(r.regime_estime - tr) <= 0.04 * tr, JSON.stringify(r)); assert.ok(r.instabilite_pct < 4, JSON.stringify(r)); });
test('régime en accélération', () => { const r = analyser(moteur({ tr: 2500 }), 48000, { phase: 'accelere', cylindres: 4 }); assert.ok(Math.abs(r.regime_estime - 2500) < 100, JSON.stringify(r)); });
test('un cylindre faible se voit', () => { const a = analyser(moteur({}), 48000, { cylindres: 4 }), b = analyser(moteur({ faible: 0.15 }), 48000, { cylindres: 4 }); assert.ok(Math.abs(b.regime_estime - 820) < 40, JSON.stringify(b)); assert.ok(b.rate_allumage > 3 * a.rate_allumage, `${a.rate_allumage} puis ${b.rate_allumage}`); });
test('un claquement se voit et tombe au rythme de l’arbre à cames', () => { const a = analyser(moteur({}), 48000, { cylindres: 4 }), b = analyser(moteur({ claque: 0.9 }), 48000, { cylindres: 4 }); assert.ok(b.chocs > 2 * a.chocs, `${a.chocs} puis ${b.chocs}`); assert.ok(Math.abs(b.chocs_par_tour - 0.5) < 0.05, JSON.stringify(b)); });
test('un sifflement est trouvé à sa fréquence, et rien sans lui', () => { const b = analyser(moteur({ siffle: 0.02 }), 48000, { cylindres: 4 }); assert.ok(Math.abs(b.sifflements[0].hz - 2350) < 12, JSON.stringify(b)); assert.equal(analyser(moteur({}), 48000, { cylindres: 4 }).sifflements.filter((s) => s.hz > 1000).length, 0); });
test('du bruit seul ne donne pas de régime', () => { const x = Float32Array.from({ length: 480000 }, () => 0.1 * alea()), r = analyser(x, 48000, { cylindres: 4 }); assert.equal(r.regime_confiance, 'aucune', JSON.stringify(r)); assert.equal(r.regime_estime, undefined); });
test('saturation signalée', () => { const x = moteur({}).map((v) => Math.max(-1, Math.min(1, v * 8))); assert.ok(analyser(x, 48000, {}).saturation_pct > 0.5); });
