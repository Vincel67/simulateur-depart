// Moteur de calcul du simulateur.
// Indemnités : règles officielles du Code du travail numérique
// (@socialgouv/modeles-social 4.257.0, licence Apache 2.0, voir NOTICE),
// vérifiées le 12/12/2026 contre les cas de référence de tests/.
import modelesSocial from "@socialgouv/modeles-social";

const { IndemniteLicenciementPublicodes, indemniteLicenciementModeles } = modelesSocial;

const L = "contrat salarié . indemnité de licenciement . ";
const CC = "contrat salarié . convention collective";

// Convertit une date ISO (AAAA-MM-JJ) au format attendu par le moteur (JJ/MM/AAAA).
const versMoteur = (iso) => iso.split("-").reverse().join("/");
const sansHtml = (s) => String(s ?? "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Liste des conventions collectives couvertes par les règles officielles, triée par nom. */
export const CONVENTIONS = Object.entries(indemniteLicenciementModeles)
  .filter(([cle]) => cle !== "base")
  .flatMap(([, regles]) =>
    Object.entries(regles)
      .filter(([, r]) => r && r.cdtn && r.cdtn.idcc)
      .map(([nom, r]) => ({ idcc: r.cdtn.idcc, nom: majuscule(nom.split(" . ").pop()) })),
  )
  .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

/**
 * Indemnité de licenciement, légale et conventionnelle.
 *
 * Fonctionne par questions successives : tant qu'une information propre à la convention
 * manque, renvoie { statut: "question", question }. On rappelle alors la fonction avec la
 * réponse ajoutée dans `reponses` (clé = question.cle, valeur = une des question.choix[].valeur
 * ou une saisie libre pour les types "entier" et "date").
 *
 * @param {object} e
 * @param {string} e.entree        Date d'entrée, AAAA-MM-JJ
 * @param {string} e.sortie        Date de fin de contrat (fin du préavis, exécuté ou non), AAAA-MM-JJ
 * @param {string} [e.notification] Date de notification du licenciement, AAAA-MM-JJ (défaut : sortie)
 * @param {number} e.salaireReference Salaire de référence brut mensuel
 * @param {boolean} [e.inaptitudePro] Inaptitude d'origine professionnelle
 * @param {number} [e.idcc]        Convention collective ; absente = Code du travail seul
 * @param {Record<string,string>} [e.reponses] Réponses aux questions déjà posées
 */
export function indemniteLicenciement(e) {
  const reponses = e.reponses ?? {};
  const situation = {
    [L + "date d'entrée"]: versMoteur(e.entree),
    [L + "date de sortie"]: versMoteur(e.sortie),
    [L + "date de notification"]: versMoteur(e.notification ?? e.sortie),
    [L + "inaptitude suite à un accident ou maladie professionnelle"]: e.inaptitudePro ? "oui" : "non",
    [L + "arrêt de travail"]: "non",
    [L + "salaire de référence"]: String(e.salaireReference),
    [L + "salaire de référence conventionnel"]: String(e.salaireReference),
    absencePeriods: "[]",
  };
  if (e.idcc) situation[CC] = `'IDCC${e.idcc}'`;
  for (const [cle, valeur] of Object.entries(reponses)) {
    situation[cle] = /^\d{4}-\d{2}-\d{2}$/.test(valeur) ? versMoteur(valeur) : valeur;
  }

  const moteur = new IndemniteLicenciementPublicodes(
    indemniteLicenciementModeles,
    e.idcc ? String(e.idcc) : undefined,
  );
  const r = moteur.calculate(situation);

  if (r.type === "missing-args") {
    // Même ordre que le Code du travail numérique : la question d'indice le plus élevé d'abord.
    const manquante = [...r.missingArgs].sort((a, b) => b.indice - a.indice)[0];
    const noeud = manquante.rawNode ?? {};
    const cdtn = noeud.cdtn ?? {};
    const type = cdtn.type ?? "oui-non";
    const choix =
      type === "liste"
        ? Object.entries(cdtn.valeurs ?? {}).map(([libelle, valeur]) => ({ libelle, valeur }))
        : type === "oui-non"
          ? [{ libelle: "Oui", valeur: "oui" }, { libelle: "Non", valeur: "non" }]
          : [];
    return {
      statut: "question",
      question: { cle: noeud.nom ?? manquante.name, texte: sansHtml(noeud.question), type, choix },
    };
  }
  if (r.type === "ineligibility") return { statut: "non-due", motif: sansHtml(r.ineligibility) };

  const d = r.detail ?? {};
  return {
    statut: "resultat",
    montant: r.result.value,
    legal: d.legalResult?.value,
    conventionnel: d.agreementResult?.value,
    retenu: d.chosenResult === "AGREEMENT" ? "conventionnel" : d.chosenResult === "SAME" ? "identique" : "legal",
  };
}

/** Raccourci : indemnité légale seule (Code du travail, sans convention). */
export function indemniteLegale(e) {
  return indemniteLicenciement({ ...e, idcc: undefined, reponses: {} });
}
