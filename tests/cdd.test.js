// Fin de CDD : cas calculés à la main (règles et sources dans src/cdd.js, vérifiées le 13/12/2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { simuler } from "../src/moteur.js";

const base = { naissance: "1990-01-01", entree: "2025-01-01", notification: "2026-01-01", salaireReference: 2000, reponses: {} };
const cdd = (extra = {}) => ({ type: "general", totalSalaires: 24000, ...extra });

test("Fin au terme, 12 mois, 24 000 € bruts : indemnité 2 400 €, congés 2 640 €, chômage ouvert", () => {
  const r = simuler({ ...base, motif: "cdd-terme", cdd: cdd() });
  assert.equal(r.statut, "resultat");
  assert.equal(r.indemnite.ifc, 2400);            // 10 % × 24 000
  assert.equal(r.congesPayes, 2640);              // 10 % × (24 000 + 2 400)
  assert.equal(r.indemniteNette.net, 1848);       // imposable et soumise à cotisations : 2 400 × 0,77
  assert.equal(r.chomage.statut, "indemnise");
  assert.equal(r.supraLegal, 0);                   // pas de différé spécifique
});

test("Rupture anticipée injustifiée par l'employeur : salaires jusqu'au terme + indemnité de fin de contrat", () => {
  // Fin le 01/07/2026, terme le 31/12/2026 : 183 jours × 2 000 / 30,4375 = 12 024,64 € ; 10 % × 12 000 = 1 200 €.
  const r = simuler({ ...base, entree: "2026-01-01", notification: "2026-07-01", motif: "cdd-employeur", cdd: cdd({ totalSalaires: 12000, terme: "2026-12-31" }) });
  assert.equal(r.indemnite.dommages, 12024.64);
  assert.equal(r.indemnite.ifc, 1200);
  assert.equal(r.indemnite.montant, 13224.64);
});

test("Faute grave : pas d'indemnité de fin de contrat, chômage ouvert", () => {
  const r = simuler({ ...base, motif: "cdd-faute-grave", cdd: cdd() });
  assert.equal(r.indemnite.ifc, 0);
  assert.equal(r.chomage.statut, "indemnise");
});

test("Rupture à l'initiative du salarié : ni indemnité ni chômage", () => {
  const r = simuler({ ...base, motif: "cdd-salarie", cdd: cdd() });
  assert.equal(r.indemnite.ifc, 0);
  assert.equal(r.chomage.statut, "non-indemnise");
});

test("Commun accord : indemnité due et chômage ouvert", () => {
  const r = simuler({ ...base, motif: "cdd-accord", cdd: cdd() });
  assert.equal(r.indemnite.ifc, 2400);
  assert.equal(r.chomage.statut, "indemnise");
});

test("CDI refusé à la fin : pas d'indemnité ; second refus en 12 mois : pas de chômage", () => {
  const r1 = simuler({ ...base, motif: "cdd-terme", cdd: cdd({ cdiPropose: "refuse" }) });
  assert.equal(r1.indemnite.ifc, 0);
  assert.equal(r1.chomage.statut, "indemnise");
  const r2 = simuler({ ...base, motif: "cdd-terme", cdd: cdd({ cdiPropose: "refuse", deuxiemeRefusCdi: true }) });
  assert.equal(r2.chomage.statut, "non-indemnise");
});

test("CDD saisonnier sans convention : pas d'indemnité de fin de contrat", () => {
  const r = simuler({ ...base, motif: "cdd-terme", cdd: cdd({ type: "saisonnier" }) });
  assert.equal(r.indemnite.ifc, 0);
});

test("CDD d'usage de formateur (organismes de formation, 1516, une seule variante) : 6 %", () => {
  const r = simuler({ ...base, idcc: 1516, motif: "cdd-terme", cdd: cdd({ type: "usage" }) });
  assert.equal(r.indemnite.ifc, 1440); // 6 % × 24 000
});

test("CDD d'usage, Syntec (deux variantes) : question posée, puis 6 % pour l'évènementiel", () => {
  const e = { ...base, idcc: 1486, motif: "cdd-terme", cdd: cdd({ type: "usage" }) };
  const q = simuler(e);
  assert.equal(q.statut, "question");
  assert.equal(q.question.choix.length, 2);
  const r = simuler({ ...e, reponses: { [q.question.cle]: "'usage intervention évènementiel'" } });
  assert.equal(r.indemnite.ifc, 1440);
});

test("CDD d'usage sans taux conventionnel (métallurgie) : pas d'indemnité", () => {
  const r = simuler({ ...base, idcc: 3248, motif: "cdd-terme", cdd: cdd({ type: "usage" }) });
  assert.equal(r.indemnite.ifc, 0);
});

test("Rémunération non saisie : estimée au prorata du salaire mensuel", () => {
  // 365 jours / 30,4375 × 2 000 = 23 983,57 € ; 10 % = 2 398,36 €.
  const r = simuler({ ...base, motif: "cdd-terme", cdd: { type: "general" } });
  assert.equal(r.indemnite.ifc, 2398.36);
});
