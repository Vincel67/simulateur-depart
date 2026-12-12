// Moteur de calcul du simulateur.
// Indemnités : règles officielles du Code du travail numérique
// (@socialgouv/modeles-social, licence Apache 2.0, voir NOTICE).
import modelesSocial from "@socialgouv/modeles-social";

const { IndemniteLicenciementPublicodes, indemniteLicenciementModeles } = modelesSocial;

const L = "contrat salarié . indemnité de licenciement . ";

// Convertit une date ISO (AAAA-MM-JJ) au format attendu par le moteur (JJ/MM/AAAA).
const versMoteur = (iso) => iso.split("-").reverse().join("/");

/**
 * Indemnité légale de licenciement (Code du travail, sans convention).
 * @param {{entree: string, sortie: string, salaireReference: number, inaptitudePro?: boolean}} e
 * @returns {{statut: "resultat"|"non-due"|"incomplet", montant?: number, motif?: string}}
 */
export function indemniteLegale(e) {
  const moteur = new IndemniteLicenciementPublicodes(indemniteLicenciementModeles);
  const r = moteur.calculate({
    [L + "date d'entrée"]: versMoteur(e.entree),
    [L + "date de sortie"]: versMoteur(e.sortie),
    [L + "date de notification"]: versMoteur(e.sortie),
    [L + "inaptitude suite à un accident ou maladie professionnelle"]: e.inaptitudePro ? "oui" : "non",
    [L + "arrêt de travail"]: "non",
    [L + "salaire de référence"]: String(e.salaireReference),
    absencePeriods: "[]",
  });
  if (r.type === "result") return { statut: "resultat", montant: r.result.value };
  if (r.type === "ineligibility") return { statut: "non-due", motif: String(r.ineligibility).replace(/<[^>]+>/g, "") };
  return { statut: "incomplet" };
}
