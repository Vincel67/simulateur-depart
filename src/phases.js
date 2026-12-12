// Tableau de bord : bande chronologique par phases, mois sans revenu, montants après impôt, point bas de l'épargne.
// Pas de nouvelle règle réglementaire ici : seulement la mise en forme des résultats de simuler() et construireFrise().
import { tauxNeutre } from "./trajectoire.js";

const plusUnJour = (iso) => new Date(Date.parse(iso) + 864e5).toISOString().slice(0, 10);
export const joursEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
/** Jours → mois arrondis (30,44 jours par mois en moyenne), comme dans la légende de la bande. */
export const moisDeJours = (j) => Math.round(j / 30.44);

/**
 * Phases successives, chacune [du, au[ en dates ISO : contrat (salaire et préavis), differe (avant le premier versement
 * du chômage), chomage, emploi (reprise), sans (aucun revenu), retraite.
 * s : résultat de simulerAvecFrise ; o.aujourdHui : début de la bande ; o.reprise : date de reprise d'emploi éventuelle.
 */
export function phasesBudget(s, o = {}) {
  const r = s.simulation, f = s.frise, depart = s.depart && s.depart.depart;
  const fin = f.fin, cap = depart && depart < fin ? depart : fin;
  const c = r.chomage && r.chomage.statut === "indemnise" ? r.chomage : null;
  const rep = o.reprise || null;
  const P = [];
  let t = o.aujourdHui || f.debut;
  const ajouter = (type, au) => { if (au > cap) au = cap; if (au > t) { P.push({ type, du: t, au }); t = au; } };
  ajouter("contrat", plusUnJour(r.finContrat));
  if (c) {
    ajouter("differe", rep && rep < c.debut ? rep : c.debut);
    const finDroits = plusUnJour(c.fin);
    ajouter("chomage", rep && rep < finDroits ? rep : finDroits);
  }
  if (rep) { ajouter("sans", rep); ajouter("emploi", cap); } else ajouter("sans", cap);
  if (depart && depart < fin) P.push({ type: "retraite", du: depart, au: fin });
  return P;
}

/** Jours cumulés par type de phase. */
export function joursParType(P) {
  const j = {};
  for (const p of P) j[p.type] = (j[p.type] || 0) + joursEntre(p.du, p.au);
  return j;
}

/**
 * Mois sans revenu avant la retraite : différé + épargne seule, chacun arrondi au mois comme dans la légende,
 * pour que la phrase, le titre et la légende donnent le même total.
 */
export function moisSansRevenu(P) {
  const j = joursParType(P);
  return moisDeJours(j.differe || 0) + moisDeJours(j.sans || 0);
}

/**
 * Montant mensuel après prélèvement à la source, avec la même règle que la frise (construireFrise) :
 * taux saisi, sinon grille du taux neutre si demandée, sinon pas d'impôt.
 */
export function apresImpot(montant, o = {}) {
  const taux = o.tauxImpot != null && o.tauxImpot !== "" ? o.tauxImpot : o.estimerTaux ? tauxNeutre(montant) : 0;
  return Math.round(montant * (1 - taux) * 100) / 100;
}

/** Point bas de l'épargne : montant le plus faible en fin de mois et premier mois où il est atteint. */
export function pointBas(frise) {
  let bas = null;
  for (const l of frise.mois) if (l.capital != null && (!bas || l.capital < bas.montant)) bas = { montant: l.capital, mois: l.debut };
  return bas;
}
