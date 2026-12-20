// Bases du référencement (lot 1, 13/12/2026) : sitemap, robots, balises de chaque page, données structurées.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { donneesFaq, blocFaq, blocPresent } from '../scripts/faq-donnees.mjs';

const site = (f) => new URL(`../site/${f}`, import.meta.url);
const lire = (f) => readFileSync(site(f), 'utf8');
const DOMAINE = 'https://maitrisersondepart.fr/';
const fichierDe = (url) => url.slice(DOMAINE.length) || 'index.html';
const noindex = (h) => /<meta name="robots" content="[^"]*noindex/.test(h);

const sitemap = lire('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

test('sitemap : pages existantes, indexables, sur le domaine', () => {
  assert.ok(urls.length >= 3);
  for (const u of urls) {
    assert.ok(u.startsWith(DOMAINE), u);
    assert.ok(existsSync(site(fichierDe(u))), `${u} : fichier absent`);
    assert.ok(!noindex(lire(fichierDe(u))), `${u} : en noindex mais dans le sitemap`);
  }
});

test('robots.txt annonce le sitemap et ne bloque rien d’indexable', () => {
  const r = lire('robots.txt');
  assert.match(r, new RegExp(`Sitemap: ${DOMAINE}sitemap.xml`));
  assert.doesNotMatch(r, /Disallow: \/\s*$/m);
});

test('chaque page du sitemap : titre, description, canonique = son adresse, aperçu de partage', () => {
  for (const u of urls) {
    const h = lire(fichierDe(u));
    assert.match(h, /<title>[^<]{10,80}<\/title>/, `${u} : titre`);
    const d = h.match(/<meta name="description" content="([^"]+)">/);
    assert.ok(d && d[1].length >= 70 && d[1].length <= 170, `${u} : description (70 à 170 caractères)`);
    assert.match(h, new RegExp(`<link rel="canonical" href="${u.replace(/\./g, '\\.')}">`), `${u} : canonique`);
    assert.match(h, /<meta property="og:image" content="https:\/\/maitrisersondepart\.fr\/partage\.jpg">/, `${u} : og:image`);
    assert.match(h, /<meta property="og:title" content="[^"]+">/, `${u} : og:title`);
  }
  assert.ok(existsSync(site('partage.jpg')));
});

test('icône du site : fichiers présents et déclarés sur chaque page', () => {
  for (const f of ['favicon.ico', 'icone-192.png', 'icone-512.png', 'apple-touch-icon.png', 'site.webmanifest']) assert.ok(existsSync(site(f)), f);
  JSON.parse(lire('site.webmanifest'));
  for (const u of [...urls, `${DOMAINE}404.html`]) {
    const h = lire(fichierDe(u));
    assert.match(h, /<link rel="icon" href="\/favicon\.ico"/, `${u} : favicon`);
    assert.match(h, /<link rel="apple-touch-icon"/, `${u} : apple-touch-icon`);
  }
});

test('page 404 : noindex, liens absolus vers le simulateur', () => {
  const h = lire('404.html');
  assert.ok(noindex(h));
  assert.match(h, /href="\/"/);
  assert.doesNotMatch(h, /href="\.\//);
});

test('pages exclues : noindex, sans canonique', () => {
  for (const f of ['nouveau.html', 'mentions-legales.html', 'ce-qui-change.html']) {
    const h = lire(f);
    assert.ok(noindex(h), f);
    assert.doesNotMatch(h, /rel="canonical"/, f);
  }
});

test('données structurées : JSON valide partout', () => {
  for (const f of ['index.html', 'faq.html']) {
    const blocs = [...lire(f).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.ok(blocs.length >= 1, f);
    for (const [, j] of blocs) JSON.parse(j);
  }
});

test('FAQ : données structurées à jour avec la page (sinon lancer npm run faq)', () => {
  const h = lire('faq.html');
  assert.equal(blocPresent(h), blocFaq(h));
  const q = donneesFaq(h).mainEntity;
  assert.ok(q.length >= 15);
  for (const x of q) assert.ok(x.acceptedAnswer.text.length > 20 && !/[<>]/.test(x.acceptedAnswer.text), x.name);
});
