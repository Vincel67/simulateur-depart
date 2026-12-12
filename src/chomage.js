// Assurance chômage : allocation (ARE ou ASP en cas de CSP), durée, différés, dégressivité.
// Tous les montants et seuils viennent de parametres.js (sources et dates de vérification).
// Simplifications assumées, signalées à l'utilisateur :
// - salaire de référence = salaires bruts des 12 derniers mois, emploi continu, temps plein ;
// - pas de rechargement de droits ni de cumul avec une reprise d'activité.
import { CHOMAGE as P, RETRAITE, valeurA } from "./parametres.js";
import { ajouterJours, ajouterMois, moisEntiers } from "./dates.js";

const v = (cle) => P[cle].valeur;
const arrondi = (n) => Math.round(n * 100) / 100;
const joursEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const parAge = (liste, age) => liste.filter((x) => age >= x.ageMin).pop();

/** Allocation journalière brute pour un salaire journalier de référence (SJR). */
export function allocationJournaliere(sjr) {
  const formule = Math.max(
    v("tauxFormuleFixe") * sjr + v("partieFixe"),
    v("tauxFormuleProportionnelle") * sjr,
    v("allocationMinimale"),
  );
  return arrondi(Math.min(formule, v("plafondSjr") * sjr));
}

/** Estimation de l'allocation journalière nette. */
// Retenues dans l'ordre de l'Unédic : retraite complémentaire (3 % du SJR, sans descendre sous l'allocation
// minimale), puis CSG et CRDS sur 98,25 % de l'allocation restante, sans descendre sous le Smic journalier
// (exonération ou écrêtement).
export function netJournalier(brut, sjr) {
  const p = v("prelevements"), seuil = v("seuilsExonerationAllocation");
  const retraite = Math.min(p.retraite * sjr, Math.max(0, brut - seuil.retraite));
  const apresRetraite = brut - retraite;
  const csgCrds = Math.min((p.csg + p.crds) * p.assiette * apresRetraite, Math.max(0, apresRetraite - seuil.csgCrds));
  return arrondi(Math.max(0, apresRetraite - csgCrds));
}

/**
 * Droits au chômage après une fin de contrat.
 *
 * @param {object} e
 * @param {string} e.motif            Code de motif (voir MOTIFS dans moteur.js)
 * @param {string} e.naissance, e.entree, e.finContrat   Dates ISO
 * @param {number} e.salaireAnnuel    Salaires bruts des 12 derniers mois, primes comprises
 * @param {number} [e.supraLegal]     Part des indemnités de rupture au-delà du minimum légal (€)
 * @param {number} [e.congesPayes]    Indemnité compensatrice de congés payés versée au départ (€)
 */
export function droitsChomage(e) {
  const notes = [];
  const age = Math.floor(moisEntiers(e.naissance, e.finContrat) / 12);

  if (e.motif === "demission") {
    return {
      statut: "non-indemnise",
      motif: "Une démission n'ouvre en principe pas droit au chômage, sauf démission dite légitime ou réexamen après 121 jours.",
    };
  }

  // Salaire journalier de référence : 12 derniers mois / 365 jours, salaire limité à 4 PASS.
  const sjr = arrondi(Math.min(e.salaireAnnuel, v("plafondSalaireReferencePass") * RETRAITE.pass.valeur) / 365);
  const aj = allocationJournaliere(sjr);

  // Durée : jours calendaires d'emploi dans la période de référence, plafonnés selon l'âge, × coefficient.
  const periode = parAge(v("periodeReferenceMois"), age).mois;
  const debutPeriode = ajouterMois(e.finContrat, -periode);
  const affiliation = joursEntre(e.entree > debutPeriode ? e.entree : debutPeriode, e.finContrat);
  if (affiliation < 182) {
    return { statut: "non-indemnise", motif: "Moins de 6 mois de travail dans la période de référence : pas de droit ouvert." };
  }
  const plafond = parAge(v("dureeMaxAvantCoefficient"), age).jours;
  let duree = Math.max(v("dureeMinJours"), Math.ceil(Math.min(affiliation, plafond) * v("coefficientConjoncture")));
  const rc = v("ruptureConventionnelle");
  if (e.motif === "rupture-conventionnelle" && e.finContrat >= rc.depuis) {
    const max = age >= 55 ? rc.plus55Jours : rc.moins55Jours;
    if (duree > max) {
      duree = max;
      notes.push(`Durée plafonnée à ${max} jours pour une rupture conventionnelle (règle du 1er septembre 2026).`);
    }
  }

  // CSP : ASP à 75 % du SJR pendant 12 mois dès le lendemain de la rupture, puis reliquat d'ARE.
  const csp = v("csp");
  const avecCsp = e.motif === "economique-csp" && moisEntiers(e.entree, e.finContrat) >= 12;
  if (avecCsp && e.finContrat > csp.finDispositif) {
    notes.push(`Le CSP n'est prolongé que jusqu'au ${csp.finDispositif.split("-").reverse().join("/")} : calcul fait comme s'il était reconduit.`);
  }

  // Différés : spécifique (indemnités supra-légales), congés payés, puis délai d'attente.
  const diviseur = valeurA(v("diviseurDiffereSpecifique"), e.finContrat);
  const maxSpec = v("differeSpecifiqueMax")[e.motif?.startsWith("economique") ? "economique" : "general"];
  const differeSpecifique = avecCsp ? 0 : Math.min(maxSpec, Math.floor((e.supraLegal ?? 0) / diviseur));
  const differeConges = avecCsp ? 0 : Math.min(v("differeCongesMax"), Math.floor((e.congesPayes ?? 0) / sjr));
  const attente = avecCsp ? 0 : v("delaiAttente");
  const debut = ajouterJours(e.finContrat, 1 + differeSpecifique + differeConges + attente);

  // Périodes successives d'indemnisation.
  const periodes = [];
  let jour = 0;
  if (avecCsp) {
    const joursAsp = Math.min(duree, joursEntre(debut, ajouterMois(debut, csp.mois)));
    const asp = arrondi(Math.max(aj, csp.taux * sjr));
    periodes.push({ nature: "ASP (CSP)", du: debut, jours: joursAsp, brut: asp });
    jour = joursAsp;
  }
  const dg = v("degressivite");
  const degressif = age < dg.ageMax && aj > dg.plancher;
  const ajDegressive = degressif ? arrondi(Math.max(aj * dg.coefficient, dg.plancher)) : aj;
  if (jour < duree) {
    const finPleine = degressif ? Math.min(duree, dg.jour - 1) : duree;
    if (finPleine > jour) {
      periodes.push({ nature: "ARE", du: ajouterJours(debut, jour), jours: finPleine - jour, brut: aj });
      jour = finPleine;
    }
    if (jour < duree) {
      periodes.push({ nature: "ARE dégressive", du: ajouterJours(debut, jour), jours: duree - jour, brut: ajDegressive });
      jour = duree;
    }
  }
  for (const p of periodes) {
    p.au = ajouterJours(p.du, p.jours - 1);
    p.net = netJournalier(p.brut, sjr);
    p.mensuelBrut = arrondi(p.brut * 30.42);
    p.mensuelNet = arrondi(p.net * 30.42);
  }
  if (degressif) notes.push("Dégressivité de 30 % à partir du 7e mois (moins de 55 ans, allocation élevée).");
  if (age >= 55 && age < 57) notes.push("À partir de 57 ans à la fin du contrat, la durée maximale passe à 822 jours.");

  return {
    statut: "indemnise",
    age, sjr, allocationJournaliere: aj, duree,
    differes: { specifique: differeSpecifique, conges: differeConges, attente, diviseur },
    debut, fin: ajouterJours(debut, duree - 1),
    periodes,
    totalBrut: arrondi(periodes.reduce((s, p) => s + p.brut * p.jours, 0)),
    totalNet: arrondi(periodes.reduce((s, p) => s + p.net * p.jours, 0)),
    notes,
  };
}

/**
 * Reprise d'emploi (version simplifiée) : l'indemnisation s'arrête la veille de la reprise ;
 * les droits restants et le cumul avec un salaire ne sont pas modélisés.
 */
export function arreterALaReprise(chomage, dateReprise, note = "Indemnisation arrêtée à la reprise d'emploi (droits restants non calculés).") {
  if (!chomage || chomage.statut !== "indemnise" || !dateReprise || dateReprise > chomage.fin) return chomage;
  const periodes = [];
  for (const p of chomage.periodes) {
    if (p.du >= dateReprise) continue;
    const au = p.au < dateReprise ? p.au : ajouterJours(dateReprise, -1);
    const jours = Math.round((Date.parse(au) - Date.parse(p.du)) / 864e5) + 1;
    periodes.push({ ...p, au, jours });
  }
  const duree = periodes.reduce((n, p) => n + p.jours, 0);
  return {
    ...chomage, periodes, duree, fin: periodes.length ? periodes[periodes.length - 1].au : chomage.debut,
    totalBrut: arrondi(periodes.reduce((t, p) => t + p.brut * p.jours, 0)),
    totalNet: arrondi(periodes.reduce((t, p) => t + p.net * p.jours, 0)),
    interrompuParReprise: true,
    notes: [...chomage.notes, note],
  };
}
