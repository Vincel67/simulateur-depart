// Recherche d'une convention collective dans la liste (interface seulement, aucun calcul).
// Les noms tirés des règles officielles sont courts (« Bad », « Sedima ») : on leur ajoute
// les mots que les salariés tapent vraiment (intitulé usuel, métiers, sigles).

/** Mots de recherche supplémentaires par IDCC. */
export const MOTS_CLES = {
  16: "transports routiers chauffeur routier logistique déménagement ambulance",
  44: "chimie industries chimiques",
  86: "publicité agence de communication",
  176: "industrie pharmaceutique laboratoire médicament leem",
  275: "transport aérien personnel au sol aéroport",
  292: "plasturgie plastique caoutchouc",
  573: "commerces de gros grossiste négoce",
  675: "habillement prêt-à-porter magasin vêtements succursales",
  787: "expert-comptable expertise comptable commissaire aux comptes cabinet comptable",
  843: "boulangerie pâtisserie artisanale boulanger",
  1043: "gardien concierge employé d'immeuble",
  1090: "automobile garage services de l'automobile carrosserie concession mécanicien",
  1147: "cabinets médicaux secrétaire médicale personnel des cabinets médicaux",
  1266: "restauration collective cantine",
  1351: "prévention sécurité gardiennage agent de sécurité surveillance",
  1404: "sedima sdlm machines agricoles matériel agricole travaux publics manutention motoculture espaces verts",
  1480: "journalisme journaliste presse",
  1483: "habillement textile commerce de détail vêtements",
  1486: "syntec bureaux d'études techniques ingénierie conseil informatique cabinets d'ingénieurs-conseils sociétés de conseil esn ssii",
  1501: "restauration rapide fast-food",
  1505: "commerce de détail fruits et légumes épicerie primeur",
  1516: "organismes de formation formateur",
  1517: "commerce de détail non alimentaire",
  1518: "éducation loisirs animation eclat centre de loisirs",
  1527: "immobilier agence immobilière administrateur de biens syndic",
  1596: "bâtiment btp ouvriers moins de 10 salariés",
  1597: "bâtiment btp ouvriers plus de 10 salariés",
  1606: "bricolage magasin",
  1672: "sociétés d'assurances assurance assureur",
  1702: "travaux publics btp ouvriers",
  1740: "bâtiment btp ouvriers région parisienne île-de-france",
  1979: "hôtels cafés restaurants hcr hôtellerie restauration",
  1996: "pharmacie d'officine pharmacien préparateur",
  2098: "prestataires de services secteur tertiaire centre d'appels",
  2120: "banque banques afb",
  2148: "télécommunications télécoms opérateur",
  2216: "commerce de détail et de gros à prédominance alimentaire grande distribution supermarché hypermarché",
  2264: "hospitalisation privée clinique fhp",
  2511: "sport club sportif",
  2596: "coiffure esthétique coiffeur",
  2609: "bâtiment btp etam employés techniciens agents de maîtrise",
  2614: "travaux publics btp etam",
  2941: "bad aide à domicile accompagnement soins services à domicile",
  3043: "entreprises de propreté nettoyage",
  3127: "services à la personne",
  3239: "particuliers employeurs emploi à domicile assistant maternel salarié du particulier employeur",
  3248: "métallurgie uimm industrie mécanique",
};

/** Minuscules, sans accents ni ponctuation, pour comparer ce que tape l'utilisateur. */
export function normaliser(texte) {
  return String(texte ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Renvoie les conventions dont le nom, les mots-clés ou le numéro IDCC contiennent
 * tous les mots tapés (ordre libre, accents et majuscules ignorés).
 * Un nombre se compare au début du numéro IDCC (« 32 » trouve 3248, pas 1032).
 * Recherche vide : toute la liste.
 */
export function filtrerConventions(conventions, recherche) {
  const mots = normaliser(recherche).split(" ").filter((m) => m && m !== "idcc");
  if (!mots.length) return conventions;
  return conventions.filter((c) => {
    const texte = normaliser(`${c.nom} ${MOTS_CLES[c.idcc] ?? ""}`);
    return mots.every((m) => (/^\d+$/.test(m) ? String(c.idcc).startsWith(m) : texte.includes(m)));
  });
}
