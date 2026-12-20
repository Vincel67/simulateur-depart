// Aperçu après l'étape 1 du parcours (20/12/2026, décision du propriétaire) : ce que l'on peut dire honnêtement
// sans salaire ni ancienneté, à partir de la date de naissance, du motif et de la date de notification.
// Les règles viennent de parametres.js (CHOMAGE.dureeMaxAvantCoefficient, coefficientConjoncture,
// ruptureConventionnelle ; RETRAITE.generations), vérifiées le 12/12/2026 ; voir les sources qui y sont citées.
// Limites, dites à l'utilisateur : l'âge est pris à la notification (la fin du contrat, après le préavis, peut
// franchir un seuil de 55 ou 57 ans) ; la durée de chômage est un maximum, la durée réelle dépend du temps travaillé ;
// l'âge légal ne tient pas compte d'un départ anticipé (carrière longue), connu seulement avec l'âge au premier emploi.
import { CHOMAGE } from "./parametres.js";
import { moisEntiers } from "./dates.js";
import { generation, dateDepart } from "./retraite.js";

const parAge = (liste, age) => liste.filter((x) => age >= x.ageMin).pop();

export function apercuDepart({ naissance, notification, motif }) {
  if (!naissance || !notification) return null;
  const age = Math.floor(moisEntiers(naissance, notification) / 12);
  let chomageJoursMax = null;
  if (motif !== "demission") {
    const plafond = parAge(CHOMAGE.dureeMaxAvantCoefficient.valeur, age).jours;
    chomageJoursMax = Math.ceil(plafond * CHOMAGE.coefficientConjoncture.valeur);
    const rc = CHOMAGE.ruptureConventionnelle.valeur;
    if (motif === "rupture-conventionnelle" && notification >= rc.depuis) chomageJoursMax = Math.min(chomageJoursMax, age >= 55 ? rc.plus55Jours : rc.moins55Jours);
  }
  const gen = generation(naissance);
  const retraite = gen ? { age: gen.age[0], ageMois: gen.age[1], date: dateDepart(naissance, gen.age) } : null;
  return { age, chomageJoursMax, chomageMoisMax: chomageJoursMax == null ? null : Math.round(chomageJoursMax / 30.42 * 2) / 2, retraite };
}
