// Lecture de bulletins de paie fictifs (aucune donnée réelle) : deux mises en page différentes.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { lireBulletin, valeursDuBulletin, conventionDuBulletin } from "../src/bulletin.js";
import { CONVENTIONS } from "../src/moteur.js";

const lire = (f) => lireBulletin(fs.readFileSync(new URL(f, import.meta.url), "utf8").split("\n"));

test("Mise en page A (cumuls en colonnes) : toutes les valeurs utiles sont lues", () => {
  const b = lire("./bulletin-fictif-a.txt");
  assert.deepEqual(b.periode, { debut: "2026-10-01", fin: "2026-10-31" });
  assert.equal(b.convention, "Métallurgie");
  assert.equal(b.dateEntree, "2012-03-15");
  assert.equal(b.salaireBase, 3500);
  assert.equal(b.brutMois, 3700);
  assert.equal(b.brutCumul, 35200);
  assert.equal(b.netAvantImpot, 2849);
  assert.equal(b.tauxPas, 6.3);
  assert.equal(b.cadre, true);
  assert.equal(b.cpAcquis + b.cpEnCours + b.cpReliquat + b.cet, 39.5);
  assert.equal(conventionDuBulletin(b, CONVENTIONS), 3248);
});

test("Mise en page A : salaire annuel = cumul d'octobre + 2 mois de base (35 200 + 2 × 3 500 = 42 200 €)", () => {
  const v = valeursDuBulletin(lire("./bulletin-fictif-a.txt"));
  assert.equal(v.salaireAnnuel, 42200);
  assert.equal(v.salaireMensuel, 3517);
  assert.equal(v.netMensuel, Math.round(3517 * 2849 / 3700));
  assert.equal(v.joursConges, 39.5);
});

test("Mise en page B (lignes classiques, IDCC indiqué, décembre) : non-cadre, cumul = salaire annuel", () => {
  const b = lire("./bulletin-fictif-b.txt");
  assert.equal(b.idcc, 1486);
  assert.equal(b.dateEntree, "2015-09-01");
  assert.equal(b.salaireBase, 3200);
  assert.equal(b.brutMois, 3450);
  assert.equal(b.brutCumul, 41400);
  assert.equal(b.netAvantImpot, 2690.12);
  assert.equal(b.tauxPas, 4.5);
  assert.equal(b.cadre, undefined);
  assert.equal(conventionDuBulletin(b, CONVENTIONS), 1486);
  const v = valeursDuBulletin(b);
  assert.equal(v.salaireAnnuel, 41400);
  assert.equal(v.salaireMensuel, 3450);
  assert.equal(v.joursConges, 27.1);
});

test("Aucune donnée d'identité n'est extraite", () => {
  const b = lire("./bulletin-fictif-a.txt");
  assert.ok(!JSON.stringify(b).includes("rue de l'Exemple"));
});

test("Mise en page C (période en lettres, cumuls et congés en tableaux, taux sans %) : lue entièrement", () => {
  const b = lire("./bulletin-fictif-c.txt");
  assert.deepEqual(b.periode, { debut: "2026-03-01", fin: "2026-03-31" });
  assert.equal(b.dateEntree, "2020-05-02");
  assert.equal(b.cadre, false);
  assert.equal(b.salaireBase, 2275.05);
  assert.equal(b.brutMois, 2475.05);
  assert.equal(b.brutCumul, 7025.15);
  assert.equal(b.tauxPas, 2.5);
  assert.equal(b.cpAcquis, 15);
  assert.equal(b.cpEnCours, 17.5);
  assert.equal(b.apprenti, undefined);
  assert.equal(conventionDuBulletin(b, CONVENTIONS), 2216);
  // Salaire annuel : 7 025,15 + 9 × 2 275,05 = 27 500,60 €.
  assert.equal(valeursDuBulletin(b).salaireAnnuel, 27501);
});

test("Apprentissage repéré (hors champ du simulateur)", () => {
  const b = lireBulletin(["Emploi : | APPRENTI VENDEUR", "Salaire de base (53 %) | 151.67 | 6.30 | 955.50"]);
  assert.equal(b.apprenti, true);
});
