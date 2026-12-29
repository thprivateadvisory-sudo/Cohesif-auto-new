import { $, $$, alleger, api, auj, brut, choisir, confirmer, date, ech, eur, feuille, flux, html, ico, mot, nb, patienter, rate, riche, soumettre, valeurs } from './base.js';
import { VUES, EXT, seance, detail } from './photo.js';
import { ecouter } from './son.js';
import { auto, oublierScene, plaque, poserAutos, segments } from './scene.js';

const app = $('#app'); let moi = null, infos = null, V = null;
const nomV = (v) => [v.marque, v.modele].filter(Boolean).join(' ') || v.nom || 'Ma voiture';
const min1 = (s) => (s ? s[0].toLowerCase() + s.slice(1) : ''), maj1 = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const GENRES = { carte_grise: 'Carte grise', controle_technique: 'Contrôle technique', histovec: 'HistoVec', non_gage: 'Situation administrative', facture: 'Facture', carnet_entretien: 'Carnet d’entretien', autre: 'Papier' };
const IC_T = { son: 'son', reparation: 'cle', pieces: 'piece', garages: 'lieu', devis: 'devis', voyant: 'voyant' };

// ---------- mémoire : on affiche ce qu'on sait déjà, puis on met à jour ----------
let mem = { infos: null, moi: null, v: {}, d: {} }; const trav = {}; let attSauve, ordre = 0; const appliques = {};
try { const x = JSON.parse(localStorage.getItem('ca_mem') || 'null'); if (x && x.v) mem = x; } catch { /* mémoire illisible : on repart de zéro */ }
infos = mem.infos; moi = mem.moi;
const sauver = () => { clearTimeout(attSauve); attSauve = setTimeout(() => { try { localStorage.setItem('ca_mem', JSON.stringify({ ...mem, infos, moi })); } catch { localStorage.removeItem('ca_mem'); } }, 300); };
const oublier = () => { clearTimeout(attSauve); moi = null; V = null; mem = { infos, moi: null, v: {}, d: {} }; for (const k in trav) delete trav[k]; localStorage.removeItem('ca_mem'); localStorage.removeItem('ca_v'); oublierScene(); };
// Une réponse partie avant une autre ne doit jamais l'écraser.
async function frais(cle, chemin, poser) { const n = ++ordre, avant = moi, r = await api(chemin); if ((appliques[cle] || 0) > n || (cle !== 'moi' && avant !== null && moi === null)) return r; appliques[cle] = n; poser(r); sauver(); return r; }
const majMoi = () => frais('moi', 'moi', (r) => { moi = r; });
const lire = (id) => frais('v' + id, 'vehicules/' + id, (r) => { mem.v[id] = r; if (V && V.id === r.id) V = r; });
const dernier = () => { const id = Number(localStorage.getItem('ca_v')); return ((moi && moi.vehicules.find((v) => v.id === id)) || (moi && moi.vehicules[0]) || {}).id; };

// ---------- cadre ----------
const ONGLETS = [['garage', 'voiture', 'Garage'], ['mecano', 'bulle', 'Mécano'], ['montrer', 'photo', 'Montrer'], ['dossier', 'dossier', 'Dossier'], ['compte', 'moi', 'Compte']];
function menu(onglet) {
  let n = $('.onglets'); if (!onglet) return n?.remove();
  if (!n) { n = document.createElement('nav'); n.className = 'onglets'; n.setAttribute('aria-label', 'Menu'); n.innerHTML = html`${ONGLETS.map(([k, i, t]) => (k === 'montrer' ? html`<button type="button" data-t="${k}"><span class="obj">${ico(i)}</span><span>${t}</span></button>` : html`<a data-t="${k}" href="#">${ico(i)}<span>${t}</span></a>`))}`; app.after(n); $('[data-t=montrer]', n).addEventListener('click', montrer); }
  const id = dernier(); $$('a', n).forEach((a) => { const k = a.dataset.t; a.setAttribute('href', { garage: '#', mecano: id ? `#v/${id}/mecano` : '#ajouter', dossier: id ? `#v/${id}/dossier` : '#ajouter', compte: '#compte' }[k]); if (k === onglet) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
function page(corps, onglet) { app.innerHTML = html`<div class="page">${corps}</div>`; menu(onglet); return app.firstElementChild; }
function ecran(titre, retour, corps, onglet = retour && retour.endsWith('/dossier') ? 'dossier' : 'garage') {
  const p = page(html`<header class="tete">${retour ? html`<a class="rond" href="${retour}" data-retour aria-label="Retour">${ico('retour')}</a>` : ''}<b aria-hidden="true">${titre}</b></header><main><h1>${titre}</h1>${corps}</main>`, onglet), t = $('.tete', p);
  new IntersectionObserver(([e]) => t.classList.toggle('haut', !e.isIntersecting), { rootMargin: '-56px 0px 0px' }).observe($('h1', p));
  return $('main', p);
}
const squelette = () => ecran('Un instant', '#', html`<div class="os" style="height:120px"></div><div class="os"></div><div class="os"></div><div class="os"></div>`);
const rang = (h, i, t, s, x = '') => html`<a class="rang${x ? ' ' + x : ''}" href="${h}">${ico(i)}<span><b>${t}</b>${s && html`<small>${s}</small>`}</span>${ico('va')}</a>`;
const champ = (n, l, v, o = {}) => html`<label>${l}<input name="${n}" value="${v ?? ''}" type="${o.type || 'text'}" inputmode="${o.im || (o.type === 'number' ? 'numeric' : 'text')}" placeholder="${o.ph || ''}" autocomplete="${o.ac || 'off'}" ${o.req ? 'required' : ''} maxlength="${o.max || 200}" ${o.liste ? brut(`list="${o.liste}"`) : ''}></label>`;
const liste = (n, l, v, opts) => html`<label>${l}<select name="${n}">${opts.map((o) => { const [k, t] = Array.isArray(o) ? o : [o, o]; return html`<option value="${k}" ${String(v ?? '') === String(k) ? 'selected' : ''}>${t}</option>`; })}</select></label>`;
const reste = (k) => { const c = moi.conso[k]; return html`<p class="reste">${Math.max(0, c.max - c.n)} ${k === 'pieces' ? 'recherche' : 'question'}${c.max - c.n > 1 ? 's' : ''} restante${c.max - c.n > 1 ? 's' : ''} ce mois-ci</p>`; };
const sansIA = () => infos.ia ? '' : html`<p class="info">L’IA n’est pas encore branchée. Cette partie arrive très bientôt.</p>`;

// ---------- accueil et connexion ----------
function accueil() {
  const p = page(html`<div class="accueil"><section class="affiche"><header><img src="/img/logo-blanc.webp" alt="Cohesif Auto" width="183" height="36"><button type="button" data-e="connexion">Se connecter</button></header><h1>Votre voiture, sans mauvaise surprise</h1><div class="sol"><img src="/img/clio.webp" alt="Une Clio bleue sur la scène de l’application" width="787" height="461"></div><div class="bas"><p>Un devis à vérifier, un voyant allumé, une voiture à acheter ou à vendre : vous savez quoi faire.</p><button type="button" class="btn clair" data-e="creer">Créer mon compte</button></div></section>
  <section class="vend"><div><h2>Le garage annonce 642 €. Combien sont justifiés ?</h2><p>Photographiez le devis. Vous voyez ce qui est normal, ce qui se discute, et les mots pour le dire.</p></div>
    <figure class="ticket"><figcaption>Exemple de réponse</figcaption><ul><li class="ok"><b>Plaquettes et disques avant</b><b>298 €</b><em>Justifié</em></li><li class="attention"><b>Main-d’œuvre, 2 h</b><b>155 €</b><em>À discuter</em></li><li class="alerte"><b>Nettoyage des injecteurs</b><b>189 €</b><em>Pas nécessaire</em></li></ul><p><span>Vous pouvez éviter</span><strong>189 €</strong></p></figure></section>
  <section class="vend sombre"><div><h2>Un voyant s’allume. Vous roulez ou pas ?</h2><p>Une photo du tableau de bord, et la réponse arrive en gros, sans jargon.</p></div><figure class="cadran">${CADRAN}<figcaption><b>Roulez doucement jusqu’au garage</b><span>Exemple de réponse, voyant moteur orange fixe</span></figcaption></figure></section>
  <section class="vend"><div><h2>Un bruit bizarre ? Posez le téléphone près du moteur</h2><p>Le téléphone mesure le régime, les claquements et les sifflements. Vous repartez avec des pistes à vérifier.</p></div><figure class="onde" aria-hidden="true">${brut(Array.from({ length: 44 }, (_, i) => `<i style="height:${Math.round(12 + 84 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.23)))}%"></i>`).join(''))}</figure></section>
  <section class="vend"><div><h2>Vous vendez ? La même photo, en mieux</h2><p>Le fond de studio se pose tout seul. Le carnet et les contrôles suivent dans un passeport à envoyer ou à imprimer, puis la voiture peut être présentée par Cohesif Auto.</p></div><figure class="avap"><div><img src="/img/accueil.webp" alt="Photo d’origine, devant un mur sombre" loading="lazy"><figcaption>Avant</figcaption></div><div class="studio"><img src="/img/clio.webp" alt="La même voiture sur fond de studio" loading="lazy"><figcaption>Après</figcaption></div></figure></section>
  <section class="vend fin"><div>${ico('coeur')}<h2>Garage solidaire</h2><p>Des réparations à 0 € pour ceux qui en ont vraiment besoin. Bientôt disponible.</p></div><button type="button" class="btn" data-e="creer">Créer mon compte</button></section></div>`, null);
  $$('[data-e]', p).forEach((b) => b.addEventListener('click', () => entrer(b.dataset.e)));
}
const MOTEUR = brut('<svg viewBox="-4 -4 50 42" aria-hidden="true"><path fill="none" stroke="#ffb020" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" d="M8 12h8l5-6h8l5 6h4v6h3v-5h4v18h-4v-5h-3l-6 7H17L8 27zM8 19H1M1 12v14M18 0h14M25 0v6"/></svg>');
const CADRAN = brut(`<svg viewBox="0 0 320 190" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M40 170a120 120 0 0 1 240 0" stroke="#2b3850" stroke-width="10"/><path d="M40 170a120 120 0 0 1 82-114" stroke="#fff" stroke-width="10"/><path d="m160 170-34-88" stroke="#ff5a3c" stroke-width="6"/></g><circle cx="160" cy="170" r="13" fill="#fff"/><g transform="translate(196 104)" fill="none" stroke="#ffb020" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M8 14h9l6-7h16l5 7h8v7h6v-5h7v24h-7v-5h-6l-7 9H20L8 33zM8 23H0M0 14v18M24 0h16M32 0v7"/></g></svg>`);
function entrer(quoi) {
  const E = { creer: ['Créer mon compte', 'Créer mon compte'], connexion: ['Se connecter', 'Se connecter'], oubli: ['Mot de passe oublié', 'Recevoir un code'], changer: ['Nouveau mot de passe', 'Changer le mot de passe'] }[quoi];
  feuille(E[0], html`<form>${quoi === 'changer' && html`<p>Le code vient de partir par e-mail, si un compte existe à cette adresse.</p>`}${quoi === 'creer' && champ('prenom', 'Votre prénom', '', { ac: 'given-name', req: 1 })}${champ('email', 'Votre e-mail', sessionStorage.getItem('ca_mail') || '', { type: 'email', im: 'email', ac: 'email', req: 1 })}${quoi === 'changer' && champ('code', 'Code reçu', '', { im: 'numeric', ac: 'one-time-code', req: 1, max: 6 })}${quoi !== 'oubli' && html`<label>Mot de passe<input name="mdp" type="password" required minlength="${quoi === 'connexion' ? 1 : 10}" autocomplete="${quoi === 'connexion' ? 'current-password' : 'new-password'}">${quoi !== 'connexion' && html`<small>10 caractères au moins</small>`}</label>`}
    ${quoi === 'creer' && infos.invitation && champ('invitation', 'Code d’invitation', '', { req: 1 })}
    ${quoi === 'creer' && html`<label class="case"><input type="checkbox" name="accord" required> <span>J’accepte que mes papiers et photos soient analysés par une IA (Claude, de la société Anthropic) quand je le demande, et j’ai lu la <a href="https://cohesifauto.fr/confidentialite.html" target="_blank" rel="noopener">politique de confidentialité</a>.</span></label>`}
    <p class="err" role="alert"></p><button class="btn">${E[1]}</button>${quoi === 'connexion' && html`<button type="button" class="lien" data-o>Mot de passe oublié</button>`}</form>`, (d) => {
    $('[data-o]', d)?.addEventListener('click', () => { d.close(); entrer('oubli'); });
    soumettre($('form', d), async (v) => { sessionStorage.setItem('ca_mail', v.email); await api('entrer/' + quoi, { json: { ...v, accord: v.accord === 'on' } }); d.close(); if (quoi === 'oubli') return entrer('changer'); await majMoi(); va(quoi === 'creer' ? '#ajouter' : '#', { remplace: true }); });
  });
}

// ---------- garage ----------
const dans = (jour) => Math.round((Date.parse(jour) - Date.parse(auj())) / 864e5);
const titreV = (v) => v.modele || v.nom || v.marque || 'Ma voiture';
function garage() {
  const l = moi.vehicules; let id = dernier();
  const p = page(html`<section class="scene"><header><img src="/img/logo-blanc.webp" alt="Cohesif Auto" width="164" height="32"><a class="rond" href="#ajouter" aria-label="Ajouter une voiture">${ico('plus')}</a></header>
    <div class="plateau" tabindex="0" aria-label="Vos voitures">${l.map((v) => html`<article data-v="${v.id}"><h1 style="--n:${Math.max(4, titreV(v).length)}">${titreV(v)}</h1><p>${[[v.modele && v.marque, v.version].filter(Boolean).join(' '), v.mise_circ && v.mise_circ.slice(0, 4)].filter(Boolean).join(', ') || 'Fiche à compléter'}</p><a href="#v/${v.id}/photos" aria-label="Photos de ${nomV(v)}">${auto(v)}</a>${v.photo ? '' : html`<a class="puce" href="#v/${v.id}/photos">${ico('photo')} Retirer la housse</a>`}${v.photo && plaque(v.immat)}</article>`)}
      <article data-v=""><h1 style="--n:8">${l.length ? 'Une autre' : 'La vôtre'}</h1><p>${l.length ? 'À vous, ou à acheter' : `Bienvenue${moi.prenom ? ' ' + moi.prenom : ''}`}</p><a href="#ajouter" aria-label="Ajouter une voiture">${auto({})}</a><a class="puce" href="#ajouter">${ico('plus')} Ajouter une voiture</a></article></div>
    ${l.length > 0 && html`<div class="pts" aria-hidden="true">${[...l, 0].map(() => html`<i></i>`)}</div>`}</section><main class="dessous"></main>`, 'garage');
  const pl = $('.plateau', p), cartes = $$('article', pl), pts = $$('.pts i', p), sous = $('.dessous', p); let courant = -1, prevu = 0;
  const choisi = (i) => { if (i === courant) return; courant = i; pts.forEach((x, k) => x.classList.toggle('on', k === i)); const n = Number(cartes[i].dataset.v); if (n) { id = n; localStorage.setItem('ca_v', n); V = mem.v[n] || null; menu('garage'); if (!V) lire(n).then(() => { if (id === n && sous.isConnected && Number(cartes[courant].dataset.v) === n) dessous(sous, l.find((v) => v.id === n)); }).catch(() => {}); } dessous(sous, n ? l.find((v) => v.id === n) : null); };
  const suivre = () => { prevu = 0; const w = pl.clientWidth || 1, x = pl.scrollLeft / w; cartes.forEach((c, i) => c.style.setProperty('--d', Math.max(-1, Math.min(1, i - x)).toFixed(3))); choisi(Math.max(0, Math.min(cartes.length - 1, Math.round(x)))); };
  pl.addEventListener('scroll', () => { if (!prevu) prevu = requestAnimationFrame(suivre); }, { passive: true });
  pl.scrollLeft = Math.max(0, l.findIndex((v) => v.id === id)) * pl.clientWidth; suivre(); poserAutos(p);
}
function dessous(z, r) {
  if (!r) { z.innerHTML = html`<h2>Ce que vous pourrez faire</h2><ul class="simple"><li>${ico('devis')}<span><b>Vérifier un devis</b> avant de le signer</span></li><li>${ico('voyant')}<span><b>Comprendre un voyant</b> en une photo</span></li><li>${ico('passe')}<span><b>Contrôler les papiers</b> d’une voiture à acheter</span></li><li>${ico('vendre')}<span><b>Préparer la vente</b> avec des photos de studio</span></li></ul><a class="btn" href="#ajouter">Ajouter une voiture</a>`; return; }
  const v = mem.v[r.id], h = (x) => `#v/${r.id}/${x}`, ach = r.usage === 'achat', e = v ? v.echeances.find((x) => x.etat !== 'ok') : r.alerte, pb = v ? v.controles.filter((c) => c.etat === 'alerte').length : 0, ct = v && v.echeances.find((x) => /technique/i.test(x.titre));
  const j = ct && ct.jour ? dans(ct.jour) : null, nVis = v && v.visite ? Object.keys(v.visite.points).length : 0;
  z.innerHTML = html`${pb > 0 && html`<a class="bandeau depasse" href="${h('papiers')}">${ico('alerte')}<span><b>${pb} problème${pb > 1 ? 's' : ''} dans les papiers</b>À éclaircir ${ach ? 'avant de payer' : 'avant de vendre'}</span>${ico('va')}</a>`}${e && html`<a class="bandeau ${e.etat}" href="${h('dates')}">${ico('date')}<span><b>${e.titre}</b>${e.texte}</span>${ico('va')}</a>`}
    ${ach ? html`<a class="grosse" href="${h('visite')}"><span><b>Visite guidée</b>${nVis ? `${nVis} points regardés sur ${NB_VISITE}` : 'Quoi regarder devant la voiture, dans l’ordre'}</span><span class="jauger" style="--p:${Math.round(100 * nVis / NB_VISITE)}"><b>${nVis}</b></span></a>` : html`<div class="chiffres"><a href="${h('fiche')}"><b>${r.km ? nb(r.km) : 'À noter'}</b><span>kilomètres</span></a><a href="${h('dates')}"><b>${j === null ? 'À noter' : j < 0 ? 'Dépassé' : j < 60 ? `${j} j` : `${Math.round(j / 30.4)} mois`}</b><span>contrôle tech.</span></a><a href="${h('papiers')}"><b>${v ? `${v.controles.filter((c) => c.etat === 'ok').length}/${v.controles.length}` : '…'}</b><span>vérifiés</span></a></div>`}
    <h2>${ach ? 'Avant de payer' : 'Un souci ?'}</h2><a class="demander" href="${h('mecano')}">${ico('bulle')}<span>${ach ? 'Posez votre question' : 'Expliquez-le au mécano'}</span><i>${ico('envoi')}</i></a>
    <div class="tuiles"><a class="t-voyant" href="${h('voyant')}">${MOTEUR}<b>Voyant allumé</b></a>${ach ? html`<a class="t-papier" href="${h('papiers')}">${v ? segments(v.controles) : ''}<b>Contrôler les papiers</b></a>` : html`<a class="t-devis" href="${h('devis')}"><span aria-hidden="true"><i></i><i></i><i class="non"></i><i></i></span><b>Vérifier un devis</b></a>`}</div>
    <div class="outils">${[['son', 'son', 'Écouter le moteur'], ['reparer', 'cle', 'Réparer'], ['pieces', 'piece', 'Trouver une pièce'], ach ? ['devis', 'devis', 'Vérifier un devis'] : ['garages', 'lieu', 'Trouver un garage']].map(([k, i, x]) => html`<a href="${h(k)}"><i>${ico(i)}</i><span>${x}</span></a>`)}</div>
    ${ach ? html`<button type="button" class="btn sec" data-achete>Je l’ai achetée</button>` : html`<a class="passe" href="${h(r.vente ? 'vendre' : 'passeport')}"><span><b>${r.vente ? 'En vente avec Cohesif Auto' : 'Prête à être vendue ?'}</b><small>${r.vente ? 'Suivre la demande' : 'Photos, carnet et contrôles réunis dans un passeport pour l’acheteur'}</small></span>${v ? segments(v.controles) : ''}</a>`}
    ${v && v.travaux.length > 0 && html`<h2>Dernières réponses</h2><div class="rangs">${v.travaux.slice(0, 4).map((t) => rang(`#t/${t.id}`, IC_T[t.genre], t.titre, date(t.cree)))}</div>`}
    <a class="solid" href="#solidaire">${ico('coeur')}<span><b>Garage solidaire</b><small>Des réparations à 0 € pour ceux qui en ont besoin. Bientôt disponible.</small></span>${ico('va')}</a>`;
  $('[data-achete]', z)?.addEventListener('click', async (x) => { x.target.disabled = true; try { await api('vehicules/' + r.id, { m: 'PATCH', json: { usage: 'possede' } }); await Promise.all([majMoi(), lire(r.id)]); redessiner(); } catch (y) { rate(y); x.target.disabled = false; } });
}
const plaquer = (z) => z.addEventListener('input', () => { const s = z.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9); z.value = /^[A-Z]{2}\d{0,3}$|^[A-Z]{2}\d{3}[A-Z]{0,2}$/.test(s) ? [s.slice(0, 2), s.slice(2, 5), s.slice(5)].filter(Boolean).join('-') : s; });
const MARQUES = ['Peugeot', 'Renault', 'Citroën', 'Dacia', 'Volkswagen', 'Toyota', 'BMW', 'Mercedes-Benz', 'Audi', 'Ford', 'Opel', 'Fiat', 'Nissan', 'Hyundai', 'Kia', 'Seat', 'Skoda', 'Volvo', 'Mini', 'DS', 'Tesla', 'Porsche', 'Land Rover', 'Suzuki', 'Honda', 'Mazda', 'Jeep', 'Alfa Romeo', 'Cupra', 'Smart', 'MG', 'Lexus', 'Jaguar', 'Mitsubishi'];
function ajouter() {
  const m = ecran('Ajouter une voiture', '#', html`<form><fieldset class="choix"><legend class="lu">Cette voiture</legend><label><input type="radio" name="usage" value="possede" checked><span>Elle est à moi</span></label><label><input type="radio" name="usage" value="achat"><span>Je veux l’acheter</span></label></fieldset>
    <label>Sa plaque<span class="plaque champ"><i>F</i><input name="immat" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="AB-123-CD"><i></i></span></label>
    <div class="grille">${champ('marque', 'Marque', '', { ph: 'Peugeot', req: 1, max: 40, liste: 'marques' })}${champ('modele', 'Modèle', '', { ph: '208', req: 1, max: 60 })}</div>${champ('km', 'Kilométrage', '', { im: 'numeric', ph: '84 000' })}<datalist id="marques">${MARQUES.map((x) => html`<option value="${x}"></option>`)}</datalist>
    <p class="aide">Le reste se remplit tout seul avec une photo de la carte grise.</p><p class="err" role="alert"></p><button class="btn">Continuer</button></form>`);
  plaquer($('[name=immat]', m));
  soumettre($('form', m), async (v) => { const r = await api('vehicules', { json: v }); localStorage.setItem('ca_v', r.id); await Promise.all([majMoi(), lire(r.id)]); va('#', { remplace: true }); });
}

// ---------- montrer : le raccourci appareil photo ----------
function montrer() {
  const id = dernier(); if (!id) return va('#ajouter'); const o = (k, i, t, s) => html`<button type="button" data-m="${k}">${ico(i)}<b>${t}</b><small>${s}</small></button>`;
  feuille('Que voulez-vous montrer ?', html`<div class="montrer">${o('voyant', 'voyant', 'Un voyant', 'Rouler ou s’arrêter')}${o('devis', 'devis', 'Un devis', 'Juste ou trop cher')}${o('papier', 'papier', 'Un papier', 'Carte grise, facture, contrôle')}${o('photos', 'voiture', 'La voiture', 'Photos sur fond de studio')}${o('son', 'son', 'Un bruit', 'Écoute du moteur')}${o('mecano', 'bulle', 'Autre chose', 'Photo au mécano')}</div>`, (d) => $$('[data-m]', d).forEach((b) => b.addEventListener('click', async () => {
    const k = b.dataset.m; d.close(); V = mem.v[id] || await lire(id).catch(rate); if (!V) return;
    if (k === 'papier') return ajouterPapier(); if ((k === 'voyant' || k === 'devis') && infos.ia) return envoyerPhoto(k).catch(rate); va(`#v/${id}/${k}`);
  })));
}

// ---------- dossier ----------
const ETATS = { rien_anormal: 'Rien d’anormal entendu', a_surveiller: 'À surveiller', anomalie_probable: 'Anomalie probable', inexploitable: 'Son à refaire' };
function dossier() {
  const v = V, h = (x) => `#v/${v.id}/${x}`, ach = v.usage === 'achat', pb = v.controles.filter((c) => c.etat === 'alerte').length, ok = v.controles.filter((c) => c.etat === 'ok').length, e = v.echeances[0];
  ecran('Dossier', null, html`<p class="chapo">${nomV(v)}</p><a class="verif" href="${h('papiers')}"><span><b>${ok}</b><i>sur ${v.controles.length}</i></span><p>${pb ? `points vérifiés, et ${pb} problème${pb > 1 ? 's' : ''} à éclaircir` : ok ? 'points vérifiés dans les papiers' : 'Ajoutez la carte grise pour commencer les vérifications'}</p>${segments(v.controles)}</a>
    <div class="rangs">${ach && rang(h('visite'), 'oeil', 'Visite guidée', v.visite ? `Dernière le ${date(v.visite.jour)}` : 'Quoi regarder devant la voiture')}${rang(h('papiers'), 'papier', 'Papiers', v.documents.length ? `${v.documents.length} rangé${v.documents.length > 1 ? 's' : ''}` : 'Carte grise, contrôle technique, factures', pb ? 'pb' : '')}${rang(h('carnet'), 'carnet', 'Carnet d’entretien', v.carnet.length ? `${v.carnet.length} intervention${v.carnet.length > 1 ? 's' : ''}, ${eur(euroCarnet(v.carnet))}` : 'Une photo de facture crée sa ligne')}${!ach && rang(h('dates'), 'date', 'Dates à ne pas manquer', e ? `${e.titre} : ${min1(e.texte)}` : 'Contrôle technique, vidange, assurance')}${rang(h('fiche'), 'voiture', 'Fiche de la voiture', [v.version, v.energie, v.boite].filter(Boolean).join(', ') || 'À compléter')}</div>
    <h2>Photos</h2><a class="bande" href="${h('photos')}">${v.photos.length ? v.photos.slice(0, 6).map((p) => html`<img decoding="sync" src="/api/photos/${p.id}/${p.studio ? 'studio' : 'orig'}?v=${p.v}" alt="${VUES[p.angle]}">`) : html`<span>${ico('photo')} Commencer la séance</span>`}</a>
    ${!ach && html`<h2>La vendre</h2><div class="rangs">${rang(h('passeport'), 'passe', 'Passeport pour l’acheteur', v.jeton ? 'En ligne, prêt à envoyer' : 'À envoyer ou à imprimer')}${rang(h('vendre'), 'vendre', 'Vendre avec Cohesif Auto', v.vente ? `Demande envoyée le ${date(v.vente.jour)}` : 'Présentée sur cohesifauto.fr')}</div>`}`, 'dossier');
}
const CHAMPS_FICHE = (v) => html`<div class="grille">${champ('marque', 'Marque', v.marque, { max: 40 })}${champ('modele', 'Modèle', v.modele, { max: 60 })}</div>${champ('version', 'Version', v.version, { ph: '1.2 PureTech 82 Allure', max: 100 })}
  <div class="grille">${champ('km', 'Kilométrage', v.km, { im: 'numeric' })}${champ('mise_circ', 'Mise en circulation', v.mise_circ, { type: 'date' })}${champ('immat', 'Immatriculation', v.immat, { max: 12 })}${champ('couleur', 'Couleur', v.couleur, { max: 30 })}${liste('energie', 'Énergie', v.energie, [['', 'À préciser'], ...new Set(['Essence', 'Diesel', 'Hybride', 'Hybride rechargeable', 'Électrique', 'GPL', 'Éthanol', v.energie].filter(Boolean))])}${liste('boite', 'Boîte', v.boite, [['', 'À préciser'], 'Manuelle', 'Automatique'])}${liste('cylindres', 'Cylindres', v.cylindres, [['', 'Je ne sais pas'], 2, 3, 4, 5, 6, 8, 10, 12])}${champ('ch', 'Puissance (ch)', v.ch, { im: 'numeric' })}${champ('cv', 'CV fiscaux', v.cv, { im: 'numeric' })}${champ('proprietaires', 'Propriétaires', v.proprietaires, { im: 'numeric' })}</div>
  ${champ('moteur', 'Code moteur', v.moteur, { ph: 'Facultatif, utile pour les pièces', max: 60 })}${champ('vin', 'Numéro de châssis (ligne E)', v.vin, { max: 20 })}${champ('reception', 'Type (ligne K)', v.reception, { ph: 'e2*2007/46*0624*33', max: 40 })}
  <label>Présentation pour l’acheteur<textarea name="description" rows="4" maxlength="3000">${v.description || ''}</textarea></label><label>Équipements<textarea name="equipements" rows="3" maxlength="2000" placeholder="Un par ligne">${v.equipements || ''}</textarea></label><label>Défauts connus<textarea name="defauts" rows="3" maxlength="2000" placeholder="Un défaut annoncé rassure plus qu’un défaut découvert">${v.defauts || ''}</textarea></label>`;
function modifier() {
  const m = ecran('La fiche', `#v/${V.id}/dossier`, html`<form>${CHAMPS_FICHE(V)}<p class="err" role="alert"></p><button class="btn">Enregistrer</button><button type="button" class="lien rouge" data-x>Supprimer cette voiture</button></form>`);
  soumettre($('form', m), async (v) => { await api('vehicules/' + V.id, { m: 'PATCH', json: v }); await majMoi(); await lire(V.id); mot('Enregistré'); retour(`#v/${V.id}/dossier`); });
  $('[data-x]', m).addEventListener('click', async () => { if (await confirmer('Supprimer cette voiture ?', 'Ses photos, ses papiers, son carnet et son passeport seront effacés pour de bon.', 'Supprimer')) { await api('vehicules/' + V.id, { m: 'DELETE' }).catch(rate); delete mem.v[V.id]; await majMoi(); va('#', { remplace: true }); } });
}

// ---------- papiers et vérifications ----------
async function deposer(accept = 'image/*,application/pdf') {
  const f = await choisir(accept); if (!f) return null; const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
  if (pdf && f.size > 15e6) throw new Error('Ce PDF dépasse 15 Mo.'); return { corps: pdf ? f : (await alleger(f, 2400, 0.88)).blob, nom: f.name.replace(/\.\w+$/, '') };
}
const papierLu = (r) => feuille(GENRES[r.genre] || 'Papier lu', html`<p>${r.resume}</p>${(r.remplis.length > 0 || r.lignes > 0) && html`<p class="oui">${[r.remplis.length && `${r.remplis.length} case${r.remplis.length > 1 ? 's' : ''} de la fiche remplie${r.remplis.length > 1 ? 's' : ''}`, r.lignes && `${r.lignes} ligne${r.lignes > 1 ? 's' : ''} ajoutée${r.lignes > 1 ? 's' : ''} au carnet`].filter(Boolean).join(', ')}.</p>`}${r.points.length > 0 && html`<h3>À regarder de près</h3><ul>${r.points.map((x) => html`<li>${x}</li>`)}</ul>`}<p class="aide">Relisez toujours : une photo floue peut tromper la lecture.</p><button type="button" class="btn" data-fermer>D’accord</button>`);
async function lirePapier(n, vid, image) {
  const r = await patienter('Lecture du papier', 'Dates, kilométrage, numéros : tout est relevé puis comparé au reste du dossier.', async (evt) => { const x = await flux(`vehicules/${vid}/lire/${n}`, {}, evt); await rendre(vid); return x; }, { image, suite: papierLu });
  if (r) papierLu(r);
}
async function ajouterPapier() {
  const vid = V.id;
  try {
    const f = await deposer(); if (!f) return; const image = f.corps.type.startsWith('image/') ? f.corps : null;
    const r = await patienter('Envoi du papier', 'Quelques secondes.', () => api(`vehicules/${vid}/documents?nom=${encodeURIComponent(f.nom)}`, { corps: f.corps }), { image });
    if (infos.ia) await lirePapier(r.id, vid, image); else { await rendre(vid); mot('Papier rangé'); }
  } catch (e) { rate(e); rendre(vid).catch(() => {}); }
}
function papiers() {
  const v = V, ach = v.usage === 'achat', b = v.verif, AV = { rassurant: ['ok', 'Dossier rassurant'], a_completer: ['attention', 'Dossier à compléter'], prudence: ['attention', 'Prudence'], ne_pas_acheter: ['alerte', ach ? 'N’achetez pas en l’état' : 'Problème grave à régler'] };
  const m = ecran('Papiers', `#v/${v.id}/dossier`, html`${sansIA()}<button type="button" class="btn" data-a>${ico('photo')} Ajouter un papier</button><p class="aide centre">Photo ou PDF : carte grise, contrôle technique, factures, HistoVec.</p>
    <ul class="ctl">${v.controles.map((c) => html`<li class="${c.etat}">${ico(c.etat)}<div><b>${c.titre}</b><p>${c.texte}</p>${c.cle === 'accident' && c.etat === 'manque' && html`<a href="https://histovec.interieur.gouv.fr" target="_blank" rel="noopener">Ouvrir HistoVec (gratuit)</a>`}${c.cle === 'gage' && c.etat !== 'ok' && html`<a href="https://siv.interieur.gouv.fr/map-usg-ui/do/accueil_certificat" target="_blank" rel="noopener">Certificat de situation (gratuit)</a>`}</div></li>`)}</ul>
    <h2>Rappels du constructeur</h2>${v.rappels ? (v.rappels.liste.length ? html`<ul class="plis">${v.rappels.liste.slice(0, 15).map((r) => html`<li><details><summary><b class="deux-lignes">${r.motif[0].toUpperCase() + r.motif.slice(1)}</b><small>${r.niveau === 'precis' ? 'Votre type exact' : 'Même modèle'}, publié le ${date(r.publie)}</small></summary><p>${r.motif[0].toUpperCase() + r.motif.slice(1)}</p>${r.risques && html`<p>Risque : ${r.risques}</p>`}${r.fabrique && html`<p>Voitures fabriquées du ${date(r.fabrique[0])} au ${date(r.fabrique[1])}.</p>`}${r.lien && html`<a href="${r.lien}" target="_blank" rel="noopener">Fiche officielle</a>`}</details></li>`)}</ul>${v.rappels.liste.length > 15 && html`<p class="aide">Et ${v.rappels.liste.length - 15} de plus. Ajoutez la mise en circulation et la ligne K de la carte grise pour ne garder que les vôtres.</p>`}<p class="aide">Appelez la marque avec le numéro de châssis : elle vous dit si le rappel a été fait. C’est gratuit.</p>` : html`<p>Aucun rappel trouvé le ${date(v.rappels.jour)} sur le site officiel RappelConso, qui couvre les rappels depuis 2021.</p>`) : html`<p>Recherche sur RappelConso, le site officiel de l’État.</p>`}<button type="button" class="btn sec" data-r>${v.rappels ? 'Chercher à nouveau' : 'Chercher les rappels'}</button>
    <h2>${ach ? 'Faut-il l’acheter ?' : 'Le bilan du dossier'}</h2>${b ? html`<div class="bilan ${AV[b.avis][0]}"><h3>${AV[b.avis][1]}</h3><p>${b.phrase}</p></div>${b.points_a_regler.length > 0 && html`<h3>À régler</h3><ul class="points">${b.points_a_regler.map((x) => html`<li><b>${x.quoi}</b><p>${x.pourquoi}</p><p>${x.action}</p></li>`)}</ul>`}${b.points_forts.length > 0 && html`<h3>Points forts</h3><ul>${b.points_forts.map((x) => html`<li>${x}</li>`)}</ul>`}${b.questions_vendeur.length > 0 && html`<h3>À demander au vendeur</h3><ul>${b.questions_vendeur.map((x) => html`<li>${x}</li>`)}</ul>`}${b.entretien_a_prevoir.length > 0 && html`<h3>Entretien à prévoir</h3><ul class="points">${b.entretien_a_prevoir.map((x) => html`<li><b>${x.quoi}</b><p>${x.quand}. ${x.pourquoi}</p></li>`)}</ul>`}<p class="aide">Fait le ${date(b.jour)}, d’après les papiers déposés. Une visite et un essai restent nécessaires.</p>` : html`<p>L’IA relit tout le dossier et vous dit ce qui va, ce qui manque et quoi faire.</p>`}<button type="button" class="btn sec" data-b>${b ? 'Refaire le bilan' : 'Faire le bilan'}</button>${reste('ia')}
    <h2>Papiers rangés</h2>${v.documents.length ? html`<ul class="docs">${v.documents.map((d) => html`<li><a href="/api/documents/${d.id}" target="_blank">${ico('papier')}<span><b>${d.lu ? GENRES[d.genre] : d.nom}</b><small>${[d.lu && d.nom, d.jour && date(d.jour), !d.lu && 'Pas encore lu'].filter(Boolean).join(', ')}</small></span></a>${!d.lu && infos.ia && html`<button type="button" class="lien" data-l="${d.id}">Lire</button>`}<button type="button" class="rond" data-x="${d.id}" aria-label="Supprimer">${ico('x')}</button></li>`)}</ul>` : html`<p>Rien pour l’instant.</p>`}<p class="aide">Vos papiers restent privés : l’acheteur voit le résultat des contrôles, jamais les originaux.</p>`);
  m.addEventListener('click', async (e) => {
    const t = (s) => e.target.closest(s); if (t('[data-a]')) ajouterPapier();
    try {
      if (t('[data-l]')) await lirePapier(t('[data-l]').dataset.l, v.id);
      if (t('[data-x]') && await confirmer('Supprimer ce papier ?', 'Les lignes de carnet qu’il a créées restent, mais sans justificatif.', 'Supprimer')) { await api('documents/' + t('[data-x]').dataset.x, { m: 'DELETE' }); await rendre(v.id); }
      if (t('[data-r]')) { const r = await patienter('Recherche des rappels', 'Lecture des fiches officielles de la marque.', () => api(`vehicules/${v.id}/rappels`, { m: 'POST' })); await rendre(v.id); mot(r.liste.length ? `${r.liste.length} rappel${r.liste.length > 1 ? 's' : ''} à regarder` : 'Aucun rappel trouvé'); }
      if (t('[data-b]')) { await patienter('Bilan du dossier', 'L’IA relit les papiers, le carnet et les contrôles. Comptez une minute.', async (evt) => { await flux(`vehicules/${v.id}/bilan`, {}, evt); await rendre(v.id); return true; }, { suite: () => va(`#v/${v.id}/papiers`) }); }
    } catch (x) { rate(x); }
  });
}

// ---------- carnet et dates ----------
const euroCarnet = (l) => l.reduce((t, c) => t + (c.montant || 0), 0);
function carnet() {
  const v = V, tot = euroCarnet(v.carnet);
  const form = (c = {}) => feuille(c.id ? 'Modifier la ligne' : 'Ajouter une ligne', html`<form><div class="grille">${champ('jour', 'Date', c.jour || auj(), { type: 'date', req: 1 })}${champ('km', 'Kilométrage', c.km ?? '', { im: 'numeric' })}</div>${champ('titre', 'Travaux', c.titre, { ph: 'Vidange et filtre à huile', req: 1, max: 120 })}<label>Détail<textarea name="detail" rows="3" maxlength="1500">${c.detail || ''}</textarea></label><div class="grille">${champ('qui', 'Fait par', c.qui, { ph: 'Garage, ou moi-même', max: 100 })}${champ('montant', 'Montant (€)', c.montant ?? '', { im: 'numeric' })}</div><p class="err" role="alert"></p><button class="btn">Enregistrer</button>${c.id && html`<button type="button" class="lien rouge" data-x>Supprimer la ligne</button>`}</form>`, (d) => {
    soumettre($('form', d), async (x) => { await api(`vehicules/${v.id}/carnet${c.id ? '/' + c.id : ''}`, { json: { ...x, genre: c.genre, document: c.document } }); await rendre(v.id); d.close(); });
    $('[data-x]', d)?.addEventListener('click', async () => { await api(`vehicules/${v.id}/carnet/${c.id}`, { m: 'DELETE' }).catch(rate); await rendre(v.id); d.close(); });
  });
  const m = ecran('Carnet d’entretien', `#v/${v.id}/dossier`, html`<div class="deux"><button type="button" class="btn" data-f>${ico('photo')} Une facture</button><button type="button" class="btn sec" data-n>À la main</button></div>
    ${v.carnet.length ? html`${tot > 0 && html`<p class="total">${eur(tot)} <small>notés au carnet</small></p>`}<ol class="carnet">${v.carnet.map((c) => html`<li class="${c.document ? 'vu' : ''}"><button type="button" data-c="${c.id}"><time>${date(c.jour, { day: 'numeric', month: 'short', year: 'numeric' })}</time><b>${c.titre}</b><small>${[c.km && nb(c.km) + ' km', c.qui, c.montant && eur(c.montant)].filter(Boolean).join(', ')}</small>${c.detail && html`<small>${c.detail}</small>`}${c.document && html`<em>Avec justificatif</em>`}</button></li>`)}</ol>` : html`<p class="vide">Photographiez vos factures, même anciennes : l’IA écrit la ligne avec la date, le kilométrage et les pièces. Un carnet complet se vend mieux.</p>`}`);
  $('[data-f]', m).addEventListener('click', ajouterPapier); $('[data-n]', m).addEventListener('click', () => form());
  $$('[data-c]', m).forEach((b) => b.addEventListener('click', () => form(v.carnet.find((c) => c.id === Number(b.dataset.c)))));
}
// Le temps qui reste, en grand.
function compteur(e, v) {
  const j = e.jour ? dans(e.jour) : null, [n, u] = j !== null ? (j < 0 ? [-j, 'jours de retard'] : j < 60 ? [j, j > 1 ? 'jours' : 'jour'] : [Math.round(j / 30.4), 'mois']) : v.km ? [nb(Math.abs(e.km - v.km)), e.km < v.km ? 'km en trop' : 'km'] : [nb(e.km), 'km'];
  return html`<span class="gd"><b ${String(n).length > 3 ? brut('style="font-size:22px"') : ''}>${n}</b>${u}</span>`;
}
function dates() {
  const v = V, m = ecran('Dates à ne pas manquer', `#v/${v.id}/dossier`, html`${v.echeances.length ? html`<ul class="ech">${v.echeances.map((e) => html`<li class="${e.etat}">${compteur(e, v)}<div><b>${e.titre}</b><p>${[e.jour && date(e.jour), e.texte].filter(Boolean).join('. ')}</p></div>${e.id && html`<button type="button" class="rond" data-x="${e.id}" aria-label="Supprimer">${ico('x')}</button>`}</li>`)}</ul>` : html`<p class="vide">Le contrôle technique se calcule tout seul dès que son procès-verbal est lu.</p>`}
    <h2>Ajouter une date</h2><form>${champ('titre', 'Quoi', '', { ph: 'Vidange, assurance, pneus hiver', req: 1, max: 80 })}<div class="grille">${champ('jour', 'Le', '', { type: 'date' })}${champ('km', 'Ou à (km)', '', { im: 'numeric' })}</div><p class="err" role="alert"></p><button class="btn">Ajouter</button></form><p class="aide">${infos.email ? `${moi.alertes ? 'Vous serez prévenu par e-mail' : 'Les e-mails sont coupés dans Compte'}. Les nouveaux rappels du constructeur sont aussi surveillés chaque mois.` : 'Les dates proches s’affichent sur la fiche de la voiture. Les alertes par e-mail arrivent bientôt.'}</p>`);
  soumettre($('form', m), async (x) => { await api(`vehicules/${v.id}/dates`, { json: x }); await rendre(v.id); });
  $$('[data-x]', m).forEach((b) => b.addEventListener('click', async () => { b.closest('li').classList.add('part'); await api(`vehicules/${v.id}/dates/${b.dataset.x}`, { m: 'DELETE' }).catch(rate); rendre(v.id).catch(rate); }));
}

// ---------- photos ----------
function photos() {
  const v = V, faites = v.photos.map((p) => p.angle), m = ecran('Photos', `#v/${v.id}/dossier`, html`<button type="button" class="btn" data-s>${ico('photo')} ${faites.length ? 'Continuer la séance' : 'Commencer la séance'}</button><p class="aide centre">Le téléphone vous dit où vous placer. Le fond de studio se pose tout seul sur les vues extérieures.</p>
    ${v.photos.length > 0 && html`<div class="galerie">${v.photos.map((p) => html`<button type="button" data-p="${p.id}"><img decoding="sync" src="/api/photos/${p.id}/${p.studio ? 'studio' : 'orig'}?v=${p.v}" alt="${VUES[p.angle]}"><span>${VUES[p.angle]}${!p.publique && ', privée'}</span></button>`)}</div>`}
    <div class="deux"><button type="button" class="btn sec" data-d="defaut">Montrer un défaut</button><button type="button" class="btn sec" data-d="autre">Autre photo</button></div>`);
  const fin = () => rendre(v.id).catch(rate);
  m.addEventListener('click', (e) => { const p = e.target.closest('[data-p]'), d = e.target.closest('[data-d]'); if (e.target.closest('[data-s]')) seance(v.id, faites, fin); if (d) seance(v.id, faites, fin, d.dataset.d); if (p) detail(v.photos.find((x) => x.id === Number(p.dataset.p)), fin); });
}

// ---------- visite d'achat ----------
const VISITE = [
  ['Avant de vous déplacer', [['prix', 'Le prix est proche des autres annonces', 'Très en dessous du marché, sans raison claire : passez votre chemin.'], ['identite', 'Le nom du vendeur est celui de la carte grise', 'Sinon, demandez pourquoi, et une procuration.'], ['froid', 'Le moteur sera froid à votre arrivée', 'Un moteur déjà chaud cache un démarrage difficile ou une fumée.']]],
  ['Autour de la voiture', [['chassis', 'Le numéro de châssis est le même partout', 'Pare-brise, porte ou coffre, et carte grise ligne E.'], ['ecarts', 'Les écarts entre portes, capot et ailes sont réguliers', 'Un écart différent d’un côté trahit un choc.'], ['peinture', 'La teinte est la même de près et de biais', 'Regardez aussi les joints : des traces de peinture indiquent une reprise.'], ['pneus', 'Les pneus sont usés de façon égale', 'Une usure d’un seul côté : géométrie ou suspension.'], ['rouille', 'Pas de rouille au bas de caisse ni dessous', 'Une rouille de surface se traite, un trou se refuse.'], ['fuites', 'Aucune tache sous la voiture', 'Demandez à la déplacer pour voir le sol.']]],
  ['Moteur et habitacle', [['huile', 'Le niveau d’huile est bon et l’huile n’est pas laiteuse', 'Une mayonnaise claire sous le bouchon peut trahir un joint de culasse.'], ['liquide', 'Le liquide de refroidissement est propre', 'Ouvrez seulement moteur froid.'], ['voyants', 'Au contact, les voyants s’allument puis s’éteignent', 'Un voyant qui ne s’allume jamais peut avoir été débranché.'], ['fumee', 'Pas de fumée bleue ou blanche épaisse au démarrage', 'Bleue : huile. Blanche et tenace : liquide de refroidissement.'], ['usure', 'Volant, pédales et siège collent au kilométrage', 'Un volant lisse à 60 000 km pose question.'], ['equip', 'Clim, vitres, feux et écran marchent', 'Essayez tout, un par un.']]],
  ['À l’essai, 20 minutes', [['direction', 'Elle roule droit, volant lâché un instant sur route plate', 'Sans quitter la route des yeux.'], ['freins', 'Elle freine droit, sans vibrer', 'Des vibrations : disques voilés.'], ['boite', 'Les vitesses passent sans craquer ni patiner', 'En côte, si le régime monte sans accélérer : embrayage usé.'], ['bruits', 'Pas de claquement en braquant à fond', 'Un clac-clac en tournant : cardan.'], ['temperature', 'La température reste stable', 'Elle ne doit pas monter dans un bouchon.']]],
  ['Avant de payer', [['papiers', 'Contrôle technique de moins de 6 mois en main', 'Et le certificat de situation de moins de 15 jours.'], ['factures', 'Les factures collent au carnet', 'Photographiez-les dans l’application pour les comparer.'], ['cles', 'Deux clés et le code sont fournis', 'Refaire une clé coûte souvent plusieurs centaines d’euros.'], ['paiement', 'Paiement par virement ou chèque de banque vérifié', 'Appelez la banque avec un numéro trouvé vous-même, jamais celui du chèque. Pas d’acompte à distance.']]],
];
const NB_VISITE = VISITE.flatMap((s) => s[1]).length;
function visite() {
  const v = V, pts = { ...((v.visite || {}).points || {}) }, tous = VISITE.flatMap((s) => s[1]); let att;
  const m = ecran('Visite guidée', `#v/${v.id}/dossier`, html`<p class="avance" role="status"></p>${VISITE.map(([t, l]) => html`<h2>${t}</h2><ul class="visite">${l.map(([k, q, a]) => html`<li data-k="${k}"><div><b>${q}</b><p>${a}</p></div><div class="ouinon" role="group" aria-label="${q}"><button type="button" data-r="ok">Oui</button><button type="button" data-r="non">Non</button></div></li>`)}</ul>`)}<label>Vos notes<textarea rows="4" maxlength="2000">${(v.visite || {}).note || ''}</textarea></label><a class="btn sec" href="#v/${v.id}/son">${ico('son')} Écouter le moteur</a>`);
  const peindre = () => { $$('[data-k]', m).forEach((l) => $$('[data-r]', l).forEach((b) => b.setAttribute('aria-pressed', pts[l.dataset.k] === b.dataset.r))); const non = tous.filter(([k]) => pts[k] === 'non'), n = Object.keys(pts).length; $('.avance', m).innerHTML = html`<b>${n} sur ${tous.length}</b> ${non.length ? `${non.length} point${non.length > 1 ? 's' : ''} contre la voiture : faites-les expliquer ou baisser le prix.` : n ? 'Rien contre elle pour l’instant.' : 'Répondez devant la voiture, ça s’enregistre tout seul.'}`; };
  const garder = () => { v.visite = { points: { ...pts }, note: $('textarea', m).value, jour: auj() }; clearTimeout(att); att = setTimeout(() => api(`vehicules/${v.id}/visite`, { m: 'PUT', json: { points: pts, note: $('textarea', m).value } }).catch(rate), 500); };
  m.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (!b) return; const k = b.closest('[data-k]').dataset.k; if (pts[k] === b.dataset.r) delete pts[k]; else pts[k] = b.dataset.r; peindre(); garder(); }); $('textarea', m).addEventListener('input', garder); peindre();
}

// ---------- demandes à l'IA ----------
const lancer = async (chemin, o, titre, note, image) => {
  const vid = V.id, r = await patienter(titre, note, async (evt) => { const x = await flux(chemin, o, evt); await Promise.all([api('travaux/' + x.id).then((y) => { trav[x.id] = y; }), majMoi(), lire(vid)]); return x; }, { image, suite: (x) => va('#t/' + x.id) });
  if (r) va('#t/' + r.id, { remplace: /^#v\/\d+\/(voyant|devis|reparer|pieces|garages|son)$/.test(location.hash) });
};
async function envoyerPhoto(quoi, note = '') {
  const u = `vehicules/${V.id}/`;
  if (quoi === 'voyant') { const f = await choisir('image/*', true); if (!f) return; const { blob } = await alleger(f, 1800); return lancer(u + 'voyant', { corps: blob }, 'Lecture du tableau de bord', 'Voyant rouge, fumée ou odeur d’essence ? Arrêtez-vous et coupez le moteur sans attendre.', blob); }
  const f = await deposer(); if (f) return lancer(`${u}devis?note=${encodeURIComponent(note)}`, { corps: f.corps }, 'Vérification du devis', 'Chaque ligne est lue, puis comparée aux prix actuels. Comptez une à deux minutes.', f.corps.type.startsWith('image/') ? f.corps : null);
}
function demande(quoi) {
  const v = V, D = {
    voyant: { t: 'Voyant allumé', p: 'Photographiez le tableau de bord, moteur allumé si c’est possible sans danger.', b: 'Prendre la photo', k: 'ia' },
    devis: { t: 'Vérifier un devis', p: 'Photo ou PDF du devis, avant de signer. Chaque ligne est comparée aux prix actuels et à votre carnet.', b: 'Choisir le devis', k: 'pieces' },
    reparer: { t: 'Réparer moi-même', l: 'Que voulez-vous faire ?', ph: 'Changer les balais d’essuie-glace, remplacer la batterie…', b: 'Préparer les étapes', k: 'ia' },
    pieces: { t: 'Trouver une pièce', l: 'Quelle pièce ?', ph: 'Plaquettes de frein avant', b: 'Chercher la référence et les prix', k: 'pieces' },
    garages: { t: 'Trouver un garage', l: 'Pour quoi faire ?', ph: 'Bruit à l’avant droit en tournant', b: 'Chercher', k: 'pieces' },
  }[quoi];
  const m = ecran(D.t, `#v/${v.id}`, html`${sansIA()}<form>${D.p && html`<p>${D.p}</p>`}${quoi === 'voyant' && html`<div class="stop">${ico('alerte')}<p><b>Voyant rouge, fumée ou odeur d’essence ?</b> Arrêtez-vous en sécurité et coupez le moteur avant de lire la suite.</p></div>`}${quoi === 'devis' && champ('note', 'Une précision ?', '', { ph: 'Facultatif : ce que vous a dit le garage', max: 600 })}${D.l && html`<label>${D.l}<textarea name="demande" rows="3" required maxlength="1500" placeholder="${D.ph}"></textarea></label>`}${quoi === 'garages' && champ('ville', 'Votre ville', moi.ville, { req: 1, ac: 'address-level2', max: 80 })}${quoi === 'pieces' && !v.vin && html`<p class="info">Ajoutez la carte grise : avec le numéro de châssis, la référence est bien plus sûre.</p>`}<p class="err" role="alert"></p><button class="btn" ${infos.ia ? '' : 'disabled'}>${D.b}</button></form>${reste(D.k)}`);
  soumettre($('form', m), async (x) => {
    const u = `vehicules/${v.id}/`;
    if (quoi === 'voyant' || quoi === 'devis') await envoyerPhoto(quoi, x.note);
    if (quoi === 'reparer') await lancer(u + 'reparation', { json: x }, 'Préparation des étapes', 'Outils, pièces, sécurité, puis chaque geste. Comptez une à deux minutes.');
    if (quoi === 'pieces') await lancer(u + 'pieces', { json: x }, 'Recherche de la pièce', 'Référence d’origine, équivalences, puis prix chez plusieurs vendeurs. Comptez une à deux minutes.');
    if (quoi === 'garages') await lancer(u + 'garages', { json: x }, 'Recherche de garages', 'Autour de chez vous, selon votre besoin.');
  });
}
function son() {
  const v = V, e = /lectrique/i.test(v.energie || ''), m = ecran('Écouter le moteur', `#v/${v.id}`, html`<form><p>Deux enregistrements : au ralenti, puis à 2 500 tours. Le son est mesuré sur votre téléphone et n’en sort pas.</p><div class="grille">${liste('moteur', 'Le moteur est', 'chaud', [['chaud', 'Chaud'], ['froid', 'Froid']])}${liste('lieu', 'Vous êtes', 'dehors', [['dehors', 'Dehors, au calme'], ['dehors avec du bruit autour', 'Dehors, avec du bruit'], ['dans un garage ouvert', 'Dans un garage ouvert']])}${!e && liste('cylindres', 'Cylindres', v.cylindres, [['', 'Je ne sais pas'], 2, 3, 4, 5, 6, 8, 10, 12])}</div><label>Ce que vous entendez<textarea name="plainte" rows="2" maxlength="600" placeholder="Un tic-tic qui accélère avec le moteur"></textarea></label><p class="err" role="alert"></p><button class="btn">${ico('son')} Commencer l’écoute</button></form>${infos.ia ? reste('ia') : sansIA()}<p class="aide">L’écoute donne des pistes. Elle ne remplace pas un mécanicien, et ne voit ni les freins ni la direction.</p>`);
  soumettre($('form', m), async (x) => {
    if ((x.cylindres || '') !== String(v.cylindres ?? '') && x.cylindres) await api('vehicules/' + v.id, { m: 'PATCH', json: { cylindres: x.cylindres } });
    const mes = await ecouter({ cylindres: Number(x.cylindres) || null, electrique: e }); if (!mes) return;
    if (!infos.ia) return feuille('Mesures de l’écoute', html`${mesures(mes)}<p class="aide">L’explication par l’IA viendra dès qu’elle sera branchée.</p>`);
    await lancer(`vehicules/${v.id}/son`, { json: { ...x, mesures: mes } }, 'Analyse du son', 'L’IA lit le spectre et les mesures. Comptez une minute.');
  });
}
const mesures = (l) => l.map((x) => html`<h3>${x.phase === 'ralenti' ? 'Au ralenti' : 'À 2 500 tours'}</h3>${x.image && html`<img class="spectre" src="${x.image}" alt="Spectre du son : le temps de gauche à droite, du grave en bas à l’aigu en haut">`}<dl class="mes">${[['Régime mesuré', x.regime_estime ? `${nb(x.regime_estime)} tr/min (${{ faible: 'peu sûr', moyenne: 'assez sûr', bonne: 'sûr' }[x.regime_confiance]})` : 'non mesurable'], ['Instabilité', x.instabilite_pct != null && `${nb(x.instabilite_pct)} %`], ['Netteté des chocs', x.chocs != null && `${nb(x.chocs)}${x.chocs > 6 ? ', chocs nets' : ', pas de choc net'}`], ['Sifflements', x.sifflements.length ? x.sifflements.map((s) => `${nb(s.hz)} Hz`).join(', ') : 'aucun'], ['Prise de son', x.saturation_pct > 0.5 ? 'saturée, éloignez le téléphone' : x.niveau_db < -50 ? 'trop faible, rapprochez-vous' : 'bonne']].filter((k) => k[1]).map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>`);

// ---------- résultats de l'IA ----------
const ul = (t, l) => l && l.length > 0 && html`<h2>${t}</h2><ul>${l.map((x) => html`<li>${x}</li>`)}</ul>`;
const R = {
  voyant: (r) => { const n = { arret_immediat: ['alerte', 'Arrêtez-vous maintenant'], jusqu_au_garage: ['attention', 'Roulez doucement jusqu’au garage'], oui: ['ok', 'Vous pouvez rouler'], inconnu: ['attention', 'Pas assez sûr pour rouler tranquille'] }[r.rouler]; return html`<div class="bilan ${n[0]}"><h2>${n[1]}</h2><p>${r.phrase}</p></div>${ul('À faire', r.a_faire)}${r.voyants.length > 0 && html`<h2>Ce qui est allumé</h2><ul class="points">${r.voyants.map((x) => html`<li><b>${x.nom} (${x.couleur})</b><p>${x.signifie}</p></li>`)}</ul>`}${ul('Causes possibles', r.causes)}${r.cout && html`<p><b>Coût :</b> ${r.cout}</p>`}`; },
  devis: (r) => { const n = { correct: ['ok', 'Devis correct'], a_negocier: ['attention', 'À négocier'], trop_cher: ['alerte', 'Trop cher'], a_clarifier: ['attention', 'À faire préciser'] }[r.verdict], A = { justifie: ['ok', 'Justifié'], a_discuter: ['attention', 'À discuter'], inutile: ['alerte', 'Pas nécessaire'], cher: ['alerte', 'Cher'], inconnu: ['manque', 'Sans repère'] }; return html`<div class="bilan ${n[0]}"><h2>${n[1]}</h2><p>${r.phrase}</p>${r.total_euros != null && html`<p class="total">${eur(r.total_euros)}</p>`}${r.economie_possible && html`<p><b>À gagner :</b> ${r.economie_possible}</p>`}</div>${ul('À ne pas repousser', r.urgent)}<h2>Ligne par ligne</h2><ul class="lignes">${r.lignes.map((l) => html`<li class="${A[l.avis][0]}"><div><b>${l.quoi}</b>${l.prix_euros != null && html`<b>${eur(l.prix_euros)}</b>`}</div><em>${A[l.avis][1]}</em><p>${l.pourquoi}</p>${l.repere_prix && html`<small>Repère : ${l.repere_prix}</small>`}</li>`)}</ul>${ul('À dire au garage', r.a_dire_au_garage)}${ul('Il manque sur le devis', r.manque_au_devis)}`; },
  son: (r, d) => { const n = { rien_anormal: 'ok', a_surveiller: 'attention', anomalie_probable: 'alerte', inexploitable: 'manque' }[r.etat]; return html`<div class="bilan ${n}"><h2>${ETATS[r.etat]}</h2><p>${r.resume}</p><p><b>Confiance :</b> ${r.confiance}. <b>Rouler :</b> ${{ oui: 'oui', avec_prudence: 'avec prudence', non: 'non, faites-la examiner', inconnu: 'le son ne permet pas de le dire' }[r.peut_rouler]}.</p></div>${r.pistes.length > 0 && html`<h2>Pistes</h2><ul class="points">${r.pistes.map((x) => html`<li><b>${x.piece}</b><em>${{ possible: 'Possible', probable: 'Probable', tres_probable: 'Très probable' }[x.chance]}, ${{ peut_attendre: 'peut attendre', bientot: 'à voir bientôt', tout_de_suite: 'à voir tout de suite' }[x.urgence]}</em><p>${x.indices}</p><p><b>Pour vérifier :</b> ${x.verification}</p></li>`)}</ul>`}${r.evolution && html`<h2>Depuis la dernière fois</h2><p>${r.evolution}</p>`}${ul('Ce que montre le son', r.ce_que_montre_le_son)}${r.a_refaire && html`<p class="info">${r.a_refaire}</p>`}<details class="pli"><summary>Mesures détaillées</summary>${mesures(d.mesures)}</details>`; },
  reparation: (r, d, id) => { const f = new Set(r.faites || []); return html`<div class="bilan ${{ oui: 'ok', avec_experience: 'attention', professionnel: 'alerte' }[r.faisable]}"><h2>${{ oui: 'Vous pouvez le faire', avec_experience: 'Faisable si vous bricolez déjà', professionnel: 'À confier à un professionnel' }[r.faisable]}</h2>${r.pourquoi_pro && html`<p>${r.pourquoi_pro}</p>`}<p>Difficulté ${r.difficulte} sur 5, ${r.duree}.${r.economie ? ` Économie : ${r.economie}.` : ''}</p></div>${ul('Sécurité', r.securite)}${ul('À vérifier avant', r.a_verifier_avant)}${ul('Outils', r.outils)}${r.pieces.length > 0 && html`<h2>Pièces</h2><ul class="points">${r.pieces.map((x) => html`<li><b>${x.nom}, ${x.quantite}</b>${x.precision && html`<p>${x.precision}</p>`}</li>`)}</ul>`}${r.etapes.length > 0 && html`<h2>Étapes</h2><ol class="etapes">${r.etapes.map((e, i) => html`<li><label><input type="checkbox" data-e="${i}" ${f.has(i) ? 'checked' : ''}><span><b>${e.titre}</b><p>${e.geste}</p>${e.attention && html`<p class="att">${e.attention}</p>`}<p class="ver"><b>C’est bon si :</b> ${e.controle}</p></span></label></li>`)}</ol>`}${r.essai_final && r.etapes.length > 0 && html`<h2>Avant de reprendre la route</h2><p>${r.essai_final}</p>`}${ul('Arrêtez et appelez un garage si', r.arreter_si)}${r.dechets && html`<p class="aide">${r.dechets}</p>`}`; },
  pieces: (r) => html`<div class="bilan ${r.compatible === 'confirme' ? 'ok' : 'attention'}"><h2>${r.piece}</h2><p>${r.explication}</p><p><b>${r.compatible === 'confirme' ? 'Compatible avec votre voiture.' : 'Compatibilité à confirmer avant d’acheter.'}</b> ${r.comment_confirmer}</p></div>${r.reference_origine && html`<p class="ref"><small>Référence d’origine</small><b>${r.reference_origine}</b>${r.source_reference && html`<small>Trouvée sur : ${r.source_reference}</small>`}</p>`}<h2>Meilleurs prix trouvés</h2>${r.offres.length ? html`<ul class="offres">${r.offres.map((o) => html`<li><a href="${o.url}" target="_blank" rel="noopener nofollow"><span><b>${o.vendeur}</b><small>${o.article}, réf. ${o.reference}</small><small>${[o.etat === 'neuf' ? 'Neuf' : o.etat === 'occasion' ? 'Occasion' : 'Reconditionné', o.livraison && 'livraison ' + o.livraison].filter(Boolean).join(', ')}</small></span><strong>${o.prix_euros != null ? eur(o.prix_euros) : 'Voir le prix'}</strong></a></li>`)}</ul><p class="aide">Prix lus au moment de la recherche. Vérifiez-les, avec la livraison, sur le site du vendeur.</p>` : html`<p>Aucune offre sûre trouvée. Demandez la pièce en concession avec le numéro de châssis.</p>`}${r.equivalences.length > 0 && html`<h2>Équivalences</h2><ul class="points">${r.equivalences.map((x) => html`<li><b>${x.marque} ${x.reference}</b><p>${x.avis}</p></li>`)}</ul>`}<h2>Conseil</h2><p>${r.conseil}</p>${ul('À changer en même temps', r.a_changer_avec)}`,
  garages: (r) => html`<p class="chapo">${r.conseil}</p>${r.fourchette_prix && html`<p><b>Prix habituel :</b> ${r.fourchette_prix}</p>`}${r.garages.length ? html`<ul class="points gar">${r.garages.map((g) => html`<li><b>${g.nom}</b>${g.partenaire && html`<em>Partenaire Cohesif Auto</em>`}<p>${g.adresse}</p><p>${[g.specialite, g.avis].filter(Boolean).join(', ')}</p><p>${g.pourquoi}</p><div class="deux">${g.telephone && html`<a class="btn sec" href="tel:${g.telephone.replace(/[^\d+]/g, '')}">Appeler</a>`}${g.url && html`<a class="btn sec" href="${g.url}" target="_blank" rel="noopener nofollow">Voir</a>`}</div></li>`)}</ul>` : html`<p>Aucun garage confirmé près de cette ville. Essayez avec la grande ville la plus proche.</p>`}${ul('À demander avant de laisser la voiture', r.questions)}`,
};
function travail(id) {
  const t = trav[id], m = ecran(t.genre === 'reparation' || t.genre === 'garages' ? t.titre : { voyant: 'Voyant', devis: 'Devis', son: 'Écoute du moteur', pieces: 'Pièce' }[t.genre], '#', html`${R[t.genre](t.resultat, t.demande, id)}<div class="suite">${t.genre === 'reparation' && html`<a class="btn sec" href="#v/${t.vehicule}/pieces">Trouver les pièces</a>`}${['voyant', 'devis', 'son'].includes(t.genre) && html`<a class="btn sec" href="#v/${t.vehicule}/garages">Trouver un garage</a>`}<a class="btn sec" href="#v/${t.vehicule}/mecano">Poser une question</a></div><p class="aide">Réponse d’une IA, faite le ${date(t.cree)}. Elle peut se tromper : pour la sécurité, faites confirmer par un professionnel.</p><button type="button" class="lien rouge" data-x>Supprimer</button>`);
  $('[data-x]', m).addEventListener('click', async () => { await api('travaux/' + id, { m: 'DELETE' }).catch(rate); await lire(t.vehicule).catch(() => {}); retour('#'); });
  m.addEventListener('change', (e) => { if (e.target.dataset.e) { t.resultat.faites = $$('[data-e]:checked', m).map((c) => Number(c.dataset.e)); navigator.vibrate?.(8); api('travaux/' + id, { m: 'PATCH', json: { faites: t.resultat.faites } }).catch(rate); } });
}

// ---------- mécano ----------
function mecano() {
  const v = V, h = mem.d[v.id] || [], bulle = (r, t) => html`<div class="msg ${r}">${r === 'user' ? html`<p>${t}</p>` : riche(t)}</div>`; let ph = null;
  const m = ecran('Mécano', null, html`<div class="fil">${h.length ? h.map((x) => bulle(x.role, x.texte)) : html`<div class="intro"><p class="chapo">Que se passe-t-il avec votre ${nomV(v)} ? Je connais déjà sa fiche et son carnet.</p>${sansIA()}<div class="puces">${['Quel entretien prévoir maintenant ?', 'Elle démarre mal le matin', 'Quelle pression pour les pneus ?', 'Combien coûte une vidange ?'].map((q) => html`<button type="button" data-q>${q}</button>`)}</div></div>`}</div><form class="saisie"><button type="button" class="rond" data-p aria-label="Joindre une photo">${ico('photo')}</button><textarea name="q" rows="1" maxlength="4000" placeholder="Votre question" aria-label="Votre question"></textarea><button class="rond plein" aria-label="Envoyer">${ico('envoi')}</button></form>${h.length > 0 && html`<button type="button" class="lien" data-o>Effacer la discussion</button>`}`, 'mecano');
  const fil = $('.fil', m), f = $('.saisie', m), z = $('textarea', f); m.classList.add('discute');
  const poser = async (q) => {
    if (!q && !ph) return; if ($('.msg.vif', fil)) return; app.firstElementChild.dataset.sale = 1; $('.intro', fil)?.remove(); const image = ph; ph = null; $('[data-p]', f).classList.remove('on');
    fil.insertAdjacentHTML('beforeend', bulle('user', (image ? '[Photo jointe] ' : '') + (q || 'Que voyez-vous sur cette photo ?')) + '<div class="msg assistant vif"><p class="cherche">Le mécano réfléchit</p></div>'); z.value = ''; z.style.height = ''; const b = fil.lastElementChild; b.scrollIntoView({ block: 'center' }); let t = '';
    try { await flux(`vehicules/${v.id}/discussion`, { json: { question: q, photo: image } }, (e) => { if (e.t === 'texte') { t += e.d; b.innerHTML = riche(t); if (innerHeight + scrollY > document.body.scrollHeight - 160) scrollTo(0, document.body.scrollHeight); } if (e.t === 'etat' && !t) $('.cherche', b).textContent = e.d; }); await Promise.all([majMoi(), lireFil(v.id)]); } catch (e) { if (!t) b.remove(); z.value = q; rate(e); } finally { b.classList.remove('vif'); }
  };
  f.addEventListener('submit', (e) => { e.preventDefault(); poser(z.value.trim()); });
  z.addEventListener('input', () => { z.style.height = 'auto'; z.style.height = Math.min(z.scrollHeight, 160) + 'px'; }); z.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches) { e.preventDefault(); f.requestSubmit(); } });
  m.addEventListener('click', async (e) => { if (e.target.closest('[data-q]')) poser(e.target.textContent); if (e.target.closest('[data-p]')) { const x = await choisir('image/*'); if (x) try { ph = (await alleger(x, 1600, 0.82)).toile.toDataURL('image/jpeg', 0.82); $('[data-p]', f).classList.add('on'); mot('Photo jointe à votre question'); z.focus(); } catch (y) { rate(y); } } if (e.target.closest('[data-o]')) { await api(`vehicules/${v.id}/discussion`, { m: 'DELETE' }).catch(rate); await lireFil(v.id); redessiner(); } });
}

// ---------- passeport et vente ----------
function passeport() {
  const v = V, manque = [[!v.photos.length, 'des photos', 'photos'], [!v.carnet.length, 'des lignes de carnet', 'carnet'], [!v.documents.length, 'des papiers', 'papiers'], [!v.km || !v.mise_circ, 'le kilométrage et la mise en circulation', 'fiche']].filter((x) => x[0]);
  const m = ecran('Passeport', `#v/${v.id}/dossier`, html`<div class="carton"><h2>${nomV(v)}</h2>${auto(moi.vehicules.find((x) => x.id === v.id) || {})}${segments(v.controles)}<small>${v.controles.filter((c) => c.etat === 'ok').length} points vérifiés, ${v.carnet.length} intervention${v.carnet.length > 1 ? 's' : ''}, ${v.photos.filter((p) => p.publique).length} photo${v.photos.length > 1 ? 's' : ''}</small></div>
    <p>Photos, carnet et contrôles réunis sur une page à envoyer ou à imprimer. Vos papiers, votre nom et votre plaque n’y sont pas écrits. Les problèmes trouvés y figurent : c’est ce qui rend le reste crédible.</p>
    ${manque.length > 0 && html`<p class="info">Pour convaincre, ajoutez ${manque.map(([, t, l], i) => html`${i ? (i === manque.length - 1 ? ' et ' : ', ') : ''}<a href="#v/${v.id}/${l}">${t}</a>`)}.</p>`}
    ${v.lien ? html`<a class="btn" href="${v.lien}" target="_blank">Ouvrir et imprimer</a><button type="button" class="btn sec" data-p>Envoyer à un acheteur</button><button type="button" class="lien rouge" data-f>Fermer le passeport</button>` : html`<button type="button" class="btn" data-c>Créer le passeport</button><p class="aide">Seules les personnes qui ont le lien peuvent l’ouvrir. Vous le fermez quand vous voulez.</p>`}`);
  poserAutos(m); m.addEventListener('click', async (e) => {
    try {
      if (e.target.closest('[data-c]')) { await api(`vehicules/${v.id}/partage`, { m: 'POST' }); await rendre(v.id); }
      if (e.target.closest('[data-f]') && await confirmer('Fermer le passeport ?', 'Le lien et les QR codes déjà imprimés ne marcheront plus.', 'Fermer')) { await api(`vehicules/${v.id}/partage`, { m: 'DELETE' }); await rendre(v.id); }
      if (e.target.closest('[data-p]')) { const o = { title: `${nomV(v)} : passeport`, text: `Le passeport de ma ${nomV(v)} : photos, carnet et contrôles.`, url: v.lien }; if (navigator.share) await navigator.share(o).catch(() => {}); else { await navigator.clipboard.writeText(v.lien); mot('Lien copié'); } }
    } catch (x) { rate(x); }
  });
}
function vendre() {
  const v = V, pub = v.photos.filter((p) => p.publique).length, faire = [[v.marque && v.modele && v.km, 'Marque, modèle et kilométrage', 'fiche'], [pub >= 4, `4 photos au moins (${pub} pour l’instant)`, 'photos']];
  if (v.vente) { const m = ecran('Vendre', `#v/${v.id}/dossier`, html`<div class="bilan ok"><h2>Votre demande est chez Cohesif Auto</h2><p>Envoyée le ${date(v.vente.jour)}, à ${eur(v.vente.prix)}. Nous relisons le dossier et vous appelons avant toute mise en ligne sur le site.</p></div><a class="btn" href="${v.lien}" target="_blank">Voir ce que voit l’acheteur</a><button type="button" class="btn sec" data-r>Retirer de la vente</button><p class="aide">Si l’annonce est déjà en ligne sur le site, appelez-nous aussi au <a href="tel:+33756855727">07 56 85 57 27</a>.</p>`); $('[data-r]', m).addEventListener('click', async () => { await api(`vehicules/${v.id}/vente`, { m: 'DELETE' }).catch(rate); rendre(v.id).catch(rate); }); return; }
  const m = ecran('Vendre avec Cohesif Auto', `#v/${v.id}/dossier`, html`<p class="chapo">Vous préparez le dossier ici. Nous le relisons, nous vous appelons, puis la voiture est présentée sur cohesifauto.fr.</p><ul class="ctl">${faire.map(([ok, t, l]) => html`<li class="${ok ? 'ok' : 'manque'}">${ico(ok ? 'ok' : 'manque')}<div><b>${t}</b>${!ok && html`<a href="#v/${v.id}/${l}">Compléter</a>`}</div></li>`)}</ul>
    <form>${champ('prix', 'Votre prix (€)', v.prix, { im: 'numeric', req: 1 })}<div class="grille">${champ('nom', 'Votre nom', '', { req: 1, ac: 'name', max: 100 })}${champ('telephone', 'Votre téléphone', moi.telephone, { type: 'tel', im: 'tel', req: 1, ac: 'tel', max: 30 })}</div>${champ('ville', 'Ville où la voir', moi.ville, { req: 1, max: 80 })}<label class="case"><input type="checkbox" name="accord" required> <span>J’envoie ces informations et le passeport à Cohesif Auto pour qu’il me rappelle.</span></label><p class="err" role="alert"></p><button class="btn" ${faire.every((x) => x[0]) ? '' : 'disabled'}>Envoyer à Cohesif Auto</button></form>`);
  soumettre($('form', m), async (x) => { await api(`vehicules/${v.id}/vente`, { json: { ...x, accord: x.accord === 'on' } }); await rendre(v.id); scrollTo(0, 0); });
}

// ---------- garage solidaire, compte, offres ----------
function solidaire() {
  const m = ecran('Garage solidaire', '#', html`<div class="carton coeur">${ico('coeur')}<h2>Des réparations à 0 € pour ceux qui en ont besoin</h2><small>Bientôt disponible</small></div><p>Une voiture en panne, c’est parfois un travail perdu. Le garage solidaire réunira des garages partenaires qui donnent des heures d’atelier. Les conditions et les villes seront annoncées à l’ouverture.</p><h2>Être prévenu</h2><form>${champ('nom', 'Votre nom', '', { req: 1, ac: 'name', max: 100 })}<div class="grille">${champ('telephone', 'Votre téléphone', moi.telephone, { type: 'tel', im: 'tel', req: 1, ac: 'tel', max: 30 })}${champ('ville', 'Votre ville', moi.ville, { req: 1, max: 80 })}</div>${liste('quoi', 'Je suis', 'solidaire', [['solidaire', 'Un automobiliste'], ['garage', 'Un garage qui veut participer']])}<p class="err" role="alert"></p><button class="btn">Me prévenir</button></form>`);
  soumettre($('form', m), async (x, f) => { await api('demande', { json: x }); f.outerHTML = html`<p class="oui" role="status">C’est noté. Nous vous appelons à l’ouverture.</p>`; });
}
const jauge = (t, c) => html`<div class="jauge"><span>${t}</span><b>${c.n} sur ${c.max}</b><progress max="${c.max}" value="${c.n}"></progress></div>`;
function compte() {
  const c = moi.conso, m = ecran('Compte', null, html`<h2>Offre ${moi.offre.nom}</h2>${jauge('Questions au mécano et papiers lus', c.ia)}${jauge('Devis, pièces et garages', c.pieces)}${jauge('Photos', c.photos)}<div class="deux"><a class="btn sec" href="#offres">Voir les offres</a>${moi.abonne && html`<button type="button" class="btn sec" data-g>Gérer ou résilier</button>`}</div>${moi.finLe && html`<p class="info">Votre abonnement s’arrête le ${date(moi.finLe)}.</p>`}
    <h2>Vous</h2><form>${champ('prenom', 'Prénom', moi.prenom, { ac: 'given-name', max: 60 })}<div class="grille">${champ('telephone', 'Téléphone', moi.telephone, { type: 'tel', im: 'tel', ac: 'tel', max: 30 })}${champ('ville', 'Ville', moi.ville, { max: 80 })}</div><label class="case"><input type="checkbox" name="alertes" ${moi.alertes ? 'checked' : ''}> <span>Me prévenir par e-mail des dates et des nouveaux rappels</span></label><p class="err" role="alert"></p><button class="btn">Enregistrer</button></form>
    <h2>Vos données</h2><p>Compte ${moi.email}. Vos données vous appartiennent : emportez-les ou effacez-les quand vous voulez.</p><div class="deux"><a class="btn sec" href="/api/export" download>Télécharger</a><button type="button" class="btn sec" data-s>Se déconnecter</button></div><button type="button" class="lien rouge" data-x>Supprimer mon compte</button>`, 'compte');
  soumettre($('form', m), async (x) => { moi = await api('moi', { m: 'PATCH', json: { ...x, alertes: x.alertes === 'on' } }); mot('Enregistré'); });
  $('[data-s]', m).addEventListener('click', async () => { try { await api('sortir', { m: 'POST' }); quitter(); } catch (e) { rate(e); } });
  $('[data-g]', m)?.addEventListener('click', async () => { try { location.href = (await api('portail', { m: 'POST' })).lien; } catch (e) { rate(e); } });
  $('[data-x]', m).addEventListener('click', () => feuille('Supprimer mon compte', html`<form><p>Voitures, papiers, photos et passeports seront effacés pour de bon.</p><label>Votre mot de passe<input type="password" name="mdp" required autocomplete="current-password"></label><p class="err" role="alert"></p><button class="btn danger">Tout supprimer</button></form>`, (d) => soumettre($('form', d), async (x) => { await api('moi', { m: 'DELETE', json: x }); d.close(); quitter(); })));
}
function offres() {
  const m = ecran('Les offres', '#compte', html`<ul class="offresab">${infos.offres.map((o) => html`<li class="${o.cle === moi.offre.cle ? 'on' : ''}"><h2>${o.nom}</h2><p class="total">${o.prix === 0 ? 'Gratuit' : o.prix ? html`${eur(o.prix)} <small>par mois</small>` : html`<small>Prix annoncé à l’ouverture</small>`}</p><ul><li>${o.vehicules} voiture${o.vehicules > 1 ? 's' : ''}, carnet et passeport compris</li><li>${o.ia} questions au mécano ou papiers lus par mois</li><li>${o.pieces} vérification${o.pieces > 1 ? 's' : ''} de devis, pièce ou garage par mois</li><li>${o.photos} photos de studio par mois</li></ul>${o.cle === moi.offre.cle ? html`<p class="oui">Votre offre</p>` : o.cle !== 'gratuit' && html`<button type="button" class="btn" data-o="${o.cle}" ${o.vente ? '' : 'disabled'}>${o.vente ? 'Choisir' : 'Bientôt disponible'}</button>`}</li>`)}</ul><p class="aide">Sans engagement : l’abonnement s’arrête en ligne, depuis Compte.</p>`, 'compte');
  $$('[data-o]', m).forEach((b) => b.addEventListener('click', () => { const o = infos.offres.find((x) => x.cle === b.dataset.o); feuille(`Offre ${o.nom}`, html`<form><p>${eur(o.prix)} par mois, renouvelé chaque mois jusqu’à résiliation.</p><label class="case"><input type="checkbox" name="accord" required> <span>J’accepte les <a href="https://cohesifauto.fr/cgv.html" target="_blank" rel="noopener">conditions de vente</a> et je demande l’accès immédiat au service.</span></label><p class="err" role="alert"></p><button class="btn">S’abonner et payer</button></form><div id="caisse"></div>`, (d) => soumettre($('form', d), async () => { const r = await api('abonner', { json: { offre: o.cle, accord: true } }); if (!window.Stripe) await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://js.stripe.com/v3/'; s.onload = ok; s.onerror = () => ko(new Error('Le paiement ne s’ouvre pas. Réessayez.')); document.head.append(s); }); const k = await window.Stripe(r.cle).initEmbeddedCheckout({ clientSecret: r.secret }); $('form', d).remove(); k.mount('#caisse'); d.addEventListener('close', () => k.destroy()); })); }));
}

// ---------- navigation ----------
const PAGES = { dossier, fiche: modifier, papiers, carnet, dates, photos, visite, son, mecano, passeport, vendre, voyant: () => demande('voyant'), devis: () => demande('devis'), reparer: () => demande('reparer'), pieces: () => demande('pieces'), garages: () => demande('garages') };
const lireFil = (id) => frais('d' + id, `vehicules/${id}/discussion`, (r) => { mem.d[id] = r; });
const rien = () => true;
// Pour chaque adresse : ce qu'il faut avoir pour l'afficher, comment le charger, comment le dessiner.
function route() {
  const [a, b, c] = location.hash.slice(1).split('/');
  if (a === 'v' && b && PAGES[c]) return { pret: () => { V = mem.v[b] || null; if (V) localStorage.setItem('ca_v', b); return V && (c !== 'mecano' || mem.d[b]); }, charger: () => Promise.all([lire(b), c === 'mecano' && lireFil(b)]), dessin: PAGES[c] };
  if (a === 't' && b) return { pret: () => trav[b], charger: async () => { if (!trav[b]) trav[b] = await api('travaux/' + b); }, dessin: () => travail(b) };
  if (a === 'v' && b) localStorage.setItem('ca_v', b);
  if (a === 'ajouter' || a === 'solidaire' || a === 'offres' || a === 'compte') return { pret: rien, charger: majMoi, dessin: { ajouter, solidaire, offres, compte }[a] };
  return { pret: rien, charger: () => { const id = dernier(); return Promise.all([majMoi(), id && lire(id).catch((e) => { if (e.status !== 404) throw e; })]); }, dessin: garage };
}
const empreinte = () => JSON.stringify([infos, moi, V && mem.v[V.id], V && location.hash.endsWith('/mecano') && mem.d[V.id]]);
let tour = 0, rang_ = history.state?.r ?? 0; const defil = {}; history.scrollRestoration = 'manual'; history.replaceState({ r: rang_ }, '');

const calme = matchMedia('(prefers-reduced-motion:reduce)');
function transition(sens, faire) {
  if (sens === 'non' || !document.startViewTransition || calme.matches || document.hidden) return faire();
  document.documentElement.dataset.sens = sens; const t = document.startViewTransition(faire); t.finished.finally(() => { if (document.documentElement.dataset.sens === sens) delete document.documentElement.dataset.sens; }); t.ready.catch(() => {}); return t.updateCallbackDone;
}
async function afficher({ sens = 'non', y = 0 } = {}) {
  const n = ++tour, r = route(); $$('dialog.feuille[open]').forEach((d) => d.close());
  const poser = (dessin) => { dessin(); const bas = y === 0 && $('.fil .msg'); scrollTo(0, bas ? document.body.scrollHeight : y); };
  const verif = (async () => { if (!infos || !tour0) { tour0 = true; infos = await api('infos'); } await r.charger(); })(); verif.catch(() => {});
  try {
    if (!r.pret()) { await Promise.race([verif, new Promise((k) => setTimeout(k, 140))]); if (n !== tour) return; if (!r.pret()) { await transition(sens, () => { squelette(); scrollTo(0, 0); }); sens = 'fondu'; await verif; if (n !== tour) return; if (!r.pret()) throw new Error('Cette page ne s’ouvre pas. Réessayez.'); } }
    const avant = empreinte(); await transition(sens, () => { if (n === tour) poser(r.dessin); }); if (n !== tour) return;
    if (sens === 'avant') $('main h1')?.setAttribute('tabindex', '-1'), $('main h1')?.focus({ preventScroll: true });
    await verif; if (n !== tour) return; r.pret(); if (empreinte() !== avant) redessiner();
  } catch (e) {
    if (n !== tour) return; if (e.status === 401) { oublier(); history.replaceState({ r: rang_ }, '', '#'); scrollTo(0, 0); return accueil(); }
    if (e.status === 404 && location.hash.length > 1) { mot(e.message, true); return va('#', { remplace: true }); }
    if (r.pret() && moi) { if (e.status) mot(e.message, true); return; }
    panne(e);
  }
}
function panne(e) { const p = page(html`<div class="panne"><h1>L’application ne s’ouvre pas</h1><p>${e.message}</p><button type="button" class="btn">Réessayer</button></div>`, null); $('button', p).addEventListener('click', demarrer); if (!e.status) console.error(e); }
// Redessine sur place, sans bouger la page ni effacer ce qui est en train d'être écrit.
function redessiner() { const p = app.firstElementChild; if (p && p.dataset.sale) return; const r = route(), y = scrollY; if (!r.pret()) return; r.dessin(); scrollTo(0, y); }
async function rendre(id) { await Promise.all([majMoi(), lire(id)]); const p = app.firstElementChild; if (p) delete p.dataset.sale; redessiner(); }
function va(h, { sens = 'avant', remplace } = {}) {
  if ((location.hash || '#') === h) return afficher();
  defil[rang_] = scrollY; if (remplace) history.replaceState({ r: rang_ }, '', h); else { rang_++; history.pushState({ r: rang_ }, '', h); } delete defil[rang_]; return afficher({ sens });
}
const retour = (h) => { if (rang_ > 0) history.back(); else va(h, { sens: 'retour', remplace: true }); };
function quitter() { oublier(); rang_ = 0; history.replaceState({ r: 0 }, '', '#'); tour++; accueil(); scrollTo(0, 0); }
addEventListener('popstate', (e) => { if (!moi) return; defil[rang_] = scrollY; const r = e.state?.r ?? 0, sens = e.hasUAVisualTransition ? 'non' : r < rang_ ? 'retour' : 'avant'; if (!e.state) history.replaceState({ r }, ''); rang_ = r; afficher({ sens, y: defil[r] || 0 }); });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return; e.preventDefault(); const h = a.getAttribute('href');
  if ('retour' in a.dataset) return retour(h); if (a.dataset.t && a.hasAttribute('aria-current') && h === (location.hash || '#')) return scrollTo({ top: 0, behavior: 'smooth' });
  va(h, { sens: a.dataset.t ? 'fondu' : 'avant' });
});
// On charge dès que le doigt se pose, avant même le clic.
document.addEventListener('pointerdown', (e) => { const x = e.target.closest?.('a[href^="#t/"],a[href$="/mecano"]')?.getAttribute('href'); if (!x) return; const [a, b] = x.slice(1).split('/'); if (a === 't' && !trav[b]) api('travaux/' + b).then((r) => { trav[b] = r; }).catch(() => {}); if (a === 'v' && !mem.d[b]) lireFil(b).catch(() => {}); }, { passive: true });
app.addEventListener('input', () => { if (app.firstElementChild) app.firstElementChild.dataset.sale = 1; });
let tour0 = false;
async function demarrer() { try { if (!moi) { [infos] = await Promise.all([api('infos'), majMoi()]); tour0 = true; } afficher(); } catch (e) { if (e.status !== 401) return panne(e); try { infos = infos || await api('infos'); accueil(); } catch (x) { panne(x); } } }
demarrer();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
