# Fiche des stores

Tout est prêt à copier. Images : `icone-512.png`, `banniere-1024x500.png`, `captures/` (dans l'ordre).

## Texte

**Nom (30 max)** : Cohesif Auto

**Description courte (80 max)** :
Photos de studio, carnet, papiers et passeport : votre voiture bien suivie.

**Description complète** :

Votre voiture, sans mauvaise surprise.

Cohesif Auto réunit au même endroit tout ce qui compte pour votre voiture : ses papiers, son carnet d'entretien, ses dates et ses photos.

VOUS AVEZ UNE VOITURE
• Rangez la carte grise, les contrôles techniques et les factures.
• Tenez le carnet d'entretien et retrouvez ce que vous avez dépensé.
• Gardez un œil sur le contrôle technique, la vidange et vos autres dates.
• Cherchez les rappels officiels du constructeur pour votre modèle.

VOUS ALLEZ EN ACHETER UNE
• Suivez la visite guidée devant la voiture, point par point.
• Voyez quels papiers demander au vendeur, et pourquoi.

VOUS VENDEZ
• Prenez vos photos avec un guide à l'écran. Le fond de studio se pose tout seul.
• Créez un passeport du véhicule à envoyer ou à imprimer. Votre nom et votre plaque n'y sont pas écrits.
• Proposez votre voiture à Cohesif Auto.

Pas de publicité. Vos données ne sont pas vendues, et vous pouvez les télécharger ou les effacer quand vous voulez.

Cohesif Auto est une application du Groupe Cohesif, à Paris.

**À ajouter seulement quand l'IA est branchée** :

UNE QUESTION, UN DOUTE
• Photographiez un voyant : vous saurez si vous pouvez rouler.
• Photographiez un devis : chaque ligne est expliquée.
• Faites écouter votre moteur et recevez des pistes à vérifier.
• Suivez une réparation étape par étape.
Ces réponses sont préparées par une intelligence artificielle. Elles peuvent contenir des erreurs et ne remplacent pas l'avis d'un professionnel.

## Réglages

| Question | Réponse |
|---|---|
| Catégorie | Auto et véhicules |
| E-mail de contact | cohesifauto@gmail.com |
| Règles de confidentialité | `/confidentialite.html` sur l'adresse de l'application |
| Suppression du compte | `/supprimer-compte.html` sur l'adresse de l'application |
| Publicités | Non |
| Public visé | 18 ans et plus |
| Accès pour les examinateurs | Donner un compte de test rempli (e-mail et mot de passe) |

## Sécurité des données (Google)

- Données chiffrées pendant l'envoi : oui. Suppression possible : oui.
- Collectées, liées au compte, pour faire marcher l'application : prénom, e-mail, téléphone et ville (facultatifs), photos, documents, messages au mécano, fiche des voitures.
- Son : l'enregistrement reste sur le téléphone, seuls les relevés sont envoyés.
- Position, contacts, publicité : non.

## Avant d'envoyer

- [ ] Compte développeur au nom de Groupe Cohesif.
- [ ] Retirer `CODE_INVITATION` dans Cloudflare, sinon le public ne peut pas s'inscrire.
- [ ] `RESEND_API_KEY` en place, sinon « mot de passe oublié » n'envoie rien.
- [ ] IA branchée, ou écrans IA masqués : une application avec des parties inactives peut être refusée.
- [ ] Adresse définitive choisie (par exemple `app.cohesifauto.fr`) dans `android/app/build.gradle`.
- [ ] Empreinte de la clé Google ajoutée dans `public/.well-known/assetlinks.json` (Play Console, Intégrité de l'application, Signature).
- [ ] Abonnements : dans l'application Android, suivre les règles de paiement de Google avant de les ouvrir.
