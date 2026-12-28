// Offres de l'application. Tant que `prixStripe` est vide, l'abonnement n'est pas en vente.
// `ia` : questions par mois (mécano, son, réparation, papiers lus). `pieces` : recherches de pièces ou de garages, plus coûteuses.
export const OFFRES = {
  gratuit: { nom: 'Découverte', prix: 0, vehicules: 1, ia: 5, pieces: 1, photos: 10, prixStripe: '' },
  auto: { nom: 'Auto', prix: null, vehicules: 3, ia: 60, pieces: 15, photos: 60, prixStripe: '' },
  famille: { nom: 'Famille', prix: null, vehicules: 10, ia: 150, pieces: 40, photos: 200, prixStripe: '' },
};

// Garages partenaires, conseillés en premier par l'IA. Exemple :
// { nom: 'Garage Martin', ville: 'Paris 15e', cp: '75015', tel: '01…', specialites: ['diesel', 'boîte automatique'], note: '…' }
export const GARAGES = [];
