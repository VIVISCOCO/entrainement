import { DEFAULT_LEVELS } from './program.js';
import { CORPS, lireCorps } from './corps.js';

const KEY = 'entrainement', KEY_AI = 'entrainement.cle';
export const defaults = () => ({
  v: 1,
  profile: { prenom: '', accroche: 'anneaux', pret: false, bienetre: true, sansPhase: false, evite: [], repas: false, theme: 'auto', modele: '', partage: false, taille: null, poids: null, age: null, partageCorps: false },
  levels: structuredClone(DEFAULT_LEVELS),
  sessions: [], decisions: [], milestones: {}, current: null, report: null, modeSuivant: null,
  cycle: { debuts: [], symptomes: [] }, aides: [], repas: [], chat: [],
  competences: {}, vu: {}, sauvegarde: null, creation: null,
});

const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const ISO = /^\d{4}-\d\d-\d\d$/;
// Complète les champs absents (anciennes versions) et refuse ce qui casserait l'appli.
export function normalize(raw) {
  if (!obj(raw)) throw new Error('Sauvegarde illisible.');
  const d = defaults(), s = { ...d, ...raw };
  for (const k of Object.keys(d)) {
    if (Array.isArray(d[k]) ? !Array.isArray(s[k]) : obj(d[k]) && !obj(s[k])) throw new Error(`Sauvegarde abîmée (${k}).`);
  }
  s.profile = { ...d.profile, ...s.profile };
  for (const k of Object.keys(CORPS)) s.profile[k] = lireCorps(k, s.profile[k]);
  s.cycle = { ...d.cycle, ...s.cycle };
  s.levels = { ...d.levels, ...s.levels };
  const L = s.levels, num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  if (!num(L.descente?.secs, 1, 60) || !num(L.descente?.reps, 1, 20) || !num(L.pompes?.cm, 0, 100) || !num(L.tirage?.n, 0, 4) || !num(L.handstand?.n, 0, 2))
    throw new Error('Sauvegarde abîmée (niveaux).');
  for (const x of s.sessions) if (!obj(x) || !ISO.test(x.date) || !Array.isArray(x.sets) || !obj(x.plan) || !obj(x.levels)) throw new Error('Sauvegarde abîmée (séances).');
  if (!Array.isArray(s.cycle.debuts) || !s.cycle.debuts.every(x => ISO.test(x)) || !Array.isArray(s.cycle.symptomes)) throw new Error('Sauvegarde abîmée (cycle).');
  s.competences = Object.fromEntries(Object.entries(s.competences).filter(([, c]) => obj(c) && ISO.test(c.date)));
  if (s.current && (!Array.isArray(s.current.steps) || !Array.isArray(s.current.sets))) throw new Error('Sauvegarde abîmée (séance en cours).');
  return s;
}
export const toBackup = (state, date) => JSON.stringify({ appli: 'entrainement', date, donnees: state });
export function fromBackup(text) {
  let j;
  try { j = JSON.parse(text); } catch { throw new Error("Ce fichier n'est pas une sauvegarde."); }
  if (j?.appli !== 'entrainement') throw new Error("Ce fichier n'est pas une sauvegarde de l'appli.");
  return normalize(j.donnees);
}

export function load() {
  const text = localStorage.getItem(KEY);
  if (!text) return defaults();
  try { return normalize(JSON.parse(text)); }
  catch { localStorage.setItem(KEY + '.abime', text); return defaults(); } // on garde une copie, on n'efface rien
}
export const save = state => localStorage.setItem(KEY, JSON.stringify(state));
export const wipe = () => { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '.abime'); localStorage.removeItem(KEY_AI); };

// La clé vit à part : elle n'entre donc jamais dans une sauvegarde.
export const getKey = () => localStorage.getItem(KEY_AI) || '';
export const setKey = k => (k ? localStorage.setItem(KEY_AI, k) : localStorage.removeItem(KEY_AI));

/* ---------- Vidéos (IndexedDB) ---------- */
let dbp;
const db = () => dbp ||= new Promise((ok, ko) => {
  const r = indexedDB.open('entrainement', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('videos', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { dbp = null; ko(r.error); };
});
const tx = async (mode, fn) => {
  const d = await db();
  return new Promise((ok, ko) => {
    const t = d.transaction('videos', mode), r = fn(t.objectStore('videos'));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => ko(t.error || r.error);
  });
};
export const videoId = (ex, date) => `${ex}|${date.slice(0, 7)}`;
export const listVideos = () => tx('readonly', s => s.getAll());
export const deleteVideo = id => tx('readwrite', s => s.delete(id));
export const clearVideos = () => tx('readwrite', s => s.clear());
// Octets plutôt que Blob : plus sûr dans IndexedDB sur iPhone.
export async function saveVideo(ex, date, blob) {
  const est = await navigator.storage?.estimate?.();
  if (est?.quota && est.quota - est.usage < blob.size * 2) throw new Error('place');
  const data = await blob.arrayBuffer();
  await tx('readwrite', s => s.put({ id: videoId(ex, date), ex, date, type: blob.type || 'video/mp4', data }));
}
