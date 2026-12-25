// Fabrique sw.js : liste des fichiers à garder hors réseau et numéro de version tiré de leur contenu.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const racine = new URL('../', import.meta.url);
const lister = d => readdirSync(new URL(d, racine)).filter(f => !/LICENSE/.test(f)).sort().map(f => d + f);
const lu = f => { const b = readFileSync(new URL(f, racine)); return /\.(png|woff2|wasm|task)$/.test(f) ? b : Buffer.from(b.toString('utf8').replace(/\r\n/g, '\n')); };
const empreinte = (fichiers, plus = '') => { const h = createHash('sha256').update(plus); for (const f of fichiers) h.update(f).update(lu(f)); return h.digest('hex').slice(0, 10); };

export function fabriquer() {
  const base = ['index.html', 'manifest.webmanifest', ...lister('css/'), ...lister('js/'), ...lister('fonts/'), ...lister('icons/')], camera = lister('vendor/');
  const modele = lu('tools/sw.modele.js').toString();
  return modele.replace('__VERSION__', 'entrainement-v-' + empreinte(base, modele)).replace('__LOURD__', empreinte(camera)).replace('__BASE__', JSON.stringify(base)).replace('__CAMERA__', JSON.stringify(camera));
}
if (process.argv[1]?.endsWith('sw.mjs')) { writeFileSync(new URL('sw.js', racine), fabriquer()); console.log('sw.js écrit'); }
