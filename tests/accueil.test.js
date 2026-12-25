// Accueil institutionnel (20/12/2026) : les informations écrites en dur dans l'accueil restent synchronisées avec
// leurs sources (date des paramètres, nombre de conventions, deux dernières entrées de l'actualité juridique).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DATE_PARAMETRES, CONVENTIONS } from "../src/moteur.js";

const accueil = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
const actu = readFileSync(new URL("../site/nouvelles-regles.html", import.meta.url), "utf8");
const faq = readFileSync(new URL("../site/faq.html", import.meta.url), "utf8");
const texte = (html) => html.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

test("bandeau : la date écrite en dur est celle des paramètres (lisible sans JavaScript)", () => {
  const [a, m, j] = DATE_PARAMETRES.split("-").map(Number);
  const attendu = `${j === 1 ? "1er" : j} ${MOIS[m - 1]} ${a}`;
  const lu = accueil.match(/<span id="dateBandeau">([^<]*)<\/span>/)[1];
  assert.equal(lu, attendu);
  const aPropos = readFileSync(new URL("../site/a-propos.html", import.meta.url), "utf8");
  assert.equal(aPropos.match(/<span id="dateParam">([^<]*)<\/span>/)[1], attendu, "date à mettre à jour aussi dans site/a-propos.html");
});

test("nombre de conventions : accueil et FAQ égaux au moteur", () => {
  const n = CONVENTIONS.length;
  assert.match(accueil, new RegExp(`<li>${n} conventions collectives`));
  assert.match(faq, new RegExp(`<p>${n}, parmi les plus répandues`));
});

test("actualité : les deux entrées de l'accueil sont les deux premières de la page, titre et statut", () => {
  const articles = [...actu.matchAll(/<article id="([^"]+)">\s*<p class="statut[^"]*">([\s\S]*?)<\/p>\s*<h2>([\s\S]*?)<\/h2>/g)].slice(0, 2);
  const entrees = [...accueil.matchAll(/<a class="entree" href="nouvelles-regles\.html#([^"]+)" data-actu><span class="quand">([\s\S]*?)<\/span><span class="titre">([\s\S]*?)<\/span><\/a>/g)];
  assert.equal(entrees.length, 2);
  entrees.forEach((e, i) => {
    assert.equal(e[1], articles[i][1], "ancre");
    assert.equal(texte(e[2]), texte(articles[i][2]), "statut");
    assert.equal(texte(e[3]), texte(articles[i][3]), "titre");
  });
});
