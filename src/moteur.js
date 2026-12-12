// Moteur de calcul du simulateur.
// Préavis et indemnités : règles officielles du Code du travail numérique
// (@socialgouv/modeles-social 4.257.0, licence Apache 2.0, voir NOTICE),
// vérifiées le 12/12/2026 contre les cas de référence de tests/.
import modelesSocial from "@socialgouv/modeles-social";

const {
  IndemniteLicenciementPublicodes,
  indemniteLicenciementModeles,
  PreavisLicenciementPublicodes,
  preavisLicenciementModeles,
} = modelesSocial;

const L = "contrat salarié . indemnité de licenciement . ";
const CC = "contrat salarié . convention collective";
const MAX_QUESTIONS = 30;

// ---------- Outils ----------

// Date ISO (AAAA-MM-JJ) ↔ format du moteur (JJ/MM/AAAA).
const versMoteur = (iso) => iso.split("-").reverse().join("/");
const sansHtml = (s) => String(s ?? "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const pad = (n) => String(n).padStart(2, "0");

/** Ajoute des mois à une date ISO ; le jour est ramené au dernier jour du mois si besoin. */
export function ajouterMois(iso, mois) {
  const [a, m, j] = iso.split("-").map(Number);
  const total = m - 1 + mois;
  const annee = a + Math.floor(total / 12);
  const moisFinal = ((total % 12) + 12) % 12;
  const dernier = new Date(Date.UTC(annee, moisFinal + 1, 0)).getUTCDate();
  return `${annee}-${pad(moisFinal + 1)}-${pad(Math.min(j, dernier))}`;
}

/** Ajoute des jours à une date ISO. */
export function ajouterJours(iso, jours) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

/** Nombre de mois entiers entre deux dates ISO. */
export function moisEntiers(debut, fin) {
  const [a1, m1, j1] = debut.split("-").map(Number);
  const [a2, m2, j2] = fin.split("-").map(Number);
  return (a2 - a1) * 12 + (m2 - m1) - (j2 < j1 ? 1 : 0);
}

/** Liste des conventions collectives couvertes par les règles officielles, triée par nom. */
export const CONVENTIONS = Object.entries(indemniteLicenciementModeles)
  .filter(([cle]) => cle !== "base")
  .flatMap(([, regles]) =>
    Object.entries(regles)
      .filter(([, r]) => r && r.cdtn && r.cdtn.idcc)
      .map(([nom, r]) => ({ idcc: r.cdtn.idcc, nom: majuscule(nom.split(" . ").pop()) })),
  )
  .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

// ---------- Réponses déduites des dates ----------

/**
 * Lit une tranche du type « Moins de 6 mois », « 6 mois à moins de 2 ans »,
 * « Entre 3 ans et moins de 5 ans », « 55 ans et plus » et renvoie [min, max[ en mois.
 * Renvoie null si le libellé n'est pas une tranche reconnaissable.
 */
function tranche(libelle) {
  const t = libelle.toLowerCase();
  const nombres = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*(ans?|mois)/g)].map(
    ([, n, u]) => Number(n.replace(",", ".")) * (u.startsWith("an") ? 12 : 1),
  );
  // « 50 ans à 55 ans » : l'unité peut n'apparaître qu'une fois (« 50 à 55 ans »).
  const nus = [...t.matchAll(/(\d+)\s*(?:à|et)\s/g)].map(([, n]) => Number(n));
  if (!nombres.length) return null;
  if (/^moins d/.test(t) && nombres.length === 1) return [0, nombres[0]];
  if ((/^plus d/.test(t) || /(et|ou) plus/.test(t) || /au-delà|au moins/.test(t)) && nombres.length === 1)
    return [nombres[0], Infinity];
  if (nombres.length === 2) return [nombres[0], nombres[1]];
  if (nombres.length === 1 && nus.length === 1) {
    const unite = /ans?\b/.test(t) ? 12 : 1;
    return [nus[0] * unite, nombres[0]];
  }
  return null;
}

/**
 * Essaie de répondre seul à une question d'ancienneté ou d'âge.
 * @returns {{valeur: string, libelle: string} | null}
 */
function reponseAuto(question, ctx) {
  const dernier = question.cle.split(" . ").pop().toLowerCase();

  // Catégorie déjà donnée pour l'autre calcul (ex. groupe F-I au préavis, puis à l'indemnité) :
  // même valeur exacte parmi les choix → on la reprend.
  if (/catégorie|groupe|position/.test(dernier) && question.type === "liste") {
    const deja = Object.entries(ctx.reponses ?? {})
      .filter(([cle]) => /catégorie|groupe|position/.test(cle.split(" . ").pop()))
      .map(([, v]) => v);
    const reprise = question.choix.filter((c) => deja.includes(c.valeur));
    if (reprise.length === 1) return { valeur: reprise[0].valeur, libelle: reprise[0].libelle };
  }

  const estAge = /^(âge|age)\b/.test(dernier);
  const estAnciennete = /^ancienneté/.test(dernier);
  if (!estAge && !estAnciennete) return null;

  // Date de référence : fin du préavis si la question le dit, sinon notification.
  const finPreavis = /fin d[eu] (son )?préavis/i.test(question.texte);
  const ref = finPreavis && ctx.sortie ? ctx.sortie : ctx.notification;
  if (!ref) return null;
  let valeurMois;
  if (estAge) {
    if (!ctx.naissance) return null;
    valeurMois = moisEntiers(ctx.naissance, ref);
  } else {
    valeurMois = moisEntiers(ctx.entree, ref);
  }

  if (question.type === "entier") {
    if (!estAge) return null;
    const ans = Math.floor(valeurMois / 12);
    return { valeur: String(ans), libelle: `${ans} ans` };
  }
  if (question.type !== "liste") return null;
  const tranches = question.choix.map((c) => ({ ...c, t: tranche(c.libelle) }));
  if (tranches.some((c) => !c.t)) return null;
  const bonnes = tranches.filter((c) => valeurMois >= c.t[0] && valeurMois < c.t[1]);
  return bonnes.length === 1 ? { valeur: bonnes[0].valeur, libelle: bonnes[0].libelle } : null;
}

// ---------- Questionnaire générique ----------

function decrireQuestion(manquante) {
  const noeud = manquante.rawNode ?? {};
  const cdtn = noeud.cdtn ?? {};
  const type = cdtn.type ?? "oui-non";
  const choix =
    type === "liste"
      ? Object.entries(cdtn.valeurs ?? {}).map(([libelle, valeur]) => ({ libelle, valeur }))
      : type === "oui-non"
        ? [{ libelle: "Oui", valeur: "oui" }, { libelle: "Non", valeur: "non" }]
        : [];
  return { cle: noeud.nom ?? manquante.name, texte: sansHtml(noeud.question), type, choix };
}

/**
 * Fait tourner un simulateur officiel jusqu'au résultat, en répondant seul aux questions
 * d'âge et d'ancienneté quand c'est possible.
 * @returns {{statut: "question", question} | {statut: "fini", resultat, auto}}
 */
function derouler(creerMoteur, situationBase, reponses, ctx) {
  const situation = { ...situationBase };
  const auto = [];
  // Préavis et indemnité partagent le même objet de réponses : on ne garde que les règles
  // que ce simulateur connaît (le moteur refuse une règle inconnue).
  const connues = new Set(Object.keys(creerMoteur().engine.getParsedRules()));
  for (const [cle, valeur] of Object.entries(reponses)) {
    if (!connues.has(cle)) continue;
    situation[cle] = /^\d{4}-\d{2}-\d{2}$/.test(valeur) ? versMoteur(valeur) : valeur;
  }
  for (let i = 0; i < MAX_QUESTIONS; i++) {
    const r = creerMoteur().calculate(situation);
    if (r.type !== "missing-args") return { statut: "fini", resultat: r, auto };
    // Même ordre que le Code du travail numérique : la question d'indice le plus élevé d'abord.
    const question = decrireQuestion([...r.missingArgs].sort((a, b) => b.indice - a.indice)[0]);
    const deduite = reponseAuto(question, ctx);
    if (!deduite) return { statut: "question", question, auto };
    situation[question.cle] = deduite.valeur;
    auto.push({ cle: question.cle, texte: question.texte, ...deduite });
  }
  throw new Error("Trop de questions");
}

// ---------- Préavis ----------

/**
 * Durée du préavis de licenciement, légale et conventionnelle.
 * @returns {{statut:"question", question, auto} | {statut:"resultat", duree, unite, legal, conventionnel, retenu, auto}}
 */
export function preavisLicenciement(e) {
  const situation = { [CC]: e.idcc ? `'IDCC${e.idcc}'` : "''" };
  const d = derouler(
    () => new PreavisLicenciementPublicodes(preavisLicenciementModeles, e.idcc ? String(e.idcc) : undefined),
    situation,
    e.reponses ?? {},
    e,
  );
  if (d.statut === "question") return d;
  const r = d.resultat;
  const det = r.detail ?? {};
  const unite = r.result?.unit?.numerators?.[0] ?? "mois";
  return {
    statut: "resultat",
    duree: r.result?.value ?? 0,
    unite,
    legal: det.legalResult?.value,
    conventionnel: det.agreementResult?.value,
    retenu: det.chosenResult === "AGREEMENT" ? "conventionnel" : det.chosenResult === "SAME" ? "identique" : "legal",
    auto: d.auto,
  };
}

/** Date de fin du préavis à partir de la notification. */
export function finPreavis(notification, duree, unite) {
  if (!duree) return notification;
  if (/^mois/.test(unite)) return ajouterMois(notification, duree);
  if (/^semaine/.test(unite)) return ajouterJours(notification, Math.round(duree * 7));
  return ajouterJours(notification, Math.round(duree));
}

// ---------- Indemnité de licenciement ----------

/**
 * Indemnité de licenciement, légale et conventionnelle.
 * @param {object} e
 * @param {string} e.entree, e.sortie, e.notification  Dates ISO ; sortie = fin du préavis
 * @param {string} [e.naissance]  Date ISO, pour les questions d'âge
 * @param {number} e.salaireReference
 * @param {boolean} [e.inaptitudePro]
 * @param {number} [e.idcc]
 * @param {Record<string,string>} [e.reponses]
 */
export function indemniteLicenciement(e) {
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
  const d = derouler(
    () => new IndemniteLicenciementPublicodes(indemniteLicenciementModeles, e.idcc ? String(e.idcc) : undefined),
    situation,
    e.reponses ?? {},
    { ...e, notification: e.notification ?? e.sortie },
  );
  if (d.statut === "question") return d;
  const r = d.resultat;
  if (r.type === "ineligibility") return { statut: "non-due", motif: sansHtml(r.ineligibility), auto: d.auto };
  const det = r.detail ?? {};
  return {
    statut: "resultat",
    montant: r.result.value,
    legal: det.legalResult?.value,
    conventionnel: det.agreementResult?.value,
    retenu: det.chosenResult === "AGREEMENT" ? "conventionnel" : det.chosenResult === "SAME" ? "identique" : "legal",
    auto: d.auto,
  };
}

/** Raccourci : indemnité légale seule (Code du travail, sans convention). */
export function indemniteLegale(e) {
  return indemniteLicenciement({ ...e, idcc: undefined, reponses: {} });
}

// ---------- Parcours complet ----------

/**
 * Licenciement : préavis, puis indemnité, puis indemnité compensatrice de préavis.
 * Les réponses des deux questionnaires sont dans le même objet `reponses` (clés distinctes).
 *
 * Indemnité compensatrice : Code du travail L1234-5 (préavis non exécuté à l'initiative de
 * l'employeur) et L1226-14 (inaptitude professionnelle) ; estimée à durée × salaire de
 * référence brut mensuel, vérifié le 12/12/2026.
 */
export function simulerLicenciement(e) {
  const reponses = e.reponses ?? {};
  const p = preavisLicenciement({ ...e, reponses });
  if (p.statut === "question") return { statut: "question", etape: "préavis", question: p.question, auto: p.auto };

  const sortie = finPreavis(e.notification, p.duree, p.unite);
  const i = indemniteLicenciement({ ...e, sortie, reponses });
  if (i.statut === "question")
    return { statut: "question", etape: "indemnité", question: i.question, auto: [...p.auto, ...i.auto], preavis: p, sortie };

  const moisPreavis = /^mois/.test(p.unite) ? p.duree : /^semaine/.test(p.unite) ? (p.duree * 7) / 30.4375 : p.duree / 30.4375;
  const compensatrice =
    e.preavisNonEffectue || e.inaptitudePro ? Math.round(moisPreavis * e.salaireReference * 100) / 100 : 0;
  return {
    statut: "resultat",
    preavis: p,
    sortie,
    indemnite: i,
    compensatrice,
    auto: [...p.auto, ...i.auto],
  };
}
