// Dates locales « AAAA-MM-JJ ». Midi évite les surprises du changement d'heure.
const p = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
export const toDate = s => new Date(s + 'T12:00:00');
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
export const weekday = s => toDate(s).getDay(); // 0 = dimanche
export const monday = s => addDays(s, -((weekday(s) + 6) % 7));
export const joli = (s, opt = { weekday: 'long', day: 'numeric', month: 'long' }) => toDate(s).toLocaleDateString('fr-FR', opt);
export const court = s => joli(s, { day: 'numeric', month: 'short' });
