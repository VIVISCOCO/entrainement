// Fabrique les icônes PNG : une silhouette en handstand, même trait que les dessins.
import { chromium } from 'playwright';
const b = await chromium.launch(), p = await b.newPage();
for (const n of [180, 192, 512]) {
  await p.setViewportSize({ width: n, height: n });
  await p.setContent(`<style>body{margin:0}</style><svg style="display:block" width="${n}" height="${n}" viewBox="0 0 100 100"><rect width="100" height="100" fill="#b0375f"/><g fill="none" stroke="#fffaf5" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M50 56Q53 44 50 34M50 34L42 18M50 34L61 21M50 56L39 78M50 56L61 78"/></g><circle cx="50" cy="70" r="5.8" fill="#fffaf5"/></svg>`);
  await p.screenshot({ path: `icons/icone-${n}.png` });
}
await b.close();
