// Outils de dates (format ISO AAAA-MM-JJ, calculs en UTC).
const pad = (n) => String(n).padStart(2, "0");

/** Ajoute des mois à une date ISO ; le jour est ramené au dernier jour du mois si besoin. */
export function ajouterMois(iso, mois) {
  const [a, m, j] = iso.split("-").map(Number);
  const total = m - 1 + mois;
  const annee = a + Math.floor(total / 12);
  const moisFinal = ((total % 12) + 12) % 12;
  const dernier = new Date(Date.UTC(annee, moisFinal + 1, 0)).getUTCDate();
  return `${annee}-${pad(moisFinal + 1)}-${pad(Math.min(j, dernier))}`;
}

/** Ajoute des jours à une date ISO. */
export function ajouterJours(iso, jours) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

/** Nombre de mois entiers entre deux dates ISO. */
export function moisEntiers(debut, fin) {
  const [a1, m1, j1] = debut.split("-").map(Number);
  const [a2, m2, j2] = fin.split("-").map(Number);
  return (a2 - a1) * 12 + (m2 - m1) - (j2 < j1 ? 1 : 0);
}

