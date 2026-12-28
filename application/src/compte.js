// Compte : un objet par client, avec sa propre base. Les données d'un client ne côtoient jamais celles d'un autre.
import { DurableObject } from 'cloudflare:workers';
import { OFFRES } from './offres.js';
import { chercherRappels } from './rappels.js';
import { envoyerEmail } from './email.js';
import { echeances, aPrevenir } from './echeances.js';
import { alea, aujourdhui, entier, jour, sha, texte } from './outils.js';

const CHAMPS = { nom: 60, marque: 40, modele: 60, version: 100, immat: 12, vin: 17, energie: 30, boite: 30, couleur: 30, mise_circ: 'j', km: 'n', ch: 'n', cv: 'n', proprietaires: 'n', reception: 40, moteur: 60, cylindres: 'n', usage: 12, prix: 'n', description: 3000, defauts: 2000, equipements: 2000 };
const PART = 1_500_000;

export class Compte extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS profil (k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS sessions (h TEXT PRIMARY KEY, fin INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS vehicules (id INTEGER PRIMARY KEY AUTOINCREMENT, cree TEXT NOT NULL, ${Object.keys(CHAMPS).map((c) => `${c} ${CHAMPS[c] === 'n' ? 'INTEGER' : 'TEXT'}`).join(', ')}, jeton TEXT, vente TEXT, verif TEXT, rappels TEXT, visite TEXT);
      CREATE TABLE IF NOT EXISTS photos (id INTEGER PRIMARY KEY AUTOINCREMENT, vehicule INTEGER NOT NULL, angle TEXT NOT NULL, legende TEXT, cut INTEGER DEFAULT 0, studio INTEGER DEFAULT 0, publique INTEGER DEFAULT 1, reglages TEXT, v INTEGER DEFAULT 1);
      CREATE TABLE IF NOT EXISTS documents (id INTEGER PRIMARY KEY AUTOINCREMENT, vehicule INTEGER NOT NULL, nom TEXT, genre TEXT, jour TEXT, lu TEXT, cree TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS carnet (id INTEGER PRIMARY KEY AUTOINCREMENT, vehicule INTEGER NOT NULL, jour TEXT NOT NULL, km INTEGER, titre TEXT NOT NULL, genre TEXT, detail TEXT, qui TEXT, montant INTEGER, document INTEGER);
      CREATE TABLE IF NOT EXISTS blobs (k TEXT NOT NULL, n INTEGER NOT NULL, type TEXT, d BLOB NOT NULL, PRIMARY KEY (k, n));
      CREATE TABLE IF NOT EXISTS travaux (id INTEGER PRIMARY KEY AUTOINCREMENT, vehicule INTEGER NOT NULL, genre TEXT NOT NULL, cree TEXT NOT NULL, titre TEXT, demande TEXT, resultat TEXT);
      CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, vehicule INTEGER NOT NULL, role TEXT NOT NULL, texte TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS dates (id INTEGER PRIMARY KEY AUTOINCREMENT, vehicule INTEGER NOT NULL, titre TEXT NOT NULL, jour TEXT, km INTEGER);
      CREATE TABLE IF NOT EXISTS prevenus (k TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS conso (mois TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (mois, k));`);
  }
  tous(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  un(q, ...a) { return this.tous(q, ...a)[0] || null; }
  run(q, ...a) { this.sql.exec(q, ...a); }
  der() { return this.un('SELECT last_insert_rowid() AS id').id; }
  lireProfil() { return Object.fromEntries(this.tous('SELECT k, v FROM profil').map((l) => [l.k, l.v])); }
  profil(o) { for (const [k, v] of Object.entries(o || {})) this.run('INSERT OR REPLACE INTO profil VALUES (?, ?)', k, v == null ? '' : String(v)); return this.lireProfil(); }

  // ---------- sessions ----------
  async ouvrir() { const s = alea(32); this.run('DELETE FROM sessions WHERE fin < ?', Date.now()); this.run('INSERT INTO sessions VALUES (?, ?)', await sha(s), Date.now() + 90 * 864e5); return s; }
  async valide(s) { return !!this.un('SELECT 1 FROM sessions WHERE h = ? AND fin > ?', await sha(s), Date.now()); }
  async fermer(s) { if (s) this.run('DELETE FROM sessions WHERE h = ?', await sha(s)); else this.run('DELETE FROM sessions'); }
  async toutEffacer() { await this.ctx.storage.deleteAll(); }

  // ---------- offre et consommation ----------
  offre() { const p = this.lireProfil(); return OFFRES[p.offre] ? { cle: p.offre, ...OFFRES[p.offre] } : { cle: 'gratuit', ...OFFRES.gratuit }; }
  conso() { const m = aujourdhui().slice(0, 7), o = this.offre(), c = Object.fromEntries(this.tous('SELECT k, n FROM conso WHERE mois = ?', m).map((l) => [l.k, l.n])); return { ia: { n: c.ia || 0, max: o.ia }, pieces: { n: c.pieces || 0, max: o.pieces }, photos: { n: c.photos || 0, max: o.photos } }; }
  prendre(k) { const c = this.conso()[k]; if (c.n >= c.max) return false; this.run('INSERT INTO conso VALUES (?, ?, 1) ON CONFLICT (mois, k) DO UPDATE SET n = n + 1', aujourdhui().slice(0, 7), k); return true; }
  rendre(k) { this.run('UPDATE conso SET n = MAX(0, n - 1) WHERE mois = ? AND k = ?', aujourdhui().slice(0, 7), k); }

  moi() {
    const p = this.lireProfil(), o = this.offre();
    return { email: p.email, prenom: p.prenom || '', telephone: p.telephone || '', alertes: p.alertes !== 'non', ville: p.ville || '', abonne: !!p.stripe, finLe: p.finLe || null, offre: { cle: o.cle, nom: o.nom, vehicules: o.vehicules }, conso: this.conso(), vehicules: this.vehicules() };
  }

  // ---------- véhicules ----------
  vehicules() {
    return this.tous('SELECT * FROM vehicules ORDER BY id').map((v) => {
      const p = this.un('SELECT id, v, studio, cut FROM photos WHERE vehicule = ? AND angle NOT IN (\'plaque\') ORDER BY cut DESC, studio DESC, CASE angle WHEN \'av_g\' THEN 0 WHEN \'av_d\' THEN 1 ELSE 2 END, id LIMIT 1', v.id);
      return { id: v.id, marque: v.marque, modele: v.modele, nom: v.nom, version: v.version, immat: v.immat, km: v.km, mise_circ: v.mise_circ, usage: v.usage, vente: !!v.vente, photo: p, alerte: this.vehicule(v.id).echeances.find((e) => e.etat !== 'ok') || null };
    });
  }
  champs(b) {
    const o = {};
    for (const [c, t] of Object.entries(CHAMPS)) if (c in b) o[c] = t === 'n' ? entier(b[c]) : t === 'j' ? jour(b[c]) : texte(b[c], t) || null;
    if (o.immat) { const s = o.immat.toUpperCase().replace(/[^A-Z0-9]/g, ''); o.immat = /^[A-Z]{2}\d{3}[A-Z]{2}$/.test(s) ? `${s.slice(0, 2)}-${s.slice(2, 5)}-${s.slice(5)}` : s; }
    if (o.vin) o.vin = o.vin.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if ('usage' in o) o.usage = o.usage === 'achat' ? 'achat' : 'possede';
    return o;
  }
  creerVehicule(b) {
    if (this.un('SELECT COUNT(*) AS n FROM vehicules').n >= this.offre().vehicules) return null;
    const o = { usage: 'possede', ...this.champs(b) }, k = Object.keys(o);
    this.run(`INSERT INTO vehicules (cree, ${k.join(', ')}) VALUES (?${', ?'.repeat(k.length)})`, aujourdhui(), ...Object.values(o));
    return this.der();
  }
  majVehicule(id, b, vides = false) {
    const v = this.un('SELECT * FROM vehicules WHERE id = ?', id); if (!v) return false;
    const o = this.champs(b);
    if (vides) for (const c of Object.keys(o)) if (o[c] == null || (v[c] != null && v[c] !== '')) delete o[c];
    const k = Object.keys(o); if (k.length) this.run(`UPDATE vehicules SET ${k.map((c) => c + ' = ?').join(', ')} WHERE id = ?`, ...Object.values(o), id);
    return k;
  }
  poser(id, o) { for (const c of ['jeton', 'vente', 'verif', 'rappels', 'visite']) if (c in o) this.run(`UPDATE vehicules SET ${c} = ? WHERE id = ?`, o[c] == null ? null : typeof o[c] === 'string' ? o[c] : JSON.stringify(o[c]), id); }
  vehicule(id) {
    const v = this.un('SELECT * FROM vehicules WHERE id = ?', id); if (!v) return null;
    for (const c of ['vente', 'verif', 'rappels', 'visite']) v[c] = v[c] ? JSON.parse(v[c]) : null;
    const dates = this.tous('SELECT * FROM dates WHERE vehicule = ?', id);
    const r = {
      ...v, dates,
      photos: this.tous('SELECT id, angle, legende, cut, studio, publique, reglages, v FROM photos WHERE vehicule = ? ORDER BY id', id).map((p) => ({ ...p, reglages: p.reglages ? JSON.parse(p.reglages) : null })),
      documents: this.tous('SELECT id, nom, genre, jour, lu, cree FROM documents WHERE vehicule = ? ORDER BY COALESCE(jour, cree) DESC, id DESC', id).map((d) => ({ ...d, lu: d.lu ? JSON.parse(d.lu) : null })),
      carnet: this.tous('SELECT * FROM carnet WHERE vehicule = ? ORDER BY jour DESC, id DESC', id),
      travaux: this.tous('SELECT id, genre, cree, titre FROM travaux WHERE vehicule = ? ORDER BY id DESC LIMIT 40', id),
    };
    r.echeances = echeances(r, aujourdhui());
    return r;
  }
  effacerVehicule(id) {
    const v = this.un('SELECT jeton FROM vehicules WHERE id = ?', id);
    for (const p of this.tous('SELECT id FROM photos WHERE vehicule = ?', id)) this.effacerPhoto(p.id);
    for (const d of this.tous('SELECT id FROM documents WHERE vehicule = ?', id)) this.effacerDocument(d.id);
    for (const t of ['carnet', 'travaux', 'messages', 'dates']) this.run(`DELETE FROM ${t} WHERE vehicule = ?`, id);
    this.run('DELETE FROM vehicules WHERE id = ?', id);
    return v && v.jeton;
  }

  // ---------- fichiers, coupés en morceaux (une ligne ne peut pas dépasser 2 Mo) ----------
  ecrire(k, type, u8) { this.ctx.storage.transactionSync(() => { this.run('DELETE FROM blobs WHERE k = ?', k); for (let i = 0, n = 0; i < u8.length; i += PART, n++) this.run('INSERT INTO blobs VALUES (?, ?, ?, ?)', k, n, type, u8.slice(i, i + PART)); }); }
  lire(k) {
    const l = this.tous('SELECT type, d FROM blobs WHERE k = ? ORDER BY n', k); if (!l.length) return null;
    const o = new Uint8Array(l.reduce((t, x) => t + x.d.byteLength, 0)); let i = 0; for (const x of l) { o.set(new Uint8Array(x.d), i); i += x.d.byteLength; }
    return { type: l[0].type, octets: o };
  }

  // ---------- photos ----------
  ajouterPhoto(vehicule, angle, legende, type, u8) {
    if (!this.un('SELECT 1 FROM vehicules WHERE id = ?', vehicule)) return null;
    this.run('INSERT INTO photos (vehicule, angle, legende, publique) VALUES (?, ?, ?, ?)', vehicule, angle, legende || null, angle === 'plaque' ? 0 : 1);
    const id = this.der(); this.ecrire(`p${id}-orig`, type, u8); return id;
  }
  photo(id) { return this.un('SELECT * FROM photos WHERE id = ?', id); }
  majPhoto(id, o) { for (const c of ['cut', 'studio', 'publique', 'legende', 'reglages']) if (c in o) this.run(`UPDATE photos SET ${c} = ?, v = v + 1 WHERE id = ?`, o[c], id); }
  effacerPhoto(id) { this.run('DELETE FROM photos WHERE id = ?', id); for (const q of ['orig', 'cut', 'studio']) this.run('DELETE FROM blobs WHERE k = ?', `p${id}-${q}`); }

  // ---------- papiers ----------
  ajouterDocument(vehicule, nom, type, u8) {
    if (!this.un('SELECT 1 FROM vehicules WHERE id = ?', vehicule)) return null;
    this.run('INSERT INTO documents (vehicule, nom, genre, cree) VALUES (?, ?, ?, ?)', vehicule, nom, 'autre', aujourdhui());
    const id = this.der(); this.ecrire(`d${id}`, type, u8); return id;
  }
  document(id) { return this.un('SELECT * FROM documents WHERE id = ?', id); }
  majDocument(id, o) { for (const c of ['nom', 'genre', 'jour', 'lu']) if (c in o) this.run(`UPDATE documents SET ${c} = ? WHERE id = ?`, o[c] && typeof o[c] === 'object' ? JSON.stringify(o[c]) : o[c], id); }
  effacerDocument(id) { this.run('DELETE FROM documents WHERE id = ?', id); this.run('DELETE FROM blobs WHERE k = ?', `d${id}`); this.run('UPDATE carnet SET document = NULL WHERE document = ?', id); }

  // ---------- carnet ----------
  ecrireLigne(vehicule, b, id) {
    const l = { jour: jour(b.jour), km: entier(b.km), titre: texte(b.titre, 120), genre: texte(b.genre, 30) || 'entretien', detail: texte(b.detail, 1500) || null, qui: texte(b.qui, 100) || null, montant: entier(b.montant), document: entier(b.document) };
    if (!l.jour || !l.titre || !this.un('SELECT 1 FROM vehicules WHERE id = ?', vehicule)) return null;
    const k = Object.keys(l);
    if (id) this.run(`UPDATE carnet SET ${k.map((c) => c + ' = ?').join(', ')} WHERE id = ? AND vehicule = ?`, ...Object.values(l), id, vehicule);
    else this.run(`INSERT INTO carnet (vehicule, ${k.join(', ')}) VALUES (?${', ?'.repeat(k.length)})`, vehicule, ...Object.values(l));
    if (l.km && l.jour <= aujourdhui()) this.run('UPDATE vehicules SET km = ? WHERE id = ? AND (km IS NULL OR km < ?)', l.km, vehicule, l.km);
    return true;
  }
  effacerLigne(vehicule, id) { this.run('DELETE FROM carnet WHERE id = ? AND vehicule = ?', id, vehicule); }

  // ---------- travaux de l'IA et discussion ----------
  garder(vehicule, genre, titre, demande, resultat) { this.run('INSERT INTO travaux (vehicule, genre, cree, titre, demande, resultat) VALUES (?, ?, ?, ?, ?, ?)', vehicule, genre, aujourdhui(), texte(titre, 140), JSON.stringify(demande), JSON.stringify(resultat)); return this.der(); }
  travail(id) { const t = this.un('SELECT * FROM travaux WHERE id = ?', id); return t && { ...t, demande: JSON.parse(t.demande), resultat: JSON.parse(t.resultat) }; }
  majTravail(id, resultat) { this.run('UPDATE travaux SET resultat = ? WHERE id = ?', JSON.stringify(resultat), id); }
  effacerTravail(id) { this.run('DELETE FROM travaux WHERE id = ?', id); }
  sons(vehicule) { return this.tous("SELECT cree, demande, resultat FROM travaux WHERE vehicule = ? AND genre = 'son' ORDER BY id DESC LIMIT 3", vehicule).map((t) => ({ jour: t.cree, mesures: JSON.parse(t.demande).mesures, etat: JSON.parse(t.resultat).etat })); }
  discussion(vehicule) { return this.tous('SELECT role, texte FROM messages WHERE vehicule = ? ORDER BY id', vehicule); }
  dire(vehicule, question, reponse) { this.run('INSERT INTO messages (vehicule, role, texte) VALUES (?, ?, ?)', vehicule, 'user', question); this.run('INSERT INTO messages (vehicule, role, texte) VALUES (?, ?, ?)', vehicule, 'assistant', reponse); }
  oublierDiscussion(vehicule) { this.run('DELETE FROM messages WHERE vehicule = ?', vehicule); }
  exporter() { const { stripe, ...p } = this.lireProfil(); return { profil: p, vehicules: this.tous('SELECT id FROM vehicules').map((v) => ({ ...this.vehicule(v.id), discussion: this.discussion(v.id), travaux: this.tous('SELECT id FROM travaux WHERE vehicule = ?', v.id).map((t) => this.travail(t.id)) })) }; }

  // ---------- échéances et surveillance ----------
  ajouterDate(vehicule, b) { const t = texte(b.titre, 80), j = jour(b.jour), k = entier(b.km); if (!t || (!j && !k) || !this.un('SELECT 1 FROM vehicules WHERE id = ?', vehicule)) return null; this.run('INSERT INTO dates (vehicule, titre, jour, km) VALUES (?, ?, ?, ?)', vehicule, t, j, k); return true; }
  effacerDate(id) { this.run('DELETE FROM dates WHERE id = ?', id); }
  async veiller() { if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 864e5); }
  // Une fois par jour : prévient des échéances proches. Une fois par mois : relit les rappels officiels.
  async alarm() {
    await this.ctx.storage.setAlarm(Date.now() + 864e5);
    const p = this.lireProfil(), auj = aujourdhui(); if (!p.email) return;
    const lignes = [];
    for (const { id } of this.tous("SELECT id FROM vehicules WHERE usage = 'possede'")) {
      let v = this.vehicule(id); const nom = [v.marque, v.modele].filter(Boolean).join(' ') || v.nom || 'votre voiture';
      if (v.marque && (v.modele || v.reception) && (!v.rappels || (new Date(auj) - new Date(v.rappels.jour)) / 864e5 >= 30)) {
        try { const vus = new Set(((v.rappels || {}).liste || []).map((x) => x.numero)), liste = await chercherRappels(v); this.poser(id, { rappels: { jour: auj, liste } }); if (v.rappels) for (const r of liste) if (!vus.has(r.numero)) lignes.push({ k: `r${id}-${r.numero}`, texte: `${nom} : nouveau rappel du constructeur. ${r.motif}` }); } catch (e) { console.warn('rappels', e.message); }
      }
      for (const e of aPrevenir(v.echeances)) lignes.push({ k: `e${id}-${e.cle}-${e.jour || e.km}-${e.etat}`, texte: `${nom} : ${e.titre}. ${e.texte}` });
    }
    const neuves = lignes.filter((l) => !this.un('SELECT 1 FROM prevenus WHERE k = ?', l.k));
    if (neuves.length && p.alertes !== 'non' && await envoyerEmail(this.env, p.email, neuves.length > 1 ? 'Votre voiture : des dates à ne pas manquer' : 'Votre voiture : une date à ne pas manquer', ['Bonjour,', ...neuves.map((l) => l.texte), 'Ouvrez l’application pour tout voir. Vous pouvez couper ces messages dans Compte.'])) for (const l of neuves) this.run('INSERT OR IGNORE INTO prevenus VALUES (?)', l.k);
  }
}
