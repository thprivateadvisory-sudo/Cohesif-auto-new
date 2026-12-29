# Application Cohesif Auto

Application à part. Elle ne partage aucun fichier avec le site cohesifauto.fr et ne le modifie pas.

Un seul Worker Cloudflare (`cohesif-auto-app`) sert les écrans (`public/`) et l'API (`src/`). Chaque client a sa propre base (Durable Object `Compte`) ; `Annuaire` garde les adresses, les mots de passe chiffrés et les liens des passeports.

## Lancer et tester ici

```
npm install
npm run dev                  # http://localhost:8787
npm test                     # mesures du son, contrôles, rappels, échéances
node tests/faux-claude.js    # fausse IA locale, pour tester sans clé
```

Pour utiliser la fausse IA, créer `.dev.vars` (jamais envoyé sur GitHub) :

```
ANTHROPIC_API_KEY=x
ANTHROPIC_BASE_URL=http://localhost:9999
RAPPELS_URL=http://localhost:9999/rappels
```

La fausse IA renvoie des réponses d'exemple. Elle vérifie les branchements, pas la qualité des conseils.

## Mettre en ligne

`npm run deploy` (les écrans sont intégrés au Worker, avec une version neuve pour les téléphones), puis les secrets dans Cloudflare : Workers, `cohesif-auto-app`, Settings, Variables and Secrets, type Secret.

| Secret | À quoi il sert | Sans lui |
|---|---|---|
| `ANTHROPIC_API_KEY` | Toute l'IA | L'application marche, l'IA affiche qu'elle arrive bientôt |
| `CODE_INVITATION` | Réserve l'inscription. Les comptes créés ont l'offre Famille | Inscription ouverte à tous, en offre Découverte |
| `RESEND_API_KEY` | Mot de passe oublié, alertes | Aucun e-mail |
| `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | Abonnements | Les offres affichent « Bientôt disponible » |

Le modèle d'IA demande une conservation des données de 30 jours sur le compte Anthropic.

## Ouvrir les abonnements

1. Créer un produit et un prix mensuel par offre dans Stripe.
2. Dans `src/offres.js`, vérifier `prix` (affiché : 9,90 € et 19,90 € par mois) et remplir `prixStripe` (`price_…`).
3. Dans Stripe, créer un webhook vers `/api/stripe` avec `customer.subscription.created`, `customer.subscription.updated` et `customer.subscription.deleted`, et activer le portail client.
4. Ajouter les trois secrets Stripe.
5. Adapter avant l'ouverture les conditions de vente et la politique de confidentialité : abonnement, rétractation, IA, papiers des clients.

Les garages partenaires se remplissent dans `GARAGES`, même fichier.

## Attention

Le site est publié depuis la branche principale de ce dépôt. Avant d'y fusionner ce dossier, le déplacer dans son propre dépôt ou l'exclure de la publication, sinon ses fichiers seraient aussi servis sous cohesifauto.fr/application.

## Application Android

`android/` ouvre l'application en ligne en plein écran, sous le nom `fr.cohesifauto.app`. Une mise en ligne normale met donc aussi à jour l'application Android. Il ne faut renvoyer un fichier au Play Store que pour changer le nom, l'icône ou l'adresse.

La clé d'envoi (`cohesif-auto-envoi.jks`) et son mot de passe ne sont pas dans ce dépôt. Pour fabriquer le fichier, avec le SDK Android :

```
cd android
CLE_FICHIER=/chemin/cohesif-auto-envoi.jks CLE_MDP=... gradle bundleRelease
```

Le résultat est dans `app/build/outputs/bundle/release/`. Les textes et images de la fiche sont dans `store/`.
