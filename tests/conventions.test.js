// Cas de référence des conventions collectives.
// Montants attendus calculés à la main à partir du texte de chaque convention.
import { test } from "node:test";
import assert from "node:assert/strict";
import { indemniteLicenciement, CONVENTIONS } from "../src/moteur.js";

// Répond aux questions successives à partir d'un dictionnaire { extrait de la clé: réponse }.
function simuler(entree, reponsesParMotCle) {
  const reponses = {};
  for (let i = 0; i < 15; i++) {
    const r = indemniteLicenciement({ ...entree, reponses });
    if (r.statut !== "question") return { ...r, questions: Object.keys(reponses) };
    const motCle = Object.keys(reponsesParMotCle).find((k) => r.question.cle.endsWith(k));
    assert.ok(motCle, `Question imprévue : ${r.question.cle}`);
    reponses[r.question.cle] = reponsesParMotCle[motCle];
  }
  throw new Error("Trop de questions");
}

test("Liste des conventions : au moins 45, dont métallurgie et Syntec", () => {
  assert.ok(CONVENTIONS.length >= 45);
  assert.ok(CONVENTIONS.some((c) => c.idcc === 3248));
  assert.ok(CONVENTIONS.some((c) => c.idcc === 1486));
});

test("Cas 4 : métallurgie, cadre F-I, 56 ans, 12,5 ans, 5 500 € → 33 605 €", () => {
  // (7 × 1/5 + 5,5 × 3/5) × 5 500 = 25 850 € ; majoration 30 % (55-60 ans) = 33 605 € ; plancher 6 mois = 33 000 €.
  const r = simuler(
    { idcc: 3248, entree: "2013-01-01", sortie: "2025-07-01", notification: "2025-01-01", salaireReference: 5500 },
    {
      "catégorie professionnelle": "'F, G, H ou I'",
      "FGHI . age": "56",
      "absence prolongée ou répétées": "'Non'",
      "remplit conditions pour la retraite": "'Non'",
    },
  );
  assert.equal(r.statut, "resultat");
  assert.equal(r.montant, 33605);
  assert.equal(r.retenu, "conventionnel");
});

test("Cas 5 : Syntec, ingénieur et cadre, 8 ans, 4 500 € → 12 000 €", () => {
  // Syntec (règles depuis 2023) : 1/3 de mois par année pour les ingénieurs et cadres → 8 × 1/3 × 4 500 = 12 000 €.
  // Légal : 8 × 1/4 × 4 500 = 9 000 €.
  const r = simuler(
    { idcc: 1486, entree: "2017-01-01", sortie: "2025-01-01", salaireReference: 4500 },
    { "type de licenciement": "'Non'", "catégorie professionnelle": "'Ingénieurs et cadres'" },
  );
  assert.equal(r.statut, "resultat");
  assert.equal(r.legal, 9000);
  assert.equal(r.montant, 12000);
});

// ---------- Contrôle à la main de 10 conventions (13/12/2026) ----------
// Salaire de référence 3 000 €, fin du contrat le 01/01/2025. Textes lus sur Légifrance (liens dans PROJET.md).
// Légal : 1/4 de mois par année jusqu'à 10 ans, 1/3 au-delà (R1234-2) → 12 ans : 9 500 € ; 20 ans : 17 500 € ; 25 ans : 22 500 €.
const S = 3000, FIN = "2025-01-01";
const cas = (idcc, entree) => ({ idcc, entree, sortie: FIN, salaireReference: S });
const OUI = "'Oui'", NON = "'Non'";

test("Codes des conventions de numéro < 1000 : IDCC sur 4 chiffres (sinon la convention n'était jamais appliquée)", async () => {
  const { codeIdcc } = await import("../src/moteur.js");
  assert.equal(codeIdcc(16), "'IDCC0016'");
  assert.equal(codeIdcc(573), "'IDCC0573'");
  assert.equal(codeIdcc(1486), "'IDCC1486'");
});

test("2216 commerce alimentaire, employé 12 ans → règle identique au légal : 9 500 €", () => {
  const r = simuler(cas(2216, "2013-01-01"), { "licenciement économique": NON, "catégorie professionnelle": "'Employés et ouvriers, personnel de livraison'" });
  assert.equal(r.montant, 9500);
});

test("2216 cadre 25 ans → 3/10 × 10 + 4/10 × 10 + 5/10 × 5 = 9,5 mois = 28 500 € (annexe III, art. 7)", () => {
  const r = simuler(cas(2216, "2000-01-01"), { "licenciement économique": NON, "catégorie professionnelle": "'Cadres'" });
  assert.equal(r.montant, 28500);
});

test("2216 cadre 25 ans, licenciement économique à 52 ans → majoration 20 % : 34 200 € (réponse « Oui » reconnue)", () => {
  const r = simuler(cas(2216, "2000-01-01"), { "licenciement économique": OUI, age: "52", "catégorie professionnelle": "'Cadres'" });
  assert.equal(r.montant, 34200);
});

test("1979 HCR 12 ans → 1/10 × 12 + 1/15 × 2 = 4 000 € < légal : 9 500 € (art. 32)", () => {
  const r = simuler(cas(1979, "2013-01-01"), {});
  assert.equal(r.conventionnel, 4000);
  assert.equal(r.montant, 9500);
});

test("16 transports routiers, cadre 20 ans → 4/10 × 20 = 8 mois = 24 000 € (annexe IV, art. 17)", () => {
  const r = simuler(cas(16, "2005-01-01"), { "catégorie professionnelle": "'Ingénieurs et cadres'", "avant employé ou technicien": NON, age: "50" });
  assert.equal(r.montant, 24000);
});

test("16 transports routiers, TAM 20 ans → 3/10 × 20 = 18 000 € ; ouvrier 12 ans → 2/10 × 12 = 7 200 € < légal 9 500 €", () => {
  assert.equal(simuler(cas(16, "2005-01-01"), { "catégorie professionnelle": "'TAM'", age: "50" }).montant, 18000);
  const o = simuler(cas(16, "2013-01-01"), { "catégorie professionnelle": "'Ouvriers'", "incapacité de conduite": NON, age: "50" });
  assert.equal(o.conventionnel, 7200);
  assert.equal(o.montant, 9500);
});

test("573 commerces de gros, cadre 25 ans → 3/10 × 9 + 4/10 × 10 + 5/10 × 6 = 9,7 mois = 29 100 €", () => {
  const r = simuler(cas(573, "2000-01-01"), { "catégorie professionnelle": "'Cadres'", "cadre durant au moins de 15 ans question": OUI, age: "45" });
  assert.equal(r.montant, 29100);
});

test("573 commerces de gros, employé 20 ans → 1/5 × 20 + 2/15 × 10 = 16 000 € < légal : 17 500 €", () => {
  const r = simuler(cas(573, "2005-01-01"), { "catégorie professionnelle": "'Autres salariés'" });
  assert.equal(r.conventionnel, 16000);
  assert.equal(r.montant, 17500);
});

test("1596 / 1597 bâtiment ouvriers → toujours sous le légal (3/20, 1/20 au-delà de 15 ans, +10 % après 55 ans)", () => {
  const a = simuler(cas(1596, "2005-01-01"), { age: "56" }); // (3 + 0,25) × 1,1 = 3,575 mois = 10 725 €
  assert.equal(a.conventionnel, 10725);
  assert.equal(a.montant, 17500);
  assert.equal(simuler(cas(1597, "2022-01-01"), { age: "40" }).montant, 2250);
});

test("2264 hospitalisation privée, non-cadre 20 ans → 1/5 × 10 + 2/5 × 10 = 6 mois = 18 000 € (art. 47)", () => {
  assert.equal(simuler(cas(2264, "2005-01-01"), { "catégorie professionnelle": "'Non-cadres'" }).montant, 18000);
});

test("2264 cadre : 8 ans → 1/2 × 5 + 1 × 3 = 16 500 € ; 20 ans → 17,5 mois plafonnés à 15 mois = 45 000 € (plafond absent de la bibliothèque)", () => {
  const rep = { "catégorie professionnelle": "'Cadres'", "non cadre durant une période": NON };
  assert.equal(simuler(cas(2264, "2017-01-01"), rep).montant, 16500);
  assert.equal(simuler(cas(2264, "2011-01-01"), rep).montant, 34500); // 11,5 mois, sous le plafond de 12 mois
  assert.equal(simuler(cas(2264, "2005-01-01"), rep).montant, 45000);
});

test("1090 services de l'automobile, 12 ans → règle identique au légal : 9 500 €", () => {
  assert.equal(simuler(cas(1090, "2013-01-01"), {}).montant, 9500);
});

test("2120 banque, non-cadre 20 ans : insuffisance → 1/5 × 40 semestres × 1/13 du salaire annuel = 22 153,85 € ; économique → 1/4 × 40 × 3 000 = 30 000 €", () => {
  const ins = simuler(cas(2120, "2005-01-01"), { "catégorie professionnelle": "'Non-cadres'", "licenciement économique": NON, "licenciement disciplinaire": NON });
  assert.equal(Math.round(ins.montant * 100) / 100, 22153.85);
  const eco = simuler(cas(2120, "2005-01-01"), { "catégorie professionnelle": "'Non-cadres'", "licenciement économique": OUI });
  assert.equal(eco.montant, 30000);
});

test("2609 bâtiment ETAM 20 ans → (2,5/10 × 15 + 3,5/10 × 5) = 5,5 mois ; +10 % après 55 ans : 18 150 € ; à 50 ans : légal 17 500 €", () => {
  assert.equal(simuler(cas(2609, "2005-01-01"), { "age à la fin de son préavis": "56" }).montant, 18150);
  assert.equal(simuler(cas(2609, "2005-01-01"), { "age à la fin de son préavis": "50" }).montant, 17500);
});

test("Conventions en salaire annuel (1672 assurances) : le salaire conventionnel n'est plus divisé par 12", () => {
  // Réponses par défaut (premier choix pertinent) : avant la correction, le conventionnel valait 3 450 € (12 fois trop peu).
  const reponses = {}; let r;
  for (let i = 0; i < 15; i++) {
    r = indemniteLicenciement({ idcc: 1672, entree: "2005-01-01", sortie: FIN, notification: FIN, salaireReference: S, reponses });
    if (r.statut !== "question") break;
    const q = r.question; reponses[q.cle] = q.choix.length ? q.choix[q.choix.length > 1 ? 1 : 0].valeur : "50";
  }
  assert.equal(r.statut, "resultat");
  assert.ok(r.conventionnel > 20000, `conventionnel = ${r.conventionnel}`);
});
