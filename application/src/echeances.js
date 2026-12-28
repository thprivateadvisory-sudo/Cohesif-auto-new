// Dates à ne pas manquer, calculées à partir du dossier. etat : ok | bientot | depasse
const plus = (j, ans, mois = 0) => { const d = new Date(j + 'T12:00:00Z'), n = d.getUTCDate(); d.setUTCDate(1); d.setUTCFullYear(d.getUTCFullYear() + ans); d.setUTCMonth(d.getUTCMonth() + mois); d.setUTCDate(Math.min(n, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return d.toISOString().slice(0, 10); };
const reste = (j, auj) => Math.round((new Date(j) - new Date(auj)) / 864e5);
const nb = (n) => n.toLocaleString('fr-FR');
const dans = (r) => (r < 0 ? `En retard de ${-r} jour${r < -1 ? 's' : ''}.` : r === 0 ? 'C’est aujourd’hui.' : r < 60 ? `Dans ${r} jour${r > 1 ? 's' : ''}.` : `Dans ${Math.round(r / 30.4)} mois.`);

export function echeances(v, auj) {
  if (v.usage === 'achat') return [];
  const l = [];
  // Contrôle technique : avant les 4 ans, puis tous les 2 ans. Défavorable : contre-visite sous 2 mois.
  const ct = v.documents.filter((d) => d.genre === 'controle_technique' && d.jour && d.lu).sort((a, b) => (a.jour < b.jour ? 1 : -1))[0];
  let j = null, titre = 'Contrôle technique';
  if (ct && ct.lu.ct_resultat === 'defavorable_majeur') { j = plus(ct.jour, 0, 2); titre = 'Contre-visite du contrôle technique'; }
  else if (ct && ct.lu.ct_resultat === 'favorable') j = plus(ct.jour, 2);
  else if (!ct && v.mise_circ && plus(v.mise_circ, 4) >= auj) j = plus(v.mise_circ, 4);
  if (j) l.push({ cle: 'ct', titre, jour: j, alerte: 60 });
  for (const d of v.dates || []) l.push({ cle: 'd' + d.id, id: d.id, titre: d.titre, jour: d.jour, km: d.km, alerte: 30 });
  return l.map((e) => {
    const r = e.jour ? reste(e.jour, auj) : null, k = e.km && v.km ? e.km - v.km : null;
    const etat = (r != null && r < 0) || (k != null && k < 0) ? 'depasse' : (r != null && r <= e.alerte) || (k != null && k <= 1000) ? 'bientot' : 'ok';
    return { ...e, etat, texte: [r != null && dans(r), e.km && (k == null ? `À ${nb(e.km)} km.` : k < 0 ? `Dépassé de ${nb(-k)} km.` : `Dans ${nb(k)} km.`)].filter(Boolean).join(' ') };
  }).sort((a, b) => (a.jour || '9') < (b.jour || '9') ? -1 : 1);
}
export const aPrevenir = (l) => l.filter((e) => e.etat !== 'ok');
