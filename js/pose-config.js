// Réglages de la caméra : angles en degrés, durées en secondes. Change un nombre ici, rien d'autre à toucher.
// `verifie` : passe à true quand l'exercice a été contrôlé avec de vraies vidéos ; l'étiquette « en test » disparaît.
export const POSE = {
  visibilite: 0.5,     // en dessous, on dit « je te vois mal »
  lissage: 0.5,        // 1 = brut, 0.2 = très lissé
  pompes: { verifie: false, type: 'reps', plie: 100, tendu: 150, corps: 155, place: "Au sol, sur le côté, à deux mètres. On doit te voir de la tête aux pieds." },
  tirage: { verifie: false, type: 'reps', plie: 95, tendu: 150, corps: 155, place: "Au sol, sur le côté, à deux mètres. On doit voir les anneaux et tes pieds." },
  descente: { verifie: false, type: 'descente', depuis: 95, jusqua: 150, corps: 0, place: "De côté, à hauteur de poitrine, à deux ou trois mètres. On doit voir tes mains." },
  descente_pompe: { verifie: false, type: 'descente', depuis: 150, jusqua: 100, corps: 155, place: "Au sol, sur le côté, à deux mètres. On doit te voir de la tête aux pieds." },
  handstand: { verifie: false, type: 'tenue', corps: 160, place: "Au sol, sur le côté du mur, à deux ou trois mètres, téléphone debout." },
  gainage: { verifie: false, type: 'tenue', genou: 145, decolle: 0.02, corps: 0, place: "Au sol, sur le côté, à deux mètres, téléphone couché." },
};
