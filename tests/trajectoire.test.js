// Frise des revenus et capital : cas calculés à la main.
import { test } from "node:test";
import assert from "node:assert/strict";
import { construireFrise, tauxNeutre } from "../src/trajectoire.js";

const r = {
  finContrat: "2027-06-30", indemnite: { statut: "resultat", montant: 10000 }, supplement: 0, compensatrice: 0, congesPayes: 0,
  chomage: { statut: "indemnise", debut: "2027-08-01", fin: "2028-07-31", periodes: [{ du: "2027-08-01", au: "2028-07-31", net: 50 }] },
  reprise: null,
};
const e = { salaireReference: 3000 }; // net estimé 3 000 × 0,77 = 2 310 €
const o = { aujourdHui: "2026-12-12", depart: "2035-01-01", pension: 2000, horizonAnnees: 5 };
const mois = (f, d) => f.mois.find((l) => l.debut === d);

test("Salaire au prorata le premier mois, puis complet ; indemnité versée le mois de la fin du contrat", () => {
  const f = construireFrise(r, e, o);
  assert.equal(mois(f, "2026-12-01").salaire, 1490.32); // 2 310 × 20/31
  assert.equal(mois(f, "2027-06-01").salaire, 2310);
  assert.equal(mois(f, "2027-06-01").indemnite, 10000);
  assert.equal(mois(f, "2027-07-01").total, 0);
  assert.equal(mois(f, "2027-08-01").chomage, 1550); // 50 € × 31 jours
  assert.equal(mois(f, "2035-01-01").retraite, 2000);
  assert.equal(f.fin, "2040-01-01");
});

test("Mois sans revenu avant la retraite : juillet 2027 + août 2028 à décembre 2034 = 78", () => {
  assert.equal(construireFrise(r, e, o).chiffres.moisSansRevenu, 78);
});

test("Lissage de l'indemnité : 2 000 € en juillet 2027 (différé), reste de 8 000 € au début du chômage", () => {
  const f = construireFrise(r, e, { ...o, lisser: { actif: true, montant: 2000 } });
  assert.equal(mois(f, "2027-06-01").indemnite, 0);
  assert.equal(mois(f, "2027-07-01").indemnite, 2000);
  assert.equal(mois(f, "2027-08-01").indemnite, 8000);
});

test("Capital : 20 000 €, 2 000 € de dépenses, sans rendement → épuisé en juillet 2029", () => {
  // Fin juin 2027 : 31 350,32 € ; fin juillet 2028 : 23 650,32 € ; puis −2 000 €/mois → négatif en juillet 2029.
  const f = construireFrise(r, e, { ...o, capital: { epargne: 20000, depenses: 2000 } });
  assert.equal(mois(f, "2027-06-01").capital, 31350.32);
  assert.equal(mois(f, "2028-07-01").capital, 23650.32);
  assert.equal(f.capital.epuisement, "2029-07-01");
});

test("Impôt : taux saisi de 10 % sur le salaire ; taux neutre 2026 : 2 500 € → 5,3 %", () => {
  const f = construireFrise(r, e, { ...o, tauxImpot: 0.1 });
  assert.equal(mois(f, "2027-01-01").total, 2079);
  assert.equal(tauxNeutre(2500), 0.053);
  assert.equal(tauxNeutre(1000), 0);
  assert.equal(tauxNeutre(60000), 0.43);
});

test("Rendement : 12 000 € à 5 % par an, sans flux, pendant 12 mois → 12 600 €", () => {
  const sansFlux = { ...r, indemnite: null, chomage: null, finContrat: "2026-11-30" };
  const f = construireFrise(sansFlux, e, { aujourdHui: "2026-12-12", depart: "2027-12-01", pension: 0, horizonAnnees: 0, capital: { epargne: 12000, depenses: 0, rendement: 0.05 } });
  assert.equal(mois(f, "2027-11-01").capital, 12600);
});

import { comparerDates, simulerAvecFrise } from "../src/moteur.js";
import { ajouterMois } from "../src/dates.js";

test("Date d'équilibre : l'épargne tient à cette date et pas un mois plus tôt", () => {
  const e = { motif: "rupture", naissance: "1968-03-01", entree: "2010-01-04", notification: "2027-09-30", salaireReference: 4000, salaireAnnuel: 48000,
    retraite: { mode: "rapide", ageDebut: 20, anneesSans: 0, enfants: 0, beneficiaireEnfants: "non" } };
  const f = { aujourdHui: "2026-12-12", horizonAnnees: 5, capital: { epargne: 30000, depenses: 2500 } };
  const c = comparerDates(e, f);
  assert.equal(c.aujourdHui.notification, "2026-12-12");
  assert.ok(c.equilibre, "une date d'équilibre existe");
  assert.equal(c.equilibre.frise.capital.epuisement, null);
  const avant = simulerAvecFrise({ ...e, notification: ajouterMois(c.equilibre.notification, -1) }, f);
  assert.ok(avant.frise.capital.epuisement, "un mois plus tôt, l'épargne s'épuise");
});

test("Estimation rapide sans âge du premier emploi : pas de retraite calculée, jamais de NaN", () => {
  const e = { motif: "rupture", naissance: "1971-06-01", entree: "2018-01-01", notification: "2026-12-13", salaireReference: 3500, salaireAnnuel: 42000,
    retraite: { mode: "rapide", anneesSansActivite: 0, enfants: 0, beneficiaireEnfants: "non" } };
  const sans = simulerAvecFrise(e, { aujourdHui: "2026-12-13", horizonAnnees: 5 });
  assert.ok(!sans.simulation.retraite, "pas de retraite");
  assert.ok(!JSON.stringify(sans).includes("NaN"));
  const avec = simulerAvecFrise({ ...e, retraite: { ...e.retraite, ageDebut: 20 } }, { aujourdHui: "2026-12-13", horizonAnnees: 5 });
  assert.equal(avec.simulation.retraite.statut, "resultat");
  assert.ok(!JSON.stringify(avec.simulation.retraite).includes("NaN"));
});

test("Épargne sous zéro : pas de rendement sur le manque, qui croît du montant des dépenses non couvertes", () => {
  const e = { motif: "demission", naissance: "1980-01-01", entree: "2020-01-01", notification: "2026-12-13", salaireReference: 3000, salaireAnnuel: 36000 };
  const r = simulerAvecFrise(e, { aujourdHui: "2026-12-13", horizonAnnees: 0, capital: { epargne: 1000, depenses: 1000, rendement: 0.5 } });
  const m = r.frise.mois.filter((l) => l.debut >= "2027-03-01").slice(0, 3).map((l) => l.capital);
  assert.ok(m[0] < 0, "épargne déjà épuisée en mars 2027");
  assert.equal(Math.round(m[1] - m[0]), -1000);
  assert.equal(Math.round(m[2] - m[1]), -1000);
});

test("Retraite à plus de 10 ans : pas de projection jusqu'à elle ; à moins de 10 ans, projection complète", () => {
  const f = { aujourdHui: "2026-12-13", horizonAnnees: 5, capital: { epargne: 20000, depenses: 2000 } };
  const jeune = simulerAvecFrise({ motif: "demission", naissance: "1996-07-15", entree: "2023-10-01", notification: "2026-12-13", salaireReference: 2000, salaireAnnuel: 24000,
    retraite: { mode: "rapide", ageDebut: 21, anneesSansActivite: 0, enfants: 0, beneficiaireEnfants: "non" } }, f);
  assert.equal(jeune.depart, null);
  assert.ok(jeune.retraiteLointaine && jeune.retraiteLointaine.depart > "2050-01-01");
  assert.ok(jeune.frise.fin < "2029-01-01", "la frise s'arrête 12 mois après le contrat (pas de chômage après démission)");
  const senior = simulerAvecFrise({ motif: "personnel", naissance: "1968-11-02", entree: "1996-04-01", notification: "2026-12-13", salaireReference: 4000, salaireAnnuel: 48000,
    retraite: { mode: "rapide", ageDebut: 21, anneesSansActivite: 0, enfants: 0, beneficiaireEnfants: "non" } }, f);
  assert.ok(senior.depart && senior.depart.pension > 0);
  assert.equal(senior.retraiteLointaine, null);
});
