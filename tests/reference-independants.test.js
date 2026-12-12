// Cas de référence indépendants (audit du 12/12/2026) : résultats calculés à la main à partir des textes,
// sans passer par le moteur. Sources : Code du travail (L1234-9, R1234-2), convention Syntec (IDCC 1486, art. 19),
// Unédic (fiches salaire de référence, retenues sociales, durée), Cnav et Agirc-Arrco (formules de pension),
// impots.gouv.fr et LégiSocial (régime des indemnités de rupture 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { simuler, verifierEntree } from "../src/moteur.js";
import { estimerRetraite } from "../src/retraite.js";
import { netJournalier, allocationJournaliere } from "../src/chomage.js";
import { indemniteNette } from "../src/fiscal-rupture.js";

const proche = (obtenu, attendu, msg) => assert.ok(Math.abs(obtenu - attendu) < 0.02, `${msg} : ${obtenu} au lieu de ${attendu}`);

// Répond aux questions de convention : premier choix correspondant aux préférences, sinon le premier.
function simulerComplet(e, preferences = []) {
  const reponses = {};
  for (let i = 0; i < 15; i++) {
    const r = simuler({ ...e, reponses });
    if (r.statut !== "question") return r;
    const q = r.question;
    let c = null;
    for (const re of preferences) { c = q.choix.find((x) => re.test(x.libelle)); if (c) break; }
    reponses[q.cle] = c ? c.valeur : (q.choix[0]?.valeur ?? "0");
  }
  throw new Error("trop de questions");
}
const base = { motif: "personnel", naissance: "1975-05-10" };
const montant = (r) => r.indemnite?.montant ?? 0;

// ---------- Indemnités ----------
test("Légal : 6 ans 2 mois (préavis compris), 3 000 € → 6,1667 × 1/4 × 3 000 = 4 625 €", () => {
  const r = simulerComplet({ ...base, entree: "2020-01-01", notification: "2026-01-01", salaireReference: 3000 });
  assert.equal(r.finContrat, "2026-03-01");
  proche(montant(r), 4625, "indemnité");
});

test("Légal : 12 ans 8 mois, 4 000 € → 10 × 1 000 + 2,6667 × 1 333,33 = 13 555,56 €", () => {
  proche(montant(simulerComplet({ ...base, entree: "2013-07-01", notification: "2026-01-01", salaireReference: 4000 })), 13555.56, "indemnité");
});

test("Légal : 10 mois (préavis d'un mois compris), 2 500 € → 10/12 × 1/4 × 2 500 = 520,83 €", () => {
  proche(montant(simulerComplet({ ...base, entree: "2025-03-01", notification: "2025-12-01", salaireReference: 2500 })), 520.83, "indemnité");
});

test("Légal : moins de 8 mois → aucune indemnité", () => {
  const r = simulerComplet({ ...base, entree: "2025-06-01", notification: "2025-12-01", salaireReference: 2500 });
  assert.equal(r.indemnite.statut, "non-due");
});

test("Rupture conventionnelle : 10 ans pile, 3 500 € → minimum 8 750 €", () => {
  proche(montant(simulerComplet({ ...base, motif: "rupture-conventionnelle", entree: "2016-07-01", notification: "2026-07-01", salaireReference: 3500 })), 8750, "indemnité");
});

test("Inaptitude professionnelle : 12 ans, 3 000 € → 2 × 9 500 = 19 000 € + préavis payé 6 000 €", () => {
  const r = simulerComplet({ ...base, motif: "inaptitude-pro", entree: "2014-01-01", notification: "2026-01-01", salaireReference: 3000 });
  proche(montant(r), 19000, "indemnité");
  proche(r.compensatrice, 6000, "préavis");
});

test("Faute grave : aucune indemnité", () => {
  const r = simulerComplet({ ...base, motif: "faute-grave", entree: "2014-01-01", notification: "2026-01-01", salaireReference: 3000 });
  assert.notEqual(r.indemnite?.statut, "resultat");
});

test("Syntec, cadre, 8 ans 3 mois (préavis de 3 mois), 5 000 € → 1/3 × 8,25 × 5 000 = 13 750 €", () => {
  const r = simulerComplet({ ...base, idcc: 1486, entree: "2018-01-01", notification: "2026-01-01", salaireReference: 5000 }, [/ingénieur|cadre/i, /^non$/i]);
  assert.equal(r.preavis.duree, 3);
  proche(montant(r), 13750, "indemnité");
});

// ---------- Chômage ----------
const chomage = (sal, x = {}) => simuler({ motif: "personnel", naissance: "1981-03-01", entree: "2014-01-01", notification: "2026-01-01", salaireReference: sal, salaireAnnuel: sal * 12, ...x }).chomage;

test("Chômage 2 000 €/mois : 39,74 € brut ; net 37,77 € (pas de CSG-CRDS sous le seuil de 61 €)", () => {
  const c = chomage(2000);
  proche(c.allocationJournaliere, 39.74, "brut");
  proche(netJournalier(c.allocationJournaliere, c.sjr), 37.77, "net");
});

test("Chômage 4 000 €/mois : 74,96 € brut ; net 74,96 − 3,95 − 4,67 = 66,34 €", () => {
  const c = chomage(4000);
  proche(c.allocationJournaliere, 74.96, "brut");
  proche(netJournalier(c.allocationJournaliere, c.sjr), 66.34, "net");
});

test("Écrêtement : allocation de 67,47 € → CSG-CRDS limitées pour garder 61 € net", () => {
  const sjr = 118.36;
  const brut = allocationJournaliere(sjr);
  proche(brut, 67.47, "brut");
  proche(netJournalier(brut, sjr), 61, "net");
});

test("Chômage 8 000 €/mois : 149,92 € brut, puis 104,94 € à partir du 7e mois (dégressivité)", () => {
  const c = chomage(8000);
  proche(c.allocationJournaliere, 149.92, "brut");
  proche(c.periodes[1].brut, 104.94, "dégressif");
});

test("Chômage 20 000 €/mois : salaire de référence plafonné à 4 PASS → 300,21 € brut", () => {
  const c = chomage(20000);
  proche(c.sjr, 526.68, "salaire journalier");
  proche(c.allocationJournaliere, 300.21, "brut");
});

test("Chômage à 58 ans à la fin du contrat : 822 jours", () => {
  assert.equal(chomage(4000, { naissance: "1968-03-01" }).duree, 822);
});

test("20 000 € négociés : différé spécifique 179 jours plafonné à 150", () => {
  assert.equal(chomage(4000, { supplementNegocie: 20000 }).differes.specifique, 150);
});

// ---------- Retraite ----------
const retraite = () => estimerRetraite({ mode: "releve", naissance: "1962-06-15", trimestres: 150, points: 8000, sam: 40000, salaireAnnuel: 48000, enfants: 0, beneficiaireEnfants: "non", finContrat: "2025-12-31", anneeReleve: 2025 }, null, "2026-12-12");

test("Retraite à 67 ans, 154/169 trimestres : 1 380,53 € de base + 874,25 € Agirc-Arrco = 2 254,78 € net", () => {
  // Base : 40 000 × 50 % × 154/169 / 12 × (1 − 9,1 %) ; Agirc-Arrco : 8 000 × 1,4587 / 12 × (1 − 10,1 %).
  proche(retraite().resultats.find((x) => x.age === 67).netMensuel, 2254.78, "net");
});

test("Retraite à 65 ans : décote de 8 trimestres (taux 45 %) et coefficient Agirc-Arrco 0,92 → 2 046,79 € net", () => {
  proche(retraite().resultats.find((x) => x.age === 65).netMensuel, 2046.79, "net");
});

// ---------- Net de l'indemnité ----------
test("Indemnité au minimum légal ou conventionnel : nette, non imposable", () => {
  const n = indemniteNette({ minimum: 20000, salaireAnnuel: 48000 });
  assert.equal(n.net, 20000);
  assert.equal(n.imposable, 0);
});

test("Somme négociée de 30 000 € en plus de 20 000 € : CSG-CRDS de 9,7 % sur 30 000 € → 47 090 € net", () => {
  const n = indemniteNette({ minimum: 20000, supplement: 30000, salaireAnnuel: 60000 });
  assert.equal(n.csgCrds, 2910);
  assert.equal(n.net, 47090);
  assert.equal(n.imposable, 0);
});

test("Rupture conventionnelle avec retraite possible : tout est soumis (30 000 € → 23 040 € net, imposable)", () => {
  const n = indemniteNette({ minimum: 30000, salaireAnnuel: 60000, retraitePossible: true });
  assert.equal(n.net, 23040);
  assert.equal(n.imposable, 30000);
});

test("Rupture conventionnelle à 66 ans : le moteur détecte la retraite possible", () => {
  const r = simulerComplet({ ...base, motif: "rupture-conventionnelle", naissance: "1960-01-01", entree: "2000-01-01", notification: "2026-07-01", salaireReference: 3000 });
  assert.equal(r.retraitePossible, true);
  assert.ok(r.indemniteNette.net < r.indemniteNette.brut);
});

// ---------- Contrôle des saisies ----------
test("Saisies incohérentes refusées avec un message", () => {
  const e = { ...base, entree: "2010-01-01", notification: "2026-01-01", salaireReference: 3000 };
  assert.equal(verifierEntree(e), null);
  for (const faux of [
    { salaireReference: -3000 }, { salaireReference: 0 }, { naissance: "2015-01-01" }, { entree: "1970-01-01" },
    { entree: "2027-01-01" }, { notification: "2060-01-01" }, { notification: "2027-02-30" }, { joursConges: -5 },
    { retraite: { mode: "releve", trimestres: -10 } },
  ]) {
    assert.equal(simuler({ ...e, ...faux }).statut, "erreur", JSON.stringify(faux));
  }
});

test("Chômage arrêté à 67 ans (taux plein automatique) : née le 01/03/1960 → dernier jour le 28/02/2027", () => {
  const r = simulerComplet({ ...base, motif: "rupture-conventionnelle", naissance: "1960-03-01", entree: "2000-01-04", notification: "2026-09-30", salaireReference: 4000 });
  assert.equal(r.chomage.fin, "2027-02-28");
});

// ---------- Lot B : dispense de préavis, reprise d'emploi ----------
test("Dispense demandée par le salarié, départ le jour de la notification : préavis non payé, 12 ans 6 mois → 13 333,33 €", () => {
  const r = simulerComplet({ ...base, entree: "2013-07-01", notification: "2026-01-01", salaireReference: 4000, dispense: "salarie" });
  assert.equal(r.finContrat, "2026-01-01");
  assert.equal(r.compensatrice, 0);
  proche(montant(r), 13333.33, "indemnité");
});

test("Dispense à l'initiative de l'employeur : préavis payé (2 × 4 000 €), date de fin inchangée", () => {
  const r = simulerComplet({ ...base, entree: "2013-07-01", notification: "2026-01-01", salaireReference: 4000, dispense: "employeur" });
  assert.equal(r.finContrat, "2026-03-01");
  assert.equal(r.compensatrice, 8000);
});

const avecReprise = (salaireRepris, x = {}) => simuler({ motif: "personnel", naissance: "1981-03-01", entree: "2014-01-01", notification: "2026-01-01", salaireReference: 4000, salaireAnnuel: 48000, reprise: { date: "2026-06-01", salaireAnnuel: salaireRepris * 12 }, ...x }).chomage;

test("Reprise à 2 000 € brut : juin = 74,96 × 30 − 70 % × 2 000 = 848,80 € → 11 jours consommés, 824,56 € versés", () => {
  const c = avecReprise(2000);
  const juin = c.periodes.find((p) => p.cumul && p.du === "2026-06-01");
  proche(juin.brut * juin.jours, 824.56, "allocation de juin");
  assert.equal(juin.joursConsommes, 11);
  assert.ok(c.duree <= 548, "jamais plus que les droits ouverts");
});

test("Reprise mieux payée que l'ancien salaire : plus d'allocation, droits conservés", () => {
  const c = avecReprise(5000);
  assert.equal(c.periodes.filter((p) => p.cumul).length, 0);
  assert.ok(c.reliquatJours > 400, `reliquat ${c.reliquatJours}`);
});

// ---------- Lot C : fin de carrière, carrière longue, surcote, affiliation ----------
const fin = (naissance, trimestres, x = {}) => simuler({
  motif: "personnel", naissance, entree: "2005-01-03", notification: "2026-01-02", salaireReference: 4000, salaireAnnuel: 48000,
  retraite: { mode: "releve", trimestres, points: 8000, sam: 40000, enfants: 0, beneficiaireEnfants: "non" }, ...x,
});

test("Tous les trimestres à l'âge légal : le chômage s'arrête la veille de l'âge légal", () => {
  // Né le 15/01/1964 : âge légal 62 ans et 9 mois, soit le 01/11/2026 (premier jour du mois suivant).
  const r = fin("1964-01-15", 175);
  assert.equal(r.chomage.fin, "2026-10-31");
});

test("Trimestres manquants à l'âge légal, conditions réunies : allocation maintenue jusqu'à 67 ans", () => {
  const r = fin("1965-01-15", 120);
  assert.ok(r.chomage.periodes.some((p) => /maintien/.test(p.nature)), "période de maintien");
  assert.equal(r.chomage.fin, "2032-01-31");
});

test("Carrière longue : le chômage déjà compté comme cotisé sur le relevé réduit celui de la projection", () => {
  const e = { mode: "releve", naissance: "1966-03-01", trimestres: 140, trimestresCotises: 130, points: 8000, sam: 40000, salaireAnnuel: 48000, enfants: 0, beneficiaireEnfants: "non", finContrat: "2026-06-30", ageDebut: 17 };
  const chomage = { statut: "indemnise", debut: "2026-07-08", fin: "2028-12-31", periodes: [] };
  const sans = estimerRetraite({ ...e, chomageCotisesPasses: 0 }, chomage, "2026-12-12").resultats[0].cotises;
  const avec = estimerRetraite({ ...e, chomageCotisesPasses: 4 }, chomage, "2026-12-12").resultats[0].cotises;
  assert.equal(sans - avec, 4);
});

test("Surcote : reprise d'emploi au-delà de l'âge légal avec tous les trimestres → 1,25 % par trimestre", () => {
  const r = fin("1964-01-15", 175, { reprise: { date: "2026-06-01", salaireAnnuel: 36000 } });
  const a66 = r.retraite.resultats.find((x) => x.age === 66);
  const attendu = Math.min(a66.trimestres - a66.trimestresRequis, Math.floor(((Date.parse(a66.depart) - Date.parse("2026-11-01")) / 864e5) / 91.31));
  assert.ok(a66.surcote > 0);
  assert.ok(Math.abs(a66.surcote - attendu) <= 1, `${a66.surcote} contre ${attendu}`);
});

test("Ouverture des droits : 4 mois dans l'entreprise + 6 mois d'emploi antérieur → indemnisé", () => {
  const e = { motif: "personnel", naissance: "1990-01-01", entree: "2025-10-01", notification: "2026-01-01", salaireReference: 2500, salaireAnnuel: 30000 };
  assert.equal(simuler(e).chomage.statut, "non-indemnise");
  assert.equal(simuler({ ...e, moisEmploiAnterieur: 6 }).chomage.statut, "indemnise");
});
