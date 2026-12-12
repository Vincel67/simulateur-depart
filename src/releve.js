// Lecture du relevé de carrière info-retraite.fr (PDF « Relevé de carrière »).
// Entrée : les lignes de texte du PDF (voir pdf-lignes.js), morceaux séparés par « | ».
// La mise en page peut changer : tout ce qui est lu est affiché et modifiable avant calcul,
// et la saisie manuelle reste toujours possible.

const nombre = (s) => Number(String(s).replace(/\s/g, "").replace(",", "."));
const sansSeparateurs = (l) => l.replace(/\s*\|\s*/g, " ").replace(/\s+/g, " ").trim();
// Régimes calculés par le simulateur : régime général (salariés), salariés agricoles, Agirc-Arrco.
const REGIMES_PRIS_EN_CHARGE = /Assurance retraite|artistes-auteurs|Agirc-Arrco|^MSA/i;
const NATURES_ASSIMILEES = /^(CHÔMAGE|CHOMAGE|MALADIE|MATERNIT|INVALIDIT|SERVICE NATIONAL|ACCIDENT)/i;

/**
 * @param {string[]} lignes
 * @returns {{ok: boolean, erreurs: string[], edition?: string, trimestres?: number, trimestresRequis?: number,
 *   points?: number, annees: {annee: number, trimestres: number, points: number}[], derniereAnnee?: number,
 *   periodesAssimilees: number, regimes: string[], horsPerimetre: string[], trimestresRegimeGeneral?: number,
 *   avertissements: string[]}}
 */
export function lireReleve(lignes) {
  const plates = lignes.map(sansSeparateurs);
  const erreurs = [];
  const r = { annees: [], periodesAssimilees: 0, avertissements: [] };

  if (!plates.some((l) => /Relevé de carrière/i.test(l))) erreurs.push("Ce document ne ressemble pas à un relevé de carrière info-retraite.");

  const edition = plates.map((l) => l.match(/Edit[ée] le (\d{2})\/(\d{2})\/(\d{4})/)).find(Boolean);
  if (edition) r.edition = `${edition[3]}-${edition[2]}-${edition[1]}`;

  const enregistres = plates.map((l) => l.match(/(\d{1,3}) trimestres enregistrés/)).find(Boolean);
  if (enregistres) r.trimestres = Number(enregistres[1]);
  else erreurs.push("Total des trimestres introuvable.");

  const requis = plates.map((l) => l.match(/(\d{3}) trimestres sont requis/)).find(Boolean);
  if (requis) r.trimestresRequis = Number(requis[1]);

  // Points Agirc-Arrco : bloc « Agirc-Arrco | Total des points », nombre sur l'une des lignes suivantes.
  // (Un relevé peut contenir plusieurs blocs « Total des points » : indépendants, CARMF, Ircantec…)
  const iAgirc = plates.findIndex((l) => /Agirc-Arrco Total des points/i.test(l));
  if (iAgirc >= 0) {
    for (const l of plates.slice(iAgirc + 1, iAgirc + 5)) {
      const m = l.match(/(?:^|\s)(\d[\d\s]*(?:,\d+)?)$/);
      if (m) { r.points = nombre(m[1]); break; }
    }
    if (r.points == null) erreurs.push("Total des points Agirc-Arrco illisible.");
  } else {
    r.points = 0;
    r.avertissements.push("Aucun point Agirc-Arrco sur ce relevé.");
  }

  // Régimes présents (blocs « Mes régimes ») et régimes que le simulateur ne sait pas calculer.
  r.regimes = [...new Set(plates.map((l) => l.match(/^(.+?) Total des (?:trimestres|points)/)?.[1]).filter(Boolean))];
  r.horsPerimetre = r.regimes.filter((nom) => !REGIMES_PRIS_EN_CHARGE.test(nom));
  const iRg = plates.findIndex((l) => /Assurance retraite Total des trimestres/i.test(l));
  if (iRg >= 0) {
    for (const l of plates.slice(iRg + 1, iRg + 4)) {
      const m = l.match(/(?:Salarié(?:, Indépendant)?\s*:\s*|^)(\d{1,3})$/);
      if (m) { r.trimestresRegimeGeneral = Number(m[1]); break; }
    }
  }

  // Détail par année : « 1997 | 4 trim. | Agirc-Arrco | 101,23 pts ».
  for (const l of plates) {
    const m = l.match(/^(\d{4}) (\d) trim\./);
    if (!m) continue;
    const pts = l.match(/(\d[\d\s]*(?:,\d+)?) pts/);
    r.annees.push({ annee: Number(m[1]), trimestres: Number(m[2]), points: pts ? nombre(pts[1]) : 0 });
  }
  if (r.annees.length) r.derniereAnnee = Math.max(...r.annees.map((a) => a.annee));
  else erreurs.push("Détail année par année introuvable.");

  r.periodesAssimilees = plates.filter((l) => NATURES_ASSIMILEES.test(l)).length;

  // Contrôle de cohérence : la somme des années doit égaler le total.
  const somme = r.annees.reduce((s, a) => s + a.trimestres, 0);
  if (r.trimestres != null && r.annees.length && somme !== r.trimestres)
    erreurs.push(`Le détail par année (${somme} trimestres) ne correspond pas au total (${r.trimestres}).`);

  if (r.horsPerimetre.length)
    r.avertissements.push(`Régimes non pris en charge par le simulateur : ${r.horsPerimetre.join(", ")}. Les montants de retraite ne seront pas calculés.`);

  r.ok = erreurs.length === 0;
  r.erreurs = erreurs;
  return r;
}

/**
 * Condition de début de carrière pour la retraite anticipée : au moins 5 trimestres (4 si né
 * au dernier trimestre) à la fin de l'année civile des 16, 18, 20 ou 21 ans.
 * @returns {number|null} la plus petite borne atteinte (16, 18, 20 ou 21), ou null
 */
export function borneCarriereLongue(annees, naissance) {
  const anneeNaissance = Number(naissance.slice(0, 4));
  const mois = Number(naissance.slice(5, 7));
  const seuil = mois >= 10 ? 4 : 5;
  for (const borne of [16, 18, 20, 21]) {
    const cumul = annees.filter((a) => a.annee <= anneeNaissance + borne).reduce((s, a) => s + a.trimestres, 0);
    if (cumul >= seuil) return borne;
  }
  return null;
}
