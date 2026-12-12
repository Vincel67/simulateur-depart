// Extraction du texte d'un PDF, ligne par ligne, avec pdf.js (Mozilla, licence Apache 2.0).
// Tourne dans le navigateur : le fichier ne quitte jamais l'appareil de l'utilisateur.

/**
 * Regroupe les morceaux de texte d'une page en lignes (même ordonnée), triées de haut en bas,
 * chaque ligne étant ses morceaux séparés par « | » de gauche à droite.
 */
export function regrouperEnLignes(items) {
  const lignes = [];
  for (const it of items) {
    const texte = it.str.trim();
    if (!texte) continue;
    const x = it.transform[4];
    const y = it.transform[5];
    let ligne = lignes.find((l) => Math.abs(l.y - y) < 3);
    if (!ligne) lignes.push((ligne = { y, morceaux: [] }));
    ligne.morceaux.push({ x, texte });
  }
  return lignes
    .sort((a, b) => b.y - a.y)
    .map((l) => l.morceaux.sort((a, b) => a.x - b.x).map((m) => m.texte).join(" | "));
}

/** Lit toutes les lignes d'un PDF (ArrayBuffer ou Uint8Array) avec un module pdf.js fourni. */
export async function lignesDuPdf(pdfjs, donnees) {
  const doc = await pdfjs.getDocument({ data: donnees, isEvalSupported: false }).promise;
  const lignes = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const contenu = await page.getTextContent();
    lignes.push(...regrouperEnLignes(contenu.items));
  }
  await doc.destroy();
  return lignes;
}
