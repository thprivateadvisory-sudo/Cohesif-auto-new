// Fiche d'un véhicule en vente : page ouverte par un lien personnel (vehicule.html?v=…).
(function () {
  'use strict';
  var API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://espace-groupe-cohesif.muddy-fog-dddb.workers.dev';
  var q = new URLSearchParams(location.search), jeton = q.get('v') || '', apercu = q.get('a') || '';
  var main = document.getElementById('fiche');
  var h = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var nb = function (n) { return Number(n).toLocaleString('fr-FR'); };
  var date = function (d, o) { return new Date(d.slice(0, 10) + 'T12:00:00').toLocaleDateString('fr-FR', o || { day: 'numeric', month: 'long', year: 'numeric' }); };
  var suffixe = apercu ? '&a=' + encodeURIComponent(apercu) : '';
  var src = function (p) { return API + '/api/public/auto/' + encodeURIComponent(jeton) + '/' + p.id + '?v=' + p.v + suffixe; };
  var coche = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  function message(titre, texte) {
    main.setAttribute('aria-busy', 'false');
    main.innerHTML = '<section class="vh-vide"><h1>' + titre + '</h1><p>' + texte + '</p><p class="vh-actions"><a class="btn btn-primary" href="tel:+33756855727">Appeler le 07 56 85 57 27</a><a class="btn vh-second" href="/nos-vehicules.html">Voir nos véhicules</a></p></section>';
  }

  function peindre(d) {
    document.title = d.nom + ' | Cohesif Auto';
    if (d.vendu) return message(h(d.nom) + ' : vendue', 'Ce véhicule a trouvé preneur. Dites-nous ce que vous cherchez, nous pouvons vous trouver le même.');
    var ph = d.photos.filter(function (p) { return !p.defaut; }), defauts = d.photos.filter(function (p) { return p.defaut; }), toutes = ph.concat(defauts);
    var compteur = d.photos.filter(function (p) { return p.id === d.compteur; })[0];
    var kv = [['Mise en circulation', d.mise_circ && date(d.mise_circ, { month: 'long', year: 'numeric' })], ['Kilométrage', d.km != null && nb(d.km) + ' km'], ['Énergie', d.energie], ['Boîte de vitesses', d.boite],
      ['Puissance', [d.ch && d.ch + ' ch', d.cv && d.cv + ' CV fiscaux'].filter(Boolean).join(', ')], ['Couleur', d.couleur], ['Portes', d.portes], ['Places', d.places], ['Propriétaires', d.proprietaires]].filter(function (x) { return x[1]; });
    var preuves = [];
    if (d.ct) preuves.push([d.ct.ok ? 'Contrôle technique favorable' : 'Contrôle technique : ' + h(d.ct.resultat.toLowerCase()), 'Passé le ' + date(d.ct.date) + ', procès-verbal à consulter sur place.', d.ct.ok]);
    if (compteur && d.km != null) preuves.push(['Kilométrage photographié', nb(d.km) + ' km' + (d.km_le ? ', relevé le ' + date(d.km_le) : '') + '. <button type="button" class="vh-lien" data-voir="' + toutes.indexOf(compteur) + '">Voir le compteur</button>', true]);
    if (d.carnet.length) preuves.push([d.carnet.length + (d.carnet.length > 1 ? ' interventions notées' : ' intervention notée'), 'Travaux et entretien, datés un par un dans <a href="#carnet">le carnet</a>.', true]);
    if (d.garantie_mois) preuves.push(['Garantie ' + d.garantie_mois + ' mois', 'En plus de la garantie légale de conformité.', true]);
    preuves.push(['Vendue par un professionnel', 'Cohesif Auto, Groupe Cohesif. Garantie légale de conformité' + (d.garantie_mois ? '' : ' comprise') + '.', true]);

    main.setAttribute('aria-busy', 'false');
    main.innerHTML =
      (d.apercu ? '<p class="vh-apercu">Aperçu, visible par vous seul.</p>' : '') +
      '<div class="vh-titre"><div><h1>' + h([d.marque, d.modele].filter(Boolean).join(' ') || d.nom) + '</h1><p>' + [h(d.version), d.mise_circ && d.mise_circ.slice(0, 4), d.km != null && nb(d.km) + ' km', h(d.energie)].filter(Boolean).join(', ') + '</p></div>' +
      '<div class="vh-prix">' + (d.prix != null ? '<b>' + nb(d.prix) + ' €</b>' : '<b>Prix sur demande</b>') + (d.reserve ? '<span>Réservée</span>' : '') + '</div></div>' +
      (toutes.length ? '<div class="vh-galerie"><button type="button" class="vh-une" data-voir="0" aria-label="Agrandir la photo"><img src="' + src(toutes[0]) + '" alt="' + h(d.nom + ', ' + toutes[0].titre) + '"></button><div class="vh-mini">' +
        toutes.map(function (p, i) { return '<button type="button" data-choix="' + i + '" class="' + (i ? '' : 'on') + '" aria-label="' + h(p.titre) + '"><img src="' + src(p) + '" alt="" loading="lazy"></button>'; }).join('') + '</div></div>' : '') +
      '<div class="vh-deux"><div class="vh-corps">' +
        '<section class="vh-preuves" aria-label="Ce qui a été vérifié">' + preuves.map(function (p) { return '<div class="' + (p[2] ? '' : 'non') + '">' + (p[2] ? coche : '') + '<p><b>' + p[0] + '</b>' + p[1] + '</p></div>'; }).join('') + '</section>' +
        (d.description ? '<section><h2>Présentation</h2><p class="vh-texte">' + h(d.description) + '</p></section>' : '') +
        (kv.length ? '<section><h2>Caractéristiques</h2><dl class="vh-kv">' + kv.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + h(x[1]) + '</dd></div>'; }).join('') + '</dl></section>' : '') +
        (d.equipements.length ? '<section><h2>Équipements</h2><ul class="vh-eq">' + d.equipements.map(function (x) { return '<li>' + coche + h(x) + '</li>'; }).join('') + '</ul></section>' : '') +
        (d.carnet.length ? '<section id="carnet"><h2>Carnet d\'entretien</h2><ol class="vh-carnet">' + d.carnet.map(function (l) { return '<li><time datetime="' + h(l.day) + '">' + date(l.day, { day: 'numeric', month: 'short', year: 'numeric' }) + '</time><div><b>' + h(l.titre) + '</b><p>' + [l.type, l.km != null && nb(l.km) + ' km', l.fournisseur].filter(Boolean).map(h).join(', ') + '</p>' + (l.detail ? '<p>' + h(l.detail) + '</p>' : '') + '</div></li>'; }).join('') + '</ol></section>' : '') +
        (d.defauts || defauts.length ? '<section><h2>Ses défauts, en toute transparence</h2>' + (d.defauts ? '<p class="vh-texte">' + h(d.defauts) + '</p>' : '') + (defauts.length ? '<div class="vh-def">' + defauts.map(function (p) { return '<button type="button" data-voir="' + toutes.indexOf(p) + '"><img src="' + src(p) + '" alt="' + h(p.titre) + '" loading="lazy"><span>' + h(p.titre) + '</span></button>'; }).join('') + '</div>' : '') + '</section>' : '') +
      '</div><aside class="vh-contact" id="contact"><h2>Elle vous plaît ?</h2><p>' + (d.ville ? 'Visible à ' + h(d.ville) + ', sur rendez-vous.' : 'Venez la voir, sur rendez-vous.') + '</p>' +
        '<div class="vh-actions"><a class="btn btn-primary" href="tel:+33756855727">Appeler</a><a class="btn vh-second" target="_blank" rel="noopener" href="https://wa.me/33756855727?text=' + encodeURIComponent('Bonjour, je suis intéressé(e) par votre ' + d.nom + ' (' + d.reference + ').') + '">WhatsApp</a></div>' +
        '<form id="demande"><label>Votre nom<input name="nom" autocomplete="name" required maxlength="100"></label><label>Votre téléphone<input name="telephone" type="tel" autocomplete="tel" required maxlength="30"></label><label>Votre message<textarea name="message" rows="3" maxlength="2000">Bonjour, est-elle toujours disponible ? Je souhaite la voir.</textarea></label>' +
        '<input name="_gotcha" tabindex="-1" autocomplete="off" class="vh-piege" aria-hidden="true"><button class="btn btn-primary">Demander à la voir</button><p class="vh-retour" role="status"></p><p class="vh-petit">Vos coordonnées servent seulement à vous répondre. <a href="confidentialite.html">Confidentialité</a></p></form></aside></div>' +
      '<div class="vh-barre"><a class="btn btn-primary" href="tel:+33756855727">Appeler</a><a class="btn vh-second" href="#contact">Demander à la voir</a></div>';

    var une = main.querySelector('.vh-une'), courant = 0;
    function choisir(i) {
      courant = i; une.dataset.voir = i; une.firstChild.src = src(toutes[i]); une.firstChild.alt = d.nom + ', ' + toutes[i].titre;
      main.querySelectorAll('[data-choix]').forEach(function (b, k) { b.classList.toggle('on', k === i); });
    }
    main.addEventListener('click', function (e) {
      var c = e.target.closest('[data-choix]'), v = e.target.closest('[data-voir]');
      if (c) choisir(Number(c.dataset.choix));
      if (v) grand(toutes, Number(v.dataset.voir), function (i) { choisir(i); });
    });
    main.querySelector('#demande').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, b = f.querySelector('button'), r = f.querySelector('.vh-retour');
      if (!f.reportValidity()) return;
      if (d.apercu) { r.textContent = 'Aperçu : la demande n\'est pas envoyée.'; return; }
      b.disabled = true; r.textContent = 'Envoi…';
      fetch(API + '/api/public/lead', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ nom: f.nom.value, telephone: f.telephone.value, message: d.nom + ' : ' + f.message.value, _gotcha: f._gotcha.value, vehicule: d.nom, reference: d.reference, pole: 'auto', page: location.origin + location.pathname }) })
        .then(function (x) { return x.json().then(function (j) { if (!x.ok) throw new Error(j.error); }); })
        .then(function () { f.innerHTML = '<p class="vh-merci" role="status"><b>Demande reçue.</b> Nous vous rappelons rapidement.</p>'; })
        .catch(function () { b.disabled = false; r.textContent = 'L\'envoi n\'a pas marché. Appelez-nous au 07 56 85 57 27.'; });
    });
  }

  // Photo en grand : flèches, clavier, glisser du doigt.
  function grand(l, i, fin) {
    var el = document.createElement('dialog'); el.className = 'vh-grand'; el.setAttribute('aria-label', 'Photos en grand');
    el.innerHTML = '<img alt=""><p></p><button type="button" data-g="x" aria-label="Fermer">×</button><button type="button" data-g="-1" aria-label="Photo précédente">‹</button><button type="button" data-g="1" aria-label="Photo suivante">›</button>';
    function va(n) { i = (i + n + l.length) % l.length; el.firstChild.src = src(l[i]); el.firstChild.alt = l[i].titre; el.children[1].textContent = l[i].titre + ', ' + (i + 1) + ' sur ' + l.length; }
    var x0 = null;
    el.addEventListener('click', function (e) { var g = e.target.dataset.g; if (g === 'x' || e.target === el) el.close(); else if (g) va(Number(g)); });
    el.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') va(1); if (e.key === 'ArrowLeft') va(-1); });
    el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) va(dx < 0 ? 1 : -1); });
    el.addEventListener('close', function () { el.remove(); fin(i); });
    document.body.appendChild(el); va(0); el.showModal();
  }

  if (!jeton) { message('Lien incomplet', 'Il manque une partie de l\'adresse. Demandez-nous de vous renvoyer le lien.'); return; }
  fetch(API + '/api/public/auto/' + encodeURIComponent(jeton) + '?x=1' + suffixe).then(function (r) {
    if (r.status === 404) return message('Cette fiche n\'est plus en ligne', 'Le véhicule est peut-être vendu. Appelez-nous pour le savoir.');
    if (!r.ok) throw new Error(r.status);
    return r.json().then(peindre);
  }).catch(function () { message('La fiche ne s\'ouvre pas', 'Vérifiez votre connexion et rechargez la page.'); });
})();
