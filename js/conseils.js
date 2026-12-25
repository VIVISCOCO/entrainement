// Conseils bien-être : [preuve] = solide, moyen ou faible. `sauf` retire un aliment qu'elle ne mange pas.
export const EVITE = [['viande', 'viande'], ['poisson', 'poisson'], ['soja', 'soja et tofu'], ['lait', 'produits laitiers'], ['legsec', 'légumes secs'], ['gluten', 'gluten']];
export const SYMPTOMES = [['crampes', 'crampes'], ['fatigue', 'fatigue'], ['faim', 'faim, envies de sucré'], ['humeur', 'humeur'], ['gonfle', 'ventre gonflé'], ['sommeil', 'mauvais sommeil']];
const F = (nom, tag) => ({ nom, tag });
export const CONSEILS = [
  { id: 'fer', cat: 'Alimentation', quand: ['regles', 'fatigue'], avant: 'Mets un aliment riche en fer au menu : ', foods: [F('viande rouge', 'viande'), F('lentilles', 'legsec'), F('tofu', 'soja'), F('épinards')], apres: '.', preuve: 'solide', dit: 'pour le rôle du fer', src: 'fer' },
  { id: 'vitc', cat: 'Alimentation', quand: ['regles', 'fatigue'], texte: 'Ajoute un fruit ou un légume riche en vitamine C au même repas, et garde le thé ou le café pour plus tard.', preuve: 'solide', dit: "pour l'absorption du fer", src: 'fer' },
  { id: 'chaleur', cat: 'Bien-être', quand: ['regles', 'crampes'], texte: 'Une bouillotte tiède sur le ventre peut soulager les crampes.', preuve: 'faible', dit: 'pour la douleur', src: 'nhsRegles' },
  { id: 'marche', cat: 'Bien-être', quand: ['regles', 'crampes', 'humeur'], texte: 'Une marche ou un yoga doux, si tu en as envie. Te coucher plus tôt compte aussi.', preuve: 'faible', dit: 'pour la douleur', src: 'exoRegles' },
  { id: 'varie', cat: 'Alimentation', quand: ['apres'], texte: 'Des repas variés, en gardant des aliments riches en fer. Aucun régime propre à ce moment n’est prouvé.', preuve: 'faible', dit: 'rien de propre à cette phase', src: 'fer' },
  { id: 'regulier', cat: 'Repos', quand: ['apres', 'milieu'], texte: 'Des heures de sommeil régulières. Si tu te sens bien, séance normale.', preuve: 'faible', dit: 'rien de propre à cette phase', src: 'sommeil' },
  { id: 'boire', cat: 'Alimentation', quand: ['milieu'], texte: 'Des repas variés, et bien boire pendant tes journées de travail physique. Aucun régime propre à ce moment n’est prouvé.', preuve: 'faible', dit: 'rien de propre à cette phase', src: 'cyclePerf' },
  { id: 'faim', cat: 'Alimentation', quand: ['avant', 'faim'], texte: 'Mange à ta faim : avoir plus faim avant les règles est normal.', preuve: 'moyen', dit: 'pour la faim', src: 'faim' },
  { id: 'petits', cat: 'Alimentation', quand: ['avant', 'gonfle', 'faim'], avant: 'Des repas plus petits et plus fréquents, avec par exemple : ', foods: [F('céréales complètes', 'gluten'), F('riz complet'), F('légumes secs', 'legsec'), F('produits laitiers', 'lait'), F('une boisson végétale enrichie en calcium')], apres: '.', preuve: 'faible', dit: 'études limitées', src: 'spm' },
  { id: 'souffle', cat: 'Repos', quand: ['avant', 'humeur', 'sommeil'], texte: 'Quelques minutes de respiration ou de yoga le soir, et moins d’alcool.', preuve: 'faible', dit: 'études limitées', src: 'nhsSpm' },
  { id: 'dormir', cat: 'Repos', quand: ['sommeil', 'fatigue'], texte: 'Couche-toi un peu plus tôt, à la même heure. Le sommeil peut être moins bon avant et pendant les règles.', preuve: 'faible', dit: 'études limitées', src: 'sommeil' },
];
export const QUOI = {
  regles: 'Il peut y avoir des crampes et de la fatigue.', apres: 'Souvent, rien de particulier.', milieu: 'Souvent, rien de particulier.',
  avant: 'Parfois plus faim, envies de sucré, humeur changeante, ventre gonflé ou sommeil moins bon.',
};
export function texteConseil(c, evite) {
  if (c.texte) return c.texte;
  return c.avant + c.foods.filter(f => !evite.includes(f.tag)).map(f => f.nom).join(', ') + c.apres;
}
// Les symptômes d'abord, puis le moment ; les conseils marqués « m'aide » remontent. Trois au plus.
export function choisir({ phase, symptomes, aides }) {
  const note = c => (symptomes.some(s => c.quand.includes(s)) ? 4 : 0) + (phase && c.quand.includes(phase) ? 2 : 0);
  return CONSEILS.filter(c => note(c) > 0).sort((a, b) => (note(b) + (aides.includes(b.id) ? 3 : 0)) - (note(a) + (aides.includes(a.id) ? 3 : 0))).slice(0, 3);
}
