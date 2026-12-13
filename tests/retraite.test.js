// Cas de référence de la retraite. Montants calculés à la main avec les paramètres 2026.
import { test } from "node:test";
import assert from "node:assert/strict";
import { estimerRetraite, dateDepart, pointsAnnuels, generation } from "../src/retraite.js";

const JOUR = "2026-12-12";
const a67 = (r) => r.resultats.find((x) => x.age === 67 && x.ageMois === 0);

test("Générations : 1966 → 63 ans 3 mois, 172 trimestres ; 1965 avril → 63 ans, 171 ; 1971 → 64 ans", () => {
  assert.deepEqual(generation("1966-05-10"), { age: [63, 3], trimestres: 172 });
  assert.deepEqual(generation("1965-06-01"), { age: [63, 0], trimestres: 171 });
  assert.deepEqual(generation("1971-06-15"), { age: [64, 0], trimestres: 172 });
});

test("Date de départ : premier jour du mois suivant l'âge atteint", () => {
  assert.equal(dateDepart("1971-06-15", [64, 0]), "2035-07-01");
  assert.equal(dateDepart("1970-01-01", [64, 0]), "2034-01-01");
  assert.equal(dateDepart("1966-05-10", [63, 3]), "2029-09-01");
});

test("Points Agirc-Arrco, PASS 2026 : 48 060 € → 147,60 ; 108 000 € → 652,35 points par an", () => {
  assert.equal(Math.round(pointsAnnuels(48060, 48060) * 100) / 100, 147.6);
  assert.equal(Math.round(pointsAnnuels(108000, 48060) * 100) / 100, 652.35);
});

test("Points Agirc-Arrco, PASS 2027 (48 900 €) : 108 000 € → (48 900 × 6,2 % + 59 100 × 17 %) / 20,1877", () => {
  // 3 031,80 + 10 047 = 13 078,80 € ; / 20,1877 = 647,86 points.
  assert.equal(Math.round(pointsAnnuels(108000) * 100) / 100, 647.86);
});

const base = {
  mode: "releve", naissance: "1966-01-01", finContrat: "2025-12-31", salaireAnnuel: 36000,
  trimestres: 172, points: 10000, sam: 45000, enfants: 0, beneficiaireEnfants: "non",
};

test("Taux plein à 67 ans : base 1 875 €, Agirc-Arrco 1 215,58 €, net 2 797,18 € par mois", () => {
  // Base : 45 000 × 50 % / 12 = 1 875 € ; Agirc-Arrco : 10 000 × 1,4587 / 12 = 1 215,58 €.
  // Net : (22 500 × 0,909 + 14 587 × 0,899) / 12 = 2 797,18 €.
  const p = a67(estimerRetraite(base, null, JOUR));
  assert.equal(p.baseMensuelle, 1875);
  assert.equal(p.complementaireMensuelle, 1215.58);
  assert.equal(p.netMensuel, 2797.18);
  assert.equal(p.decote, 0);
});

test("Décote à l'âge légal : 156 trimestres sur 172 à 63 ans 3 mois → 15 trimestres de décote", () => {
  // 152 + 4 (un an de chômage non indemnisé) = 156 ; il manque 16 trimestres, mais 15 seulement jusqu'à 67 ans.
  // Base : 45 000 × (50 % − 15 × 0,625 %) × 156/172 / 12 = 1 381,72 €.
  // Agirc-Arrco : coefficient 0,88 − 0,75 × 0,05 = 0,8425 → 14 587 × 0,8425 / 12 = 1 024,13 €.
  const r = estimerRetraite({ ...base, trimestres: 152 }, null, JOUR);
  const p = r.resultats.find((x) => x.motif === "legal");
  assert.equal(p.depart, "2029-04-01");
  assert.equal(p.trimestres, 156);
  assert.equal(p.decote, 15);
  assert.equal(p.baseMensuelle, 1381.72);
  assert.equal(p.coefficientAgircArrco, 0.84);
  assert.equal(p.complementaireMensuelle, 1024.13);
});

test("Carrière longue : début à 17 ans, né en 1971, 165 trimestres cotisés au relevé → départ à 60 ans au taux plein", () => {
  const r = estimerRetraite(
    { ...base, naissance: "1971-01-01", ageDebut: 17, trimestres: 165, trimestresCotises: 165, finContrat: "2030-12-31" },
    null, JOUR,
  );
  const cl = r.resultats[0];
  assert.equal(cl.motif, "carriere-longue");
  assert.equal(cl.depart, "2031-01-01");
  assert.equal(cl.decote, 0);
});

test("Trois enfants, trimestres pour tous : +24 trimestres et +10 % (Agirc-Arrco plafonné)", () => {
  // Base : 1 875 × 1,10 = 2 062,50 € ; Agirc-Arrco : 14 587 + min(1 458,70 ; 2 367,48) = 16 045,70 / 12 = 1 337,14 €.
  const p = a67(estimerRetraite({ ...base, trimestres: 150, enfants: 3, beneficiaireEnfants: "tous" }, null, JOUR));
  assert.equal(p.trimestresEnfants, 24);
  assert.equal(p.baseMensuelle, 2062.5);
  assert.equal(p.complementaireMensuelle, 1337.14);
});

test("Mode rapide : fiabilité faible et hypothèses affichées", () => {
  const r = estimerRetraite(
    { mode: "rapide", naissance: "1975-03-01", ageDebut: 22, anneesSansActivite: 1, salaireAnnuel: 50000, finContrat: "2030-12-31", enfants: 0, beneficiaireEnfants: "non" },
    null, JOUR,
  );
  assert.equal(r.fiabilite, "faible");
  // 2026 − (1975 + 22) − 1 = 28 années → 112 trimestres au 31/12/2025.
  assert.equal(r.situation.trimestres, 112);
  assert.ok(r.notes.length >= 3);
});

test("Trimestres travaillés saisis à 0 : conservés à 0, pas remplacés par les trimestres validés", () => {
  const r = estimerRetraite({ ...base, trimestres: 160, trimestresCotises: 0 }, null, JOUR);
  assert.equal(r.situation.cotises, 0);
});
