// Nouvelle version en ligne ? Chaque envoi remplace les fichiers du jeu, dont le nom change : si le nôtre a disparu, il y a mieux.
// En HEAD, pour ne pas passer par la copie hors ligne (sw.js), qui mélangerait deux versions.
export const NUMERO = 'v2.2'; // montré dans Réglages : à changer à chaque mise en ligne
/** prete() : vrai dès qu'une nouvelle version attend. */
export function creerVersion(doc = document, cherche = fetch) {
  const nous = [...doc.querySelectorAll('script[type="module"][src], link[rel="stylesheet"][href]')].map((e) => e.src || e.href).filter((u) => u.includes('/assets/'));
  let neuve = false;
  let dernier = -1e9;
  async function regarde() {
    if (neuve || !nous.length || doc.visibilityState !== 'visible' || Date.now() - dernier < 60e3) return;
    dernier = Date.now();
    try {
      for (const u of nous) if ((await cherche(u, { method: 'HEAD', cache: 'no-store' })).status === 404) neuve = true;
    } catch { /* hors ligne : on réessaiera */ }
  }
  doc.addEventListener('visibilitychange', regarde);
  setInterval(regarde, 10 * 60e3);
  setTimeout(regarde, 5000);
  return { prete: () => neuve };
}
