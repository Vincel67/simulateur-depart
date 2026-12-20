// Moteur de calcul du simulateur.
// Préavis et indemnités : règles officielles du Code du travail numérique
// (@socialgouv/modeles-social 4.257.0, licence Apache 2.0, voir NOTICE),
// vérifiées le 12/12/2026 contre les cas de référence de tests/.
import modelesSocial from "@socialgouv/modeles-social";
import { ajouterMois, ajouterJours, moisEntiers } from "./dates.js";
import { droitsChomage, arreterALaReprise, cumulAvecReprise } from "./chomage.js";
import { estimerRetraite } from "./retraite.js";
import { construireFrise } from "./trajectoire.js";
import { indemniteNette } from "./fiscal-rupture.js";
import { generation, dateDepart, trimestresALaDate } from "./retraite.js";
export { construireFrise, tauxNeutre } from "./trajectoire.js";
export { phasesBudget, joursEntre, joursParType, moisDeJours, moisSansRevenu, apresImpot, pointBas } from "./phases.js";
import { DATE_PARAMETRES, FISCAL as PARAM_FISCAL } from "./parametres.js";
const NET_SUR_BRUT = PARAM_FISCAL.netSurBrut.valeur;
// Pour l'affichage du net estimé des éléments de salaire (préavis, congés), même hypothèse que la frise.
export const NET_SUR_BRUT_ESTIME = NET_SUR_BRUT;
import { tempsPartiel } from "./temps-partiel.js";
import { simulerCdd, chomageApresCdd, MOTIFS_CDD, TYPES_CDD } from "./cdd.js";
export { MOTIFS_CDD, TYPES_CDD };

export { DATE_PARAMETRES };
export { lireReleve } from "./releve.js";
import { lireReleve as lire, revenusParAnnee, trimestresCotisesEstimes } from "./releve.js";
import { RETRAITE as PARAM_RETRAITE } from "./parametres.js";

/** Lecture complète d'un relevé : totaux, revenus par année, trimestres cotisés estimés. */
export function analyserReleve(lignes) {
  const r = lire(lignes);
  const revenus = revenusParAnnee(r.periodes ?? [], PARAM_RETRAITE.francsParEuro.valeur);
  const cot = r.horsPerimetre?.length
    ? { cotises: r.trimestres }
    : trimestresCotisesEstimes(r.annees, r.periodes ?? [], revenus, PARAM_RETRAITE.plafondsAnnuels.valeur,
        PARAM_RETRAITE.francsParEuro.valeur, PARAM_RETRAITE.salaireTrimestre.valeur, PARAM_RETRAITE.pass.valeur);
  // Chômage déjà retenu comme cotisé sur le relevé : la limite de 4 trimestres vaut pour toute la carrière.
  const passe = cot.assimilesParNature ? (cot.assimilesParNature["CHÔMAGE"] ?? 0) + (cot.assimilesParNature["CHOMAGE"] ?? 0) : 0;
  return { ...r, revenus, trimestresCotises: Math.min(cot.cotises, r.trimestres ?? cot.cotises), chomageCotisesPasses: Math.min(4, passe) };
}
export { lignesDuPdf } from "./pdf-lignes.js";
export { lireBulletin, valeursDuBulletin, conventionDuBulletin } from "./bulletin.js";
export { filtrerConventions } from "./conventions-recherche.js";

const {
  IndemniteLicenciementPublicodes,
  indemniteLicenciementModeles,
  PreavisLicenciementPublicodes,
  preavisLicenciementModeles,
  PreavisDemissionPublicodes,
  preavisDemissionModeles,
  RuptureConventionnellePublicodes,
  ruptureConventionnelleModeles,
} = modelesSocial;

const L = "contrat salarié . indemnité de licenciement . ";
const CC = "contrat salarié . convention collective";
const MAX_QUESTIONS = 30;

// ---------- Outils ----------

// Date ISO (AAAA-MM-JJ) ↔ format du moteur (JJ/MM/AAAA).
const versMoteur = (iso) => iso.split("-").reverse().join("/");
const sansHtml = (s) => String(s ?? "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export { ajouterMois, ajouterJours, moisEntiers };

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
  // Bornes en mois ; loEx : borne basse exclue (« plus de 2 ans ») ; hiIn : borne haute incluse (« 2 ans ou moins »,
  // « jusqu'à 3 mois »). Complété le 13/12/2026 : « X ou moins », « jusqu'à X » et les durées en jours n'étaient pas
  // reconnus, et la question d'ancienneté du préavis était posée alors que les dates étaient connues
  // (1596, 1597, 1702, 1740, 2596, 1505, 573, 1518, 1483, 2264, 1516, 2098, 1351, 2148 ; tests/anciennete-auto.test.js).
  const t = libelle.toLowerCase().replace(/\s+/g, " ").trim();
  const nombres = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*(ans?|mois|jours?)\b/g)].map(
    ([, n, u]) => Number(n.replace(",", ".")) * (u.startsWith("an") ? 12 : u.startsWith("jour") ? 1 / 30.4375 : 1),
  );
  // « 50 ans à 55 ans » : l'unité peut n'apparaître qu'une fois (« 50 à 55 ans »).
  const nus = [...t.matchAll(/(\d+)\s*(?:à|et)\s/g)].map(([, n]) => Number(n));
  if (!nombres.length) return null;
  const plusDe = /^(plus d|au-delà d|au delà d)/.test(t) && !/période d'essai/.test(t);
  if (/^moins d/.test(t) && nombres.length === 1) return { lo: 0, hi: nombres[0] };
  if (/(ou moins|jusqu'à|au plus)/.test(t) && nombres.length === 1) return { lo: 0, hi: nombres[0], hiIn: true };
  if ((plusDe || /(et|ou) plus/.test(t) || /au moins/.test(t)) && nombres.length === 1)
    return { lo: nombres[0], hi: Infinity, loEx: plusDe };
  if (nombres.length === 2) return { lo: nombres[0], hi: nombres[1], loEx: plusDe, hiIn: plusDe };
  if (nombres.length === 1 && nus.length === 1) {
    const unite = /ans?\b/.test(t) ? 12 : 1;
    return { lo: nus[0] * unite, hi: nombres[0] };
  }
  return null;
}

/**
 * Essaie de répondre seul à une question d'ancienneté ou d'âge.
 * @returns {{valeur: string, libelle: string} | null}
 */
// Âge ou ancienneté demandés par une question de la bibliothèque, en mois entiers et en mois fractionnaires.
function mesureQuestion(question, ctx) {
  const dernier = question.cle.split(" . ").pop().toLowerCase();
  const estAge = /^(âge|age)\b/.test(dernier);
  const estAnciennete = /^ancienneté/.test(dernier);
  if (!estAge && !estAnciennete) return null;
  // Date de référence : fin du préavis si la question le dit, sinon notification.
  const finPreavis = /fin d[eu] (son )?préavis/i.test(question.texte);
  const ref = finPreavis && ctx.sortie ? ctx.sortie : ctx.notification;
  if (!ref) return null;
  const depuis = estAge ? ctx.naissance : ctx.entree;
  if (!depuis) return null;
  const valeurMois = moisEntiers(depuis, ref);
  // Fraction du mois en cours, pour les bornes exclues ou incluses (« plus de 2 ans », « 2 ans ou moins »).
  const exact = valeurMois + (Date.parse(ref) - Date.parse(ajouterMois(depuis, valeurMois))) / 864e5 / 30.4375;
  return { estAge, estAnciennete, valeurMois, exact };
}

// Ancienneté inférieure à toutes les tranches proposées (ex. 3127 : « 6 mois à moins de 2 ans », « 2 ans ou plus »,
// rien en dessous) : la convention ne prévoit pas de préavis pour ce cas. Vérifié le 13/12/2026 sur le Code du travail
// numérique, contribution 3127 « durée du préavis » : pas de préavis conventionnel sous 6 mois d'ancienneté ; un accord
// d'entreprise, le contrat ou un usage peut en prévoir un.
function sousToutesLesTranches(question, ctx) {
  if (question.type !== "liste") return false;
  const m = mesureQuestion(question, ctx);
  if (!m || !m.estAnciennete) return false;
  const tranches = question.choix.map((c) => tranche(c.libelle));
  if (tranches.some((t) => !t)) return false;
  return m.exact < Math.min(...tranches.map((t) => t.lo));
}

function reponseAuto(question, ctx) {
  const dernier = question.cle.split(" . ").pop().toLowerCase();

  // Catégorie déjà donnée pour l'autre calcul (ex. groupe F-I au préavis, puis à l'indemnité) :
  // même valeur parmi les choix (sans tenir compte des majuscules, accents ni ponctuation : « Ingénieurs et Cadres »
  // au préavis = « Ingénieurs et cadres » à l'indemnité) → on la reprend.
  if (/catégorie|groupe|position/.test(dernier) && question.type === "liste") {
    const norme = (v) => String(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const deja = Object.entries(ctx.reponses ?? {})
      .filter(([cle]) => /catégorie|groupe|position/.test(cle.split(" . ").pop()))
      .flatMap(([, v]) => [].concat(v).map(norme));
    let reprise = question.choix.filter((c) => deja.includes(norme(c.valeur)));
    // Libellés plus ou moins détaillés : « Cadres (Classes 5 à 7) » / « Cadres » ; cadre ou non-cadre seulement
    // quand le choix est binaire et sans ambiguïté (« Techniciens » → « Non-cadres »).
    const estNonCadre = (v) => /\bnon cadres?\b/.test(v), estCadre = (v) => /\bcadres?\b/.test(v) && !estNonCadre(v);
    const memeCle = [].concat(ctx.reponses?.[question.cle] ?? [])[0];
    if (!reprise.length && (memeCle != null || deja.length === 1)) {
      const d = memeCle != null ? norme(memeCle) : deja[0], cadres = question.choix.filter((c) => estCadre(norme(c.valeur))), nonCadres = question.choix.filter((c) => estNonCadre(norme(c.valeur)));
      if (estCadre(d) && cadres.length === 1) reprise = cadres;
      else if (!estCadre(d) && !estNonCadre(d) && nonCadres.length === 1 && cadres.length === 1 && question.choix.length === 2) reprise = nonCadres;
      else if (estNonCadre(d) && nonCadres.length === 1) reprise = nonCadres;
    }
    // Libellés différents pour la même catégorie (« Techniciens et agents de maîtrise TAM » / « TAM ») : sigle commun.
    if (!reprise.length) reprise = question.choix.filter((c) => deja.some((d) => /\btam\b/.test(d) && /\btam\b/.test(norme(c.valeur))));
    if (reprise.length === 1) return { valeur: reprise[0].valeur, libelle: reprise[0].libelle };
  }

  // « Le motif du licenciement est-il économique ? » (1501, 1996, 2120…) : le motif est déjà choisi dans le parcours.
  // Ajouté le 13/12/2026 : la question était posée alors que la réponse était connue. Le caractère collectif d'un
  // licenciement économique (675) n'est pas connu : cette question-là reste posée.
  if (question.type === "oui-non" && ctx.motif && /motif du licenciement est-il économique/i.test(question.texte)) {
    const eco = /^economique/.test(ctx.motif);
    return { valeur: eco ? "'Oui'" : "'Non'", libelle: eco ? "Oui" : "Non" };
  }

  // Métallurgie (3248) : « licencié pour absence prolongée ou absences répétées… ? » n'a de sens que pour un
  // licenciement pour motif personnel ; pour tout autre motif (économique, inaptitude, rupture conventionnelle) : non.
  // Ajouté le 13/12/2026 (question posée à tort, campagne de débogage ; tests/categories.test.js).
  if (question.type === "oui-non" && ctx.motif && ctx.motif !== "personnel" && /licencié pour le motif suivant.*absence/i.test(question.texte))
    return { valeur: "'Non'", libelle: "Non" };

  const m = mesureQuestion(question, ctx);
  if (!m) return null;
  const { estAge, valeurMois, exact } = m;

  if (question.type === "entier") {
    if (!estAge) return null;
    const ans = Math.floor(valeurMois / 12);
    return { valeur: String(ans), libelle: `${ans} ans` };
  }
  if (question.type !== "liste") return null;
  const tranches = question.choix.map((c) => ({ ...c, t: tranche(c.libelle) }));
  if (tranches.some((c) => !c.t)) return null;
  const dans = (t, strict) => (t.loEx && strict ? exact > t.lo : exact >= t.lo) && (t.hiIn ? exact <= t.hi : exact < t.hi);
  let bonnes = tranches.filter((c) => dans(c.t, true));
  // Pile sur une borne (ex. exactement 2 ans, choix « moins de 2 ans » / « plus de 2 ans ») : borne basse incluse.
  if (!bonnes.length) bonnes = tranches.filter((c) => dans(c.t, false));
  return bonnes.length === 1 ? { valeur: bonnes[0].valeur, libelle: bonnes[0].libelle } : null;
}

// Code de la convention dans les règles officielles : IDCC sur 4 chiffres ('IDCC0016', 'IDCC0573', 'IDCC1486').
// Corrigé le 13/12/2026 : sans le zéro initial, les 10 conventions de numéro inférieur à 1000 n'étaient jamais
// appliquées (seul le minimum légal était calculé) ; voir tests/conventions.test.js.
// Douze mois de salaire identiques précédant la date donnée, au format de la bibliothèque officielle ("mars 2025").
const MOIS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
function douzeMois(date, salaire) {
  const [a, m] = date.split("-").map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(a, m - 2 - i, 1));
    return { month: `${MOIS_FR[d.getUTCMonth()]} ${d.getUTCFullYear()}`, value: salaire };
  });
}

export const codeIdcc = (idcc) => `'IDCC${String(idcc).padStart(4, "0")}'`;

// ---------- Moteurs officiels gardés en mémoire ----------
// Préparer un moteur coûte cher (analyse de toutes les règles) ; chaque calcul reconstruit sa situation
// à partir des données fournies, on peut donc réutiliser la même instance.
const cacheMoteurs = new Map();
function moteur(Classe, modeles, idcc) {
  const cle = `${Classe.name}|${idcc ?? ""}`;
  if (!cacheMoteurs.has(cle)) cacheMoteurs.set(cle, new Classe(modeles, idcc ? String(idcc) : undefined));
  return cacheMoteurs.get(cle);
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
        // Les règles officielles comparent les réponses oui/non à des textes ('Oui', 'Non'), pas à des booléens.
        // Corrigé le 13/12/2026 : avec oui/non, une réponse « Oui » n'était jamais reconnue (majorations ignorées).
        ? [{ libelle: "Oui", valeur: "'Oui'" }, { libelle: "Non", valeur: "'Non'" }]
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
  const regles = creerMoteur().engine.getParsedRules();
  for (const [cle, brute] of Object.entries(reponses)) {
    if (!regles[cle]) continue;
    // Même règle, choix différents selon le calcul (banque : « Techniciens » au préavis, « Non-cadres » à l'indemnité).
    // Corrigé le 13/12/2026 : la valeur du préavis était transmise telle quelle à l'indemnité, qui ne la reconnaissait
    // pas et retenait 0 € de convention sans rien signaler (573, 1266, 1483, 1606, 1672, 2120, 2511, transport aérien ;
    // tests/categories.test.js). Une réponse hors des choix de ce calcul est écartée : reprise ci-dessous ou reposée.
    // Une même clé peut porter plusieurs réponses (une par calcul) : on prend celle qui figure parmi les choix.
    const valeurs = regles[cle].rawNode?.cdtn?.valeurs;
    const candidates = [].concat(brute);
    const valeur = valeurs ? candidates.find((v) => Object.values(valeurs).includes(v)) : candidates[candidates.length - 1];
    if (valeur == null) continue;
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

function preavis(Classe, modeles, e) {
  const situation = { [CC]: e.idcc ? codeIdcc(e.idcc) : "''" };
  const d = derouler(
    () => moteur(Classe, modeles, e.idcc),
    situation,
    e.reponses ?? {},
    e,
  );
  if (d.statut === "question") {
    // Ancienneté sous la première tranche : pas de préavis conventionnel, seul le légal s'applique.
    if (e.idcc && sousToutesLesTranches(d.question, e)) {
      const l = preavis(Classe, modeles, { ...e, idcc: undefined, reponses: {} });
      return { ...l, conventionnel: null, retenu: "legal", sansPreavisConventionnel: true, auto: [...d.auto, ...(l.auto ?? [])] };
    }
    return d;
  }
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
    references: r.references ?? [],
  };
}

/** Durée du préavis de licenciement, légale et conventionnelle. */
export function preavisLicenciement(e) {
  return preavis(PreavisLicenciementPublicodes, preavisLicenciementModeles, e);
}

/** Durée du préavis de démission, légale et conventionnelle. */
export function preavisDemission(e) {
  return preavis(PreavisDemissionPublicodes, preavisDemissionModeles, e);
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
 * @param {Record<string,string|string[]>} [e.reponses]  Plusieurs valeurs pour une clé : une par calcul (préavis, indemnité)
 */
export function indemniteLicenciement(e) {
  return proratiser(e, (x) => journalistes(indemniteDepart(IndemniteLicenciementPublicodes, indemniteLicenciementModeles, x), x));
}

/**
 * Temps partiel (src/temps-partiel.js, L3123-5) : calcul sur le salaire équivalent temps plein, puis montants
 * multipliés par l'ancienneté pondérée par le temps de travail. Sans période à temps partiel : calcul inchangé.
 */
function proratiser(e, calcul) {
  const tp = tempsPartiel(e);
  if (!tp) return calcul(e);
  const res = calcul({ ...e, salaireReference: tp.salaireTempsPlein });
  if (res.statut !== "resultat") return res;
  const k = (n) => (n == null ? n : arrondi(n * tp.poids));
  return {
    ...res,
    montant: k(res.montant),
    legal: k(res.legal),
    conventionnel: k(res.conventionnel),
    tempsPartiel: { quotiteActuelle: tp.quotiteActuelle, poids: Math.round(tp.poids * 10000) / 10000, salaireTempsPlein: tp.salaireTempsPlein },
  };
}

/**
 * Journalistes professionnels (IDCC 1480) : régime légal propre, absent de la bibliothèque officielle (enveloppe,
 * sans modifier ses règles). Code du travail L7112-3 : au moins un mois des derniers appointements par année ou
 * fraction d'année de collaboration, 15 mois au plus ; L7112-4 : au-delà de 15 ans d'ancienneté, une commission
 * arbitrale fixe l'indemnité (nous affichons alors les 15 mois comme base, avec un avertissement).
 * Sources : Légifrance, Code du travail L7112-3 et L7112-4 (version en vigueur depuis le 01/05/2008) ; vérifié le
 * 13/12/2026. Ne vaut que pour un licenciement (rupture à l'initiative de l'employeur), hors faute grave ou lourde.
 */
function journalistes(res, e) {
  if (e.idcc !== 1480 || res.statut !== "resultat") return res;
  const mois = moisEntiers(e.entree, e.sortie);
  const annees = Math.min(Math.ceil(mois / 12), 15);
  const conventionnel = arrondi(annees * e.salaireReference);
  const legal = res.legal ?? 0;
  const out = { ...res, conventionnel, montant: Math.max(legal, conventionnel), retenu: conventionnel > legal ? "conventionnel" : conventionnel === legal ? "identique" : "legal", regimeJournalistes: true };
  if (mois > 15 * 12) {
    out.commissionArbitrale = true;
    out.avertissement = "Journaliste avec plus de 15 ans d'ancienneté : le montant est fixé par la commission arbitrale des journalistes (Code du travail, L7112-4). Le chiffre affiché correspond aux 15 premières années (15 mois) ; il peut être supérieur.";
  }
  return out;
}

/** Indemnité spécifique minimale de rupture conventionnelle (légale ou conventionnelle). */
export function indemniteRuptureConventionnelle(e) {
  return proratiser({ ...e, inaptitudePro: false }, (x) => indemniteDepart(RuptureConventionnellePublicodes, ruptureConventionnelleModeles, x));
}

function indemniteDepart(Classe, modeles, e) {
  const situation = {
    [L + "date d'entrée"]: versMoteur(e.entree),
    [L + "date de sortie"]: versMoteur(e.sortie),
    [L + "date de notification"]: versMoteur(e.notification ?? e.sortie),
    [L + "inaptitude suite à un accident ou maladie professionnelle"]: e.inaptitudePro ? "oui" : "non",
    [L + "arrêt de travail"]: "non",
    [L + "salaire de référence"]: String(e.salaireReference),
    // Salaire de référence conventionnel : calculé par la bibliothèque officielle, selon les règles propres à chaque
    // convention (1/13 du salaire annuel dans la banque, salaire annuel dans les assurances, etc.), à partir de
    // 12 mois identiques au salaire de référence saisi. Corrigé le 13/12/2026 : il était jusque-là forcé au salaire
    // mensuel, ce qui sous-estimait d'un facteur 12 les conventions qui raisonnent en salaire annuel (1606, 1672, 2148).
    salaryPeriods: JSON.stringify(douzeMois(e.notification ?? e.sortie, e.salaireReference)),
    hasVariablePay: "non",
    absencePeriods: "[]",
  };
  if (e.idcc) situation[CC] = codeIdcc(e.idcc);
  // Particuliers employeurs (3239) : la bibliothèque attend des données propres (salaires par employeur) que nous
  // n'avons pas ; elle renverrait 0. On garde le salaire saisi comme salaire de référence conventionnel.
  if (e.idcc === 3239) { delete situation.salaryPeriods; situation[L + "salaire de référence conventionnel"] = String(e.salaireReference); }
  const d = derouler(
    () => moteur(Classe, modeles, e.idcc),
    situation,
    e.reponses ?? {},
    { ...e, notification: e.notification ?? e.sortie },
  );
  if (d.statut === "question") {
    // Ancienneté sous la première tranche : pas de préavis conventionnel, seul le légal s'applique.
    if (e.idcc && sousToutesLesTranches(d.question, e)) {
      const l = preavis(Classe, modeles, { ...e, idcc: undefined, reponses: {} });
      return { ...l, conventionnel: null, retenu: "legal", sansPreavisConventionnel: true, auto: [...d.auto, ...(l.auto ?? [])] };
    }
    return d;
  }
  const r = d.resultat;
  if (r.type === "ineligibility") return { statut: "non-due", motif: sansHtml(r.ineligibility), auto: d.auto };
  const det = r.detail ?? {};
  const res = {
    statut: "resultat",
    montant: r.result.value,
    legal: det.legalResult?.value,
    conventionnel: det.agreementResult?.value,
    retenu: det.chosenResult === "AGREEMENT" ? "conventionnel" : det.chosenResult === "SAME" ? "identique" : "legal",
    auto: d.auto,
    // Formule et articles de référence donnés par la bibliothèque officielle (pages par convention, 20/12/2026).
    formule: r.formula ?? null,
    references: r.references ?? [],
  };
  return chimieCadres(plafondsOmis(res, e), e);
}

/**
 * Chimie (IDCC 44), cadres : le texte plafonne le barème à 20 mois et ajoute 1 mois après 45 ans, 2 mois après 55 ans
 * (5 ans d'ancienneté), sans dire si ces majorations entrent dans le plafond. La bibliothèque officielle les y fait
 * entrer (lecture la moins favorable) ; nous gardons ce montant et signalons l'écart possible.
 * Source : Légifrance, avenant n° 3 du 16 juin 1955, art. 14 (KALIARTI000005846317) ; vérifié le 13/12/2026.
 */
function chimieCadres(res, e) {
  if (e.idcc !== 44 || res.statut !== "resultat" || !(res.conventionnel >= 20 * e.salaireReference - 0.01)) return res;
  const toutes = { ...(e.reponses ?? {}), ...Object.fromEntries((res.auto ?? []).map((a) => [a.cle, a.valeur])) };
  const cadre = Object.entries(toutes).some(([k, v]) => k.endsWith("catégorie professionnelle") && /cadres/i.test(v));
  const age = Number(Object.entries(toutes).find(([k]) => / \. age$/.test(k))?.[1]);
  if (!cadre || !(age > 45)) return res;
  const mois = age > 55 ? 2 : 1;
  return { ...res, avertissement: `Chimie, cadres : le texte ne précise pas si la majoration d'âge entre dans le plafond de 20 mois. Selon l'autre lecture, l'indemnité pourrait être plus élevée de ${mois} mois de salaire.` };
}

/**
 * Plafonds prévus par le texte de la convention mais absents de la bibliothèque officielle (enveloppe, sans modifier
 * ses règles). Hospitalisation privée (IDCC 2264), article 47, cadres : 12 mois de salaire au plus, 15 mois au-delà
 * de 15 ans d'ancienneté. Source : Légifrance, KALIARTI000020981961 (avenant n° 22 du 24 avril 2009, en vigueur
 * étendu) ; vérifié le 13/12/2026.
 */
function plafondsOmis(res, e) {
  if (e.idcc !== 2264 || res.conventionnel == null) return res;
  const cadre = Object.entries(e.reponses ?? {}).some(([k, v]) => k.endsWith("hospitalisation privées . indemnité de licenciement . catégorie professionnelle") && [].concat(v).includes("'Cadres'"));
  if (!cadre) return res;
  const plafond = (moisEntiers(e.entree, e.sortie) > 15 * 12 ? 15 : 12) * e.salaireReference;
  if (res.conventionnel <= plafond) return res;
  const conventionnel = plafond, legal = res.legal ?? 0;
  return { ...res, conventionnel, montant: Math.max(legal, conventionnel), retenu: conventionnel > legal ? "conventionnel" : conventionnel === legal ? "identique" : "legal", plafonne: true };
}

/** Raccourci : indemnité légale seule (Code du travail, sans convention). */
export function indemniteLegale(e) {
  return indemniteLicenciement({ ...e, idcc: undefined, reponses: {} });
}

// ---------- Parcours complet ----------

/** Motifs de fin de contrat pris en charge. */
export const MOTIFS = [
  { code: "personnel", libelle: "Licenciement pour motif personnel" },
  { code: "economique", libelle: "Licenciement économique, sans CSP" },
  { code: "economique-csp", libelle: "Licenciement économique avec CSP accepté" },
  { code: "inaptitude-non-pro", libelle: "Licenciement pour inaptitude d'origine non professionnelle" },
  { code: "inaptitude-pro", libelle: "Licenciement pour inaptitude d'origine professionnelle" },
  { code: "faute-grave", libelle: "Licenciement pour faute grave" },
  { code: "faute-lourde", libelle: "Licenciement pour faute lourde" },
  { code: "rupture-conventionnelle", libelle: "Rupture conventionnelle" },
  { code: "demission", libelle: "Démission" },
];

const enMois = (p) => (/^mois/.test(p.unite) ? p.duree : /^semaine/.test(p.unite) ? (p.duree * 7) / 30.4375 : p.duree / 30.4375);
const arrondi = (n) => Math.round(n * 100) / 100;

/**
 * Fin de contrat, quel qu'en soit le motif : préavis, date de fin, indemnités.
 *
 * @param {object} e
 * @param {string} e.motif  Un des MOTIFS[].code
 * @param {string} e.notification  Date ISO : notification du licenciement, remise de la démission,
 *   date de rupture convenue (rupture conventionnelle) ou fin du délai de réflexion (CSP)
 * @param {boolean} [e.preavisNonEffectue]  Dispense de préavis à l'initiative de l'employeur
 * Autres champs : voir indemniteLicenciement.
 *
 * Règles propres au projet (Code du travail, vérifié le 12/12/2026) :
 * - Faute grave ou lourde : ni préavis ni indemnité de licenciement (L1234-1, L1234-9).
 * - Inaptitude non professionnelle : préavis ni exécuté ni payé, mais pris en compte pour
 *   l'ancienneté de l'indemnité (L1226-4).
 * - Inaptitude professionnelle : indemnité spéciale doublée et indemnité compensatrice égale
 *   au préavis (L1226-14) ; ancienneté arrêtée à la notification (hypothèse à valider).
 * - CSP : rupture sans préavis à la fin du délai de réflexion (L1233-67) ; avec au moins un an
 *   d'ancienneté, l'employeur verse à France Travail l'équivalent du préavis dans la limite de
 *   3 mois, le surplus éventuel revenant au salarié ; sous un an, le préavis est payé au salarié.
 * - Indemnité compensatrice de préavis (dispense) : L1234-5, estimée à durée × salaire de référence.
 */
function simulerRupture(e) {
  const motif = e.motif ?? "personnel";
  const reponses = e.reponses ?? {};
  const base = { ...e, reponses };
  const notes = [];
  const question = (etape, r, extra = {}) => ({ statut: "question", etape, question: r.question, auto: r.auto, ...extra });
  // Dispense de préavis : à l'initiative de l'employeur (préavis payé, date de fin inchangée, L1234-5) ou à la
  // demande du salarié acceptée par l'employeur (préavis non payé, contrat rompu à la date de départ convenue).
  const dispense = e.dispense ?? (e.preavisNonEffectue ? "employeur" : null);
  const departConvenu = (finPreavisDate) => {
    const d = e.dateDepart && e.dateDepart >= e.notification ? e.dateDepart : e.notification;
    return d < finPreavisDate ? d : finPreavisDate;
  };
  const NOTE_SANS_TRANCHE = "Votre convention ne prévoit pas de préavis pour moins de 6 mois d'ancienneté : seul le minimum légal est retenu. Un accord d'entreprise, votre contrat ou un usage peut en prévoir un.";
  const NOTE_DISPENSE_SALARIE = "Dispense demandée par vous : le préavis n'est pas payé et le contrat s'arrête à la date de départ convenue.";

  // Démission : préavis de démission, pas d'indemnité.
  if (motif === "demission") {
    const p = preavisDemission(base);
    if (p.statut === "question") return question("préavis", p);
    if (p.sansPreavisConventionnel) notes.push(NOTE_SANS_TRANCHE);
    const finPreavisDate = finPreavis(e.notification, p.duree, p.unite);
    if (!p.duree) notes.push("Le Code du travail ne fixe pas de préavis de démission : la durée dépend de la convention, du contrat de travail ou des usages. Vérifiez votre contrat.");
    let finContrat = finPreavisDate, compensatrice = 0;
    if (dispense === "salarie") { finContrat = departConvenu(finPreavisDate); notes.push(NOTE_DISPENSE_SALARIE); }
    else if (dispense === "employeur") compensatrice = arrondi(enMois(p) * e.salaireReference);
    return { statut: "resultat", motif, preavis: { ...p, effectue: !dispense }, finContrat, indemnite: null, compensatrice, versementFranceTravail: 0, notes, auto: p.auto };
  }

  // Rupture conventionnelle : pas de préavis, indemnité spécifique minimale.
  if (motif === "rupture-conventionnelle") {
    const i = indemniteRuptureConventionnelle({ ...base, sortie: e.notification });
    if (i.statut === "question") return question("indemnité", i);
    notes.push("C'est le minimum légal ou conventionnel : le montant se négocie au-delà.");
    return { statut: "resultat", motif, preavis: null, finContrat: e.notification, indemnite: i, compensatrice: 0, versementFranceTravail: 0, notes, auto: i.auto };
  }

  // Faute grave ou lourde : ni préavis ni indemnité de licenciement.
  if (motif === "faute-grave" || motif === "faute-lourde") {
    notes.push("Les congés payés acquis restent dus, y compris en cas de faute lourde.");
    return {
      statut: "resultat", motif, preavis: null, finContrat: e.notification,
      indemnite: { statut: "non-due", motif: "Pas d'indemnité de licenciement en cas de faute grave ou lourde (Code du travail, L1234-9)." },
      compensatrice: 0, versementFranceTravail: 0, notes, auto: [],
    };
  }

  // Licenciements : le préavis d'abord (il fixe la date retenue pour l'ancienneté).
  const p = preavisLicenciement(base);
  if (p.statut === "question") return question("préavis", p);
  if (p.sansPreavisConventionnel) notes.push(NOTE_SANS_TRANCHE);
  const mois = enMois(p);
  const finPreavisDate = finPreavis(e.notification, p.duree, p.unite);
  const anciennete = moisEntiers(e.entree, e.notification);

  let finContrat = finPreavisDate;
  let sortieIndemnite = finPreavisDate;
  let compensatrice = 0;
  let versementFranceTravail = 0;
  let effectue = !dispense;

  if (motif === "inaptitude-non-pro") {
    finContrat = e.notification;
    effectue = false;
    notes.push("Le préavis n'est ni effectué ni payé, mais il compte dans l'ancienneté retenue pour l'indemnité.");
  } else if (motif === "inaptitude-pro") {
    finContrat = e.notification;
    sortieIndemnite = e.notification;
    effectue = false;
    compensatrice = arrondi(mois * e.salaireReference);
    notes.push("Indemnité spéciale égale au double de l'indemnité légale, plus une indemnité égale au préavis.");
  } else if (motif === "economique-csp") {
    finContrat = e.notification;
    sortieIndemnite = e.notification;
    effectue = false;
    if (anciennete >= 12) {
      const verse = Math.min(mois, 3);
      versementFranceTravail = arrondi(verse * e.salaireReference);
      compensatrice = arrondi(Math.max(0, mois - 3) * e.salaireReference);
      notes.push("Avec le CSP, l'employeur verse le préavis à France Travail (3 mois au plus) ; vous percevez l'allocation de sécurisation professionnelle.");
    } else {
      compensatrice = arrondi(mois * e.salaireReference);
      notes.push("Moins d'un an d'ancienneté : le préavis vous est payé et vous relevez de l'assurance chômage classique.");
    }
    notes.push("Le CSP est prolongé d'année en année ; vérifiez qu'il est toujours en vigueur à votre date de rupture.");
  } else if (dispense === "employeur") {
    compensatrice = arrondi(mois * e.salaireReference);
  } else if (dispense === "salarie") {
    finContrat = departConvenu(finPreavisDate);
    sortieIndemnite = finContrat;
    notes.push(NOTE_DISPENSE_SALARIE);
  }

  const i = indemniteLicenciement({
    ...base,
    sortie: sortieIndemnite,
    inaptitudePro: motif === "inaptitude-pro",
  });
  if (i.statut === "question")
    return question("indemnité", i, { auto: [...p.auto, ...i.auto] });
  if (i.avertissement) notes.push(i.avertissement);

  return {
    statut: "resultat", motif,
    preavis: { ...p, effectue },
    finContrat, indemnite: i, compensatrice, versementFranceTravail, notes,
    auto: [...p.auto, ...i.auto],
  };
}

/**
 * Parcours complet : fin de contrat, puis droits au chômage.
 * Champs supplémentaires de e :
 * - salaireAnnuel : salaires bruts des 12 derniers mois, primes comprises (défaut : 12 × salaire de référence)
 * - joursConges : jours ouvrés de congés et de CET restants, payés au départ
 * - supplementNegocie : somme négociée au-delà du minimum (rupture conventionnelle, transaction)
 * Indemnité de congés payés estimée à jours × salaire mensuel / 21,67 jours ouvrés.
 */
// ---------- Contrôle des saisies ----------
// Le moteur refuse les données incohérentes plutôt que de produire un résultat d'apparence valide.
const dateValide = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d;
const negatif = (x) => x != null && x !== "" && !(Number(x) >= 0);

/** Message d'erreur si les données sont incohérentes, sinon null. */
export function verifierEntree(e) {
  for (const [cle, nom] of [["naissance", "de naissance"], ["entree", "d'entrée"], ["notification", "de notification"]]) {
    if (!dateValide(e[cle])) return `La date ${nom} n'est pas valide.`;
  }
  const age = moisEntiers(e.naissance, e.notification) / 12;
  if (age < 16 || age > 75) return "L'âge à la date de notification doit être compris entre 16 et 75 ans.";
  if (moisEntiers(e.naissance, e.entree) < 14 * 12) return "La date d'entrée doit être postérieure à vos 14 ans.";
  if (e.entree > e.notification) return "La date d'entrée doit précéder la date de notification.";
  const limite = new Date(); limite.setUTCFullYear(limite.getUTCFullYear() + 10);
  if (e.notification > limite.toISOString().slice(0, 10)) return "La date de notification doit être dans les 10 prochaines années : les règles futures ne sont pas connues.";
  if (!(Number(e.salaireReference) > 0)) return "Le salaire mensuel doit être supérieur à zéro.";
  if ([e.salaireAnnuel, e.joursConges, e.supplementNegocie, e.reprise?.salaireAnnuel].some(negatif)) return "Les montants et les jours ne peuvent pas être négatifs.";
  const t = e.retraite;
  if (t && [t.trimestres, t.trimestresCotises, t.points, t.sam, t.enfants, t.anneesSansActivite].some(negatif)) return "Les trimestres, points et montants de retraite ne peuvent pas être négatifs.";
  return null;
}

export function simuler(e) {
  const erreur = verifierEntree(e);
  if (erreur) return { statut: "erreur", message: erreur };
  const estCdd = /^cdd-/.test(e.motif ?? "");
  const r = estCdd ? simulerCdd(e) : simulerRupture(e);
  if (r.statut !== "resultat") return r;
  const salaireAnnuel = e.salaireAnnuel || e.salaireReference * 12;
  // CDD : congés au dixième si aucun jour n'est saisi (src/cdd.js).
  const congesPayes = estCdd && !(e.joursConges > 0) ? r.congesCdd
    : Math.round(((e.joursConges ?? 0) * e.salaireReference) / 21.67 * 100) / 100;
  const i = r.indemnite;
  const supplement = e.supplementNegocie ?? 0;
  // Part supra-légale : ce qui dépasse l'indemnité légale (conventionnel en plus, somme négociée). CDD : l'indemnité de
  // fin de contrat et les dommages-intérêts de L1243-4 sont fixés par la loi ; seule la somme négociée compte.
  const supraLegal = Math.round(((!estCdd && i && i.statut === "resultat" ? Math.max(0, i.montant - (i.legal ?? i.montant)) : 0) + supplement) * 100) / 100;
  const sansChomageCdd = estCdd ? chomageApresCdd(e) : null;
  const chomageComplet = !e.naissance ? null : sansChomageCdd ? { statut: "non-indemnise", motif: sansChomageCdd } : droitsChomage({
    motif: r.motif, naissance: e.naissance, entree: e.entree, finContrat: r.finContrat,
    salaireAnnuel, supraLegal, congesPayes, moisEmploiAnterieur: e.moisEmploiAnterieur,
    coefficientTempsPartiel: tempsPartiel({ ...e, sortie: r.finContrat })?.coefficientChomage ?? 1,
  });
  // Reprise d'emploi (facultative) : { date, salaireAnnuel } ; ignorée si avant la fin du contrat.
  const reprise = e.reprise?.date && e.reprise.date > r.finContrat ? e.reprise : null;
  // L'allocation cesse à l'âge du taux plein automatique (67 ans) : Unédic, fin d'indemnisation à l'âge
  // permettant une retraite à taux plein (au plus tard 67 ans). Vérifié le 12/12/2026.
  const date67 = e.naissance ? dateDepart(e.naissance, [PARAM_RETRAITE.ageTauxPlein.valeur, 0]) : null;
  const chomageBorne = date67 ? arreterALaReprise(chomageComplet, date67, "Allocation arrêtée à 67 ans, âge du taux plein automatique.") : chomageComplet;
  // Avec une reprise : cumul partiel pour les revenus ; la retraite compte le chômage jusqu'à la reprise seulement
  // (le nouvel emploi apporte ses propres trimestres et points).
  let chomage = reprise ? cumulAvecReprise(chomageBorne, reprise, date67) : chomageBorne;
  const chomageRetraite = reprise ? arreterALaReprise(chomageBorne, reprise.date) : chomageBorne;
  // Retraite : seulement si l'utilisateur a rempli la partie retraite (e.retraite).
  // En estimation rapide, l'âge du premier emploi est indispensable (sinon les trimestres valent NaN).
  const retraiteRemplie = e.retraite && !(e.retraite.mode === "rapide" && !(Number(e.retraite.ageDebut) > 0));
  let retraite = retraiteRemplie && e.naissance
    ? estimerRetraite({ ...e.retraite, naissance: e.naissance, finContrat: r.finContrat, salaireAnnuel, reprise }, chomageRetraite)
    : null;
  // Fin de carrière : l'allocation cesse dès que la retraite à taux plein est possible (âge légal et trimestres
  // requis), au plus tard à 67 ans ; si les trimestres manquent à l'âge légal, elle peut être maintenue jusqu'au
  // taux plein (conditions Unédic : indemnisé depuis au moins 1 an, 12 ans d'affiliation, 100 trimestres).
  // Sources : Unédic « J'approche de la retraite », France Travail, Assurance retraite ; vérifié le 12/12/2026.
  if (!reprise && retraite?.statut === "resultat" && chomage?.statut === "indemnise") {
    const gen = generation(e.naissance);
    const dateLegale = gen ? dateDepart(e.naissance, gen.age) : null;
    const eRetraite = { ...e.retraite, naissance: e.naissance, finContrat: r.finContrat, salaireAnnuel, reprise };
    const legal = dateLegale ? { depart: dateLegale, ...trimestresALaDate(eRetraite, chomage, dateLegale) } : null;
    if (legal) {
      const manquants = Math.max(0, legal.requis - legal.trimestres);
      const tauxPlein = [manquants ? ajouterMois(legal.depart, 3 * manquants) : legal.depart, date67].sort()[0];
      let suite = chomage;
      const maintien = manquants > 0 && chomage.fin >= legal.depart && chomage.fin < tauxPlein
        && moisEntiers(chomage.debut, legal.depart) >= 12 && legal.trimestres >= 100
        && (moisEntiers(e.entree, r.finContrat) >= 144 || legal.cotises >= 48);
      if (maintien) {
        const p0 = chomage.periodes.find((x) => /^ARE/.test(x.nature)) ?? chomage.periodes[0];
        const du = ajouterJours(chomage.fin, 1);
        const jours = Math.round((Date.parse(tauxPlein) - Date.parse(du)) / 864e5);
        suite = { ...chomage, periodes: [...chomage.periodes, { nature: "ARE (maintien jusqu'au taux plein)", du, au: ajouterJours(tauxPlein, -1), jours, brut: p0.brut, net: p0.net, mensuelNet: p0.mensuelNet }],
          fin: ajouterJours(tauxPlein, -1), duree: chomage.duree + jours,
          totalNet: Math.round((chomage.totalNet + p0.net * jours) * 100) / 100,
          notes: [...chomage.notes, `Allocation maintenue jusqu'au taux plein (${tauxPlein.split("-").reverse().join("/")}), au-delà des droits initiaux : conditions à confirmer avec France Travail.`] };
      } else if (chomage.fin >= tauxPlein && tauxPlein < date67) {
        suite = arreterALaReprise(chomage, tauxPlein, `Allocation arrêtée le ${tauxPlein.split("-").reverse().join("/")} : vous aurez alors l'âge et les trimestres du taux plein.`);
      }
      // Le chômage couvre l'attente jusqu'au taux plein (maintien, ou droits qui vont au-delà) : ce départ sans décote
      // est ajouté au tableau et proposé par défaut (décision du propriétaire, 13/12/2026 ; mêmes sources que ci-dessus).
      const departTauxPlein = manquants > 0 && (maintien || chomage.fin >= tauxPlein) ? tauxPlein : undefined;
      if (suite !== chomage || departTauxPlein) {
        chomage = suite;
        retraite = estimerRetraite({ ...e.retraite, naissance: e.naissance, finContrat: r.finContrat, salaireAnnuel, reprise, departTauxPlein }, chomage);
      }
    }
  }

  // Net de l'indemnité. En rupture conventionnelle, tout est soumis si une pension de base est déjà possible
  // à la date de rupture (âge légal ou carrière longue estimée).
  let retraitePossible = false;
  if (r.motif === "rupture-conventionnelle" && e.naissance) {
    const gen = generation(e.naissance);
    const departs = retraite?.statut === "resultat" ? retraite.resultats.map((x) => x.depart) : [];
    if (gen) departs.push(dateDepart(e.naissance, gen.age));
    retraitePossible = departs.some((d) => d <= r.finContrat) || !gen;
  }
  // CDD : indemnités imposables et soumises à cotisations dès le premier euro (src/cdd.js) ; net ≈ brut × net/brut.
  const brutCdd = estCdd ? (i && i.statut === "resultat" ? i.montant : 0) + supplement : 0;
  const net = estCdd
    ? { brut: Math.round(brutCdd * 100) / 100, net: Math.round(brutCdd * NET_SUR_BRUT * 100) / 100, imposable: Math.round(brutCdd * NET_SUR_BRUT * 100) / 100, csgCrds: 0, cotisations: Math.round(brutCdd * (1 - NET_SUR_BRUT) * 100) / 100, cdd: true }
    : indemniteNette({
      minimum: i && i.statut === "resultat" ? i.montant : 0, supplement, salaireAnnuel, retraitePossible, date: r.finContrat,
    });
  // Budget 2027 : réforme des exonérations des indemnités de rupture (plafond unique d'un PASS) votée par le Sénat le
  // 09/12/2026, non promulguée au 13/12/2026 ; l'Assemblée avait exclu les licenciements. Sources : Légifiscal
  // (PLF 2027, Sénat, 09/12/2026), Selectra (amendements I-1300 et I-1591), vérifié le 13/12/2026.
  if (!estCdd && r.finContrat >= "2027-01-01" && ((i && i.statut === "resultat" && i.montant > 0) || supplement > 0))
    r.notes.push("Indemnité versée en 2027 : le budget 2027, encore en discussion au Parlement, pourrait réduire la part exonérée d'impôt et de cotisations. Le net affiché suit les règles de 2026.");
  if (retraitePossible) r.notes.push("Vous pourrez déjà percevoir votre retraite à la date de rupture : l'indemnité est imposable et soumise à cotisations dès le premier euro.");
  return { ...r, congesPayes, supplement, supraLegal, chomage, retraite, reprise, salaireAnnuel, indemniteNette: net, retraitePossible };
}

/** Ancien nom, gardé pour les tests : licenciement pour motif personnel ou inaptitude professionnelle. */
export function simulerLicenciement(e) {
  const r = simuler({ ...e, motif: e.inaptitudePro ? "inaptitude-pro" : "personnel" });
  return r.statut === "resultat" ? { ...r, sortie: r.finContrat } : r;
}

// ---------- Frise et comparaison de dates ----------

/** Départ proposé par défaut : taux plein couvert par le chômage s'il existe, sinon âge légal (13/12/2026). */
export function departParDefaut(retraite) {
  if (!retraite || retraite.statut !== "resultat" || !retraite.resultats.length) return null;
  return retraite.resultats.find((x) => x.motif === "taux-plein") ?? retraite.resultats.find((x) => x.motif === "legal") ?? retraite.resultats[0];
}

/** Choisit le départ en retraite correspondant à l'âge demandé ({age, ageMois}), sinon le départ par défaut. */
function departChoisi(retraite, age) {
  if (!retraite || retraite.statut !== "resultat" || !retraite.resultats.length) return null;
  const r = (age && retraite.resultats.find((x) => x.age === age.age && x.ageMois === age.ageMois)) ?? departParDefaut(retraite);
  return { depart: r.depart, pension: retraite.montantsCalcules ? r.netMensuel : 0, libelle: r.libelle, age: r.age, ageMois: r.ageMois };
}

/** Simulation complète + frise pour une date de notification. */
/** Au-delà, la retraite est « lointaine » : pas de projection jusqu'à elle (années). */
export const SEUIL_RETRAITE_LOINTAINE = 10;

export function simulerAvecFrise(e, f = {}) {
  const r = simuler(e);
  if (r.statut !== "resultat") return { statut: r.statut, simulation: r };
  const choisi = departChoisi(r.retraite, f.age);
  // Retraite à plus de 10 ans de la fin du contrat : projeter sans aucun revenu jusque-là n'a pas de sens (« 403 mois
  // sans revenu » à 30 ans). La frise s'arrête alors 12 mois après le chômage, comme sans retraite estimée.
  // Décision du propriétaire du 13/12/2026 (seuil de 10 ans) ; tests/trajectoire.test.js.
  const lointaine = choisi && choisi.depart > ajouterMois(r.finContrat, 12 * SEUIL_RETRAITE_LOINTAINE) ? choisi : null;
  const d = lointaine ? null : choisi;
  const frise = construireFrise(r, e, { ...f, depart: d?.depart, pension: d?.pension });
  return { statut: "resultat", simulation: r, depart: d, retraiteLointaine: lointaine, frise };
}

/**
 * Compare trois dates de fin de contrat : aujourd'hui, la date choisie et la date d'équilibre
 * (date de notification la plus proche pour laquelle l'épargne tient jusqu'à l'horizon).
 * La date d'équilibre n'existe que si le capital est renseigné ; recherche par dichotomie, mois par mois,
 * sur 10 ans au plus.
 */
export function comparerDates(e, f = {}) {
  const aujourdHui = f.aujourdHui ?? new Date().toISOString().slice(0, 10);
  const scenario = (notification) => simulerAvecFrise({ ...e, notification }, { ...f, aujourdHui });
  const resultat = { aujourdHui: { ...scenario(aujourdHui), notification: aujourdHui }, choisie: { ...scenario(e.notification), notification: e.notification }, equilibre: null };
  const tient = (s) => s.statut === "resultat" && s.frise.capital && !s.frise.capital.epuisement;
  if (f.capital && (f.capital.epargne || f.capital.depenses)) {
    if (tient(resultat.aujourdHui)) resultat.equilibre = { ...resultat.aujourdHui, notification: aujourdHui };
    else {
      let bas = 0, haut = 120; // mois après aujourd'hui
      const aMois = (n) => ajouterMois(aujourdHui, n);
      const sHaut = scenario(aMois(haut));
      if (tient(sHaut)) {
        let meilleur = sHaut, date = aMois(haut);
        while (haut - bas > 1) {
          const milieu = Math.floor((bas + haut) / 2);
          const s = scenario(aMois(milieu));
          if (tient(s)) { haut = milieu; meilleur = s; date = aMois(milieu); } else bas = milieu;
        }
        resultat.equilibre = { ...meilleur, notification: date };
      }
    }
  }
  return resultat;
}

// Profils fictifs des pages thématiques (préremplissage du simulateur par ?exemple=<code>).
export { EXEMPLES, entreeExemple } from "./exemples.js";
