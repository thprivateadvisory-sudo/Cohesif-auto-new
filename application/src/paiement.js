// Abonnements par Stripe, formulaire intégré à l'application. Fermé tant que les prix ne sont pas réglés dans offres.js.
import { OFFRES } from './offres.js';
import { egal, hex, json, stop } from './outils.js';

async function stripe(env, chemin, params) {
  const r = await fetch('https://api.stripe.com/v1/' + chemin, { method: params ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' }, body: params && new URLSearchParams(params).toString() });
  const j = await r.json(); if (!r.ok) { console.error('stripe', chemin, j.error && j.error.message); stop(502, 'Le paiement est momentanément indisponible.'); } return j;
}
export async function abonner(env, url, id, c, b) {
  const o = OFFRES[b.offre]; if (!o || !o.prixStripe || !env.STRIPE_SECRET_KEY) stop(503, 'Les abonnements ouvrent bientôt.');
  if (b.accord !== true) stop(400, 'Cochez la case pour continuer.');
  const p = await c.lireProfil(); if (p.stripe && p.offre && p.offre !== 'gratuit') stop(409, 'Vous êtes déjà abonné. Changez d’offre depuis « Gérer mon abonnement ».');
  const s = await stripe(env, 'checkout/sessions', { mode: 'subscription', ui_mode: 'embedded_page', locale: 'fr', 'line_items[0][price]': o.prixStripe, 'line_items[0][quantity]': '1', client_reference_id: id, ...(p.stripe ? { customer: p.stripe } : { customer_email: p.email }), 'metadata[compte]': id, 'metadata[offre]': b.offre, 'metadata[accord]': new Date().toISOString(), 'subscription_data[metadata][compte]': id, 'subscription_data[metadata][offre]': b.offre, return_url: `${url.origin}/#compte` });
  return json({ secret: s.client_secret, cle: env.STRIPE_PUBLISHABLE_KEY });
}
export async function portail(env, url, c) { const p = await c.lireProfil(); if (!p.stripe) stop(404, 'Vous n’avez pas d’abonnement.'); return json({ lien: (await stripe(env, 'billing_portal/sessions', { customer: p.stripe, return_url: `${url.origin}/#compte` })).url }); }

export async function signatureOk(secret, entete, brut, t = Date.now() / 1000) {
  const h = {}; for (const x of String(entete || '').split(',')) { const [k, v] = x.split('='); (h[k] = h[k] || []).push(v); }
  const ts = h.t && h.t[0]; if (!ts || Math.abs(t - ts) > 300) return false;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${ts}.${brut}`))); return (h.v1 || []).some((v) => egal(v, s));
}
export async function crochetStripe(req, env, annuaire, compte) {
  const brut = await req.text(); if (!env.STRIPE_WEBHOOK_SECRET || !(await signatureOk(env.STRIPE_WEBHOOK_SECRET, req.headers.get('Stripe-Signature'), brut))) return json({ erreur: 'Signature refusée.' }, 400);
  const e = JSON.parse(brut); if (!/^customer\.subscription\.(created|updated|deleted)$/.test(e.type)) return json({ ok: true });
  // L'état est relu chez Stripe : les messages peuvent arriver dans le désordre.
  const s = await stripe(env, 'subscriptions/' + e.data.object.id), id = (s.metadata && s.metadata.compte) || await annuaire.client(s.customer); if (!id) return json({ ok: true });
  const prix = s.items.data[0].price.id, offre = Object.keys(OFFRES).find((k) => OFFRES[k].prixStripe === prix), actif = ['active', 'trialing', 'past_due'].includes(s.status);
  await annuaire.client(s.customer, id);
  await compte(id).profil({ stripe: actif ? s.customer : '', offre: actif && offre ? offre : 'gratuit', finLe: actif && s.cancel_at ? new Date(s.cancel_at * 1000).toISOString().slice(0, 10) : '' });
  return json({ ok: true });
}
