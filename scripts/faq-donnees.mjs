// Données structurées FAQPage (schema.org) tirées des <details> de site/faq.html.
// La page reste la source : après toute modification de la FAQ, lancer `npm run faq`.
// Un test (tests/referencement.test.js) échoue si les données ne suivent plus la page.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DEBUT = '<!-- faq-donnees:debut (généré par npm run faq, ne pas éditer) -->';
const FIN = '<!-- faq-donnees:fin -->';
// Questions écartées : leur réponse n'a de sens que sur la page (lien assemblé par JavaScript).
const ECARTEES = ['Comment proposer une amélioration ou signaler une erreur ?'];

const entites = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
const texte = (h) => h
  .replace(/<\/(p|li)>\s*/g, '$& ')
  .replace(/<[^>]+>/g, '')
  .replace(/&[a-z#0-9]+;/g, (e) => entites[e] ?? e)
  .replace(/\s+/g, ' ')
  .trim();

export function donneesFaq(html) {
  const questions = [];
  for (const [, q, r] of html.matchAll(/<details><summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)) {
    const nom = texte(q);
    if (ECARTEES.includes(nom)) continue;
    questions.push({ '@type': 'Question', name: nom, acceptedAnswer: { '@type': 'Answer', text: texte(r) } });
  }
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: questions };
}

export function blocFaq(html) {
  return `${DEBUT}\n<script type="application/ld+json">\n${JSON.stringify(donneesFaq(html), null, 1)}\n</script>\n${FIN}`;
}

export function blocPresent(html) {
  const i = html.indexOf(DEBUT), j = html.indexOf(FIN);
  return i < 0 || j < 0 ? null : html.slice(i, j + FIN.length);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const chemin = new URL('../site/faq.html', import.meta.url);
  let html = readFileSync(chemin, 'utf8');
  const actuel = blocPresent(html);
  const neuf = blocFaq(html);
  html = actuel ? html.replace(actuel, neuf) : html.replace('</head>', `${neuf}\n</head>`);
  writeFileSync(chemin, html);
  console.log(`${donneesFaq(html).mainEntity.length} questions dans les données structurées.`);
}
