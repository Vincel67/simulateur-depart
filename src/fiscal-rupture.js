// Indemnité de rupture : part soumise à CSG-CRDS, à cotisations et à l'impôt, et montant net estimé.
// Règles 2026 (paramètres FISCAL.indemnitesRupture, avec sources) :
// - licenciement, rupture conventionnelle sans droit à retraite : la part égale à l'indemnité légale ou
//   conventionnelle est exonérée ; au-delà (somme négociée), CSG-CRDS ; cotisations et impôt au-delà des plafonds ;
// - rupture conventionnelle quand le salarié peut déjà percevoir une pension de retraite de base (à taux plein
//   ou non) : tout est soumis dès le premier euro (cotisations, CSG-CRDS, impôt).
// Loi en vigueur seulement (décision du 20/12/2026) : une réforme en discussion n'est ni intégrée ni mentionnée sur le site.
import { FISCAL, RETRAITE, passAnnee } from "./parametres.js";

const arrondi = (n) => Math.round(n * 100) / 100;

/**
 * @param {object} p
 * @param {number} p.minimum         Indemnité légale ou conventionnelle retenue (€)
 * @param {number} [p.supplement]    Somme négociée en plus (€)
 * @param {number} p.salaireAnnuel   Rémunération brute annuelle (approximation de l'année précédente)
 * @param {boolean} [p.retraitePossible]  Rupture conventionnelle avec droit à une pension de base
 */
export function indemniteNette({ minimum = 0, supplement = 0, salaireAnnuel = 0, retraitePossible = false, date }) {
  const f = FISCAL.indemnitesRupture.valeur;
  // PASS de l'année du versement (approchée par la fin du contrat) ; à défaut, dernier montant connu.
  const pass = date ? passAnnee(date.slice(0, 4)) : RETRAITE.pass.valeur;
  const total = minimum + supplement;
  if (total <= 0) return { brut: 0, net: 0, imposable: 0, csgCrds: 0, cotisations: 0 };
  let exoImpot, exoCotisations, exoCsg;
  if (retraitePossible || total > f.seuilAssujettissementTotalPass * pass) {
    exoImpot = retraitePossible ? 0 : Math.max(minimum, Math.min(Math.max(2 * salaireAnnuel, total / 2), f.plafondExonerationImpotPass * pass));
    exoCotisations = 0;
    exoCsg = 0;
  } else {
    exoImpot = Math.min(total, Math.max(minimum, Math.min(Math.max(2 * salaireAnnuel, total / 2), f.plafondExonerationImpotPass * pass)));
    exoCotisations = Math.min(exoImpot, f.plafondExonerationCotisationsPass * pass);
    exoCsg = Math.min(minimum, exoCotisations);
  }
  const csgCrds = (total - exoCsg) * f.csgCrds;
  const cotisations = (total - exoCotisations) * f.cotisationsSalariales;
  return {
    brut: arrondi(total),
    net: arrondi(total - csgCrds - cotisations),
    imposable: arrondi(Math.max(0, total - exoImpot)),
    csgCrds: arrondi(csgCrds),
    cotisations: arrondi(cotisations),
  };
}
