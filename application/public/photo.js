// Séance photo guidée, puis fond de studio.
import { $, $$, alleger, api, auj, choisir, html, ico, mot, rate, feuille } from './base.js';
import { AP_CONSEIL, AP_FONDS, apControle, apImg, apStudio, apSvg, apToile } from './studio.js';

export const VUES = { av_g: 'Avant gauche', cote_g: 'Côté gauche', ar_g: 'Arrière gauche', arriere: 'Arrière', ar_d: 'Arrière droit', cote_d: 'Côté droit', av_d: 'Avant droit', avant: 'Avant', poste: 'Poste de conduite', compteur: 'Compteur', sieges_av: 'Sièges avant', sieges_ar: 'Banquette', coffre: 'Coffre', moteur: 'Moteur', jante: 'Roue', dessous: 'Dessous', defaut: 'Défaut', autre: 'Autre photo' };
export const EXT = ['av_g', 'cote_g', 'ar_g', 'arriere', 'ar_d', 'cote_d', 'av_d', 'avant'], INT = ['poste', 'compteur', 'sieges_av', 'sieges_ar', 'coffre'], DET = ['moteur', 'jante', 'defaut', 'autre'];
const conseil = (a) => (a === 'compteur' ? 'Mettez le contact, puis approchez-vous du compteur.' : AP_CONSEIL[a]);

// Pose le fond : la voiture est détourée sur le serveur, le décor est peint sur le téléphone.
export async function studio(id, fond, plaque) {
  if (!plaque && plaque !== null) await api(`photos/${id}/detourer`, { m: 'POST' });
  const r = apStudio(await apImg(`/api/photos/${id}/cut?t=${Date.now()}`), { fond, ...(plaque ? { plaque } : {}) });
  if (!r) throw new Error('La voiture n’a pas été reconnue. La photo d’origine est gardée.');
  await api(`photos/${id}/studio`, { m: 'PUT', json: { data: r.toile.toDataURL('image/jpeg', 0.88), reglages: { fond, plaque: plaque || null } } }); return r.bord;
}
async function envoyer(vid, angle, blob, fond, legende = '') {
  const p = await api(`vehicules/${vid}/photos?angle=${angle}&legende=${encodeURIComponent(legende)}`, { corps: blob });
  if (p.exterieur) { try { const b = await studio(p.id, fond); if (b.length) mot(`${VUES[angle]} : la voiture est coupée ${b.join(' et ')}. À reprendre de plus loin.`, true); } catch (e) { mot(`${VUES[angle]} : ${e.message}`, true); } }
}

export function seance(vid, faites, fin, depart) {
  const liste = depart ? [depart] : [...EXT, ...INT, ...DET.slice(0, 2)].filter((a) => !faites.includes(a)); let i = 0, flot = null, fond = 'clair', attente = 0, prise = null, pret = false;
  if (!liste.length) liste.push('autre');
  const d = document.createElement('dialog'); d.className = 'cam';
  d.innerHTML = html`<video playsinline muted autoplay></video><canvas hidden></canvas><div class="gab" aria-hidden="true"></div>
    <header><button type="button" class="rond" data-c="fermer" aria-label="Terminer">${ico('x')}</button><div><b class="vue"></b><span class="rang"></span></div><span class="envoi" role="status"></span></header>
    <p class="aide"></p><div class="fonds">${Object.entries(AP_FONDS).map(([k, f]) => html`<button type="button" data-fond="${k}" aria-pressed="${k === fond}">${f.nom}</button>`)}</div>
    <footer><button type="button" data-c="fichier">Choisir une photo</button><button type="button" class="decl" data-c="prendre" aria-label="Prendre la photo"></button><button type="button" data-c="passer">Passer</button></footer>
    <footer class="revue" hidden><button type="button" class="btn sec" data-c="refaire">Reprendre</button><button type="button" class="btn" data-c="garder">Garder</button></footer>`;
  const v = $('video', d), cv = $('canvas', d), aide = $('.aide', d);
  const etape = () => { const a = liste[i]; if (!a) return d.close(); prise = null; $('.vue', d).textContent = VUES[a]; $('.rang', d).textContent = liste.length > 1 ? `${i + 1} sur ${liste.length}` : ''; aide.textContent = conseil(a); aide.className = 'aide'; $('.gab', d).innerHTML = apSvg(a); $('.fonds', d).hidden = !EXT.includes(a); cv.hidden = true; v.hidden = !flot; $$('footer', d)[0].hidden = false; $('.revue', d).hidden = true; };
  const revoir = async (f) => { try { prise = await alleger(f); } catch (e) { return mot(e.message, true); } cv.width = prise.toile.width; cv.height = prise.toile.height; cv.getContext('2d').drawImage(prise.toile, 0, 0); cv.hidden = false; v.hidden = true; $('.gab', d).innerHTML = ''; $$('footer', d)[0].hidden = true; $('.revue', d).hidden = false; $('.fonds', d).hidden = true; const c = apControle(prise.toile); aide.textContent = c || 'Nette et bien éclairée.'; aide.className = 'aide' + (c ? ' non' : ' oui'); };
  const etat = () => { $('.envoi', d).textContent = attente ? `${attente} en cours` : ''; };
  d.addEventListener('click', async (e) => {
    const f = e.target.closest('[data-fond]'); if (f) { fond = f.dataset.fond; $$('[data-fond]', d).forEach((b) => b.setAttribute('aria-pressed', b === f)); return; }
    const c = e.target.closest('[data-c]')?.dataset.c; if (!c) return;
    if (c === 'fermer') d.close(); if (c === 'passer') { i++; etape(); } if (c === 'refaire') etape();
    if (c === 'fichier') { const x = await choisir('image/*'); if (x) revoir(x); }
    if (c === 'prendre') { if (!pret) { const x = await choisir('image/*', true); if (x) revoir(x); return; } const t = apToile(v.videoWidth, v.videoHeight); t.getContext('2d').drawImage(v, 0, 0); t.toBlob((b) => revoir(b), 'image/jpeg', 0.95); }
    if (c === 'garder') { const a = liste[i], b = prise.blob; attente++; etat(); envoyer(vid, a, b, fond).catch(rate).finally(() => { attente--; etat(); if (!d.open) fin(attente); }); i++; etape(); }
  });
  d.addEventListener('close', () => { if (flot) flot.getTracks().forEach((t) => t.stop()); d.remove(); if (attente) mot(`${attente} photo${attente > 1 ? 's' : ''} en préparation. Gardez l’application ouverte.`); fin(attente); });
  document.body.append(d); d.showModal(); etape();
  navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 2560 }, height: { ideal: 1920 } } }).then((s) => { if (!d.open) return s.getTracks().forEach((t) => t.stop()); flot = s; v.srcObject = s; v.onloadedmetadata = () => { pret = true; }; if (!prise) v.hidden = false; }).catch(() => { if (!prise) aide.textContent = `${conseil(liste[i])} L’appareil photo de votre téléphone s’ouvrira.`; });
}

// Une photo en grand : changer le fond, cacher la plaque, la montrer ou non à l'acheteur.
export function detail(p, fin) {
  const ext = EXT.includes(p.angle), R = { fond: 'clair', ...(p.reglages || {}) }; let pts = null;
  const src = (q) => `/api/photos/${p.id}/${q}?v=${p.v}-${Date.now()}`;
  const d = feuille(VUES[p.angle] || 'Photo', html`<div class="grande"><img alt="${p.legende || VUES[p.angle]}" src="${src(p.studio ? 'studio' : 'orig')}"></div><p class="aidep" role="status"></p>
    ${ext && html`<div class="puces">${Object.entries(AP_FONDS).map(([k, f]) => html`<button type="button" data-f="${k}" aria-pressed="${!!p.studio && R.fond === k}">${f.nom}</button>`)}<button type="button" data-f="orig" aria-pressed="${!p.studio}">Photo d’origine</button></div><button type="button" class="btn sec" data-p>${R.plaque ? 'Remettre la plaque' : 'Cacher la plaque'}</button>`}
    <label class="case"><input type="checkbox" name="pub" ${p.publique ? 'checked' : ''}> Visible dans le passeport</label>
    <label>Légende<input name="leg" maxlength="160" value="${p.legende || ''}" placeholder="${p.angle === 'defaut' ? 'Rayure de 5 cm, aile arrière droite' : 'Facultatif'}"></label>
    <div class="deux"><button type="button" class="btn sec rouge" data-x>Supprimer</button><button type="button" class="btn" data-ok>Enregistrer</button></div>`);
  const im = $('.grande img', d), a = $('.aidep', d);
  const pose = async (f) => { a.textContent = 'Préparation du fond…'; try { await studio(p.id, f, p.cut ? R.plaque || null : undefined); p.cut = 1; p.studio = 1; p.v++; R.fond = f; im.src = src('studio'); a.textContent = ''; $$('[data-f]', d).forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === f)); if ($('[data-p]', d)) $('[data-p]', d).textContent = R.plaque ? 'Remettre la plaque' : 'Cacher la plaque'; } catch (e) { a.textContent = e.message; } };
  d.addEventListener('click', async (e) => {
    const f = e.target.closest('[data-f]');
    if (f) { if (f.dataset.f === 'orig') { await api(`photos/${p.id}`, { m: 'PATCH', json: { studio: false } }).catch(rate); p.studio = 0; im.src = src('orig'); $$('[data-f]', d).forEach((b) => b.setAttribute('aria-pressed', b === f)); } else pose(f.dataset.f); }
    if (e.target.closest('[data-p]')) { if (R.plaque) { R.plaque = null; return pose(R.fond); } if (!p.cut) { a.textContent = 'Choisissez d’abord un fond de studio.'; return; } im.src = src('cut'); pts = []; a.textContent = 'Touchez le bord gauche de la plaque, puis le bord droit.'; }
    else if (e.target === im && pts) { const r = im.getBoundingClientRect(); pts.push([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]); if (pts.length === 1) a.textContent = 'Maintenant, le bord droit.'; else { R.plaque = pts; pts = null; pose(R.fond); } }
    if (e.target.closest('[data-x]')) { await api(`photos/${p.id}`, { m: 'DELETE' }).then(() => d.close()).catch(rate); }
    if (e.target.closest('[data-ok]')) { await api(`photos/${p.id}`, { m: 'PATCH', json: { publique: $('[name=pub]', d).checked, legende: $('[name=leg]', d).value } }).then(() => d.close()).catch(rate); }
  });
  d.addEventListener('close', fin);
}
