// Paramètres réglementaires de l'assurance chômage.
// UN SEUL ENDROIT à modifier quand une règle change. Chaque valeur porte sa source et la
// date à laquelle elle a été vérifiée ; un test signale toute valeur non revérifiée depuis 6 mois.

export const CHOMAGE = {
  // Montants journaliers. Pas de revalorisation au 1er juillet 2026.
  partieFixe: { valeur: 13.18, source: "Unédic, communiqué du 30/06/2026", verifie: "2026-12-12" },
  allocationMinimale: { valeur: 32.13, source: "Unédic, communiqué du 30/06/2026", verifie: "2026-12-12" },
  tauxFormuleFixe: { valeur: 0.404, source: "Unédic, paramètres utiles juillet 2026", verifie: "2026-12-12" },
  tauxFormuleProportionnelle: { valeur: 0.57, source: "Unédic, paramètres utiles juillet 2026", verifie: "2026-12-12" },
  plafondSjr: { valeur: 0.75, source: "Unédic, paramètres utiles juillet 2026 (75 % du SJR)", verifie: "2026-12-12" },

  // Durée. Coefficient de conjoncture (« contracyclicité ») : 0,75 tant que le chômage reste
  // sous 9 % ; repasse à 1 si l'Insee mesure 9 % ou une hausse de 0,8 point en un trimestre.
  coefficientConjoncture: { valeur: 0.75, source: "Règlement d'assurance chômage, art. 9", verifie: "2026-12-12" },
  // Plafonds en jours AVANT coefficient, selon l'âge à la fin du contrat (seuils 55 et 57 ans).
  dureeMaxAvantCoefficient: {
    valeur: [
      { ageMin: 0, jours: 730 },
      { ageMin: 55, jours: 913 },
      { ageMin: 57, jours: 1095 },
    ],
    source: "Unédic, fiche ARE ; durées après coefficient 548, 685, 822 jours",
    verifie: "2026-12-12",
  },
  periodeReferenceMois: {
    valeur: [{ ageMin: 0, mois: 24 }, { ageMin: 55, mois: 36 }],
    source: "Unédic, fiche ARE",
    verifie: "2026-12-12",
  },
  dureeMinJours: { valeur: 182, source: "Règlement d'assurance chômage", verifie: "2026-12-12" },
  // Rupture conventionnelle individuelle conclue à partir du 1er septembre 2026 (métropole).
  ruptureConventionnelle: {
    valeur: { depuis: "2026-09-01", moins55Jours: 456, plus55Jours: 624 },
    source: "Unédic, fiche rupture conventionnelle ; loi transposant l'avenant n° 3 du 25/02/2026 (15 et 20,5 mois)",
    verifie: "2026-12-12",
  },

  // Dégressivité : moins de 55 ans à la fin du contrat, coefficient 0,7 à partir du 183e jour,
  // sans descendre sous le plancher.
  degressivite: {
    valeur: { ageMax: 55, jour: 183, coefficient: 0.7, plancher: 92.57 },
    source: "Unédic, paramètres utiles juillet 2026",
    verifie: "2026-12-12",
  },

  // Différés et délai d'attente.
  diviseurDiffereSpecifique: {
    // Indexé chaque 1er janvier sur le plafond de la Sécurité sociale.
    valeur: [{ depuis: "2026-01-01", valeur: 111.8 }],
    source: "Unédic, fiche différé spécifique (111,8 pour 2026) ; valeur 2027 à publier en janvier",
    verifie: "2026-12-12",
  },
  differeSpecifiqueMax: { valeur: { general: 150, economique: 75 }, source: "Unédic, fiche différé spécifique", verifie: "2026-12-12" },
  differeCongesMax: { valeur: 30, source: "Unédic, fiche différé spécifique", verifie: "2026-12-12" },
  delaiAttente: { valeur: 7, source: "Unédic, fiche différé spécifique", verifie: "2026-12-12" },

  // CSP : allocation de sécurisation professionnelle, 75 % du SJR pendant 12 mois, sans différé.
  csp: {
    valeur: { taux: 0.75, mois: 12, finDispositif: "2026-12-31" },
    // Au 13/12/2026, aucun avenant de prolongation pour 2027 n'est publié (les précédents l'ont été fin novembre,
    // agréés fin décembre). À revérifier avant le 31/12/2026.
    source: "Service-Public F13819 ; avenant n° 11 du 25/11/2025 agréé le 24/12/2025 (fin au 31/12/2026) ; aucune prolongation 2027 publiée au 13/12/2026",
    verifie: "2026-12-13",
  },

  // Prélèvements sur l'allocation (estimation) : retraite complémentaire 3 % du SJR,
  // CSG 6,2 % et CRDS 0,5 % sur 98,25 % de l'allocation.
  prelevements: {
    valeur: { retraite: 0.03, csg: 0.062, crds: 0.005, assiette: 0.9825 },
    source: "Unédic, fiche « Retenues sociales sur les allocations » : retraite 3 % du SJR, CSG 6,2 % et CRDS 0,5 % sur 98,25 % de l'allocation après retenue retraite",
    verifie: "2026-12-12",
  },
  // Retenues limitées pour ne pas faire passer l'allocation sous ces seuils (exonération ou écrêtement).
  seuilsExonerationAllocation: {
    valeur: { retraite: 32.13, csgCrds: 61 },
    source: "Unédic, fiche « Retenues sociales sur les allocations » (seuil CSG-CRDS : 61 €, Smic journalier) ; France Travail, FAQ retenues sociales",
    verifie: "2026-12-12",
  },
  // Cumul de l'allocation avec le salaire d'un emploi repris.
  cumulReprise: {
    valeur: { tauxDeduction: 0.7, joursPlafond: 30.42 },
    source: "Unédic, fiche « Cumul allocation-salaire » (mise à jour 27/08/2026) ; France Travail, FAQ reprise d'emploi ; Unédic, droits rechargeables (reliquat repris, déchéance 3 ans + durée du droit)",
    verifie: "2026-12-12",
  },
  // Salaire de référence limité aux rémunérations soumises à contribution d'assurance chômage : 4 PASS.
  plafondSalaireReferencePass: {
    valeur: 4,
    source: "Unédic, assiette des contributions limitée à 4 PASS (16 020 € par mois en 2026), qui borne le salaire de référence",
    verifie: "2026-12-12",
  },
};

/** Plafond annuel de la Sécurité sociale d'une année ; au-delà de la dernière année connue, dernier montant connu. */
export function passAnnee(annee) {
  const t = RETRAITE.pass.parAnnee;
  const connues = Object.keys(t).map(Number).sort((a, b) => a - b);
  const a = Math.max(connues[0], Math.min(Number(annee), connues[connues.length - 1]));
  return t[a];
}

/** Valeur en vigueur à une date pour un paramètre daté ([{depuis, valeur}]). */
export function valeurA(liste, dateIso) {
  const applicables = liste.filter((v) => v.depuis <= dateIso);
  return (applicables.length ? applicables[applicables.length - 1] : liste[0]).valeur;
}

// ---------- Retraite ----------
// Même principe : source et date de vérification pour chaque valeur.
export const RETRAITE = {
  // Âge légal et trimestres requis par date de naissance, après la suspension de la réforme
  // de 2023 (LFSS 2026) jusqu'au 01/01/2028. Le calendrier au-delà reste à fixer par la loi.
  generations: {
    valeur: [
      { nesDepuis: "1961-09-01", age: [62, 3], trimestres: 169 },
      { nesDepuis: "1962-01-01", age: [62, 6], trimestres: 169 },
      { nesDepuis: "1963-01-01", age: [62, 9], trimestres: 170 },
      { nesDepuis: "1965-04-01", age: [63, 0], trimestres: 171 },
      { nesDepuis: "1966-01-01", age: [63, 3], trimestres: 172 },
      { nesDepuis: "1967-01-01", age: [63, 6], trimestres: 172 },
      { nesDepuis: "1968-01-01", age: [63, 9], trimestres: 172 },
      { nesDepuis: "1969-01-01", age: [64, 0], trimestres: 172 },
    ],
    source: "LFSS 2026 (suspension) ; tableaux par génération Assurance retraite / Service-Public",
    verifie: "2026-12-12",
  },
  surcoteParTrimestre: { valeur: 0.0125, source: "Code de la sécurité sociale, L351-1-2 ; Service-public.fr (surcote : 1,25 % par trimestre civil travaillé après l'âge légal et la durée requise)", verifie: "2026-12-12" },
  ageTauxPlein: { valeur: 67, source: "Code de la sécurité sociale, inchangé par la suspension", verifie: "2026-12-12" },
  tauxPlein: { valeur: 0.5, source: "Régime général", verifie: "2026-12-12" },
  decoteParTrimestre: { valeur: 0.00625, source: "Régime général : 0,625 point par trimestre", verifie: "2026-12-12" },
  decoteMaxTrimestres: { valeur: 20, source: "Régime général", verifie: "2026-12-12" },
  // Plafond annuel de la Sécurité sociale : `valeur` = dernier montant connu (projections) ; `parAnnee` pour
  // les calculs datés (chômage, fiscalité de l'indemnité). Utiliser passAnnee(annee).
  pass: {
    valeur: 48900,
    parAnnee: { 2026: 48060, 2027: 48900 },
    source: "Arrêté du 22/12/2025 (PASS 2026 : 48 060 €) ; arrêté du 18/11/2026, JO du 28/11/2026 (PASS 2027 : 48 900 €, 4 075 € par mois)",
    verifie: "2026-12-13",
  },
  salaireTrimestre: { valeur: 1803, source: "150 h × Smic horaire 2026 (12,02 €)", verifie: "2026-12-12" },


  // Salaire annuel moyen : coefficients de revalorisation des salaires portés au compte, pour les
  // pensions prenant effet en 2026 (2014-2015 et 2016-2017 regroupés dans la circulaire).
  coefficientsSalaires: {
    valeur: { 1970: 9.988, 1971: 8.958, 1972: 8.073, 1973: 7.459, 1974: 6.576, 1975: 5.535, 1976: 4.702, 1977: 4.056, 1978: 3.647, 1979: 3.325, 1980: 2.924, 1981: 2.58, 1982: 2.304, 1983: 2.173, 1984: 2.06, 1985: 1.974, 1986: 1.93, 1987: 1.858, 1988: 1.816, 1989: 1.751, 1990: 1.704, 1991: 1.677, 1992: 1.623, 1993: 1.623, 1994: 1.595, 1995: 1.577, 1996: 1.538, 1997: 1.522, 1998: 1.505, 1999: 1.487, 2000: 1.48, 2001: 1.449, 2002: 1.418, 2003: 1.395, 2004: 1.374, 2005: 1.348, 2006: 1.324, 2007: 1.302, 2008: 1.29, 2009: 1.279, 2010: 1.267, 2011: 1.256, 2012: 1.231, 2013: 1.205, 2014: 1.191, 2015: 1.191, 2016: 1.19, 2017: 1.19, 2018: 1.181, 2019: 1.164, 2020: 1.153, 2021: 1.149, 2022: 1.137, 2023: 1.085, 2024: 1.031, 2025: 1.009 },
    source: "Circulaire Cnav n° 2025-29 du 22/12/2025, revalorisation au 01/01/2026",
    verifie: "2026-12-12",
  },
  // Plafond annuel de la Sécurité sociale (moyenne des plafonds mensuels de l'année),
  // en francs jusqu'en 2001, en euros ensuite.
  plafondsAnnuels: {
    valeur: { 1970: 18000, 1971: 19800, 1972: 21960, 1973: 24480, 1974: 27840, 1975: 33000, 1976: 37920, 1977: 43320, 1978: 48000, 1979: 53640, 1980: 60120, 1981: 68760, 1982: 82020, 1983: 91680, 1984: 99600, 1985: 106740, 1986: 112200, 1987: 116820, 1988: 120360, 1989: 125280, 1990: 131040, 1991: 137760, 1992: 144120, 1993: 149820, 1994: 153120, 1995: 155940, 1996: 161220, 1997: 164640, 1998: 169080, 1999: 173640, 2000: 176400, 2001: 179400, 2002: 28224, 2003: 29184, 2004: 29712, 2005: 30192, 2006: 31068, 2007: 32184, 2008: 33276, 2009: 34308, 2010: 34620, 2011: 35352, 2012: 36372, 2013: 37032, 2014: 37548, 2015: 38040, 2016: 38616, 2017: 39228, 2018: 39732, 2019: 40524, 2020: 41136, 2021: 41136, 2022: 41136, 2023: 43992, 2024: 46368, 2025: 47100, 2026: 48060, 2027: 48900 },
    source: "Historique du plafond de la Sécurité sociale (paramètres OpenFisca France), recoupé avec les arrêtés 2002 et 2023-2026 ; 2027 : arrêté du 18/11/2026",
    verifie: "2026-12-13",
  },
  francsParEuro: { valeur: 6.55957, source: "Taux de conversion officiel", verifie: "2026-12-12" },
  // Agirc-Arrco
  valeurPoint: { valeur: 1.4587, source: "Agirc-Arrco, depuis le 01/11/2026", verifie: "2026-12-12" },
  prixAchatPoint: { valeur: 20.1877, source: "Agirc-Arrco, 2026", verifie: "2026-12-12" },
  tauxAcquisition: { valeur: { t1: 0.062, t2: 0.17 }, source: "Agirc-Arrco, taux contractuels tranches 1 et 2", verifie: "2026-12-12" },
  // Minoration en cas de départ sans taux plein, selon les années manquantes (interpolée par trimestre).
  minorationAgircArrco: {
    valeur: [1, 0.96, 0.92, 0.88, 0.83, 0.78],
    source: "Agirc-Arrco, coefficients d'anticipation (1 à 5 ans)",
    verifie: "2026-12-12",
  },

  // Enfants
  trimestresParEnfant: { valeur: { tous: 8, partiel: 4 }, source: "4 maternité/adoption + 4 éducation (partageables)", verifie: "2026-12-12" },
  majorationTroisEnfants: { valeur: { taux: 0.1, plafondAgircArrco: 2367.48 }, source: "R351-30 CSS ; plafond Agirc-Arrco 2026", verifie: "2026-12-12" },

  // Chômage et retraite
  joursParTrimestreChomage: { valeur: 50, source: "Assurance retraite : 1 trimestre par 50 jours", verifie: "2026-12-12" },
  chomageNonIndemnise: {
    valeur: { trimestres: 4, trimestresSenior: 20, ageSenior: 55, cotisesSenior: 80 },
    source: "Assurance retraite / Unédic : 1 an, ou 5 ans dès 55 ans avec 20 ans de cotisation",
    verifie: "2026-12-12",
  },

  // Carrière longue (générations 1966 et suivantes ; avant, à vérifier sur info-retraite).
  carriereLongue: {
    valeur: {
      depuisGeneration: 1966,
      bornes: [
        { debutAvant: 16, age: [58, 0] },
        { debutAvant: 18, age: [60, 0] },
        { debutAvant: 20, ageParGeneration: { 1966: [60, 9], 1967: [61, 0], 1968: [61, 3], 1969: [61, 6], 1970: [61, 9] }, age: [62, 0] },
        { debutAvant: 21, age: [63, 0] },
      ],
      chomageCotiseMax: 4,
      enfantsCotisesMax: 2,
    },
    source: "Assurance retraite, carrière longue après la suspension (décret du 07/05/2026)",
    verifie: "2026-12-12",
  },

  // Prélèvements sur les pensions (taux plein) : CSG 8,3 % + CRDS 0,5 % + Casa 0,3 % ; +1 % maladie sur la complémentaire.
  prelevements: { valeur: { base: 0.091, complementaire: 0.101 }, source: "Taux normaux 2026", verifie: "2026-12-12" },

  // Hypothèses du mode rapide (pas des règles : estimations à afficher comme telles).
  hypothesesRapide: {
    valeur: { samSalaire: 0.9, samPass: 0.95, pointsPasses: 0.6 },
    source: "Hypothèses du projet : salaire annuel moyen ≈ 90 % du salaire actuel (95 % du PASS au plus), points passés ≈ 60 % du rythme actuel",
    verifie: "2026-12-12",
  },
};

// ---------- Impôt et net ----------
export const FISCAL = {
  // Indemnités de rupture (licenciement, rupture conventionnelle) : régime 2026, art. 80 duodecies CGI et L242-1 CSS.
  indemnitesRupture: {
    valeur: {
      plafondExonerationImpotPass: 6, // part exonérée d'impôt : max(légal ou conventionnel, 2 × salaire annuel, 50 % de l'indemnité), plafonnée à 6 PASS
      plafondExonerationCotisationsPass: 2, // part exonérée de cotisations : part exonérée d'impôt, dans la limite de 2 PASS
      seuilAssujettissementTotalPass: 10, // au-delà de 10 PASS : cotisations dès le premier euro
      csgCrds: 0.097, // CSG 9,2 % + CRDS 0,5 % sur la part au-delà de l'indemnité légale ou conventionnelle (sans abattement)
      cotisationsSalariales: 0.135, // hypothèse : cotisations salariales hors CSG-CRDS sur la part soumise
    },
    source: "impots.gouv.fr (indemnités de rupture, modifié le 08/04/2026) ; LégiSocial et Culture RH, régime 2026 ; rupture conventionnelle avec droit à retraite soumise dès le premier euro (Tissot, CMS). Réforme du budget 2027 (plafond unique de 1 PASS) non intégrée tant qu'elle n'est pas promulguée",
    verifie: "2026-12-12",
  },
  // Grille du taux neutre du prélèvement à la source (métropole), sur le revenu mensuel net imposable.
  tauxNeutre: {
    valeur: [[0, 0], [1635, 0.005], [1698, 0.013], [1807, 0.021], [1928, 0.029], [2060, 0.035], [2170, 0.041],
      [2315, 0.053], [2738, 0.075], [3135, 0.099], [3571, 0.119], [4019, 0.138], [4690, 0.158], [5624, 0.179],
      [7037, 0.2], [8789, 0.24], [12200, 0.28], [16523, 0.33], [25037, 0.38], [55558, 0.43]],
    source: "BOFiP BOI-BAREME-000037, grille métropole 2026",
    verifie: "2026-12-12",
  },
  // Hypothèse (pas une règle) : salaire net avant impôt ≈ 77 % du brut pour un salarié du privé.
  netSurBrut: { valeur: 0.77, source: "Hypothèse du projet : cotisations salariales d'environ 23 %", verifie: "2026-12-12" },
};

/** Date de vérification la plus ancienne des paramètres : « règles à jour au » affiché sur le site. */
export const DATE_PARAMETRES = [...Object.values(CHOMAGE), ...Object.values(RETRAITE), ...Object.values(FISCAL)]
  .map((p) => p.verifie)
  .sort()
  .shift();

