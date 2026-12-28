// Passeport du véhicule : ce que voit l'acheteur, à l'écran ou imprimé (A4).
// Les problèmes trouvés y figurent toujours : c'est ce qui rend le reste crédible.
const h = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nb = (n) => Number(n).toLocaleString('fr-FR');
const date = (j, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(j + 'T12:00:00Z').toLocaleDateString('fr-FR', o);
const ICO = { ok: '<path d="M20 6 9 17l-5-5"/>', attention: '<path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9.5"/>', alerte: '<path d="M12 9v5M12 17v.5M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>', manque: '<path d="M6 12h12"/>' };
const ico = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]}</svg>`;
const page = (titre, corps, statut = 200, extra = '') => new Response(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#0b1220"><title>${h(titre)}</title>${extra}<link rel="icon" href="/img/icon-192.png"><link rel="stylesheet" href="/passeport.css"></head><body>${corps}</body></html>`, { status: statut, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" } });
export const pagePerdue = () => page('Passeport introuvable', '<main class="vide"><img src="/img/logo.webp" alt="Cohesif Auto" width="183" height="36"><h1>Ce passeport n’est plus en ligne</h1><p>Le propriétaire l’a peut-être fermé, ou l’adresse est incomplète. Demandez-lui un nouveau lien.</p></main>', 404);

export function pagePassport(v, controles, jeton, lien, qr, angles) {
  const nom = [v.marque, v.modele].filter(Boolean).join(' ') || v.nom || 'Véhicule', src = (p) => `/api/p/${jeton}/photo/${p.id}?v=${p.v}`;
  const vues = v.photos.filter((p) => p.publique && p.angle !== 'plaque'), defauts = vues.filter((p) => p.angle === 'defaut'), rang = { av_g: 0, av_d: 1 };
  const photos = vues.filter((p) => p.angle !== 'defaut').sort((a, b) => (rang[a.angle] ?? 5) - (rang[b.angle] ?? 5) || (angles[a.angle] === 'ext' ? 0 : 1) - (angles[b.angle] === 'ext' ? 0 : 1)), une = photos[0];
  const faits = [['Mise en circulation', v.mise_circ && date(v.mise_circ)], ['Kilométrage', v.km && `${nb(v.km)} km`], ['Énergie', v.energie], ['Boîte de vitesses', v.boite], ['Puissance', [v.ch && `${v.ch} ch`, v.cv && `${v.cv} CV fiscaux`].filter(Boolean).join(', ')], ['Couleur', v.couleur], ['Propriétaires', v.proprietaires], ['Numéro de châssis', v.vin && `${v.vin.slice(0, 3)} ······ ${v.vin.slice(-6)}`]].filter((x) => x[1]);
  const ok = controles.filter((c) => c.etat === 'ok').length, pb = controles.filter((c) => c.etat === 'alerte').length;
  const equip = (v.equipements || '').split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
  return page(`${nom} : passeport du véhicule`, `
<header class="haut"><a href="https://cohesifauto.fr"><img src="/img/logo-blanc.webp" alt="Cohesif Auto" width="164" height="32"></a><button type="button" id="imprimer">Imprimer</button></header>
<main>
<section class="couv${une ? '' : ' sans'}">
  ${une ? `<img class="une" src="${src(une)}" alt="${h(nom)}">` : ''}
  <div class="plat"><div><p class="sur">Passeport du véhicule</p><h1>${h(nom)}</h1><p class="ver">${[v.version, v.mise_circ && v.mise_circ.slice(0, 4), v.km && nb(v.km) + ' km', v.energie].filter(Boolean).map(h).join(', ')}</p>${v.vente ? `<p class="prix">${nb(v.vente.prix)} €</p>` : ''}</div>
  <div class="qr"><div>${qr}</div><span>Vérifier la version à jour</span></div></div>
</section>
<section><h2>${pb ? `${pb} point${pb > 1 ? 's' : ''} à éclaircir, ${ok} vérifié${ok > 1 ? 's' : ''}` : `${ok} point${ok > 1 ? 's' : ''} vérifié${ok > 1 ? 's' : ''} sur ${controles.length}`}</h2>
  <ul class="ctl">${controles.map((c) => `<li class="${c.etat}">${ico(c.etat)}<div><b>${h(c.titre)}</b><p>${c.etat === 'manque' ? 'Non fourni pour l’instant. Demandez-le au vendeur.' : h(c.texte)}</p></div></li>`).join('')}</ul>
  <p class="note">Résultats calculés par comparaison des papiers déposés par le propriétaire. Cohesif Auto n’a pas examiné la voiture. Avant de payer, comparez le numéro de châssis frappé sur la voiture et demandez les originaux.</p></section>
${faits.length ? `<section><h2>La voiture</h2><dl>${faits.map(([a, b]) => `<div><dt>${a}</dt><dd>${h(b)}</dd></div>`).join('')}</dl>${v.description ? `<p class="txt">${h(v.description)}</p>` : ''}${equip.length ? `<ul class="eq">${equip.map((e) => `<li>${h(e)}</li>`).join('')}</ul>` : ''}</section>` : ''}
<section><h2>Carnet d’entretien</h2>${v.carnet.length ? `<ol class="carnet">${v.carnet.map((c) => `<li><time datetime="${c.jour}">${date(c.jour, { day: 'numeric', month: 'short', year: 'numeric' })}</time><div><b>${h(c.titre)}</b><p>${[c.km && nb(c.km) + ' km', c.qui].filter(Boolean).map(h).join(', ')}</p>${c.detail ? `<p>${h(c.detail)}</p>` : ''}</div><span class="${c.document ? 'vu' : 'dec'}">${c.document ? 'Papier déposé' : 'Déclaré'}</span></li>`).join('')}</ol>` : '<p class="note">Aucune intervention notée pour l’instant.</p>'}</section>
${v.defauts || defauts.length ? `<section><h2>Ses défauts, montrés</h2>${v.defauts ? `<p class="txt">${h(v.defauts)}</p>` : ''}${defauts.length ? `<div class="gal">${defauts.map((p) => `<figure><img src="${src(p)}" alt="${h(p.legende || 'Défaut')}" loading="lazy">${p.legende ? `<figcaption>${h(p.legende)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}</section>` : ''}
${photos.length > 1 ? `<section class="photos"><h2>Photos</h2><div class="gal">${photos.slice(1).map((p) => `<figure><img src="${src(p)}" alt="${h(p.legende || nom)}" loading="lazy"></figure>`).join('')}</div>${photos.some((p) => p.studio) ? '<p class="note">Le fond des photos extérieures a été remplacé. La voiture n’est pas retouchée.</p>' : ''}</section>` : ''}
${v.vente ? `<section class="contact" id="contact"><h2>Elle vous plaît ?</h2><p>Laissez votre numéro. Cohesif Auto vous met en relation avec le vendeur.</p><form id="f"><label>Votre nom<input name="nom" autocomplete="name" required maxlength="100"></label><label>Votre téléphone<input name="telephone" type="tel" autocomplete="tel" required maxlength="30"></label><label>Votre message<textarea name="message" rows="3" maxlength="1500">Bonjour, est-elle toujours disponible ? Je souhaite la voir.</textarea></label><input class="piege" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true"><button>Demander à la voir</button><p role="status" id="r"></p><p class="note">Vos coordonnées servent seulement à vous répondre.</p></form></section>` : ''}
</main>
<footer><span>Passeport édité le ${date(new Date().toISOString().slice(0, 10))}</span><span>${h(lien.replace(/^https?:\/\//, ''))}</span></footer>
<script src="/passeport.js" data-jeton="${jeton}"></script>`, 200, une ? `<meta property="og:title" content="${h(nom)} : passeport du véhicule"><meta property="og:image" content="${h(new URL(src(une), lien).href)}">` : '');
}
