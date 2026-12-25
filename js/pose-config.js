// Réglages de la caméra : angles en degrés, durées en secondes. Change un nombre ici, rien d'autre à toucher.
// Une seule caméra lit mal les coudes très pliés : avec plie 100, seules 6 vraies pompes sur 12 étaient comptées ; avec 115, 12 sur 12.
// `verifie` : passe à true quand l'exercice a été contrôlé avec de vraies vidéos ; l'étiquette « en test » disparaît.
export const POSE = {
  visibilite: 0.5,     // en dessous, on dit « je te vois mal »
  lissage: 0.5,        // 1 = brut, 0.2 = très lissé
  pompes: { verifie: false, type: 'reps', plie: 115, tendu: 140, corps: 150, jambes: 145, place: "Au sol, sur le côté, à deux mètres. On doit te voir de la tête aux pieds." },
  pompe_genoux: { verifie: false, type: 'reps', plie: 115, tendu: 140, corps: 140, appui: 'genou', place: "Au sol, sur le côté, à deux mètres. On doit te voir de la tête aux genoux." },
  tirage: { verifie: false, type: 'reps', plie: 110, tendu: 140, corps: 150, place: "Au sol, sur le côté, à deux mètres. On doit voir les anneaux et tes pieds." },
  descente: { verifie: false, type: 'descente', depuis: 110, jusqua: 145, corps: 0, place: "De côté, à hauteur de poitrine, à deux ou trois mètres. On doit voir tes mains." },
  descente_pompe: { verifie: false, type: 'descente', depuis: 145, jusqua: 115, corps: 150, place: "Au sol, sur le côté, à deux mètres. On doit te voir de la tête aux pieds." },
  traction: { verifie: false, type: 'descente', depuis: 145, jusqua: 110, corps: 0, menton: true, place: "De côté, à hauteur de poitrine, à deux ou trois mètres. On doit voir ta tête et tes mains." },
  suspension: { verifie: false, type: 'tenue', tendu: 135, corps: 0, place: "De côté, à hauteur de poitrine, à deux ou trois mètres. On doit voir tes mains." },
  handstand: { verifie: false, type: 'tenue', corps: 150, place: "Au sol, sur le côté du mur, à deux ou trois mètres, téléphone debout." },
  gainage: { verifie: false, type: 'tenue', genou: 145, decolle: 0.02, corps: 0, place: "Au sol, sur le côté, à deux mètres, téléphone couché." },
};
