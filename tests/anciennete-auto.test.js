// Questions d'ancienneté du préavis conventionnel : réponse tirée des dates d'entrée et de notification.
// Ajouté le 13/12/2026 (la question était posée alors que les dates étaient saisies). Durées attendues :
// règles @socialgouv/modeles-social 4.257.0 (préavis conventionnel), plancher légal L1234-1.
import { test } from "node:test";
import assert from "node:assert/strict";
import { simuler, CONVENTIONS } from "../src/moteur.js";

const base = { naissance: "1970-05-01", notification: "2026-12-13", salaireReference: 3000, salaireAnnuel: 36000 };
function sansQuestionAnciennete(e) {
  let reponses = {}, r;
  for (let k = 0; k < 12; k++) {
    r = simuler({ ...base, ...e, reponses });
    if (r.statut !== "question") return r;
    assert.ok(!/ancienneté/i.test(r.question.texte), `${e.idcc} ${e.motif} ${e.entree} : « ${r.question.texte} » posée`);
    reponses = { ...reponses, [r.question.cle]: r.question.choix[0]?.valeur ?? "'Non'" };
  }
  return r;
}

const cas = [
  // [idcc, motif, entrée, durée, unité]
  [1596, "personnel", "2026-10-01", 2, "jours"],      // bâtiment ouvriers : jusqu'à 3 mois
  [1596, "personnel", "2026-07-01", 2, "semaines"],   // de 3 à 6 mois
  [1596, "personnel", "2025-06-01", 1, "mois"],       // 6 mois à 2 ans
  [1596, "personnel", "2014-01-01", 2, "mois"],       // plus de 2 ans
  [1596, "demission", "2026-10-01", 2, "jours"],
  [1596, "demission", "2025-01-01", 2, "semaines"],
  [2596, "personnel", "2026-07-01", 1, "semaine"],    // coiffure : 6 mois ou moins
  [1351, "personnel", "2026-12-01", 0, "mois"],       // sécurité : moins de 15 jours
  [1351, "personnel", "2026-11-20", 1, "jour ouvré"], // 15 jours à 1 mois
  [1351, "personnel", "2026-08-01", 7, "jours calendaires"], // plus de 2 mois à 6 mois
];
for (const [idcc, motif, entree, duree, unite] of cas) {
  test(`Préavis ${idcc} (${motif}, entrée ${entree}) : ${duree} ${unite} sans question d'ancienneté`, () => {
    const r = sansQuestionAnciennete({ idcc, motif, entree });
    assert.equal(r.statut, "resultat");
    assert.equal(r.preavis.duree, duree);
    assert.equal(r.preavis.unite, unite);
  });
}

// Au moins 6 mois : en deçà, certaines conventions (3127) n'ont pas de tranche et la question reste posée.
test("Aucune convention ne pose de question d'ancienneté quand les dates sont connues (6 mois et plus)", () => {
  for (const { idcc } of CONVENTIONS) for (const motif of ["personnel", "rupture-conventionnelle", "demission", "economique"])
    for (const entree of ["2026-06-01", "2025-06-01", "2022-03-01", "2014-01-01", "1995-01-01"])
      sansQuestionAnciennete({ idcc, motif, entree });
});
