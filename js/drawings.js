// Illustrations animées des mouvements, vues de côté : `a` position de départ, `z` position d'arrivée.
// Points : [tête, épaule, coude, main, bassin, genou, pied] ; `b` : seconde jambe [genou, pied] ; `dos` : arrondi du dos à l'arrivée ;
// `face` -1 : le visage regarde de l'autre côté ; `anneau` : les mains tiennent des anneaux accrochés à cet endroit.
const S = 168;
const D = {
  poignets: { a: [[166, 104], [148, 116], [150, 142], [150, 166], [84, 122], [80, 165], [48, 166]], z: [[182, 104], [164, 116], [158, 142], [150, 166], [98, 122], [80, 165], [48, 166]] },
  epaules: { a: [[120, 42], [120, 66], [136, 88], [146, 110], [120, 108], [120, 138], [120, 166]], z: [[120, 42], [120, 66], [140, 46], [154, 22], [120, 108], [120, 138], [120, 166]] },
  tirage_facile: { a: [[92, 58], [97, 83], [122, 84], [147, 82], [111, 118], [122, 142], [132, 166]], z: [[122, 50], [122, 75], [131, 98], [150, 82], [126, 113], [130, 140], [132, 166]], anneau: 152 },
  handstand: { face: -1, a: [[150, 138], [158, 116], [158, 142], [158, 166], [170, 72], [178, 48], [186, 24]], z: [[158, 138], [168, 116], [166, 142], [164, 166], [178, 72], [184, 46], [189, 20]], mur: 194 },
  descente: { dur: 6, a: [[122, 17], [112, 46], [131, 66], [132, 34], [110, 90], [124, 114], [106, 130]], z: [[103, 62], [112, 81], [125, 58], [132, 34], [110, 123], [122, 145], [102, 158]], barre: 34 },
  pompes: { a: [[184, 68], [164, 80], [160, 101], [166, 122], [108, 118], [72, 142], [38, 166]], z: [[180, 98], [158, 106], [138, 98], [166, 122], [104, 132], [70, 149], [38, 166]], support: [148, 124, 54] },
  tirage: { face: -1, a: [[201, 124], [178, 131], [172, 110], [166, 88], [126, 148], [99, 157], [70, 166]], z: [[172, 74], [154, 90], [160, 111], [139, 95], [114, 126], [92, 146], [70, 166]], anneau: 154 },
  descente_pompe: { dur: 6, a: [[186, 98], [166, 106], [168, 136], [170, 166], [112, 128], [76, 146], [40, 164]], z: [[190, 146], [168, 152], [146, 138], [170, 166], [112, 156], [76, 160], [40, 164]] },
  gainage: { a: [[52, 156], [74, 158], [48, 158], [22, 158], [122, 160], [160, 162], [196, 163]], z: [[58, 134], [78, 146], [54, 126], [32, 110], [122, 160], [160, 146], [198, 132]] },
  respiration: { a: [[50, 154], [74, 158], [96, 152], [112, 140], [126, 160], [152, 122], [172, 165]], z: [[50, 154], [74, 158], [94, 146], [112, 132], [126, 160], [152, 122], [172, 165]] },
  chat: { a: [[172, 104], [150, 118], [150, 142], [150, 166], [84, 118], [80, 165], [48, 166]], z: [[164, 130], [150, 114], [150, 142], [150, 166], [84, 118], [80, 165], [48, 166]], dos: -26 },
  hanches: { a: [[108, 52], [108, 76], [126, 94], [144, 112], [106, 122], [150, 122], [150, 166]], z: [[122, 56], [122, 80], [138, 98], [152, 114], [122, 128], [160, 124], [150, 166]], b: [[78, 162], [44, 166]] },
  pectoraux: { a: [[126, 44], [128, 68], [154, 70], [186, 66], [126, 110], [126, 138], [124, 166]], z: [[108, 46], [114, 70], [146, 66], [186, 66], [118, 110], [122, 138], [122, 166]], mur: 192, b: [[108, 138], [92, 166]] },
  enfant: { a: [[150, 104], [132, 110], [148, 136], [160, 166], [74, 126], [94, 165], [54, 166]], z: [[146, 152], [124, 146], [152, 160], [184, 166], [66, 142], [94, 165], [54, 166]] },
};
D.test_traction = { ...D.descente, a: D.descente.z, z: D.descente.a };
D.test_pompe = D.descente_pompe;
D.traction = D.test_traction;
D.suspension = { a: [[112, 60], [120, 78], [126, 54], [132, 30], [118, 118], [126, 140], [110, 156]], z: [[116, 56], [122, 74], [127, 52], [132, 30], [120, 114], [128, 136], [113, 153]], barre: 30 };
D.pompe_genoux = { a: [[180, 92], [160, 102], [164, 134], [166, 166], [110, 132], [72, 164], [48, 144]], z: [[184, 144], [162, 150], [142, 136], [166, 166], [110, 156], [72, 164], [48, 144]] };

// Avec des anneaux, les mêmes gestes se font aux anneaux plutôt qu'à la barre ou sur un support.
const AUX_ANNEAUX = ['pompes', 'descente', 'test_traction', 'traction', 'suspension'];

const f1 = n => n.toFixed(1), ecart = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const mix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
const cote = (o, p, m) => (p[0] - o[0]) * (m[1] - o[1]) - (p[1] - o[1]) * (m[0] - o[0]);
// Coude ou genou entre deux points fixes : les os gardent leur longueur pendant le mouvement.
function pli(o, p, l1, l2, sens) {
  const d = Math.min(ecart(o, p), l1 + l2 - 0.01) || 0.01, x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * sens;
  const u = [(p[0] - o[0]) / d, (p[1] - o[1]) / d];
  return [o[0] + u[0] * x - u[1] * y, o[1] + u[1] * x + u[0] * y];
}
function pose(a, z, k) {
  const p = a.map((q, i) => mix(q, z[i], k));
  for (const [o, m, f] of [[1, 2, 3], [4, 5, 6]]) {
    const ca = cote(a[o], a[f], a[m]), cz = cote(z[o], z[f], z[m]), l = (i, j) => ecart(a[i], a[j]) + (ecart(z[i], z[j]) - ecart(a[i], a[j])) * k;
    p[m] = pli(p[o], p[f], l(o, m), l(m, f), Math.sign(Math.abs(ca) > Math.abs(cz) ? ca : cz) || 1);
  }
  return p;
}
// Membre arrondi, plus large d'un côté que de l'autre.
function membre(p, q, r1, r2) {
  const d = ecart(p, q) || 1, n = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d], b = (c, r, s) => `${f1(c[0] + n[0] * r * s)} ${f1(c[1] + n[1] * r * s)}`;
  return `M${b(p, r1, 1)}L${b(q, r2, 1)}A${r2} ${r2} 0 0 0 ${b(q, r2, -1)}L${b(p, r1, -1)}A${r1} ${r1} 0 0 0 ${b(p, r1, 1)}Z`;
}
function buste(e, h, bosse) {
  const d = ecart(e, h) || 1, n = [-(h[1] - e[1]) / d, (h[0] - e[0]) / d], m = mix(e, h, 0.55), b = (c, r, plus = 0) => `${f1(c[0] + n[0] * (r + plus))} ${f1(c[1] + n[1] * (r + plus))}`;
  return `M${b(e, 7.5)}Q${b(m, 4.5, bosse)} ${b(h, 8)}A8 8 0 0 0 ${b(h, -8)}Q${b(m, -4.5, bosse)} ${b(e, -7.5)}A7.5 7.5 0 0 0 ${b(e, 7.5)}Z`;
}
// Toutes les formes d'une position, du fond vers l'avant : [classe, attributs].
function formes(d, k, anneaux) {
  const p = pose(d.a, d.z, k), [t, e, c, m, h, g, a] = p, loin = q => [q[0] + 5, q[1] - 2], r = (cls, [x, y], rayon) => [cls, { cx: f1(x), cy: f1(y), r: rayon }, 'circle'], j = (cls, ...x) => [cls, { d: membre(...x) }];
  const [g2, a2] = d.b || [loin(g), loin(a)], l = ecart(e, t) || 1, u = [(t[0] - e[0]) / l, (t[1] - e[1]) / l], v = [-u[1] * (d.face || 1), u[0] * (d.face || 1)];
  const tete = (x, y) => [t[0] + u[0] * x + v[0] * y, t[1] + u[1] * x + v[1] * y], pied = (q, o) => { const w = ecart(o, q) || 1, s = [(q[0] - o[0]) / w, (q[1] - o[1]) / w]; return Math.abs(s[1]) > 0.75 ? [q[0] + 8 * (d.face || 1) * Math.sign(s[1]), q[1]] : [q[0] + s[0] * 2, Math.min(q[1] + 1, S - 3)]; };
  const sangle = (cls, q) => [cls, { d: `M${f1(d.anneau || q[0])} 2L${f1(q[0])} ${f1(q[1] - 8)}` }];
  return [
    ...(anneaux ? [sangle('sangle', loin(m)), r('anneau', loin(m), 7.5)] : []),
    j('bras2', e, loin(c), 4.6, 3.8), j('bras2', loin(c), loin(m), 3.8, 3),
    j('jambe2', h, g2, 7.4, 5.2), j('jambe2', g2, a2, 5.2, 3.4), j('pied2', a2, pied(a2, g2), 3.4, 2.6),
    r('cheveux', tete(9, -8), 4.6), r('cheveux', tete(1.5, -1.5), 10), j('peau', e, tete(-3, 0), 4, 3.6), r('peau', tete(-1, 2), 8.4),
    ['haut', { d: buste(e, h, (d.dos || 0) * -k) }], r('jambe', h, 8),
    j('jambe', h, g, 8, 5.6), j('jambe', g, a, 5.6, 3.6), j('pied', a, pied(a, g), 3.8, 2.8),
    ...(anneaux ? [sangle('sangle', m), r('anneau', m, 7.5)] : []),
    j('peau', e, c, 5, 4.1), j('peau', c, m, 4.1, 3.2), r('peau', m, 3.8),
  ];
}
const N = 8, doux = i => (1 - Math.cos(Math.PI * i / N)) / 2, aller = Array.from({ length: N + 1 }, (_, i) => doux(i));
const TEMPS = [0, ...aller, 1, ...aller.toReversed()]; // courte pause à chaque bout
const attrs = o => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');
export function dessin(ex, accroche) {
  const barre = accroche === 'barre', d = { ...D[ex] }, tenus = AUX_ANNEAUX.includes(ex) && !barre, fixe = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (tenus) d.anneau = d.barre = d.support = 0;
  const anneaux = tenus || !!d.anneau;
  const decor = [`<path d="M12 ${S + 4}H228"/>`];
  if (d.mur) decor.push(`<path d="M${d.mur + 4} 8V${S + 4}"/>`);
  if (d.barre) decor.push(`<path d="M76 ${d.barre}H164"/>`);
  if (d.support) decor.push(`<rect x="${d.support[0]}" y="${d.support[1] + 3}" width="${d.support[2]}" height="${S + 1 - d.support[1]}" rx="6"/>`);
  const etapes = fixe ? [] : TEMPS.map(k => formes(d, k, anneaux));
  const corps = k => formes(d, k, anneaux).map(([cls, o, balise = 'path'], i) => {
    const bouge = Object.keys(o).filter(n => etapes.some(f => f[i][1][n] !== o[n])).map(n => `<animate attributeName="${n}" dur="${d.dur || 4}s" repeatCount="indefinite" values="${etapes.map(f => f[i][1][n]).join(';')}"/>`).join('');
    return `<${balise} class="${cls}" ${attrs(o)}>${bouge}</${balise}>`;
  }).join('');
  return `<svg class="dessin" viewBox="0 0 240 180" role="img" aria-label="Illustration du mouvement"><g class="decor">${decor.join('')}</g>${fixe ? `<g class="ombre">${corps(0)}</g>${corps(1)}` : corps(0)}</svg>`;
}

/* ---------- Carte du corps ---------- */
export const NOMS = { epaules: 'épaules', pectoraux: 'poitrine', biceps: 'biceps', avantbras: 'avant-bras', abdos: 'ventre', cuisses: 'cuisses', trapezes: 'haut du dos', dorsaux: 'grand dorsal', triceps: 'triceps' };
const base = `<circle cx="60" cy="20" r="13"/><path d="M53 30h14v10H53z"/><path d="M36 44q24-9 48 0q6 30-4 58q6 14 4 26H36q-2-12 4-26q-10-28-4-58z"/>
<path d="M37 46q-12 3-13 22l-6 30l-4 26l8 2l8-26l8-28zM83 46q12 3 13 22l6 30l4 26l-8 2l-8-26l-8-28z"/><path d="M36 126h23l-3 44l-3 42h-11l-4-42zM84 126H61l3 44l3 42h11l4-42z"/>`;
const face = {
  epaules: '<ellipse cx="34" cy="53" rx="8" ry="9"/><ellipse cx="86" cy="53" rx="8" ry="9"/>',
  pectoraux: '<path d="M44 50q8-3 15 0v16q-9 6-17-2zM76 50q-8-3-15 0v16q9 6 17-2z"/>',
  biceps: '<ellipse cx="30" cy="75" rx="5" ry="12" transform="rotate(12 30 75)"/><ellipse cx="90" cy="75" rx="5" ry="12" transform="rotate(-12 90 75)"/>',
  avantbras: '<ellipse cx="22" cy="104" rx="4.5" ry="13" transform="rotate(12 22 104)"/><ellipse cx="98" cy="104" rx="4.5" ry="13" transform="rotate(-12 98 104)"/>',
  abdos: '<rect x="49" y="72" width="22" height="44" rx="9"/>',
  cuisses: '<ellipse cx="47" cy="152" rx="8" ry="22"/><ellipse cx="73" cy="152" rx="8" ry="22"/>',
};
const dos = {
  trapezes: '<path d="M60 36l18 11q-8 12-18 28q-10-16-18-28z"/>',
  epaules: '<ellipse cx="34" cy="53" rx="8" ry="9"/><ellipse cx="86" cy="53" rx="8" ry="9"/>',
  dorsaux: '<path d="M41 62q8 8 17 18v26q-13-6-15-22zM79 62q-8 8-17 18v26q13-6 15-22z"/>',
  triceps: '<ellipse cx="30" cy="75" rx="5" ry="12" transform="rotate(12 30 75)"/><ellipse cx="90" cy="75" rx="5" ry="12" transform="rotate(-12 90 75)"/>',
};
export function carteCorps(load) {
  const max = Math.max(1, ...Object.values(load));
  const zone = o => Object.entries(o).map(([m, d]) => `<g class="muscle" style="opacity:${load[m] ? 0.35 + 0.65 * load[m] / max : 0}">${d}</g>`).join('');
  return `<svg class="carte-corps" viewBox="0 0 250 236" role="img" aria-label="Muscles travaillés, de face et de dos"><g><g class="base">${base}</g>${zone(face)}</g><g transform="translate(130)"><g class="base">${base}</g>${zone(dos)}</g><text x="60" y="231">face</text><text x="190" y="231">dos</text></svg>`;
}
