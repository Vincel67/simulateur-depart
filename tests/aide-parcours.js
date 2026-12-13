// Outil des tests de parcours complets (tests/parcours-*.test.js) : déroule une simulation complète comme l'interface
// (questions de convention répondues l'une après l'autre, retraite, budget), puis vérifie des invariants sur tout le
// résultat. Ajouté le 13/12/2026 après deux défauts que les tests unitaires n'avaient pas vus (retraite « NaN € »,
// indemnité de convention à 0 € par collision de clés) : ces tests contrôlent l'enchaînement, pas une règle isolée.
import assert from "node:assert/strict";
import { simulerAvecFrise } from "../src/moteur.js";

export const AUJOURDHUI = "2026-12-13";
export const PROFILS = [
  { nom: "senior", naissance: "1968-05-01", entree: "1995-03-01", salaireReference: 3500 },
  { nom: "milieu", naissance: "1979-09-15", entree: "2012-06-01", salaireReference: 2800 },
  { nom: "jeune", naissance: "1996-02-10", entree: "2024-03-01", salaireReference: 2100 },
];

// Nombres invalides n'importe où dans le résultat (JSON.stringify transformerait NaN en null : on parcourt l'objet).
export function nombresInvalides(objet, chemin = "", vus = new Set()) {
  if (objet == null || typeof objet !== "object") return typeof objet === "number" && Number.isNaN(objet) ? [chemin] : [];
  if (vus.has(objet)) return [];
  vus.add(objet);
  const out = [];
  for (const [k, v] of Object.entries(objet)) {
    if (typeof v === "number" && Number.isNaN(v)) out.push(`${chemin}.${k}`);
    else if (typeof v === "string" && /\bNaN\b|undefined/.test(v)) out.push(`${chemin}.${k} = « ${v.slice(0, 60)} »`);
    else if (v && typeof v === "object") out.push(...nombresInvalides(v, `${chemin}.${k}`, vus));
  }
  return out;
}

// Répond aux questions de convention : le choix varie selon `graine` pour parcourir plusieurs branches des règles.
export function parcours(e, graine = 0, f = {}) {
  const reponses = {};
  let s;
  for (let k = 0; k < 20; k++) {
    s = simulerAvecFrise({ ...e, reponses }, { aujourdHui: AUJOURDHUI, horizonAnnees: 5, capital: { epargne: 50000, depenses: 2500 }, ...f });
    if (s.statut !== "question") return { s, questions: k };
    const q = s.simulation.question;
    reponses[q.cle] = q.choix.length ? q.choix[(graine + k) % q.choix.length].valeur : q.type === "date" ? "2020-01-01" : "10";
  }
  assert.fail(`${e.idcc ?? "sans convention"} ${e.motif} : plus de 20 questions (boucle ?)`);
}

export function verifier(s, e, etiquette) {
  const ctx = `${etiquette} :`;
  assert.notEqual(s.statut, "erreur", `${ctx} erreur « ${s.simulation?.message} »`);
  const invalides = nombresInvalides(s);
  assert.equal(invalides.length, 0, `${ctx} valeurs invalides ${invalides.slice(0, 5).join(", ")}`);
  if (s.statut !== "resultat") return;
  const r = s.simulation;
  assert.ok(r.finContrat >= e.notification || /^cdd-/.test(e.motif), `${ctx} fin du contrat avant la notification`);
  const i = r.indemnite;
  if (i && i.statut === "resultat") {
    assert.ok(i.montant >= 0, `${ctx} indemnité négative`);
    if (i.legal != null && !i.cdd) assert.ok(i.montant >= i.legal - 0.01, `${ctx} indemnité retenue inférieure au minimum légal`);
    if (i.conventionnel != null) assert.ok(i.conventionnel >= 0, `${ctx} indemnité conventionnelle négative`);
  }
  const c = r.chomage;
  if (c && c.statut === "indemnise") {
    assert.ok(c.debut > r.finContrat, `${ctx} chômage avant la fin du contrat`);
    assert.ok(c.fin >= c.debut, `${ctx} fin du chômage avant son début`);
    for (const p of c.periodes) assert.ok(p.cumul ? p.net >= 0 : p.mensuelNet > 0, `${ctx} allocation nulle ou négative`);
  }
  if (r.retraite && r.retraite.statut === "resultat") for (const x of r.retraite.resultats) assert.ok(x.netMensuel > 0 && x.depart > r.finContrat, `${ctx} retraite nulle ou datée avant la fin du contrat`);
  // Frise : mois contigus, épargne cohérente avec la date d'épuisement.
  const m = s.frise.mois;
  for (let j = 1; j < m.length; j++) assert.ok(m[j].debut > m[j - 1].debut, `${ctx} mois de la frise non ordonnés`);
  const k = s.frise.capital;
  if (k) assert.equal(!!k.epuisement, m.some((l) => l.capital < 0), `${ctx} date d'épuisement incohérente avec l'épargne`);
  if (s.depart) assert.ok(s.depart.depart >= r.finContrat, `${ctx} retraite avant la fin du contrat`);
}

export const RETRAITE = { mode: "rapide", ageDebut: 21, anneesSansActivite: 0, enfants: 0, beneficiaireEnfants: "non" };
