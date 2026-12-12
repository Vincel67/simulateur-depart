// Lecture d'un bulletin de paie PDF (texte), sur l'appareil de l'utilisateur.
// Entrée : les lignes du PDF (cellules séparées par « | », voir pdf-lignes.js).
// Les intitulés du bulletin clarifié sont normalisés, mais leur position varie selon le logiciel de paie :
// on cherche donc des intitulés tolérants et la valeur numérique la plus proche. Chaque valeur trouvée doit être
// confirmée par l'utilisateur (affichée dans le formulaire). Aucune donnée d'identité n'est extraite (ni nom,
// ni adresse, ni numéro de sécurité sociale, ni coordonnées bancaires).

const NOMBRE = /^-?\d{1,3}(?:[   ]\d{3})*(?:[.,]\d+)?$|^-?\d+(?:[.,]\d+)?$/;
const DATE = /(\d{2})[-/.](\d{2})[-/.](\d{4})/;

const nombre = (t) => {
  const s = String(t).trim().replace(/[   €]/g, "");
  if (!NOMBRE.test(String(t).trim().replace(/€/g, "").trim())) return null;
  return Number(s.replace(",", "."));
};
const dateIso = (t) => { const m = String(t).match(DATE); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
const sansAccent = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const cellules = (ligne) => ligne.split(" | ").map((c) => c.trim().replace(/\s*:$/, "")).filter((c) => c && c !== ":");
const MOIS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
const dernierJour = (a, m) => new Date(Date.UTC(a, m, 0)).getUTCDate();

/** Valeur numérique qui suit l'intitulé dans la ligne : la première, ou la dernière si `derniere`. */
function apres(cell, i, { derniere = false } = {}) {
  const suite = [];
  for (let k = i + 1; k < cell.length; k++) {
    const n = nombre(cell[k]);
    if (n == null) { if (suite.length) break; else continue; }
    suite.push(n);
  }
  return suite.length ? (derniere ? suite[suite.length - 1] : suite[0]) : null;
}

/**
 * @param {string[]} lignes
 * @returns {object} valeurs trouvées (absentes si non trouvées) et `trouves` (liste des champs lus)
 */
export function lireBulletin(lignes) {
  const r = {};
  let ligneMensuelle = null, conges = false;
  for (const ligne of lignes) {
    const cell = cellules(ligne);
    const texte = sansAccent(ligne);

    if (!r.periode) {
      const m = ligne.match(/(?:du|période du)\s+(\d{2}[-/.]\d{2}[-/.]\d{4})\s+au\s+(\d{2}[-/.]\d{2}[-/.]\d{4})/i);
      if (m) r.periode = { debut: dateIso(m[1]), fin: dateIso(m[2]) };
      // « Période : Novembre 2026 »
      const t = sansAccent(ligne).match(/periode\s*:?\s*\|?\s*(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\s+(\d{4})/);
      if (!r.periode && t) {
        const mm = MOIS.indexOf(t[1]) + 1, a = Number(t[2]), m2 = String(mm).padStart(2, "0");
        r.periode = { debut: `${a}-${m2}-01`, fin: `${a}-${m2}-${dernierJour(a, mm)}` };
      }
    }
    if (!r.convention) {
      const m = ligne.match(/convention collective\s*(?:nationale)?\s*:?\s*\|?\s*([^|]+)/i);
      if (m && m[1].trim().length > 2) r.convention = m[1].trim();
    }
    if (!r.idcc) { const m = ligne.match(/IDCC\s*:?\s*(\d{4})/i); if (m) r.idcc = Number(m[1]); }

    cell.forEach((c, i) => {
      const s = sansAccent(c);
      // Date d'entrée (ou d'ancienneté).
      if (!r.dateEntree && /^(date d'entree|entree le|entree|date d'anciennete|anciennete au)$/.test(s)) {
        const d = cell.slice(i, i + 3).map(dateIso).find(Boolean);
        if (d) r.dateEntree = d;
      }
      // Classification (groupe, classe, coefficient, niveau, position, échelon).
      if (!r.classification && /^(groupe|classe|coefficient|coef\.?|niveau|position|echelon|classification)\b/.test(s) && cell[i + 1]) {
        r.classification = `${c} : ${cell[i + 1]}`;
      }
      if (!r.emploi && /^(emploi|poste|fonction|qualification)$/.test(s) && cell[i + 1]) r.emploi = cell[i + 1];
      // Statut : cadre ou non.
      if (r.cadre == null && /^(statut|statut professionnel|categorie)$/.test(s) && cell[i + 1]) {
        const v = sansAccent(cell[i + 1]);
        if (/cadre/.test(v) && !/non.cadre/.test(v)) r.cadre = true;
        else if (/employe|ouvrier|technicien|agent de maitrise|etam|non.cadre/.test(v)) r.cadre = false;
      }

      // Salaire de base mensuel : montant de la ligne (dernier nombre).
      if (r.salaireBase == null && /^(salaire de base|salaire forfaitaire|salaire mensuel|appointements|traitement de base|salaire etp)\b/.test(s)) {
        const n = apres(cell, i, { derniere: !/etp/.test(s) });
        if (n > 0) r.salaireBase = n;
      }
      // Brut du mois et cumul brut : « Brut » deux fois sur la même ligne = mois puis cumul.
      if (/^(salaire brut|total brut|brut|remuneration brute)$/.test(s)) {
        const n = apres(cell, i);
        if (n > 0) {
          if (r.brutMois == null) r.brutMois = n;
          else if (r.brutCumul == null && n > r.brutMois) r.brutCumul = n;
        }
      }
      if (r.brutCumul == null && /cumul.*brut|brut.*cumul/.test(s)) { const n = apres(cell, i); if (n > 0) r.brutCumul = n; }
      // Net avant impôt.
      if (r.netAvantImpot == null && /net a payer avant impot/.test(s)) { const n = apres(cell, i, { derniere: true }); if (n > 0) r.netAvantImpot = n; }
      // Congés et CET (jours).
      if (r.cpAcquis == null && /^(cp acquis|conges acquis|cp n-1|solde cp n-1)$/.test(s)) r.cpAcquis = apres(cell, i);
      if (r.cpEnCours == null && /^(cp en cours|conges en cours|cp n|cp acquis n)$/.test(s)) r.cpEnCours = apres(cell, i);
      if (r.cpReliquat == null && /^(cp reliquat|reliquat cp|cp reliquat n-2)$/.test(s)) r.cpReliquat = apres(cell, i);
      if (r.cet == null && /^(cet|compte epargne temps|solde cet)$/.test(s)) r.cet = apres(cell, i);
    });

    // Taux de prélèvement à la source : pourcentage sur la ligne d'impôt, sinon colonne « taux » (base, taux, montant).
    if (r.tauxPas == null && /preleve a la source|prelevement a la source/.test(texte) && !/cumul/.test(texte)) {
      const p = ligne.match(/(\d{1,2}(?:[.,]\d{1,2})?)\s*%/);
      const nums = cell.map(nombre).filter((n) => n != null);
      if (p) r.tauxPas = Number(p[1].replace(",", "."));
      else if (nums.length === 3 && nums[1] >= 0 && nums[1] <= 60) r.tauxPas = nums[1];
    }
    // Apprentissage : hors du champ du simulateur.
    if (/\bapprenti/.test(texte)) r.apprenti = true;
    // Cumuls en tableau : ligne « Mensuel » (brut du mois repéré), puis ligne « Annuel » ou « Cumul » au même rang.
    const premier = sansAccent(cell[0] ?? "");
    if (/^(mensuel|mois|periode)$/.test(premier) && r.brutMois != null) {
      const k = cell.findIndex((c) => nombre(c) === r.brutMois);
      if (k > 0) ligneMensuelle = k;
    }
    if (ligneMensuelle && /^(annuel|cumul|cumuls|cumul annuel|annee)$/.test(premier) && r.brutCumul == null) {
      const n = nombre(cell[ligneMensuelle] ?? "");
      if (n > r.brutMois) r.brutCumul = n;
    }
    // Congés en tableau : « Congés N-1 | Congés N » puis « Solde | x | y ».
    if (/conges n-1/.test(texte)) conges = true;
    if (conges && premier === "solde") {
      const nums = cell.slice(1).map(nombre).filter((n) => n != null);
      if (nums.length >= 1 && r.cpAcquis == null) r.cpAcquis = nums[0];
      if (nums.length >= 2 && r.cpEnCours == null) r.cpEnCours = nums[1];
      conges = false;
    }
    // Cadre : contribution APEC ou tranche 2 de retraite complémentaire.
    if (r.cadre == null && /\bapec\b|\bagirc\b(?!-arrco)/.test(texte)) r.cadre = true;
  }
  r.trouves = Object.keys(r).filter((k) => r[k] != null);
  return r;
}

/**
 * Valeurs pour le simulateur, déduites du bulletin.
 * Salaire annuel : cumul brut depuis janvier + salaire de base pour les mois restants de l'année (le cumul d'un
 * bulletin de novembre ne compte que 11 mois). Hypothèse affichée : année civile en cours, et non 12 derniers mois.
 */
export function valeursDuBulletin(b) {
  const v = {};
  const mois = b.periode?.fin ? Number(b.periode.fin.slice(5, 7)) : null;
  const annee = b.periode?.fin ? Number(b.periode.fin.slice(0, 4)) : null;
  if (b.brutCumul && b.salaireBase && mois) {
    // Entrée en cours d'année : cumul sur les mois depuis l'entrée.
    const debut = b.dateEntree && Number(b.dateEntree.slice(0, 4)) === annee ? Number(b.dateEntree.slice(5, 7)) : 1;
    const moisTravailles = mois - debut + 1;
    v.salaireAnnuel = Math.round(debut > 1 ? (b.brutCumul / moisTravailles) * 12 : b.brutCumul + (12 - mois) * b.salaireBase);
  } else if (b.salaireBase) v.salaireAnnuel = Math.round(b.salaireBase * 12);
  if (v.salaireAnnuel) v.salaireMensuel = Math.round(v.salaireAnnuel / 12);
  if (b.netAvantImpot && b.brutMois && v.salaireMensuel) v.netMensuel = Math.round(v.salaireMensuel * (b.netAvantImpot / b.brutMois));
  if (b.tauxPas != null) v.tauxPas = b.tauxPas;
  if (b.dateEntree) v.entree = b.dateEntree;
  const jours = [b.cpAcquis, b.cpEnCours, b.cpReliquat, b.cet].filter((x) => x != null);
  if (jours.length) v.joursConges = Math.round(jours.reduce((a, x) => a + x, 0) * 10) / 10;
  if (b.cadre != null) v.cadre = b.cadre;
  return v;
}

/** Convention collective du bulletin dans la liste du simulateur (numéro IDCC, sinon nom). */
export function conventionDuBulletin(b, conventions) {
  if (b.idcc && conventions.some((c) => c.idcc === b.idcc)) return b.idcc;
  if (!b.convention) return null;
  const cible = sansAccent(b.convention).replace(/[^a-z0-9 ]/g, " ").trim();
  const mots = cible.split(/\s+/).filter((m) => m.length > 3);
  let meilleure = null, score = 0;
  for (const c of conventions) {
    const nom = sansAccent(c.nom);
    const n = mots.filter((m) => nom.includes(m)).length;
    if (n > score) { score = n; meilleure = c.idcc; }
  }
  return score ? meilleure : null;
}
