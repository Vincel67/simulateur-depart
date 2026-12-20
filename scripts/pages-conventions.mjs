// Génère les pages « indemnité de licenciement » par convention collective (référencement, lot 2, 20/12/2026)
// et la page d'index, à partir du moteur (src/pages-conventions.js). Lancer : npm run pages.
// tests/pages-conventions.test.js vérifie que les fichiers publiés sont identiques à ce que produit ce script.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PAGES_CONVENTIONS, PROFIL_PAGES, donneesConvention } from "../src/pages-conventions.js";
import { MOTS_CLES, normaliser } from "../src/conventions-recherche.js";

const DOMAINE = "https://maitrisersondepart.fr/";
export const INDEX = "indemnite-licenciement-convention-collective.html";
const RACINE = new URL("../site/", import.meta.url);
const VERSION_REGLES = JSON.parse(readFileSync(new URL("../node_modules/@socialgouv/modeles-social/package.json", import.meta.url), "utf8")).version;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const nb = (n) => Math.round(n).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, "&nbsp;");
const euros = (n) => `${nb(n)}&nbsp;€`;
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const dateLongue = (iso) => { const [a, m, j] = iso.split("-").map(Number); return `${j === 1 ? "1<sup>er</sup>" : j}&nbsp;${MOIS[m - 1]} ${a}`; };
const ans = (n) => `${n}&nbsp;an${n > 1 ? "s" : ""}`;
const P = PROFIL_PAGES;
const ageFin = Number(P.fin.slice(0, 4)) - Number(P.naissance.slice(0, 4)) - (P.fin.slice(5) < P.naissance.slice(5) ? 1 : 0);

// ---------- Regroupement des catégories aux résultats identiques ----------

function libelleGroupe(colonnes, indices) {
  if (indices.length === colonnes.length) return "Tous les salariés";
  const parTete = new Map();
  for (const i of indices) {
    const [tete = "Tous les salariés", ...reste] = colonnes[i];
    if (!parTete.has(tete)) parTete.set(tete, []);
    parTete.get(tete).push(reste.join(" · "));
  }
  return [...parTete].map(([tete, sous]) => {
    const total = colonnes.filter((c) => (c[0] ?? "Tous les salariés") === tete).length;
    return sous.length === total || sous.every((s) => !s) ? tete : `${tete} (${sous.join(", ")})`;
  }).join(" ; ");
}

/** Colonnes dont toutes les valeurs sont identiques : une seule, au libellé regroupé. */
function regrouper(colonnes, lignes, cle) {
  const groupes = [];
  colonnes.forEach((_, i) => {
    const sig = JSON.stringify(lignes.map((l) => cle(l.valeurs[i])));
    const g = groupes.find((x) => x.sig === sig);
    if (g) g.indices.push(i); else groupes.push({ sig, indices: [i] });
  });
  return groupes.map((g) => ({ indices: g.indices, libelle: libelleGroupe(colonnes, g.indices) }));
}

// ---------- Morceaux de page ----------

const mieux = (v) => v.conventionnel != null && v.conventionnel > 0 && v.conventionnel > (v.legal ?? 0) + 0.5;

function tableIndemnite(d) {
  const { colonnes, lignes } = d.indemnite;
  const groupes = regrouper(colonnes, lignes, (v) => Math.round(v.montant ?? -1));
  const seul = groupes.length === 1;
  const tete = seul
    ? `<th>Ancienneté</th><th class="n">Loi</th><th class="n">Convention</th><th class="n">Montant dû</th>`
    : `<th>Ancienneté</th><th class="n">Loi</th>${groupes.map((g) => `<th class="n">${esc(g.libelle)}</th>`).join("")}`;
  const corps = lignes.map((l) => {
    const legal = l.valeurs[0].legal;
    if (seul) {
      const v = l.valeurs[0];
      const conv = v.conventionnel != null && v.conventionnel > 0 ? euros(v.conventionnel) : "—";
      return `<tr><td>${ans(l.annees)}</td><td class="n">${euros(legal)}</td><td class="n">${conv}</td><td class="n">${mieux(v) ? `<b>${euros(v.montant)}</b>` : euros(v.montant)}</td></tr>`;
    }
    return `<tr><td>${ans(l.annees)}</td><td class="n">${euros(legal)}</td>${groupes.map((g) => {
      const v = l.valeurs[g.indices[0]];
      return `<td class="n">${v.montant == null ? "—" : mieux(v) ? `<b>${euros(v.montant)}</b>` : euros(v.montant)}</td>`;
    }).join("")}</tr>`;
  }).join("\n      ");
  const glisser = groupes.length >= 3 ? `<p class="glisser doux">Faites glisser le tableau pour voir toutes les catégories ›</p>\n    ` : "";
  return { groupes, html: `${glisser}<div class="defile"><table>\n      <tr>${tete}</tr>\n      ${corps}\n    </table></div>` };
}

function tablePreavis(d) {
  const { colonnes, lignes } = d.preavis;
  const texte = (v) => (v.duree == null ? "—" : `${String(v.duree).replace(".", ",")}&nbsp;${esc(v.unite)}`);
  const groupes = regrouper(colonnes, lignes, texte);
  // Anciennetés montrées : celles où au moins une durée change par rapport à l'ancienneté précédente.
  const gardees = lignes.filter((l, k) => k === 0 || groupes.some((g) => texte(l.valeurs[g.indices[0]]) !== texte(lignes[k - 1].valeurs[g.indices[0]])));
  const tete = `<th>Catégorie</th>${gardees.map((l) => `<th class="n">À ${ans(l.annees)}</th>`).join("")}`;
  const corps = groupes.map((g) => `<tr><td>${esc(g.libelle)}</td>${gardees.map((l) => `<td class="n">${texte(l.valeurs[g.indices[0]])}</td>`).join("")}</tr>`).join("\n      ");
  return `<div class="defile"><table>\n      <tr>${tete}</tr>\n      ${corps}\n    </table></div>`;
}

function phrasesResume(d, groupes) {
  const lignes = d.indemnite.lignes;
  const sousLaLoi = lignes.some((l) => l.valeurs.some((v) => v.conventionnel != null && v.conventionnel > 0 && v.conventionnel < (v.legal ?? 0) - 0.5));
  const items = groupes.map((g) => {
    const r = d.resume[g.indices[0]];
    if (r.desAnnees == null) return null;
    const ecart = r.ecart20 > 0 ? `, soit ${euros(r.ecart20)} de plus que la loi à 20&nbsp;ans` : "";
    const quand = r.toujours ? "à toutes les anciennetés présentées" : `à partir de ${ans(r.desAnnees)} d'ancienneté dans ces exemples`;
    return `${groupes.length > 1 ? `<b>${esc(g.libelle)}</b>&nbsp;: ` : ""}la convention fait mieux que la loi ${quand}${ecart}.`;
  });
  if (items.every((x) => x == null)) {
    return `<p>Dans ces exemples, la convention ne prévoit pas plus que la loi&nbsp;: c'est l'indemnité légale qui est due.${sousLaLoi ? " Son propre barème est même inférieur au minimum légal, qui s'applique alors." : ""}</p>`;
  }
  const lis = groupes.map((g, k) => items[k] ?? `<b>${esc(g.libelle)}</b>&nbsp;: la convention ne fait pas mieux que la loi dans ces exemples.`);
  return groupes.length === 1 ? `<p>${lis[0].charAt(0).toUpperCase()}${lis[0].slice(1)}</p>` : `<ul>\n      ${lis.map((x) => `<li>${x}</li>`).join("\n      ")}\n    </ul>`;
}

function formuleLisible(f) {
  if (!f) return "";
  // « (…) * 30 % » en fin de formule (métallurgie) : majoration du montant, écrite × 1,3 pour éviter un contresens.
  const brute = String(f.formula).replace(/^\((.*)\)\s*\*\s*(\d+)\s*%$/, (_, x, n) => `(${x}) * ${String(1 + Number(n) / 100).replace(".", ",")} (majoration de ${n} %)`);
  const formule = esc(brute).replace(/\s*\*\s*/g, " × ").replace(/\bSref\b/g, "S").replace(/(\d)\.(\d)/g, "$1,$2");
  const legende = (f.explanations ?? []).map((x) => esc(x).replace(/^Sref\b/, "S").replace(/\((\d+(?:[.,]\d+)?) €\)/, (_, n) => `(ici ${nb(Number(n.replace(",", ".")))}&nbsp;€)`).replace(/\((\d+(?:[.,]\d+)?) ans?\)/, (_, n) => `(ici ${String(n).replace(".", ",")}&nbsp;ans)`).replace(/(\d)\.(\d)/g, "$1,$2"));
  return `<p class="formule">${formule}</p>${legende.length ? `<p class="doux">${legende.join("<br>")}</p>` : ""}`;
}

function sectionFormules(d, groupes) {
  const blocs = groupes.map((g) => {
    const f = d.formules[g.indices[0]];
    const titre = groupes.length > 1 ? `<p><b>${esc(g.libelle)}</b>${f.retenu === "legal" ? " · minimum légal" : ""}</p>` : f.retenu === "legal" ? "<p>Minimum légal (Code du travail)&nbsp;:</p>" : "";
    return `${titre}${formuleLisible(f.formule)}`;
  });
  return blocs.join("\n    ");
}

function sectionHypotheses(d) {
  const h = [...new Set([...d.indemnite.hypotheses, ...d.preavis.hypotheses])];
  if (!h.length) return "";
  return `\n  <h2>Ce qui peut changer le montant</h2>
  <p>Les exemples répondent «&nbsp;non&nbsp;» à ces questions de la convention. Si la réponse est «&nbsp;oui&nbsp;» dans votre cas, le montant peut être différent&nbsp;:</p>
  <ul>
    ${h.map((q) => `<li>${esc(q)}</li>`).join("\n    ")}
  </ul>`;
}

const STYLE = `<style>
  body { margin: 0; background: #fff; color: #0b1a2e; font: 16px/1.6 -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, sans-serif; -webkit-font-smoothing: antialiased; }
  header { background: #07182f; color: #fff; padding: 18px 24px; }
  header a { color: #8fc1ff; text-decoration: none; font-weight: 600; }
  main { max-width: 760px; margin: 0 auto; padding: 28px 24px 60px; }
  h1 { font-size: 30px; line-height: 1.15; margin: 0 0 14px; letter-spacing: -.01em; }
  h2 { font-size: 21px; line-height: 1.25; margin: 40px 0 10px; }
  p { margin: 8px 0; }
  ul { margin: 8px 0; padding-left: 22px; }
  li { margin: 6px 0; }
  a { color: #1d4e89; }
  .fil { font-size: 14px; color: #6b7686; margin: 0 0 14px; }
  .fil a { color: #6b7686; }
  .chapo { font-size: 18px; color: #2b3a4f; }
  .doux { color: #6b7686; font-size: 14px; }
  .glisser { display: none; margin: 12px 0 -6px; }
  .defile { overflow-x: auto; -webkit-overflow-scrolling: touch; margin: 12px 0; }
  table { border-collapse: collapse; width: 100%; font-size: 15px; }
  th, td { text-align: left; padding: 9px 8px; border-bottom: 1px solid #e3e7ee; vertical-align: top; }
  th { font-weight: 600; color: #4a5668; font-size: 13.5px; }
  td.n, th.n { text-align: right; white-space: nowrap; }
  th.n { white-space: normal; min-width: 88px; }
  .profil { background: #f3f6fa; border-radius: 12px; padding: 14px 18px; margin: 14px 0; }
  .profil p { margin: 3px 0; }
  .formule { font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; font-size: 14.5px; background: #f3f6fa; border-radius: 8px; padding: 8px 12px; overflow-x: auto; white-space: nowrap; }
  .bouton { display: inline-block; background: #0b2a52; color: #fff; text-decoration: none; font-weight: 600; padding: 14px 22px; border-radius: 12px; margin: 14px 0 4px; }
  .bouton:hover { background: #12386b; }
  .liste { columns: 2 280px; padding-left: 0; list-style: none; }
  .liste li { break-inside: avoid; margin: 0 0 8px; }
  .liste .idcc { color: #6b7686; font-size: 14px; }
  input[type=search] { width: 100%; box-sizing: border-box; font: inherit; padding: 11px 14px; border: 1px solid #c9d1dc; border-radius: 10px; margin: 8px 0 14px; }
  @media (max-width: 480px) { h1 { font-size: 26px; } main { padding: 22px 16px 48px; } .bouton { display: block; text-align: center; }
    .glisser { display: block; } table { font-size: 14px; } th, td { padding: 8px 4px; } th.n { min-width: 0; } }
</style>`;

const MESURE = `<script>
  // Mesure d'audience anonyme, sans cookie (GoatCounter), comme sur la page principale.
  (function () {
    var sc = document.createElement("script");
    sc.async = true; sc.src = "https://gc.zgo.at/count.js";
    sc.dataset.goatcounter = "https://maitrisersondepart.goatcounter.com/count";
    document.head.appendChild(sc);
  })();
</script>`;

function entete({ titre, description, url, ogTitre, jsonld }) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icone-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<title>${esc(titre)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Maîtriser son départ">
<meta property="og:locale" content="fr_FR">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(ogTitre)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="https://maitrisersondepart.fr/partage.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Maîtriser son départ : préavis, attente, chômage, retraite sur une frise">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">
${JSON.stringify(jsonld, null, 1)}
</script>
${STYLE}
</head>
<body>
<header><a href="/">‹ Maîtriser son départ</a></header>
<main>`;
}

function titrePage(d) {
  const candidats = [
    `Indemnité de licenciement ${d.court} (IDCC ${d.idcc}) : barème`,
    `Indemnité de licenciement ${d.court} (IDCC ${d.idcc})`,
    `Indemnité de licenciement ${d.court}`,
  ];
  return candidats.find((t) => t.length <= 70) ?? candidats.at(-1);
}

function pageConvention(d) {
  const url = `${DOMAINE}${d.fichier}`;
  const numeros = d.aussi ? `IDCC ${d.aussi} et ${d.idcc}` : `IDCC ${d.idcc}`;
  const description = [
    `Convention ${d.court} (${numeros}) : indemnité de licenciement et préavis selon l'ancienneté et la catégorie, comparés à la loi. Exemples chiffrés.`,
    `Convention ${d.court} (${numeros}) : indemnité de licenciement et préavis selon l'ancienneté, comparés à la loi. Exemples chiffrés.`,
    `${d.court} (${numeros}) : indemnité de licenciement et préavis selon l'ancienneté, comparés à la loi.`,
  ].find((x) => x.length <= 165);
  const titre = titrePage(d);
  const ind = tableIndemnite(d);
  const jsonld = [
    {
      "@context": "https://schema.org", "@type": "Article", headline: `Indemnité de licenciement : convention ${d.court} (${numeros})`,
      datePublished: P.calculeLe, dateModified: P.calculeLe, inLanguage: "fr-FR", mainEntityOfPage: url,
      image: "https://maitrisersondepart.fr/partage.jpg",
      publisher: { "@type": "Organization", name: "Maîtriser son départ", url: DOMAINE },
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Maîtriser son départ", item: DOMAINE },
        { "@type": "ListItem", position: 2, name: "Indemnité par convention collective", item: `${DOMAINE}${INDEX}` },
        { "@type": "ListItem", position: 3, name: d.court, item: url },
      ],
    },
  ];
  const referencesHtml = d.references.length
    ? `<ul>\n    ${d.references.map((r) => `<li><a href="${esc(r.url)}" rel="noopener">${esc(r.article)}</a></li>`).join("\n    ")}\n  </ul>`
    : "";
  return `${entete({ titre, description, url, ogTitre: `Indemnité de licenciement : convention ${d.court}`, jsonld })}
  <p class="fil"><a href="/${INDEX}">Indemnité par convention collective</a> › ${esc(d.court)}</p>
  <h1>Indemnité de licenciement&nbsp;: convention ${esc(d.court)} (${numeros})</h1>
  <p class="chapo">${esc(d.titre)}. Combien prévoit-elle en cas de licenciement, et est-ce plus que la loi&nbsp;? Montants calculés selon l'ancienneté et la catégorie, avec le préavis.</p>

  <h2>Le barème en exemples</h2>
  <div class="profil">
    <p><b>Profil des exemples</b></p>
    <p>Salaire de référence de ${euros(P.salaire)} brut par mois, ${ageFin}&nbsp;ans à la fin du contrat, licenciement pour motif personnel (hors faute grave ou lourde).</p>
  </div>
  ${ind.html}
  <p class="doux">Entre l'indemnité légale et celle de la convention, l'employeur doit la plus favorable&nbsp;: c'est le montant dû, en gras quand la convention fait mieux. Il est versé sans retenue&nbsp;: dans la limite du montant légal ou conventionnel, l'indemnité de licenciement n'est soumise ni à l'impôt sur le revenu, ni aux cotisations sociales, ni à la CSG-CRDS.</p>
  ${phrasesResume(d, ind.groupes)}${d.noteExclusion ? `\n  <p class="doux">${esc(d.noteExclusion)}</p>` : ""}
${sectionHypotheses(d)}
  <h2>La formule, à 20&nbsp;ans d'ancienneté</h2>
    ${sectionFormules(d, ind.groupes)}
  <p class="doux">S&nbsp;: salaire de référence. Selon la loi, c'est la moyenne la plus favorable des 12 ou des 3 derniers mois de salaire brut&nbsp;; certaines conventions le définissent autrement (13<sup>e</sup>&nbsp;mois, primes).</p>

  <h2>Le préavis de licenciement</h2>
  ${tablePreavis(d)}
  <p class="doux">Durée du préavis selon l'ancienneté, la plus favorable entre la loi et la convention. Un contrat de travail ou un usage peut prévoir davantage.</p>

  <h2>Votre cas, et la suite</h2>
  <p>Le simulateur reprend ces règles avec votre salaire, vos dates et votre catégorie, puis enchaîne si vous le souhaitez sur le chômage, la retraite et votre budget jusqu'à la retraite.</p>
  <a class="bouton" href="/?convention=${d.idcc}">Calculer mon indemnité avec cette convention ›</a>
  <p class="doux">La convention est présélectionnée${d.aussi ? ` (IDCC ${d.idcc} ; choisissez ${d.aussi} si votre entreprise compte au plus 10 salariés, les montants sont les mêmes)` : ""}. Vos saisies restent sur votre appareil.</p>
  <p>À lire aussi&nbsp;: <a href="/rupture-conventionnelle-apres-55-ans.html">rupture conventionnelle après 55&nbsp;ans, tenir jusqu'à la retraite</a>.</p>

  <h2>Textes de référence</h2>
  ${referencesHtml}
  <p class="doux">Minimum légal&nbsp;: Code du travail, articles L1234-9 et R1234-2. Votre convention collective figure sur votre bulletin de paie (intitulé et numéro IDCC).</p>

  <p class="doux" style="margin-top:36px">Exemples calculés le ${dateLongue(P.calculeLe)} avec le simulateur, à partir des règles officielles du Code du travail numérique (ministère du Travail, version ${VERSION_REGLES}). Résultats indicatifs, sans valeur juridique&nbsp;: un accord d'entreprise ou votre contrat peut prévoir davantage.</p>
  <p class="doux"><a href="/${INDEX}">Toutes les conventions collectives</a></p>
</main>
${MESURE}
</body>
</html>
`;
}

function pageIndex(pages) {
  const url = `${DOMAINE}${INDEX}`;
  const titre = "Indemnité de licenciement par convention collective";
  const description = `Barème de l'indemnité de licenciement et du préavis pour ${pages.reduce((n, p) => n + (p.aussi ? 2 : 1), 0)} conventions collectives (Syntec, métallurgie, HCR, banque…), comparé à la loi, avec exemples chiffrés.`;
  const jsonld = {
    "@context": "https://schema.org", "@type": "CollectionPage", name: titre, inLanguage: "fr-FR", url,
    publisher: { "@type": "Organization", name: "Maîtriser son départ", url: DOMAINE },
  };
  const tri = [...pages].sort((a, b) => a.court.localeCompare(b.court, "fr"));
  const items = tri.map((p) => {
    const mots = normaliser(`${p.court} ${p.idcc} ${p.aussi ?? ""} ${MOTS_CLES[p.idcc] ?? ""} ${p.aussi ? MOTS_CLES[p.aussi] ?? "" : ""}`);
    return `<li data-mots="${esc(mots)}"><a href="/${p.fichier}">${esc(p.court)}</a> <span class="idcc">IDCC ${p.aussi ? `${p.aussi}, ` : ""}${p.idcc}</span></li>`;
  }).join("\n    ");
  return `${entete({ titre, description, url, ogTitre: titre, jsonld })}
  <h1>Indemnité de licenciement par convention collective</h1>
  <p class="chapo">La loi fixe un minimum&nbsp;; beaucoup de conventions collectives prévoient davantage, surtout pour les cadres et après 10&nbsp;ans d'ancienneté. Choisissez la vôtre pour voir son barème en exemples, sa formule et son préavis.</p>
  <p>Minimum légal, dès 8&nbsp;mois d'ancienneté&nbsp;: 1/4 de mois de salaire par année jusqu'à 10&nbsp;ans, 1/3 de mois par année au-delà. L'employeur doit la plus favorable des deux indemnités, légale ou conventionnelle.</p>
  <label for="filtre" class="doux">Rechercher une convention (nom, métier ou numéro IDCC)</label>
  <input type="search" id="filtre" placeholder="Par exemple : Syntec, bâtiment, 1979" autocomplete="off">
  <ul class="liste" id="liste">
    ${items}
  </ul>
  <p class="doux" id="aucune" hidden>Aucune convention trouvée. Si la vôtre n'y figure pas, le simulateur applique le minimum légal du Code du travail.</p>
  <p class="doux">Votre convention collective figure sur votre bulletin de paie (intitulé et numéro IDCC). Montants calculés le ${dateLongue(P.calculeLe)} à partir des règles officielles du Code du travail numérique. Résultats indicatifs, sans valeur juridique.</p>
  <a class="bouton" href="/">Calculer mon indemnité ›</a>
</main>
<script>
  // Filtre de la liste, sans accents ni majuscules (comme la recherche du simulateur).
  (function () {
    var champ = document.getElementById("filtre"), lis = document.querySelectorAll("#liste li"), aucune = document.getElementById("aucune");
    var norme = function (t) { return t.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); };
    champ.addEventListener("input", function () {
      var mots = norme(champ.value).split(" ").filter(Boolean), vus = 0;
      lis.forEach(function (li) { var ok = mots.every(function (m) { return li.dataset.mots.indexOf(m) >= 0; }); li.hidden = !ok; if (ok) vus++; });
      aucune.hidden = vus > 0;
    });
  })();
</script>
${MESURE}
</body>
</html>
`;
}

/** Sitemap : entrées des pages par convention entre deux commentaires, le reste inchangé. */
export function sitemapAvec(sitemap, pages) {
  const debut = "  <!-- pages par convention (npm run pages) -->", fin = "  <!-- fin des pages par convention -->";
  const bloc = [debut, `  <url><loc>${DOMAINE}${INDEX}</loc><lastmod>${P.calculeLe}</lastmod></url>`,
    ...pages.map((p) => `  <url><loc>${DOMAINE}${p.fichier}</loc><lastmod>${P.calculeLe}</lastmod></url>`), fin].join("\n");
  const a = sitemap.indexOf(debut), b = sitemap.indexOf(fin);
  const sans = a >= 0 && b > a ? sitemap.slice(0, a).replace(/\n$/, "") + sitemap.slice(b + fin.length) : sitemap;
  return sans.replace(/\n?<\/urlset>/, `\n${bloc}\n</urlset>`);
}

/** Toutes les pages : { "chemin relatif à site/": html }. */
export function genererPages() {
  const avertir = console.warn; console.warn = () => {}; // avertissements d'unité de la bibliothèque officielle (176)
  try {
    const fichiers = {};
    for (const p of PAGES_CONVENTIONS) fichiers[p.fichier] = pageConvention(donneesConvention(p));
    fichiers[INDEX] = pageIndex(PAGES_CONVENTIONS);
    return fichiers;
  } finally { console.warn = avertir; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const fichiers = genererPages();
  mkdirSync(new URL("indemnite-licenciement/", RACINE), { recursive: true });
  for (const [f, html] of Object.entries(fichiers)) writeFileSync(new URL(f, RACINE), html);
  const sm = new URL("sitemap.xml", RACINE);
  writeFileSync(sm, sitemapAvec(readFileSync(sm, "utf8"), PAGES_CONVENTIONS));
  console.log(`${Object.keys(fichiers).length} pages écrites dans site/, sitemap mis à jour.`);
}
