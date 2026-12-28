// Rappels officiels (RappelConso, données ouvertes de l'État). Croisés avec le modèle, la date
// et le numéro de réception (ligne K de la carte grise), qui désigne le type exact.
import { Erreur } from './outils.js';
const API = 'https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/rappelconso-v2-gtin-espaces/records';
const plat = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ALIAS = { volkswagen: ['volkswagen', 'vw'], vw: ['volkswagen', 'vw'], mercedes: ['mercedes'], 'mercedes-benz': ['mercedes'], citroen: ['citroen', 'citroën'], opel: ['opel', 'vauxhall'], ds: ['ds automobiles', 'ds'], 'land rover': ['land rover'] };
const mots = (s) => plat(s).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
const iso = (d) => { const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(d); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
// « e2*2007/46*0624*33 » : la base (sans l'extension finale) désigne le type.
export const reception = (k) => { const p = String(k || '').toLowerCase().replace(/\s/g, '').split('*'); return p.length >= 3 ? { base: p.slice(0, 3).join('*'), ext: p[3] || null } : null; };

export function trier(v, fiches) {
  const modele = mots(v.modele), rec = reception(v.reception);
  if (!modele.length && !rec) return [];
  const sortie = [];
  for (const f of fiches) {
    const txt = [f.modeles_ou_references, f.informations_complementaires].join(' '), m = ` ${mots(txt).join(' ')} `;
    const memeModele = modele.length > 0 && m.includes(` ${modele.join(' ')} `);
    const types = (plat(f.informations_complementaires).match(/[a-z]\d*\*[0-9/]+\*[0-9]+(?:\*[0-9]+)?/g) || []).map(reception);
    const memeType = rec && types.some((t) => t.base === rec.base && (!t.ext || !rec.ext || Number(t.ext) === Number(rec.ext)));
    if (!memeModele && !memeType) continue;
    const per = [].concat(f.identification_produits || []).join(' ').match(/\d{2}\.\d{2}\.\d{4}/g);
    const [a, b] = per && per.length > 1 ? [iso(per[0]), iso(per[1])] : [null, null];
    // La fabrication précède la mise en circulation, rarement de plus de 18 mois.
    if (v.mise_circ && a && b) { const max = new Date(b + 'T12:00:00Z'); max.setUTCMonth(max.getUTCMonth() + 18); if (v.mise_circ < a || v.mise_circ > max.toISOString().slice(0, 10)) continue; }
    // Type différent alors que la fiche donne ses types et qu'on connaît le nôtre : ce n'est pas notre voiture.
    if (rec && types.length && !types.some((t) => t.base === rec.base)) continue;
    sortie.push({ numero: f.numero_fiche, publie: String(f.date_publication || '').slice(0, 10), modeles: f.modeles_ou_references, motif: f.motif_rappel || 'Motif non précisé', risques: f.risques_encourus, fabrique: a && b ? [a, b] : null, lien: /^https:\/\//.test(f.lien_vers_la_fiche_rappel || '') ? f.lien_vers_la_fiche_rappel : null, niveau: memeType ? 'precis' : 'modele' });
  }
  return sortie.sort((x, y) => (x.niveau === y.niveau ? (x.publie < y.publie ? 1 : -1) : x.niveau === 'precis' ? -1 : 1));
}

export async function chercherRappels(v, api) {
  const marque = plat(v.marque).trim(); if (!marque) throw new Erreur(400, 'Indiquez d’abord la marque et le modèle.');
  const noms = (ALIAS[marque] || [marque]).map((n) => n.replace(/["\\]/g, ''));
  const where = `sous_categorie_produit="automobiles, motos, scooters" and (${noms.map((n) => `marque_produit like "${n}"`).join(' or ')})`;
  const fiches = [];
  for (let offset = 0, total = 1; offset < total && offset < 500; offset += 100) {
    const u = new URL(api || API);
    for (const [k, x] of Object.entries({ where, limit: 100, offset, order_by: 'date_publication desc', select: 'numero_fiche,date_publication,modeles_ou_references,motif_rappel,risques_encourus,lien_vers_la_fiche_rappel,identification_produits,informations_complementaires' })) u.searchParams.set(k, x);
    const r = await fetch(u, { signal: AbortSignal.timeout(15000), cf: { cacheTtl: 21600, cacheEverything: true } });
    if (!r.ok) throw new Erreur(502, 'RappelConso ne répond pas. Réessayez dans un moment.');
    const j = await r.json(); total = j.total_count; fiches.push(...j.results);
  }
  return trier(v, fiches);
}
