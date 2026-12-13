// Frise des revenus mois par mois et trajectoire du capital.
// Montants en euros d'aujourd'hui, nets de cotisations ; impôt selon le taux saisi ou la grille du
// taux neutre. Hypothèses signalées à l'utilisateur : net ≈ 77 % du brut si le net n'est pas saisi,
// indemnité de rupture comptée nette (exonérations supposées), pas d'inflation.
import { FISCAL } from "./parametres.js";
import { ajouterJours, ajouterMois } from "./dates.js";

const arrondi = (n) => Math.round(n * 100) / 100;
const jours = (a, b) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5));
const chevauchement = (d1, f1, d2, f2) => jours(d1 > d2 ? d1 : d2, f1 < f2 ? f1 : f2); // [d, f[

/** Taux neutre du prélèvement à la source pour un revenu mensuel net imposable. */
export function tauxNeutre(revenuMensuel) {
  let taux = 0;
  for (const [seuil, t] of FISCAL.tauxNeutre.valeur) if (revenuMensuel >= seuil) taux = t;
  return taux;
}

/**
 * @param {object} r  Résultat de simuler() (avec chomage et retraite si disponibles)
 * @param {object} e  Entrée de simuler()
 * @param {object} o  Options :
 *   aujourdHui, depart (date ISO de départ en retraite, sinon aucune pension), pension (net mensuel),
 *   horizonAnnees (5), salaireNetMensuel, tauxImpot (0-1), estimerTaux (bool),
 *   lisser: { actif, montant }, capital: { epargne, depenses, depensesRetraite, rendement (0-1 annuel) }
 */
export function construireFrise(r, e, o = {}) {
  const aujourdHui = o.aujourdHui ?? new Date().toISOString().slice(0, 10);
  const netSurBrut = FISCAL.netSurBrut.valeur;
  const salaireNet = o.salaireNetMensuel || e.salaireReference * netSurBrut;
  const debut = `${aujourdHui.slice(0, 7)}-01`;
  const finContratExclu = ajouterJours(r.finContrat, 1);
  const chomage = r.chomage?.statut === "indemnise" ? r.chomage : null;
  const reprise = r.reprise;
  const repriseNet = reprise ? (reprise.salaireAnnuel / 12) * netSurBrut : 0;
  const horizon = o.horizonAnnees ?? 5;
  const fin = o.depart
    ? ajouterMois(o.depart, horizon * 12)
    : ajouterMois(chomage ? chomage.fin : r.finContrat, 12);

  // Sommes versées à la fin du contrat : indemnité de rupture (nette, hypothèse) et éléments de salaire
  // (préavis non effectué, congés payés : nets de cotisations, imposables).
  // Indemnité nette de CSG-CRDS et de cotisations ; sa part imposable entre dans l'impôt du mois de versement.
  const indemnite = r.indemniteNette ? r.indemniteNette.net : r.indemnite?.statut === "resultat" ? r.indemnite.montant + (r.supplement ?? 0) : 0;
  const indemniteImposable = r.indemniteNette ? r.indemniteNette.imposable : 0;
  const soldeSalarial = ((r.compensatrice ?? 0) + (r.congesPayes ?? 0)) * netSurBrut;

  // Lissage de l'indemnité sur les mois sans revenu avant le chômage (frise seulement).
  const lisser = o.lisser?.actif && indemnite > 0;
  const mensualite = o.lisser?.montant || salaireNet;
  const debutChomage = chomage ? chomage.debut : null;
  let resteIndemnite = indemnite;

  const mois = [];
  for (let m = debut; m < fin; m = ajouterMois(m, 1)) {
    const mFin = ajouterMois(m, 1);
    const depuis = m < aujourdHui ? aujourdHui : m;
    const nbJours = jours(m, mFin);
    const l = { debut: m, salaire: 0, solde: 0, indemnite: 0, chomage: 0, reprise: 0, retraite: 0 };

    l.salaire = (salaireNet * chevauchement(depuis, mFin, depuis, finContratExclu)) / nbJours;
    if (r.finContrat >= m && r.finContrat < mFin) l.solde = soldeSalarial;
    // Le chômage cesse au départ en retraite choisi.
    if (chomage) for (const p of chomage.periodes) {
      const au = ajouterJours(p.au, 1);
      l.chomage += p.net * chevauchement(m, mFin, p.du, o.depart && o.depart < au ? o.depart : au);
    }
    if (reprise) l.reprise = (repriseNet * chevauchement(depuis, mFin, reprise.date, o.depart ?? fin)) / nbJours;
    if (o.depart && o.pension) l.retraite = (o.pension * chevauchement(m, mFin, o.depart, fin)) / nbJours;

    // Indemnité : versement unique à la fin du contrat, ou lissage pendant le différé.
    if (!lisser) {
      if (r.finContrat >= m && r.finContrat < mFin) l.indemnite = indemnite;
    } else if (m >= `${r.finContrat.slice(0, 7)}-01` && resteIndemnite > 0) {
      const avantChomage = !debutChomage || m < debutChomage;
      if (avantChomage && m > r.finContrat) {
        l.indemnite = Math.min(mensualite, resteIndemnite);
        resteIndemnite -= l.indemnite;
      } else if (!avantChomage) {
        l.indemnite = resteIndemnite; // reste éventuel, versé au début du chômage
        resteIndemnite = 0;
      }
    }

    // Impôt (prélèvement à la source) sur les revenus imposables du mois (l'indemnité est supposée exonérée).
    const imposable = l.salaire + l.solde + l.chomage + l.reprise + l.retraite;
    const taux = o.tauxImpot != null && o.tauxImpot !== "" ? o.tauxImpot : o.estimerTaux ? tauxNeutre(imposable) : 0;
    const imposableIndemnite = r.finContrat >= m && r.finContrat < mFin ? indemniteImposable : 0;
    l.impot = (imposable + imposableIndemnite) * taux;
    l.total = imposable - l.impot + l.indemnite;
    l.regulier = imposable - l.impot; // hors indemnité
    for (const k of ["salaire", "solde", "indemnite", "chomage", "reprise", "retraite", "impot", "total", "regulier"]) l[k] = arrondi(l[k]);
    mois.push(l);
  }
  if (lisser && resteIndemnite > 0 && mois.length) {
    // Pas de chômage : le reste est versé le mois suivant la fin du contrat.
    const i = mois.findIndex((l) => l.debut > r.finContrat);
    if (i >= 0) { mois[i].indemnite = arrondi(mois[i].indemnite + resteIndemnite); mois[i].total = arrondi(mois[i].total + resteIndemnite); }
  }

  // Capital (option).
  const c = o.capital;
  let capitalInfo = null;
  if (c && (c.epargne || c.depenses)) {
    const tauxMensuel = Math.pow(1 + (c.rendement || 0), 1 / 12) - 1;
    let cap = c.epargne || 0;
    let epuisement = null;
    let auDepart = null;
    let mini = cap;
    // Pour le capital, l'indemnité entre en une fois (le lissage ne change rien au total).
    const indemniteMois = `${r.finContrat.slice(0, 7)}-01`;
    for (const l of mois) {
      const enRetraite = o.depart && l.debut >= o.depart;
      if (o.depart && enRetraite && auDepart == null) auDepart = cap;
      const depenses = enRetraite && c.depensesRetraite ? c.depensesRetraite : c.depenses || 0;
      // Le rendement ne s'applique qu'à une épargne positive : sous zéro, le solde est le manque cumulé, sans intérêts.
      // Corrigé le 13/12/2026 (le solde négatif « rapportait » le taux de rendement ; tests/trajectoire.test.js).
      cap = (cap > 0 ? cap * (1 + tauxMensuel) : cap) + l.regulier + (l.debut === indemniteMois ? indemnite : 0) - depenses;
      l.capital = arrondi(cap);
      if (cap < mini) mini = cap;
      if (cap < 0 && !epuisement) epuisement = l.debut;
    }
    capitalInfo = { epuisement, auDepart: auDepart == null ? null : arrondi(auDepart), final: arrondi(cap), minimum: arrondi(mini) };
  }

  // Chiffres clés jusqu'au départ en retraite.
  const avantDepart = mois.filter((l) => !o.depart || l.debut < o.depart);
  const sansRevenu = avantDepart.filter((l) => l.debut > r.finContrat && l.regulier < 1).length;
  const total = avantDepart.reduce((s, l) => s + l.total, 0);
  return {
    mois, debut, fin, depart: o.depart ?? null,
    chiffres: {
      moisSansRevenu: sansRevenu,
      totalJusquARetraite: arrondi(total),
      revenuMensuelMoyen: avantDepart.length ? arrondi(total / avantDepart.length) : 0,
      impotEstime: !!o.estimerTaux && (o.tauxImpot == null || o.tauxImpot === ""),
      avantImpot: !(o.tauxImpot > 0) && !o.estimerTaux,
    },
    capital: capitalInfo,
  };
}
