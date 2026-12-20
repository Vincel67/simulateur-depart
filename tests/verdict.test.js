// Verdict du budget (audit UX, lot 1, 20/12/2026) : vert, orange (marge faible ou retraite qui ne couvre pas les
// dépenses), rouge (épargne épuisée sur la période affichée). Cas fictifs calculés par le moteur, puis contrôlés à la main.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/moteur.js';

function cas(epargne, depenses, o = {}) {
  const naissance = '1966-05-12';
  const e = {
    naissance, entree: '2004-03-01', notification: '2027-02-15', salaireReference: 3200, motif: 'personnel',
    joursConges: 0, supplementNegocie: 0, reponses: {},
    retraite: { mode: 'rapide', ageDebut: 20, anneesSansActivite: 0, trimestres: 0, points: 0, enfants: 0, beneficiaireEnfants: '' },
  };
  const f = M.simulerAvecFrise(e, { aujourdHui: '2026-12-20', horizonAnnees: 5, capital: { epargne, depenses, depensesRetraite: o.depensesRetraite, rendement: 0 } });
  assert.equal(f.statut, 'resultat');
  const v = M.verdictBudget(f.frise, { depart: f.depart.depart, finContrat: f.simulation.finContrat, naissance, depenses, depensesRetraite: o.depensesRetraite, rendement: 0 });
  return { f, v };
}

test('orange : la retraite ne couvre pas les dépenses, épuisement prolongé au-delà de la frise', () => {
  // Profil de l'audit : retraite ≈ 1 664 €, dépenses 2 300 € → −636 €/mois après le départ (sept. 2029).
  const { f, v } = cas(45000, 2300);
  assert.equal(f.frise.capital.epuisement, null, 'pas épuisée sur la période affichée');
  assert.equal(v.niveau, 'orange');
  assert.equal(v.motif, 'deficit-retraite');
  const der = f.frise.mois.at(-1);
  assert.equal(v.deficitRetraite, Math.round(2300 - der.regulier));
  // À la main : capital final / déficit = nombre de mois après le dernier mois de la frise.
  const n = Math.floor(der.capital / (2300 - der.regulier)) + 1;
  const [a, m] = der.debut.split('-').map(Number);
  const t = a * 12 + (m - 1) + n;
  assert.equal(v.epuisementProjete, `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}-01`);
  assert.equal(v.epuisementProjete, '2035-11-01');
  assert.deepEqual(v.agePrevu, { age: 69, ageMois: 5 });
});

test('vert : épargne large, retraite au-dessus des dépenses', () => {
  const { v } = cas(150000, 1500);
  assert.equal(v.niveau, 'vert');
  assert.equal(v.motif, 'marge');
  assert.ok(v.margeMois >= M.VERDICT.margeMois);
  assert.equal(v.epuisementProjete, null);
});

test('orange : marge faible avant la retraite (moins de 6 mois de dépenses)', () => {
  // Frise construite à la main : point bas de 7 000 € entre la fin du contrat et la retraite, dépenses 1 500 €/mois,
  // retraite (2 000 €) au-dessus des dépenses. 7 000 / 1 500 = 4,67 → 4 mois de marge.
  const l = (debut, capital, regulier) => ({ debut, capital, regulier });
  const frise = { capital: { epuisement: null }, mois: [
    l('2026-12-01', 2000, 1000), l('2027-01-01', 9000, 2500), l('2027-02-01', 8000, 1000), l('2027-03-01', 7000, 0),
    l('2027-04-01', 7500, 2000), l('2027-05-01', 8000, 2000),
  ] };
  const v = M.verdictBudget(frise, { depart: '2027-04-01', finContrat: '2027-01-31', depenses: 1500 });
  assert.equal(v.niveau, 'orange');
  assert.equal(v.motif, 'marge-faible');
  assert.deepEqual(v.pointBas, { montant: 7000, mois: '2027-03-01' }, 'le mois en cours (2 000 €), avant la fin du contrat, est ignoré');
  assert.equal(v.margeMois, 4);
});

test('rouge : épargne épuisée sur la période affichée', () => {
  const { f, v } = cas(5000, 2300);
  assert.equal(v.niveau, 'rouge');
  assert.equal(v.epuisement, f.frise.capital.epuisement);
});

test('rouge après la retraite : manque mensuel de la retraite, pas de somme « avant la retraite »', () => {
  // Épuisée en août 2030, après le départ (sept. 2029) : le verdict donne le manque par mois (dépenses − retraite).
  const { f, v } = cas(5000, 2300);
  assert.equal(v.motif, 'apres-retraite');
  assert.equal(v.manqueAvantRetraite, 0);
  const der = f.frise.mois.at(-1);
  assert.ok(der.debut >= f.depart.depart);
  assert.equal(v.deficitRetraite, Math.round(2300 - der.regulier));
  assert.ok(v.deficitRetraite > 500 && v.deficitRetraite < 800, `≈ 636 € attendus, ${v.deficitRetraite}`);
});

test('rouge avant la retraite : somme manquante = épargne au départ en retraite, en négatif', () => {
  // Sans épargne et 3 000 € de dépenses, l'argent manque dès le chômage : à la main, le manque est l'opposé du
  // capital au départ en retraite (somme des revenus − dépenses jusqu'au départ).
  const { f, v } = cas(0, 3000);
  assert.equal(v.niveau, 'rouge');
  assert.equal(v.motif, 'avant-retraite');
  assert.ok(f.frise.capital.auDepart < 0);
  assert.equal(v.manqueAvantRetraite, -f.frise.capital.auDepart);
});

test('vert « baisse lente » : déficit faible, épuisement après 90 ans', () => {
  // Dépenses de retraite à peine au-dessus de la pension : l'épargne dure au-delà de 90 ans.
  const { f, v } = cas(150000, 1500, { depensesRetraite: 1700 });
  const der = f.frise.mois.at(-1);
  assert.ok(der.regulier < 1700);
  assert.equal(v.niveau, 'vert');
  assert.equal(v.motif, 'baisse-lente');
  assert.ok(v.deficitRetraite > 0);
});

test('sans dépenses : pas de verdict', () => {
  const { f } = cas(45000, 2300);
  assert.equal(M.verdictBudget(f.frise, { depart: f.depart.depart, depenses: 0 }), null);
});
