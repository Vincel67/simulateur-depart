// Pages par convention collective (référencement, lot 2, 20/12/2026).
// Données seulement : barèmes d'exemple calculés par le moteur (règles officielles du Code du travail numérique),
// formules et articles de référence donnés par la bibliothèque officielle. Aucune règle propre au projet ici.
// Le rendu HTML est dans scripts/pages-conventions.mjs ; tests/pages-conventions.test.js vérifie que les pages
// publiées sont encore celles que le moteur produit (sinon : npm run pages).
import { CONVENTIONS, indemniteLicenciement, preavisLicenciement, ajouterMois } from "./moteur.js";
import modelesSocial from "@socialgouv/modeles-social";

/** Profil des exemples : salaire, âge à la fin du contrat (57 ans), licenciement pour motif personnel. */
export const PROFIL_PAGES = {
  calculeLe: "2026-12-20",
  fin: "2026-12-31",
  naissance: "1969-06-15",
  salaire: 3000,
  motif: "personnel",
  anciennetes: [1, 2, 5, 10, 20, 30],
};

/**
 * Conventions publiées : nom usuel, adresse et intitulé officiel quand la bibliothèque n'en donne pas.
 * Écartées (20/12/2026) : 1404 (Sedima, CDI d'opération non approfondi), 3239 (particuliers employeurs, salaire de
 * référence propre non approfondi), 1480 (journalistes, régime légal ajouté par nos soins, sans formule officielle).
 * 1596 et 1597 (bâtiment, ouvriers, jusqu'à ou plus de 10 salariés) : mêmes résultats, une seule page.
 */
export const PAGES_CONVENTIONS = [
  { idcc: 16, court: "Transports routiers", slug: "transports-routiers" },
  { idcc: 44, court: "Industries chimiques", slug: "chimie" },
  { idcc: 86, court: "Publicité", slug: "publicite" },
  { idcc: 176, court: "Industrie pharmaceutique", slug: "industrie-pharmaceutique", titre: "Convention collective nationale de l'industrie pharmaceutique" },
  { idcc: 275, court: "Transport aérien, personnel au sol", slug: "transport-aerien-personnel-au-sol", titre: "Convention collective nationale du personnel au sol des entreprises de transport aérien" },
  { idcc: 292, court: "Plasturgie", slug: "plasturgie" },
  { idcc: 573, court: "Commerces de gros", slug: "commerces-de-gros" },
  { idcc: 675, court: "Habillement, maisons à succursales", slug: "habillement-succursales", titre: "Convention collective nationale des maisons à succursales de vente au détail d'habillement" },
  { idcc: 787, court: "Experts-comptables", slug: "experts-comptables" },
  { idcc: 843, court: "Boulangerie-pâtisserie", slug: "boulangerie-patisserie" },
  { idcc: 1043, court: "Gardiens et concierges", slug: "gardiens-concierges" },
  { idcc: 1090, court: "Services de l'automobile", slug: "services-automobile" },
  { idcc: 1147, court: "Cabinets médicaux", slug: "cabinets-medicaux" },
  { idcc: 1266, court: "Restauration collective", slug: "restauration-collective" },
  { idcc: 1351, court: "Prévention et sécurité", slug: "prevention-securite" },
  { idcc: 1483, court: "Commerce de détail de l'habillement", slug: "commerce-detail-habillement" },
  // Chargés d'enquête intermittents : salaire de référence propre à leur annexe (la bibliothèque retient 2 fois le
  // salaire saisi), non contrôlé à la main ; catégorie retirée du barème de l'indemnité (20/12/2026).
  { idcc: 1486, court: "Syntec", slug: "syntec", exclure: ["Chargés d'enquête intermittents"], noteExclusion: "Chargés d'enquête intermittents : salaire de référence propre à leur annexe, non présenté ici ; utilisez le simulateur." },
  { idcc: 1501, court: "Restauration rapide", slug: "restauration-rapide", titre: "Convention collective nationale de la restauration rapide" },
  { idcc: 1505, court: "Fruits et légumes, épicerie", slug: "fruits-legumes-epicerie" },
  { idcc: 1516, court: "Organismes de formation", slug: "organismes-de-formation" },
  { idcc: 1517, court: "Commerces de détail non alimentaires", slug: "commerce-detail-non-alimentaire" },
  { idcc: 1518, court: "Animation (ÉCLAT)", slug: "eclat-animation" },
  { idcc: 1527, court: "Immobilier", slug: "immobilier" },
  { idcc: 1597, aussi: 1596, court: "Bâtiment, ouvriers", slug: "batiment-ouvriers", titre: "Conventions collectives nationales des ouvriers du bâtiment (entreprises jusqu'à 10 salariés, IDCC 1596, et de plus de 10 salariés, IDCC 1597)" },
  { idcc: 1606, court: "Bricolage", slug: "bricolage" },
  { idcc: 1672, court: "Sociétés d'assurances", slug: "assurances" },
  { idcc: 1702, court: "Travaux publics, ouvriers", slug: "travaux-publics-ouvriers" },
  { idcc: 1740, court: "Bâtiment, ouvriers de la région parisienne", slug: "batiment-ouvriers-region-parisienne" },
  { idcc: 1979, court: "Hôtels, cafés, restaurants (HCR)", slug: "hcr-hotels-cafes-restaurants" },
  { idcc: 1996, court: "Pharmacie d'officine", slug: "pharmacie-officine" },
  { idcc: 2098, court: "Prestataires de services du tertiaire", slug: "prestataires-services-tertiaire" },
  { idcc: 2120, court: "Banque", slug: "banque" },
  { idcc: 2148, court: "Télécommunications", slug: "telecommunications" },
  { idcc: 2216, court: "Commerce à prédominance alimentaire", slug: "commerce-alimentaire" },
  { idcc: 2264, court: "Hospitalisation privée", slug: "hospitalisation-privee" },
  { idcc: 2511, court: "Sport", slug: "sport" },
  { idcc: 2596, court: "Coiffure", slug: "coiffure" },
  { idcc: 2609, court: "Bâtiment, ETAM", slug: "batiment-etam" },
  { idcc: 2614, court: "Travaux publics, ETAM", slug: "travaux-publics-etam" },
  { idcc: 2941, court: "Aide à domicile (BAD)", slug: "aide-a-domicile-bad" },
  { idcc: 3043, court: "Propreté", slug: "proprete" },
  { idcc: 3127, court: "Services à la personne", slug: "services-a-la-personne" },
  { idcc: 3248, court: "Métallurgie", slug: "metallurgie" },
].map((p) => ({ ...p, fichier: `indemnite-licenciement/${p.slug}-${p.idcc}.html` }));

/** Intitulé officiel (bibliothèque du Code du travail numérique), sans les mentions d'extension. */
function intituleOfficiel(idcc) {
  for (const [cle, regles] of Object.entries(modelesSocial.indemniteLicenciementModeles)) {
    if (cle === "base") continue;
    for (const r of Object.values(regles)) {
      if (r?.cdtn?.idcc === idcc && r.description) return r.description.split(/\.\s+(?:E|É)tendue|\. Mise à jour/)[0].replace(/\.\s*$/, "");
    }
  }
  return null;
}

/** Adresse Légifrance sans identifiant de session (liens anciens de la bibliothèque). */
const lienPropre = (url) => url.replace(/;jsessionid=[^?#]*/, "");

const plusFavorable = (a, b) => (a ?? 0) > (b ?? 0) + 0.5;

/**
 * Parcourt l'arbre des questions d'un calcul officiel pour le profil donné : une branche par choix des questions à
 * liste (catégorie, groupe…), « non » aux questions oui/non (hypothèse affichée sur la page).
 */
function branches(calcul, base, reponses = {}, hypotheses = [], profondeur = 0) {
  const r = calcul({ ...base, reponses });
  if (r.statut !== "question") return [{ reponses, chemin: [], hypotheses, r }];
  if (profondeur > 8) throw new Error(`Trop de questions (IDCC ${base.idcc})`);
  const q = r.question;
  if (q.type === "liste") {
    return q.choix.flatMap((c) => branches(calcul, base, { ...reponses, [q.cle]: c.valeur }, hypotheses, profondeur + 1)
      .map((b) => ({ ...b, chemin: [{ question: q.texte, libelle: c.libelle }, ...b.chemin] })));
  }
  if (q.type === "oui-non") return branches(calcul, base, { ...reponses, [q.cle]: "'Non'" }, [...hypotheses, q.texte], profondeur + 1);
  throw new Error(`Question non prévue (IDCC ${base.idcc}) : ${q.texte}`);
}

/** Libellé d'une branche : les choix faits, sans les tranches d'âge ou d'ancienneté déduites des dates. */
const libelleBranche = (b) => b.chemin.map((c) => c.libelle).join(" · ") || "Tous les salariés";

/**
 * Barème d'une convention pour le profil des pages : une colonne par catégorie, une ligne par ancienneté.
 * Les catégories viennent des questions de la bibliothèque officielle (posées à 20 ans d'ancienneté).
 */
function bareme(calcul, idcc, P, champ) {
  const base = (annees) => ({ idcc, naissance: P.naissance, entree: ajouterMois(P.fin, -12 * annees), sortie: P.fin, notification: P.fin, salaireReference: P.salaire, motif: P.motif });
  const ref = branches(calcul, base(20));
  const hypotheses = [...new Set(ref.flatMap((b) => b.hypotheses))];
  const colonnes = ref.map((b) => ({ libelle: libelleBranche(b), chemin: b.chemin.map((c) => c.libelle), reponses: b.reponses }));
  const lignes = P.anciennetes.map((annees) => ({
    annees,
    valeurs: colonnes.map((c) => {
      // Mêmes réponses de catégorie ; les tranches d'âge ou d'ancienneté se recalculent (questions automatiques).
      const bs = branches(calcul, base(annees), c.reponses);
      return champ(bs[0].r);
    }),
  }));
  return { colonnes, lignes, hypotheses, references: ref[0].r.references ?? [], ref };
}

/** Retire du barème les catégories écartées (première réponse de la branche). */
function sansCategories(b, exclure = []) {
  if (!exclure.length) return b;
  const garder = b.colonnes.map((c) => !exclure.includes(c.chemin[0]));
  const filtre = (t) => t.filter((_, i) => garder[i]);
  return { ...b, colonnes: filtre(b.colonnes), ref: filtre(b.ref), lignes: b.lignes.map((l) => ({ ...l, valeurs: filtre(l.valeurs) })) };
}

const montant = (r) => r.statut === "resultat"
  ? { montant: r.montant, legal: r.legal, conventionnel: r.conventionnel ?? null, retenu: r.retenu }
  : { montant: null, nonDue: r.statut === "non-due" };
const duree = (r) => r.statut === "resultat" ? { duree: r.duree, unite: r.unite, legal: r.legal, conventionnel: r.conventionnel ?? null } : { duree: null };

/** Toutes les données d'une page de convention. */
export function donneesConvention(page, P = PROFIL_PAGES) {
  const conv = CONVENTIONS.find((c) => c.idcc === page.idcc);
  if (!conv) throw new Error(`Convention ${page.idcc} absente des règles officielles`);
  const ind = sansCategories(bareme(indemniteLicenciement, page.idcc, P, montant), page.exclure);
  const pre = bareme(preavisLicenciement, page.idcc, P, duree);
  // Formule officielle à 20 ans, par catégorie (celle du montant retenu : la loi quand elle est plus favorable).
  const formules = ind.ref.map((b) => ({ chemin: b.chemin.map((c) => c.libelle), formule: b.r.formule ?? null, retenu: b.r.retenu }));
  const references = [...ind.references, ...pre.references]
    .filter((x) => x?.url && !/codes\/article_lc/.test(x.url))
    .map((x) => ({ article: x.article, url: lienPropre(x.url) }))
    .filter((x, i, t) => t.findIndex((y) => y.url === x.url) === i);
  // Résumé : à partir de quelle ancienneté la convention dépasse la loi, pour chaque catégorie.
  const resume = ind.colonnes.map((c, i) => {
    // (libellé détaillé : le regroupement des catégories identiques se fait au rendu)
    const mieux = ind.lignes.filter((l) => l.valeurs[i].montant != null && plusFavorable(l.valeurs[i].conventionnel, l.valeurs[i].legal));
    const a20 = ind.lignes.find((l) => l.annees === 20)?.valeurs[i];
    return {
      chemin: c.chemin,
      desAnnees: mieux.length ? mieux[0].annees : null,
      toujours: mieux.length === ind.lignes.filter((l) => l.valeurs[i].montant != null).length,
      ecart20: a20 && a20.conventionnel != null ? Math.round(a20.conventionnel - (a20.legal ?? 0)) : null,
    };
  });
  return {
    ...page,
    nom: conv.nom,
    titre: page.titre ?? intituleOfficiel(page.idcc) ?? `Convention collective ${conv.nom}`,
    profil: P,
    indemnite: { colonnes: ind.colonnes.map((c) => c.chemin), lignes: ind.lignes, hypotheses: ind.hypotheses },
    preavis: { colonnes: pre.colonnes.map((c) => c.chemin), lignes: pre.lignes, hypotheses: pre.hypotheses },
    formules,
    references,
    resume,
  };
}

/** Pour 1596 / 1597 : les deux conventions doivent donner les mêmes montants pour garder une seule page. */
export function memesResultats(a, b, P = PROFIL_PAGES) {
  const d = (idcc) => JSON.stringify(donneesConvention({ idcc }, P).indemnite.lignes) + JSON.stringify(donneesConvention({ idcc }, P).preavis.lignes);
  return d(a) === d(b);
}
