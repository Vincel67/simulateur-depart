// Cas de référence des conventions collectives.
// Montants attendus calculés à la main à partir du texte de chaque convention.
import { test } from "node:test";
import assert from "node:assert/strict";
import { indemniteLicenciement, CONVENTIONS } from "../src/moteur.js";

// Répond aux questions successives à partir d'un dictionnaire { extrait de la clé: réponse }.
function simuler(entree, reponsesParMotCle) {
  const reponses = {};
  for (let i = 0; i < 15; i++) {
    const r = indemniteLicenciement({ ...entree, reponses });
    if (r.statut !== "question") return { ...r, questions: Object.keys(reponses) };
    const motCle = Object.keys(reponsesParMotCle).find((k) => r.question.cle.endsWith(k));
    assert.ok(motCle, `Question imprévue : ${r.question.cle}`);
    reponses[r.question.cle] = reponsesParMotCle[motCle];
  }
  throw new Error("Trop de questions");
}

test("Liste des conventions : au moins 45, dont métallurgie et Syntec", () => {
  assert.ok(CONVENTIONS.length >= 45);
  assert.ok(CONVENTIONS.some((c) => c.idcc === 3248));
  assert.ok(CONVENTIONS.some((c) => c.idcc === 1486));
});

test("Cas 4 : métallurgie, cadre F-I, 56 ans, 12,5 ans, 5 500 € → 33 605 €", () => {
  // (7 × 1/5 + 5,5 × 3/5) × 5 500 = 25 850 € ; majoration 30 % (55-60 ans) = 33 605 € ; plancher 6 mois = 33 000 €.
  const r = simuler(
    { idcc: 3248, entree: "2013-01-01", sortie: "2025-07-01", notification: "2025-01-01", salaireReference: 5500 },
    {
      "catégorie professionnelle": "'F, G, H ou I'",
      "FGHI . age": "56",
      "absence prolongée ou répétées": "non",
      "remplit conditions pour la retraite": "non",
    },
  );
  assert.equal(r.statut, "resultat");
  assert.equal(r.montant, 33605);
  assert.equal(r.retenu, "conventionnel");
});

test("Cas 5 : Syntec, ingénieur et cadre, 8 ans, 4 500 € → 12 000 €", () => {
  // Syntec (règles depuis 2023) : 1/3 de mois par année pour les ingénieurs et cadres → 8 × 1/3 × 4 500 = 12 000 €.
  // Légal : 8 × 1/4 × 4 500 = 9 000 €.
  const r = simuler(
    { idcc: 1486, entree: "2017-01-01", sortie: "2025-01-01", salaireReference: 4500 },
    { "type de licenciement": "non", "catégorie professionnelle": "'Ingénieurs et cadres'" },
  );
  assert.equal(r.statut, "resultat");
  assert.equal(r.legal, 9000);
  assert.equal(r.montant, 12000);
});
