// Fin d'un CDD : indemnité de fin de contrat (« prime de précarité »), dommages-intérêts en cas de rupture anticipée
// injustifiée par l'employeur, droit au chômage. Règles vérifiées le 13/12/2026 :
//
// - Indemnité de fin de contrat : 10 % de la rémunération totale brute perçue pendant le contrat (Code du travail,
//   L1243-8) ; taux conventionnel éventuel (CDD d'usage notamment) : bibliothèque officielle (modèle
//   « indemnité de précarité » du Code du travail numérique), sans modifier ses règles.
// - Pas d'indemnité (L1243-10) : CDD saisonnier ou d'usage sauf convention plus favorable, refus d'un CDI équivalent,
//   embauche immédiate en CDI chez le même employeur, rupture anticipée à l'initiative du salarié, faute grave, force
//   majeure. Due en cas de rupture d'un commun accord (Lefebvre Dalloz, fiche « rupture anticipée du CDD »).
// - Rupture anticipée par l'employeur hors des cas permis : dommages-intérêts au moins égaux aux rémunérations qu'aurait
//   perçues le salarié jusqu'au terme, sans préjudice de l'indemnité de fin de contrat (L1243-4).
// - Fiscalité : indemnité de fin de contrat et indemnité de rupture anticipée imposables et soumises à cotisations dès
//   le premier euro (justice.fr, « Impôt sur le revenu : indemnités de fin de contrat » ; LégiSocial).
// - Chômage : fin de CDD au terme, rupture par l'employeur ou d'un commun accord = perte involontaire d'emploi (Unédic,
//   « Est-ce que j'ai droit aux allocations chômage après une fin de CDD ? » ; LégiSocial pour le commun accord) ;
//   rupture à l'initiative du salarié : pas d'allocation, sauf cas de démission légitime. Deux refus de CDI après un CDD
//   en 12 mois : pas d'ouverture de droit (L1243-11-1, décret 2023-1307 ; France Travail).
// - Différé spécifique : les dommages-intérêts de L1243-4 et l'indemnité de fin de contrat, fixés par la loi, n'y
//   entrent pas (Unédic ; LégiSocial, éléments exclus pour les CDD).
// - Congés payés : indemnité compensatrice d'au moins 10 % de la rémunération totale brute, indemnité de fin de contrat
//   comprise (L1242-16), si aucun congé n'a été pris.

import pkg from "@socialgouv/modeles-social";
import { joursEntre } from "./phases.js";

const { IndemnitePrecaritePublicodes, indemnitePrecariteModeles } = pkg;
const C = "contrat salarié . ";
const arrondi = (n) => Math.round(n * 100) / 100;

/** Motifs de fin propres au CDD. */
export const MOTIFS_CDD = [
  { code: "cdd-terme", libelle: "Fin du CDD à la date prévue" },
  { code: "cdd-accord", libelle: "Rupture anticipée d'un commun accord" },
  { code: "cdd-employeur", libelle: "Rupture anticipée par l'employeur, sans faute grave ni force majeure" },
  { code: "cdd-faute-grave", libelle: "Rupture anticipée pour faute grave" },
  { code: "cdd-force-majeure", libelle: "Rupture anticipée pour force majeure" },
  { code: "cdd-salarie", libelle: "Rupture anticipée à mon initiative" },
  { code: "cdd-embauche-cdi", libelle: "Départ anticipé pour un CDI chez un autre employeur" },
];

/** Natures de CDD : CDD de remplacement ou d'accroissement d'activité = cas général (10 %). */
export const TYPES_CDD = [
  { code: "general", libelle: "Remplacement ou accroissement temporaire d'activité" },
  { code: "saisonnier", libelle: "Saisonnier" },
  { code: "usage", libelle: "CDD d'usage" },
];

const SANS_ALLOCATION = {
  "cdd-salarie": "Une rupture anticipée à votre initiative est assimilée à une démission : pas d'allocation chômage, sauf démission dite légitime. L'employeur peut en outre réclamer des dommages-intérêts.",
  "cdd-embauche-cdi": "Vous partez pour un CDI : pas d'allocation chômage à ce titre.",
};

/** Le motif ouvre-t-il droit à l'allocation chômage ? Message d'explication sinon. */
export function chomageApresCdd(e) {
  if (SANS_ALLOCATION[e.motif]) return SANS_ALLOCATION[e.motif];
  if (e.cdd?.deuxiemeRefusCdi) return "Deux refus d'un CDI équivalent à l'issue d'un CDD en 12 mois : France Travail n'ouvre pas de droit à l'allocation (Code du travail, L1243-11-1).";
  return null;
}

/**
 * Fin d'un CDD.
 * @param {object} e  motif (MOTIFS_CDD), entree, notification (date de fin effective), salaireReference (mensuel),
 *   idcc, reponses, cdd : { type (TYPES_CDD), terme (date de fin prévue), totalSalaires (€ bruts sur tout le
 *   contrat, facultatif), cdiPropose: 'accepte' | 'refuse' | undefined, deuxiemeRefusCdi }
 */
export function simulerCdd(e) {
  const cdd = e.cdd ?? {};
  const fin = e.notification;
  const motif = e.motif;
  const notes = [];
  const jours = Math.max(0, joursEntre(e.entree, fin));
  const totalSalaires = Number(cdd.totalSalaires) > 0 ? Number(cdd.totalSalaires) : arrondi((e.salaireReference * jours) / 30.4375);
  if (!(Number(cdd.totalSalaires) > 0)) notes.push(`Rémunération du contrat estimée à ${Math.round(jours / 30.4375 * 10) / 10} mois × salaire mensuel : indiquez le total brut de vos bulletins pour un calcul exact.`);

  // Dommages-intérêts L1243-4 : salaires restants jusqu'au terme.
  let dommages = 0;
  if (motif === "cdd-employeur") {
    if (cdd.terme && cdd.terme > fin) {
      dommages = arrondi((e.salaireReference * joursEntre(fin, cdd.terme)) / 30.4375);
      notes.push("Rupture anticipée injustifiée : l'employeur doit au moins les salaires restant jusqu'au terme (Code du travail, L1243-4), en plus de l'indemnité de fin de contrat. Le juge peut accorder davantage.");
    } else notes.push("Indiquez la date de fin prévue au contrat pour estimer les salaires restants dus jusqu'au terme.");
  }

  // Indemnité de fin de contrat.
  const exclusion =
    motif === "cdd-salarie" || motif === "cdd-embauche-cdi" ? "rupture anticipée à votre initiative"
    : motif === "cdd-faute-grave" ? "rupture pour faute grave"
    : motif === "cdd-force-majeure" ? "rupture pour force majeure"
    : cdd.cdiPropose === "accepte" ? "embauche en CDI chez le même employeur à la fin du contrat"
    : cdd.cdiPropose === "refuse" ? "refus d'un CDI pour le même emploi ou un emploi similaire"
    : null;
  let ifc = { statut: "non-due", motif: "" }, auto = [];
  if (exclusion) {
    ifc = { statut: "non-due", motif: `Pas d'indemnité de fin de contrat : ${exclusion} (Code du travail, L1243-8 et L1243-10).` };
  } else if (cdd.type === "saisonnier" && !e.idcc) {
    ifc = { statut: "non-due", motif: "Pas d'indemnité de fin de contrat pour un CDD saisonnier, sauf convention plus favorable (Code du travail, L1243-10)." };
  } else {
    const r = precarite(e, totalSalaires);
    if (r.statut === "question") return { statut: "question", etape: "indemnité", question: r.question, auto: r.auto };
    ifc = r; auto = r.auto ?? [];
  }

  const montantIfc = ifc.statut === "resultat" ? ifc.montant : 0;
  // Congés payés : 10 % de la rémunération totale brute, indemnité de fin de contrat comprise (aucun congé pris).
  const congesDixieme = arrondi(0.1 * (totalSalaires + montantIfc));
  notes.push("Congés payés estimés à 10 % de la rémunération du contrat, indemnité de fin de contrat comprise, comme si aucun congé n'avait été pris.");
  if (cdd.cdiPropose === "refuse") notes.push("Un premier refus de CDI à l'issue d'un CDD ne supprime pas le chômage ; un second refus dans les 12 mois l'empêche.");

  return {
    statut: "resultat", motif, preavis: null, finContrat: fin,
    indemnite: {
      statut: montantIfc || dommages ? "resultat" : "non-due",
      motif: ifc.statut === "non-due" ? ifc.motif : undefined,
      montant: arrondi(montantIfc + dommages), legal: arrondi(montantIfc + dommages),
      ifc: montantIfc, tauxIfc: totalSalaires ? Math.round((montantIfc / totalSalaires) * 1000) / 10 : 0,
      ifcMotif: ifc.statut === "non-due" ? ifc.motif : undefined,
      dommages, totalSalaires, cdd: true, retenu: "legal",
    },
    compensatrice: 0, versementFranceTravail: 0, congesCdd: congesDixieme, notes, auto,
  };
}

/** Variantes de CDD d'usage prévues par une convention (libellés de la bibliothèque officielle). */
export function typesUsage(idcc) {
  if (!idcc) return [];
  const valeurs = indemnitePrecariteModeles.base[C + "type de cdd"]?.cdtn?.valeurs ?? {};
  const conditions = Object.values(indemnitePrecariteModeles[String(Number(idcc))] ?? {}).map((r) => String(r?.["applicable si"] ?? ""));
  return Object.entries(valeurs)
    .filter(([libelle, valeur]) => libelle !== "Autres" && conditions.some((c) => c.includes(`type de cdd = ${valeur}`)))
    .map(([libelle, valeur]) => ({ libelle, valeur }));
}

/** Indemnité de fin de contrat via la bibliothèque officielle (taux légal ou conventionnel). */
function precarite(e, totalSalaires) {
  const idcc = e.idcc ? String(e.idcc) : undefined;
  const m = new IndemnitePrecaritePublicodes(indemnitePrecariteModeles, idcc);
  const situation = {
    [C + "type de contrat"]: "'CDD'",
    [C + "fin à la date prévue"]: e.motif === "cdd-terme" ? "'oui'" : "'non'",
    [C + "salaire de référence"]: String(totalSalaires),
  };
  if (e.motif !== "cdd-terme") situation[C + "issue du contrat"] = e.motif === "cdd-accord" ? "'commun accord'" : "'autre'";
  if (idcc) situation[C + "convention collective"] = `'IDCC${idcc.padStart(4, "0")}'`;
  // Type de CDD propre à la convention (CDD d'usage…) : réponse de l'utilisateur, sinon cas général.
  const reponses = e.reponses ?? {};
  const cleType = C + "type de cdd";
  if (reponses[cleType]) situation[cleType] = [].concat(reponses[cleType]).at(-1);
  else if (e.cdd?.type !== "usage") situation[cleType] = "'Autres'";
  else {
    // CDD d'usage : la bibliothèque retient d'office la première variante ; on demande laquelle s'applique quand la
    // convention en prévoit plusieurs (ex. Syntec : enquêteurs vacataires 4 %, évènementiel 6 %).
    const choix = typesUsage(idcc);
    if (choix.length === 1) situation[cleType] = choix[0].valeur;
    else if (choix.length > 1) return { statut: "question", auto: [], question: { cle: cleType, texte: "Quel est votre type de CDD d'usage ?", type: "liste", choix } };
    else return { statut: "non-due", motif: "Pas d'indemnité de fin de contrat pour un CDD d'usage, sauf convention plus favorable (Code du travail, L1243-10)." };
  }
  let r;
  try { r = m.calculate(situation); } catch (err) { r = { type: "erreur" }; }
  if (r.type === "missing-args") {
    const manquante = r.missingArgs.find((a) => a.name === cleType) ?? r.missingArgs[0];
    const valeurs = manquante.rawNode?.cdtn?.valeurs ?? {};
    return {
      statut: "question", auto: [],
      question: { cle: manquante.name, texte: manquante.rawNode?.titre ?? "Quel est le type de CDD ?", type: "liste",
        choix: Object.entries(valeurs).map(([libelle, valeur]) => ({ libelle, valeur })) },
    };
  }
  if (r.type === "ineligibility") return { statut: "non-due", motif: "Pas d'indemnité de fin de contrat dans cette situation." };
  if (r.type !== "result") {
    // Repli : taux légal.
    return { statut: "resultat", montant: arrondi(totalSalaires * 0.1), auto: [] };
  }
  const det = r.detail ?? {};
  const conv = det.agreementResult?.value, legal = det.legalResult?.value;
  // CDD d'usage sans taux conventionnel : pas d'indemnité légale (L1243-10, 3° de L1242-2).
  if (e.cdd?.type === "usage" && !(conv > 0)) return { statut: "non-due", motif: "Pas d'indemnité de fin de contrat pour un CDD d'usage, sauf convention plus favorable (Code du travail, L1243-10)." };
  if (e.cdd?.type === "saisonnier" && !(conv > 0)) return { statut: "non-due", motif: "Pas d'indemnité de fin de contrat pour un CDD saisonnier, sauf convention plus favorable (Code du travail, L1243-10)." };
  return { statut: "resultat", montant: arrondi(e.cdd?.type === "usage" || e.cdd?.type === "saisonnier" ? conv : r.result.value), legal, conventionnel: conv, auto: [] };
}
