// Annuaire : un seul objet, qui relie une adresse e-mail à son compte et un lien de carnet à son propriétaire.
import { DurableObject } from 'cloudflare:workers';
import { alea, egal, hacher, sha } from './outils.js';

export class Annuaire extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS comptes (email TEXT PRIMARY KEY, id TEXT NOT NULL, sel TEXT NOT NULL, mdp TEXT NOT NULL, cree INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS liens (jeton TEXT PRIMARY KEY, compte TEXT NOT NULL, vehicule INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS essais (k TEXT PRIMARY KEY, n INTEGER NOT NULL, fin INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS codes (email TEXT PRIMARY KEY, code TEXT NOT NULL, fin INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS clients (stripe TEXT PRIMARY KEY, compte TEXT NOT NULL);`);
  }
  un(q, ...a) { return this.ctx.storage.sql.exec(q, ...a).toArray()[0]; }
  run(q, ...a) { this.ctx.storage.sql.exec(q, ...a); }

  // Compteur d'essais par clé. Renvoie false quand la limite est dépassée.
  passe(k, max, duree) {
    const t = Date.now(), l = this.un('SELECT n, fin FROM essais WHERE k = ?', k), n = l && l.fin > t ? l.n + 1 : 1;
    this.run('INSERT OR REPLACE INTO essais VALUES (?, ?, ?)', k, n, n === 1 ? t + duree : l.fin);
    if (Math.random() < 0.02) this.run('DELETE FROM essais WHERE fin < ?', t);
    return n <= max;
  }
  async creer(email, mdp) {
    const sel = alea(16), h = await hacher(mdp, sel), id = alea(18);
    if (this.un('SELECT 1 FROM comptes WHERE email = ?', email)) return null;
    this.run('INSERT INTO comptes VALUES (?, ?, ?, ?, ?)', email, id, sel, h, Date.now());
    return id;
  }
  async verifier(email, mdp) {
    const c = this.un('SELECT * FROM comptes WHERE email = ?', email);
    const h = await hacher(mdp, c ? c.sel : 'x'); // même durée que le compte existe ou non
    return c && egal(h, c.mdp) ? c.id : null;
  }
  async code(email) {
    if (!this.un('SELECT 1 FROM comptes WHERE email = ?', email)) return null;
    const c = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
    this.run('INSERT OR REPLACE INTO codes VALUES (?, ?, ?)', email, await sha(c), Date.now() + 15 * 60_000);
    return c;
  }
  async changer(email, code, mdp) {
    const c = this.un('SELECT * FROM codes WHERE email = ? AND fin > ?', email, Date.now());
    if (!c || !egal(c.code, await sha(code))) return null;
    const sel = alea(16), h = await hacher(mdp, sel);
    this.run('UPDATE comptes SET sel = ?, mdp = ? WHERE email = ?', sel, h, email);
    this.run('DELETE FROM codes WHERE email = ?', email);
    return this.un('SELECT id FROM comptes WHERE email = ?', email).id;
  }
  lier(jeton, compte, vehicule) { this.run('INSERT OR REPLACE INTO liens VALUES (?, ?, ?)', jeton, compte, vehicule); }
  delier(jeton) { this.run('DELETE FROM liens WHERE jeton = ?', jeton); }
  lien(jeton) { return this.un('SELECT compte, vehicule FROM liens WHERE jeton = ?', jeton) || null; }
  client(stripe, compte) { if (compte) this.run('INSERT OR REPLACE INTO clients VALUES (?, ?)', stripe, compte); const c = this.un('SELECT compte FROM clients WHERE stripe = ?', stripe); return c ? c.compte : null; }
  effacer(id) { this.run('DELETE FROM codes WHERE email IN (SELECT email FROM comptes WHERE id = ?)', id); for (const t of ['liens', 'clients']) this.run(`DELETE FROM ${t} WHERE compte = ?`, id); this.run('DELETE FROM comptes WHERE id = ?', id); }
}
