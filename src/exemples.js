// Profils fictifs des pages thématiques (référencement, lot 3). Un seul endroit pour le profil :
// la page cite les chiffres, le simulateur se préremplit avec ?exemple=<code>, et
// tests/pages-exemples.test.js vérifie que les chiffres de la page sont encore ceux du moteur.
// Aucune donnée réelle : profils inventés.

export const EXEMPLES = {
  // Page site/rupture-conventionnelle-apres-55-ans.html (19/12/2026).
  "rupture-55": {
    page: "rupture-conventionnelle-apres-55-ans.html",
    // Date à laquelle les chiffres de la page ont été calculés (épargne accumulée jusqu'à la fin du contrat).
    calculeLe: "2026-12-19",
    saisie: {
      typeContrat: "cdi",
      naissance: "1968-09-15",
      entree: "2001-09-01",
      idcc: "",
      salaire: 3500,
      motif: "rupture-conventionnelle",
      notification: "2027-03-31",
      modeRetraite: "rapide",
      ageDebut: 21,
      enfants: 0,
      epargne: 60000,
      depenses: 2300,
    },
  },
};

/** Entrée du moteur et options de la frise, comme les construit la page principale pour ce profil. */
export function entreeExemple(code) {
  const s = EXEMPLES[code].saisie;
  const entree = {
    idcc: s.idcc ? Number(s.idcc) : undefined,
    naissance: s.naissance, entree: s.entree, notification: s.notification,
    salaireReference: s.salaire, motif: s.motif, joursConges: 0, supplementNegocie: 0, reponses: {},
    retraite: { mode: s.modeRetraite, ageDebut: s.ageDebut, anneesSansActivite: 0, trimestres: 0, points: 0, enfants: s.enfants, beneficiaireEnfants: "" },
  };
  const frise = { aujourdHui: EXEMPLES[code].calculeLe, horizonAnnees: 5, capital: { epargne: s.epargne, depenses: s.depenses, rendement: 0 } };
  return { entree, frise };
}
