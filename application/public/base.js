// Petits outils partagés par les écrans.
class Brut { constructor(s) { this.s = s; } toString() { return this.s; } }
export const brut = (s) => new Brut(s);
export const ech = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = (v) => (v instanceof Brut ? v.s : Array.isArray(v) ? v.map(val).join('') : v == null || v === false ? '' : ech(v));
// Gabarit : tout ce qui est inséré est échappé, sauf un autre gabarit.
// Espaces insécables du français : jamais un « ? » ou un « € » seul au début d'une ligne.
const fines = (s) => s.replace(/ (?=[?!€»;]|:(?:[\s<]|$))/g, '\u00a0');
export const html = (t, ...v) => new Brut(t.reduce((s, x, i) => {
  if (!i) return fines(x); const p = t[i - 1], w = v[i - 1], texte = typeof w === 'string' && !p.endsWith('"') && !/<textarea[^<]*>$/.test(p);
  return s + (texte ? fines(ech(w)) : val(w)) + fines(x);
}, ''));
export const nb = (n) => Number(n).toLocaleString('fr-FR');
export const eur = (n) => Number(n).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: Number.isInteger(n) ? 0 : 2 });
export const date = (j, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(j.slice(0, 10) + 'T12:00:00').toLocaleDateString('fr-FR', o);
export const auj = () => new Date().toLocaleDateString('sv-SE');
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const T = {
  voyant: '<path d="M12 9v5M12 17v.5M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>', son: '<path d="M3 12h2l2-6 3 14 3-18 3 14 2-4h3"/>',
  devis: '<path d="M6 2h9l4 4v16H6zM15 2v4h4M9 12h7M9 16h4"/>', cle: '<path d="M15 7a4 4 0 0 0 5 5l-8.5 8.5a2.1 2.1 0 0 1-3-3L17 9M15 7l3-3a5 5 0 0 0-7 6L4 17"/>',
  piece: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22M4.9 4.9l2.5 2.5M16.6 16.6l2.5 2.5M19.1 4.9l-2.5 2.5M7.4 16.6l-2.5 2.5"/>', lieu: '<path d="M12 22s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12Z"/><circle cx="12" cy="10" r="2.6"/>',
  papier: '<path d="M4 4h16v16H4zM8 9h8M8 13h8M8 17h4"/>', carnet: '<path d="M5 3h13a1 1 0 0 1 1 1v17H6a2 2 0 0 1-2-2V4M4 19a2 2 0 0 1 2-2h13M9 8h6"/>', photo: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  date: '<path d="M4 5h16v16H4zM4 10h16M8 2v5M16 2v5"/>', passe: '<path d="M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5zM8.5 12l2.5 2.5 4.5-5"/>', vendre: '<path d="M3 12V3h9l9 9-9 9zM7.5 7.5h.01"/>', bulle: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12Z"/>',
  voiture: '<path d="M3 17v-4l2.5-6.5A2 2 0 0 1 7.4 5h9.2a2 2 0 0 1 1.9 1.5L21 13v4M3 17h18M3 13h18M5 17v2.5M19 17v2.5"/>', moi: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', oeil: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  ok: '<path d="M20 6 9 17l-5-5"/>', attention: '<path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9.5"/>', manque: '<path d="M6 12h12"/>', retour: '<path d="m15 5-7 7 7 7"/>', va: '<path d="m9 5 7 7-7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', envoi: '<path d="M12 20V4M5 11l7-7 7 7"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', dossier: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2.5h9a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>', coeur: '<path d="M12 20S3 14.5 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5C21 14.5 12 20 12 20Z"/>',
};
T.alerte = T.voyant;
export const ico = (n) => brut(`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${T[n] || ''}</svg>`);

export async function api(chemin, { m, json, corps } = {}) {
  let r; try { r = await fetch('/api/' + chemin, { method: m || (json || corps ? 'POST' : 'GET'), headers: json ? { 'Content-Type': 'application/json' } : {}, body: json ? JSON.stringify(json) : corps }); } catch { throw new Error('Pas de connexion. Réessayez quand le réseau revient.'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.erreur || 'Un problème est survenu. Réessayez.'); e.status = r.status; throw e; } return j;
}
// Réponse de l'IA, reçue au fil de l'eau.
export async function flux(chemin, { json, corps } = {}, evt = () => {}) {
  let r; try { r = await fetch('/api/' + chemin, { method: 'POST', headers: json ? { 'Content-Type': 'application/json' } : {}, body: json ? JSON.stringify(json) : corps || null }); } catch { throw new Error('Pas de connexion. Réessayez quand le réseau revient.'); }
  if (!r.ok || !(r.headers.get('content-type') || '').includes('ndjson')) { const j = await r.json().catch(() => ({})), e = new Error(j.erreur || 'Un problème est survenu. Réessayez.'); e.status = r.status; throw e; }
  const l = r.body.getReader(), d = new TextDecoder(); let t = '';
  try { for (;;) { const { done, value } = await l.read(); if (done) break; t += d.decode(value, { stream: true }); let i; while ((i = t.indexOf('\n')) >= 0) { const o = JSON.parse(t.slice(0, i)); t = t.slice(i + 1); if (o.t === 'fin') return o.d; if (o.t === 'erreur') { const e = new Error(o.d); e.status = o.s; throw e; } evt(o); } } } catch (e) { if (e.status) throw e; }
  throw new Error('La connexion a été coupée. Regardez dans l’historique : la réponse y est peut-être.');
}

export function mot(texte, erreur) { $('.mot')?.remove(); const e = document.createElement('div'); e.className = 'mot' + (erreur ? ' non' : ''); e.setAttribute('role', erreur ? 'alert' : 'status'); e.textContent = texte; const d = $$('dialog[open]').at(-1); (d || document.body).append(e); setTimeout(() => e.remove(), erreur ? 7000 : 3500); }
export const rate = (e) => { if (e.status === 402) return feuille('Votre offre du mois est utilisée', html`<p>${e.message} Le compteur repart le 1er du mois.</p><a class="btn" href="#offres" data-fermer>Voir les offres</a>`); mot(e.message, true); };

// Fenêtre qui monte du bas de l'écran. Elle se ferme aussi en la tirant vers le bas.
export function feuille(titre, corps, brancher) {
  const d = document.createElement('dialog'); d.className = 'feuille'; d.innerHTML = html`<header><i class="poignee"></i><h2>${titre}</h2><button type="button" class="rond" data-fermer aria-label="Fermer">${ico('x')}</button></header><div class="corps">${corps}</div>`;
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-fermer]')) d.close(); }); d.addEventListener('close', () => setTimeout(() => d.remove(), 320));
  const t = $('header', d); let y0 = null, y = 0, t0 = 0;
  t.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; y0 = e.clientY; y = 0; t0 = e.timeStamp; t.setPointerCapture(e.pointerId); d.style.transition = 'none'; });
  t.addEventListener('pointermove', (e) => { if (y0 === null) return; y = Math.max(0, e.clientY - y0); d.style.transform = `translateY(${y}px)`; });
  const lacher = (e) => { if (y0 === null) return; const vite = y / Math.max(1, e.timeStamp - t0) > 0.6; y0 = null; d.style.transition = d.style.transform = ''; if (y > 130 || (vite && y > 30)) d.close(); };
  t.addEventListener('pointerup', lacher); t.addEventListener('pointercancel', lacher);
  document.body.append(d); d.showModal(); if (brancher) brancher(d); return d;
}
export const confirmer = (titre, texte, oui, danger = true) => new Promise((ok) => { let r = false; const d = feuille(titre, html`<p>${texte}</p><div class="deux"><button type="button" class="btn sec" data-fermer>Annuler</button><button type="button" class="btn${danger ? ' danger' : ''}" data-oui>${oui}</button></div>`, (x) => $('[data-oui]', x).addEventListener('click', () => { r = true; x.close(); })); d.addEventListener('close', () => ok(r)); });

// Attente de l'IA : montre ce qui se passe. Avec « suite », on peut continuer à utiliser l'application pendant ce temps.
export async function patienter(titre, note, travail, { image, suite } = {}) {
  const d = document.createElement('dialog'), url = image && URL.createObjectURL(image); let fond = null;
  d.className = 'travail'; d.innerHTML = html`<div>${url ? html`<div class="scan"><img src="${url}" alt=""><i></i></div>` : html`<div class="ondes" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>`}<h2>${titre}</h2><p>${note}</p><p class="temps" role="status">C’est parti</p>${suite && html`<button type="button" class="btn sec">Continuer sans attendre</button>`}</div>`;
  d.addEventListener('cancel', (e) => e.preventDefault()); document.body.append(d); d.showModal();
  const t0 = Date.now(); let etat = ''; const sec = () => Math.round((Date.now() - t0) / 1000);
  const dire = () => { if (fond) $('small', fond).textContent = `${sec()} s`; else $('.temps', d).textContent = `${etat ? etat + ', ' : ''}${sec()} s`; }, h = setInterval(dire, 1000);
  $('.btn', d)?.addEventListener('click', () => { fond = document.createElement('div'); fond.className = 'tache'; fond.innerHTML = html`<span class="ondes" aria-hidden="true"><i></i><i></i><i></i></span><b>${titre}</b><small></small>`; document.body.append(fond); d.close(); dire(); });
  const finir = () => { clearInterval(h); if (url) URL.revokeObjectURL(url); if (d.open) d.close(); setTimeout(() => d.remove(), 320); };
  try {
    const r = await travail((e) => { if (e.t === 'etat') { etat = e.d; dire(); } }); finir(); if (!fond) return r;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tache pret'; b.innerHTML = html`${ico('ok')}<b>C’est prêt</b><small>Ouvrir</small>`; b.addEventListener('click', () => { b.remove(); suite(r); }); fond.replaceWith(b); return null;
  } catch (e) { finir(); if (!fond) throw e; fond.remove(); rate(e); return null; }
}
export const valeurs = (f) => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
// Bouton occupé pendant l'envoi ; l'erreur s'affiche dans le formulaire.
export function soumettre(f, faire) { f.addEventListener('submit', async (e) => { e.preventDefault(); const b = e.submitter || $('button:not([type=button])', f), z = $('.err', f); if (b.disabled) return; b.disabled = true; b.classList.add('occupe'); if (z) z.textContent = ''; try { await faire(valeurs(f), f); } catch (x) { if (z && x.status !== 402) z.textContent = x.message; else rate(x); } finally { b.disabled = false; b.classList.remove('occupe'); } }); }
export const choisir = (accept, capture) => new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; if (capture) i.capture = 'environment'; i.hidden = true; document.body.append(i); i.addEventListener('change', () => { ok(i.files[0] || null); i.remove(); }); i.addEventListener('cancel', () => { ok(null); i.remove(); }); i.click(); });
// Photo ramenée à une taille raisonnable, redressée, sans les données cachées (lieu, appareil).
export async function alleger(f, cote = 2000, q = 0.86) {
  let im; try { im = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { throw new Error('Cette photo ne s’ouvre pas. Essayez en JPEG.'); }
  const e = Math.min(1, cote / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * e); c.height = Math.round(im.height * e); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
  return { toile: c, blob: await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q)) };
}
// Texte de l'IA : gras et listes seulement, tout le reste est échappé.
export function riche(t) {
  let s = '', liste = false; const enL = (x) => ech(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener nofollow">$1</a>');
  for (const l of String(t).split('\n')) { const m = /^\s*(?:[-*•]|\d+[.)])\s+(.*)/.exec(l); if (m && !liste) { s += '<ul>'; liste = true; } if (!m && liste) { s += '</ul>'; liste = false; } if (m) s += `<li>${enL(m[1])}</li>`; else if (l.trim()) s += `<p>${enL(l.replace(/^#+\s*/, ''))}</p>`; }
  return brut(s + (liste ? '</ul>' : ''));
}
