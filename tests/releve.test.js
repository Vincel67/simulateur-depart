// Lecture du relevé de carrière : relevé FICTIF de même structure que le PDF info-retraite.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lireReleve, borneCarriereLongue } from "../src/releve.js";
import { regrouperEnLignes } from "../src/pdf-lignes.js";
import { estimerRetraite } from "../src/retraite.js";

const lignes = readFileSync(new URL("./fixtures/releve-fictif.txt", import.meta.url), "utf8").split("\n");

test("Relevé fictif : totaux, année par année, date d'édition", () => {
  const r = lireReleve(lignes);
  assert.deepEqual(r.erreurs, []);
  assert.equal(r.trimestres, 162);
  assert.equal(r.trimestresRequis, 172);
  assert.equal(r.points, 9443);
  assert.equal(r.edition, "2026-12-05");
  assert.equal(r.annees.length, 41);
  assert.equal(r.derniereAnnee, 2025);
  assert.equal(r.periodesAssimilees, 2);
});

test("Document qui n'est pas un relevé : erreurs explicites", () => {
  const r = lireReleve(["Facture d'électricité", "Total : 120 €"]);
  assert.equal(r.ok, false);
  assert.ok(r.erreurs.length >= 3);
});

test("Incohérence entre total et détail signalée", () => {
  const faux = lignes.map((l) => l.replace("162 trimestres enregistrés", "150 trimestres enregistrés"));
  assert.match(lireReleve(faux).erreurs.join(" "), /ne correspond pas/);
});

test("Début de carrière : 2 trimestres l'année des 16 ans, 10 à la fin de l'année des 18 ans → borne 18", () => {
  const { annees } = lireReleve(lignes);
  assert.equal(borneCarriereLongue(annees, "1969-05-10"), 18);
  // Né au 4e trimestre : seuil de 4 trimestres.
  assert.equal(borneCarriereLongue([{ annee: 1985, trimestres: 4 }], "1969-11-10"), 16);
  assert.equal(borneCarriereLongue([{ annee: 1995, trimestres: 4 }], "1969-05-10"), null);
});

test("Regroupement des morceaux de texte d'une page en lignes", () => {
  const it = (str, x, y) => ({ str, transform: [1, 0, 0, 1, x, y] });
  const l = regrouperEnLignes([it("4 trim.", 120, 500), it("1997", 50, 501), it("Relevé", 50, 700), it(" ", 10, 10)]);
  assert.deepEqual(l, ["Relevé", "1997 | 4 trim."]);
});

test("Relevé importé → carrière longue à 60 ans (génération 1969, borne 18) si durée cotisée atteinte", () => {
  const r = lireReleve(lignes);
  const est = estimerRetraite({
    mode: "releve", naissance: "1969-05-10", finContrat: "2029-12-31", salaireAnnuel: 40000,
    trimestres: r.trimestres, points: r.points, anneeReleve: r.derniereAnnee, anneesReleve: r.annees,
    enfants: 0, beneficiaireEnfants: "non",
  }, null, "2026-12-12");
  const cl = est.resultats[0];
  assert.equal(cl.motif, "carriere-longue");
  assert.equal(cl.depart, "2029-06-01"); // 60 ans le 10/05/2029 → 1er juin 2029
  assert.equal(cl.decote, 0);
});

const liberal = readFileSync(new URL("./fixtures/releve-fictif-liberal.txt", import.meta.url), "utf8").split("\n");

test("Relevé à plusieurs régimes : bons points Agirc-Arrco malgré les autres blocs « Total des points »", () => {
  const r = lireReleve(liberal);
  assert.deepEqual(r.erreurs, []);
  assert.equal(r.trimestres, 70);
  assert.equal(r.trimestresRegimeGeneral, 14);
  assert.equal(r.points, 12.5);
  assert.deepEqual(r.horsPerimetre, ["CAISSE LIBERALE FICTIVE"]);
  assert.match(r.avertissements.join(" "), /non pris en charge/);
});

test("Régimes hors périmètre : pas de montants, mais trimestres et décote", () => {
  const r = lireReleve(liberal);
  const est = estimerRetraite({
    mode: "releve", naissance: "1972-05-10", finContrat: "2030-12-31", salaireAnnuel: 60000,
    trimestres: r.trimestres, points: r.points, anneeReleve: r.derniereAnnee, anneesReleve: r.annees,
    horsPerimetre: r.horsPerimetre, enfants: 0, beneficiaireEnfants: "non",
  }, null, "2026-12-12");
  assert.equal(est.montantsCalcules, false);
  assert.equal(est.fiabilite, "hors-perimetre");
  assert.ok(est.resultats[0].trimestres > 70);
});

test("Relevé simple : aucun régime hors périmètre", () => {
  assert.deepEqual(lireReleve(lignes).horsPerimetre, []);
});

import { revenusParAnnee, trimestresCotisesEstimes } from "../src/releve.js";
import { salaireAnnuelMoyen, anneesRetenues } from "../src/retraite.js";
import { RETRAITE } from "../src/parametres.js";

test("Périodes du relevé : revenus du régime de base, lignes Agirc-Arrco seules exclues", () => {
  const periodes = lireReleve([
    "Relevé de carrière", "Employeur/activité | Date début | Date fin | Revenus* | Régime(s)",
    "ENTREPRISE A", "01/01/1998 | 31/12/1998 | 65 595,70 FRF | L’Assurance retraite",
    "INTERIM B", "12/01/1998 | 27/03/1998 | 14 696 FRF | Agirc-Arrco",
    "ENTREPRISE C", "01/01/2013 | 31/12/2013 | 47 512 € | L’Assurance retraite, Agirc-Arrco",
    "01/01/2014 | 31/12/2014 | 55 981 €",
    "CHÔMAGE", "01/01/1997 | 31/12/1997 | L’Assurance retraite",
  ]).periodes;
  assert.equal(periodes.length, 5);
  const rv = revenusParAnnee(periodes);
  assert.equal(Math.round(rv[1998]), 10000); // 65 595,70 F / 6,55957
  assert.equal(rv[2013], 47512);
  assert.equal(rv[2014], 55981); // ligne sans régime : reprend celui de l'employeur
  assert.equal(periodes.find((p) => p.nature === "CHÔMAGE").revenu, 0);
});

test("Salaire annuel moyen : plafond de l'année puis coefficient officiel", () => {
  // 2024 : min(60 000 ; 46 368) × 1,031 = 47 805,41 ; 2025 : 30 000 × 1,009 = 30 270 → moyenne 39 037,70.
  const r = salaireAnnuelMoyen({ 2024: 60000, 2025: 30000 }, { anneeReleve: 2025 }, "2026-12-12");
  assert.equal(Math.round(r.sam * 100) / 100, 39037.7);
  assert.equal(r.annees, 2);
});

test("Salaire annuel moyen : année en francs plafonnée au plafond de l'époque converti", () => {
  // 2000 : plafond 176 400 F = 26 892,60 € ; revenu 15 244,90 € × 1,48 = 22 562,45 €.
  const r = salaireAnnuelMoyen({ 2000: 15244.9 }, { anneeReleve: 2025 }, "2026-12-12");
  assert.equal(Math.round(r.sam * 100) / 100, 22562.45);
});

test("Années retenues : 25, ou 24 / 23 pour le parent qui a les trimestres pour enfants", () => {
  assert.equal(anneesRetenues({ enfants: 0 }), 25);
  assert.equal(anneesRetenues({ enfants: 1, beneficiaireEnfants: "tous" }), 24);
  assert.equal(anneesRetenues({ enfants: 3, beneficiaireEnfants: "partiel" }), 23);
  assert.equal(anneesRetenues({ enfants: 3, beneficiaireEnfants: "non" }), 25);
});

test("Trimestres cotisés estimés : service national compté dans sa limite", () => {
  const annees = [{ annee: 1995, trimestres: 2 }, { annee: 1996, trimestres: 2 }, { annee: 1997, trimestres: 4 }];
  const periodes = [{ nature: "SERVICE", debut: "1995-08-01", fin: "1996-05-31", regimeBase: true, revenu: 0 }];
  const r = trimestresCotisesEstimes(annees, periodes, { 1997: 11572 }, RETRAITE.plafondsAnnuels.valeur);
  assert.equal(r.cotises, 8);
  assert.deepEqual(r.assimilesParNature, { SERVICE: 4 });
});

test("Trimestres cotisés estimés : chômage au-delà de 4 trimestres non compté", () => {
  const annees = [{ annee: 2010, trimestres: 4 }, { annee: 2011, trimestres: 4 }];
  const periodes = [{ nature: "CHÔMAGE", debut: "2010-01-01", fin: "2011-12-31", regimeBase: true, revenu: 0 }];
  assert.equal(trimestresCotisesEstimes(annees, periodes, {}, RETRAITE.plafondsAnnuels.valeur).cotises, 4);
});
