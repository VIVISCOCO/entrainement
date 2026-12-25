// Petit serveur qui imite GitHub Pages : l'appli vit sous /entrainement/.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', wasm: 'application/wasm', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
export const servir = (port = 0, remplace = {}) => new Promise(ok => {
  const s = createServer(async (q, r) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (!p.startsWith('/entrainement/') || p.includes('..')) return r.writeHead(404).end();
    const f = p.slice(14) || 'index.html';
    try {
      const corps = remplace[f] ?? await readFile(new URL('../' + f, import.meta.url));
      r.writeHead(200, { 'content-type': (TYPES[f.split('.').pop()] || 'application/octet-stream') + (/\.(html|m?js|css)$/.test(f) ? '; charset=utf-8' : '') }).end(corps);
    } catch { r.writeHead(404).end(); }
  }).listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/entrainement/`, stop: () => { s.closeAllConnections(); s.close(); }, remplace }));
});
if (process.argv[1]?.endsWith('serveur.mjs')) servir(Number(process.argv[2]) || 8123).then(s => console.log(s.url));
