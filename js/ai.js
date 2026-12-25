// Seul fichier qui parle à une IA. Pour passer un jour à Claude : réécrire `generate`, rien d'autre.
import { getKey } from './store.js';
export const MODELE = 'gemini-4-hydrogen';
export const FOURNISSEUR = 'Google (Gemini)';

export class AIError extends Error { constructor(code) { super(code); this.code = code; } }
export const MESSAGES = {
  cle: "Il n'y a pas encore de clé Gemini dans les réglages.",
  mauvaise: "La clé Gemini ne marche pas. Vérifie-la dans les réglages.",
  limite: 'La limite gratuite est atteinte pour le moment. Réessaie plus tard.',
  reseau: "Il n'y a pas de réseau. Le reste de l'appli marche quand même.",
  modele: "Ce modèle d'IA n'existe pas ou plus. Change son nom dans les réglages.",
  occupe: "Le service de Google est surchargé. Réessaie dans un instant.",
  refus: "Google a refusé la demande. Le modèle choisi ou le pays ne le permet peut-être pas.",
  vide: "L'IA n'a pas donné de réponse utilisable. Réessaie.",
};
export const expliquer = e => MESSAGES[e?.code] || MESSAGES.vide;

// messages : [{ role: 'user' | 'model', text, image? }] ; image : base64 JPEG. Rend l'objet décrit par `schema`.
export async function generate({ system, messages, schema, modele, cle = getKey(), signal = AbortSignal.timeout(60e3) }) {
  if (!cle) throw new AIError('cle');
  if (globalThis.navigator?.onLine === false) throw new AIError('reseau');
  let r;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele || MODELE)}:generateContent`, {
      method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': cle },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map(m => ({ role: m.role, parts: [{ text: m.text }, ...(m.image ? [{ inlineData: { mimeType: 'image/jpeg', data: m.image } }] : [])] })),
        generationConfig: { responseMimeType: 'application/json', responseSchema: schema },
      }),
    });
  } catch { throw new AIError('reseau'); }
  const j = await r.json().catch(() => null);
  if (!r.ok) {
    const m = j?.error?.message || '';
    throw new AIError(r.status === 429 ? 'limite' : r.status === 404 ? 'modele' : r.status >= 500 ? 'occupe' : r.status === 401 || r.status === 403 || /api key/i.test(m) ? 'mauvaise' : 'refus');
  }
  try { return JSON.parse(j.candidates[0].content.parts.filter(p => p.text && !p.thought).map(p => p.text).join('')); }
  catch { throw new AIError('vide'); }
}
