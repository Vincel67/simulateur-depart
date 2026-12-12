// Recherche d'une convention collective dans la liste de la page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONVENTIONS } from "../src/moteur.js";
import { filtrerConventions, MOTS_CLES } from "../src/conventions-recherche.js";

const idcc = (q) => filtrerConventions(CONVENTIONS, q).map((c) => c.idcc);

test("Recherche vide : toute la liste", () => {
  assert.equal(filtrerConventions(CONVENTIONS, "").length, CONVENTIONS.length);
  assert.equal(filtrerConventions(CONVENTIONS, "   ").length, CONVENTIONS.length);
});

test("« métallurgie », sans accent ni majuscule : une seule convention, 3248", () => {
  assert.deepEqual(idcc("métallurgie"), [3248]);
  assert.deepEqual(idcc("METALLURGIE"), [3248]);
  assert.deepEqual(idcc("metal"), [3248]);
});

test("Noms usuels absents des intitulés officiels : Syntec, HCR, aide à domicile", () => {
  assert.deepEqual(idcc("syntec"), [1486]);
  assert.deepEqual(idcc("HCR"), [1979]);
  assert.deepEqual(idcc("aide à domicile"), [2941]);
});

test("Numéro IDCC : comparé au début du numéro", () => {
  assert.deepEqual(idcc("3248"), [3248]);
  assert.deepEqual(idcc("IDCC 1486"), [1486]);
  assert.ok(idcc("16").includes(16) && !idcc("16").includes(1516));
});

test("Plusieurs mots : tous doivent figurer, dans n'importe quel ordre", () => {
  assert.deepEqual(idcc("ouvriers parisienne bâtiment"), [1740]);
});

test("Aucune correspondance : liste vide", () => {
  assert.deepEqual(idcc("astronautique"), []);
});

test("Chaque convention de la liste a des mots-clés, et aucun mot-clé ne vise une convention absente", () => {
  for (const c of CONVENTIONS) assert.ok(MOTS_CLES[c.idcc], `Mots-clés manquants : ${c.idcc} ${c.nom}`);
  const connus = new Set(CONVENTIONS.map((c) => c.idcc));
  for (const k of Object.keys(MOTS_CLES)) assert.ok(connus.has(Number(k)), `IDCC inconnu : ${k}`);
});
