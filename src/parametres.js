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
    source: "Service-Public F13819 ; convention CSP prolongée jusqu'au 31/12/2026",
    verifie: "2026-12-12",
  },

  // Prélèvements sur l'allocation (estimation) : retraite complémentaire 3 % du SJR,
  // CSG 6,2 % et CRDS 0,5 % sur 98,25 % de l'allocation.
  prelevements: {
    valeur: { retraite: 0.03, csg: 0.062, crds: 0.005, assiette: 0.9825 },
    source: "Unédic, paramètres utiles ; exonérations des petites allocations non modélisées",
    verifie: "2026-12-12",
  },
};

/** Valeur en vigueur à une date pour un paramètre daté ([{depuis, valeur}]). */
export function valeurA(liste, dateIso) {
  const applicables = liste.filter((v) => v.depuis <= dateIso);
  return (applicables.length ? applicables[applicables.length - 1] : liste[0]).valeur;
}

/** Date de vérification la plus ancienne des paramètres : « règles à jour au » affiché sur le site. */
export const DATE_PARAMETRES = Object.values(CHOMAGE)
  .map((p) => p.verifie)
  .sort()
  .shift();
