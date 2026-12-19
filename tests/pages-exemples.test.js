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
