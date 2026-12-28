// Contrôles faits par le calcul, sans IA : chaque résultat dit ce qui a été comparé, et rien de plus.
// etat : ok | attention | alerte | manque
const nb = (n) => Number(n).toLocaleString('fr-FR');
const fr = (j) => j.split('-').reverse().join('/');
const net = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const jours = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

const POIDS = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9, S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9 };
export const vinForme = (v) => /^[A-HJ-NPR-Z0-9]{17}$/.test(net(v));
export function vinCle(v) { const s = net(v); if (!vinForme(s)) return null; const w = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2]; const r = [...s].reduce((t, c, i) => t + (POIDS[c] ?? Number(c)) * w[i], 0) % 11; return s[8] === (r === 10 ? 'X' : String(r)); }

// Tous les relevés de kilométrage connus, du plus ancien au plus récent.
export function releves(v) {
  const l = [];
  for (const d of v.documents) for (const r of (d.lu && d.lu.kilometrages) || []) if (r.jour && r.km) l.push({ jour: r.jour, km: r.km, source: d.nom || d.genre });
  for (const c of v.carnet) if (c.km && !c.document) l.push({ jour: c.jour, km: c.km, source: `carnet : ${c.titre}` });
  return l.sort((a, b) => (a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : a.km - b.km));
}

export function controler(v, auj) {
  const r = [], dit = (cle, titre, etat, texte) => r.push({ cle, titre, etat, texte });
  const lus = v.documents.filter((d) => d.lu), de = (g) => lus.filter((d) => d.genre === g).sort((a, b) => ((a.jour || '') < (b.jour || '') ? 1 : -1));
  const cg = de('carte_grise')[0], ct = de('controle_technique')[0], hv = de('histovec')[0], ng = de('non_gage')[0];
  const achat = v.usage === 'achat';

  // Numéro de châssis : forme, puis le même partout.
  const vins = lus.filter((d) => vinForme(d.lu.vin)).map((d) => ({ s: net(d.lu.vin), n: d.nom || d.genre })); if (v.vin) vins.unshift({ s: net(v.vin), n: 'la fiche' });
  if (!vins.length) dit('vin', 'Numéro de châssis', 'manque', 'Ajoutez la carte grise : on comparera son numéro (ligne E) à celui des autres papiers.');
  else if (v.vin && !vinForme(v.vin)) dit('vin', 'Numéro de châssis', 'attention', 'Le numéro noté sur la fiche n’a pas la bonne forme : 17 caractères, sans I, O ni Q.');
  else { const diff = vins.filter((x) => x.s !== vins[0].s); if (diff.length) dit('vin', 'Numéro de châssis', 'alerte', `Le numéro n’est pas le même sur ${vins[0].n} et sur ${diff[0].n}. Vérifiez-le sur la voiture avant tout.`); else dit('vin', 'Numéro de châssis', vins.length > 1 ? 'ok' : 'attention', vins.length > 1 ? `Identique sur ${vins.length} sources. Comparez-le aussi à celui frappé sur la voiture.` : 'Un seul papier porte ce numéro. Ajoutez le contrôle technique ou HistoVec pour comparer.'); }

  // Immatriculation : la même partout.
  const pl = lus.filter((d) => d.lu.immat).map((d) => ({ s: net(d.lu.immat), n: d.nom || d.genre })); if (v.immat) pl.unshift({ s: net(v.immat), n: 'la fiche' });
  if (pl.length > 1) { const x = pl.find((p) => p.s !== pl[0].s); dit('immat', 'Immatriculation', x ? 'attention' : 'ok', x ? `${x.n} porte une autre immatriculation. Normal après un changement de plaque, à faire expliquer sinon.` : `Identique sur ${pl.length} sources.`); }

  // Kilométrage : il ne doit jamais baisser.
  const km = releves(v);
  if (km.length < 2) dit('km', 'Kilométrage', 'manque', 'Il faut au moins deux relevés datés : contrôle technique, factures ou HistoVec.');
  else {
    let pire = null; for (let i = 1, max = km[0]; i < km.length; i++) { if (km[i].km < max.km && km[i].jour > max.jour && (!pire || max.km - km[i].km > pire.d)) pire = { d: max.km - km[i].km, a: max, b: km[i] }; if (km[i].km > max.km) max = km[i]; }
    if (pire) dit('km', 'Kilométrage', pire.d > 500 ? 'alerte' : 'attention', `Il baisse : ${nb(pire.a.km)} km le ${fr(pire.a.jour)} (${pire.a.source}), puis ${nb(pire.b.km)} km le ${fr(pire.b.jour)} (${pire.b.source}).${pire.d > 500 ? ' Compteur modifié ou erreur de saisie : demandez une explication écrite.' : ''}`);
    else if (v.km && v.km < km.at(-1).km) dit('km', 'Kilométrage', 'alerte', `Le compteur annoncé (${nb(v.km)} km) est plus bas que le relevé du ${fr(km.at(-1).jour)} (${nb(km.at(-1).km)} km).`);
    else dit('km', 'Kilométrage', 'ok', `${km.length} relevés, toujours en hausse, du ${fr(km[0].jour)} au ${fr(km.at(-1).jour)}.`);
  }

  // Contrôle technique : moins de 6 mois pour vendre un véhicule de plus de 4 ans.
  const age = v.mise_circ ? jours(v.mise_circ, auj) / 365.25 : null;
  if (ct && ct.jour) {
    const j = jours(ct.jour, auj), res = ct.lu.ct_resultat, maj = (ct.lu.defaillances || []).filter((d) => d.gravite !== 'mineure');
    if (res === 'defavorable_critique') dit('ct', 'Contrôle technique', 'alerte', `Défaillance critique au contrôle du ${fr(ct.jour)} : la voiture ne doit pas rouler avant réparation.`);
    else if (res === 'defavorable_majeur') dit('ct', 'Contrôle technique', 'alerte', `Défavorable le ${fr(ct.jour)}${maj.length ? ` : ${maj.slice(0, 3).map((d) => d.texte).join(', ')}` : ''}. Contre-visite à passer sous 2 mois.`);
    else if (res !== 'favorable') dit('ct', 'Contrôle technique', 'attention', `Passé le ${fr(ct.jour)}, résultat non lu avec certitude. Vérifiez-le sur le procès-verbal.`);
    else dit('ct', 'Contrôle technique', j > 183 ? 'attention' : 'ok', j > 183 ? `Favorable le ${fr(ct.jour)}, mais il a plus de 6 mois : il faudra en refaire un pour vendre à un particulier.` : `Favorable le ${fr(ct.jour)}, moins de 6 mois.`);
  } else if (age != null && age < 4) dit('ct', 'Contrôle technique', 'ok', 'Voiture de moins de 4 ans : pas encore obligatoire.');
  else dit('ct', 'Contrôle technique', 'manque', 'Ajoutez le procès-verbal du contrôle technique.');

  // Situation administrative : non-gage de moins de 15 jours, ou HistoVec.
  const adm = [ng, hv].filter(Boolean), pb = adm.find((d) => d.lu.situation === 'opposition');
  if (pb) dit('gage', 'Gage, vol, opposition', 'alerte', `${pb.nom || 'Un papier'} signale une opposition ou un gage : la voiture ne peut pas changer de propriétaire tant que ce n’est pas levé.`);
  else { const d = adm.filter((x) => x.jour && x.lu.situation === 'libre').sort((a, b) => (a.jour < b.jour ? 1 : -1))[0]; if (!d) dit('gage', 'Gage, vol, opposition', 'manque', achat ? 'Demandez au vendeur son certificat de situation administrative ou son rapport HistoVec : les deux sont gratuits.' : 'Ajoutez votre certificat de situation administrative ou votre rapport HistoVec : les deux sont gratuits.'); else { const j = jours(d.jour, auj); dit('gage', 'Gage, vol, opposition', j <= 15 ? 'ok' : 'attention', j <= 15 ? `Rien à signaler au ${fr(d.jour)}.` : `Rien à signaler au ${fr(d.jour)}, mais le papier a ${j} jours. Il doit avoir moins de 15 jours le jour de la vente.`); } }

  // Historique officiel des accidents.
  if (hv) { const a = hv.lu.accident_procedure; dit('accident', 'Accident avec procédure', a === 'oui' ? 'alerte' : a === 'non' ? 'ok' : 'attention', a === 'oui' ? 'HistoVec signale une procédure « véhicule endommagé ». Demandez le rapport d’expert et les factures.' : a === 'non' ? 'Aucune procédure dans HistoVec. Un choc réparé sans expert n’y apparaît pas.' : 'Le rapport HistoVec a été lu, mais pas cette partie. Vérifiez-la vous-même.'); }
  else dit('accident', 'Accident avec procédure', 'manque', achat ? 'Seul le vendeur peut sortir le rapport HistoVec. Demandez-lui le lien.' : 'Sortez votre rapport HistoVec et ajoutez le PDF.');

  // Carte grise.
  dit('cg', 'Carte grise', cg ? 'ok' : 'manque', cg ? 'Lue et enregistrée.' : 'Ajoutez-la : elle remplit la fiche toute seule.');

  // Entretien.
  const suivi = v.carnet.filter((c) => c.genre !== 'controle'), justif = suivi.filter((c) => c.document).length;
  dit('entretien', 'Entretien', !suivi.length ? 'manque' : justif ? 'ok' : 'attention', !suivi.length ? 'Ajoutez les factures : chacune crée sa ligne dans le carnet.' : `${suivi.length} intervention${suivi.length > 1 ? 's' : ''} au carnet, dont ${justif} avec facture.`);

  // Rappels du constructeur.
  if (v.rappels) { const s = v.rappels.liste.filter((x) => x.niveau === 'precis').length, p = v.rappels.liste.length - s; dit('rappels', 'Rappels du constructeur', s ? 'alerte' : p ? 'attention' : 'ok', s ? `${s} rappel${s > 1 ? 's' : ''} correspond${s > 1 ? 'ent' : ''} au type exact de la voiture. La réparation est gratuite chez la marque.` : p ? `${p} rappel${p > 1 ? 's' : ''} sur ce modèle, à vérifier avec le numéro de châssis.` : `Aucun rappel trouvé sur RappelConso le ${fr(v.rappels.jour)}.`); }
  return r;
}
