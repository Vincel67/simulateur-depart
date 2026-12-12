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

  // Détail de la carrière : « 01/01/2013 | 31/12/2013 | 47 512 € | L’Assurance retraite, Agirc-Arrco ».
  // Une ligne sans régime reprend les régimes de la ligne précédente du même employeur.
  r.periodes = [];
  let libelle = "";
  let regimes = "";
  for (const l of plates) {
    const m = l.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2})\/(\d{2})\/(\d{4})(?: (\d[\d\s]*(?:,\d+)?) (€|FRF))?(?: (.+))?$/);
    if (!m) {
      if (!/^(Employeur|DAICRISE|Edit|Relevé|Détail|\d)/.test(l) && l.length > 2) { libelle = l; regimes = ""; }
      continue;
    }
    if (m[9]) regimes = m[9];
    r.periodes.push({
      nature: NATURES_ASSIMILEES.test(libelle) ? libelle.split(/[ ,]/)[0].toUpperCase() : "TRAVAIL",
      debut: `${m[3]}-${m[2]}-${m[1]}`, fin: `${m[6]}-${m[5]}-${m[4]}`,
      revenu: m[7] ? nombre(m[7]) : 0, devise: m[8] ?? null,
      regimeBase: /Assurance retraite|^MSA|, MSA/i.test(regimes),
    });
  }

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

/**
 * Revenus du régime de base par année (en euros ; francs convertis), hors lignes propres à
 * l'Agirc-Arrco, qui répètent souvent les mêmes salaires.
 */
export function revenusParAnnee(periodes, francsParEuro = 6.55957) {
  const parAn = {};
  for (const p of periodes) {
    if (p.nature !== "TRAVAIL" || !p.regimeBase || !p.revenu) continue;
    const an = Number(p.debut.slice(0, 4));
    parAn[an] = (parAn[an] ?? 0) + (p.devise === "FRF" ? p.revenu / francsParEuro : p.revenu);
  }
  return parAn;
}

// Trimestres « réputés cotisés » pour la retraite anticipée carrière longue, par nature de période
// assimilée (sur toute la carrière). Source : Assurance retraite, carrière longue (vérifié le 12/12/2026).
const PLAFONDS_REPUTES_COTISES = { "CHÔMAGE": 4, "CHOMAGE": 4, MALADIE: 4, ACCIDENT: 4, SERVICE: 4, MATERNITÉ: 99, MATERNITE: 99, INVALIDITÉ: 2, INVALIDITE: 2 };

/**
 * Estimation des trimestres cotisés à partir du relevé. Chaque année, les trimestres « payés » par
 * le salaire sont estimés avec un seuil de validation ramené à l'époque (1 803 € en 2026, au prorata
 * du plafond de la Sécurité sociale) ; le reste est attribué à la période assimilée la plus longue
 * de l'année, puis compté comme cotisé dans les limites de la carrière longue.
 * @param {{annee:number, trimestres:number}[]} annees
 * @param {object[]} periodes  lireReleve().periodes
 * @param {Record<number, number>} revenus  revenusParAnnee()
 * @param {Record<number, number>} plafonds  plafonds annuels (francs avant 2002)
 */
export function trimestresCotisesEstimes(annees, periodes, revenus, plafonds, francsParEuro = 6.55957, seuil2026 = 1803, pass2026 = 48060) {
  let cotises = 0;
  const assimilesParNature = {};
  for (const { annee, trimestres } of annees) {
    const plafond = plafonds[annee] ? (annee < 2002 ? plafonds[annee] / francsParEuro : plafonds[annee]) : pass2026;
    const seuil = (seuil2026 * plafond) / pass2026;
    const parSalaire = Math.min(trimestres, Math.floor((revenus[annee] ?? 0) / seuil));
    cotises += parSalaire;
    const reste = trimestres - parSalaire;
    if (!reste) continue;
    // Période assimilée la plus longue de l'année (régime de base).
    let nature = "AUTRE", jours = 0;
    for (const p of periodes) {
      if (p.nature === "TRAVAIL" || !p.regimeBase) continue;
      const d = p.debut > `${annee}-01-01` ? p.debut : `${annee}-01-01`;
      const f = p.fin < `${annee}-12-31` ? p.fin : `${annee}-12-31`;
      const n = (Date.parse(f) - Date.parse(d)) / 864e5 + 1;
      if (n > jours) { jours = n; nature = p.nature; }
    }
    assimilesParNature[nature] = (assimilesParNature[nature] ?? 0) + reste;
  }
  for (const [nature, q] of Object.entries(assimilesParNature)) cotises += Math.min(q, PLAFONDS_REPUTES_COTISES[nature] ?? 0);
  return { cotises, assimilesParNature };
}
