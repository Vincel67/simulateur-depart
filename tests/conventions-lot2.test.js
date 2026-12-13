// Contrôle à la main de 27 conventions supplémentaires (nuit du 13/12/2026).
// Chaque montant attendu est calculé à la main à partir du texte de la convention (Légifrance, vérifié le 13/12/2026,
// ou source secondaire citant l'article quand Légifrance n'a pas répondu : indiqué « (secondaire) »).
// Salaire de référence 3 000 € ; sortie au 01/01/2025 sauf mention.
import { test } from "node:test";
import assert from "node:assert/strict";
import { indemniteLicenciement } from "../src/moteur.js";

function simuler(entree, reponsesParMotCle) {
  const reponses = {};
  for (let i = 0; i < 15; i++) {
    const r = indemniteLicenciement({ ...entree, reponses });
    if (r.statut !== "question") return r;
    const motCle = Object.keys(reponsesParMotCle).find((k) => r.question.cle.endsWith(k));
    assert.ok(motCle, `Question imprévue : ${r.question.cle}`);
    reponses[r.question.cle] = reponsesParMotCle[motCle];
  }
  throw new Error("Trop de questions");
}

const Q = (v) => `'${v}'`;
// [libellé, idcc, entrée, réponses, montant attendu, conventionnel attendu (facultatif), sortie (facultatif)]
const CAS = [
  // 3043 propreté, art. 4.11.3 : 1/10 (2-5 ans), 1/6 (6-10), 1/5 au-delà → 3,33 mois à 20 ans, la loi l'emporte.
  ["3043 propreté, 20 ans", 3043, "2005-01-01", {}, 17500, 10000],
  // 1517 commerce de détail non alimentaire, art. 4 ch. VI : 1/4 (10 ans), 1/3 au-delà, + 1/15 au-delà de 10 ans.
  ["1517, 20 ans : 2,5 + 3,33 + 0,67 = 6,5 mois", 1517, "2005-01-01", {}, 19500, 19500],
  ["1517, 12 ans : 2,5 + 0,67 + 0,13 = 3,3 mois", 1517, "2013-01-01", {}, 9900, 9900],
  // 3127 services à la personne, partie II ch. 4 : 1/5 + 2/15 au-delà de 10 ans → la loi l'emporte.
  ["3127, 20 ans", 3127, "2005-01-01", {}, 17500, 16000],
  // 2941 aide à domicile, art. 26.1 b : 1/4 puis 1/3 = légal.
  ["2941, 20 ans", 2941, "2005-01-01", {}, 17500],
  // 1501 restauration rapide, art. 13 : cadres 2/10 + 1/15 (5-10) + 2/15 (10-15) + 3/15 (> 15) ; économique, 50 ans et
  // 10 ans : + 15 %.
  ["1501 cadre, 20 ans, personnel : 6 mois", 1501, "2005-01-01", { "catégorie professionnelle": Q("Cadres"), "licenciement économique": Q("Non") }, 18000],
  ["1501 cadre, 20 ans, économique, 55 ans : 6 × 1,15", 1501, "2005-01-01", { "catégorie professionnelle": Q("Cadres"), "licenciement économique": Q("Oui"), age: "55" }, 20700],
  ["1501 non-cadre, 20 ans : 3,33 mois, la loi l'emporte", 1501, "2005-01-01", { "catégorie professionnelle": Q("Non-cadres"), "licenciement économique": Q("Non") }, 17500, 10000],
  // 2596 coiffure, art. 7.5.1 : cadres et maîtrise 1/4 par année, 6 mois au plus → la loi l'emporte.
  ["2596 cadre, 30 ans", 2596, "1995-01-01", { "catégorie professionnelle": Q("Cadres") }, 27500, 18000],
  // 176 industrie pharmaceutique, art. 36 (secondaire) : taux par palier × toutes les années, + 1 mois (45 ans ou
  // 15 ans d'ancienneté), + 1 mois au-delà de 50 ans ; 20 mois au plus hors majorations.
  ["176, 20 ans, 45 ans : 20 × 0,45 + 1", 176, "2006-12-15", { age: "45" }, 30000, 30000, "2026-12-15"],
  ["176, 20 ans, 52 ans : 20 × 0,45 + 2", 176, "2006-12-15", { age: "52" }, 33000, 33000, "2026-12-15"],
  ["176, 7 ans, 40 ans : 7 × 0,34", 176, "2019-12-15", { age: "40" }, 7140, 7140, "2026-12-15"],
  ["176, 40 ans, 60 ans : 20 (plafond) + 2", 176, "1986-12-15", { age: "60" }, 66000, 66000, "2026-12-15"],
  // 44 chimie, avenants 1, 2 et 3 : ouvriers 3/10, + 1 mois > 50 ans, + 2 mois > 55 ans, 14 mois au plus ; ETAM 3/10,
  // 4/10 dès 10 ans, 5/10 dès 20 ans, 18 mois au plus ; cadres 4/10, 6/10 (10-15), 8/10 (> 15), + 1 mois > 45 ans,
  // + 2 mois > 55 ans, 20 mois au plus (plafond appliqué majorations comprises, comme la bibliothèque officielle).
  ["44 ouvrier, 20 ans, 52 ans : 6 + 1", 44, "2005-01-01", { "catégorie professionnelle": Q("Ouvriers et collaborateurs (Groupes I à III)"), age: "52" }, 21000],
  ["44 ETAM, 20 ans, 45 ans : 20 × 0,5", 44, "2005-01-01", { "catégorie professionnelle": Q("Agents de maîtrise et techniciens (Groupe IV)"), age: "45" }, 30000],
  ["44 cadre, 20 ans, 46 ans : 11 + 1", 44, "2005-01-01", { "catégorie professionnelle": Q("Ingénieurs et cadres (Groupe V)"), age: "46" }, 36000],
  // 292 plasturgie, art. 9 cadres : 3/10 jusqu'à 8 ans, 4/10 (9-13), 5/10 au-delà, 15 mois au plus.
  ["292 cadre, 20 ans : 2,4 + 2 + 3,5", 292, "2005-01-01", { "catégorie professionnelle": Q("Cadres (Coefficient 900 et plus)") }, 23700],
  ["292 cadre, 40 ans : plafond 15 mois", 292, "1985-01-01", { "catégorie professionnelle": Q("Cadres (Coefficient 900 et plus)") }, 45000],
  // 2614 ETAM travaux publics, art. 8.5 (secondaire) : 2,5/10 (2-15 ans), 3,5/10 au-delà, 10 mois au plus, + 10 %
  // au-delà de 55 ans, même sur le montant plafonné.
  ["2614, 10 ans, 56 ans : 2,5 × 1,1", 2614, "2015-01-01", { age: "56" }, 8250],
  // 2148 télécommunications, art. 4.4.1 : 3 % du salaire annuel (9 ans), 4 % (10-25 ans), + 5 % ou + 10 % à 50 ans,
  // 101 % au plus.
  ["2148, 20 ans, 45 ans : 71 %", 2148, "2005-01-01", { age: "45" }, 25560],
  ["2148, 20 ans, 52 ans : 81 %", 2148, "2005-01-01", { age: "52" }, 29160],
  ["2148, 35 ans, 60 ans : 101 %", 2148, "1990-01-01", { age: "60" }, 36360],
  // 86 publicité, art. 31 et 69 : 33 % de mois par année jusqu'à 15 ans, 40 % au-delà.
  ["86, 20 ans : 4,95 + 2", 86, "2005-01-01", {}, 20850],
  // 275 transport aérien (sol), art. 20 : 1/4 (5 ans), 2/5, puis 3/5 et 4/5 (non-cadres) ou 4/5 et 1 (cadres),
  // 1 au-delà de 20 ans, 18 mois au plus ; cadres de 50 ans et 10 ans : + 1 ou + 2 mois hors plafond.
  ["275 non-cadre, 20 ans : 10,25 mois", 275, "2005-01-01", { "catégorie professionnelle": Q("Non-cadres") }, 30750],
  ["275 cadre, 20 ans, 52 ans : 12,25 + 1", 275, "2005-01-01", { "catégorie professionnelle": Q("Cadres"), age: "52" }, 39750],
  ["275 cadre, 30 ans, 56 ans : 18 + 2", 275, "1995-01-01", { "catégorie professionnelle": Q("Cadres"), age: "56" }, 60000],
  // 1996 pharmacie d'officine, art. 21 et annexe cadres art. 6.
  ["1996 non-cadre, 20 ans : 2,5 + 3,34", 1996, "2005-01-01", { "catégorie professionnelle": Q("Non-cadres") }, 17520],
  ["1996 cadre, 20 ans, autre motif : 4,5 + 2,5", 1996, "2005-01-01", { "catégorie professionnelle": Q("Cadres"), "licenciement économique question": Q("Non") }, 21000],
  ["1996 cadre, 20 ans, économique : 3 + 1,67 + 2,5", 1996, "2005-01-01", { "catégorie professionnelle": Q("Cadres"), "licenciement économique question": Q("Oui") }, 21510],
  // 2098 prestataires tertiaires, avenant cadres art. 3.1 : 3/10, 4/10, 5/10, 6/10 par tranche de 5 ans ; + 10 %
  // (50-55 ans), + 25 % (> 55 ans) ; 18 mois au plus.
  ["2098 cadre, 20 ans, 56 ans : 9 × 1,25", 2098, "2005-01-01", { "inaptitude suite à un accident non professionnelle": Q("Non"), "catégorie professionnelle": Q("Cadres"), age: "56" }, 33750],
  ["2098 cadre, 30 ans, 56 ans : plafond 18 mois", 2098, "1995-01-01", { "inaptitude suite à un accident non professionnelle": Q("Non"), "catégorie professionnelle": Q("Cadres"), age: "56" }, 54000],
  // 675 habillement succursales, avenant cadres art. 16 : 1/10 (2-5), 1/5 (5-15), + 2/5 au-delà de 15 ans, 12 mois ;
  // + 50 % (indemnité et plafond) à 50 ans et 20 ans ; 6 mois au plus en licenciement économique collectif.
  ["675 cadre, 21 ans, 52 ans : 5,4 × 1,5", 675, "2004-01-01", { "catégorie professionnelle": Q("Cadres"), "licenciement collectif question": Q("Non"), age: "52" }, 24300],
  ["675 cadre, 30 ans, collectif : plafond 6 mois, la loi l'emporte", 675, "1995-01-01", { "catégorie professionnelle": Q("Cadres"), "licenciement collectif question": Q("Oui"), age: "55" }, 27500, 18000],
  // 1606 bricolage, art. 9.2.4 et annexe cadres art. 10 : 2 % des salaires annuels par année ; cadres de 50 ans : + 50 %.
  ["1606 cadre, 20 ans, 52 ans : 14 400 × 1,5", 1606, "2005-01-01", { "catégorie professionnelle": Q("Cadres"), age: "52" }, 21600],
  // 1043 gardiens d'immeubles, art. 16 : 1/5, + 2/15 au-delà de 7 ans, + 1/10 au-delà de 19 ans.
  ["1043, 30 ans : 6 + 3,07 + 1,1", 1043, "1995-01-01", {}, 30500],
  // 1483 habillement détail (secondaire) : cadres 1/4 jusqu'à 16 ans, 1/3 au-delà ; + 25 % à 50 ans avec 15 ans.
  ["1483 cadre, 20 ans, 52 ans : 5,33 × 1,25", 1483, "2005-01-01", { "catégorie professionnelle": Q("Cadres"), age: "52" }, 20000],
  // 3248 métallurgie, art. 75.3.1.2 et 75.3.3 : F-I 1/5 (7 ans), 3/5 au-delà, 18 mois ; + 20 % (50-55), + 30 % (55-60).
  ["3248 F-I, 20 ans, 52 ans : 9,2 × 1,2", 3248, "2005-01-01", { "catégorie professionnelle": Q("F, G, H ou I"), "absence prolongée ou répétées": Q("Non"), age: "52", "remplit conditions pour la retraite": Q("Non") }, 33120],
  ["3248 F-I, 30 ans, 57 ans : plafond 18 mois", 3248, "1995-01-01", { "catégorie professionnelle": Q("F, G, H ou I"), "absence prolongée ou répétées": Q("Non"), age: "57", "remplit conditions pour la retraite": Q("Non") }, 54000],
  // 1486 Syntec, avenant 46 art. 4.5 : ingénieurs et cadres 1/3 par année dès 2 ans, sans plafond.
  ["1486 IC, 40 ans : 13,33 mois", 1486, "1985-01-01", { "catégorie professionnelle": Q("Ingénieurs et cadres") }, 40000],
  // 1672 assurances, art. 92 et dispositions cadres art. 8 : % du salaire annuel × années, taux selon l'ancienneté
  // totale ; + 0,5 % (non-cadres) ou + 0,75 % (cadres) par année à 50 ans.
  ["1672 non-cadre, 20 ans, 45 ans : 70 %", 1672, "2005-01-01", { "catégorie professionnelle": Q("Non-cadres (Classes 1 à 4)"), age: "45" }, 25200],
  ["1672 cadre, 20 ans, 52 ans : 115 %", 1672, "2005-01-01", { "catégorie professionnelle": Q("Cadres (Classes 5 à 7)"), "avant non cadres": Q("Non"), age: "52" }, 41400],
  // Conventions alignées sur l'indemnité légale ou en dessous (sources secondaires citant le texte, 13/12/2026) :
  // 787 experts-comptables (art. 6.2.1, renvoi au barème légal), 843 boulangerie artisanale, 1527 immobilier
  // (art. 33, renvoi à R1234-2), 1518 ÉCLAT (1/4 puis 1/3 dès la 11e année) ; 1147 cabinets médicaux (1/5 + 2/15),
  // 1740 ouvriers du bâtiment Île-de-France (barème inférieur au légal) : la loi l'emporte dans tous les cas.
  ["787, 20 ans : légal", 787, "2005-01-01", {}, 17500],
  ["843, 20 ans : légal", 843, "2005-01-01", {}, 17500],
  ["1527, 20 ans : légal", 1527, "2005-01-01", {}, 17500],
  ["1518, 20 ans : légal", 1518, "2005-01-01", {}, 17500],
  ["1147, 20 ans : 1/5 + 2/15 = 16 000 €, la loi l'emporte", 1147, "2005-01-01", {}, 17500, 16000],
  ["1740, 40 ans, 60 ans : barème sous la loi", 1740, "1985-01-01", { age: "60" }, 37500],
  // 1480 journalistes, Code du travail L7112-3 : un mois par année ou fraction, 15 mois au plus.
  ["1480, 5 ans et 6 mois : 6 mois", 1480, "2019-07-01", {}, 18000],
  ["1480, 8 mois : 1 mois", 1480, "2024-05-01", {}, 3000],
];

for (const [libelle, idcc, entree, rep, attendu, conventionnel, sortie] of CAS) {
  test(`${libelle} → ${attendu} €`, () => {
    const s = sortie ?? "2025-01-01";
    const r = simuler({ idcc, entree, sortie: s, notification: s, salaireReference: 3000 }, rep);
    assert.equal(r.statut, "resultat");
    assert.equal(r.montant, attendu);
    if (conventionnel !== undefined) assert.equal(r.conventionnel, conventionnel);
  });
}

test("Journalistes, plus de 15 ans : 15 mois et renvoi à la commission arbitrale", () => {
  const r = simuler({ idcc: 1480, entree: "2005-01-01", sortie: "2025-01-01", notification: "2025-01-01", salaireReference: 3000 }, {});
  assert.equal(r.montant, 45000);
  assert.equal(r.commissionArbitrale, true);
  assert.match(r.avertissement, /commission arbitrale/);
});

test("Motif économique déduit du parcours : la question n'est plus posée (1996, cadre)", () => {
  const base = { idcc: 1996, entree: "2005-01-01", sortie: "2025-01-01", notification: "2025-01-01", salaireReference: 3000 };
  const eco = simuler({ ...base, motif: "economique" }, { "catégorie professionnelle": Q("Cadres") });
  const perso = simuler({ ...base, motif: "personnel" }, { "catégorie professionnelle": Q("Cadres") });
  assert.equal(eco.montant, 21510);
  assert.equal(perso.montant, 21000);
});

test("Chimie, cadre de 58 ans, 35 ans : plafond 20 mois et avertissement sur la majoration d'âge", () => {
  const r = simuler(
    { idcc: 44, entree: "1990-01-01", sortie: "2025-01-01", notification: "2025-01-01", salaireReference: 3000 },
    { "catégorie professionnelle": Q("Ingénieurs et cadres (Groupe V)"), age: "58" },
  );
  assert.equal(r.montant, 60000);
  assert.match(r.avertissement, /2 mois/);
});

test("Chimie, cadre de 46 ans, 20 ans : sous le plafond, pas d'avertissement", () => {
  const r = simuler(
    { idcc: 44, entree: "2005-01-01", sortie: "2025-01-01", notification: "2025-01-01", salaireReference: 3000 },
    { "catégorie professionnelle": Q("Ingénieurs et cadres (Groupe V)"), age: "46" },
  );
  assert.equal(r.montant, 36000);
  assert.equal(r.avertissement, undefined);
});
