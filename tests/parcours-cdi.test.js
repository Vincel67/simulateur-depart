// Parcours complets, CDI : toutes les conventions × motifs × profils, réponses variées (voir tests/aide-parcours.js).
import { test } from "node:test";
import { CONVENTIONS } from "../src/moteur.js";
import { PROFILS, RETRAITE, AUJOURDHUI, parcours, verifier } from "./aide-parcours.js";

const MOTIFS = ["personnel", "economique", "economique-csp", "rupture-conventionnelle", "demission", "faute-grave", "inaptitude-pro", "inaptitude-non-pro"];
const conventions = [{ idcc: undefined, nom: "sans convention" }, ...CONVENTIONS];

for (const [n, c] of conventions.entries()) {
  test(`Parcours complets : ${c.idcc ?? "—"} ${c.nom}`, () => {
    for (const motif of MOTIFS) for (const [p, profil] of PROFILS.entries()) {
      // Le profil jeune et les motifs rares une fois sur deux, pour garder des tests rapides.
      if (profil.nom === "jeune" && (n + MOTIFS.indexOf(motif)) % 2) continue;
      const e = { ...profil, idcc: c.idcc, motif, notification: AUJOURDHUI, salaireAnnuel: profil.salaireReference * 12, retraite: RETRAITE };
      const { s } = parcours(e, n + p);
      verifier(s, e, `${c.idcc ?? "sans convention"} ${motif} ${profil.nom}`);
    }
  });
}
