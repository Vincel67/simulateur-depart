// Cas de référence des différents motifs de fin de contrat.
import { test } from "node:test";
import assert from "node:assert/strict";
import { simuler } from "../src/moteur.js";

function repondre(entree, reponsesParFin = {}) {
  const reponses = {};
  for (let i = 0; i < 15; i++) {
    const r = simuler({ ...entree, reponses });
    if (r.statut !== "question") return r;
    const fin = Object.keys(reponsesParFin).find((k) => r.question.cle.endsWith(k));
    assert.ok(fin, `Question imprévue : ${r.question.cle} — ${r.question.texte}`);
    reponses[r.question.cle] = reponsesParFin[fin];
  }
  throw new Error("Trop de questions");
}

const dix = { naissance: "1980-01-01", entree: "2014-11-01", notification: "2024-11-01", salaireReference: 3000 };

test("Cas 13 : faute grave → ni préavis ni indemnité", () => {
  const r = simuler({ ...dix, motif: "faute-grave" });
  assert.equal(r.preavis, null);
  assert.equal(r.indemnite.statut, "non-due");
  assert.equal(r.finContrat, "2024-11-01");
});

test("Cas 14 : inaptitude non professionnelle, 10 ans, préavis 2 mois → 7 666,67 €, préavis non payé", () => {
  // Ancienneté retenue : 10 ans + 2 mois de préavis → (10 × 1/4 + 2/12 × 1/3) × 3 000 = 7 666,67 €.
  const r = simuler({ ...dix, motif: "inaptitude-non-pro" });
  assert.equal(r.indemnite.montant, 7666.67);
  assert.equal(r.compensatrice, 0);
  assert.equal(r.finContrat, "2024-11-01");
});

test("Cas 15 : inaptitude professionnelle, 10 ans → 15 000 € + 6 000 € de compensatrice", () => {
  const r = simuler({ ...dix, motif: "inaptitude-pro" });
  assert.equal(r.indemnite.montant, 15000);
  assert.equal(r.compensatrice, 6000);
});

test("Cas 16 : économique avec CSP, 3 ans, 2 500 € → 1 875 € ; préavis de 2 mois versé à France Travail", () => {
  const r = simuler({ naissance: "1980-01-01", entree: "2022-01-01", notification: "2025-01-01", salaireReference: 2500, motif: "economique-csp" });
  assert.equal(r.indemnite.montant, 1875);
  assert.equal(r.versementFranceTravail, 5000);
  assert.equal(r.compensatrice, 0);
  assert.equal(r.finContrat, "2025-01-01");
});

test("Économique sans CSP : même calcul qu'un licenciement personnel", () => {
  const r = simuler({ ...dix, motif: "economique" });
  assert.equal(r.preavis.duree, 2);
  assert.equal(r.finContrat, "2025-01-01");
  assert.equal(r.indemnite.montant, 7666.67);
});

test("Rupture conventionnelle légale, 10 ans, 3 000 € → minimum 7 500 €", () => {
  const r = simuler({ ...dix, motif: "rupture-conventionnelle" });
  assert.equal(r.preavis, null);
  assert.equal(r.indemnite.montant, 7500);
});

test("Rupture conventionnelle métallurgie F-I, 56 ans, 10 ans → minimum 18 000 € (plancher 6 mois)", () => {
  // (7 × 1/5 + 3 × 3/5) × 3 000 = 9 600 € ; +30 % = 12 480 € ; plancher 55-60 ans : 6 mois = 18 000 €.
  const r = repondre(
    { naissance: "1968-06-01", entree: "2014-11-01", notification: "2024-11-01", salaireReference: 3000, idcc: 3248, motif: "rupture-conventionnelle" },
    { "catégorie professionnelle": "'F, G, H ou I'", "absence prolongée ou répétées": "'Non'", "remplit conditions pour la retraite": "'Non'" },
  );
  assert.equal(r.indemnite.montant, 18000);
});

test("Démission Syntec, cadre → préavis 3 mois, pas d'indemnité", () => {
  const r = repondre(
    { ...dix, idcc: 1486, motif: "demission" },
    { "catégorie professionnelle": "'Ingénieurs, Cadres'" },
  );
  assert.equal(r.preavis.duree, 3);
  assert.equal(r.indemnite, null);
  assert.equal(r.finContrat, "2025-02-01");
});

test("Parcours complet métallurgie : différé spécifique 136 j sur 15 271,67 € supra-légaux, 685 jours à 103,07 €", () => {
  // Supra-légal : 33 605 − 18 333,33 = 15 271,67 € ; / 111,8 = 136 jours.
  // SJR = 66 000 / 365 = 180,82 € ; ARE = 57 % = 103,07 € ; 56 ans → 685 jours.
  // Congés : 20 j × 5 500 / 21,67 = 5 076,14 € ; / 180,82 = 28 jours.
  const r = repondre(
    { motif: "personnel", idcc: 3248, naissance: "1969-03-15", entree: "2013-01-01", notification: "2025-01-01", salaireReference: 5500, joursConges: 20 },
    { "âge 55 ans et plus . position": "'F, G, H ou I'", "absence prolongée ou répétées": "'Non'", "remplit conditions pour la retraite": "'Non'" },
  );
  assert.equal(r.supraLegal, 15271.67);
  assert.equal(r.chomage.differes.specifique, 136);
  assert.equal(r.chomage.differes.conges, 28);
  assert.equal(r.chomage.allocationJournaliere, 103.07);
  assert.equal(r.chomage.duree, 685);
  assert.equal(r.chomage.debut, "2025-12-20");
});
