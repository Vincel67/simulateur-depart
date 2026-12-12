// Cas de référence du cahier des charges. Un seul écart bloque la mise en ligne.
import { test } from "node:test";
import assert from "node:assert/strict";
import { indemniteLegale } from "../src/moteur.js";

test("Cas 1 : licenciement légal, 10 ans, 3 000 € → 7 500 €", () => {
  const r = indemniteLegale({ entree: "2015-01-01", sortie: "2025-01-01", salaireReference: 3000 });
  assert.equal(r.statut, "resultat");
  assert.equal(r.montant, 7500);
});

test("Cas 2 : licenciement légal, 15 ans, 4 000 € → 16 666,67 €", () => {
  const r = indemniteLegale({ entree: "2010-01-01", sortie: "2025-01-01", salaireReference: 4000 });
  assert.equal(r.montant, 16666.67);
});

test("Cas 3 : 7 mois d'ancienneté → aucune indemnité", () => {
  const r = indemniteLegale({ entree: "2024-06-01", sortie: "2025-01-01", salaireReference: 3000 });
  assert.equal(r.statut, "non-due");
});

test("Cas 15 : inaptitude professionnelle, 10 ans, 3 000 € → 15 000 €", () => {
  const r = indemniteLegale({ entree: "2015-01-01", sortie: "2025-01-01", salaireReference: 3000, inaptitudePro: true });
  assert.equal(r.montant, 15000);
});
