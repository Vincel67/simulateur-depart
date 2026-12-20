// Pages par convention (référencement, lot 2, 20/12/2026) : les pages publiées doivent être exactement celles que
// produit le moteur. Si une règle ou la bibliothèque officielle change, ce test échoue : lancer npm run pages,
// relire quelques pages, mettre à jour PROFIL_PAGES.calculeLe si les montants ont changé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { genererPages, sitemapAvec, INDEX } from '../scripts/pages-conventions.mjs';
import { PAGES_CONVENTIONS, memesResultats } from '../src/pages-conventions.js';

const site = (f) => new URL(`../site/${f}`, import.meta.url);
const pages = genererPages();

test('pages par convention : fichiers publiés = moteur (sinon npm run pages)', () => {
  for (const [f, html] of Object.entries(pages)) assert.equal(readFileSync(site(f), 'utf8'), html, `${f} : à régénérer`);
  const publies = readdirSync(site('indemnite-licenciement/'));
  assert.deepEqual(publies.sort(), PAGES_CONVENTIONS.map((p) => p.fichier.split('/')[1]).sort(), 'page en trop ou manquante');
});

test('sitemap : contient l’index et chaque page de convention', () => {
  const sm = readFileSync(site('sitemap.xml'), 'utf8');
  assert.equal(sitemapAvec(sm, PAGES_CONVENTIONS), sm);
  for (const f of [INDEX, ...PAGES_CONVENTIONS.map((p) => p.fichier)]) assert.ok(sm.includes(`https://maitrisersondepart.fr/${f}<`), f);
});

test('bâtiment ouvriers : 1596 et 1597 donnent les mêmes montants (une seule page)', () => {
  assert.ok(memesResultats(1596, 1597));
});

test('exemples cohérents avec les cas contrôlés à la main', () => {
  // Syntec, ingénieurs et cadres : 1/3 de mois par année (cas 5) → 20 ans × 3 000 € / 3 = 20 000 €.
  assert.match(pages['indemnite-licenciement/syntec-1486.html'], /<td>20&nbsp;ans<\/td><td class="n">17&nbsp;500&nbsp;€<\/td>(<td class="n">[^<]*(<b>[^<]*<\/b>)?<\/td>)*<td class="n"><b>20&nbsp;000&nbsp;€<\/b><\/td>/);
  // HCR : barème conventionnel sous le légal (contrôle du 13/12/2026) → la loi s'applique.
  assert.match(pages['indemnite-licenciement/hcr-hotels-cafes-restaurants-1979.html'], /ne prévoit pas plus que la loi/);
  // Chaque page : lien vers le simulateur avec la convention présélectionnée.
  for (const p of PAGES_CONVENTIONS) assert.match(pages[p.fichier], new RegExp(`href="/\\?convention=${p.idcc}"`));
});

test('simulateur : préremplissage par ?convention=', () => {
  assert.match(readFileSync(site('index.html'), 'utf8'), /get\("convention"\)/);
});
