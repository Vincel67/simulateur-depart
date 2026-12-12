// Cas de référence de l'assurance chômage. Montants calculés à la main avec les paramètres 2026.
import { test } from "node:test";
import assert from "node:assert/strict";
import { droitsChomage, allocationJournaliere } from "../src/chomage.js";
import { CHOMAGE, RETRAITE, FISCAL } from "../src/parametres.js";

const base = { motif: "personnel", naissance: "1980-01-01", entree: "2015-01-01", finContrat: "2025-12-31", salaireAnnuel: 36500 };

test("Allocation : SJR 100 € → 57 € (57 % > 40,4 % + 13,18 €)", () => {
  assert.equal(allocationJournaliere(100), 57);
});

test("Allocation : SJR 300 € → 171 € ; SJR 40 € → 30 € (plafond 75 % du SJR)", () => {
  assert.equal(allocationJournaliere(300), 171);
  assert.equal(allocationJournaliere(40), 30);
});

test("Durée selon l'âge : 548, 685, 822 jours", () => {
  assert.equal(droitsChomage({ ...base }).duree, 548);
  assert.equal(droitsChomage({ ...base, naissance: "1970-01-01" }).duree, 685);
  assert.equal(droitsChomage({ ...base, naissance: "1967-01-01" }).duree, 822);
});

test("Durée : 1 an d'ancienneté → 274 jours (365 × 0,75)", () => {
  const r = droitsChomage({ ...base, entree: "2024-12-31" });
  assert.equal(r.duree, 274);
});

test("Différés : 22 360 € supra-légaux → 150 j (plafond) ; 3 000 € de congés → 30 j ; + 7 j", () => {
  const r = droitsChomage({ ...base, supraLegal: 22360, congesPayes: 3000 });
  assert.equal(r.differes.specifique, 150);
  assert.equal(r.differes.conges, 30);
  assert.equal(r.differes.attente, 7);
  assert.equal(r.debut, "2026-07-07"); // différés et attente du 01/01 au 06/07/2026 (187 jours)
});

test("Licenciement économique : différé spécifique plafonné à 75 jours", () => {
  const r = droitsChomage({ ...base, motif: "economique", supraLegal: 22360 });
  assert.equal(r.differes.specifique, 75);
});

test("Dégressivité : moins de 55 ans, SJR 300 € → 171 € puis 119,70 € au 183e jour", () => {
  const r = droitsChomage({ ...base, salaireAnnuel: 109500 });
  assert.equal(r.periodes.length, 2);
  assert.equal(r.periodes[0].jours, 182);
  assert.equal(r.periodes[1].brut, 119.7);
});

test("Pas de dégressivité à 55 ans et plus", () => {
  const r = droitsChomage({ ...base, salaireAnnuel: 109500, naissance: "1970-01-01" });
  assert.equal(r.periodes.length, 1);
});

test("Rupture conventionnelle après le 01/09/2026, moins de 55 ans → 456 jours", () => {
  const r = droitsChomage({ ...base, motif: "rupture-conventionnelle", finContrat: "2026-10-31" });
  assert.equal(r.duree, 456);
});

test("Rupture conventionnelle avant le 01/09/2026 → durée normale (548 jours)", () => {
  const r = droitsChomage({ ...base, motif: "rupture-conventionnelle", finContrat: "2026-06-30" });
  assert.equal(r.duree, 548);
});

test("CSP : ASP 75 € (75 % du SJR 100 €) pendant 12 mois, sans différé, puis ARE 57 €", () => {
  const r = droitsChomage({ ...base, motif: "economique-csp", finContrat: "2025-06-30", supraLegal: 5000 });
  assert.equal(r.debut, "2025-07-01");
  assert.equal(r.periodes[0].nature, "ASP (CSP)");
  assert.equal(r.periodes[0].brut, 75);
  assert.equal(r.periodes[0].jours, 365);
  assert.equal(r.periodes[1].brut, 57);
  assert.equal(r.periodes[1].jours, 548 - 365);
});

test("Démission : pas d'indemnisation", () => {
  assert.equal(droitsChomage({ ...base, motif: "demission" }).statut, "non-indemnise");
});

test("Paramètres revérifiés depuis moins de 6 mois (sinon : avertissement)", () => {
  const limite = new Date();
  limite.setMonth(limite.getMonth() - 6);
  const anciens = Object.entries({ ...CHOMAGE, ...RETRAITE, ...FISCAL }).filter(([, p]) => new Date(p.verifie) < limite).map(([k]) => k);
  if (anciens.length) console.log(`::warning::Paramètres chômage ou retraite à revérifier : ${anciens.join(", ")}`);
  assert.ok(true);
});

test("Paramètres revérifiés depuis moins de 9 mois : sinon la publication est bloquée", () => {
  const limite = new Date();
  limite.setMonth(limite.getMonth() - 9);
  const perimes = Object.entries({ ...CHOMAGE, ...RETRAITE, ...FISCAL }).filter(([, p]) => new Date(p.verifie) < limite).map(([k]) => k);
  assert.deepEqual(perimes, [], `Paramètres à revérifier avant publication : ${perimes.join(", ")}`);
});
