import { h, btn, ask, toast, stepper, link } from './ui.js';
import { chercher, fourchette, ajouter, openFoodFacts, lireIA, SCHEMA, SYSTEME, borne } from './meals.js';
import { generate, expliquer, MESSAGES } from './ai.js';
import { getKey } from './store.js';
import { SRC } from './sources.js';
import { proteines } from './corps.js';

const de = ([a, b], u) => `${a} à ${b} ${u}`;
const virgule = n => String(Math.round(n * 10) / 10).replace('.', ',');
async function reduire(file, cote = 1024) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url; await img.decode();
    const k = Math.min(1, cote / Math.max(img.naturalWidth, img.naturalHeight));
    const c = h('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); // redessiner enlève aussi le lieu et la date de la photo
    return c.toDataURL('image/jpeg', 0.8).split(',')[1];
  } finally { URL.revokeObjectURL(url); }
}

export function repas(app) {
  const { state, today } = app, b = app.assiette ||= { items: [], photo: false, attente: false };
  const analyser = async f => {
    b.attente = true; app.render();
    try {
      const image = await reduire(f).catch(() => { throw { code: 'photo' }; });
      const items = lireIA(await generate({ system: SYSTEME, schema: SCHEMA, modele: state.profile.modele, messages: [{ role: 'user', text: 'Voici mon repas.', image }] }));
      b.items.push(...items); b.photo ||= items.length > 0;
      if (!items.length) toast('Je n’ai pas reconnu d’aliment. Ajoute-les à la main.', 5000);
    } catch (e) { toast(`${e.code === 'photo' ? 'Cette photo ne se lit pas.' : expliquer(e)} Tu peux saisir ton repas à la main.`, 7000); }
    b.attente = false;
    if (app.route === 'repas') app.render();
  };
  const photo = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { const f = photo.files[0]; photo.value = ''; if (f) analyser(f); } });
  const prendre = async () => {
    if (!getKey()) return toast(`${MESSAGES.cle} Tu peux saisir ton repas à la main.`, 6000);
    if (!state.vu.photo) {
      if (!await ask('Avant ta première photo', ['La photo est envoyée à Google, qui fournit l’IA. Avec l’offre gratuite, Google peut s’en servir pour améliorer ses produits, et des personnes peuvent la voir.', 'Photographie seulement l’assiette, sans visage.'], [['J’ai compris', true, 'plein'], ['Annuler', null]])) return;
      state.vu.photo = true; app.commit();
    }
    photo.click();
  };

  const total = h('div');
  const compter = () => {
    const sans = b.items.filter(i => i.kcal == null).length, f = fourchette(b.items, b.photo);
    total.replaceChildren(h('div', { class: 'fourchette' }, de(f.kcal, 'kcal')), h('p', null, `${de(f.prot, 'g')} de protéines`));
    if (sans) total.append(h('p', { class: 'petit' }, sans > 1 ? `${sans} aliments ne sont pas dans la table et ne comptent pas. Remplace-les avec la recherche.` : 'Un aliment n’est pas dans la table et ne compte pas. Remplace-le avec la recherche.'));
  };
  compter();
  const retirer = i => { b.items.splice(b.items.indexOf(i), 1); if (!b.items.length) b.photo = false; app.render(); };
  const ligne = i => h('div', { class: 'ligne-repas' },
    h('div', { class: 'entete' }, h('div', null, h('strong', null, i.nom), h('small', null, i.kcal == null ? 'Pas trouvé dans la table' : `${Math.round(i.kcal)} kcal et ${virgule(i.prot)} g de protéines pour 100 g`)), h('button', { type: 'button', class: 'mini', onclick: () => retirer(i) }, 'Retirer')),
    stepper(i.g, { min: 5, max: 2000, pas: i.g <= 40 ? 5 : 10, unite: 'g', label: i.nom, onchange: v => { i.g = v; compter(); } }));

  const mettre = ({ nom, g, kcal, prot }) => { b.items.push({ nom, g, kcal, prot }); app.render(); };
  const montre = l => l.map(f => btn([f.nom, h('small', null, `${Math.round(f.kcal)} kcal pour 100 g`)], () => mettre(f), 'doux'));
  const res = h('div', { class: 'resultats' });
  const emballe = async v => {
    res.replaceChildren(h('p', { class: 'petit' }, 'Recherche…'));
    try { const r = await openFoodFacts(v); res.replaceChildren(...(r.length ? montre(r) : [h('p', { class: 'petit' }, 'Aucun produit trouvé.')])); }
    catch { res.replaceChildren(h('p', { class: 'petit' }, 'Open Food Facts ne répond pas, il faut du réseau. La table intégrée marche toujours.')); }
  };
  const q = h('input', { type: 'text', placeholder: 'riz, poulet, yaourt…', 'aria-label': 'Chercher un aliment', oninput: () => {
    const v = q.value.trim();
    res.replaceChildren(...montre(chercher(v)));
    if (v.length > 2) res.append(btn('Chercher un produit emballé', () => emballe(v), 'lien'));
  } });
  const main = async () => {
    const nom = h('input', { type: 'text' }), kcal = h('input', { type: 'number', inputmode: 'decimal', min: '0' }), prot = h('input', { type: 'number', inputmode: 'decimal', min: '0' });
    if (!await ask('Saisir à la main', [h('label', { class: 'champ' }, 'Nom', nom), h('label', { class: 'champ' }, 'Calories pour 100 g', kcal), h('label', { class: 'champ' }, 'Protéines pour 100 g', prot)], [['Ajouter', true, 'plein'], ['Annuler', null]])) return;
    if (!nom.value.trim() || kcal.value === '') return toast('Il manque le nom ou les calories.');
    mettre({ nom: nom.value.trim().slice(0, 60), kcal: borne(kcal.value, 0, 900), prot: borne(prot.value, 0, 100), g: 100 });
  };
  const enregistrer = () => { state.repas.push({ id: Date.now(), date: today, photo: b.photo, items: b.items }); app.assiette = null; app.commit(); app.render(); toast('Repas enregistré.'); };
  const jour = state.repas.filter(r => r.date === today), somme = ajouter(jour.map(r => fourchette(r.items, r.photo)));

  return h('main', null, h('h1', null, 'Ton repas'),
    h('section', { class: 'carte' }, photo, b.attente ? h('div', { class: 'vide', role: 'status' }, 'L’IA regarde ton assiette. Cela peut prendre une vingtaine de secondes.') : btn('Prendre en photo', prendre, 'plein gros'),
      h('p', { class: 'petit', style: 'margin-top:12px' }, 'Il faut du réseau. La photo part chez Google : cadre seulement l’assiette.'),
      h('label', { class: 'champ' }, 'Ou cherche un aliment', q), res, btn('Saisir à la main', main, 'lien')),
    b.items.length > 0 && h('section', { class: 'carte' }, h('h2', null, 'Dans l’assiette'), b.photo && h('p', { class: 'petit' }, 'Vérifie les aliments et les quantités : l’IA se trompe souvent.'), b.items.map(ligne), h('div', { style: 'padding-top:14px;border-top:1px solid var(--trait)' }, total), h('div', { class: 'pile' }, btn('Enregistrer ce repas', enregistrer, 'plein', { disabled: b.attente }))),
    h('section', { class: 'carte' }, h('h2', null, 'Aujourd’hui'),
      jour.length ? [h('div', { class: 'fourchette' }, de(somme.kcal, 'kcal')), h('p', null, `${de(somme.prot, 'g')} de protéines`), jour.map(r => h('div', { class: 'entete', style: 'padding-top:8px' }, h('span', { style: 'padding-top:10px' }, r.items.map(i => i.nom).join(', ')), h('button', { type: 'button', class: 'mini', onclick: () => { state.repas = state.repas.filter(x => x !== r); app.commit(); app.render(); } }, 'Retirer')))]
        : h('div', { class: 'vide' }, 'Rien de noté aujourd’hui.'),
      proteines(state.profile.poids) && h('p', { style: 'margin-top:12px' }, `Repère pour toi : ${de(proteines(state.profile.poids), 'g')} de protéines par jour aident à récupérer. `, link('Source', SRC.proteines[1]), h('small', null, 'Un repère, pas un objectif. Avec une maladie des reins, demande d’abord à un médecin.')),
      h('p', { class: 'petit', style: 'margin-top:12px' }, 'Le but est de voir si tu manges assez pour récupérer. Si tu as faim ou si la fatigue s’installe, mange davantage.')),
    h('p', { class: 'petit' }, 'Ce sont des fourchettes, jamais des chiffres exacts. Dans ', link('une étude sur 52 photos', SRC.photos[1]), ', les meilleures IA testées se trompaient d’environ 36 % en moyenne et sous-estimaient les grosses portions. Valeurs : ', link('Anses, table Ciqual 2020', 'https://doi.org/10.5281/zenodo.4770600'), ' et ', link('Open Food Facts', 'https://world.openfoodfacts.org'), '.'));
}
