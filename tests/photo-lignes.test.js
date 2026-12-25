// Photo de bulletin : remise en lignes, corrections et filtre de vraisemblance (données fictives).
import { test } from "node:test";
import assert from "node:assert/strict";
import { regrouperMots, controlerSalaireBase, garderPlausible, completer } from "../src/photo-lignes.js";
import { lireBulletin, valeursDuBulletin } from "../src/bulletin.js";

const mot = (texte, x0, y0, l = texte.length * 10) => ({ texte, confiance: 90, x0, y0, x1: x0 + l, y1: y0 + 20 });

test("Mots remis en lignes et en cellules ; milliers détachés recollés", () => {
  assert.deepEqual(regrouperMots([mot("3", 400, 101), mot("450,00", 420, 100), mot("SALAIRE", 0, 100), mot("BRUT", 78, 102), mot("Emploi", 0, 200), mot("Assistant", 400, 200)]),
    ["SALAIRE BRUT | 3 450,00", "Emploi | Assistant"]);
});

test("Photo de biais (pente de 4 %) : les deux bouts d'une ligne restent ensemble", () => {
  const mots = [], segments = [];
  for (let i = 0; i < 12; i++) { mots.push(mot(`Ligne${i}`, 0, 100 + i * 32), mot(`${i}5,00`, 1500, 100 + i * 32 + 60)); segments.push({ x0: 0, y0: 120 + i * 32, x1: 1000, y1: 160 + i * 32 }); }
  assert.deepEqual(regrouperMots(mots, segments), Array.from({ length: 12 }, (_, i) => `Ligne${i} | ${i}5,00`));
});

test("Séparateur décimal perdu : 370000 devient 3700,00 ; un IDCC de 4 chiffres est intact", () => {
  assert.deepEqual(regrouperMots([mot("APEC", 0, 0), mot("370000", 400, 0), mot("1486", 800, 0)]), ["APEC | 3700,00 | 1486"]);
});

test("Salaire de base contrôlé par heures × taux : 151,67 × 21,1000 = 3 200,24 € au lieu de 200 €", () => {
  assert.deepEqual(controlerSalaireBase(["Salaire de base | 151,67 | 21,1000 | 200,00"]), ["Salaire de base | 151,67 | 21,1000 | 3200.24"]);
  const juste = ["Salaire de base | 151,67 | 21,1000 | 3 200,00"];
  assert.deepEqual(controlerSalaireBase(juste), juste);
});

test("Valeurs invraisemblables écartées : champ vide plutôt que montant faux", () => {
  const f = (b) => garderPlausible(b, "2026-12-25");
  assert.equal(f({ salaireBase: 800 }).salaireBase, undefined); // 3 800 € ayant perdu son 3
  assert.equal(f({ salaireBase: 227505 }).salaireBase, undefined);
  assert.equal(f({ dateEntree: "2032-03-15" }).dateEntree, undefined);
  assert.equal(f({ dateEntree: "2012-13-45" }).dateEntree, undefined);
  assert.equal(f({ cpAcquis: 25, cpEnCours: 1250 }).cpAcquis, undefined);
  assert.equal(f({ cpEnCours: 12.5 }).cpEnCours, undefined); // compteur principal manqué
  const periode = { debut: "2026-10-01", fin: "2026-10-31" };
  const b = f({ periode, salaireBase: 3500, brutMois: 3700, brutCumul: 352000, netAvantImpot: 849 });
  assert.equal(b.brutCumul, undefined);
  assert.equal(b.netAvantImpot, undefined);
  assert.equal(valeursDuBulletin(b).salaireAnnuel, 42000); // repli : 12 × 3 500
});

test("Bulletin cohérent : rien n'est écarté", () => {
  const b = lireBulletin(["Période du 01/12/2025 au 31/12/2025", "Date d'entrée | 01/09/2015", "Salaire de base | 151,67 | 21,1000 | 3 200,00", "SALAIRE BRUT | 3 450,00", "NET A PAYER AVANT IMPOT SUR LE REVENU | 2 690,12", "Cumul brut | 41 400,00", "Congés acquis | 25,00", "Congés en cours | 2,08"]);
  assert.deepEqual(garderPlausible(b, "2026-12-25"), b);
});

test("Seconde lecture : complète sans remplacer", () => {
  const r = completer({ dateEntree: "2015-09-01" }, { dateEntree: "2016-09-01", salaireBase: 3200 }, "2026-12-25");
  assert.equal(r.dateEntree, "2015-09-01");
  assert.equal(r.salaireBase, 3200);
});
