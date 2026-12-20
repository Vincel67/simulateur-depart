// Aperçu après l'étape 1 : cas calculés à la main à partir des paramètres (src/parametres.js, vérifiés le 12/12/2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { apercuDepart, simuler } from "../src/moteur.js";

test("licenciement à 60 ans : 1 095 j × 0,75 = 822 j, soit 27 mois ; âge légal de la génération 1966", () => {
  const a = apercuDepart({ naissance: "1966-05-12", notification: "2027-02-15", motif: "personnel" });
  assert.equal(a.age, 60);
  assert.equal(a.chomageJoursMax, 822);
  assert.equal(a.chomageMoisMax, 27);
  assert.deepEqual([a.retraite.age, a.retraite.ageMois], [63, 3]);
  assert.equal(a.retraite.date, "2029-09-01");
});

test("rupture conventionnelle après le 1er septembre 2026, 55 ans et plus : plafond de 624 jours (20,5 mois)", () => {
  const a = apercuDepart({ naissance: "1966-05-12", notification: "2027-02-15", motif: "rupture-conventionnelle" });
  assert.equal(a.chomageJoursMax, 624);
  assert.equal(a.chomageMoisMax, 20.5);
});

test("moins de 55 ans : 730 j × 0,75 = 548 j (18 mois) ; démission : pas de durée", () => {
  assert.equal(apercuDepart({ naissance: "1980-03-01", notification: "2027-02-15", motif: "personnel" }).chomageJoursMax, 548);
  assert.equal(apercuDepart({ naissance: "1980-03-01", notification: "2027-02-15", motif: "demission" }).chomageJoursMax, null);
});

test("le maximum annoncé n'est jamais dépassé par le calcul complet (même profil, long emploi)", () => {
  const e = { naissance: "1966-05-12", entree: "2004-03-01", notification: "2027-02-15", salaireReference: 3200, motif: "personnel", joursConges: 0, supplementNegocie: 0, reponses: {} };
  const r = simuler(e);
  assert.ok(r.chomage.duree <= apercuDepart(e).chomageJoursMax);
});
