#!/usr/bin/env python3
"""Génère les pages services, guides et la page 404 de cohesifauto.fr.

Le contenu vit dans tools/pages_contenu.py ; ce script assemble le gabarit
commun (en-tête, pied de page, formulaire, données structurées) puis
régénère sitemap.xml et llms.txt.

Usage : python3 tools/build_pages.py   (depuis la racine du dépôt)
"""
import html
import json
import os
import re
import sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pages_contenu import PAGES, HUB  # noqa: E402

SITE = "https://cohesifauto.fr"
PHONE_HREF = "tel:+33756855727"
PHONE = "07 56 85 57 27"
EMAIL = "cohesifauto@gmail.com"
WA = "https://wa.me/33756855727?text=Bonjour%2C%20je%20cherche%20un%20v%C3%A9hicule%20%3A%20"
WA_VENTE = "https://wa.me/33756855727?text=Bonjour%2C%20je%20souhaite%20vendre%20ma%20voiture%20%3A%20"
TODAY = date.today().isoformat()
ASSET_V = "12"
JS_V = "7"
STOCK_V = "1"

NAV = [
    ("Acheter", "nos-vehicules.html"),
    ("Vendre", "vendre-ma-voiture.html"),
    ("Chasseur auto", "chasseur-automobile.html"),
    ("Import", "import-voiture-allemagne.html"),
    ("Prestige", "voiture-prestige.html"),
    ("Entreprises", "vehicules-entreprise-lld.html"),
    ("Financement", "financement-voiture.html"),
    ("Tarifs", "index.html#tarifs"),
    ("Guides", "guides.html"),
]

# Neuf entrées ne tiennent pas dans la barre : Prestige reste dans le menu mobile, l'accueil et le pied de page.
NAV_BARRE = [n for n in NAV if n[0] != "Prestige"]

BY_SLUG = {p["slug"]: p for p in PAGES}
SERVICES = [p for p in PAGES if p["kind"] == "service"]
GUIDES = [p for p in PAGES if p["kind"] == "guide"]

PROJETS = [
    ("Acheter un véhicule", "Acheter un véhicule"),
    ("Importer d'Europe", "Importer un véhicule d'Europe"),
    ("Vendre un véhicule", "Vendre mon véhicule"),
    ("Flotte entreprise", "Véhicules pour mon entreprise"),
    ("Pièce de collection", "Pièce rare / collection"),
    ("Financement", "Financement"),
    ("Autre", "Autre demande"),
]

ICON_SPRITE = open(os.path.join(ROOT, "tools", "icons.svg"), encoding="utf-8").read()


def esc(s):
    return html.escape(s, quote=True)


def strip_tags(s):
    return re.sub(r" ([.,])", r"\1", re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s))).strip()


def jsonld(obj):
    return '<script type="application/ld+json">\n' + json.dumps(obj, ensure_ascii=False, indent=1) + "\n</script>"


# ---------------------------------------------------------------- blocs communs

def head(title, description, path, og_image="img/og-cohesif-auto.jpg", schemas=(), noindex=False):
    canonical = SITE + "/" + (path if path != "index.html" else "")
    robots = "noindex, follow" if noindex else "index, follow, max-image-preview:large"
    out = f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light only">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<meta name="robots" content="{robots}">
<meta name="theme-color" content="#0b1220">
<meta name="application-name" content="Cohesif Auto">
<meta name="apple-mobile-web-app-title" content="Cohesif Auto">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Cohesif Auto">
<meta property="og:locale" content="fr_FR">
<meta property="og:url" content="{canonical}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:image" content="{SITE}/{og_image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(description)}">
<meta name="twitter:image" content="{SITE}/{og_image}">
<link rel="icon" type="image/png" sizes="32x32" href="img/icon-32.png">
<link rel="apple-touch-icon" href="img/icon-180.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css?v={ASSET_V}">
"""
    for s in schemas:
        out += jsonld(s) + "\n"
    out += '  <script src="/cohesif-lien.js" defer></script>\n'
    return out + "</head>\n<body>\n"


def cta_label(forfait, vente=False):
    """Bouton principal : les pages liées au forfait payant n'annoncent plus « gratuites »."""
    if vente:
        return "Proposer ma voiture"
    return "Lancer ma recherche" if forfait else "Mes propositions gratuites"


def header(forfait=None, vente=False):
    nav = "\n".join(f'      <a href="{h}">{esc(l)}</a>' for l, h in NAV_BARRE)
    mnav = "\n".join(f'    <a href="{h}">{esc(l)}</a>' for l, h in NAV)
    return f"""{ICON_SPRITE}
<div class="topbar">
  <div class="container">
    <div class="topbar-left">
      <span class="topbar-dot" aria-hidden="true"></span>
      <span>Conseillers disponibles <span class="hide-sm">du lundi au samedi, 9h–19h</span></span>
    </div>
    <div class="topbar-right">
      <a href="{PHONE_HREF}">{PHONE}</a>
      <a class="hide-sm" href="mailto:{EMAIL}">{EMAIL}</a>
    </div>
  </div>
</div>

<header class="header">
  <div class="container">
    <a href="./" class="logo" aria-label="Cohesif Auto — accueil">
      <img src="img/logo-cohesif-auto.webp" alt="Cohesif Auto" width="183" height="36">
    </a>
    <nav class="nav" aria-label="Navigation principale">
{nav}
    </nav>
    <div class="header-cta">
      <a class="header-phone" href="{PHONE_HREF}" aria-label="Appeler le {PHONE}">
        <svg><use href="#i-phone"/></svg><span>{PHONE}</span>
      </a>
      <a href="#contact" class="btn btn-primary" data-track="header_cta">{cta_label(forfait, vente)}</a>
      <button class="menu-toggle" id="menuOpen" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="mobileMenu">
        <svg><use href="#i-menu"/></svg>
      </button>
    </div>
  </div>
</header>

<div class="mobile-menu" id="mobileMenu" role="dialog" aria-modal="true" aria-label="Menu">
  <div class="mobile-menu-head">
    <img src="img/logo-cohesif-auto.webp" alt="Cohesif Auto" width="152" height="30" style="height:30px;width:auto">
    <button class="menu-toggle" id="menuClose" aria-label="Fermer le menu" style="display:inline-flex">
      <svg><use href="#i-x"/></svg>
    </button>
  </div>
  <nav aria-label="Navigation mobile">
    <a href="./">Accueil</a>
{mnav}
  </nav>
  <div class="mobile-menu-actions">
    <a href="#contact" class="btn btn-primary btn-block">{cta_label(forfait, vente)}</a>
    <a href="{PHONE_HREF}" class="btn btn-ghost btn-block"><svg><use href="#i-phone"/></svg>{PHONE}</a>
  </div>
</div>
"""


def breadcrumb_html(trail):
    items = []
    for i, (name, href) in enumerate(trail):
        if href and i < len(trail) - 1:
            items.append(f'<li><a href="{href}">{esc(name)}</a></li>')
        else:
            items.append(f'<li aria-current="page">{esc(name)}</li>')
    return '<nav class="breadcrumb" aria-label="Fil d\'Ariane"><ol>' + "".join(items) + "</ol></nav>"


def breadcrumb_schema(trail):
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": name,
             "item": SITE + "/" + (href if href not in ("./", "index.html") else "")}
            for i, (name, href) in enumerate(trail)
        ],
    }


def faq_html(faq):
    if not faq:
        return ""
    items = "\n".join(
        f"""      <details>
        <summary>{esc(q)}</summary>
        <div class="ans"><p>{a}</p></div>
      </details>""" for q, a in faq)
    return f"""
<section class="section section-tint" id="faq">
  <div class="container">
    <div class="section-head center reveal">
      <span class="eyebrow">Questions fréquentes</span>
      <h2>Vos questions, nos réponses</h2>
    </div>
    <div class="faq reveal">
{items}
    </div>
  </div>
</section>
"""


def faq_schema(faq):
    return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": strip_tags(a)}}
            for q, a in faq
        ],
    }


def link_card(p):
    k = "Guide" if p["kind"] == "guide" else "Service"
    return f"""      <a class="link-card" href="{p['slug']}">
        <span class="k">{k}</span>
        <b>{esc(p['card_title'])}</b>
        <span>{esc(p['card_text'])}</span>
        <span class="more">{'Lire le guide' if p['kind'] == 'guide' else 'Découvrir'} <svg><use href="#i-arrow"/></svg></span>
      </a>"""


def related_html(slugs, title="À lire aussi"):
    cards = "\n".join(link_card(BY_SLUG[s]) for s in slugs if s in BY_SLUG)
    return f"""
<section class="section" id="a-lire">
  <div class="container">
    <div class="section-head reveal">
      <span class="eyebrow">Pour aller plus loin</span>
      <h2>{esc(title)}</h2>
    </div>
    <div class="card-grid reveal">
{cards}
    </div>
  </div>
</section>
"""


def contact_html(projet, source, forfait=None, title="Dites-nous ce que vous cherchez. On s'occupe du reste.", lead=None):
    if lead:
        legal = "Demande gratuite et sans engagement."
    elif forfait:
        lead = f"Premier échange gratuit, souvent dans la journée. Recherche {forfait}, déduite de nos honoraires si vous achetez."
        legal = "Demande gratuite et sans engagement."
    else:
        lead = "Propositions chiffrées sous 48h ouvrées, gratuitement et sans engagement. Souvent un premier appel dans la journée."
        legal = "Gratuit et sans engagement."
    opts = "\n".join(
        f'            <option value="{esc(v)}"{" selected" if v == projet else ""}>{esc(l)}</option>'
        for v, l in PROJETS)
    return f"""
<section class="section contact" id="contact">
  <div class="container contact-grid">
    <div class="reveal">
      <span class="eyebrow">Parlons de votre projet</span>
      <h2>{esc(title)}</h2>
      <p class="contact-lead">{lead}</p>
      <div class="channels">
        <a class="channel" href="{PHONE_HREF}" data-track="contact_call">
          <span class="ci"><svg><use href="#i-phone"/></svg></span>
          <div><small>Téléphone</small><b>{PHONE}</b></div>
        </a>
        <a class="channel" href="{WA}" target="_blank" rel="noopener" data-track="contact_whatsapp">
          <span class="ci wa"><svg><use href="#i-wa"/></svg></span>
          <div><small>WhatsApp</small><b>Écrire un message</b></div>
        </a>
        <a class="channel" href="mailto:{EMAIL}">
          <span class="ci"><svg><use href="#i-mail"/></svg></span>
          <div><small>Email</small><b>{EMAIL}</b></div>
        </a>
      </div>
    </div>

    <div class="lead-card reveal">
      <div class="lead-card-head">
        <h2>Votre demande en 1 minute</h2>
        <p>Plus vous êtes précis, plus nos propositions seront justes.</p>
      </div>
      <form class="lead-form" id="contactForm" novalidate data-source="{esc(source)}">
        <div class="field">
          <label for="cf-projet">Votre projet</label>
          <select id="cf-projet" name="projet" required>
{opts}
          </select>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="cf-nom">Prénom et nom</label>
            <input id="cf-nom" name="nom" type="text" required autocomplete="name" placeholder="Jean Dupont">
          </div>
          <div class="field">
            <label for="cf-societe">Société <small>(facultatif)</small></label>
            <input id="cf-societe" name="societe" type="text" autocomplete="organization" placeholder="Nom de l'entreprise">
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="cf-tel">Téléphone</label>
            <input id="cf-tel" name="telephone" type="tel" required autocomplete="tel" inputmode="tel" placeholder="06 12 34 56 78">
          </div>
          <div class="field">
            <label for="cf-email">Email</label>
            <input id="cf-email" name="email" type="email" required autocomplete="email" placeholder="vous@exemple.fr">
          </div>
        </div>
        <div class="field">
          <label for="cf-msg">Votre recherche <small>(modèle, budget, délai…)</small></label>
          <textarea id="cf-msg" name="message" placeholder="ex : BMW X3 hybride, moins de 60 000 km, budget 40 000 €, livraison avant juin."></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Recevoir mes propositions</button>
        <p class="form-legal">{legal} <a href="confidentialite.html">Politique de confidentialité</a></p>
        <p class="form-error" role="alert"></p>
      </form>
      <div class="form-success" role="status">
        <div class="ok"><svg><use href="#i-check"/></svg></div>
        <h3>Demande bien reçue !</h3>
        <p>Un conseiller revient vers vous sous 48h ouvrées.</p>
        <a class="btn btn-wa" href="https://wa.me/33756855727" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg>Continuer sur WhatsApp</a>
      </div>
    </div>
  </div>
</section>
"""


def vente_html(source):
    """Formulaire de la page « Vendre ma voiture ». Les champs data-recap sont réunis
    par main.js dans le message envoyé à l'Espace Groupe Cohesif."""
    etats = [
        ("Roule bien", "check", "Roule bien", "Rien d'important à signaler", " required"),
        ("Roule, réparations à prévoir", "gear", "À réparer", "Elle roule, avec des travaux", ""),
        ("En panne, ne roule plus", "truck", "En panne", "Elle ne roule plus", ""),
        ("Accidentée", "car", "Accidentée", "Choc ou carrosserie abîmée", ""),
    ]
    choix = "\n".join(f"""            <label class="choice">
              <input type="radio" name="etat" value="{esc(v)}" data-recap="État"{c}>
              <svg aria-hidden="true"><use href="#i-{i}"/></svg>
              <b>{esc(b)}</b>
              <small>{esc(t)}</small>
            </label>""" for v, i, b, t, c in etats)

    def options(vals):
        return "".join(f"<option>{esc(v)}</option>" for v in vals)

    return f"""
<section class="section contact" id="contact">
  <div class="container contact-grid">
    <div class="reveal">
      <span class="eyebrow">Votre voiture</span>
      <h2>Décrivez-la telle qu'elle est. On vous répond sous 48h.</h2>
      <p class="contact-lead">Estimation gratuite et sans engagement. Avec quelques photos sur WhatsApp, elle sera plus précise : extérieur, intérieur, compteur et défauts.</p>
      <div class="channels">
        <a class="channel" href="{WA_VENTE}" target="_blank" rel="noopener" data-track="contact_whatsapp">
          <span class="ci wa"><svg><use href="#i-wa"/></svg></span>
          <div><small>WhatsApp</small><b>Envoyer des photos</b></div>
        </a>
        <a class="channel" href="{PHONE_HREF}" data-track="contact_call">
          <span class="ci"><svg><use href="#i-phone"/></svg></span>
          <div><small>Téléphone</small><b>{PHONE}</b></div>
        </a>
        <a class="channel" href="mailto:{EMAIL}">
          <span class="ci"><svg><use href="#i-mail"/></svg></span>
          <div><small>Email</small><b>{EMAIL}</b></div>
        </a>
      </div>
    </div>

    <div class="lead-card reveal">
      <div class="lead-card-head">
        <h2>Proposer ma voiture</h2>
        <p>2 minutes suffisent. Dites-nous ce que vous savez, on complète ensemble au téléphone.</p>
      </div>
      <form class="lead-form" id="venteForm" novalidate data-source="{esc(source)}">
        <input type="hidden" name="projet" value="Vendre un véhicule">
        <div class="field">
          <label for="vf-modele">Marque et modèle</label>
          <input id="vf-modele" name="modele" type="text" required maxlength="120" autocomplete="off" placeholder="ex : Peugeot 308 1.6 HDi" data-recap="Véhicule">
        </div>
        <div class="field-row">
          <div class="field">
            <label for="vf-annee">Année</label>
            <input id="vf-annee" name="annee" type="text" required inputmode="numeric" pattern="(19|20)[0-9]{{2}}" maxlength="4" title="Année sur 4 chiffres, par exemple 2015" autocomplete="off" placeholder="2015" data-recap="Année">
          </div>
          <div class="field">
            <label for="vf-km">Kilométrage <small>(même approximatif)</small></label>
            <input id="vf-km" name="km" type="text" required inputmode="numeric" maxlength="12" autocomplete="off" placeholder="145 000" data-recap="Kilométrage">
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="vf-energie">Énergie</label>
            <select id="vf-energie" name="energie" data-recap="Énergie"><option value="">À préciser</option>{options(["Essence", "Diesel", "Hybride", "Électrique", "GPL ou E85"])}</select>
          </div>
          <div class="field">
            <label for="vf-boite">Boîte de vitesses</label>
            <select id="vf-boite" name="boite" data-recap="Boîte"><option value="">À préciser</option>{options(["Manuelle", "Automatique"])}</select>
          </div>
        </div>
        <fieldset class="field choice-set">
          <legend>Son état</legend>
          <div class="choice-grid">
{choix}
          </div>
        </fieldset>
        <div class="field">
          <label for="vf-travaux">Défauts et travaux à prévoir <small>(facultatif)</small></label>
          <textarea id="vf-travaux" name="travaux" maxlength="1500" placeholder="ex : embrayage à changer, voyant moteur allumé, rayure sur l'aile droite." data-recap="Défauts et travaux"></textarea>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="vf-ct">Contrôle technique</label>
            <select id="vf-ct" name="controle_technique" data-recap="Contrôle technique"><option value="">Je ne sais pas</option>{options(["Valide", "Dépassé", "Refusé, contre-visite à faire", "Pas encore soumis"])}</select>
          </div>
          <div class="field">
            <label for="vf-prix">Prix souhaité <small>(facultatif)</small></label>
            <input id="vf-prix" name="prix" type="text" inputmode="numeric" maxlength="20" autocomplete="off" placeholder="ex : 3 500 €" data-recap="Prix souhaité">
          </div>
        </div>
        <div class="field">
          <label for="vf-lieu">Où se trouve la voiture ?</label>
          <input id="vf-lieu" name="lieu" type="text" required maxlength="80" autocomplete="off" placeholder="Code postal ou ville" data-recap="Lieu">
        </div>
        <div class="field-row">
          <div class="field">
            <label for="vf-nom">Prénom et nom</label>
            <input id="vf-nom" name="nom" type="text" required maxlength="100" autocomplete="name" placeholder="Jean Dupont">
          </div>
          <div class="field">
            <label for="vf-tel">Téléphone</label>
            <input id="vf-tel" name="telephone" type="tel" required maxlength="30" autocomplete="tel" inputmode="tel" placeholder="06 12 34 56 78">
          </div>
        </div>
        <div class="field">
          <label for="vf-email">Email <small>(facultatif)</small></label>
          <input id="vf-email" name="email" type="email" maxlength="120" autocomplete="email" placeholder="vous@exemple.fr">
        </div>
        <button type="submit" class="btn btn-primary btn-block">Recevoir mon estimation</button>
        <p class="form-legal">Gratuit et sans engagement. Vos données servent uniquement à traiter votre demande. <a href="confidentialite.html">Politique de confidentialité</a></p>
        <p class="form-error" role="alert"></p>
      </form>
      <div class="form-success" role="status">
        <div class="ok"><svg><use href="#i-check"/></svg></div>
        <h3>Demande bien reçue !</h3>
        <p>On vous répond sous 48h ouvrées. Envoyez-nous dès maintenant quelques photos : extérieur, intérieur, compteur et défauts.</p>
        <a class="btn btn-wa" href="{WA_VENTE}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg>Envoyer mes photos</a>
      </div>
    </div>
  </div>
</section>
"""


def footer(vente=False):
    wa = WA_VENTE if vente else WA
    barre = "Vendre" if vente else "Mes propositions"
    svc = "\n".join(f'          <li><a href="{p["slug"]}">{esc(p["menu"])}</a></li>' for p in SERVICES)
    gd = "\n".join(f'          <li><a href="{p["slug"]}">{esc(p["menu"])}</a></li>' for p in GUIDES)
    return f"""
<footer class="footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <img src="img/logo-cohesif-auto-white.webp" alt="Cohesif Auto" loading="lazy" width="173" height="34">
        <p>Mandataire et chasseur automobile : achat accompagné, import de véhicules d'Europe, rachat de voitures, flottes d'entreprise et pièces de collection. Le pôle mobilité du Groupe Cohesif.</p>
      </div>
      <div>
        <h4>Services</h4>
        <ul>
          <li><a href="nos-vehicules.html">Nos véhicules à vendre</a></li>
{svc}
        </ul>
      </div>
      <div>
        <h4>Guides</h4>
        <ul>
{gd}
          <li><a href="guides.html">Tous les guides</a></li>
        </ul>
      </div>
      <div>
        <h4>Contact</h4>
        <ul>
          <li><a href="{PHONE_HREF}">{PHONE}</a></li>
          <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
          <li>200 rue de la Croix-Nivert<br>75015 Paris</li>
        </ul>
        <h4 style="margin-top:26px">Groupe Cohesif</h4>
        <ul>
          <li><a href="https://cohesifleasing.fr" target="_blank" rel="noopener">Cohesif Leasing</a></li>
          <li><a href="https://cohesifenergy.fr" target="_blank" rel="noopener">Cohesif Energy</a></li>
          <li><a href="https://cohesifbtp.fr" target="_blank" rel="noopener">Cohesif BTP</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© 2026 Cohesif Auto · Groupe Cohesif</span>
      <nav aria-label="Liens légaux">
        <a href="mentions-legales.html">Mentions légales</a>
        <a href="confidentialite.html">Confidentialité</a>
        <a href="cgv.html">CGV</a>
      </nav>
    </div>
  </div>
</footer>

<a class="wa-float" href="{wa}" target="_blank" rel="noopener" aria-label="Nous écrire sur WhatsApp" data-track="float_whatsapp">
  <svg><use href="#i-wa"/></svg>
</a>

<nav class="mobile-bar" id="mobileBar" aria-label="Contact rapide">
  <a class="mb-call" href="{PHONE_HREF}" data-track="bar_call"><svg><use href="#i-phone"/></svg>Appeler</a>
  <a class="mb-wa" href="{wa}" target="_blank" rel="noopener" data-track="bar_whatsapp"><svg><use href="#i-wa"/></svg>WhatsApp</a>
  <a class="mb-quote" href="#contact" data-track="bar_quote">{barre}</a>
</nav>
"""


def tail():
    return f'<script src="main.js?v={JS_V}" defer></script>\n</body>\n</html>\n'


# ---------------------------------------------------------------- pages

ORG = {"@type": "AutoDealer", "@id": SITE + "/#business", "name": "Cohesif Auto",
       "alternateName": ["CohesifAuto", "Cohésif Auto", "cohesifauto.fr"], "url": SITE + "/", "telephone": "+33756855727",
       "address": {"@type": "PostalAddress", "streetAddress": "200 rue de la Croix-Nivert",
                   "addressLocality": "Paris", "postalCode": "75015", "addressCountry": "FR"}}


def add_ids_and_toc(body):
    """Ajoute un id à chaque h2 du contenu et retourne (body, sommaire)."""
    toc = []

    def repl(m):
        attrs, text = m.group(1), m.group(2)
        slug = re.sub(r"[^a-z0-9]+", "-", strip_tags(text).lower()
                      .translate(str.maketrans("àâäéèêëîïôöùûüç’'", "aaaeeeeiioouuuc--"))).strip("-")[:60]
        toc.append((slug, strip_tags(text)))
        return f'<h2 id="{slug}"{attrs}>{text}</h2>'

    body = re.sub(r"<h2([^>]*)>(.*?)</h2>", repl, body)
    return body, toc


def read_minutes(body):
    return max(3, round(len(strip_tags(body).split()) / 220))


def build_page(p):
    is_guide = p["kind"] == "guide"
    forfait = p.get("forfait")  # prix du forfait de recherche affiché sur la page, sinon None
    vente = p.get("vente", False)  # page de rachat : le visiteur vend, il ne cherche pas
    aside_defaut = "Dites-nous ce que vous cherchez : propositions chiffrées sous 48h, gratuitement."
    if forfait:
        lance = forfait if forfait.startswith("dès") else "lancée pour " + forfait
        aside_defaut = f"Dites-nous ce que vous cherchez : premier échange gratuit, recherche {lance}, propositions sous 48h."
    parent = ("Guides", "guides.html") if is_guide else ("Services", "./#services")
    trail = [("Accueil", "./"), parent, (p["crumb"], p["slug"])]
    body, toc = add_ids_and_toc(p["body"])
    minutes = read_minutes(body)

    og = "img/og-cohesif-auto.jpg"
    if p.get("image"):
        jpg = p["image"][0].rsplit(".", 1)[0] + ".jpg"
        if os.path.exists(os.path.join(ROOT, jpg)):
            og = jpg

    schemas = [breadcrumb_schema(trail)]
    if is_guide:
        schemas.append({
            "@context": "https://schema.org", "@type": "Article", "headline": p["h1"],
            "description": p["description"], "inLanguage": "fr-FR",
            "datePublished": p.get("published", "2026-10-06"), "dateModified": p.get("modified", p.get("published", "2026-10-06")),
            "mainEntityOfPage": SITE + "/" + p["slug"],
            "image": SITE + "/" + og,
            "author": {"@type": "Organization", "name": "Cohesif Auto", "url": SITE + "/"},
            "publisher": {"@type": "Organization", "name": "Cohesif Auto",
                          "logo": {"@type": "ImageObject", "url": SITE + "/logo-cohesif-auto.png"}},
        })
    else:
        schemas.append({
            "@context": "https://schema.org", "@type": "Service", "name": p["h1"],
            "serviceType": p.get("service_type", p["crumb"]), "description": p["description"],
            "url": SITE + "/" + p["slug"], "provider": ORG,
            "areaServed": p.get("area", {"@type": "Country", "name": "France"}),
        })
    if p.get("faq"):
        schemas.append(faq_schema(p["faq"]))

    out = head(p["title"], p["description"], p["slug"], og_image=og, schemas=schemas)
    out += header(forfait, vente)
    media = ""
    if p.get("image"):
        src, alt, w, h = p["image"]
        media = f"""
    <div class="page-hero-media">
      <img src="{esc(src)}" alt="{esc(alt)}" width="{w}" height="{h}" fetchpriority="high" onerror="this.parentNode.hidden=true">
    </div>"""
    meta = ""
    if is_guide:
        meta = f'<div class="page-meta"><span>Guide Cohesif Auto</span><span>Lecture : {minutes} min</span><span>Mis à jour le {date.fromisoformat(p.get("modified", p.get("published", "2026-10-06"))).strftime("%d/%m/%Y")}</span></div>'
    checks = ["Propositions sous 48h", "Premier échange gratuit" if forfait else "Gratuit et sans engagement", "Livraison partout en France"]
    if vente:
        checks = ["Réponse sous 48h ouvrées", "Sans contrôle technique", "On vient la chercher"]
    checks_html = "\n".join(f'        <li><svg><use href="#i-check"/></svg>{esc(c)}</li>' for c in checks)
    ctas = "" if is_guide else f"""
      <div class="hero-ctas">
        <a href="#contact" class="btn btn-primary" data-track="page_hero_cta">{esc(p.get('cta', 'Recevoir mes propositions'))} <svg><use href="#i-arrow"/></svg></a>
        <a href="{PHONE_HREF}" class="btn btn-ghost-light"><svg><use href="#i-phone"/></svg>{PHONE}</a>
      </div>
      <ul class="hero-checks">
{checks_html}
      </ul>"""
    out += f"""
<main>
<section class="page-hero{'' if media else ' no-media'}">
  <div class="container">
    <div>
      {breadcrumb_html(trail)}
      <span class="eyebrow">{esc(p['eyebrow'])}</span>
      <h1>{p['h1']}</h1>
      <p class="hero-lead">{p['lead']}</p>{ctas}
      {meta}
    </div>{media}
  </div>
</section>
"""
    toc_html = ""
    if len(toc) >= 3:
        lis = "".join(f'<li><a href="#{s}">{esc(t)}</a></li>' for s, t in toc)
        toc_html = f'<nav class="aside-card toc" aria-label="Sommaire"><h3>Sommaire</h3><ol>{lis}</ol></nav>'
    out += f"""
<section class="section">
  <div class="container content-layout">
    <article class="prose">
{body}
    </article>
    <aside class="aside-sticky">
      {toc_html}
      <div class="aside-card dark">
        <h3>{esc(p.get('aside_title', 'On s’en occupe pour vous'))}</h3>
        <p>{esc(p.get('aside_text', aside_defaut))}</p>
        <a href="#contact" class="btn btn-primary" data-track="aside_cta">{"Proposer ma voiture" if vente else "Recevoir mes propositions"}</a>
        <a href="{PHONE_HREF}" class="btn btn-ghost-light"><svg><use href="#i-phone"/></svg>{PHONE}</a>
      </div>
    </aside>
  </div>
</section>
"""
    out += faq_html(p.get("faq"))
    out += related_html(p.get("related", []))
    if vente:
        out += vente_html("Page " + p["slug"])
    else:
        out += contact_html(p.get("projet", "Acheter un véhicule"), "Page " + p["slug"], forfait)
    out += "</main>\n" + footer(vente) + tail()
    return out


def build_hub():
    trail = [("Accueil", "./"), ("Guides", "guides.html")]
    schemas = [breadcrumb_schema(trail), {
        "@context": "https://schema.org", "@type": "CollectionPage", "name": HUB["h1"],
        "description": HUB["description"], "url": SITE + "/guides.html",
        "hasPart": [{"@type": "Article", "headline": g["h1"], "url": SITE + "/" + g["slug"]} for g in GUIDES],
    }]
    out = head(HUB["title"], HUB["description"], "guides.html", schemas=schemas)
    out += header("dès 99 €")
    guides = "\n".join(link_card(g) for g in GUIDES)
    services = "\n".join(link_card(s) for s in SERVICES)
    out += f"""
<main>
<section class="page-hero no-media">
  <div class="container">
    <div>
      {breadcrumb_html(trail)}
      <span class="eyebrow">Guides pratiques</span>
      <h1>{HUB['h1']}</h1>
      <p class="hero-lead">{HUB['lead']}</p>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="card-grid">
{guides}
    </div>
  </div>
</section>

<section class="section section-tint">
  <div class="container">
    <div class="section-head reveal">
      <span class="eyebrow">Nos services</span>
      <h2>Vous préférez déléguer ?</h2>
      <p>On s'occupe de la recherche, des vérifications et des démarches à votre place.</p>
    </div>
    <div class="card-grid reveal">
{services}
    </div>
  </div>
</section>
"""
    out += contact_html("Acheter un véhicule", "Page guides.html", "dès 99 €")
    out += "</main>\n" + footer() + tail()
    return out


def stock_vide():
    return """<div class="stock-vide">
        <h2>Aucun véhicule en vente pour le moment</h2>
        <p>Nos prochaines voitures arrivent ici dès qu'elles sont prêtes. Dites-nous ce que vous cherchez : on vous appelle si l'une d'elles vous correspond.</p>
        <div class="hero-ctas">
          <a href="#contact" class="btn btn-primary" data-track="stock_vide">Dire ce que je cherche</a>
          <a href="vendre-ma-voiture.html" class="btn btn-ghost">Vendre ma voiture</a>
        </div>
      </div>"""


def build_stock():
    """Page « Nos véhicules à vendre » : la liste vient de l'Espace Groupe Cohesif (stock.js)."""
    slug, h1 = "nos-vehicules.html", "Nos véhicules à vendre"
    desc = "Voitures d'occasion vendues par Cohesif Auto : photos, carnet d'entretien, contrôle technique et défauts annoncés. Garantie légale de conformité comprise."
    trail = [("Accueil", "./"), (h1, slug)]
    schemas = [breadcrumb_schema(trail), {
        "@context": "https://schema.org", "@type": "CollectionPage", "name": h1, "description": desc,
        "url": SITE + "/" + slug, "provider": ORG}]
    out = head("Voitures d'occasion à vendre | Cohesif Auto", desc, slug, schemas=schemas)
    out += header("dès 99 €")
    out += f"""
<main>
<section class="page-hero no-media">
  <div class="container">
    <div>
      {breadcrumb_html(trail)}
      <span class="eyebrow">Voitures d'occasion</span>
      <h1>{h1}</h1>
      <p class="hero-lead">Des voitures que nous avons achetées, remises en état et que nous vendons nous-mêmes. Le prix, l'entretien et les défauts sont affichés.</p>
      <ul class="hero-checks">
        <li><svg><use href="#i-check"/></svg>Travaux notés dans un carnet</li>
        <li><svg><use href="#i-check"/></svg>Défauts photographiés</li>
        <li><svg><use href="#i-check"/></svg>Garantie légale de conformité</li>
      </ul>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div id="stock" aria-live="polite">
      {stock_vide()}
    </div>
  </div>
</section>
"""
    out += related_html(["chasseur-automobile.html", "financement-voiture.html", "vendre-ma-voiture.html"], "Vous ne trouvez pas la bonne voiture ?")
    out += contact_html("Acheter un véhicule", "Page " + slug, title="Dites-nous quelle voiture il vous faut.",
                        lead="On vous appelle si une voiture de notre stock vous correspond. Nous pouvons aussi la chercher pour vous ailleurs, en France ou en Europe : recherche dès 99 €, déduite de nos honoraires si vous achetez.")
    out += "</main>\n" + footer() + f'<script src="stock.js?v={STOCK_V}" defer></script>\n' + tail()
    return out


def build_404():
    out = head("Page introuvable | Cohesif Auto", "Cette page n'existe pas ou a été déplacée.", "404.html", noindex=True)
    out = out.replace('href="styles.css', 'href="/styles.css')
    out += header("dès 99 €")
    cards = "\n".join(link_card(BY_SLUG[s]) for s in ("chasseur-automobile.html", "import-voiture-allemagne.html", "vehicules-entreprise-lld.html"))
    out += f"""
<main>
<section class="err-page page-hero" style="background:var(--white);color:var(--ink-900)">
  <div class="container" style="display:block">
    <div class="code">404</div>
    <h1 style="color:var(--ink-900)">Cette page a pris une autre route.</h1>
    <p style="font-size:18px;max-width:560px;margin:0 auto">La page que vous cherchez n'existe pas ou a été déplacée. Voici par où repartir.</p>
    <div class="hero-ctas">
      <a href="/" class="btn btn-primary">Retour à l'accueil</a>
      <a href="{PHONE_HREF}" class="btn btn-ghost"><svg><use href="#i-phone"/></svg>{PHONE}</a>
    </div>
  </div>
</section>
<section class="section section-tint">
  <div class="container">
    <div class="card-grid">
{cards}
    </div>
  </div>
</section>
<section id="contact"></section>
</main>
""" + footer() + tail()
    # La 404 est servie à n'importe quelle profondeur d'URL : chemins absolus.
    out = re.sub(r'(href|src)="(?!https?:|tel:|mailto:|#|/)([^"]+)"', r'\1="/\2"', out)
    out = out.replace('href="/./"', 'href="/"')
    return out


def build_sitemap():
    urls = [("", "1.0", "weekly"), ("nos-vehicules.html", "0.9", "daily")]
    urls += [(p["slug"], "0.9", "monthly") for p in SERVICES]
    urls += [("guides.html", "0.7", "weekly")]
    urls += [(p["slug"], "0.8", "monthly") for p in GUIDES]
    # Mentions légales, confidentialité et CGV : volontairement hors du sitemap.
    body = "\n".join(
        f"  <url>\n    <loc>{SITE}/{u}</loc>\n    <lastmod>{TODAY}</lastmod>\n    <changefreq>{c}</changefreq>\n    <priority>{pr}</priority>\n  </url>"
        for u, pr, c in urls)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{body}\n</urlset>\n'


def build_llms():
    lines = [
        "# Cohesif Auto",
        "",
        "> Cohesif Auto (cohesifauto.fr) est un mandataire et chasseur automobile du Groupe Cohesif, basé à Paris (75015). "
        "Il recherche, contrôle, achète et livre des véhicules neufs et d'occasion trouvés en France ou importés d'Europe (Allemagne, Belgique, Italie, Espagne, Pays-Bas), "
        "gère la carte grise, rachète les voitures des particuliers et des entreprises en l'état (en panne, accidentées ou à réparer comprises), équipe les entreprises (LLD, LOA, achat, utilitaires) et recherche des pièces de collection. Propositions chiffrées gratuites sous 48 h, livraison partout en France.",
        "",
        f"Contact : +33 7 56 85 57 27 (téléphone et WhatsApp) · {EMAIL} · 200 rue de la Croix-Nivert, 75015 Paris. Financement via Cohesif Leasing.",
        "",
        "## Services",
        f"- [Nos véhicules à vendre]({SITE}/nos-vehicules.html) : Voitures d'occasion achetées, remises en état et vendues par Cohesif Auto.",
    ]
    lines += [f"- [{p['card_title']}]({SITE}/{p['slug']}) : {p['card_text']}" for p in SERVICES]
    lines += ["", "## Guides"]
    lines += [f"- [{p['card_title']}]({SITE}/{p['slug']}) : {p['card_text']}" for p in GUIDES]
    return "\n".join(lines) + "\n"


def french_spacing(page):
    """Espace insécable avant ? ! : ; dans le texte visible (typographie française)."""
    head_part, sep, body_part = page.partition("<body>")

    def fix(m):
        t = re.sub(r" ([?!:;»])", "\u00a0\\1", re.sub(r"« ", "«\u00a0", m.group(1)))
        return ">" + re.sub(r"(?<=\d) (?=€|000\b|[0-9]{3} €)", "\u00a0", t) + "<"

    return head_part + sep + re.sub(r">([^<]+)<", fix, body_part)


def write(name, content):
    if name.endswith(".html"):
        content = french_spacing(content)
    with open(os.path.join(ROOT, name), "w", encoding="utf-8") as f:
        f.write(content)
    print("écrit", name)


if __name__ == "__main__":
    for p in PAGES:
        write(p["slug"], build_page(p))
    write("guides.html", build_hub())
    write("nos-vehicules.html", build_stock())
    write("404.html", build_404())
    write("sitemap.xml", build_sitemap())
    write("llms.txt", build_llms())
