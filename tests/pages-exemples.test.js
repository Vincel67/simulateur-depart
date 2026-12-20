// Pages thématiques (référencement, lot 3, 19/12/2026) : les chiffres écrits dans la page doivent rester ceux du
// moteur. Si une règle change (veille mensuelle, paramètres 2027), ce test échoue : mettre la page à jour.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../src/moteur.js';
import { CHOMAGE } from '../src/parametres.js';

const lire = (f) => readFileSync(new URL(`../site/${f}`, import.meta.url), 'utf8');
const espaces = (s) => s.replace(/&nbsp;|[\s\u00a0\u202f]+/g, ' ').trim();
const valeurs = (html) => Object.fromEntries([...html.matchAll(/data-v="([^"]+)">([^<]*)</g)].map(([, k, v]) => [k, espaces(v)]));
const euros = (n) => `${espaces(Math.round(n).toLocaleString('fr-FR'))} €`;
const centaine = (n) => euros(Math.round(n / 100) * 100);
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const jour = (iso) => { const [a, m, j] = iso.split('-').map(Number); return `${j === 1 ? '1er' : j} ${MOIS[m - 1]} ${a}`; };
const moisAn = (iso) => { const [a, m] = iso.split('-').map(Number); return `${MOIS[m - 1]} ${a}`; };

test('rupture conventionnelle après 55 ans : chiffres de la page = moteur', () => {
  const { entree, frise } = M.entreeExemple('rupture-55');
  const f = M.simulerAvecFrise(entree, frise);
  assert.equal(f.statut, 'resultat');
  const r = f.simulation, c = r.chomage, p = c.periodes[0];
  assert.equal(c.periodes.length, 1, 'une seule période (pas de dégressivité après 55 ans)');
  // Ancienne règle : durée de droit commun à 57 ans et plus (1095 jours × 0,75).
  const ancienne = CHOMAGE.dureeMaxAvantCoefficient.valeur.at(-1).jours * CHOMAGE.coefficientConjoncture.valeur;
  const attendu = {
    indemnite: euros(r.indemnite.montant),
    chomageMensuel: euros(p.mensuelNet),
    chomageDebut: jour(c.debut),
    chomageFin: jour(c.fin),
    chomageDuree: String(c.duree),
    ecartAncienneRegle: centaine((Math.ceil(ancienne) - c.duree) * p.net),
    moisSansRevenu: String(f.frise.chiffres.moisSansRevenu),
    ageLegal: `${f.depart.age} ans${f.depart.ageMois ? ` et ${f.depart.ageMois} mois` : ''}`,
    dateRetraite: jour(f.depart.depart),
    pension: euros(f.depart.pension),
    epuisement: moisAn(f.frise.capital.epuisement),
    manque: centaine(-f.frise.capital.auDepart),
  };
  assert.deepEqual(valeurs(lire(M.EXEMPLES['rupture-55'].page)), attendu);
});

test('rupture conventionnelle après 55 ans : bouton vers le simulateur prérempli', () => {
  const h = lire('rupture-conventionnelle-apres-55-ans.html');
  assert.match(h, /href="\/\?exemple=rupture-55"/);
  assert.ok(M.EXEMPLES['rupture-55']);
});

// Lot 3, suite (20/12/2026) : licenciement ou rupture conventionnelle à 60 ans (deux profils, même page).
test('licenciement à 60 ans : chiffres de la page = moteur', () => {
  const calc = (code) => { const { entree, frise } = M.entreeExemple(code); const f = M.simulerAvecFrise(entree, frise); assert.equal(f.statut, 'resultat'); return f; };
  const L = calc('licenciement-60'), R = calc('rupture-60');
  const cL = L.simulation.chomage, cR = R.simulation.chomage;
  assert.equal(cL.periodes.length, 1); assert.equal(cR.periodes.length, 1);
  assert.equal(L.depart.depart, R.depart.depart);
  const attendu = {
    Lindemnite: euros(L.simulation.indemnite.montant), Rindemnite: euros(R.simulation.indemnite.montant),
    Lmensuel: euros(cL.periodes[0].mensuelNet), Rmensuel: euros(cR.periodes[0].mensuelNet),
    Lduree: String(cL.duree), Rduree: String(cR.duree),
    LfinChomage: jour(cL.fin), RfinChomage: jour(cR.fin),
    LsansRevenu: String(L.frise.chiffres.moisSansRevenu), RsansRevenu: String(R.frise.chiffres.moisSansRevenu),
    Lreste: centaine(L.frise.capital.auDepart), Rreste: centaine(R.frise.capital.auDepart),
    ecart: centaine((cL.duree - cR.duree) * cL.periodes[0].net),
    ageLegal: `${L.depart.age} ans${L.depart.ageMois ? ` et ${L.depart.ageMois} mois` : ''}`,
    dateRetraite: jour(L.depart.depart),
    pension: euros(L.depart.pension),
  };
  const h = lire('licenciement-a-60-ans.html');
  assert.deepEqual(valeurs(h), attendu);
  assert.match(h, /href="\/\?exemple=licenciement-60"/);
  assert.match(h, /href="\/\?exemple=rupture-60"/);
});

// Durées du chômage après 55 ans : le tableau de la page = src/parametres.js.
test('chômage après 55 ans : durées de la page = paramètres', () => {
  const k = CHOMAGE.coefficientConjoncture.valeur;
  const [d0, d55, d57] = CHOMAGE.dureeMaxAvantCoefficient.valeur.map((x) => Math.ceil(x.jours * k));
  const rc = CHOMAGE.ruptureConventionnelle.valeur;
  const mois = (j) => `${String(Math.round(j / 30.42 * 2) / 2).replace('.', ',')} mois`;
  const [p0, p55] = CHOMAGE.periodeReferenceMois.valeur.map((x) => String(x.mois));
  const attendu = {
    lic0: mois(d0), lic0j: String(d0), rc0: mois(rc.moins55Jours), rc0j: String(rc.moins55Jours),
    lic55: mois(d55), lic55j: String(d55), rc55: mois(rc.plus55Jours), rc55j: String(rc.plus55Jours),
    lic57: mois(d57), lic57j: String(d57), rc57: mois(rc.plus55Jours), rc57j: String(rc.plus55Jours),
    periodeRef55: p55, periodeRef0: p0,
  };
  assert.deepEqual(valeurs(lire('chomage-apres-55-ans.html')), attendu);
});

// Indemnité légale ou conventionnelle : montants de la page = moteur (profil des pages par convention).
test('indemnité légale ou conventionnelle : montants de la page = moteur', async () => {
  const { PAGES_CONVENTIONS, donneesConvention } = await import('../src/pages-conventions.js');
  const d = (idcc) => donneesConvention(PAGES_CONVENTIONS.find((p) => p.idcc === idcc)).indemnite;
  const vingt = (idcc, col) => d(idcc).lignes.find((l) => l.annees === 20).valeurs[col].montant;
  const legal = (a) => d(1979).lignes.find((l) => l.annees === a).valeurs[0].legal;
  const attendu = {
    legal2: euros(legal(2)), legal5: euros(legal(5)), legal10: euros(legal(10)), legal20: euros(legal(20)), legal30: euros(legal(30)),
    c3248: euros(vingt(3248, 1)), c2148: euros(vingt(2148, 0)), c2120: euros(vingt(2120, 1)), c1486: euros(vingt(1486, 1)),
    c1517: euros(vingt(1517, 0)), c1979: euros(vingt(1979, 0)),
  };
  assert.deepEqual(valeurs(lire('indemnite-legale-ou-conventionnelle.html')), attendu);
  assert.equal(d(1979).lignes.find((l) => l.annees === 20).valeurs[0].retenu, 'legal', 'HCR : la loi fait mieux');
});
