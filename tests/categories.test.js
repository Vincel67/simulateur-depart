// Même question, choix différents entre préavis et indemnité (bibliothèque officielle 4.257.0).
// Ajouté le 13/12/2026 : la catégorie choisie au préavis (« Techniciens ») était transmise à l'indemnité, qui ne la
// reconnaissait pas et retenait 0 € de convention. Banque : CCN art. 26 et 29 (KALIARTI000005779933), formules de la
// bibliothèque officielle ; calcul à la main pour le cas économique ci-dessous.
import { test } from "node:test";
import assert from "node:assert/strict";
import { simuler } from "../src/moteur.js";

// Réponses accumulées comme dans index.html : plusieurs valeurs pour une même clé, une par calcul.
function parcours(e, choisir) {
  const liste = [];
  for (let k = 0; k < 12; k++) {
    const reponses = liste.reduce((o, x) => { const v = o[x.cle]; o[x.cle] = v == null ? x.valeur : [...new Set([].concat(v, x.valeur))]; return o; }, {});
    const r = simuler({ ...e, reponses });
    if (r.statut !== "question") return { r, liste };
    const c = choisir(r.question);
    liste.push({ cle: r.question.cle, valeur: c.valeur, libelle: c.libelle });
  }
  assert.fail("les questions tournent en boucle");
}
const base = { naissance: "1971-08-08", notification: "2026-12-13", salaireReference: 6000, salaireAnnuel: 72000 };
const par = (re) => (q) => q.choix.find((c) => re.test(c.libelle)) ?? q.choix[0];

test("Banque, licenciement économique, technicien entré en 1998 : convention 93 000 €, pas 0 €", () => {
  // Sortie le 13/02/2027 : 6 semestres complets avant 2002 (1/2 mois chacun), 50 après (1/4 de mois) :
  // 6000 × (6 × 0,5 + 50 × 0,25) = 93 000 €, sous le plafond de 18 mois (108 000 €).
  const { r, liste } = parcours({ ...base, idcc: 2120, motif: "economique", entree: "1998-09-01" }, par(/Techniciens/));
  assert.equal(liste.length, 1, "la catégorie n'est demandée qu'une fois");
  assert.equal(Math.round(r.indemnite.conventionnel), 93000);
  assert.equal(r.indemnite.retenu, "conventionnel");
});

test("Commerces de gros : catégories sans correspondance sûre, deux questions et pas de boucle", () => {
  const { r } = parcours({ ...base, idcc: 573, motif: "personnel", entree: "2010-01-01" }, par(/Ouvriers|Autres|Autre motif/));
  assert.equal(r.statut, "resultat");
  assert.ok(r.indemnite.conventionnel > 0);
});

test("Assurances : « Non-cadres » au préavis repris en « Non-cadres (Classes 1 à 4) » à l'indemnité", () => {
  const { r, liste } = parcours({ ...base, idcc: 1672, motif: "personnel", entree: "2010-01-01" }, par(/^Non-cadres$|^1$/));
  assert.equal(r.statut, "resultat");
  assert.equal(liste.filter((x) => x.cle.endsWith("catégorie professionnelle")).length, 1);
});

test("Métallurgie, licenciement économique : la question des absences prolongées n'est pas posée", () => {
  const { r, liste } = parcours({ ...base, idcc: 3248, motif: "economique", naissance: "1968-11-02", entree: "1996-04-01", salaireReference: 4000, salaireAnnuel: 48000 },
    par(/^F, G|^Oui$/));
  assert.equal(r.statut, "resultat");
  assert.ok(!liste.some((x) => /absence/.test(x.cle)), "pas de question sur les absences");
});
