// Parcours complets, variantes : CDD, temps partiel, dispense de préavis, date passée, sans budget, épargne à 0,
// retraite lointaine, reprise d'emploi (voir tests/aide-parcours.js).
import { test } from "node:test";
import { MOTIFS_CDD } from "../src/moteur.js";
import { PROFILS, RETRAITE, AUJOURDHUI, parcours, verifier } from "./aide-parcours.js";

const base = (p) => ({ ...p, notification: AUJOURDHUI, salaireAnnuel: p.salaireReference * 12, retraite: RETRAITE });

test("Parcours complets : CDD, tous motifs et types, avec et sans convention", () => {
  for (const { code } of MOTIFS_CDD) for (const type of ["general", "saisonnier", "usage"]) for (const idcc of [undefined, 1486, 1979]) for (const p of PROFILS) {
    const e = { ...base(p), idcc, motif: code, entree: "2025-06-01", cdd: { type, terme: "2027-03-31" } };
    for (const g of [0, 1]) verifier(parcours(e, g).s, e, `CDD ${code} ${type} ${idcc ?? "—"} ${p.nom}`);
  }
});

test("Parcours complets : temps partiel, dispense de préavis, notification passée, reprise d'emploi", () => {
  for (const p of PROFILS) for (const motif of ["personnel", "rupture-conventionnelle", "demission"]) {
    const variantes = [
      { tempsPartiel: [{ debut: "2022-01-01", quotite: 0.6 }] },
      { tempsPartiel: [{ debut: "2018-01-01", fin: "2020-12-31", quotite: 0.5 }] },
      { dispense: "employeur" },
      { dispense: "salarie", dateDepart: "2026-12-31" },
      { notification: "2026-09-15" },
      { reprise: { date: "2028-01-01", salaireAnnuel: 30000 } },
      { joursConges: 12, supplementNegocie: 15000 },
    ];
    for (const [v, x] of variantes.entries()) {
      const e = { ...base(p), motif, ...x };
      verifier(parcours(e, v).s, e, `${motif} ${p.nom} variante ${v}`);
    }
  }
});

test("Parcours complets : budget absent, épargne à 0, horizons extrêmes", () => {
  for (const p of PROFILS) for (const f of [{ capital: null }, { capital: { epargne: 0, depenses: 3000 } }, { horizonAnnees: 0 }, { horizonAnnees: 15 }]) {
    const e = { ...base(p), motif: "personnel" };
    verifier(parcours(e, 0, f).s, e, `budget ${JSON.stringify(f)} ${p.nom}`);
  }
});
