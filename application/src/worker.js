// Application Cohesif Auto : adresse unique pour l'écran (dossier public) et les données (/api).
import QRCode from 'qrcode-svg';
import { Annuaire } from './annuaire.js';
import { Compte } from './compte.js';
import { controler, vinForme } from './controles.js';
import { envoyerEmail } from './email.js';
import * as ia from './ia.js';
import { OFFRES } from './offres.js';
import { Erreur, alea, aujourdhui, entier, json, sha, stop, texte, typeFichier } from './outils.js';
import { pagePassport, pagePerdue } from './passeport.js';
import { chercherRappels } from './rappels.js';
import { abonner, crochetStripe, portail } from './paiement.js';
export { Annuaire, Compte };

const ANGLES = { av_g: 'ext', cote_g: 'ext', ar_g: 'ext', arriere: 'ext', ar_d: 'ext', cote_d: 'ext', av_d: 'ext', avant: 'ext', poste: 'int', compteur: 'int', sieges_av: 'int', sieges_ar: 'int', coffre: 'int', moteur: 'det', jante: 'det', dessous: 'det', defaut: 'det', autre: 'det' };
const annuaire = (env) => env.ANNUAIRE.get(env.ANNUAIRE.idFromName('tous'));
const compte = (env, id) => env.COMPTES.get(env.COMPTES.idFromName(id));
const mail = (v) => { const e = texte(v, 200).toLowerCase(); return /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/.test(e) ? e : stop(400, 'Cette adresse e-mail n’est pas valide.'); };
const mdpOk = (v) => (typeof v === 'string' && v.length >= 10 && v.length <= 200 ? v : stop(400, 'Le mot de passe doit faire au moins 10 caractères.'));
const cookie = (v, age, url) => `ca_session=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${url.protocol === 'https:' ? '; Secure' : ''}`;
const SECURITE = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY' };

export default {
  async fetch(req, env, ctx) {
    let r;
    try { r = await route(req, env, ctx); }
    catch (e) { const x = e instanceof Erreur ? e : null; if (!x) console.error(e && e.stack || e); r = json({ erreur: x ? x.message : 'Un problème est survenu. Réessayez.' }, x ? x.status : 500); }
    if (r.status === 101) return r;
    r = new Response(r.body, r); for (const [k, v] of Object.entries(SECURITE)) if (!r.headers.has(k)) r.headers.set(k, v);
    return r;
  },
};

async function corps(req, max) {
  if (Number(req.headers.get('Content-Length') || 0) > max) stop(413, 'Ce fichier est trop lourd.');
  const b = await req.arrayBuffer(); if (b.byteLength > max) stop(413, 'Ce fichier est trop lourd.');
  return new Uint8Array(b);
}
async function jsonCorps(req, max = 300_000) { const u = await corps(req, max); if (!u.length) return {}; try { const o = JSON.parse(new TextDecoder().decode(u)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { stop(400, 'Demande illisible.'); } }
const deB64 = (s, max = 6_000_000) => { if (typeof s !== 'string' || s.length > max) stop(413, 'Cette photo est trop lourde.'); let b; try { b = Uint8Array.from(atob(s.replace(/^data:[^,]*,/, '')), (c) => c.charCodeAt(0)); } catch { stop(400, 'Photo illisible.'); } const type = typeFichier(b); if (!type || type === 'application/pdf') stop(400, 'Photo illisible.'); return { type, octets: b }; };

// Réponse longue : une ligne de vie toutes les 8 secondes, puis le résultat. Le travail va au bout même si l'écran se ferme.
function flux(ctx, travail) {
  const { readable, writable } = new TransformStream(), w = writable.getWriter(), enc = new TextEncoder(); let ouvert = true;
  const dire = (o) => { if (ouvert) w.write(enc.encode(JSON.stringify(o) + '\n')).catch(() => { ouvert = false; }); };
  const vie = setInterval(() => dire({ t: 'vie' }), 8000); dire({ t: 'vie' });
  ctx.waitUntil((async () => { try { dire({ t: 'fin', d: await travail(dire) }); } catch (e) { const x = ia.erreurIA(e); dire({ t: 'erreur', d: x.message, s: x.status }); } finally { clearInterval(vie); if (ouvert) await w.close().catch(() => {}); } })());
  return new Response(readable, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
}

async function route(req, env, ctx) {
  const url = new URL(req.url), p = url.pathname, m = req.method, ip = req.headers.get('CF-Connecting-IP') || 'local';
  let x;
  if ((x = p.match(/^\/p\/([\w-]{20,60})$/)) && m === 'GET') return passeport(env, url, x[1]);
  if (!p.startsWith('/api/')) return p.startsWith('/p/') ? pagePerdue() : env.ASSETS.fetch(req);
  const a = annuaire(env);

  // ---------- ouvert à tous ----------
  if (p === '/api/stripe' && m === 'POST') return crochetStripe(req, env, a, (id) => compte(env, id));
  if ((x = p.match(/^\/api\/p\/([\w-]{20,60})\/photo\/(\d+)$/)) && m === 'GET') {
    const l = await a.lien(x[1]); if (!l) stop(404, 'Introuvable.');
    const c = compte(env, l.compte), ph = await c.photo(Number(x[2])); if (!ph || ph.vehicule !== l.vehicule || !ph.publique) stop(404, 'Introuvable.');
    return fichier(await c.lire(`p${ph.id}-${ph.studio ? 'studio' : 'orig'}`), 'public, max-age=300');
  }
  // Un autre site ne peut pas envoyer de demande à la place du client.
  if (m !== 'GET') { const o = req.headers.get('Origin'); if (o && o !== url.origin) stop(403, 'Origine refusée.'); }
  if ((x = p.match(/^\/api\/p\/([\w-]{20,60})\/contact$/)) && m === 'POST') {
    const l = await a.lien(x[1]), v = l && await compte(env, l.compte).vehicule(l.vehicule); if (!v || !v.vente) stop(404, 'Ce véhicule n’est plus en vente.');
    if (!(await a.passe('contact:' + await sha(ip), 8, 36e5))) stop(429, 'Trop de messages. Réessayez plus tard.');
    const b = await jsonCorps(req); if (b._gotcha) return json({ ok: true });
    const nom = texte(b.nom, 100), tel = texte(b.telephone, 30); if (!nom || tel.replace(/\D/g, '').length < 9) stop(400, 'Indiquez votre nom et votre téléphone.');
    await versEspace(env, ip, { nom, telephone: tel, message: `Acheteur intéressé par ${nomVehicule(v)}, vendu par un client de l’application. ${texte(b.message, 1500)}`, vehicule: nomVehicule(v), carnet: `${url.origin}/p/${x[1]}` });
    return json({ ok: true });
  }
  if (p === '/api/infos') return json({ invitation: !!env.CODE_INVITATION, ia: !!env.ANTHROPIC_API_KEY, email: !!env.RESEND_API_KEY, offres: Object.entries(OFFRES).map(([cle, o]) => ({ cle, nom: o.nom, prix: o.prix, vehicules: o.vehicules, ia: o.ia, pieces: o.pieces, photos: o.photos, vente: !!(o.prixStripe && env.STRIPE_SECRET_KEY) })) });
  if (p.startsWith('/api/entrer/') && m === 'POST') {
    if (!(await a.passe('entrer:' + await sha(ip), 30, 9e5))) stop(429, 'Trop d’essais. Réessayez dans un quart d’heure.');
    const b = await jsonCorps(req), e = mail(b.email), q = p.slice(12); let id;
    if (q === 'creer') {
      if (env.CODE_INVITATION && texte(b.invitation, 60).toUpperCase() !== env.CODE_INVITATION.toUpperCase()) stop(403, 'Ce code d’invitation n’est pas le bon.');
      if (b.accord !== true) stop(400, 'Cochez la case pour créer votre compte.');
      id = await a.creer(e, mdpOk(b.mdp)); if (!id) stop(409, 'Un compte existe déjà avec cette adresse. Connectez-vous.');
      await compte(env, id).profil({ email: e, prenom: texte(b.prenom, 60), accord: new Date().toISOString(), ...(env.CODE_INVITATION ? { offre: 'famille' } : {}) }); await compte(env, id).veiller();
    } else if (q === 'connexion') {
      if (!(await a.passe('mdp:' + await sha(e), 10, 9e5))) stop(429, 'Trop d’essais sur ce compte. Réessayez dans un quart d’heure.');
      id = await a.verifier(e, String(b.mdp || '')); if (!id) stop(401, 'L’adresse ou le mot de passe n’est pas le bon.');
    } else if (q === 'oubli') {
      if (!env.RESEND_API_KEY) stop(503, 'L’envoi d’e-mails n’est pas encore ouvert. Écrivez-nous.');
      if (await a.passe('oubli:' + await sha(e), 4, 36e5)) { const c = await a.code(e); if (c) await envoyerEmail(env, e, `Votre code : ${c}`, ['Bonjour,', `Votre code pour choisir un nouveau mot de passe : ${c}`, 'Il est valable 15 minutes. Si vous n’avez rien demandé, ignorez ce message.']); }
      return json({ ok: true });
    } else if (q === 'changer') {
      if (!(await a.passe('code:' + await sha(e), 6, 9e5))) stop(429, 'Trop d’essais. Demandez un nouveau code.');
      id = await a.changer(e, texte(b.code, 6), mdpOk(b.mdp)); if (!id) stop(400, 'Ce code n’est pas le bon, ou il a expiré.');
      await compte(env, id).fermer();
    } else stop(404, 'Introuvable.');
    const s = await compte(env, id).ouvrir();
    return json({ ok: true }, 200, { 'Set-Cookie': cookie(`${id}.${s}`, 90 * 86400, url) });
  }

  // ---------- réservé au client connecté ----------
  const [id, s] = ((req.headers.get('Cookie') || '').match(/(?:^|;\s*)ca_session=([\w-]+\.[\w-]+)/) || ['', ''])[1].split('.');
  if (!id || id.length < 20 || !s) stop(401, 'Connectez-vous.');
  const c = compte(env, id); if (!(await c.valide(s))) stop(401, 'Connectez-vous.');
  const dehors = { 'Set-Cookie': cookie('', 0, url) };

  if (p === '/api/moi') {
    if (m === 'GET') return json(await c.moi());
    if (m === 'PATCH') { const b = await jsonCorps(req), o = {}; for (const k of ['prenom', 'telephone', 'ville']) if (k in b) o[k] = texte(b[k], 80); if ('alertes' in b) o.alertes = b.alertes ? 'oui' : 'non'; await c.profil(o); return json(await c.moi()); }
    if (m === 'DELETE') {
      const pr = await c.lireProfil(), b = await jsonCorps(req); if (!(await a.verifier(pr.email, String(b.mdp || '')))) stop(401, 'Le mot de passe n’est pas le bon.');
      if (pr.stripe) stop(409, 'Résiliez d’abord votre abonnement, puis supprimez le compte.');
      await a.effacer(id); await c.toutEffacer(); return json({ ok: true }, 200, dehors);
    }
  }
  if (p === '/api/sortir' && m === 'POST') { await c.fermer(s); return json({ ok: true }, 200, dehors); }
  if (p === '/api/export' && m === 'GET') return json(await c.exporter(), 200, { 'Content-Disposition': 'attachment; filename="mes-donnees-cohesif-auto.json"' });
  if (p === '/api/abonner' && m === 'POST') return abonner(env, url, id, c, await jsonCorps(req));
  if (p === '/api/portail' && m === 'POST') return portail(env, url, c);
  if (p === '/api/demande' && m === 'POST') {
    const b = await jsonCorps(req), pr = await c.lireProfil(), tel = texte(b.telephone, 30); if (tel.replace(/\D/g, '').length < 9) stop(400, 'Indiquez un téléphone pour vous rappeler.');
    if (!(await a.passe('demande:' + id, 6, 864e5))) stop(429, 'Vous avez déjà envoyé plusieurs demandes aujourd’hui.');
    const quoi = { solidaire: 'Garage solidaire : veut être prévenu de l’ouverture', garage: 'Garage qui veut devenir partenaire' }[b.quoi] || stop(400, 'Demande inconnue.');
    await versEspace(env, ip, { nom: texte(b.nom, 100) || pr.prenom || pr.email, email: pr.email, telephone: tel, ville: texte(b.ville, 80), message: `${quoi}. ${texte(b.message, 1000)}` });
    return json({ ok: true });
  }

  if (p === '/api/vehicules' && m === 'POST') { const n = await c.creerVehicule(await jsonCorps(req)); if (!n) stop(402, 'Votre offre ne permet pas d’ajouter un véhicule de plus.'); return json({ id: n }); }
  if ((x = p.match(/^\/api\/vehicules\/(\d+)(?:\/([a-z]+))?(?:\/(\d+))?$/))) return vehicule(req, env, ctx, { c, a, id, url, ip, vid: Number(x[1]), quoi: x[2] || '', n: x[3] ? Number(x[3]) : null });

  if ((x = p.match(/^\/api\/photos\/(\d+)(?:\/([a-z]+))?$/))) {
    const pid = Number(x[1]), ph = await c.photo(pid), q = x[2]; if (!ph) stop(404, 'Photo introuvable.');
    if (m === 'GET' && ['orig', 'cut', 'studio'].includes(q)) return fichier(await c.lire(`p${pid}-${q}`), 'private, max-age=31536000, immutable');
    if (m === 'POST' && q === 'detourer') {
      if (ANGLES[ph.angle] !== 'ext') stop(400, 'Le studio est réservé aux photos extérieures.');
      const o = await c.lire(`p${pid}-orig`);
      try {
        const r = (await env.IMAGES.input(new Blob([o.octets]).stream()).transform({ width: 1600, fit: 'scale-down', segment: 'foreground' }).output({ format: 'image/webp', quality: 90 })).response();
        if (!r.ok) throw new Error('réponse ' + r.status);
        await c.ecrire(`p${pid}-cut`, 'image/webp', new Uint8Array(await r.arrayBuffer())); await c.majPhoto(pid, { cut: 1 }); return json({ ok: true });
      } catch (e) { console.error('détourage', e && e.message); stop(502, 'Le fond n’a pas pu être retiré. La photo d’origine est gardée.'); }
    }
    if (m === 'PUT' && q === 'studio') { if (ANGLES[ph.angle] !== 'ext') stop(400, 'Le studio est réservé aux photos extérieures.'); const b = await jsonCorps(req, 6_500_000), im = deB64(b.data); await c.ecrire(`p${pid}-studio`, im.type, im.octets); await c.majPhoto(pid, { studio: 1, reglages: JSON.stringify(b.reglages || {}).slice(0, 500) }); return json({ ok: true }); }
    if (m === 'PATCH' && !q) { const b = await jsonCorps(req), o = {}; if ('publique' in b) o.publique = b.publique ? 1 : 0; if ('legende' in b) o.legende = texte(b.legende, 160) || null; if ('studio' in b) o.studio = b.studio && await c.lire(`p${pid}-studio`) ? 1 : 0; await c.majPhoto(pid, o); return json({ ok: true }); }
    if (m === 'DELETE' && !q) { await c.effacerPhoto(pid); return json({ ok: true }); }
  }
  if ((x = p.match(/^\/api\/documents\/(\d+)$/))) { const n = Number(x[1]); if (!(await c.document(n))) stop(404, 'Papier introuvable.'); if (m === 'GET') return fichier(await c.lire('d' + n), 'private, no-store'); if (m === 'DELETE') { await c.effacerDocument(n); return json({ ok: true }); } }
  if ((x = p.match(/^\/api\/travaux\/(\d+)$/))) { const n = Number(x[1]), t = await c.travail(n); if (!t) stop(404, 'Introuvable.'); if (m === 'GET') return json(t); if (m === 'DELETE') { await c.effacerTravail(n); return json({ ok: true }); } if (m === 'PATCH') { const b = await jsonCorps(req); if (Array.isArray(b.faites)) await c.majTravail(n, { ...t.resultat, faites: b.faites.filter(Number.isInteger).slice(0, 100) }); return json({ ok: true }); } }
  stop(404, 'Introuvable.');
}

const fichier = (f, cache) => (f ? new Response(f.octets, { headers: { 'Content-Type': f.type, 'Cache-Control': cache, 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" } }) : stop(404, 'Introuvable.'));
const nomVehicule = (v) => [v.marque, v.modele].filter(Boolean).join(' ') || v.nom || 'Véhicule';

// Demande envoyée dans l'Espace Groupe Cohesif, par la même porte que les formulaires du site.
async function versEspace(env, ip, b) {
  const r = env.ESPACE ? await env.ESPACE.fetch('https://espace-groupe-cohesif.muddy-fog-dddb.workers.dev/api/public/lead', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: 'https://cohesifauto.fr', 'CF-Connecting-IP': ip }, body: JSON.stringify({ ...b, pole: 'auto', page: 'Application Cohesif Auto' }) }).catch(() => null) : null;
  if (!r || !r.ok) { console.error('espace', r && r.status); stop(502, 'L’envoi n’a pas marché. Appelez-nous au 07 56 85 57 27.'); }
}

// Prend une part de l'offre avant d'appeler l'IA, et la rend si l'appel échoue.
async function avecIA(env, c, genre, f) {
  if (!env.ANTHROPIC_API_KEY) stop(503, 'L’IA n’est pas encore branchée.');
  if (!(await c.prendre(genre))) stop(402, genre === 'pieces' ? 'Vous avez utilisé toutes vos recherches du mois.' : 'Vous avez utilisé toutes vos questions du mois.');
  try { return await f(); } catch (e) { await c.rendre(genre); throw e; }
}

async function vehicule(req, env, ctx, { c, a, id, url, ip, vid, quoi, n }) {
  const m = req.method, v = await c.vehicule(vid); if (!v) stop(404, 'Véhicule introuvable.');
  const IA = (genre, f) => flux(ctx, (dire) => avecIA(env, c, genre, () => f(dire)));
  if (!quoi) {
    if (m === 'GET') return json({ ...v, controles: controler(v, aujourdhui()), lien: v.jeton ? `${url.origin}/p/${v.jeton}` : null });
    if (m === 'PATCH') { const b = await jsonCorps(req); if (b.vin && !vinForme(b.vin)) stop(400, 'Le numéro de châssis fait 17 caractères, sans I, O ni Q.'); await c.majVehicule(vid, b); if (['marque', 'modele', 'reception', 'mise_circ'].some((k) => k in b && b[k] !== v[k])) await c.poser(vid, { rappels: null }); return json({ ok: true }); }
    if (m === 'DELETE') { const j = await c.effacerVehicule(vid); if (j) await a.delier(j); return json({ ok: true }); }
  }
  if (quoi === 'photos' && m === 'POST') {
    const angle = url.searchParams.get('angle'); if (!ANGLES[angle]) stop(400, 'Vue inconnue.');
    const u = await corps(req, 8_000_000), type = typeFichier(u); if (!type || type === 'application/pdf') stop(400, 'Ce fichier n’est pas une photo.');
    if (!(await c.prendre('photos'))) stop(402, 'Vous avez utilisé toutes vos photos du mois.');
    return json({ id: await c.ajouterPhoto(vid, angle, texte(url.searchParams.get('legende'), 160), type, u), exterieur: ANGLES[angle] === 'ext' });
  }
  if (quoi === 'documents' && m === 'POST') {
    const u = await corps(req, 15_000_000), type = typeFichier(u); if (!type) stop(400, 'Envoyez une photo ou un PDF.');
    const d = await c.ajouterDocument(vid, texte(url.searchParams.get('nom'), 100) || 'Papier', type, u);
    return json({ id: d });
  }
  if (quoi === 'lire' && m === 'POST') {
    const d = await c.document(n); if (!d || d.vehicule !== vid) stop(404, 'Papier introuvable.');
    const f = await c.lire('d' + n);
    return IA('ia', async () => {
      const lu = await ia.lirePapier(env, f.type, f.octets);
      if (!lu.lisible) { await c.majDocument(n, { lu: null }); stop(422, 'Ce papier n’est pas lisible. Reprenez la photo à plat, sans reflet.'); }
      const bon = (j) => (/^\d{4}-\d{2}-\d{2}$/.test(j || '') && j <= aujourdhui() ? j : null);
      lu.kilometrages = lu.kilometrages.filter((k) => bon(k.jour) && entier(k.km)); lu.interventions = lu.interventions.filter((i) => bon(i.jour));
      await c.majDocument(n, { genre: lu.genre, nom: lu.titre, jour: bon(lu.jour), lu });
      // La carte grise fait foi pour remplir les cases vides ; rien n'est écrasé.
      const o = { marque: lu.marque, modele: lu.modele, version: lu.version, immat: lu.immat, mise_circ: lu.mise_circ, energie: lu.energie, ch: lu.puissance_ch, cv: lu.puissance_cv, couleur: lu.couleur, reception: lu.reception, proprietaires: lu.nb_proprietaires, ...(vinForme(lu.vin) ? { vin: lu.vin } : {}) };
      const remplis = ['carte_grise', 'histovec', 'controle_technique'].includes(lu.genre) ? await c.majVehicule(vid, o, true) : [];
      let lignes = 0; if (!v.carnet.some((l) => l.document === n)) {
        for (const i of lu.interventions) if (await c.ecrireLigne(vid, { jour: i.jour, km: i.km, titre: i.titre, detail: i.detail, qui: i.garage, montant: i.montant_euros, document: n, genre: 'entretien' })) lignes++;
        if (lu.genre === 'controle_technique' && bon(lu.jour)) { const k = lu.kilometrages.find((q) => q.jour === lu.jour); if (await c.ecrireLigne(vid, { jour: lu.jour, km: k && k.km, titre: `Contrôle technique ${lu.ct_resultat === 'favorable' ? 'favorable' : lu.ct_resultat ? 'défavorable' : ''}`.trim(), document: n, genre: 'controle' })) lignes++; }
      }
      return { genre: lu.genre, titre: lu.titre, resume: lu.resume, remplis, lignes, points: lu.points_a_verifier };
    });
  }
  if (quoi === 'carnet') {
    if (m === 'POST') { if (!(await c.ecrireLigne(vid, await jsonCorps(req), n))) stop(400, 'Il faut au moins une date et un titre.'); return json({ ok: true }); }
    if (m === 'DELETE' && n) { await c.effacerLigne(vid, n); return json({ ok: true }); }
  }
  if (quoi === 'dates') { if (m === 'POST') { if (!(await c.ajouterDate(vid, await jsonCorps(req)))) stop(400, 'Il faut un titre, et une date ou un kilométrage.'); return json({ ok: true }); } if (m === 'DELETE' && n) { await c.effacerDate(n); return json({ ok: true }); } }
  if (quoi === 'visite' && m === 'PUT') { const b = await jsonCorps(req), o = {}; for (const [k, t] of Object.entries(b.points || {}).slice(0, 60)) if (/^[a-z_]{1,30}$/.test(k) && ['ok', 'non', 'vu'].includes(t)) o[k] = t; await c.poser(vid, { visite: { jour: aujourdhui(), points: o, note: texte(b.note, 2000) } }); return json({ ok: true }); }
  if (quoi === 'rappels' && m === 'POST') { const liste = await chercherRappels(v, env.RAPPELS_URL), r = { jour: aujourdhui(), liste }; await c.poser(vid, { rappels: r }); return json(r); }
  if (quoi === 'bilan' && m === 'POST') return IA('ia', async () => { const b = await ia.synthese(env, v, controler(v, aujourdhui()), v.rappels); const r = { jour: aujourdhui(), ...b }; await c.poser(vid, { verif: r }); return r; });
  if (quoi === 'son' && m === 'POST') {
    const b = await jsonCorps(req, 4_000_000); if (!Array.isArray(b.mesures) || !b.mesures.length || b.mesures.length > 3) stop(400, 'Enregistrement manquant.');
    const mesures = b.mesures.map((e) => { const o = { phase: texte(e.phase, 40) }; for (const [k, w] of Object.entries(e)) if (/^[a-z_]{2,30}$/.test(k) && k !== 'image' && k !== 'phase') { if (typeof w === 'number' || w === null) o[k] = w; else if (k === 'sifflements' && Array.isArray(w)) o[k] = w.slice(0, 8).map((s) => ({ hz: Number(s.hz), db: Number(s.db) })); else if (typeof w === 'string') o[k] = texte(w, 40); } if (e.image) { const im = deB64(e.image, 900_000); o.image = im.type === 'image/jpeg' ? e.image.replace(/^data:[^,]*,/, '') : null; } return o; });
    const d = { mesures, lieu: texte(b.lieu, 60) || 'lieu non précisé', moteur: texte(b.moteur, 60) || 'température inconnue', plainte: texte(b.plainte, 600) }, avant = await c.sons(vid);
    return IA('ia', async () => { const r = await ia.analyserSon(env, v, d, avant); const t = await c.garder(vid, 'son', 'Écoute du moteur', { ...d, mesures: mesures.map(({ image, ...q }) => q) }, r); return { id: t }; });
  }
  if (quoi === 'reparation' && m === 'POST') { const b = await jsonCorps(req, 6_500_000), q = texte(b.demande, 1500), ph = b.photo ? deB64(b.photo) : null; if (!q) stop(400, 'Dites ce que vous voulez réparer.'); return IA('ia', async () => { const r = await ia.planReparation(env, v, q, ph); return { id: await c.garder(vid, 'reparation', r.titre, { demande: q }, r) }; }); }
  if (quoi === 'pieces' && m === 'POST') { const q = texte((await jsonCorps(req)).demande, 600); if (!q) stop(400, 'Dites quelle pièce vous cherchez.'); return IA('pieces', async () => { const r = await ia.chercherPieces(env, v, q); return { id: await c.garder(vid, 'pieces', r.piece, { demande: q }, r) }; }); }
  if (quoi === 'garages' && m === 'POST') { const b = await jsonCorps(req), q = texte(b.demande, 600), ville = texte(b.ville, 80); if (!q || !ville) stop(400, 'Indiquez votre ville et le problème.'); return IA('pieces', async () => { const r = await ia.chercherGarages(env, v, ville, q); return { id: await c.garder(vid, 'garages', `Garages à ${ville}`, { demande: q, ville }, r) }; }); }
  if (quoi === 'devis' && m === 'POST') { const u = await corps(req, 15_000_000), type = typeFichier(u), note = texte(url.searchParams.get('note'), 600); if (!type) stop(400, 'Envoyez une photo ou un PDF.'); return IA('pieces', async () => { const r = await ia.lireDevis(env, v, { type, octets: u }, note); if (!r.lisible) stop(422, 'Ce devis n’est pas lisible. Reprenez la photo à plat, sans reflet.'); return { id: await c.garder(vid, 'devis', r.garage ? `Devis ${r.garage}` : 'Devis', { note }, r) }; }); }
  if (quoi === 'voyant' && m === 'POST') { const u = await corps(req, 8_000_000), type = typeFichier(u); if (!type || type === 'application/pdf') stop(400, 'Envoyez une photo.'); return IA('ia', async () => { const r = await ia.lireVoyant(env, v, { type, octets: u }); return { id: await c.garder(vid, 'voyant', r.voyants.map((q) => q.nom).join(', ') || 'Voyant', {}, r) }; }); }
  if (quoi === 'discussion') {
    if (m === 'GET') return json(await c.discussion(vid));
    if (m === 'DELETE') { await c.oublierDiscussion(vid); return json({ ok: true }); }
    if (m === 'POST') { const b = await jsonCorps(req, 6_500_000), ph = b.photo ? deB64(b.photo) : null, q = texte(b.question, 4000) || (ph ? 'Que voyez-vous sur cette photo ?' : ''); if (!q) stop(400, 'Écrivez votre question.'); const h = await c.discussion(vid); return IA('ia', async (dire) => { const r = await ia.discuter(env, v, h.slice(-40), q, ph, dire); await c.dire(vid, ph ? `[Photo jointe] ${q}` : q, r); return { ok: true }; }); }
  }
  if (quoi === 'partage') {
    if (m === 'POST') { if (v.jeton) return json({ lien: `${url.origin}/p/${v.jeton}` }); const j = alea(24); await a.lier(j, id, vid); await c.poser(vid, { jeton: j }); return json({ lien: `${url.origin}/p/${j}` }); }
    if (m === 'DELETE') { if (v.jeton) await a.delier(v.jeton); await c.poser(vid, { jeton: null, vente: null }); return json({ ok: true }); }
  }
  if (quoi === 'vente') {
    if (m === 'POST') {
      const b = await jsonCorps(req), prix = entier(b.prix, 100, 5_000_000), tel = texte(b.telephone, 30), pr = await c.lireProfil();
      if (!prix) stop(400, 'Indiquez votre prix.'); if (tel.replace(/\D/g, '').length < 9) stop(400, 'Indiquez votre téléphone.'); if (b.accord !== true) stop(400, 'Cochez la case pour envoyer.');
      if (!v.marque || !v.modele || !v.km) stop(400, 'Complétez d’abord la marque, le modèle et le kilométrage.');
      if (v.photos.filter((q) => q.publique).length < 4) stop(400, 'Ajoutez au moins 4 photos.');
      let j = v.jeton; if (!j) { j = alea(24); await a.lier(j, id, vid); await c.poser(vid, { jeton: j }); }
      const lien = `${url.origin}/p/${j}`;
      await versEspace(env, ip, { nom: texte(b.nom, 100) || pr.prenom || pr.email, email: pr.email, telephone: tel, ville: texte(b.ville, 80), message: `Vente par l’application : ${nomVehicule(v)}, ${v.km} km, ${prix} €. Carnet et photos : ${lien}`, vehicule: nomVehicule(v), prix: String(prix), carnet: lien });
      await c.majVehicule(vid, { prix }); await c.profil({ telephone: tel, ville: texte(b.ville, 80) }); await c.poser(vid, { vente: { jour: aujourdhui(), prix } });
      return json({ lien });
    }
    if (m === 'DELETE') { await c.poser(vid, { vente: null }); return json({ ok: true }); }
  }
  stop(404, 'Introuvable.');
}

async function passeport(env, url, jeton) {
  const l = await annuaire(env).lien(jeton), v = l && await compte(env, l.compte).vehicule(l.vehicule); if (!v) return pagePerdue();
  const lien = `${url.origin}/p/${jeton}`, qr = new QRCode({ content: lien, padding: 0, width: 120, height: 120, color: '#0b1220', background: '#ffffff', ecl: 'M', join: true }).svg().replace(/^<\?xml[^>]*\?>\s*/, '');
  return pagePassport(v, controler(v, aujourdhui()), jeton, lien, qr, ANGLES);
}
