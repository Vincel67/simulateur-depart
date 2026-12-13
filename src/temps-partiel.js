// Temps partiel : prorata de l'indemnité de rupture et coefficient de l'allocation chômage.
//
// Indemnité (licenciement, rupture conventionnelle) — Code du travail, L3123-5 (dernier alinéa) : l'indemnité du
// salarié occupé à temps complet et à temps partiel dans la même entreprise est calculée proportionnellement aux
// périodes d'emploi accomplies selon l'une et l'autre modalité depuis l'entrée dans l'entreprise. Vaut aussi pour
// l'indemnité conventionnelle, sauf clause contraire (Cass. soc., 10 mars 1988). Méthode retenue (LégiSocial, fiche
// « alternance temps plein et partiel », méthode « en deux temps ») : indemnité calculée sur le salaire équivalent
// temps plein et l'ancienneté totale, puis multipliée par la part de l'ancienneté pondérée par le temps de travail.
// Sources vérifiées le 13/12/2026.
//
// Allocation chômage — Unédic, « J'ai perdu un emploi à temps partiel » ; règlement d'assurance chômage, art. 15 :
// un coefficient (horaire de l'intéressé / horaire légal ou conventionnel, sur la période servant au calcul du salaire
// de référence) s'applique à la partie fixe et à l'allocation minimale. Vérifié le 13/12/2026.
//
// Hors champ : congé parental à temps partiel et mi-temps thérapeutique, que la jurisprudence traite comme du temps
// plein pour l'indemnité (CJUE, 8 mai 2019, C-486/18 ; Cass. soc.) : l'utilisateur doit les saisir comme du temps plein.

import { ajouterMois } from "./dates.js";

const jour = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000;

/**
 * Taux de temps de travail moyen entre deux dates, pondéré par les jours (1 hors des périodes déclarées).
 * @param {{debut: string, fin?: string, quotite: number}[]} periodes  quotite entre 0 et 1 ; fin absente = en cours
 */
export function quotiteMoyenne(periodes, debut, fin) {
  const a = jour(debut), b = jour(fin);
  if (!(b > a)) return quotiteA(periodes, debut);
  let partiel = 0, perdu = 0;
  for (const p of periodes ?? []) {
    const d = Math.max(a, jour(p.debut)), f = Math.min(b, p.fin ? jour(p.fin) : b);
    if (f > d) { partiel += (f - d) * p.quotite; perdu += f - d; }
  }
  return (partiel + (b - a - perdu)) / (b - a);
}

/** Taux de temps de travail à une date (1 hors des périodes déclarées). */
export function quotiteA(periodes, date) {
  const t = jour(date);
  const p = (periodes ?? []).find((x) => jour(x.debut) <= t && (!x.fin || t < jour(x.fin)));
  return p ? p.quotite : 1;
}

/**
 * Données utiles au calcul, ou null si aucune période à temps partiel n'est déclarée.
 * Le salaire saisi est le salaire réel du moment ; l'équivalent temps plein s'en déduit par la quotité à la sortie.
 */
export function tempsPartiel(e) {
  const periodes = (e.tempsPartiel ?? []).filter((p) => p.quotite > 0 && p.quotite < 1);
  if (!periodes.length) return null;
  const sortie = e.sortie ?? e.finContrat;
  // Quotité du dernier jour travaillé (la sortie elle-même peut tomber après la fin de la période).
  const derniere = quotiteA(periodes, isoVeille(sortie));
  return {
    periodes,
    quotiteActuelle: derniere,
    salaireTempsPlein: Math.round((e.salaireReference / derniere) * 100) / 100,
    poids: quotiteMoyenne(periodes, e.entree, sortie),
    // Période de référence du chômage : les 12 derniers mois.
    coefficientChomage: quotiteMoyenne(periodes, ajouterMois(sortie, -12), sortie),
  };
}

function isoVeille(iso) {
  const d = new Date(jour(iso) * 86400000 - 86400000);
  return d.toISOString().slice(0, 10);
}
