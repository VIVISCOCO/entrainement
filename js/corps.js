// Taille, poids et âge : facultatifs, gardés sur le téléphone. Ils servent de repères, jamais d'objectif ni de suivi.
export const CORPS = { taille: ['Taille', 'cm', 120, 220], poids: ['Poids', 'kg', 30, 200], age: ['Âge', 'ans', 13, 100] };
export function lireCorps(k, v) {
  const [, , min, max] = CORPS[k], n = Number(String(v ?? '').trim().replace(',', '.'));
  return n >= min && n <= max ? Math.round(n * 10) / 10 : null;
}
// Part du poids portée par les mains aux pompes (Ebben 2011). Entre deux mesures : ligne droite. Au-delà de 61 cm : pas de donnée.
const PART = [[0, 0.64], [30.48, 0.55], [60.96, 0.41]];
export function partPompe(cm) {
  for (let i = 1; i < PART.length; i++) {
    const [a, pa] = PART[i - 1], [b, pb] = PART[i];
    if (cm >= a && cm <= b) return pa + (pb - pa) * (cm - a) / (b - a);
  }
  return null;
}
export const kiloPompe = (poids, cm) => (poids && partPompe(cm) ? Math.round(poids * partPompe(cm)) : null);
// 1,4 à 2 g par kilo et par jour pour une personne qui s'entraîne (société internationale de nutrition sportive, 2017).
export const proteines = poids => (poids ? [1.4, 2].map(x => Math.round(poids * x / 5) * 5) : null);
