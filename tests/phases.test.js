// Bande des phases, mois sans revenu, montants après impôt, point bas : cas calculés à la main.
import { test } from "node:test";
import assert from "node:assert/strict";
import { construireFrise } from "../src/trajectoire.js";
import { phasesBudget, moisSansRevenu, apresImpot, indemniteApresImpot, pointBas, joursParType } from "../src/phases.js";

// Même cas que tests/trajectoire.test.js : fin de contrat le 30/06/2027, chômage du 01/08/2027 au 31/07/2028, retraite le 01/01/2035.
const r = {
  finContrat: "2027-06-30", indemnite: { statut: "resultat", montant: 10000 }, supplement: 0, compensatrice: 0, congesPayes: 0,
  chomage: { statut: "indemnise", debut: "2027-08-01", fin: "2028-07-31", periodes: [{ du: "2027-08-01", au: "2028-07-31", net: 50 }] },
  reprise: null,
};
const e = { salaireReference: 3000 };
const o = { aujourdHui: "2026-12-12", depart: "2035-01-01", pension: 2000, horizonAnnees: 5 };
const s = (opt = {}) => ({ simulation: r, frise: construireFrise(r, e, { ...o, ...opt }), depart: { depart: "2035-01-01", pension: 2000 } });

test("Phases : contrat, différé de juillet 2027, chômage, épargne seule, retraite", () => {
  assert.deepEqual(phasesBudget(s(), { aujourdHui: "2026-12-12" }), [
    { type: "contrat", du: "2026-12-12", au: "2027-07-01" },
    { type: "differe", du: "2027-07-01", au: "2027-08-01" },
    { type: "chomage", du: "2027-08-01", au: "2028-08-01" },
    { type: "sans", du: "2028-08-01", au: "2035-01-01" },
    { type: "retraite", du: "2035-01-01", au: "2040-01-01" },
  ]);
});

test("Mois sans revenu : 31 jours de différé (1 mois) + 2 344 jours d'épargne seule (77 mois) = 78, comme la frise", () => {
  const P = phasesBudget(s(), { aujourdHui: "2026-12-12" });
  assert.equal(joursParType(P).sans, 2344);
  assert.equal(moisSansRevenu(P), 78);
  assert.equal(s().frise.chiffres.moisSansRevenu, 78);
});

test("Reprise d'emploi le 01/02/2028 : le chômage s'arrête, nouvel emploi jusqu'à la retraite, 1 mois sans revenu", () => {
  const P = phasesBudget(s(), { aujourdHui: "2026-12-12", reprise: "2028-02-01" });
  assert.deepEqual(P.map((p) => [p.type, p.du, p.au]).slice(2, 4), [["chomage", "2027-08-01", "2028-02-01"], ["emploi", "2028-02-01", "2035-01-01"]]);
  assert.equal(moisSansRevenu(P), 1);
});

test("Après impôt : 4 516 € à 17 % = 3 748,28 € ; taux neutre sur 2 000 € (2,9 %) = 1 942 € ; sans taux, inchangé", () => {
  assert.equal(apresImpot(4516, { tauxImpot: 0.17 }), 3748.28);
  assert.equal(apresImpot(2000, { estimerTaux: true }), 1942);
  assert.equal(apresImpot(2000, {}), 2000);
});

test("Point bas de l'épargne : 20 000 €, 2 000 € de dépenses → minimum le mois précédant la retraite", () => {
  // De août 2028 à décembre 2034, −2 000 €/mois sans revenu ; ensuite la pension (2 000 €) couvre les dépenses : le capital ne bouge plus.
  const f = construireFrise(r, e, { ...o, capital: { epargne: 20000, depenses: 2000 } });
  const b = pointBas(f);
  assert.equal(b.mois, "2034-12-01");
  assert.equal(b.montant, f.capital.auDepart);
});

test("PASS daté : 2026 → 48 060 € ; 2027 → 48 900 € ; années suivantes → dernier connu", async () => {
  const { passAnnee } = await import("../src/parametres.js");
  assert.equal(passAnnee(2026), 48060);
  assert.equal(passAnnee("2027"), 48900);
  assert.equal(passAnnee(2030), 48900);
  assert.equal(passAnnee(2020), 48060);
});

test("Indemnité après impôt : exonérée (aucune part imposable) inchangée ; 30 000 € net dont 5 000 € imposables à 10 % = 29 500 €", () => {
  assert.equal(indemniteApresImpot({ net: 20000, imposable: 0 }, { tauxImpot: 0.1 }), 20000);
  assert.equal(indemniteApresImpot({ net: 30000, imposable: 5000 }, { tauxImpot: 0.1 }), 29500);
  assert.equal(indemniteApresImpot({ net: 30000, imposable: 5000 }, {}), 30000);
  assert.equal(indemniteApresImpot(null, { tauxImpot: 0.1 }), 0);
});
