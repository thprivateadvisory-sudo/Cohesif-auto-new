// Voitures en vente (nos-vehicules.html et accueil), choisies dans l'Espace Groupe Cohesif.
// Liste vide : la page garde son message, l'accueil n'affiche rien.
(function () {
  'use strict';
  var API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://espace-groupe-cohesif.muddy-fog-dddb.workers.dev';
  var zone = document.getElementById('stock');
  if (!zone) return;
  var bloc = document.getElementById('en-vente'); // accueil seulement
  var max = Number(zone.dataset.max) || Infinity;
  var h = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var nb = function (n) { return Number(n).toLocaleString('fr-FR'); };

  function carte(d) {
    var jeton = encodeURIComponent(d.v);
    var faits = [d.annee, d.km != null && nb(d.km) + ' km', d.energie, d.boite].filter(Boolean).map(h).join(' · ');
    var photo = d.photo ? '<img src="' + API + '/api/public/auto/' + jeton + '/' + Number(d.photo.id) + '?v=' + Number(d.photo.v) + '" alt="' + h(d.nom) + '" loading="lazy">' : 'Photos à venir';
    return '<li><a class="stock-carte" href="vehicule.html?v=' + jeton + '"><span class="stock-photo">' + photo + (d.reserve ? '<em>Réservée</em>' : '') + '</span>' +
      '<span class="stock-infos"><b>' + h(d.nom) + '</b>' + (d.version ? '<span>' + h(d.version) + '</span>' : '') + '<span>' + faits + '</span>' +
      (d.ville ? '<span>Visible à ' + h(d.ville) + '</span>' : '') + '<strong>' + (d.prix != null ? nb(d.prix) + ' €' : 'Prix sur demande') + '</strong></span></a></li>';
  }

  fetch(API + '/api/public/autos').then(function (r) {
    if (r.status === 404) return { items: [] };
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(function (j) {
    var l = (j.items || []).slice(0, max);
    if (!l.length) return;
    zone.innerHTML = '<ul class="stock-grille">' + l.map(carte).join('') + '</ul>';
    if (bloc) bloc.hidden = false;
  }).catch(function () {
    if (bloc) return;
    zone.innerHTML = '<div class="stock-vide"><h2>La liste ne s\'affiche pas</h2><p>Rechargez la page, ou appelez-nous : on vous dit ce que nous avons en vente.</p><div class="hero-ctas"><a class="btn btn-primary" href="tel:+33756855727">Appeler le 07 56 85 57 27</a></div></div>';
  });
})();
