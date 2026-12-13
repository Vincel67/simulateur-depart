// Retraite : régime général et Agirc-Arrco, selon l'âge de départ.
// Paramètres réglementaires : parametres.js (RETRAITE). Estimation en euros d'aujourd'hui,
// sans revalorisation future. Hors V1 : surcote, cumul emploi-retraite, réversion,
// polypensionnés, pénibilité, handicap.
import { RETRAITE as P } from "./parametres.js";
import { ajouterJours, ajouterMois, moisEntiers } from "./dates.js";
import { borneCarriereLongue } from "./releve.js";

const v = (cle) => P[cle].valeur;
const arrondi = (n) => Math.round(n * 100) / 100;
const annee = (iso) => Number(iso.slice(0, 4));
const joursEntre = (a, b) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5));
const pad = (n) => String(n).padStart(2, "0");

/** Âge légal et trimestres requis pour une date de naissance. */
export function generation(naissance) {
  const g = v("generations").filter((x) => naissance >= x.nesDepuis).pop();
  if (!g) return null;
  return { age: g.age, trimestres: g.trimestres };
}

/** Premier jour du mois qui suit la date où l'âge (ans, mois) est atteint. */
export function dateDepart(naissance, [ans, mois]) {
  const atteint = ajouterMois(naissance, ans * 12 + mois);
  const [a, m] = atteint.split("-").map(Number);
  // Né le 1er du mois : départ possible dès ce jour-là.
  if (naissance.endsWith("-01")) return atteint;
  return m === 12 ? `${a + 1}-01-01` : `${a}-${pad(m + 1)}-01`;
}

/** Points Agirc-Arrco acquis sur une année pleine pour un salaire brut annuel (PASS : dernier connu par défaut). */
export function pointsAnnuels(salaireAnnuel, pass = v("pass")) {
  const t = v("tauxAcquisition");
  const t1 = Math.min(salaireAnnuel, pass);
  const t2 = Math.max(0, Math.min(salaireAnnuel, 8 * pass) - pass);
  return (t1 * t.t1 + t2 * t.t2) / v("prixAchatPoint");
}

/** Coefficient de minoration Agirc-Arrco pour un nombre de trimestres d'anticipation. */
function minoration(trimestres) {
  const table = v("minorationAgircArrco");
  if (trimestres <= 0) return 1;
  const ans = Math.min(trimestres / 4, table.length - 1);
  const i = Math.floor(ans);
  const f = ans - i;
  return i + 1 < table.length ? table[i] + (table[i + 1] - table[i]) * f : table[i];
}

/** Nombre d'années retenues pour le salaire annuel moyen (25 ; 24 ou 23 pour le parent qui a les trimestres pour enfants). */
export function anneesRetenues(e) {
  if (!e.enfants || !["tous", "partiel"].includes(e.beneficiaireEnfants)) return 25;
  return e.enfants >= 2 ? 23 : 24;
}

/**
 * Salaire annuel moyen à partir des revenus du relevé (euros par année) et du salaire futur
 * jusqu'à la fin du contrat : chaque année plafonnée au plafond de l'époque, revalorisée par le
 * coefficient officiel, puis moyenne des meilleures années.
 */
export function salaireAnnuelMoyen(revenus, e, aujourdHui) {
  const coefs = v("coefficientsSalaires");
  const plafonds = v("plafondsAnnuels");
  const fpe = v("francsParEuro");
  const pass = v("pass");
  const lignes = [];
  for (const [an, revenu] of Object.entries(revenus)) {
    const a = Number(an);
    if (!coefs[a] || !plafonds[a]) continue;
    const plafond = a < 2002 ? plafonds[a] / fpe : plafonds[a];
    lignes.push(Math.min(revenu, plafond) * coefs[a]);
  }
  // Années à venir jusqu'à la fin du contrat (euros d'aujourd'hui, plafond actuel).
  const depuis = (e.anneeReleve ?? annee(aujourdHui) - 1) + 1;
  if (e.finContrat && e.salaireAnnuel) {
    for (let a = depuis; a <= annee(e.finContrat); a++) {
      const debut = `${a}-01-01`;
      const fin = a === annee(e.finContrat) ? ajouterJours(e.finContrat, 1) : `${a + 1}-01-01`;
      lignes.push(Math.min(e.salaireAnnuel * joursEntre(debut, fin) / 365, pass));
    }
  }
  // Reprise d'emploi : années de salaire jusqu'à l'âge du taux plein au plus (estimation).
  if (e.reprise?.date && e.reprise.salaireAnnuel) {
    const finReprise = annee(ajouterMois(e.naissance, v("ageTauxPlein") * 12));
    for (let a = annee(e.reprise.date); a <= finReprise; a++) {
      const debut = a === annee(e.reprise.date) ? e.reprise.date : `${a}-01-01`;
      lignes.push(Math.min(e.reprise.salaireAnnuel * joursEntre(debut, `${a + 1}-01-01`) / 365, pass));
    }
  }
  const n = anneesRetenues(e);
  const meilleures = lignes.sort((x, y) => y - x).slice(0, n);
  return { sam: meilleures.length ? meilleures.reduce((s, x) => s + x, 0) / meilleures.length : 0, annees: Math.min(n, lignes.length), retenues: n };
}

/**
 * Situation au 31/12 de l'année précédente, selon le mode.
 * @returns {{trimestres, cotises, points, sam, fiabilite, hypotheses: string[]}}
 */
export function situationDeDepart(e, aujourdHui) {
  const y = annee(aujourdHui);
  const hyp = v("hypothesesRapide");
  const hypotheses = [];
  if (e.mode === "releve") {
    let sam = e.sam;
    let fiabilite = e.sam ? "bonne" : "moyenne";
    if (!sam && e.revenusAnnuels) {
      const calc = salaireAnnuelMoyen(e.revenusAnnuels, e, aujourdHui);
      sam = calc.sam;
      fiabilite = "bonne";
      hypotheses.push(`Salaire annuel moyen calculé sur vos ${calc.annees} meilleures années (revenus du relevé plafonnés et revalorisés, puis salaire actuel jusqu'à la fin du contrat).`);
    }
    if (!sam) {
      sam = Math.min(hyp.samSalaire * e.salaireAnnuel, hyp.samPass * v("pass"));
      hypotheses.push("Salaire annuel moyen estimé à partir du salaire actuel.");
    }

    return {
      trimestres: e.trimestres, cotises: e.trimestresCotises ?? e.trimestres, points: e.points, sam,
      fiabilite, hypotheses,
    };
  }
  // Mode rapide : activité continue depuis l'âge du premier emploi, moins les années sans activité.
  const debut = annee(e.naissance) + e.ageDebut;
  const annees = Math.max(0, y - debut - (e.anneesSansActivite ?? 0));
  const trimestres = 4 * annees;
  hypotheses.push(
    "Trimestres estimés : 4 par année depuis le premier emploi, moins les années sans activité.",
    "Salaire annuel moyen estimé à 90 % du salaire actuel, dans la limite de 95 % du plafond de la Sécurité sociale.",
    "Points Agirc-Arrco passés estimés à 60 % du rythme actuel d'acquisition.",
  );
  return {
    trimestres, cotises: trimestres,
    points: Math.round(annees * pointsAnnuels(e.salaireAnnuel) * hyp.pointsPasses),
    sam: Math.min(hyp.samSalaire * e.salaireAnnuel, hyp.samPass * v("pass")),
    fiabilite: "faible", hypotheses,
  };
}

/**
 * Trimestres et points acquis entre le 1er janvier de l'année en cours et une date de départ,
 * année civile par année civile (4 trimestres par an au plus).
 */
function acquisitions(e, chomage, depart, aujourdHui, situation) {
  // Le relevé est arrêté au 31/12 de sa dernière année ; sinon, au 31/12 de l'an dernier.
  const debutAnnee = `${(e.anneeReleve ?? annee(aujourdHui) - 1) + 1}-01-01`;
  const parAn = {};
  const ajout = (a, cle, n) => { parAn[a] ??= { salaire: 0, chomage: 0, nonIndemnise: 0 }; parAn[a][cle] += n; };
  const repartir = (du, au, cle, parJour) => {
    // Les années antérieures sont déjà dans la situation au 31/12 de l'année précédente.
    for (let d = du < debutAnnee ? debutAnnee : du; d < au && d < depart; d = ajouterJours(d, 1)) ajout(annee(d), cle, parJour);
  };
  // Salaire jusqu'à la fin du contrat (indemnité compensatrice incluse dans l'année de départ).
  repartir(debutAnnee, ajouterJours(e.finContrat, 1), "salaire", e.salaireAnnuel / 365);
  // Chômage indemnisé, puis non indemnisé.
  let finIndemnisation = ajouterJours(e.finContrat, 1);
  let joursIndemnises = 0;
  if (chomage && chomage.statut === "indemnise") {
    finIndemnisation = ajouterJours(chomage.fin, 1);
    repartir(chomage.debut, finIndemnisation, "chomage", 1);
    joursIndemnises = joursEntre(chomage.debut, finIndemnisation < depart ? finIndemnisation : depart);
  }
  const ni = v("chomageNonIndemnise");
  const age = Math.floor(moisEntiers(e.naissance, finIndemnisation) / 12);
  // La limite de 5 ans ne vaut qu'après une période indemnisée.
  const indemnise = chomage && chomage.statut === "indemnise";
  const senior = indemnise && age >= ni.ageSenior && situation.cotises >= ni.cotisesSenior;
  const maxNi = (senior ? ni.trimestresSenior : ni.trimestres) * v("joursParTrimestreChomage");
  // Reprise d'emploi : salaire de la reprise jusqu'au départ ; le chômage non indemnisé s'arrête.
  const reprise = e.reprise?.date ? e.reprise : null;
  const finNi = ajouterJours(finIndemnisation, maxNi);
  repartir(finIndemnisation, reprise && reprise.date < finNi ? reprise.date : finNi, "nonIndemnise", 1);
  if (reprise) repartir(reprise.date, depart, "salaire", reprise.salaireAnnuel / 365);

  let trimestres = 0;
  let cotises = 0;
  let chomageCotises = 0;
  for (const a of Object.values(parAn)) {
    const qSal = Math.min(4, Math.floor(a.salaire / v("salaireTrimestre")));
    const qCho = Math.floor((a.chomage + a.nonIndemnise) / v("joursParTrimestreChomage"));
    const qChoIndemnise = Math.floor(a.chomage / v("joursParTrimestreChomage"));
    const total = Math.min(4, qSal + qCho);
    trimestres += total;
    cotises += qSal;
    chomageCotises += Math.min(qChoIndemnise, total - qSal);
  }
  // Points : salaire jusqu'à la fin du contrat, puis chômage indemnisé au même rythme (approximation).
  const pts = pointsAnnuels(e.salaireAnnuel);
  const joursSalaire = joursEntre(debutAnnee, (e.finContrat < depart ? ajouterJours(e.finContrat, 1) : depart));
  let points = (pts * (joursSalaire + joursIndemnises)) / 365;
  if (reprise && reprise.date < depart) points += (pointsAnnuels(reprise.salaireAnnuel) * joursEntre(reprise.date, depart)) / 365;
  return { trimestres, cotises, chomageCotises, points, seniorNonIndemnise: senior };
}

/** Âge de départ anticipé pour carrière longue, ou null. */
function carriereLongue(e, gen) {
  const cl = v("carriereLongue");
  const g = annee(e.naissance);
  if (g < cl.depuisGeneration) return null;
  // Avec le relevé : condition exacte (trimestres année par année) ; sinon, âge du premier emploi.
  const borneReleve = e.anneesReleve?.length ? borneCarriereLongue(e.anneesReleve, e.naissance) : undefined;
  if (borneReleve === null) return null;
  const borne = borneReleve
    ? cl.bornes.find((b) => b.debutAvant === borneReleve)
    : e.ageDebut != null ? cl.bornes.find((b) => e.ageDebut < b.debutAvant) : null;
  if (!borne) return null;
  return { debutAvant: borne.debutAvant, age: borne.ageParGeneration?.[g] ?? borne.age };
}

/**
 * Pension à une date de départ donnée.
 */
function pensionA(depart, e, situation, chomage, gen, aujourdHui, motifDepart) {
  const acq = acquisitions(e, chomage, depart, aujourdHui, situation);
  const enfants = e.enfants ?? 0;
  const parEnfant = v("trimestresParEnfant")[e.beneficiaireEnfants] ?? 0;
  const trimEnfants = enfants * parEnfant;
  const trimestres = situation.trimestres + acq.trimestres + trimEnfants;

  // Carrière longue : durée cotisée (chômage indemnisé et enfants dans leurs limites).
  const cl = v("carriereLongue");
  const cotises = situation.cotises + acq.cotises
    + Math.min(Math.max(0, cl.chomageCotiseMax - (e.chomageCotisesPasses ?? 0)), acq.chomageCotises)
    + Math.min(cl.enfantsCotisesMax, trimEnfants);
  const carriereLongueOk = motifDepart === "carriere-longue" && cotises >= gen.trimestres;

  const date67 = ajouterMois(e.naissance, v("ageTauxPlein") * 12);
  const vers67 = depart >= date67 ? 0 : Math.ceil(moisEntiers(depart, date67) / 3);
  const manquants = Math.max(0, gen.trimestres - trimestres);
  const qDecote = carriereLongueOk ? 0 : Math.min(manquants, vers67, v("decoteMaxTrimestres"));
  const taux = v("tauxPlein") - v("decoteParTrimestre") * qDecote;
  const prorata = Math.min(1, trimestres / gen.trimestres);
  const m = v("majorationTroisEnfants");
  const troisEnfants = enfants >= 3;

  // Surcote : trimestres travaillés (reprise d'emploi) après l'âge légal, au-delà de la durée requise.
  let qSurcote = 0;
  if (e.reprise?.date && qDecote === 0 && trimestres > gen.trimestres) {
    const debut = [dateDepart(e.naissance, gen.age), e.reprise.date].sort()[1];
    if (debut < depart) qSurcote = Math.min(trimestres - gen.trimestres, Math.floor(moisEntiers(debut, depart) / 3));
  }
  let base = Math.min(situation.sam * taux * prorata, v("pass") * v("tauxPlein")) * (1 + v("surcoteParTrimestre") * qSurcote);
  if (troisEnfants) base *= 1 + m.taux;

  const points = situation.points + acq.points;
  const coef = carriereLongueOk ? 1 : minoration(Math.min(vers67, manquants));
  let complementaire = points * v("valeurPoint") * coef;
  if (troisEnfants) complementaire += Math.min(complementaire * m.taux, m.plafondAgircArrco);

  const prl = v("prelevements");
  const brutAnnuel = base + complementaire;
  const netAnnuel = base * (1 - prl.base) + complementaire * (1 - prl.complementaire);
  return {
    depart, age: Math.floor(moisEntiers(e.naissance, depart) / 12), ageMois: moisEntiers(e.naissance, depart) % 12,
    trimestres, trimestresRequis: gen.trimestres, trimestresEnfants: trimEnfants, cotises,
    decote: qDecote, surcote: qSurcote, tauxPlein: qDecote === 0, carriereLongue: carriereLongueOk,
    points: Math.round(points), coefficientAgircArrco: arrondi(coef),
    baseMensuelle: arrondi(base / 12), complementaireMensuelle: arrondi(complementaire / 12),
    brutMensuel: arrondi(brutAnnuel / 12), netMensuel: arrondi(netAnnuel / 12),
  };
}

/**
 * Estimation de la retraite pour plusieurs âges de départ.
 *
 * @param {object} e
 * @param {"rapide"|"releve"} e.mode
 * @param {string} e.naissance, e.finContrat  Dates ISO
 * @param {number} e.salaireAnnuel  Salaire brut annuel actuel
 * @param {number} [e.ageDebut]  Âge du premier emploi (mode rapide et carrière longue)
 * @param {number} [e.anneesSansActivite]  Mode rapide
 * @param {number} [e.trimestres], [e.trimestresCotises], [e.points], [e.sam]  Mode relevé (au 31/12 de l'année précédente)
 * @param {number} [e.enfants]  Nombre d'enfants
 * @param {"tous"|"partiel"|"non"} [e.beneficiaireEnfants]  Trimestres pour enfants
 * @param {object} [chomage]  Résultat de droitsChomage
 * @param {string} [aujourdHui]  Date ISO du jour (pour les tests)
 */
export function estimerRetraite(e, chomage = null, aujourdHui = new Date().toISOString().slice(0, 10)) {
  const gen = generation(e.naissance);
  if (!gen) return { statut: "hors-champ", motif: "Génération née avant septembre 1961 : non couverte par le simulateur." };
  const situation = situationDeDepart(e, aujourdHui);

  const departs = [];
  const cl = carriereLongue(e, gen);
  if (cl) departs.push({ age: cl.age, motif: "carriere-longue", libelle: `Carrière longue (début avant ${cl.debutAvant} ans)` });
  departs.push({ age: gen.age, motif: "legal", libelle: "Âge légal" });
  for (let a = gen.age[0] + 1; a <= v("ageTauxPlein") + 2; a++) {
    departs.push({ age: [a, 0], motif: "choisi", libelle: a === v("ageTauxPlein") ? "Taux plein automatique" : `${a} ans` });
  }

  let resultats = departs
    .map((d) => ({ ...d, ...pensionA(dateDepart(e.naissance, d.age), e, situation, chomage, gen, aujourdHui, d.motif) }));
  // Départ au taux plein couvert par le chômage (date fournie par simuler(), src/moteur.js) : ajouté s'il ne
  // coïncide avec aucune ligne, pour être proposé par défaut plutôt qu'un départ avec décote (décision du 13/12/2026).
  if (e.departTauxPlein && !resultats.some((r) => r.depart === e.departTauxPlein)) {
    resultats.push({ motif: "taux-plein", libelle: "Taux plein", ...pensionA(e.departTauxPlein, e, situation, chomage, gen, aujourdHui, "taux-plein") });
    resultats.sort((a, b) => (a.depart < b.depart ? -1 : a.depart > b.depart ? 1 : 0));
  } else if (e.departTauxPlein) {
    const r = resultats.find((x) => x.depart === e.departTauxPlein);
    if (r.motif === "choisi") Object.assign(r, { motif: "taux-plein", libelle: r.age >= v("ageTauxPlein") ? r.libelle : "Taux plein" });
  }
  resultats = resultats
    .filter((r) => r.motif !== "carriere-longue" || r.carriereLongue)
    .filter((r) => r.depart >= aujourdHui);

  const notes = [...situation.hypotheses];
  if (cl && !resultats.some((r) => r.motif === "carriere-longue"))
    notes.push(`Carrière longue possible en principe (début avant ${cl.debutAvant} ans), mais la durée cotisée requise n'est pas atteinte dans cette simulation.`);
  if (cl && !e.anneesReleve?.length) notes.push("Carrière longue estimée à partir de l'âge du premier emploi : à vérifier sur info-retraite.fr.");
  if (cl && !e.trimestresCotises) notes.push("Carrière longue : trimestres cotisés supposés égaux aux trimestres validés ; vérifiez-les sur votre relevé.");
  if (e.reprise?.date) notes.push(`Reprise d'emploi supposée le ${e.reprise.date.split("-").reverse().join("/")} et poursuivie jusqu'au départ en retraite.`);
  else notes.push("Hypothèse : aucune reprise d'emploi après la fin du contrat. Retravailler, même quelques années, augmente les trimestres et la pension.");
  notes.push("Montants en euros d'aujourd'hui, sans revalorisation future ni surcote.");

  const horsPerimetre = e.horsPerimetre ?? [];
  if (horsPerimetre.length)
    notes.unshift(`Carrière en partie dans des régimes non pris en charge (${horsPerimetre.join(", ")}) : seuls les trimestres, l'âge de départ et la décote sont indiqués ; les montants ne sont pas calculés.`);
  return {
    statut: "resultat", generation: gen, fiabilite: horsPerimetre.length ? "hors-perimetre" : situation.fiabilite,
    montantsCalcules: horsPerimetre.length === 0,
    situation: { trimestres: situation.trimestres, cotises: situation.cotises, points: situation.points, sam: Math.round(situation.sam), anneesSam: anneesRetenues(e) },
    resultats, notes,
  };
}

/** Trimestres validés à une date donnée (pour savoir si le taux plein est atteint à l'âge légal). */
export function trimestresALaDate(e, chomage, date, aujourdHui = new Date().toISOString().slice(0, 10)) {
  const gen = generation(e.naissance);
  const situation = situationDeDepart(e, aujourdHui);
  const acq = acquisitions(e, chomage, date, aujourdHui, situation);
  const enfants = (e.enfants ?? 0) * (v("trimestresParEnfant")[e.beneficiaireEnfants] ?? 0);
  return { trimestres: situation.trimestres + acq.trimestres + enfants, requis: gen?.trimestres, cotises: situation.cotises };
}
