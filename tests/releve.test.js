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
