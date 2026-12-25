// Dessins des mouvements : une silhouette arrondie (position d'arrivée) et son ombre rose (position de départ).
// Points : [tête, épaule, coude, main, bassin, genou, pied] ; `b` : seconde jambe [genou, pied].
const S = 168;
const D = {
  poignets: { a: [[166, 104], [148, 116], [150, 142], [150, 166], [84, 122], [80, 165], [48, 166]], z: [[182, 104], [164, 116], [158, 142], [150, 166], [98, 122], [80, 165], [48, 166]] },
  epaules: { a: [[120, 42], [120, 66], [136, 88], [146, 110], [120, 108], [120, 138], [120, 166]], z: [[120, 42], [120, 66], [140, 46], [154, 22], [120, 108], [120, 138], [120, 166]] },
  tirage_facile: { a: [[108, 60], [112, 82], [138, 76], [164, 70], [102, 118], [98, 142], [96, 166]], z: [[130, 50], [130, 74], [142, 94], [160, 72], [112, 114], [102, 140], [96, 166]], anneau: [162, 71] },
  handstand: { a: [[150, 138], [158, 116], [158, 142], [158, 166], [170, 72], [178, 48], [186, 24]], z: [[158, 138], [168, 116], [166, 142], [164, 166], [178, 72], [184, 46], [189, 20]], mur: 194 },
  descente: { a: [[122, 17], [112, 46], [131, 66], [132, 34], [110, 90], [124, 114], [106, 130]], z: [[103, 62], [112, 81], [125, 58], [132, 34], [110, 123], [122, 145], [102, 158]], barre: 34 },
  pompes: { a: [[184, 68], [164, 80], [170, 101], [174, 122], [108, 118], [72, 142], [38, 166]], z: [[180, 98], [158, 106], [138, 96], [174, 122], [104, 132], [70, 149], [38, 166]], support: [162, 124, 54] },
  tirage: { a: [[178, 104], [160, 116], [158, 94], [156, 72], [112, 140], [84, 153], [54, 166]], z: [[172, 70], [152, 84], [172, 98], [156, 74], [106, 122], [80, 144], [54, 166]], anneau: [156, 73] },
  descente_pompe: { a: [[186, 98], [166, 106], [168, 136], [170, 166], [112, 128], [76, 146], [40, 164]], z: [[190, 146], [168, 152], [146, 138], [170, 166], [112, 156], [76, 160], [40, 164]] },
  gainage: { a: [[52, 156], [74, 158], [48, 158], [22, 158], [122, 160], [160, 162], [196, 163]], z: [[58, 134], [78, 146], [54, 126], [32, 110], [122, 160], [160, 146], [198, 132]] },
  respiration: { a: [[50, 154], [74, 158], [96, 152], [112, 140], [126, 160], [152, 122], [172, 165]], z: [[50, 154], [74, 158], [94, 146], [112, 132], [126, 160], [152, 122], [172, 165]] },
  chat: { a: [[172, 104], [150, 118], [150, 142], [150, 166], [84, 118], [80, 165], [48, 166]], z: [[164, 130], [150, 114], [150, 142], [150, 166], [84, 118], [80, 165], [48, 166]], dos: [[150, 114], [116, 84], [84, 118]] },
  hanches: { a: [[108, 52], [108, 76], [126, 94], [144, 112], [106, 122], [150, 122], [150, 166]], z: [[122, 56], [122, 80], [138, 98], [152, 114], [122, 128], [160, 124], [150, 166]], b: [[78, 162], [44, 166]] },
  pectoraux: { a: [[126, 44], [128, 68], [154, 70], [186, 66], [126, 110], [126, 138], [124, 166]], z: [[108, 46], [114, 70], [146, 66], [186, 66], [118, 110], [122, 138], [122, 166]], mur: 192, b: [[108, 138], [92, 166]] },
  enfant: { a: [[150, 104], [132, 110], [148, 136], [160, 166], [74, 126], [94, 165], [54, 166]], z: [[146, 152], [124, 146], [152, 160], [184, 166], [66, 142], [94, 165], [54, 166]] },
};
D.test_traction = { ...D.descente, a: D.descente.z, z: D.descente.a };
D.test_pompe = D.descente_pompe;
D.traction = D.test_traction;
D.suspension = { a: [[112, 64], [120, 82], [126, 58], [132, 34], [118, 124], [118, 144], [116, 162]], z: [[116, 60], [122, 78], [127, 56], [132, 34], [120, 120], [120, 142], [118, 160]], barre: 34 };
D.pompe_genoux = { a: [[180, 92], [160, 102], [164, 134], [166, 166], [110, 132], [72, 164], [48, 144]], z: [[184, 144], [162, 150], [142, 136], [166, 166], [110, 156], [72, 164], [48, 144]] };

const pt = p => p.join(' ');
function corps(p, cls, b, dos) {
  const [t, e, c, m, h, g, a] = p;
  const tronc = dos ? `M${pt(dos[0])}Q${pt(dos[1])} ${pt(dos[2])}` : `M${pt(e)}L${pt(h)}`;
  return `<g class="${cls}">${b ? `<path d="M${pt(h)}L${pt(b[0])}L${pt(b[1])}"/>` : ''}<path d="${tronc}"/><path d="M${pt(h)}L${pt(g)}L${pt(a)}"/><path d="M${pt(e)}L${pt(c)}L${pt(m)}"/><circle cx="${t[0]}" cy="${t[1]}" r="10.5"/></g>`;
}
export function dessin(ex) {
  const d = D[ex];
  const decor = [`<path d="M12 ${S + 4}H228"/>`];
  if (d.mur) decor.push(`<path d="M${d.mur + 4} 8V${S + 4}"/>`);
  if (d.barre) decor.push(`<path d="M76 ${d.barre}H164"/>`);
  if (d.support) decor.push(`<rect x="${d.support[0]}" y="${d.support[1] + 3}" width="${d.support[2]}" height="${S + 1 - d.support[1]}" rx="6"/>`);
  if (d.anneau) decor.push(`<path d="M${d.anneau[0]} 4V${d.anneau[1] - 9}"/><circle cx="${d.anneau[0]}" cy="${d.anneau[1]}" r="8"/>`);
  return `<svg class="dessin" viewBox="0 0 240 180" role="img" aria-label="Dessin du mouvement"><g class="decor">${decor.join('')}</g>${corps(d.a, 'ombre', d.b)}${corps(d.z, 'corps', d.b, d.dos)}</svg>`;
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
