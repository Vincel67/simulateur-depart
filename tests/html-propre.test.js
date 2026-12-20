// Garde-fou (20/12/2026) : une substitution ratée avait laissé « nbsp; » sans « & » et un paragraphe dupliqué
// en ligne sur nouvelles-regles.html. On vérifie qu'aucune page publiée ne contient d'entité HTML tronquée.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dossiers = ['../site/', '../site/indemnite-licenciement/'];
test('pages HTML : pas d\'entité tronquée ni de paragraphe ouvert dans un paragraphe', () => {
  for (const d of dossiers) {
    for (const f of readdirSync(new URL(d, import.meta.url)).filter((x) => x.endsWith('.html'))) {
      const h = readFileSync(new URL(d + f, import.meta.url), 'utf8');
      assert.doesNotMatch(h, /(^|[^&#a-z])nbsp;/m, `${f} : « nbsp; » sans « & »`);
      assert.doesNotMatch(h, /<p>[^<]*<p>/, `${f} : <p> dans un <p>`);
    }
  }
});
