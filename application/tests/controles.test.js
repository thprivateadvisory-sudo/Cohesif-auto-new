import test from 'node:test';
import assert from 'node:assert/strict';
import { controler, vinForme } from '../src/controles.js';
import { trier, reception } from '../src/rappels.js';
import { echeances } from '../src/echeances.js';
const VIN = 'VF3CCHNZTGT123456', AUJ = '2026-12-28';
const doc = (genre, jour, lu = {}) => ({ genre, jour, nom: genre, lu: { kilometrages: [], defaillances: [], interventions: [], points_a_verifier: [], ...lu } });
const v = (o = {}) => ({ usage: 'possede', documents: [], carnet: [], mise_circ: '2016-05-10', ...o });
const etat = (x, cle) => controler(x, AUJ).find((c) => c.cle === cle)?.etat;

test('numéro de châssis', () => { assert.ok(vinForme(VIN)); assert.ok(!vinForme('VF3CCHNZTGT12345O')); assert.equal(etat(v({ vin: VIN, documents: [doc('carte_grise', '2020-01-01', { vin: VIN })] }), 'vin'), 'ok'); assert.equal(etat(v({ vin: VIN, documents: [doc('carte_grise', '2020-01-01', { vin: 'VF3CCHNZTGT123457' })] }), 'vin'), 'alerte'); assert.equal(etat(v(), 'vin'), 'manque'); });
test('kilométrage qui baisse', () => { const d = (a, b) => [doc('facture', '2023-01-01', { kilometrages: [{ jour: '2023-01-01', km: a }] }), doc('controle_technique', '2025-01-01', { kilometrages: [{ jour: '2025-01-01', km: b }] })]; assert.equal(etat(v({ documents: d(90000, 60000) }), 'km'), 'alerte'); assert.equal(etat(v({ documents: d(60000, 90000) }), 'km'), 'ok'); assert.equal(etat(v({ km: 70000, documents: d(60000, 90000) }), 'km'), 'alerte'); });
test('contrôle technique : 6 mois, et moins de 4 ans', () => { assert.equal(etat(v({ documents: [doc('controle_technique', '2026-09-01', { ct_resultat: 'favorable' })] }), 'ct'), 'ok'); assert.equal(etat(v({ documents: [doc('controle_technique', '2026-01-01', { ct_resultat: 'favorable' })] }), 'ct'), 'attention'); assert.equal(etat(v({ documents: [doc('controle_technique', '2026-12-01', { ct_resultat: 'defavorable_majeur' })] }), 'ct'), 'alerte'); assert.equal(etat(v({ mise_circ: '2024-01-01' }), 'ct'), 'ok'); assert.equal(etat(v(), 'ct'), 'manque'); });
test('gage : jamais vert sans preuve récente', () => { assert.equal(etat(v(), 'gage'), 'manque'); assert.equal(etat(v({ documents: [doc('non_gage', '2026-12-20', { situation: 'libre' })] }), 'gage'), 'ok'); assert.equal(etat(v({ documents: [doc('non_gage', '2026-10-20', { situation: 'libre' })] }), 'gage'), 'attention'); assert.equal(etat(v({ documents: [doc('non_gage', '2026-12-20', { situation: null })] }), 'gage'), 'manque'); assert.equal(etat(v({ documents: [doc('histovec', '2026-12-20', { situation: 'opposition' })] }), 'gage'), 'alerte'); });
const fiche = (o) => ({ numero_fiche: '1', date_publication: '2026-01-01', modeles_ou_references: 'rifter, partner voiture particulière', informations_complementaires: 'e2*2007/46*0624*33, e2*2007/46*0625*37', motif_rappel: 'x', identification_produits: ['06.02.2025 - 05.06.2026$$$$'], ...o });
test('rappels : type exact, modèle, dates', () => {
  assert.deepEqual(reception('e2*2007/46*0624*33'), { base: 'e2*2007/46*0624', ext: '33' });
  assert.equal(trier({ modele: 'Rifter', reception: 'e2*2007/46*0624*33', mise_circ: '2026-03-01' }, [fiche()])[0].niveau, 'precis');
  assert.equal(trier({ modele: 'Rifter', mise_circ: '2026-03-01' }, [fiche()])[0].niveau, 'modele');
  assert.equal(trier({ modele: 'Rifter', mise_circ: '2018-03-01' }, [fiche()]).length, 0);
  assert.equal(trier({ modele: 'Rifter', reception: 'e2*2007/46*0999*33' }, [fiche()]).length, 0);
  assert.equal(trier({ modele: '208' }, [fiche({ modeles_ou_references: '2008', informations_complementaires: '' })]).length, 0);
});
test('échéances', () => {
  const e = (x) => echeances(v(x), AUJ);
  assert.equal(e({ mise_circ: '2023-01-15' })[0].jour, '2027-01-15'); assert.equal(e({ mise_circ: '2023-01-15' })[0].etat, 'bientot');
  assert.equal(e({ documents: [doc('controle_technique', '2024-12-01', { ct_resultat: 'favorable' })] })[0].etat, 'depasse');
  assert.equal(e({ documents: [doc('controle_technique', '2026-12-31', { ct_resultat: 'defavorable_majeur' })] })[0].jour, '2027-02-28');
  assert.equal(e({}).length, 0); assert.equal(e({ km: 99500, dates: [{ id: 1, titre: 'Vidange', km: 100000 }] })[0].etat, 'bientot');
});
