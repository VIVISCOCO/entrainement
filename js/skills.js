// Compétences à débloquer, une branche par famille. La suivante s'ouvre quand la précédente est validée.
// `etape` relie une compétence à la frise des grandes étapes ; `cm` : hauteur maximale du support.
export const BRANCHES = [
  { id: 'pompes', nom: 'Pompes', liste: [
    { id: 'genoux10', nom: '10 pompes sur les genoux', ex: 'pompe_genoux', kind: 'reps', but: 10 },
    { id: 'pompes60', nom: '5 pompes, support à 60 cm', ex: 'pompes', kind: 'reps', but: 5, cm: 60, aide: 'Règle le support à 60 cm ou plus bas.' },
    { id: 'pompes30', nom: '5 pompes, support à 30 cm', ex: 'pompes', kind: 'reps', but: 5, cm: 30, aide: 'Règle le support à 30 cm ou plus bas.' },
    { id: 'negatives', nom: '4 descentes de pompe de 4 s', ex: 'descente_pompe', kind: 'lent', secs: 4, but: 4 },
    { id: 'pompe1', nom: 'Première pompe complète', ex: 'pompes', dessin: 'test_pompe', kind: 'reps', but: 1, cm: 0, etape: 'pompe1', aide: 'Mains au sol, jambes tendues.' },
    { id: 'pompe3', nom: '3 pompes complètes', ex: 'pompes', dessin: 'test_pompe', kind: 'reps', but: 3, cm: 0, etape: 'pompe3', aide: 'Mains au sol, jambes tendues.' },
    { id: 'pompe5', nom: '5 pompes complètes', ex: 'pompes', dessin: 'test_pompe', kind: 'reps', but: 5, cm: 0, etape: 'pompe5', aide: 'Mains au sol, jambes tendues.' },
  ] },
  { id: 'traction', nom: 'Traction', liste: [
    { id: 'suspension30', nom: '30 s en suspension', ex: 'suspension', kind: 'tenue', but: 30 },
    { id: 'tirage8', nom: '8 tirages inclinés', ex: 'tirage', kind: 'reps', but: 8 },
    { id: 'descente5', nom: '3 descentes de traction de 5 s', ex: 'descente', kind: 'lent', secs: 5, but: 3 },
    { id: 'descente8', nom: '3 descentes de traction de 8 s', ex: 'descente', kind: 'lent', secs: 8, but: 3 },
    { id: 'traction1', nom: 'Première traction', ex: 'traction', kind: 'reps', but: 1, etape: 'traction1', aide: 'Sans appui des pieds : la caméra ne le vérifie pas, à toi d’être honnête.' },
    { id: 'traction3', nom: '3 tractions', ex: 'traction', kind: 'reps', but: 3, aide: 'Sans appui des pieds : la caméra ne le vérifie pas.' },
  ] },
  { id: 'handstand', nom: 'Handstand', liste: [
    { id: 'mur20', nom: '20 s ventre face au mur', ex: 'handstand', kind: 'tenue', but: 20 },
    { id: 'mur40', nom: '40 s ventre face au mur', ex: 'handstand', kind: 'tenue', but: 40 },
    { id: 'libre', nom: 'Handstand sans mur, 5 s', ex: 'handstand', kind: 'tenue', but: 5, libre: true, etape: 'libre', aide: 'Loin du mur, avec de la place pour redescendre. La caméra ne voit pas le mur : à toi d’être honnête.' },
    { id: 'libre10', nom: 'Handstand sans mur, 10 s', ex: 'handstand', kind: 'tenue', but: 10, libre: true, aide: 'Loin du mur, avec de la place pour redescendre.' },
  ] },
  { id: 'gainage', nom: 'Gainage', liste: [
    { id: 'hollow20', nom: 'Hollow body, 20 s', ex: 'gainage', kind: 'tenue', but: 20 },
    { id: 'hollow30', nom: 'Hollow body, 30 s', ex: 'gainage', kind: 'tenue', but: 30 },
    { id: 'hollow45', nom: 'Hollow body, 45 s', ex: 'gainage', kind: 'tenue', but: 45 },
  ] },
];
export const TOUTES = BRANCHES.flatMap(b => b.liste);

// Réussir plus dur vaut pour les paliers d'avant. `faite` : { date, camera } ou null ; `camera` faux = notée par elle ou par un test.
export function arbre(state) {
  const preuve = c => {
    if (state.competences[c.id]) return state.competences[c.id];
    const [k, n] = { pompe1: ['pompe', 1], pompe3: ['pompe', 3], pompe5: ['pompe', 5], traction1: ['traction', 1], traction3: ['traction', 3] }[c.id] || [];
    const s = k && state.sessions.find(x => (x.test?.[k] || 0) >= n), date = s?.date || (c.etape && state.milestones[c.etape]);
    return date ? { date, camera: false } : null;
  };
  return BRANCHES.map(b => {
    const p = b.liste.map(preuve), dernier = p.findLastIndex(Boolean);
    return { ...b, liste: b.liste.map((c, i) => ({ ...c, faite: p[i] || (i < dernier ? { ...p[dernier], implicite: true } : null), ouverte: i === dernier + 1 })) };
  });
}
export const prochaines = state => arbre(state).flatMap(b => b.liste.filter(c => c.ouverte));
export const nombre = state => arbre(state).flatMap(b => b.liste).filter(c => c.faite).length;

export function debloquer(state, c, date, camera) {
  const etape = !!c.etape && !state.milestones[c.etape]; // une étape déjà notée à la main garde sa date, même si la compétence est retirée
  if (!state.competences[c.id]?.camera) state.competences[c.id] = { date, camera, etape: etape || !!state.competences[c.id]?.etape };
  if (etape) state.milestones[c.etape] = date;
}
export function retirer(state, c) {
  if (state.competences[c.id]?.etape) delete state.milestones[c.etape];
  delete state.competences[c.id];
}
// Pendant une séance filmée : quelle compétence ouverte cette série vient-elle de prouver ?
export const prouvee = (state, serie, valide) => prochaines(state).find(c => !c.libre && !serie.facile && c.ex === serie.ex && !(c.cm < serie.cm) && valide(c)) || null;
