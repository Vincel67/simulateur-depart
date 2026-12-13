// Temps partiel : cas calculés à la main (sources dans src/temps-partiel.js, vérifiées le 13/12/2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { indemniteLicenciement, indemniteRuptureConventionnelle } from "../src/moteur.js";
import { allocationJournaliere } from "../src/chomage.js";
import { quotiteMoyenne, tempsPartiel } from "../src/temps-partiel.js";

const proche = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b} (± ${tol})`);

test("Quotité moyenne : 5 ans à temps plein puis 3 ans à mi-temps ≈ 6,5 / 8", () => {
  // Pondération par les jours : (1 826 + 1 096 × 0,5) / 2 922 = 0,8125 à 0,0001 près.
  proche(quotiteMoyenne([{ debut: "2022-01-01", quotite: 0.5 }], "2017-01-01", "2025-01-01"), 0.8125, 0.0002);
});

test("Légal, 8 ans dont 3 à mi-temps, 2 000 € à mi-temps → 6 500 € (exemple LégiSocial)", () => {
  // Équivalent temps plein 4 000 € ; 8 × 1/4 × 4 000 = 8 000 € ; × 6,5/8 = 6 500 €.
  // (LégiSocial : 4 000 × 1/4 × 5 + 2 000 × 1/4 × 3 = 5 000 + 1 500.)
  const r = indemniteLicenciement({
    entree: "2017-01-01", sortie: "2025-01-01", notification: "2025-01-01", salaireReference: 2000,
    tempsPartiel: [{ debut: "2022-01-01", quotite: 0.5 }], reponses: {},
  });
  assert.equal(r.statut, "resultat");
  proche(r.montant, 6500, 2);
  assert.equal(r.tempsPartiel.salaireTempsPlein, 4000);
  assert.equal(r.tempsPartiel.quotiteActuelle, 0.5);
});

test("Légal, 13 ans dont les 3 derniers à 80 %, 2 400 € → 10 015 €", () => {
  // Temps plein 3 000 € ; (10 × 1/4 + 3 × 1/3) × 3 000 = 10 500 € ; × (10 + 3 × 0,8) / 13 = 10 015,38 €.
  const r = indemniteLicenciement({
    entree: "2012-01-01", sortie: "2025-01-01", notification: "2025-01-01", salaireReference: 2400,
    tempsPartiel: [{ debut: "2022-01-01", quotite: 0.8 }], reponses: {},
  });
  proche(r.montant, 10015.38, 3);
});

test("Ancien temps partiel terminé, temps plein aujourd'hui : salaire saisi = temps plein", () => {
  // 10 ans dont 2 à mi-temps (2015-2017), 3 000 € à temps plein : 10 × 1/4 × 3 000 = 7 500 € ; × 9/10 = 6 750 €.
  const r = indemniteLicenciement({
    entree: "2015-01-01", sortie: "2025-01-01", notification: "2025-01-01", salaireReference: 3000,
    tempsPartiel: [{ debut: "2015-01-01", fin: "2017-01-01", quotite: 0.5 }], reponses: {},
  });
  assert.equal(r.tempsPartiel.salaireTempsPlein, 3000);
  proche(r.montant, 6750, 3);
});

test("Rupture conventionnelle : même prorata", () => {
  const r = indemniteRuptureConventionnelle({
    entree: "2017-01-01", sortie: "2025-01-01", notification: "2025-01-01", salaireReference: 2000,
    tempsPartiel: [{ debut: "2022-01-01", quotite: 0.5 }], reponses: {},
  });
  proche(r.montant, 6500, 2);
});

test("Sans période déclarée : calcul inchangé", () => {
  const base = { entree: "2017-01-01", sortie: "2025-01-01", notification: "2025-01-01", salaireReference: 2000, reponses: {} };
  assert.equal(indemniteLicenciement({ ...base, tempsPartiel: [] }).montant, indemniteLicenciement(base).montant);
  assert.equal(tempsPartiel(base), null);
});

test("Chômage, mi-temps : coefficient 0,5 sur la partie fixe et l'allocation minimale", () => {
  // SJR 32,88 € : 40,4 % × 32,88 + 13,18 × 0,5 = 19,87 € ; 57 % = 18,74 € ; minimum 32,13 × 0,5 = 16,07 € ;
  // plafond 75 % = 24,66 €. À temps plein, le même SJR donnerait 24,66 € (plafond).
  assert.equal(allocationJournaliere(32.88, 0.5), 19.87);
  assert.equal(allocationJournaliere(32.88), 24.66);
});
