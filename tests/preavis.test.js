// Cas de référence du préavis et du parcours complet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { preavisLicenciement, simulerLicenciement, ajouterMois, moisEntiers } from "../src/moteur.js";

// Répond aux questions restantes à partir d'un dictionnaire { fin de la clé: réponse }.
function repondre(fn, entree, reponsesParFin = {}) {
  const reponses = {};
  for (let i = 0; i < 15; i++) {
    const r = fn({ ...entree, reponses });
    if (r.statut !== "question") return r;
    const fin = Object.keys(reponsesParFin).find((k) => r.question.cle.endsWith(k));
    assert.ok(fin, `Question imprévue : ${r.question.cle} — ${r.question.texte}`);
    reponses[r.question.cle] = reponsesParFin[fin];
  }
  throw new Error("Trop de questions");
}

test("Outils de dates", () => {
  assert.equal(ajouterMois("2025-01-31", 1), "2025-02-28");
  assert.equal(ajouterMois("2025-01-01", 6), "2025-07-01");
  assert.equal(moisEntiers("2015-01-01", "2025-01-01"), 120);
  assert.equal(moisEntiers("2015-01-15", "2025-01-14"), 119);
});

test("Préavis légal, plus de 2 ans d'ancienneté → 2 mois, sans question", () => {
  const r = preavisLicenciement({ entree: "2015-01-01", notification: "2025-01-01" });
  assert.equal(r.statut, "resultat");
  assert.equal(r.duree, 2);
  assert.equal(r.auto.length, 1);
});

test("Préavis légal, 1 an d'ancienneté → 1 mois", () => {
  const r = preavisLicenciement({ entree: "2024-01-01", notification: "2025-01-01" });
  assert.equal(r.duree, 1);
});

test("Préavis Syntec, ingénieur et cadre → 3 mois", () => {
  const r = repondre(preavisLicenciement, { idcc: 1486, entree: "2017-01-01", notification: "2025-01-01" }, {
    "catégorie professionnelle": "'Ingénieurs, Cadres'",
  });
  assert.equal(r.duree, 3);
  assert.equal(r.retenu, "conventionnel");
});

test("Cas 4 complet : métallurgie F-I, 55 ans à la notification → préavis 6 mois et 33 605 €", () => {
  const r = repondre(
    simulerLicenciement,
    { idcc: 3248, naissance: "1969-03-15", entree: "2013-01-01", notification: "2025-01-01", salaireReference: 5500 },
    {
      "âge 55 ans et plus . position": "'F, G, H ou I'",
      "indemnité de licenciement . catégorie professionnelle": "'F, G, H ou I'",
      "absence prolongée ou répétées": "'Non'",
      "remplit conditions pour la retraite": "'Non'",
    },
  );
  assert.equal(r.statut, "resultat");
  assert.equal(r.preavis.duree, 6);
  assert.equal(r.sortie, "2025-07-01");
  assert.equal(r.indemnite.montant, 33605);
  assert.equal(r.compensatrice, 0);
});

test("Cas 15 complet : inaptitude professionnelle, 10 ans, 3 000 € → 15 000 € + compensatrice 6 000 €", () => {
  const r = simulerLicenciement({
    naissance: "1975-05-10", entree: "2014-11-01", notification: "2024-11-01", salaireReference: 3000, inaptitudePro: true,
  });
  assert.equal(r.statut, "resultat");
  assert.equal(r.preavis.duree, 2);
  assert.equal(r.compensatrice, 6000);
});
