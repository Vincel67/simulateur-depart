// Départ proposé par défaut : le taux plein quand le chômage couvre l'attente (décision du propriétaire, 13/12/2026).
// Calcul à la main (profil fictif) : né le 15/01/1965, âge légal le 01/11/2027 (62 ans et 9 mois atteints le 15/10/2027,
// départ le 1er du mois suivant), 170 trimestres requis. Relevé : 160 trimestres au 31/12/2025 ; + 4 en 2026 (salaire)
// + 4 en 2027 (salaire puis chômage) = 168 à l'âge légal → 2 manquants → décote de 2 trimestres au 01/11/2027.
// Un trimestre gagné tous les 3 mois de chômage : taux plein le 01/05/2028. Droits au chômage jusqu'au 30/04/2028
// (arrêtés la veille du taux plein) : l'attente est couverte, le départ du 01/05/2028 est proposé par défaut.
import { test } from "node:test";
import assert from "node:assert/strict";
import { simuler, simulerAvecFrise, departParDefaut } from "../src/moteur.js";

const profil = (trimestres, x = {}) => ({
  motif: "personnel", naissance: "1965-01-15", entree: "2005-01-03", notification: "2026-12-14", salaireReference: 4000, salaireAnnuel: 48000,
  retraite: { mode: "releve", trimestres, points: 8000, sam: 40000, enfants: 0, beneficiaireEnfants: "non" }, ...x,
});

test("Trimestres manquants à l'âge légal, chômage jusqu'au taux plein : ligne « Taux plein » proposée par défaut", () => {
  const r = simuler(profil(160));
  const legal = r.retraite.resultats.find((x) => x.motif === "legal");
  assert.equal(legal.depart, "2027-11-01");
  assert.equal(legal.decote, 2);
  assert.equal(r.chomage.fin, "2028-04-30");
  const d = departParDefaut(r.retraite);
  assert.equal(d.motif, "taux-plein");
  assert.equal(d.depart, "2028-05-01");
  assert.equal(d.decote, 0);
  assert.ok(d.netMensuel > legal.netMensuel, "pension sans décote supérieure");
});

test("La frise retient ce départ sans choix de l'utilisateur ; un âge choisi l'emporte", () => {
  assert.equal(simulerAvecFrise(profil(160)).depart.depart, "2028-05-01");
  const legal = simuler(profil(160)).retraite.resultats.find((x) => x.motif === "legal");
  assert.equal(simulerAvecFrise(profil(160), { age: { age: legal.age, ageMois: legal.ageMois } }).depart.depart, "2027-11-01");
});

test("Tous les trimestres à l'âge légal : l'âge légal reste le départ par défaut", () => {
  const r = simuler(profil(166));
  assert.equal(r.retraite.resultats.some((x) => x.motif === "taux-plein"), false);
  assert.equal(departParDefaut(r.retraite).motif, "legal");
});

test("Chômage terminé bien avant le taux plein, sans maintien : l'âge légal reste le départ par défaut", () => {
  // 120 trimestres : 18 manquent ; indemnisé depuis moins d'un an à l'âge légal, donc pas de maintien.
  const r = simuler(profil(120));
  assert.equal(departParDefaut(r.retraite).motif, "legal");
});

test("Reprise d'emploi : pas de départ ajouté (le chômage ne couvre plus l'attente)", () => {
  const r = simuler(profil(160, { reprise: { date: "2027-06-01", salaireAnnuel: 30000 } }));
  assert.equal(r.retraite.resultats.some((x) => x.motif === "taux-plein"), false);
});
