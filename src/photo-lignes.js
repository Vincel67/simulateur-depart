// Lecture d'une photo de bulletin de paie : préparation de l'image et remise en lignes des mots reconnus.
// La reconnaissance est faite par Tesseract.js (licence Apache 2.0), dans le navigateur : la photo ne quitte jamais
// l'appareil de l'utilisateur. Le résultat a la même forme que pdf-lignes.js, pour être lu par bulletin.js.
import { lireBulletin } from "./bulletin.js";

const mediane = (t) => { const s = [...t].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

/**
 * Niveaux de gris et fond égalisé (ombres, éclairage en biais) : chaque point est rapporté à la clarté du papier autour
 * de lui, estimée par carrés. Modifie `rgba` sur place.
 */
export function egaliserFond(rgba, largeur, hauteur) {
  const pas = Math.max(16, Math.round(Math.max(largeur, hauteur) / 60));
  const nx = Math.ceil(largeur / pas), ny = Math.ceil(hauteur / pas);
  const gris = new Uint8Array(largeur * hauteur);
  for (let i = 0, k = 0; k < gris.length; i += 4, k++) gris[k] = (rgba[i] * 299 + rgba[i + 1] * 587 + rgba[i + 2] * 114) / 1000;
  const fond = new Float32Array(nx * ny);
  const histo = new Uint32Array(256);
  for (let cy = 0; cy < ny; cy++) for (let cx = 0; cx < nx; cx++) {
    histo.fill(0);
    let n = 0;
    for (let y = cy * pas; y < Math.min(hauteur, (cy + 1) * pas); y += 2) for (let x = cx * pas; x < Math.min(largeur, (cx + 1) * pas); x += 2) { histo[gris[y * largeur + x]]++; n++; }
    // Clarté du papier : 85e centile du carré.
    let reste = n * 0.15, v = 255;
    while (v > 0 && (reste -= histo[v]) > 0) v--;
    fond[cy * nx + cx] = Math.max(v, 30);
  }
  for (let y = 0; y < hauteur; y++) {
    const fy = Math.min(Math.max(y / pas - 0.5, 0), ny - 1), y0 = Math.floor(fy), y1 = Math.min(y0 + 1, ny - 1), ty = fy - y0;
    for (let x = 0; x < largeur; x++) {
      const fx = Math.min(Math.max(x / pas - 0.5, 0), nx - 1), x0 = Math.floor(fx), x1 = Math.min(x0 + 1, nx - 1), tx = fx - x0;
      const f = (fond[y0 * nx + x0] * (1 - tx) + fond[y0 * nx + x1] * tx) * (1 - ty) + (fond[y1 * nx + x0] * (1 - tx) + fond[y1 * nx + x1] * tx) * ty;
      const k = y * largeur + x, v = Math.min(255, (gris[k] / f) * 255);
      rgba[k * 4] = rgba[k * 4 + 1] = rgba[k * 4 + 2] = v;
      rgba[k * 4 + 3] = 255;
    }
  }
}

/** Mots et segments de ligne d'une page Tesseract (sortie « blocks »). */
export function motsDeTesseract(blocs) {
  const mots = [], segments = [];
  for (const b of blocs ?? []) for (const p of b.paragraphs) for (const l of p.lines) {
    if (l.baseline && l.words.length > 1) segments.push(l.baseline);
    for (const m of l.words) mots.push({ texte: m.text, confiance: m.confidence, ...m.bbox });
  }
  return { mots, segments };
}

/** Pente locale des lignes, pente = a + b·x + c·y (moindres carrés pondérés par la longueur) : photo de biais ou en perspective. */
function pentes(segments) {
  const s = segments.map((g) => ({ x: (g.x0 + g.x1) / 2, y: (g.y0 + g.y1) / 2, l: g.x1 - g.x0, p: (g.y1 - g.y0) / (g.x1 - g.x0) })).filter((g) => g.l > 0 && Math.abs(g.p) < 0.3);
  if (!s.length) return () => 0;
  const m = mediane(s.map((g) => g.p));
  const bons = s.filter((g) => Math.abs(g.p - m) < 0.04);
  if (bons.length < 8) return () => m;
  const E = 1000; // échelle, pour la stabilité numérique
  const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], V = [0, 0, 0];
  for (const g of bons) {
    const u = [1, g.x / E, g.y / E];
    for (let i = 0; i < 3; i++) { V[i] += g.l * u[i] * g.p; for (let j = 0; j < 3; j++) M[i][j] += g.l * u[i] * u[j]; }
  }
  for (let i = 0; i < 3; i++) {
    if (Math.abs(M[i][i]) < 1e-6) return () => m;
    for (let k = i + 1; k < 3; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j < 3; j++) M[k][j] -= f * M[i][j]; V[k] -= f * V[i]; }
  }
  const r = [0, 0, 0];
  for (let i = 2; i >= 0; i--) { r[i] = V[i]; for (let j = i + 1; j < 3; j++) r[i] -= M[i][j] * r[j]; r[i] /= M[i][i]; }
  return (x, y) => { const p = r[0] + (r[1] * x + r[2] * y) / E; return Math.abs(p - m) < 0.06 ? p : m; };
}

const MONTANT = /^\d[\d ]*[.,]\d{2}$/, JOUR = /^\d{2}[-/.]\d{2}[-/.]\d{4}$/;

/** Corrections sûres : traits de tableau, et lettres prises pour des chiffres dans un mot qui est déjà un nombre. */
function nettoyer(t) {
  let s = t.replace(/[|¦_[\]{}«»"“”]/g, "").replace(/^[—–\-~=.,:;'‘’]+$/, "").trim();
  if (/\d/.test(s) && /^[\dOoIl.,\-/%€]+$/.test(s)) s = s.replace(/[Oo]/g, "0").replace(/[Il]/g, "1");
  return s;
}

/**
 * Remet les mots en lignes, chaque ligne étant ses cellules séparées par « | ».
 * @param {{texte:string, confiance:number, x0:number, y0:number, x1:number, y1:number}[]} mots
 * @param {{x0:number, y0:number, x1:number, y1:number}[]} segments lignes de base détectées
 */
export function regrouperMots(mots, segments = []) {
  const utiles = mots.map((m) => ({ ...m, texte: nettoyer(m.texte) })).filter((m) => m.texte && m.confiance >= 20);
  if (!utiles.length) return [];
  const h = mediane(utiles.filter((m) => /[a-z0-9]{3}/i.test(m.texte)).map((m) => m.y1 - m.y0)) || 20;
  const pente = pentes(segments);
  // Milieu de la page : hauteur de référence, où les écarts dus à l'inclinaison sont les plus faibles.
  const xm = (Math.min(...utiles.map((m) => m.x0)) + Math.max(...utiles.map((m) => m.x1))) / 2;
  for (const m of utiles) {
    const x = (m.x0 + m.x1) / 2, y = (m.y0 + m.y1) / 2;
    m.r = y - pente((x + xm) / 2, y) * (x - xm);
  }
  utiles.sort((a, b) => a.r - b.r);
  const lignes = [];
  for (const m of utiles) {
    const l = lignes[lignes.length - 1];
    if (l && m.r - l.r < h * 0.55) { l.mots.push(m); l.r += (m.r - l.r) / l.mots.length; } else lignes.push({ r: m.r, mots: [m] });
  }
  return lignes.map(({ mots: ms }) => {
    ms.sort((a, b) => a.x0 - b.x0);
    const cell = [ms[0].texte];
    for (let i = 1; i < ms.length; i++) {
      const avant = ms[i - 1].texte, t = ms[i].texte, ecart = ms[i].x0 - ms[i - 1].x1;
      // Milliers détachés (« 2 | 690,12 ») : même nombre si l'écart reste petit.
      const milliers = /^\d{1,3}$/.test(avant) && /^\d{3}([.,]\d{2})?$/.test(t) && ecart < h * 1.5;
      // Un montant ou une date, collé à un intitulé, reste une cellule à part (sauf « du … au … »).
      const bord = (MONTANT.test(avant) && /^[a-zà-ÿ]{2}/i.test(t)) || (/[a-zà-ÿ:]$/i.test(avant) && !/^(du|au|le)$/i.test(avant) && (MONTANT.test(t) || JOUR.test(t)));
      const lettres = /[a-zà-ÿ]/i.test(avant) && /[a-zà-ÿ]/i.test(t);
      if (!milliers && (bord || ecart > h * (lettres ? 1.5 : 0.95))) cell.push(t); else cell[cell.length - 1] += " " + t;
    }
    return cell.map(corrigerMontant).join(" | ");
  });
}

/** Montants : point des milliers, signe parasite, et séparateur décimal perdu (« 370000 » pour « 3700,00 »). */
function corrigerMontant(c) {
  let s = c.replace(/^[-–.,]\s*(?=\d)/, "");
  if (/^\d{1,3}(\.\d{3})+,\d{2}$/.test(s)) s = s.replace(/\./g, "");
  if (/^\d{1,3}[.,]? \d{3}[.,]\d{2}$/.test(s)) s = s.replace(/[.,]? /, " ");
  // Les montants d'un bulletin ont deux décimales : un nombre seul de 5 à 8 chiffres sans séparateur a perdu le sien.
  if (/^[1-9]\d{4,7}$/.test(s)) s = `${s.slice(0, -2)},${s.slice(-2)}`;
  return s;
}

/**
 * Salaire de base contrôlé par « heures × taux horaire = montant », imprimé sur la même ligne : corrige un chiffre perdu
 * ou mal lu (« 3 200,00 » lu « 200,00 »). Le taux a 4 décimales, le produit est donc juste à quelques centimes près.
 */
export function controlerSalaireBase(lignes) {
  return lignes.map((l) => {
    const c = l.split(" | ");
    if (!/^salaire (de base|mensuel)/i.test(c[0]) || c.length !== 4) return l;
    const [heures, taux, montant] = c.slice(1).map((t) => Number(t.replace(/ /g, "").replace(",", ".")));
    const produit = heures * taux;
    if (!(heures >= 20 && heures <= 200 && /[.,]\d{4}$/.test(c[2]) && produit >= 1000) || Math.abs(produit - montant) <= 1) return l;
    return [...c.slice(0, 3), produit.toFixed(2)].join(" | ");
  });
}

/**
 * Écarte les valeurs invraisemblables ou incohérentes entre elles : sur une photo, mieux vaut un champ vide qu'un
 * montant faux. Les bornes sont larges (contrôle de lecture, pas une règle de paie).
 * Salaire sous 1 000 € refusé : c'est le plus souvent un chiffre des milliers perdu (les petits temps partiels saisissent).
 * @param {object} b sortie de lireBulletin
 * @param {string} aujourdhui date ISO
 */
export function garderPlausible(b, aujourdhui) {
  const r = { ...b };
  const entre = (v, min, max) => v >= min && v <= max;
  const oter = (...cles) => { for (const c of cles) delete r[c]; };
  if (r.periode && !(r.periode.debut <= r.periode.fin && entre(r.periode.fin, "2000-01-01", `${Number(aujourdhui.slice(0, 4)) + 1}-01-31`))) oter("periode");
  if (r.dateEntree && !(entre(r.dateEntree, "1960-01-01", r.periode?.fin ?? aujourdhui) && !Number.isNaN(Date.parse(r.dateEntree)))) oter("dateEntree");
  if (r.salaireBase != null && !entre(r.salaireBase, 1000, 50000)) oter("salaireBase");
  if (r.brutMois != null && !entre(r.brutMois, 1000, 200000)) oter("brutMois");
  if (r.salaireBase && r.brutMois && !entre(r.brutMois / r.salaireBase, 0.5, 6)) oter("brutMois");
  if (r.brutCumul != null) {
    const mois = Number(r.periode?.fin.slice(5, 7)) || 12;
    const entreeCetteAnnee = r.periode && r.dateEntree?.slice(0, 4) === r.periode.fin.slice(0, 4);
    const n = entreeCetteAnnee ? mois - Number(r.dateEntree.slice(5, 7)) + 1 : mois;
    if (!r.brutMois || r.brutCumul < r.brutMois || !r.salaireBase || !entre(r.brutCumul / (r.salaireBase * n), 0.5, 3)) oter("brutCumul");
  }
  if (r.netAvantImpot != null && !(r.brutMois && entre(r.netAvantImpot / r.brutMois, 0.5, 0.95))) oter("netAvantImpot");
  if (r.tauxPas != null && !entre(r.tauxPas, 0, 43)) oter("tauxPas");
  // Compteur de congés douteux : on n'additionne pas une partie des compteurs, on laisse le champ vide.
  if ([r.cpAcquis, r.cpEnCours, r.cpReliquat].some((v) => v != null && !entre(v, 0, 80)) || (r.cet != null && !entre(r.cet, 0, 400))) oter("cpAcquis", "cpEnCours", "cpReliquat", "cet");
  if (r.cpAcquis == null && (r.cpEnCours != null || r.cpReliquat != null)) oter("cpEnCours", "cpReliquat", "cet"); // compteur principal manqué
  r.trouves = Object.keys(r).filter((k) => k !== "trouves" && r[k] != null);
  return r;
}

const COTE = 2800; // grand côté de l'image analysée, en points

/** Complète une première lecture par une seconde, sans jamais remplacer une valeur déjà retenue. */
export function completer(b1, b2, aujourdhui) {
  const r = { ...b2, ...b1 };
  // Montants d'un même bulletin : on ne mélange pas les compteurs de congés de deux lectures.
  if (b1.cpAcquis != null) for (const c of ["cpEnCours", "cpReliquat", "cet"]) { if (b1[c] == null) delete r[c]; }
  return garderPlausible(r, aujourdhui);
}

/**
 * Lit la photo d'un bulletin dans le navigateur. Même résultat que lireBulletin.
 * @param {object} Tesseract module Tesseract.js
 * @param {Blob} fichier photo
 * @param {string} base adresse du dossier contenant le moteur de lecture (servi par le site, aucun tiers)
 * @param {string} aujourdhui date ISO
 * @param {(part:number)=>void} progres avancement de la lecture en cours, de 0 à 1
 */
export async function lirePhoto(Tesseract, fichier, base, aujourdhui, progres = () => {}) {
  const adresse = URL.createObjectURL(fichier), dossier = base.replace(/\/$/, "");
  let ouvrier;
  try {
    const img = new Image();
    img.src = adresse;
    await img.decode();
    ouvrier = await Tesseract.createWorker("fra", 1, {
      workerPath: `${dossier}/worker.min.js`, corePath: dossier, langPath: dossier,
      workerBlobURL: false, cacheMethod: "none",
      logger: (m) => { if (m.status === "recognizing text") progres(m.progress); },
    });
    const L = img.naturalWidth, H = img.naturalHeight, k = COTE / Math.max(L, H);
    const lire = async (angle, mode) => {
      const toile = document.createElement("canvas"), l = Math.round(L * k), h = Math.round(H * k);
      toile.width = angle ? h : l; toile.height = angle ? l : h;
      const g = toile.getContext("2d", { willReadFrequently: true });
      g.translate(toile.width / 2, toile.height / 2); g.rotate((angle * Math.PI) / 180);
      g.drawImage(img, -l / 2, -h / 2, l, h);
      const pixels = g.getImageData(0, 0, toile.width, toile.height);
      egaliserFond(pixels.data, toile.width, toile.height);
      g.putImageData(pixels, 0, 0);
      await ouvrier.setParameters({ tessedit_pageseg_mode: mode });
      const { data } = await ouvrier.recognize(toile, { rotateAuto: true }, { blocks: true, text: false });
      toile.width = toile.height = 0; // libère la mémoire (iPhone)
      const { mots, segments } = motsDeTesseract(data.blocks);
      return garderPlausible(lireBulletin(controlerSalaireBase(regrouperMots(mots, segments))), aujourdhui);
    };
    // Photo prise couchée : si rien d'utile n'est lu, on essaie les deux quarts de tour.
    let b, angle;
    for (angle of L > H ? [0, 90, 270] : [0]) { b = await lire(angle, "11"); if (b.salaireBase || b.dateEntree) break; }
    // « 11 » (texte épars) lit le mieux les colonnes de chiffres ; « 6 » (bloc uniforme) rattrape ce qu'il manque.
    if ((b.salaireBase || b.dateEntree) && !(b.salaireBase && b.dateEntree)) b = completer(b, await lire(angle, "6"), aujourdhui);
    return b;
  } finally {
    URL.revokeObjectURL(adresse);
    await ouvrier?.terminate();
  }
}
