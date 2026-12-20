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

/**
 * Indemnité de rupture après impôt : seule sa part imposable (au-delà des plafonds d'exonération, voir
 * src/fiscal-rupture.js) supporte le prélèvement à la source ; dans la limite légale ou conventionnelle, elle n'est
 * soumise ni à l'impôt ni à la CSG-CRDS (impots.gouv.fr, indemnités de rupture ; vérifié le 20/12/2026).
 * Taux saisi, sinon grille du taux neutre appliquée à la part imposable, sinon pas d'impôt (même règle que apresImpot).
 */
export function indemniteApresImpot(nette, o = {}) {
  if (!nette) return 0;
  const imposable = nette.imposable || 0;
  return Math.round((nette.net - (imposable - apresImpot(imposable, o))) * 100) / 100;
}

/** Point bas de l'épargne : montant le plus faible en fin de mois et premier mois où il est atteint. */
export function pointBas(frise) {
  let bas = null;
  for (const l of frise.mois) if (l.capital != null && (!bas || l.capital < bas.montant)) bas = { montant: l.capital, mois: l.debut };
  return bas;
}

// Verdict du budget (20/12/2026, audit UX, lot 1). Pas une règle réglementaire : une lecture de la frise.
// Seuils propres au projet, à valider par le propriétaire :
// - marge faible : point bas avant la retraite inférieur à 6 mois de dépenses (ordre de grandeur courant d'une
//   épargne de précaution, 3 à 6 mois ; on retient le haut de la fourchette pour une fin de carrière) ;
// - épuisement après la retraite pris en compte jusqu'à 90 ans (au-delà, l'épargne baisse « lentement »).
export const VERDICT = { margeMois: 6, ageLimite: 90, ageMax: 100 };

const moisSuivant = (iso) => { const [a, m] = iso.split("-").map(Number); return m === 12 ? `${a + 1}-01-01` : `${a}-${String(m + 1).padStart(2, "0")}-01`; };
const moisEcoules = (de, a) => { const [y1, m1, j1] = de.split("-").map(Number), [y2, m2, j2] = a.split("-").map(Number); return (y2 - y1) * 12 + (m2 - m1) - (j2 < j1 ? 1 : 0); };

/**
 * Verdict sur l'épargne, à partir de la frise et des options du capital.
 * o : { depart (date de retraite ISO ou null), finContrat (ISO, début de la période de marge), naissance (ISO ou null), depenses, depensesRetraite, rendement (0-1 annuel) }.
 * Retourne null sans dépenses (rien à juger). Sinon { niveau: "vert" | "orange" | "rouge", motif, pointBas, margeMois,
 * deficitRetraite (€/mois manquants après le départ, 0 sinon), epuisement (dans la frise), epuisementProjete (au-delà
 * de la frise, en prolongeant le dernier mois), agePrevu ({ age, ageMois } à l'épuisement, si la naissance est connue) }.
 */
export function verdictBudget(frise, o = {}) {
  if (!frise || !frise.capital || !o.depenses) return null;
  const mois = frise.mois.filter((l) => l.capital != null);
  if (!mois.length) return null;
  const age = (date) => { if (!o.naissance) return null; const m = moisEcoules(o.naissance, date); return { age: Math.floor(m / 12), ageMois: m % 12 }; };
  // Marge mesurée de la fin du contrat (le mois en cours, souvent incomplet, fausserait le point bas) jusqu'à la retraite.
  const debut = o.finContrat ? `${o.finContrat.slice(0, 7)}-01` : null;
  const avant = mois.filter((l) => (!debut || l.debut >= debut) && (!o.depart || l.debut < o.depart));
  const bas = (avant.length ? avant : mois).reduce((b, l) => (!b || l.capital < b.montant ? { montant: l.capital, mois: l.debut } : b), null);
  const margeMois = Math.floor(Math.max(0, bas.montant) / o.depenses);
  const base = { pointBas: bas, margeMois, deficitRetraite: 0, epuisement: null, epuisementProjete: null, agePrevu: null };
  // Après le départ : flux mensuel du dernier mois de la frise (revenus réguliers − dépenses de retraite).
  const der = mois.at(-1);
  const enRetraite = o.depart && der.debut >= o.depart;
  const depRetraite = enRetraite && o.depensesRetraite ? o.depensesRetraite : o.depenses;
  const flux = enRetraite ? der.regulier - depRetraite : 0;
  if (frise.capital.epuisement) {
    // Rouge (20/12/2026) : ce qui manque, pour le dire dans le verdict. Avant la retraite : la somme à trouver pour
    // tenir jusqu'au départ (épargne au départ négative) ; après : le manque mensuel de la retraite face aux dépenses.
    const auDepart = frise.capital.auDepart;
    const manqueAvantRetraite = o.depart && auDepart != null && auDepart < 0 ? -auDepart : 0;
    return { ...base, niveau: "rouge", motif: o.depart && frise.capital.epuisement < o.depart ? "avant-retraite" : "apres-retraite", epuisement: frise.capital.epuisement, agePrevu: age(frise.capital.epuisement), manqueAvantRetraite, deficitRetraite: flux < 0 ? Math.round(-flux) : 0 };
  }
  if (flux < 0) {
    const taux = Math.pow(1 + (o.rendement || 0), 1 / 12) - 1;
    let cap = der.capital, date = der.debut, projete = null;
    const limite = o.naissance ? null : 12 * 40;
    for (let i = 0; i < 12 * 60; i++) {
      date = moisSuivant(date);
      cap = (cap > 0 ? cap * (1 + taux) : cap) + flux;
      if (cap < 0) { projete = date; break; }
      if (limite && i >= limite) break;
      const a = age(date); if (a && a.age >= VERDICT.ageMax) break;
    }
    const a = projete ? age(projete) : null;
    const res = { ...base, deficitRetraite: Math.round(-flux), epuisementProjete: projete, agePrevu: a };
    if (projete && (!a || a.age < VERDICT.ageLimite)) return { ...res, niveau: "orange", motif: "deficit-retraite" };
    if (margeMois < VERDICT.margeMois) return { ...res, niveau: "orange", motif: "marge-faible" };
    return { ...res, niveau: "vert", motif: "baisse-lente" };
  }
  if (margeMois < VERDICT.margeMois) return { ...base, niveau: "orange", motif: "marge-faible" };
  return { ...base, niveau: "vert", motif: "marge" };
}
