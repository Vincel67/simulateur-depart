# PROJET – Simulateur de départ

Mémoire du projet : décisions, état, prochaines étapes. À mettre à jour à chaque séance.
Le cahier des charges complet est dans le document Claude « Cahier des charges – Simulateur fin de contrat salariés du privé ».

## Objectif

Site web gratuit qui estime, pour un salarié du privé en CDI, ce que lui rapporte une fin de contrat
(indemnités, préavis, solde de tout compte, chômage) et comment son capital évolue jusqu'à la retraite.
Priorités : 1) apprendre à construire un vrai site avec Claude ; 2) estimation juste et vérifiable ; 3) revenu éventuel, plus tard.

## Décisions prises

| Date | Décision |
| --- | --- |
| 12/12/2026 | Site web d'abord, travaillé depuis l'iPad ; application mobile seulement si le site marche. |
| 12/12/2026 | Cahier des charges court + itérations ; les cas de référence servent de spécification. |
| 12/12/2026 | Périmètre V1 : CDI temps plein. Motifs : licenciement personnel, faute grave/lourde, inaptitude, économique avec ou sans CSP, rupture conventionnelle, démission. |
| 12/12/2026 | Hors V1 : CDD, intérim, apprentissage, temps partiel, fonctionnaires, indépendants, régimes spéciaux, intermittents. |
| 12/12/2026 | Indemnités et préavis : règles officielles du Code du travail numérique (@socialgouv/modeles-social), 50 conventions. |
| 12/12/2026 | Clause d'exclusivité du contrat de travail vérifiée : pas d'obstacle. |
| 12/12/2026 | Dépôt public, sans licence (tous droits réservés) ; règles reprises sous Apache 2.0, voir NOTICE. |
| 12/12/2026 | Frise des revenus jusqu'à la retraite + 5 ans ; capital en option (épargne, dépenses, point mort) ; reprise d'emploi simplifiée ; autres revenus du foyer en un montant. |
| 12/12/2026 | Impôt V1 : taux de prélèvement à la source saisi ; vide = « avant impôt » ; option grille du taux neutre (surestime pour couple ou parent). |
| 12/12/2026 | V2 : couple et calcul complet de l'impôt du foyer. |
| 12/12/2026 | Après la frise : interface en onglets et design, puis solde de tout compte complet. |

- 12/12/2026 : le site vouvoie ses utilisateurs (sérieux) ; page unique guidée plutôt qu'onglets.
- 12/12/2026 : nom du site retenu : « Maîtriser son départ » (infinitif : ni tu ni vous, cohérent avec le vouvoiement). Domaine (.fr, .com) et INPI à vérifier par le propriétaire.

## Organisation du code

- `src/parametres.js` : TOUS les paramètres réglementaires du chômage, avec source et date de vérification. Seul fichier à modifier quand une règle change.
- `src/chomage.js` : calcul des droits au chômage.
- `src/retraite.js` : estimation de la retraite par âge de départ.
- `src/releve.js` et `src/pdf-lignes.js` : lecture du relevé de carrière PDF. `site/pdf/` (généré) : pdf.js chargé à la demande.
- `src/dates.js` : outils de dates.

- `src/moteur.js` : fonctions de calcul, sans interface. Seul endroit où vivent les règles propres au projet.
- `site/` : ce qui est publié. `site/moteur.js` est généré par `npm run build`, ne pas l'éditer.
- `tests/` : cas de référence. `npm test` doit passer avant toute mise en ligne.
- `.github/workflows/publier.yml` : à chaque envoi sur `main`, tests, construction et publication sur GitHub Pages.

## Veille

Tâche programmée le 3 de chaque mois : revérifie les paramètres chômage et retraite de `src/parametres.js`. Rien de changé : met à jour les dates de vérification et publie. Changement : branche + pull request, rien publié sans validation. Vérification impossible : alerte.

## État

- 12/12/2026 : test décisif réussi, les règles officielles tournent dans le navigateur (62 ms, 240 Ko compressé).
- 12/12/2026 : socle en place ; page de test de l'indemnité légale ; cas 1, 2, 3 et 15 automatisés.
- 12/12/2026 : indemnité conventionnelle pour 47 conventions, par questions successives tirées des règles officielles (aucun code propre à une convention). Cas 4 (métallurgie, 33 605 €) et 5 (Syntec, 12 000 €) validés à la main.
- 12/12/2026 : préavis de licenciement branché. Âge, ancienneté et catégorie déjà donnée sont déduits automatiquement (tranches lues dans les libellés des questions). Date de naissance ajoutée. 13 cas automatisés.
- 12/12/2026 : tous les motifs de fin de contrat (fonction `simuler`). 21 cas automatisés. Cas 14 corrigé : 7 666,67 € (au-delà de 10 ans, 1/3 de mois par an).
- 12/12/2026 : chômage branché (paramètres datés et sourcés ; avertissement si non revérifiés depuis 6 mois). 35 cas automatisés.
- 12/12/2026 : retraite branchée (paramètres datés : point Agirc-Arrco 1,4587 € depuis le 01/11/2026, PASS 2026). Cohérente à 1 % près avec un simulateur de référence (écart = hausse du point). 43 cas automatisés.
- 12/12/2026 : import du relevé PDF. 49 cas automatisés.
- 12/12/2026 : relevés à plusieurs régimes (points Agirc-Arrco du bon bloc, régimes hors périmètre). 52 cas automatisés.
- 12/12/2026 : salaire annuel moyen et trimestres cotisés calculés depuis le relevé ; parcours avec / sans relevé séparés. 58 cas automatisés.
- 12/12/2026 : frise des revenus mois par mois (salaire, solde, indemnité, chômage, nouvel emploi, retraite), impôt (taux saisi ou taux neutre), lissage de l'indemnité, reprise d'emploi (chômage arrêté, trimestres, points et salaire annuel moyen mis à jour), épargne (épuisement, rendement), comparaison aujourd'hui / ta date / équilibre (dichotomie mois par mois sur 10 ans). Moteurs officiels gardés en mémoire : une simulation passe de 0,5 s à 0,06 s. 65 cas automatisés.

## À faire

- [x] Activer GitHub Pages (Settings > Pages > Source : GitHub Actions) — fait le 12/12/2026.
- [x] Brancher les conventions collectives (indemnité de licenciement).
- [ ] Contrôler les 26 autres conventions du top 30 (3 cas chacune), puis les petites (1 cas).
- [x] Préavis de licenciement (légal et conventionnel), fin de contrat calculée, indemnité compensatrice.
- [x] Tous les motifs : personnel, économique avec ou sans CSP, inaptitude (pro et non pro), faute grave et lourde, rupture conventionnelle, démission.
- [ ] À valider : ancienneté retenue pour l'inaptitude professionnelle (arrêtée à la notification, hypothèse).
- [x] Look and feel : direction B · Nuit appliquée au site entier (12/12/2026). Retours du propriétaire attendus.
- [x] Temps de réponse : moteurs gardés en mémoire (0,06 s par simulation, comparaison complète < 1 s sur ordinateur) ; à surveiller sur iPad.
- [x] Chômage : ARE, durée (coefficient 0,75), dégressivité, différés, rupture conventionnelle depuis le 01/09/2026, CSP (ASP).
- [x] Retraite : mode rapide et saisie du relevé ; âge légal par génération (suspension), décote, Agirc-Arrco, enfants, chômage, carrière longue (générations 1966+).
- [x] Retraite : import du relevé PDF (lu dans le navigateur avec pdf.js ; totaux, détail par année, condition de début de carrière longue). Développé sur un seul relevé réel, gardé hors du dépôt ; tests sur un relevé fictif.
- [x] Import testé sur un second relevé réel (salariée puis profession libérale) : régimes hors périmètre détectés, montants non calculés. Relevés réels gardés hors du dépôt.
- [ ] Fiabiliser l'import avec d'autres relevés réels (bêta).
- [x] Salaire annuel moyen calculé depuis le relevé (revenus du régime de base, plafonds annuels, coefficients Cnav 2026, 25/24/23 meilleures années, salaire futur jusqu'à la fin du contrat).
- [x] Trimestres cotisés estimés depuis le relevé (périodes assimilées, limites carrière longue).
- [x] Deux parcours séparés : avec relevé PDF (rien à saisir, valeurs corrigeables) / sans relevé (questions expliquées).
- [ ] Janvier 2027 : coefficients de revalorisation des salaires 2027 (circulaire Cnav de fin décembre).
- [x] Option « je reprends un emploi » (date + salaire brut).
- [x] Frise des revenus et capital, comparaison de trois dates.
- [ ] Frise : indemnité supposée exonérée d'impôt et de cotisations (hypothèse) ; à affiner avec le solde de tout compte.
- [x] Nouvelle interface (site/nouveau.html, 12/12/2026) : accueil avec 4 objectifs (indemnité, chômage, retraite, tout le parcours), page unique à révélation progressive, barre de repères collante avec coches, résumé en phrase + 3 chiffres clés + curseur « et si la notification avait lieu le… », « Comment est-ce calculé ? » sous chaque résultat, épargne mise en avant, comparaison compacte. Vouvoiement des utilisateurs (moteur compris).
- [x] Corrections d'ergonomie (12/12/2026) : salaire saisi une fois (12 mois et net déduits, modifiables sur place), moyenne des 25 meilleures années affichée comme calcul, date testée au curseur distincte de la date saisie (↺ revenir), âge de retraite choisi dans le tableau, libellé « Indemnité + négocié », définitions des termes techniques, questions de convention reformulées en « vous » à l'affichage, lignes de retraite identiques au-delà du taux plein masquées.
- [x] Nouvelle interface devenue la page principale (site/index.html, 12/12/2026) ; nouveau.html redirige vers elle. L'ancienne page (tutoiement) est supprimée.
- [x] Barre de recherche des conventions collectives (12/12/2026, src/conventions-recherche.js) : filtre la liste en tapant, sans accents ni majuscules, par nom, mots usuels (Syntec, HCR, aide à domicile…) ou début de numéro IDCC ; une seule correspondance est choisie d'office. Mots-clés à enrichir avec les recherches des bêta-testeurs.
- [ ] Solde de tout compte complet (congés payés, prorata 13e mois, net).
- [ ] V2 : couple, impôt du foyer.
- [ ] Janvier 2027 : mettre à jour le diviseur du différé spécifique (plafond de la Sécurité sociale 2027).
- [x] Choisir le nom du site : « Maîtriser son départ » (12/12/2026).
- [x] Domaines maitrisersondepart.fr et .com commandés chez OVH le 12/12/2026 (≈ 16 € TTC la 1re année, ≈ 26,50 € TTC/an ensuite), avec l'hébergement gratuit (1 adresse email 15 Go, pour contact@maitrisersondepart.fr) ; sans Zimbra payant. Le site reste sur GitHub Pages.
- [x] Domaine branché sur GitHub Pages (13/12/2026, 0 h 30) : domaine personnalisé saisi dans Settings › Pages ; zone OVH : @ A → 185.199.108.153, .109, .110, .111 ; www CNAME → vincel67.github.io. ; anciennes lignes www A et www TXT "3|welcome" supprimées ; MX, SPF, SRV et CNAME de messagerie conservés ; DNSSEC laissé actif. Résolution vérifiée sur le DNS public de Google.
- [x] HTTPS actif (13/12/2026, 8 h 10) : vérification DNS réussie après suppression d'une ligne AAAA résiduelle d'OVH (@ AAAA 2001:41d0:301::29, ajoutée d'office par l'hébergement) ; « Enforce HTTPS » coché ; https://maitrisersondepart.fr vérifié. Les emails automatiques d'OVH demandant de remettre leurs adresses (hébergement web) sont à ignorer.
- [ ] Facultatif : 4 lignes AAAA (2606:50c0:8000::153 à 8003::153) ; ligne ftp CNAME inutile.
- [ ] Rediriger maitrisersondepart.com vers le .fr (onglet Redirections d'OVH).
- [x] contact@maitrisersondepart.fr créé (OVH MX Plan, 13/12/2026), lisible par webmail mail.ovh.net. Reste : le lien « Nous écrire » et l'ajout de la boîte dans Mail sur iPhone/iPad.
- [ ] Recherche INPI (classes 35, 36, 42) sur data.inpi.fr.
- [ ] Vérifier la prolongation du CSP au-delà du 31/12/2026.

## Pense-bête (12/12/2026, revues externes)

Décisions :
- Un seul avertissement, en pied de page. Pas de renvoi vers des sites officiels. On ne traite pas l'inflation (euros d'aujourd'hui, rendement 0 % par défaut).
- Plus de blocs « Comment est-ce calculé ? » : seules les alertes qui changent la décision (2 au plus par bloc). Les explications générales iront dans une FAQ (aussi utile au référencement), écrite après l'audit.
- Positionnement à étudier : le budget (« pouvez-vous vous permettre de partir, jusqu'à quand votre épargne tient ») mis en avant, avec un grand graphe en haut qui se remplit au fil de la saisie ; mise en page ordinateur avec le graphe fixe à droite. Après les corrections du moteur.

Audit (branche audit-corrections) — points à trancher :
- Indemnité : CSG-CRDS sur la part négociée au-delà du minimum ; plafonds d'exonération ; rupture conventionnelle imposable si la retraite est possible.
- Reprise d'emploi : droits au chômage reportés (non perdus), cumul possible.
- Affiliation : seul le contrat actuel est compté (emploi précédent ignoré).
- Salaire journalier de référence : 12 mois / 365 (approximation ; arrêts maladie, primes exceptionnelles).
- CSG : exonération des petites allocations ; taux réduits sur les pensions modestes.
- Carrière longue : périodes assimilées retenues, à faire relire.
- Contrôle de fraîcheur des paramètres : bloquant au-delà de 9 mois.
- Tests comparés aux simulateurs officiels (pas seulement nos propres calculs).
- Saisies absurdes (valeurs négatives, montants extrêmes) ; relevé des échanges réseau pour la confidentialité.
- Dispense de préavis demandée par le salarié (non payée, fin anticipée) : option absente.
- Surcote en cas de reprise après le taux plein : absente.
- Dépôt public : copiable ; passer en privé suppose un compte GitHub payant (à décider avant de faire connaître le site).

## Lot A de l'audit (12/12/2026, branche audit-corrections)

- Net de l'indemnité (src/fiscal-rupture.js) : CSG-CRDS 9,7 % sur la part au-delà du minimum légal ou conventionnel, plafonds 2026 (impôt 6 PASS, cotisations 2 PASS, 10 PASS) ; rupture conventionnelle avec retraite possible soumise dès le premier euro (cotisations salariales hors CSG supposées à 13,5 %). Le net alimente le résumé, la frise et l'épargne ; la part imposable entre dans l'impôt du mois de versement.
- Chômage : salaire de référence plafonné à 4 PASS ; retenues dans l'ordre de l'Unédic avec seuils (32,13 € pour la retraite, 61 € pour la CSG-CRDS) ; allocation arrêtée à 67 ans.
- Contrôle des saisies dans le moteur (dates, âges 16-75 ans, montants négatifs, notification à plus de 10 ans) : statut « erreur » avec message.
- 23 cas de référence indépendants (tests/reference-independants.test.js), tous conformes au calcul à la main. 89 tests au total.

Restent ouverts :
- Réforme 2027 des indemnités (plafond unique de 1 PASS) : à intégrer dès la promulgation de la loi de finances.
- Syntec cadre : plafond de 12 mois réservé aux « anciennes règles » ; les nouvelles règles officielles n'en ont pas (vérifié dans la bibliothèque officielle le 12/12/2026). Pas d'erreur du moteur.
- Chômage : arrêt plus tôt quand tous les trimestres sont acquis à l'âge légal (non modélisé) ; cumul et reliquat en cas de reprise (lot B).

## Lot B de l'audit (12/12/2026, branche lot-b)

- Dispense de préavis : à l'initiative de l'employeur (payé, fin inchangée) ou à la demande du salarié (non payé, contrat rompu à la date de départ convenue, ancienneté arrêtée à cette date), y compris en démission.
- Reprise d'emploi : cumul partiel (allocation − 70 % du salaire brut repris, total plafonné à SJR × 30,42), jours consommés au prorata, droits restants conservés et affichés ; avec un CSP, allocation suspendue. La retraite compte le chômage jusqu'à la reprise seulement.
- Contrôle de fraîcheur des paramètres bloquant au-delà de 9 mois (avertissement dès 6 mois).
- 94 tests.

## Lot C de l'audit (12/12/2026, branche lot-c)

- Fin de carrière : allocation arrêtée la veille du taux plein (âge légal + trimestres requis), au plus tard à 67 ans ; maintien jusqu'au taux plein si les trimestres manquent à l'âge légal (indemnisé depuis 1 an, 12 ans d'affiliation, 100 trimestres ; date du taux plein estimée à 1 trimestre gagné tous les 3 mois). Le chômage s'arrête aussi au départ en retraite choisi dans la frise.
- Carrière longue : le chômage déjà retenu comme cotisé sur le relevé réduit celui de la projection (4 trimestres sur toute la carrière).
- Surcote de 1,25 % par trimestre travaillé après l'âge légal au-delà de la durée requise (reprise d'emploi).
- Ouverture des droits : mois travaillés chez d'autres employeurs (champ affiché si ancienneté < 8 mois).
- 99 tests.

Hors du code : réforme 2027 des indemnités (attente de la loi) ; CSG réduite des pensions modestes (dépend du revenu fiscal du foyer, hypothèse à expliquer dans la FAQ) ; conventions non vérifiées à la main ; relevés PDF supplémentaires ; relecture juridique.

## Positionnement et budget en vitrine (12/12/2026, branche budget-vitrine)

Décisions : lancement 100 % gratuit et anonyme, mesure d'audience sans cookie et tests d'intention, monétisation après 3 à 6 mois d'usage (micro-entreprise à ce moment-là). Cible prioritaire envisagée : salariés du privé de 55 ans et plus. Promesse : « Pouvez-vous vous permettre de partir ? ».

- Accueil : nouvelle promesse ; carte vedette « Mon budget jusqu'à la retraite ».
- Tableau de bord « Votre budget jusqu'à la retraite » : phrase, trois chiffres clés, graphe des revenus, épargne (champs et courbe), curseur de date. En tête sur téléphone (barre de rappel en bas d'écran quand il n'est plus visible), colonne fixe à droite sur ordinateur (≥ 1000 px). Graphe fantôme et phrase d'invitation tant que la saisie est incomplète.
- Emplacement réservé aux futures offres (#offres).
- Suite : import du bulletin de salaire PDF (lu sur l'appareil, valeurs à confirmer), puis FAQ.

## À reprendre : graphe du budget (retour du 12/12/2026)

- Le graphe des revenus est très peu lisible sur iPhone (barres fines, échelle, miniature de 46 px). Décision : le garder tel quel pour l'instant et le refaire plus tard. Vérifications iPad et Mac à faire par le propriétaire.

## Import du bulletin de salaire (12/12/2026, branche bulletin)

- src/bulletin.js : lecture sur l'appareil d'un bulletin PDF texte (intitulés tolérants) : période, convention (nom ou IDCC), date d'entrée, classification, emploi, salaire de base, brut du mois et cumul brut, net avant impôt, taux de prélèvement, cadre (APEC), congés et CET. Aucune donnée d'identité extraite.
- Valeurs déduites : salaire annuel = cumul brut + salaire de base pour les mois restants de l'année civile (ou cumul rapporté à 12 mois en cas d'entrée dans l'année) ; net mensuel au prorata du net avant impôt du mois ; jours = CP acquis + en cours + reliquat + CET.
- Page : tuile « Remplir avec mon bulletin de salaire (PDF) » dans le contrat ; valeurs reportées dans les champs avec un récapitulatif à vérifier ; indice « D'après votre bulletin : … » dans les questions de convention.
- Testé sur un bulletin réel (dossier privé, jamais dans le dépôt) et deux bulletins fictifs de mises en page différentes. Photos et scans (OCR) : plus tard. D'autres logiciels de paie restent à tester avec des bulletins de bêta-testeurs.
- Graphe : nommer les mois vides entre la fin du contrat et le début du chômage (différés congés payés et spécifique, délai d'attente de 7 jours) : zone hachurée « Différé avant indemnisation » avec infobulle détaillant les jours, et repère distinct pour le chômage non indemnisé (après la fin des droits). Fine-tuning à faire avec la refonte du graphe ; ne pas faire avant.

## Planning révisé (12/12/2026)

1. Page principale remplacée (fait). 2. Nom du site. 3. Refonte du look and feel (point critique du propriétaire) : 2 ou 3 directions visuelles en maquettes, choix, puis application au site entier ; inclut le graphe (lisibilité iPhone, différé nommé). 4. FAQ. 5. Mesure d'audience sans cookie et tests d'intention. 6. Paramètres 2027 et réforme des indemnités. 7. Contrôle à la main de 5 à 10 conventions. 8. Pages légales, juriste, dépôt public ou privé. 9. Bêta privée, corrections, lancement.

## Direction B · Nuit appliquée (12/12/2026, séance du soir)

- Charte : haut de page bleu nuit (#07182f), carte du budget #10264a, corps blanc ; bleu vif #0a84ff réservé à la saisie incomplète, rouge réservé aux erreurs (épargne négative comprise), pas d'or. Police système (SF sur Apple) : aucune police chargée depuis un serveur tiers.
- Accueil : nom « Maîtriser son départ » dans l'en-tête, promesse, bouton « Faire le calcul » (parcours complet), liens « Seulement : indemnité · chômage · retraite », ligne de confiance. Les 4 cartes d'objectif sont supprimées.
- Barre d'étapes sombre collée en haut : coche = fait, cercle bleu = étape en cours, cercle gris = à venir.
- Tableau de bord : titre en une idée (« Votre épargne s'épuise en … » / « … tient jusqu'à la retraite »), 3 lignes de chiffres, bande chronologique par phases (salaire et préavis, différé hachuré, chômage, nouvel emploi, épargne seule, retraite) ; toucher une phase ou sa légende détaille dates et montants, le différé détaille ses jours (somme négociée, congés payés, délai d'attente). Phrase détaillée sous la légende. Ligne « Il manque N informations › Compléter » (champs requis, question de convention, mode de retraite, épargne et dépenses pour le parcours complet).
- Champs soulignés ; « À compléter » et trait bleu sur les champs requis vides ; date d'entrée antérieure à la naissance signalée en rouge.
- Le graphe en barres mois par mois passe dans « Le détail ». Miniature collée (téléphone) : la bande des phases.
- Pied de page en une ligne ; sources et méthode derrière un lien.
- Contrôlé en captures iPhone (390 px) et ordinateur (1366 px), sans erreur console. À vérifier par le propriétaire sur iPad et Mac.

## Retours du propriétaire sur la refonte (12/12/2026, 21 h)

- Accueil : un seul bouton « Faire le calcul » ; liens « Seulement… » et ligne « Gratuit · Sans inscription · … » supprimés.
- Confidentialité : « Confidentialité totale : … n'est transmis ni à ce site ni à un tiers » (import du bulletin, du relevé, pied de page) ; « Calculé sur votre appareil » abandonné. À garder vrai le jour de la mesure d'audience.
- Barre de progression en segments (bleu ciel = complète, bleu vif = à remplir maintenant, sombre = à venir).
- Graphe en escalier : un bloc par phase (largeur = durée, hauteur = revenu mensuel ; chômage découpé selon la dégressivité), montant au-dessus du bloc s'il y a la place, ligne pointillée des dépenses, légende avec montant et durée, pastilles de couleur sur les lignes de chiffres. Notification passée : le graphe commence à la notification, partie écoulée voilée, repère « aujourd'hui » (corrige « Salaire et préavis : 1 jour »).
- Courbe de l'épargne sur le même axe du temps (années), repère « retraite ».
- Montants après impôt partout quand un taux est connu, avec mention du taux (avant : chiffres du haut avant impôt, courbe après impôt). `apresImpot` dans src/phases.js, même règle que la frise.
- Titre : « Au plus bas, il vous reste X €, à votre départ en retraite » (`pointBas`).
- Durées sans revenu : différé et épargne seule séparés, même arrondi que la légende (fin du « 107 mois » contre « 6 + 103 »).
- Phases déplacées dans le moteur (src/phases.js), 5 cas de référence. 117 tests.
- À surveiller : montants des blocs absents quand le bloc est trop étroit (la légende prend le relais) ; taux d'impôt unique pour salaire, chômage et retraite (prudent, à expliquer dans la FAQ).

## Études limitées rétablies (12/12/2026, 21 h 15)

- Décision du propriétaire : proposer l'étude complète ou une étude limitée. Accueil : « Faire l'étude complète » (indemnité, chômage, retraite et épargne, mois par mois), puis « Ou seulement : » et trois boutons : Mon indemnité de départ, Mon allocation chômage, Ma retraite.
- Tableau de bord adapté à l'étude : indemnité (indemnité nette, préavis, fin du contrat ; sans graphe ni épargne), chômage (montant, premier versement après différé, durée des droits ; graphe en escalier), retraite (pension, âge, date ; sans graphe). Lien « Et ensuite ? » vers l'étude complète, saisies conservées. Barre : « Résumé » au lieu de « Budget ».
- À mesurer avec l'audience : quels parcours servent vraiment.

## Stratégie de monétisation (décision du 12/12/2026, 23 h)

- Pas de monétisation maintenant (rappel de la décision du matin : lancement gratuit, monétisation après 3 à 6 mois d'usage). Raisons : fiabilité pas encore établie (2 conventions validées à la main sur 47, paramètres 2027, pas de relecture juridique), aucune donnée d'usage, chantier payant lourd (micro-entreprise, CGV, paiement, comptes), l'audience est le vrai goulot.
- Pas de page de teasing qui cache le simulateur : bêta gratuite publique avec collecte d'emails (consentement, double confirmation, mention RGPD ; service à choisir, Brevo envisagé) et « fausses portes » (rapport PDF, « combien négocier ? », prix envisagé affiché) pour mesurer le consentement à payer.
- Phase 1 (≈ 2 à 3 mois) : fiabiliser (10 conventions principales à la main, paramètres 2027), refonte du parcours, FAQ, mesure d'audience sans cookie, fausses portes. Phase 2 si seuils atteints (hypothèse : ~1 000 simulations/mois et 3 à 5 % de clics sur la fausse porte) : rapport PDF en paiement unique, généré sur l'appareil, débloqué par clé de licence, sans compte (confidentialité préservée) ; micro-entreprise, CGV, relecture juridique avant le premier euro. Phase 3 : compte et sauvegarde, « combien négocier ? », piste B2B (outplacement, CSE en PSE, CGP ; avocats : règles sur l'apport d'affaires à vérifier).
- Paiement unique plutôt qu'abonnement (événement ponctuel). Pas de publicité. Dépôt à passer en privé avant la phase 2.
- Saisies conservées pendant la visite (gratuit) ; d'une visite à l'autre seulement avec la sauvegarde payante (phase 3).

## Refonte du parcours et du panneau (12/12/2026, 23 h)

- Accueil : « Indemnité, chômage, retraite, budget. / Mois par mois, jusqu'au bout. », puis « Faire l'étude complète », puis « Ou seulement : » et trois boutons.
- Études limitées : résultat seul, puis boutons « Continuer avec mon allocation chômage / ma retraite » et « Faire l'étude complète » (dans le panneau et en bas de page) ; les réponses sont conservées et l'utilisateur est amené à la première section nouvelle.
- Épargne : étape 5 dans la colonne de gauche (corrige « je ne trouve pas où saisir mon épargne » et le chevauchement du libellé « À compléter »). Barre de progression : Contrat, Départ, Chômage, Retraite, Épargne.
- Panneau : résultats seulement (titre, 3 chiffres en tuiles sur ordinateur, graphe en escalier, légende, courbe d'épargne, « Il manque… », boutons Continuer). Phrase détaillée et tableau de l'épargne déplacés dans « Le détail » ; curseur de date dans « Votre départ ».
- Ordinateur : panneau à la hauteur de l'écran, graphes dimensionnés pour tenir sans défiler (vérifié à 1440 × 900 ; à 1280 × 760, environ 60 px de défilement restent : secours assumé). Études limitées : espace libre en haut, boutons Continuer en bas.
- Téléphone : la miniature collée en haut affiche le résultat de l'étude choisie.

## Contact, adresses, mesure d'audience (12/12/2026, 23 h 10)

- **Décision révisée par le propriétaire (12/12/2026, vers minuit) : on recueille les adresses email** (« si nous proposons de payer, il faut pouvoir recontacter »), via Brevo, une fois le domaine actif : champ email dans la réponse des fausses portes, case de consentement non cochée, mention RGPD, double confirmation ; ajuster « Confidentialité totale » (seule exception : l'adresse donnée volontairement) ; vérifier si Brevo impose une adresse postale en pied d'email. Le point ci-dessous est remplacé.
- Ancienne décision (remplacée) : pas de collecte d'adresses en phase 1 (clics sur les fausses portes suffisants ; RGPD, tension avec « Confidentialité totale », liste qui vieillit vite). À rouvrir pour recruter des bêta-testeurs ou quand le payant sera daté.
- Adresse de contact au nom de domaine (contact@…), à créer avec la réservation du domaine ; lien « Nous écrire » sans formulaire, adresse légèrement masquée (spam). Annonce du lancement à un correspondant seulement avec son consentement, noté (règle CNIL sur la prospection par email).
- Mentions légales : éditeur non professionnel, identité pouvant être confiée à l'hébergeur seulement (LCEN, à vérifier) ; avec la micro-entreprise : nom, adresse, email, SIRET.
- Fausses portes : « Mon rapport complet (PDF) » dans le panneau (étude complète), « Combien négocier ? » sous le résultat du départ. Au clic : message honnête (pas encore disponible, prix envisagé 29 €, paiement unique), événement compté.
- Mesure d'audience GoatCounter (sans cookie) : compte « maitrisersondepart » créé le 12/12/2026 (tableau de bord https://maitrisersondepart.goatcounter.com), code renseigné dans `window.MESURE.code` (site/index.html). Événements : etude-<étude>, resultat-<étude>, continuer-<de>-vers-<vers>, porte-rapport, porte-negocier. Aucune saisie envoyée ; mention ajoutée dans « Sources et méthode ».

## Périmètre : décisions du 12/12/2026, 23 h 50

- Ordre : 1) contrôle à la main de 10 conventions (2216, 1979, 16, 573, 1596, 1597, 2264, 1090, 2120, 2609 ; 44 en réserve) ; 2) temps partiel (indemnité au prorata, chômage, trimestres retraite) ; 3) CDD si l'audience le justifie. Intérim reporté sans date. Pas de conventions codées à la main au-delà des 47 de la bibliothèque officielle (abandonné : risque d'erreur et maintenance).
- Couverture estimée des 47 conventions : ≈ 10 à 12,5 millions de salariés, soit ≈ 50 à 60 % des salariés du privé (estimation fragile : sources secondaires contradictoires, notamment métallurgie ; chiffre exact possible avec les fichiers Dares par IDCC). Couverture utile plus basse (temps partiel hors périmètre).

## Contrôle de 10 conventions (nuit du 12 au 13/12/2026)

Méthode : texte de l'article lu sur Légifrance (liens dans la bibliothèque officielle), cas calculés à la main, comparés au moteur, puis ajoutés à tests/conventions.test.js (16 cas nouveaux, 133 tests au total).

Trois défauts de notre enveloppe découverts et corrigés (ils touchaient aussi les 37 autres conventions) :
1. **Code IDCC sans zéro initial** : les règles officielles attendent 'IDCC0016', nous envoyions 'IDCC16'. Les 10 conventions de numéro < 1000 (16, 44, 86, 176, 275, 292, 573, 675, 787, 843) n'étaient jamais appliquées : préavis et indemnité au minimum légal. Ex. cadre du transport routier, 20 ans : 17 500 € au lieu de 24 000 €.
2. **Réponses oui/non** : les règles comparent à 'Oui'/'Non' (texte), nous envoyions oui/non (booléen) : une réponse « Oui » n'était jamais reconnue (majorations pour licenciement économique, absences, retraite…). Ex. 2216 cadre licencié économique à 52 ans : 28 500 € au lieu de 34 200 €.
3. **Salaire de référence conventionnel forcé au salaire mensuel** : désormais calculé par la bibliothèque officielle (12 mois identiques au salaire saisi). Conventions en salaire annuel (1606 bricolage, 1672 assurances, 2148 télécoms) : résultat conventionnel 12 fois trop bas auparavant. Banque (2120) : mensualité = 1/13 du salaire annuel (−7,7 %). Exception : 3239 (particuliers employeurs), salaire saisi conservé (la bibliothèque renverrait 0).

Écart avec le texte, corrigé dans notre enveloppe (règle non modifiée) : 2264 hospitalisation privée, cadres, plafond de 12 mois (15 mois au-delà de 15 ans d'ancienneté) absent de la bibliothèque (art. 47, KALIARTI000020981961).

Résultats conformes au texte : 2216, 1979 (toujours sous le légal), 16, 573, 1596, 1597 (toujours sous le légal), 2264, 1090 (identique au légal), 2120, 2609.

Limites connues :
- 2216 cadres, licenciement économique après 50 ans : exclusions de la majoration (reclassement, chômage jusqu'au taux plein, préretraite) non modélisées.
- 1596/1597 : conventions du 7 mars 2018 (sans majoration de 55 ans) applicables aux seuls adhérents, textes de 1990 étendus ailleurs ; sans effet sur le montant, le légal l'emporte dans les deux cas.
- 2120 : primes variables non exclues de la mensualité (légère surestimation si primes).
- 573 cadres : majoration selon l'âge (15 % de 50 à 55 ans, 20 % après 55 ans d'après une source secondaire) non vérifiée sur le texte.
- Les 37 autres conventions : 27 contrôlées la nuit suivante (voir ci-dessous).
- Catégorie demandée une seule fois quand le préavis et l'indemnité la posent avec des libellés différents (correspondance sans majuscules ni accents).

## Contrôle de 27 conventions supplémentaires (nuit du 13/12/2026, branche controle-conventions-2)

Méthode identique (texte Légifrance quand le site répondait, sinon source secondaire citant l'article, signalée dans le test), cas calculés à la main, comparés au moteur ; 45 cas ajoutés dans tests/conventions-lot2.test.js (178 tests au total).

Conformes au texte : 44, 86, 176, 275, 292, 675, 1043, 1351 (légal), 1483, 1486, 1501, 1505, 1516, 1517, 1606, 1672, 1702, 1996, 2098, 2148, 2511, 2596, 2614, 2941, 3043, 3127, 3248.

Corrections :
1. **Journalistes (1480)** : la bibliothèque officielle n'a aucune règle (indemnité légale seule). Or le Code du travail (L7112-3) donne un mois par année ou fraction d'année, 15 mois au plus ; au-delà de 15 ans, une commission arbitrale fixe le montant (L7112-4). Ajouté dans l'enveloppe (src/moteur.js, `journalistes`), licenciement seulement ; au-delà de 15 ans, 15 mois affichés et avertissement. Ex. 20 ans à 3 000 € : 45 000 € au lieu de 17 500 €.
2. **Motif économique** : la question « Le motif du licenciement est-il économique ? » (1501, 1996…) est désormais déduite du motif choisi dans le parcours au lieu d'être posée.
3. Affichage : « convention 0 € » remplacé par « convention sans montant propre » (1351, 1480 avant correction).

Limites relevées (non corrigées) :
- 44 cadres : plafond de 20 mois appliqué majorations d'âge comprises (lecture de la bibliothèque ; le texte ne tranche pas). Avertissement affiché quand le plafond est atteint et que l'âge dépasse 45 ans (« 1 ou 2 mois de plus selon l'autre lecture »).
- 1702 : le complément forfaitaire du licenciement économique est ajouté quel que soit le motif ; sans effet, le légal l'emporte toujours.
- 1266 : vérifié, pas d'indemnité en cas de faute grave ou lourde (art. 14), simulateur conforme. (Une décision citée par Tissot sur le maintien de l'indemnité des cadres en cas de faute grave concerne les transports urbains, IDCC 1424, hors des 47.)
- 176 : règles transitoires (entrée avant le 01/07/2019, notification avant le 30/06/2026) produisent des erreurs d'unité dans la bibliothèque ; sans effet après le 30/06/2026.
- Journalistes : rupture conventionnelle et inaptitude professionnelle laissées au régime général (jurisprudence à vérifier).
- Non contrôlées à la main : 787, 843, 1518, 1527 (« identique au légal » dans la bibliothèque), 1147, 1740, 3239, 1404 (SEDIMA, CDI d'opération).

## Travaux autonomes du 13/12/2026 matin (branche travaux-13-12, fusionnée et publiée le 13/12/2026)

1. **Paramètres 2027** : PASS 2027 = 48 900 € (arrêté du 18/11/2026, JO du 28/11/2026), PASS désormais daté (`passAnnee`) pour le plafond du salaire de référence du chômage et la fiscalité de l'indemnité ; `RETRAITE.pass.valeur` = dernier connu pour les projections. Avertissement affiché pour une indemnité versée à partir du 01/01/2027 (budget 2027 en navette : plafond unique d'exonération d'un PASS voté au Sénat le 09/12/2026 ; l'Assemblée avait exclu les licenciements ; règles 2026 appliquées). CSP : aucune prolongation 2027 publiée au 13/12/2026 (la note existante s'affiche pour une fin de contrat après le 31/12/2026).
   Restent à intégrer à leur publication : Smic 2027 (seuil de validation d'un trimestre, 150 h × Smic ; Smic à 12,31 € depuis le 01/06/2026 ; une hausse au 01/12/2026 est annoncée par une source secondaire, non vérifiée), coefficients de revalorisation Cnav 2027 (circulaire fin décembre), diviseur du différé spécifique 2027 (Unédic, janvier), grille du taux neutre 2027 (loi de finances), prix d'achat du point Agirc-Arrco 2027, issue du budget 2027 sur les indemnités.
2. **Temps partiel** (src/temps-partiel.js) : indemnité de licenciement et de rupture conventionnelle au prorata (L3123-5 ; Cass. soc. 10/03/1988 pour le conventionnel) : calcul sur l'équivalent temps plein puis × ancienneté pondérée ; allocation chômage : coefficient temps partiel sur la partie fixe et l'allocation minimale (règlement, art. 15). Saisie : bloc repliable dans l'étape Contrat (taux actuel et date, une période passée facultative). Hors champ : congé parental partiel et mi-temps thérapeutique (à saisir comme du temps plein, CJUE 08/05/2019). Non traité : plancher de dégressivité en temps partiel, temps partiel avant l'entrée (CDD antérieurs).
3. **Conventions restantes** : 787, 843, 1518, 1527 (= légal), 1147, 1740 (sous le légal) contrôlées ; 3239 (particuliers employeurs, ≈ légal) et 1404 (CDI d'opération SEDIMA, indemnité propre de fin d'opération) non approfondies. Les 47 sont désormais toutes passées en revue.
4. **FAQ** : brouillon dans docs/faq-brouillon.md (non publié), points « À TRANCHER » pour le propriétaire.
5. **Collecte d'emails** : formulaire prêt sous les fausses portes, désactivé (`window.COLLECTE.action` vide) : email, case de consentement non cochée, champ piège anti-robots, mention RGPD, double confirmation côté Brevo ; mention « Confidentialité totale » complétée automatiquement quand la collecte est active. À faire par le propriétaire : compte Brevo, authentification du domaine, formulaire double opt-in, puis renseigner `action`, `responsable`, `contact`.
6. 195 tests au total (cas de référence temps partiel, PASS daté, 6 conventions) ; 206 après le CDD.

## CDD et accueil (13/12/2026, fin de matinée, même branche travaux-13-12)

- **FAQ (décision du propriétaire)** : la publier dès que la collecte d'emails et l'adresse contact@ existeront (elle les mentionne), pas avant. Corrections du propriétaire intégrées (fiabilité sans le mot « estimations », « comme le prévoit la loi, la plus favorable des deux », brut/net, limites réduites, rubrique « Nous écrire »). Proposé, non décidé : un lien « Une suggestion ? Écrivez-nous » sous le résultat et en pied de page.
- **CDD** (src/cdd.js, tests/cdd.test.js, 12 cas) : type de contrat CDI/CDD à l'étape Contrat ; nature (remplacement-accroissement, saisonnier, d'usage), terme, total des salaires du contrat ; motifs propres (terme, commun accord, rupture par l'employeur, faute grave, force majeure, à l'initiative du salarié, départ pour un CDI) ; proposition de CDI acceptée ou refusée, deuxième refus en 12 mois. Indemnité de fin de contrat 10 % (L1243-8), exclusions L1243-10, taux conventionnels des CDD d'usage par la bibliothèque officielle (question posée quand la convention prévoit plusieurs variantes, ex. Syntec) ; dommages-intérêts L1243-4 (salaires jusqu'au terme) ; congés au dixième indemnité comprise (L1242-16) ; indemnités imposables et soumises à cotisations (net ≈ 77 % du brut) ; pas de différé spécifique ; chômage selon le motif (Unédic, France Travail). Non traité : inaptitude en CDD, CDD à objet défini, contrats aidés, plusieurs CDD successifs, intérim.
- **Accueil** : écran sombre homogène sur une seule hauteur d'écran (pied de page compris), contenu centré ; vérifié iPhone 390×844, iPad 820×1180 et paysage, Mac 1440×900, PC 1920×1080 : page exactement à la hauteur de l'écran.

## Étapes plus lisibles (13/12/2026, soir, branche etapes)
- Demande du propriétaire : mieux voir le déroulé et la progression, sobrement. Recommandation suivie : variante B légère. Constat en chemin : le fil de progression (barre « Contrat · Départ · Chômage · Retraite · Épargne », segments faits / en cours) existait déjà dans la barre collante ; il restait la numérotation et la délimitation.
- Numérotation calculée selon le scénario : « Étape 2 sur 5 » (parcours), « Étape 2 sur 2 » (indemnité) ; elle était fixe et incohérente (« Étape 1, Étape 2, Après le contrat, Plus tard, Étape 5 »). « Le détail » devient « Pour aller plus loin », hors numérotation.
- Chaque étape dans une carte : cadre gris fin (var(--trait)), coins arrondis 18 px, aucune couleur ajoutée ; « ✓ rempli » (vert sobre) dans l'en-tête quand l'étape est remplie (même règle que le fil).

## Débogage 2 (13/12/2026, fin d'après-midi, branche debogage-2, travail autonome ; fusionnée et publiée le 13/12 vers 20 h avec l'accord du propriétaire)
- 3127 sous 6 mois d'ancienneté : la question d'ancienneté du préavis n'est plus posée. Une ancienneté inférieure à toutes les tranches de la bibliothèque = pas de préavis conventionnel (Code du travail numérique, contribution 3127, vérifié le 13/12/2026) : minimum légal retenu, note « Votre convention ne prévoit pas de préavis pour moins de 6 mois… ». Générique (enveloppe dans src/moteur.js, bibliothèque non modifiée). Tests : 3127 personnel et démission à 3 mois, 3127 à 6 mois et 2 ans ; test global étendu à une entrée de 2,5 mois pour les 47 conventions.
- Panneau budget sur ordinateur : la place prise hors graphes était estimée (520 px) au lieu d'être mesurée ; à 1280 × 760 le graphe tombait à 100 px (étiquette « Vos dépenses » perdue) et le panneau débordait quand même. Désormais mesurée après remplissage ; hauteurs lisibles minimales (150 / 110 px), le panneau défile en dessous. Décision prise : lisibilité plutôt que « tout sans défiler ». Constat : à 1440 × 900, ≈ 70 px restent à faire défiler (rapport PDF et question « utile ? » sous le pli) ; à 1920 × 1080, tout tient. À trancher par le propriétaire si gênant (compacter la légende ou sortir la question « utile ? » du panneau).
- Étiquettes du graphe : « Vos dépenses » ne chevauche plus le montant de la retraite (place vérifiée, sinon au-dessus de la ligne à droite) ; « Sans revenu · N mois » raccourci en « Sans revenu » s'il déborde ; montant d'une barre étroite déplacé au-dessus de la ligne des dépenses s'il tombait dessus, jamais rogné à gauche.
- Cartes de chiffres (ordinateur) : « Chômage / mois » sur une ligne (les trois cartes perdaient 19 px).
- Accords : « 2 semainess » → « 2 semaines » (unité déjà au pluriel dans la bibliothèque) ; « décote de 1 trimestres » → « 1 trimestre ».
- Question « utile ? » sur une ligne sur ordinateur.
- Campagne de 15 profils (10 anciens + 3127 à 3 mois, journaliste 20 ans, bâtiment 4 mois démission, pharmacie RC 59 ans, propreté inaptitude non pro) sur iPhone 390, iPad 820, Mac 1440 : aucune erreur JavaScript, aucun NaN, aucun débordement horizontal.
- Constaté (corrigé le soir même, voir « Retraite par défaut au taux plein ») : profil propreté, 62 ans 7 mois, inaptitude non pro : la retraite par défaut est l'âge légal avec 1 trimestre de décote (mars 2027) alors que le chômage pourrait courir jusqu'au taux plein (juin 2027) ; la phrase coupe le chômage à la retraite. Faut-il choisir par défaut l'âge du taux plein quand le chômage le permet ?
- Scénario de la vidéo d'accueil : docs/video-scenario.md (75 s, 9 plans, profil fictif, points à trancher).

- 13/12/2026, 21 h 32 : badge « BÊTA » supprimé de l'en-tête (décision du propriétaire, branche sans-beta, fusionnée et publiée).

## Vidéo de démonstration sur l'accueil (13/12/2026, 23 h 45, branche video-accueil, fusionnée et publiée avec l'accord du propriétaire)
- Décisions du propriétaire : pas de lancement automatique ; téléphone = bouton « ▶ Voir la démo · 1 min » sous « Faire l'étude complète » ; tablette en portrait = vignette sous les boutons ; ordinateur et tablette en paysage = deux colonnes, vignette verticale à droite ; fermeture par Échap (clavier) et croix sur tous les appareils (aussi : toucher à côté, fin de la vidéo).
- site/video/demo.mp4 (v7 validée le 14/12/2026 : nouvelle fin avec logo, « Testez gratuitement », domaine, mention de confidentialité, fondu au noir ; 68,6 s, 5,4 Mo, lecture progressive) et demo-affiche.jpg (14/12/2026, demande du propriétaire : histogramme complet des revenus, image à 39 s, légende du bas masquée ; avant : dernière courbe). preload="none" : rien n'est téléchargé avant le clic (vérifié). Événements GoatCounter : video-ouverte, video-fin.
- Vérifié (Chromium) : iPhone 390×844, iPad portrait et paysage, Mac 1440×900, 1280×760, 1920×1080 : accueil à la hauteur de l'écran, ouverture, fermeture par Échap, croix et toucher à côté, aucune erreur. Petit iPhone 375×667 : dépassement aggravé (860 px au lieu de 804).
- La vidéo est publique (c'est son rôle) ; son scénario et ses outils restent dans le dépôt privé de notes.

## Étapes et congés (13/12/2026, 23 h 10, branche etapes-conges, fusionnée et publiée avec l'accord du propriétaire)
- Numérotation des étapes : le total comptait les seules sections déjà dévoilées (« Étape 1 sur 1 », puis « 1 sur 2 » au début de l'étude complète). Le total suit désormais l'étude choisie : 5 (complète), 2 (indemnité), 3 (chômage, retraite). Vérifié dans Chromium pour les quatre études, sans erreur.
- Congés lus sur le bulletin (12,5 jours au lieu de 37,5 sur le bulletin fictif de la vidéo) : pas un défaut du site. Le PDF fictif plaçait des valeurs hors de la page, ignorées à la lecture ; regénéré dans une page plus large, il donne bien 37,5 jours.

## Titre de l'accueil et pied de page (13/12/2026, 20 h 45, branche accueil-titre, fusionnée et publiée vers 21 h 15 avec l'accord du propriétaire)
- Constat (retour d'une proche du propriétaire) : « Pouvez-vous vous permettre de partir ? » se comprend « partir en vacances ». Décision du propriétaire : titre « Pouvez-vous vous permettre de quitter votre emploi ? » ; sous-titre explicatif « Licenciement, rupture conventionnelle ou démission : estimez votre indemnité, votre chômage et votre retraite, et voyez jusqu'à quand votre épargne tient. » (à reprendre dans la vidéo). Balise title mise à jour.
- Description pour les moteurs de recherche : « gratuit » retiré (décision : ne pas parler de gratuité).
- Pied de page : ligne au-dessus des mentions avec « Questions fréquentes » et « Nous écrire » en plus gros (15,5 px, gras) ; « À propos » reste dans la ligne des mentions (choix du propriétaire). Clics comptés dans GoatCounter : lien-faq, lien-ecrire.
- Vérifié en captures : accueil toujours à la hauteur exacte de l'écran (iPhone 390×844, iPad 820×1180, Mac 1440×900), aucune erreur. Titre sur 4 lignes sur iPhone.
- Proposé, non décidé : lien « Questions fréquentes » sous les boutons de l'accueil.
- Retouches demandées (20 h 50) : ligne « Règles officielles · Calcul sur votre appareil · En savoir plus » supprimée de l'accueil ; « Estimation indicative, sans valeur juridique » supprimée du pied de page (l'avertissement reste dans « Sources et méthode » et les mentions légales ; revient sur la décision « reste visible sans clic ») ; « À propos » retiré du pied de page (accessible depuis la FAQ seulement) ; pied centré : « Questions fréquentes · Nous écrire », puis « Confidentialité totale · Mentions légales · Sources et méthode » sur une ligne (12 px sous 400 px de large, 11,5 px sous 380 px). Accueil et page de calcul.
- Accueil aéré sur grand écran (20 h 57, demande du propriétaire sur iPad : haut très vide, beaucoup de place en bas) : titre, sous-titre, boutons et écarts proportionnels à la hauteur d'écran (clamp en vh), renforcés en portrait de tablette (≥ 700 px de large et ≥ 1000 px de haut : titre jusqu'à 84 px, sous-titre 23 px). iPhone quasi inchangé. Vérifié : iPad portrait et paysage, Mac 1440×900, iPhone 390×844, toujours à la hauteur de l'écran. Choix du propriétaire : avertissement juridique et « À propos » laissés hors du pied de page.
- Constat préexistant : sur petit iPhone (375×667, SE), l'accueil dépasse la hauteur de l'écran (768 px sur main, 804 px avec le nouveau titre).

## Retraite par défaut au taux plein (13/12/2026, soir, branche retraite-taux-plein, fusionnée et publiée à 20 h 34 avec l'accord du propriétaire)
- Décision du propriétaire (13/12, 20 h 22) : quand le chômage couvre l'attente jusqu'au taux plein (maintien, ou droits qui vont au-delà), le départ sans décote est proposé par défaut au lieu de l'âge légal avec décote.
- Moteur : `simuler` calcule la date du taux plein (déjà utilisée pour arrêter ou maintenir le chômage) et la passe à `estimerRetraite` (`departTauxPlein`), qui ajoute une ligne « Taux plein » (motif `taux-plein`) si elle ne coïncide avec aucune ligne existante. `departParDefaut` (exportée) : taux plein, sinon âge légal ; utilisée par la frise et par la page.
- Page : sans choix de l'utilisateur, le départ retenu est recalculé à chaque saisie (avant, l'âge légal était mémorisé au premier calcul et ne suivait plus les changements) ; un âge touché dans le tableau l'emporte toujours.
- Pas de changement : tous les trimestres à l'âge légal, chômage fini avant le taux plein sans maintien, reprise d'emploi.
- tests/retraite-taux-plein.test.js (5 cas, profil fictif calculé à la main). 283 tests.
- Vérification légère : tests et syntaxe de la page ; pas de contrôle visuel (à faire par le propriétaire sur le site après fusion, ou sur demande).

## Planning révisé (13/12/2026, 15 h 35, validé par le propriétaire)
1. CSP : vérifié le 13/12 — prolongé jusqu'au 31/12/2026 seulement (avenant n° 11 agréé le 24/12/2025) ; aucune prolongation 2027 trouvée (les précédentes ont été signées fin novembre et agréées fin décembre). Le site le signale déjà (note « Le CSP n'est prolongé que jusqu'au… calcul fait comme s'il était reconduit », parametres.js vérifié le 13/12). **À revérifier vers le 28/12/2026.**
2. Finitions : FAQ et « Nous écrire » (branche `faq-utile`), question « utile ? » (même branche) ; propriétaire : redirection .com → .fr, contact@ dans Mail, exclusion GoatCounter (iPhone, iPad et Mac faits le 13/12), recherche INPI.
3. Débogage : 1280×760, 3127 sous 6 mois, libellés du graphe, passe du propriétaire sur ses appareils.
4. Vidéo d'accueil (60-90 s, ouverte au clic, musique du propriétaire : droits commerciaux à vérifier) ; scénario à valider d'abord.
5. Audience (stratégie + tests utilisateurs observés).
6. Janvier 2027 : paramètres 2027.
7. Version payante, si les fausses portes montrent un intérêt (fin de l'anonymat, statut, CGV, paiement).
- Indépendants et professions libérales : écartés pour l'instant (13/12) — l'indemnité, le préavis et les conventions ne s'appliquent pas ; ATI ≈ 600-800 €/mois 6 mois sous conditions strictes ; retraite des libéraux : 10 sections CNAVPL + CNBF, coût élevé. À reconsidérer si la demande apparaît sur contact@ ; option légère : page d'information sans calcul. Polypensionnés salariés : à envisager plus tard.

## Curseur de date dans le panneau budget (14/12/2026, 12 h 30, branche `curseur-panneau`, fusionnée et publiée avec l'accord du propriétaire)
- Demande du propriétaire : voir directement l'effet d'un départ plus tardif. Décision : déplacer le curseur (pas de doublon) de l'étape Départ vers le panneau budget, sous les graphes, avant « Mon rapport complet ». La pastille « Date testée » reste au-dessus du résultat de l'étape Départ.
- Libellé « Et si vous partiez à une autre date ? » ; date selon le motif (Notification, Démission, Rupture, Fin du contrat le …).
- Ordinateurs peu hauts (≤ 920 px) : version compacte (une ligne date + « ↺ revenir », question lue seulement par les lecteurs d'écran, bornes masquées) ; minimums des graphes abaissés (escalier 125 → 110 px, épargne 100 → 90 px).
- Mesuré (profil fictif, épargne épuisée) : 1440 × 900 tout tient ; 1280 × 760, le curseur est visible sans défiler, « Mon rapport complet » et « utile ? » dépassent de 78 px (20 px avant). iPhone 390 × 844 et iPad 820 × 1180 : version complète, aucune erreur.
- Connu, préexistant : sur le graphe d'épargne, « Épuisée en … » peut chevaucher le libellé « retraite ».

## Lisibilité des montants (14/12/2026, midi, branche `affichage-impot-aide`, fusionnée et publiée à 12 h 19 avec l'accord du propriétaire ; d'après une revue externe)
- Décisions du propriétaire : oui aux points 1 (libellés impôt), 2 (détail des congés), 3 et 4 (seulement quand ils s'appliquent), 7 (taux constant, discret), 9 (France Travail, seulement quand il s'applique), 10 (« ? » à toucher), 11 (lien vers le relevé, discret). Non : inflation (pas de mention), aide sur le champ épargne, explication de la décote, calendrier après 2028. Consigne : le site doit rester simple.
- Montants : avec un taux d'impôt (saisi ou estimé), chômage et retraite affichés après impôt en premier (« par mois, après impôt »), le chômage rappelle le montant avant impôt en une ligne ; sans taux : « avant impôt ». Total du chômage après impôt, période par période. La bulle de « après impôt » dit que le taux reste constant dans la simulation.
- Départ : préavis payé et congés avec « ≈ X € net avant impôt » (hypothèse netSurBrut 77 %, exportée `NET_SUR_BRUT_ESTIME`) ; congés : « N jours × salaire mensuel ÷ 21,67 jours ouvrés » (CDD : 10 % des salaires et de l'indemnité de fin de contrat).
- Épargne : ligne « Versé à la fin du contrat, avant impôt » (indemnité, préavis, congés : seuls les montants non nuls ; ligne absente s'il n'y a rien) ; sous-titre d'épuisement avec l'âge (« À 58 ans et 4 mois, 68 mois avant votre retraite »), si la date de naissance est connue.
- « Sans revenu avant la retraite » : bulle France Travail (inscription pour valider les trimestres, 1 an, 5 ans dès 55 ans avec 20 ans de cotisation après un chômage indemnisé), seulement s'il y a des mois sans revenu et une retraite.
- Termes expliqués : pointillé remplacé par une icône « ? » ; bulle ouverte au toucher (second toucher ou toucher ailleurs : fermée), au survol sur ordinateur seulement, au clavier ; décalée vers la gauche près du bord droit (débordait de l'écran).
- Retraite en estimation rapide : lien « Importer votre relevé de carrière, plus précis › » sous la pastille « Fiabilité faible ».
- Vérifié : 291 tests ; captures iPhone 390×844 (Chromium) d'un profil fictif, aucune erreur. Pas encore vérifié sur iPad ni Mac.
- Connu : sur iPhone, l'icône « ? » d'« Allocation chômage » passe à la ligne dans le tableau.

## Reprise de la prochaine séance (état au 14/12/2026, 0 h 40)
- Publié (14/12, vers 0 h 15, workflow réussi, 291 tests) : référencement lot 1, icône, page 404, vidéo v7, affiche histogramme. Vérifié en ligne : titre, robots.txt, sitemap.xml, partage.jpg, favicon, 404 (statut 404), vidéo 68,6 s.
- Search Console (14/12/2026, 15 h) : propriété « Domaine » validée (TXT chez OVH) ; sitemap envoyé par son adresse complète (https://maitrisersondepart.fr/sitemap.xml ; « sitemap.xml » seul est refusé pour une propriété Domaine), statut « Impossible de récupérer » juste après l'envoi alors que le fichier répond 200 au robot Google (statut d'attente fréquent, à revoir sous 72 h) ; test en direct de l'accueil : accessible, indexable, vidéo détectée ; indexation demandée. Point Search Console à faire vers le 21/12.
- À faire, référencement : option Bing Webmaster Tools ; mesure PageSpeed Insights en ligne ; puis lot 2 (une page par convention, attention aux pages trop semblables) et lot 3 (pages thématiques : chômage des seniors, âge de départ, montant de la retraite…), à orienter avec les requêtes de Search Console.
- Panneau budget sur ordinateur peu haut (14/12/2026, 0 h 50, branche `panneau-ecrans-bas`) : débordait encore de 207 px à 1280 × 760 et 67 px à 1440 × 900 (épargne, rapport et « utile ? » sous le pli). Sous 920 px de haut : légende des phases repliée derrière « Détail des phases › » (ouverte à la demande, le panneau défile alors), titre en 21 px sur une ligne, marges resserrées, minimums des graphes 125 / 100 px. Mesuré : tout tient sans défiler à 1280 × 760, 1366 × 768, 1440 × 900 et 1920 × 1080 ; téléphone et tablette inchangés ; aucune erreur. Le compteur d'étapes était déjà correct (corrigé le 13/12 : 1 sur 5, 1 sur 2, 1 sur 3) ; la mention « Étape 1 sur 1 » dans la liste à faire était périmée, comme « 3127 sous 6 mois » (corrigé le 13/12).
- À faire, débogage connu : contrôle approfondi 3239 et 1404 ; plancher de dégressivité à temps partiel ; CDD (inaptitude, objet défini, successifs) ; intérim.
- Propriétaire : réglages Emails de GitHub (adresse privée) ; retours des 2 premiers testeurs.
- Ensuite : stratégie d'audience ; paramètres 2027 dès publication (Smic, coefficients Cnav, budget 2027 et indemnités, CSP, taux neutres, Agirc-Arrco) ; avant le payant : hébergement privé (Cloudflare Pages ou Netlify), identification de l'éditeur, statut, CGV, paiement.

## Référencement, lot 1 : bases techniques (13/12/2026, nuit, branche `referencement-lot1`)
- `site/robots.txt` (tout autorisé, annonce le sitemap) et `site/sitemap.xml` (accueil, FAQ, À propos ; mentions légales et nouveau.html exclues). Ajouter toute nouvelle page indexable au sitemap (le test le vérifie pour celles qui y sont).
- Canoniques absolues, Open Graph et carte Twitter sur accueil, FAQ, À propos ; image de partage `site/partage.jpg` (1200×630, B · Nuit, frise préavis / attente / chômage / retraite).
- Descriptions : ajoutées à À propos et Mentions légales ; celle de l'accueil raccourcie à 157 caractères (Google coupe vers 155-160) : « Licenciement, rupture conventionnelle, démission : estimez indemnité, chômage et retraite selon les règles officielles, et jusqu'à quand votre épargne tient. » (« sans inscription » retiré).
- nouveau.html : noindex (redirection conservée), canonique relative retirée (noindex et canonique se contredisent). Mentions légales : noindex conservé.
- Données structurées : WebSite + WebApplication sur l'accueil (sans prix : pas de « gratuit ») ; FAQPage sur la FAQ, générée depuis les `<details>` par `npm run faq` (scripts/faq-donnees.mjs ; « Nous écrire » écartée). À relancer après toute modification de la FAQ, sinon le test échoue. Réserve : Google n'affiche plus guère les FAQ enrichies hors sites officiels ou de santé ; l'intérêt est surtout la lisibilité par les moteurs et assistants.
- Icône du site (14/12/2026) : logo de l'en-tête (cercle et courbe montante, bleu ciel) sur carré bleu nuit, trait épaissi aux petites tailles (une première version « M » a été remplacée : elle ignorait le logo existant) ; favicon.ico (16/32/48), icone-192/512.png, apple-touch-icon.png (180, carré : iOS arrondit), site.webmanifest ; déclarée sur toutes les pages (liens absolus). Google affiche l'icône dans les résultats mobiles.
- Page 404.html (14/12/2026) : fond nuit, « Cette page n'existe pas », bouton « Ouvrir le simulateur », liens FAQ et À propos ; noindex ; liens absolus (servie à n'importe quelle adresse).
- Performance mesurée localement (14/12/2026, Lighthouse 12 mobile, serveur gzip comme GitHub Pages) : score 87 à 92, affichage du contenu principal 1,2 à 1,3 s, mise en page stable (CLS 0), blocage 350 à 510 ms (moteur.js : 2,9 Mo bruts, 265 Ko compressés, analyse et exécution ~0,5 s). Pas d'action ; à confirmer en ligne avec PageSpeed Insights. Piste si besoin : charger le moteur en différé. Accessibilité, bonnes pratiques et SEO : 100.
- tests/referencement.test.js (8 tests). 291 tests au total.
- Titre de l'accueil (14/12/2026, choix délégué par le propriétaire) : « Simulateur fin de carrière : indemnité, chômage, retraite » (57 caractères, sans le nom du site : Google affiche le nom séparément, via les données WebSite). Ancien titre (76 caractères, coupé) : « Maîtriser son départ · Pouvez-vous vous permettre de quitter votre emploi ? », conservé comme og:title pour le partage. Mots-clés du propriétaire non placés dans le titre (senior, montant, âge de départ) : pour les pages thématiques du lot 3.
- À faire par le propriétaire : Search Console (propriété « Domaine », enregistrement TXT dans la zone OVH), puis soumettre sitemap.xml ; option Bing Webmaster Tools (import depuis Search Console).

## FAQ, « Nous écrire », avis « utile ? » (13/12/2026, branche faq-utile)
- site/faq.html, tirée de docs/faq-brouillon.md (désormais la source ; reporter toute modification dans les deux). Corrigé avant publication : « contrôlées à la main » → « passées en revue, la plupart contrôlées à la main » (3239 et 1404 non approfondies) ; « complétée et corrigée » → « complétée (journalistes) » (cohérent avec les mentions : bibliothèque réutilisée sans modification) ; net après impôt : taux saisi, sinon grille du taux neutre.
- Pied de page : Questions fréquentes · À propos · Nous écrire · Mentions légales ; adresse assemblée par JavaScript (absente en clair de faq.html ; elle reste lisible dans les mentions légales et dans la configuration COLLECTE).
- Sous le résultat (carte budget) : « Ce résultat vous a-t-il été utile ? Oui / Non », compté `utile-oui|non-<étude>` dans GoatCounter, sans donnée personnelle ni texte libre ; « Non » invite à écrire.

## Brevo et collecte d'emails (13/12/2026, après-midi, branche collecte-brevo)
- Brevo configuré par le propriétaire, guidé pas à pas : domaine authentifié (code Brevo, DKIM brevo1/brevo2, DMARC p=none), expéditeur unique « Maîtriser son départ » <contact@…> (l'expéditeur Hotmail a été supprimé : anonymat).
- Liste « Site – à prévenir » (#3). Formulaire « Site – inscription » : pleine page, email seul, double confirmation (modèle n° 4), pas de reCAPTCHA (script Google, cookies) : champ piège + double confirmation à la place, à revoir si spam.
- Modèle n° 4 : objet « Confirmez votre inscription à Maîtriser son départ », aperçu « Un clic pour confirmer votre adresse », **adresse de réponse contact@** (elle était vide, donc Brevo répondait vers le Hotmail personnel : corrigé). Pied d'email : logo Brevo seul, aucune adresse postale (vérifié). À vérifier aussi pour toute future campagne : adresse de réponse.
- Test de bout en bout (13/12, 15 h) : OVH reçu en boîte de réception, confirmation OK. Hotmail : « Délivré » selon Brevo mais jamais affiché (filtrage Microsoft probable, domaine neuf, hypothèse). Message du site complété par « regardez dans vos courriers indésirables ». contact@ reste inscrit dans la liste comme témoin.
- Code (branche `collecte-brevo`) : `window.COLLECTE` renseigné (adresse sibforms, responsable « l'éditeur du site », contact@) ; OPT_IN vérifié sur la page mais retiré de l'envoi (inconnu de Brevo) ; champ email en boîte blanche (il était invisible sur fond sombre) ; mention « Confidentialité totale » version collecte garde la phrase GoatCounter ; mentions légales : contact@ affiché, paragraphe Brevo visible. Envoi contrôlé dans Chromium avec interception (EMAIL, champ piège, locale ; pas d'OPT_IN). Envoi réel depuis le site non testable depuis l'atelier : à faire par le propriétaire après publication, avec une adresse non Microsoft.
- Fusionnée dans main et publiée le 13/12/2026 vers 15 h 20 avec l'accord du propriétaire (275 tests, workflow réussi). Test réel depuis le site réussi (13/12, 15 h 24 : email de confirmation reçu sur contact@).
- Ensuite : FAQ (docs/faq-brouillon.md) publiable, lien « Nous écrire ».

## Reprise de la prochaine séance (état au 13/12/2026, 11 h)

- Branche `travaux-13-12` fusionnée dans `main` avec l'accord du propriétaire (commit d5ad4bf) et publiée : accueil plein écran, CDD, temps partiel, plafond 2027. 206 tests passent, workflow réussi. FAQ et collecte d'e-mails toujours hors ligne (en attente de Brevo et de contact@).
- Branche `lisibilite-detail` (13/12, fusionnée et publiée à 11 h 35) : la phrase de synthèse de « Le détail » était gris clair sur blanc (couleurs prévues pour le fond nuit, défaut présent depuis la refonte B · Nuit) ; elle passe en gris foncé avec chiffres en encre. Les sections ne passent plus sous la barre collée quand on y saute (scroll-margin-top calé sur la hauteur de la barre).
- Branche `retraite-rapide` (13/12, fusionnée et publiée à 11 h 57 après contrôle iPhone, iPad, Mac), d'après une capture du propriétaire :
  - estimation rapide sans « âge du premier emploi » : la retraite valait NaN € (trimestres NaN), sans barres de retraite dans le graphe. Le moteur ignore désormais la retraite tant que cet âge manque (test dans trajectoire.test.js) ; le champ est signalé « À compléter » et compté dans « Il manque N informations » ;
  - « À compléter » chevauchait les libellés longs sur iPhone : il est placé sur la ligne du champ, à droite ;
  - années du graphe « Vos revenus » illisibles sur 13 ans : une année sur 2 ou 5 selon la place ;
  - bandeau « Épargne : elle tient » sans dépenses saisies : le calcul d'épargne exige désormais les dépenses ; sans date de retraite, le bandeau dit « Retraite à estimer : étape 4 » (il affichait à tort « 12 mois sans revenu avant la retraite », la frise s'arrêtant 12 mois après le chômage) ; titre « Votre épargne tient sur la période affichée » dans ce cas.
  - (même branche, demandé par le propriétaire avant fusion) import ou saisie, au choix et explicitement : contrat, date de naissance remontée à côté du type de contrat (absente du bulletin), tuile « Importer mon bulletin… Remplit pour vous la date d'entrée, la convention et le salaire », séparateur « ou remplissez vous-même » (devient « lu sur votre bulletin, à vérifier » après lecture) ; retraite, « Choisissez une méthode, une seule suffit », les autres tuiles disparaissent une fois la méthode choisie (lien « Changer de méthode »), bouton « Choisir mon relevé (PDF) » au lieu du champ fichier brut. « Confidentialité totale » remplacé dans les tuiles par « Le fichier reste sur votre appareil ».
  - questions d'ancienneté du préavis conventionnel posées malgré les dates (1596, 1597, 1702, 1740, 2596, 1505, 573, 1518, 1483, 2264, 1516, 2098, 1351, 2148) : l'analyse des tranches reconnaît « X ou moins », « jusqu'à X », les jours, et les bornes incluses ou exclues. Test global sur toutes les conventions (tests/anciennete-auto.test.js). Limite : sous 6 mois d'ancienneté, 3127 n'a pas de tranche et la question reste posée.
- Débogage ciblé du parcours principal (13/12, branche `debogage-parcours`, fusionnée et publiée à 12 h 38). Campagne de 10 profils fictifs (outils hors dépôt), iPhone simulé sous Chromium (WebKit non installable : téléchargement bloqué). Corrigé :
  - collision de clés préavis / indemnité (même règle, choix différents) : la catégorie du préavis (« Techniciens ») était transmise à l'indemnité, qui retenait 0 € de convention sans le dire (banque 2120 : 93 000 € au lieu du légal 51 833 € pour un technicien en licenciement économique, calcul à la main dans tests/categories.test.js ; aussi 573, 1266, 1483, 1606, 1672, 2511, transport aérien sol). Réponses hors choix écartées ; reprise cadre / non-cadre quand elle est sûre ; plusieurs valeurs par clé transmises par l'interface (une par calcul), plus de boucle ;
  - métallurgie : question « licencié pour absences prolongées ? » répondue Non pour tout motif autre que personnel ;
  - épargne épuisée : plus de soldes négatifs affichés (« Point bas −623 285 € ») ; date d'épuisement, manque à financer d'ici la retraite et après ; le rendement ne s'applique plus au solde négatif ;
  - rupture conventionnelle : aide sous la date (au plus tôt environ 5 semaines après la signature, L1237-13 et L1237-14).
  - Tranché par le propriétaire (13/12, 12 h 18) : retraite à plus de 10 ans de la fin du contrat (SEUIL_RETRAITE_LOINTAINE) → pas de projection jusqu'à elle ; frise arrêtée un an après le chômage (ou le contrat), phrase qui le dit, réglette « après la retraite » masquée, bandeau « Épargne : elle tient, 1 an après le chômage » ; à l'étape retraite, mention « Calcul sans nouvel emploi d'ici votre départ ». Seuil de 5 ans écarté : il aurait privé les 55-60 ans (public principal) de la projection jusqu'à la retraite.
- Graphes (13/12, 12 h 30, décision du propriétaire après maquettes : variante B, escalier + dépenses + épargne, déjà présente dans le panneau budget) : le graphe en barres mois par mois de « Le détail » est supprimé (doublon, illisible sur iPhone) ; section renommée « Vos chiffres en détail ». Panneau budget amélioré : période « Sans revenu · N mois » nommée dans le graphe, repère « Indemnité X € » au versement, étiquette « Vos dépenses X €/mois », montant des barres étroites, date d'épuisement et « À la retraite : manque X € » sur la courbe. Champ épargne vide ≠ 0 € : vide, pas de courbe (invite « Indiquez votre épargne ») mais ligne des dépenses affichée ; 0 saisi, courbe depuis 0 €.
- Branche `panneau-en-bas` (13/12, fusionnée et publiée à 12 h 50) : retour du propriétaire sur son cas réel (bulletin importé, retraite rapide : « ça marche nickel ») ; arrivé au bas du formulaire, pas de résultat (panneau en haut sur téléphone). Décision : sous 1000 px de large (téléphone, tablette en portrait), le panneau budget passe après l'étape Épargne, avant « Vos chiffres en détail » (CSS : flex + display: contents, ordre) ; le bandeau fixe donne le chiffre clé pendant la saisie. Au choix de l'objectif sans résultat, arrivée sur l'étape 1 (et non plus sur le panneau). Ordinateur inchangé (colonne de droite).
- Branche `comparaison` (13/12, fusionnée et publiée à 13 h 12), retour du propriétaire sur « Comparer trois dates de départ » : colonnes « Aujourd'hui », « Date saisie » (seulement si différente d'aujourd'hui), « Au plus tôt » (ex-« Équilibre », seulement si elle existe et diffère) ; explication au-dessus du tableau (dont « Aucune date de départ d'ici 10 ans… Réduisez cet horizon ou vos dépenses ») ; différé sur une seconde ligne. Vérifié : un départ repoussé compte bien l'épargne accumulée pendant les années travaillées.
- Mentions légales (13/12, 13 h 15) : absentes du site (constat). Page site/mentions-legales.html (branche `mentions-legales`, publiée le 13/12 vers 13 h 45) : hébergeur GitHub Pages, domaine OVH, données (traitement local, GoatCounter sans cookie, Brevo à venir), nature indicative des résultats, lien en pied de page. Tranché (13/12, 13 h 15) : éditeur anonyme. Ajouté (13 h 20) : page site/a-propos.html (raison d'être « Né d'une question simple… », méthode, rigueur, indépendance sans le mot « gratuit » — le site ne restera pas gratuit —, limites), ligne de confiance sous les boutons de l'accueil, liens en pied de page ; contact retiré des mentions tant que contact@ n'existe pas. Rappel de l'ancienne alternative : éditeur anonyme (édition non professionnelle, LCEN art. 1-1, II, identité communiquée à l'hébergeur) ou identifié (nom, contact, directeur de publication). Réserve : l'annonce d'un rapport payant (fausses portes) rapproche d'une activité professionnelle, qui imposera l'identification. Aucune donnée personnelle dans le dépôt public.
- Branche `parcours-jargon` (13/12, fusionnée et publiée vers 13 h 45 avec `mentions-legales`) : tests de parcours complets (tests/aide-parcours.js, parcours-cdi, parcours-variantes : 1 413 situations, 47 conventions × 8 motifs × 3 profils, CDD, temps partiel, dispenses, reprise, budget ; invariants : pas de NaN, pas de boucle, indemnité ≥ minimum légal, dates et épargne cohérentes ; environ 70 s de plus par publication). Jargon : ARE / ARE dégressive / ASP affichées « Allocation chômage », « Allocation chômage réduite », « Allocation du CSP » (définitions au survol) ; « différé » → délai / attente avant le premier versement ; « IDCC » → « n° » ; aide CSP sous le motif économique ; aide « fiche de paie » sous les questions de classification et de forfait jours. « À propos » : « Plus de 7 000 cas contrôlés pendant la mise au point » (chiffre donné par le propriétaire, incluant ses propres contrôles ; non vérifiable ici) et « plus de 1 400 situations complètes vérifiées automatiquement à chaque mise à jour » (mesuré).
- Planning validé à proposer au propriétaire (13/12, midi) :
  1. Débogage et réglages fins : campagne de profils types (motifs × conventions × appareils) + captures du propriétaire. Connus : débord de 99 px à 1280×760, 3127 sous 6 mois, contrôle approfondi 3239 et 1404, plancher de dégressivité à temps partiel, CDD (inaptitude, objet défini, successifs), intérim.
  2. Vidéo de démonstration (piste demandée par le propriétaire, pas décidée dans le détail) : 60 à 90 s, écrans réels du site filmés, textes courts, illustrations, musique fournie par le propriétaire (droits d'usage commercial à vérifier, ex. Suno : offre payante au moment de la création). Recommandation : pas de lecture automatique à l'ouverture ; lien « Voir la démo · 1 min » sous le bouton de l'accueil, vidéo ouverte au clic. À tourner après le débogage.
  3. Brevo et contact@ (propriétaire), puis FAQ et collecte d'e-mails en ligne.
  4. Stratégie d'audience.
  5. Paramètres 2027 à leur publication (Smic, coefficients Cnav, budget 2027 et indemnités, CSP, taux neutres, Agirc-Arrco).
  6. Version payante.

### Archive (état au 13/12/2026, nuit)

- Branche `controle-conventions-2` poussée, **pas encore fusionnée** : demander l'accord du propriétaire avant de publier. 178 tests passent.
- Prochaines étapes : HTTPS, adresse contact@, Brevo (voir « Contact, adresses »), puis temps partiel.

## Reprise de la séance précédente (état au 12/12/2026 soir)

- (Historique) Tout était publié sur `main` ; 133 tests passaient.
- Point 2 (nom) tranché : « Maîtriser son départ ». Écartés : Trajectoire / Ma Trajectoire (homonymes : modèle de microsimulation des retraites de la DREES, outil « Trajectoires » de l'Apec ; « Ma… » imite les sites publics), Stop ou encore (émission de RTL, titre défendu), Maîtrise le cap / Maîtrise ton départ (tutoiement), Départ Maîtrisé (gardé en réserve). Aucune marque trouvée sous « Maîtriser son départ » (recherche web rapide du 12/12/2026, pas une vérification de marque). Accroche à écrire : elle doit dire le parcours complet jusqu'au budget (des simulateurs gratuits concurrents existent sur l'indemnité seule).
- Point 3 (look and feel) lancé le 12/12/2026. Brief : « conseiller haut de gamme », référence apple.com, bleu nuit, surtout pas d'or ; accroches graphiques, texte clair et court (une idée par phrase) ; mentions en une ligne de pied de page (« indicative, sans valeur juridique » reste visible sans clic, le détail derrière un lien) ; saisie incomplète signalée discrètement mais très visiblement (trait bleu sous le champ, « À compléter », point vide dans la barre d'étapes, ligne « Il manque N informations › » dans le tableau de bord) ; rouge réservé aux erreurs. Trois directions en maquettes iPhone (canevas Claude « Maîtriser son départ – directions visuelles ») : A Clair (esprit Apple), B Nuit (haut de page sombre), C Conseil (titres à empattements). Graphe proposé : bande chronologique par phases (préavis, différé hachuré, chômage, épargne seule, retraite). Choix du propriétaire (12/12/2026) : B · Nuit, appliquée le soir même (voir plus haut). Retours du propriétaire traités le soir même. Prochaine étape : le propriétaire crée le compte GoatCounter et donne son code (activation de la mesure), puis FAQ.
- Pour mémoire, avant les maquettes il fallait obtenir : ce qui gêne dans le design actuel, 2 ou 3 sites de référence, l'impression voulue (institutionnel, moderne chaleureux, conseiller haut de gamme). Puis 2 ou 3 directions visuelles en maquettes, inclure le graphe (lisibilité iPhone, différé nommé).
- Économie : une conversation par point du planning ; captures d'écran seulement pour les changements d'interface.

## Référencement, lot 3 : première page thématique (19/12/2026, branche `page-rupture-55`, publiée le 19/12 avec l'accord du propriétaire ; accessible seulement depuis la FAQ et le sitemap, rien sur l'accueil (décision du propriétaire))
- Décision du propriétaire (19/12) : capter du trafic ; lot 3 (pages thématiques) avant le lot 2 (pages par convention, risque de pages trop semblables).
- Page site/rupture-conventionnelle-apres-55-ans.html : nouvelle règle du 01/09/2026 (20,5 mois dès 55 ans, prolongation au cas par cas ; vérifié le 19/12 : Unédic, France Travail, service-public), exemple chiffré d'un profil fictif (né en 09/1968, 3 500 € brut, fin le 31/03/2027, 60 000 € d'épargne, 2 300 € de dépenses) jusqu'à la retraite, leviers, bouton « Refaire ce calcul avec vos chiffres » ; titre, description, canonique, Open Graph, données Article, GoatCounter (pages vues).
- Profil unique dans src/exemples.js (exporté par le moteur) : le simulateur se préremplit avec /?exemple=rupture-55 (étude complète, retraite en estimation rapide), arrivée comptée `exemple-rupture-55`, adresse nettoyée.
- tests/pages-exemples.test.js : les 12 chiffres de la page (attributs data-v) doivent égaler le moteur ; échouera aux paramètres 2027 → mettre la page à jour (date « calculé le » comprise).
- Sitemap complété ; lien depuis la FAQ (question « Combien de temps serai-je indemnisé ? », durées RC ajoutées). Pas de lien en pied de page de l'accueil (simplicité) : à décider.
- Vérifié : 293 tests ; captures iPhone 390×844 et 1440×900 (Chromium), aucune erreur ; simulateur prérempli = chiffres de la page.
- À faire après publication : Search Console, inspection de l'URL et demande d'indexation. Pages suivantes envisagées : durée du chômage des seniors, licenciement à 58-60 ans, indemnité légale ou conventionnelle, âge de départ par génération.

## Référencement, lot 2 : pages par convention (20/12/2026, branche `pages-conventions`, publiée le 20/12 vers 1 h 50 avec l'accord du propriétaire, workflow réussi, vérifiée en ligne)
- Demande du propriétaire (20/12) : lancer le lot 2 pour gagner du trafic Google (requêtes « indemnité licenciement convention X »).
- 43 pages `site/indemnite-licenciement/<nom>-<IDCC>.html` (44 conventions : 1596 et 1597 sur une page, mêmes montants vérifiés par test) + index `site/indemnite-licenciement-convention-collective.html` (liste filtrable). Écartées : 1404 (Sedima), 3239 (particuliers employeurs), 1480 (journalistes, régime ajouté par nos soins sans formule officielle). Syntec : catégorie « chargés d'enquête intermittents » retirée du barème (la bibliothèque retient 2 × le salaire saisi, non contrôlé).
- Contenu propre à chaque convention, contre le risque de pages trop semblables : barème calculé par le moteur (1, 2, 5, 10, 20, 30 ans ; 3 000 € ; 57 ans ; motif personnel) par catégorie (catégories aux montants identiques regroupées), phrase « la convention fait mieux que la loi dès… », questions de la convention répondues « non » (« ce qui peut changer le montant »), formule officielle à 20 ans, préavis par catégorie, articles Légifrance de la bibliothèque. Limite : les conventions égales au légal (≈ 15) ont des barèmes identiques ; seuls le préavis et les textes diffèrent.
- Code : `src/pages-conventions.js` (données), `scripts/pages-conventions.mjs` (rendu, `npm run pages`, réécrit aussi le bloc du sitemap), `tests/pages-conventions.test.js` (pages publiées = moteur ; échoue si une règle change → `npm run pages`). `src/moteur.js` : l'indemnité renvoie aussi `formule` et `references` de la bibliothèque (ajout, aucun calcul modifié).
- Simulateur : `/?convention=<IDCC>` présélectionne la convention et ouvre l'étude « indemnité » (événement GoatCounter `convention-<IDCC>`).
- Liens : depuis la FAQ (« Combien de conventions… ? », données structurées régénérées) ; rien sur l'accueil (décision du 19/12).
- Vérifié : 298 tests ; captures iPhone 390 px (Syntec, chimie, index) et 1440 px ; préremplissage et filtre testés ; aucune erreur console. Mobile : tableau défilant avec mention « Faites glisser… » au-delà de 2 catégories.
- Après publication : soumettre le sitemap à nouveau dans Search Console, demander l'indexation de l'index et de 3-4 pages fortes (Syntec, métallurgie, HCR, banque). Suivre dans Search Console les requêtes par page ; ajuster titres et contenus après 4 à 8 semaines.

## Page Facebook « Maîtriser son départ » (20/12/2026, nuit)
- Page reprise et mise à jour par le propriétaire : photo de profil (logo), couverture (contenu remonté pour laisser la place à la photo de profil sur mobile), bio de 95 caractères, lien du site avec `?ref=facebook` (à suivre dans GoatCounter). Pas de description longue dans les pages Facebook actuelles : texte de présentation mis dans la publication épinglée.
- Vidéo de démo publiée en Reel et en vidéo épinglée ; version Facebook avec 1,2 s de miniature (graphe « Sans revenu » + « Pouvez-vous vous permettre de partir ? ») en tête, faute de choix de miniature dans l'appli. Fichiers de travail hors dépôt.
- Anonymat : aucune adresse postale, pas d'horaires, pas de partage depuis le profil personnel, réponses en tant que page.
- Suite prévue : point 2 du plan de promotion (réponses utiles dans les forums et groupes, liens vers les pages par convention).

## Loi en vigueur seulement (20/12/2026, matin)
- Décision du propriétaire : le site applique la loi actuelle et ne mentionne pas les réformes en discussion. Retirés : la note du simulateur sur le budget 2027 (indemnités versées en 2027) et la phrase correspondante de la FAQ (et du brouillon). À intégrer seulement à la promulgation (veille mensuelle).
- Pages par convention : « Montants bruts » remplacé par « versé sans retenue : dans la limite du montant légal ou conventionnel, l'indemnité de licenciement n'est soumise ni à l'impôt sur le revenu, ni aux cotisations sociales, ni à la CSG-CRDS » (montants des pages ≤ 54 000 €, sous 2 PASS).
- Gardés, car ce sont des faits de la loi actuelle et non des réformes : CSP prolongé jusqu'au 31/12/2026 (reconduction 2027 non publiée), calendrier de retraite au-delà de 2027 non fixé.

## Page « Ce qui change » et carte vidéo (20/12/2026, matin)
- Décisions du propriétaire : rubrique d'actualité sous forme de page « Ce qui change » (pas un blog), 4 entrées, accès par la FAQ (nouvelle question « Le simulateur suit-il les changements de règles ? », lien dans la réponse CSP) et le pied de page de l'accueil ; rien sur l'accueil lui-même. Le simulateur reste sur la loi en vigueur.
- `site/ce-qui-change.html` (dans le sitemap). Entrées au 20/12/2026 : budget 2027 et indemnités de rupture (adopté le 18/12, Conseil constitutionnel et publication attendus ; pas dans le simulateur) ; chômage après rupture conventionnelle (en vigueur depuis le 01/09/2026 ; dans le simulateur) ; CSP (avenant n° 12 du 24/11/2026 jusqu'au 31/12/2028, avis d'agrément au JO du 16/12, agrément attendu ; simulateur : calculé comme reconduit) ; carrière longue, 2 trimestres enfants (en vigueur depuis le 01/09/2026, décret 2026-700 ; dans le simulateur). Format fixe : statut, qui est concerné, ce qui change, exemple, dans le simulateur, sources.
- Tenue à jour : veille toutes les 2 semaines (le 3 et le 17, décision du 20/12/2026) ; pastilles : verte = en vigueur, orange = adopté ou signé pas encore en vigueur, grise = en discussion ; chaque entrée relue et validée par le propriétaire avant publication. À la publication du budget 2027 au JO : mettre à jour l'entrée, puis intégrer les nouvelles règles au simulateur et aux pages par convention (phrase « versé sans retenue »).
- Vidéo de démo (option B) : la vignette en forme de téléphone et la pilule sont remplacées par une carte compacte « Voir comment ça marche · Démonstration en vidéo · 1 min » sous les trois boutons, sur tous les écrans ; sur ordinateur, le graphe « Sans revenu » (video/apercu-graphe.jpg) en illustration à droite, sans bouton lecture. Compteur `video-ouverte` inchangé.

## Lettre mensuelle (20/12/2026, décision du propriétaire : mise en place immédiate)
- Formulaire prêt en bas de « Ce qui change » (`#lettre`), masqué tant que `window.LETTRE.action` est vide. Brevo : formulaire et liste distincts de ceux des fausses portes (« Site – à prévenir » n° 3), car le consentement porte sur un autre usage ; les adresses déjà collectées ne sont pas reprises. Double confirmation, champ piège, case de consentement non cochée, événement GoatCounter `lettre-inscription`. Testé avec envoi intercepté (EMAIL, champ piège, locale ; pas d'OPT_IN).
- À l'activation : renseigner l'adresse sibforms, ajouter le renvoi dans la FAQ (« Le simulateur suit-il les changements de règles ? »), tester une inscription réelle avec une adresse non Microsoft.
- Rythme : au plus une lettre par mois, tirée de la veille ; premier envoi vers 50 abonnés confirmés (seuil indicatif). Avant le premier envoi : vérifier l'identification de l'expéditeur exigée pour un envoi par email (anonymat de l'éditeur), l'adresse de réponse contact@ et le pied de campagne Brevo.

## Renommage : « Nouvelles règles » (20/12/2026, 8 h 30, décision du propriétaire)
- Page renommée `site/nouvelles-regles.html`, titre « Nouvelles règles : où en est-on ? » ; libellé « Nouvelles règles » dans le pied de page de l'accueil (événement `lien-nouvelles-regles`) et dans la FAQ. L'ancienne adresse `ce-qui-change.html` (publiée moins d'une heure) redirige, en noindex, hors sitemap. Dans le texte de ce fichier, « Ce qui change » désigne désormais cette page.
- Vérification annoncée sur la page et dans la FAQ : toutes les deux semaines.
- Brevo / lettre mensuelle : reprise le 20/12 vers 9 h. Formulaire Brevo « Site – lettre mensuelle » (copie de « Site – inscription »), liste « Site – lettre mensuelle », double confirmation avec le modèle par défaut (à vérifier au test : objet, expéditeur, réponse à contact@), redirection après confirmation vers nouvelles-regles.html. Formulaire du site activé, renvoi ajouté dans la FAQ.
- Positionnement « fin de carrière » partout (20/12/2026, décision du propriétaire) : image de partage (partage.jpg, bandeau « SIMULATEUR DE FIN DE CARRIÈRE », reste identique), description des données structurées de l'accueil, README, titre de nouveau.html. Les emplois normaux de « fin de contrat » (date de fin de contrat…) restent. Facebook garde l'ancienne image en cache : à rafraîchir avec le débogueur de partage de Meta.

## À faire plus tard : délivrabilité de la lettre (noté le 20/12/2026 à la demande du propriétaire, pas encore fait)
- Test d'inscription réel réussi (20/12, 9 h) mais email de confirmation arrivé en spam (envoi de contact@ vers contact@ chez OVH).
- DNS vérifié : DKIM Brevo OK (brevo1/brevo2), DMARC p=none OK, SPF « v=spf1 include:mx.ovh.com -all » sans Brevo.
- 1. FAIT le 20/12/2026 à 9 h 22 (assistant SPF d’OVH) : « v=spf1 include:mx.ovh.com include:spf.brevo.com -all », un seul enregistrement SPF, publié (vérifié via Google et Cloudflare DNS à 9 h 24).
- 2. Marquer l'email « non spam » dans la boîte OVH.
- 3. Après correction : test mail-tester.com (inscrire l'adresse de test via le formulaire du site), puis test avec une adresse Gmail. Corriger le modèle d'email si la note le demande.

## Lettre : accès depuis l'accueil et sous les résultats (20/12/2026, 9 h 15, décision du propriétaire)
- Pied de page de l'accueil : « Recevoir par email » à droite de « Nouvelles règles », vers nouvelles-regles.html#lettre (événement `lien-lettre`).
- Sous les résultats (après « utile ? ») : « Ces montants dépendent de règles qui changent souvent. » + lien « Être prévenu par email quand une règle change › » qui ouvre le formulaire lettre au clic (événement `lettre-ouverte`, puis `email-lettre` à l'envoi). `window.LETTRE` dans index.html (même adresse Brevo que nouvelles-regles.html) ; `formulaireEmail("lettre")` envoie vers `data-action`. Aucune mention de réforme dans ce texte (règle de la loi en vigueur).
- Rappel : délivrabilité à corriger (SPF), voir la section « À faire plus tard ».

## Libellés du pied de page (20/12/2026, 9 h 30, décision du propriétaire)
- Accueil : « FAQ · Actualité juridique · Newsletter · Nous écrire » (au lieu de Questions fréquentes, Nouvelles règles, Recevoir par email). Sur téléphone (≤ 560 px), grille de 2 × 2 liens.
- Page nouvelles-regles.html (adresse inchangée) : titre « Actualité juridique : où en est-on ? », bloc d'inscription « S'inscrire à la newsletter » ; liens de la FAQ renommés « Actualité juridique ». Événements GoatCounter inchangés (lien-faq, lien-nouvelles-regles, lien-lettre).
- Rappel : test mail-tester à faire (section « À faire plus tard : délivrabilité »).

## 20/12/2026 (9 h 45) – Formulaires newsletter : retour visible au clic
- Constat du propriétaire : après « J'accepte » + bouton, rien ne semblait se passer.
- Correctifs (accueil et Actualité juridique) : message d'erreur en rouge, placé juste sous le bouton (avant : en petit gris sous les mentions légales, hors écran sur téléphone) ; bouton grisé « Envoi en cours… » pendant l'envoi ; confirmation « ✓ Inscription enregistrée. Dernière étape : cliquez sur le lien de l'email… » avec défilement jusqu'au message.
- Corrigé au passage : paragraphe d'intro du bloc newsletter abîmé (« nbsp; » visible, phrase en double). Test ajouté : tests/html-propre.test.js.

## 20/12/2026 (9 h 38) – Test mail-tester de l'email de confirmation Brevo
- Note 9,2/10. Authentification SPF/DKIM/DMARC parfaite, serveur non listé, aucun lien brisé.
- Pertes : SpamAssassin −0,3 ; « corps du message contient des erreurs » −0,5 (détails à relever dans le rapport).
- Reste : marquer « non spam » chez OVH, test Gmail, retirer les contacts de test.

## 20/12/2026 (9 h 50) – Mentions légales : section « Newsletter et adresses e-mail »
- Ajout (RGPD art. 13) : données collectées, finalité, base légale (consentement + double opt-in, retrait à tout moment), conservation (jusqu'à désinscription ; 3 ans sans ouverture ni clic ; non confirmées supprimées sous 1 mois), destinataires (Brevo sous-traitant, UE, transferts encadrés), droits complets, CNIL. Lien « En savoir plus » sous chaque formulaire (#newsletter).
- Éditeur inchangé (anonyme). Décision ouverte du propriétaire : identité du responsable du traitement (RGPD) vs anonymat (clause Merck) ; risque accru si le site devient payant.
- Engagements à tenir dans Brevo : supprimer chaque mois les contacts non confirmés ; purger les inactifs à 3 ans ; désactiver le suivi des ouvertures (recommandation CNIL pixels du 14/04/2026, délibération 2026-042) ou recueillir un consentement séparé.
- À faire hors dépôt : fiche de registre du traitement (une page, conservée par le propriétaire).

## 20/12/2026 (9 h 55) – Newsletter : une lettre par mois, systématique (décision du propriétaire)
- Remplace « au plus une par mois, seulement quand une règle change » : une lettre chaque mois. Textes du site alignés (Actualité juridique, FAQ, mentions légales).
- Seuil de 50 abonnés abandonné : première lettre (n° 1, décembre 2026) envoyée tout de suite, en test. Brouillon archivé : docs/lettres/2026-12.md.
- Tâche programmée trig_01NenB4TxfxqNfw6aboqXK1w « Newsletter mensuelle – brouillon à valider » : le 5 de chaque mois à 8 h 47 (Paris), prochaine le 05/01/2027. Elle rédige la lettre à partir de la page Actualité juridique, l'archive par pull request, la propose à Vincent avec « Tu es OK pour l'envoyer ? ». Envoi par Vincent dans Brevo (pas d'accès de Claude à Brevo).
- 20/12, 9 h 52 : lettre n° 1 validée en l'état (« Bonjour » conservé), envoi par le propriétaire depuis Brevo.

## 20/12/2026 (10 h 10) – Routine newsletter via le connecteur Brevo (décision du propriétaire)
- Fonctionnement : Claude rédige, crée le brouillon de campagne dans Brevo et envoie un test ; le propriétaire valide ou corrige ; il clique lui-même sur Envoyer dans Brevo (le connecteur ne permet pas l'envoi d'une campagne, seulement brouillon, modification et test). À chaque fois, Claude explique les étapes Brevo.
- Lettre n° 1 : campagne Brevo n° 5 « Lettre n° 1 – décembre 2026 » (brouillon), liste « Site – lettre mensuelle » (id 4), expéditeur id 2, HTML sans image avec lien de désinscription propre et sans adresse postale. Brevo signale un pied de page par défaut : vérifier au test que l'adresse du compte n'apparaît pas.
- Tâche programmée trig_01McHvffYiTnJneSzF3bzNdg « Newsletter mensuelle via Brevo », le 5 de chaque mois à 8 h 47 (Paris), avec le connecteur Brevo. L'ancienne tâche trig_01NenB4TxfxqNfw6aboqXK1w est désactivée (elle s'était exécutée dès sa création et avait produit une seconde lettre n° 1 ; sa pull request n° 1 est fermée sans fusion).
- Reste : adresse de test à inscrire dans la tâche ; suivi des ouvertures à désactiver dans les réglages Brevo (non réglable par le connecteur).

## 20/12/2026 (10 h 12) – Lettre n° 1 envoyée ; routine newsletter (version finale)
- Lettre n° 1 envoyée par Claude via le navigateur cloud, après connexion du propriétaire (mot de passe + code), sur son accord : campagne Brevo n° 5, liste « Site – lettre mensuelle » (2 contacts), statut « queued » à 10 h 12. Nom d'expéditeur corrigé avant envoi (le connecteur avait laissé « [DEFAULT_FROM_NAME] »). Aperçu vérifié : aucune adresse postale ; pied Brevo = logo « Sent by Brevo » (offre gratuite).
- Suivi des ouvertures : aucun réglage dans les paramètres de campagne Brevo. À traiter : soit trouver le réglage au niveau du compte, soit ajuster les mentions légales ou ajouter un consentement séparé (recommandation CNIL pixels du 14/04/2026).
- Routine (tâche trig_01McHvffYiTnJneSzF3bzNdg, le 5 à 8 h 47) : brouillon + test par le connecteur, validation du propriétaire, puis envoi par Claude dans le navigateur cloud après connexion du propriétaire ; explication à chaque fois.
- Délivrabilité de la lettre n° 1 (20/12, 10 h 25) : OVH (contact@) = boîte de réception ; Hotmail = indésirables (bien cachée) ; Free = rejet définitif (hard bounce) 1 s après l'envoi alors que la confirmation d'inscription (email de service) était arrivée à la même adresse à 9 h 43. Motif du refus non visible sur l'offre gratuite. Hypothèse principale : Free refuse les serveurs partagés des campagnes de l'offre gratuite. Adresse Free bloquée automatiquement par Brevo : ne pas débloquer avant d'avoir le motif. Prochaine étape : demander le motif au support Brevo.
- Suite (20/12, 10 h 50) : test Gmail (adresse du propriétaire, inscrite via le formulaire du site) = confirmation et lettre en boîte Principale. Free : selon le support Brevo (ticket #5755671), aucun code SMTP renvoyé par Free ; le hard bounce a été décidé par la plateforme Brevo ; IP 185.41.28.6 non listée chez Free (postmaster.free.fr). Le propriétaire a demandé le déblocage du contact. Pixel de suivi des ouvertures présent dans les emails : à traiter (mentions légales).
- Décision du propriétaire (20/12, 10 h 56) : ne pas activer le consentement au pixel par contact dans Brevo ; le suivi des ouvertures et des clics reste actif. Point de conformité ouvert : mentions légales muettes sur ce suivi ; recommandation CNIL du 14/04/2026 (consentement préalable).
- Modèle corrigé (20/12, 11 h) : docs/lettres/modele-lettre.html sans pré-en-tête caché en double ; en-tête Brevo remplacé par « Maîtriser son départ · lettre mensuelle ». Test (campagne Brevo n° 6, brouillon sans destinataires, à supprimer) : rendu HTML propre dans Mail iOS, bandeau « Se désabonner » proposé par iOS (désinscription en un clic reconnue). Routine mise à jour en conséquence.

## Référencement, lot 3 (suite) : 3 pages thématiques (20/12/2026, 11 h 30, branche `lot3-pages`, publiée le 20/12 vers 11 h 25 avec l'accord du propriétaire, workflow réussi, vérifiée en ligne)
- site/chomage-apres-55-ans.html : durées max par âge (licenciement/fin de CDD vs rupture conventionnelle), période de référence 36 mois dès 55 ans, pas de dégressivité dès 55 ans, maintien jusqu'à la retraite (conditions Unédic : 1 an d'indemnisation, 12 ans d'affiliation, 1 an continu ou 2 ans discontinus dans les 5 ans, 100 trimestres ; âges par génération 1964-1969 publiés par l'Unédic après la suspension). Tableau des durées testé contre src/parametres.js ; tableau des âges non testé (source Unédic, vérifiée le 20/12).
- site/licenciement-a-60-ans.html : profil fictif (né 04/1967, 3 400 €, fin 15/05/2027), licenciement vs rupture conventionnelle : même indemnité, 822 vs 624 jours, 14 vs 20 mois sans revenu, ≈ 12 000 € d'écart ; maintien inapplicable (chômage fini à 62 ans 4 mois < 63 ans 6 mois) ; seuil ≈ 61 ans 3 mois (calcul à la main, non testé). Profils `licenciement-60` et `rupture-60` dans src/exemples.js (?exemple=…).
- site/indemnite-legale-ou-conventionnelle.html : règles légales (service-public F987 vérifiée le 20/11/2026), barème légal 3 000 €, 6 conventions à 20 ans (profil des pages par convention).
- Tests (302) : chiffres des 3 pages = moteur / paramètres. Sitemap, FAQ (2 réponses) et page rupture-55 (« À lire aussi ») reliés. Captures 390 px vérifiées (débordement du tableau des durées corrigé).
- À faire après publication : Search Console, demande d'indexation des 3 adresses.

## UX : chantier à ouvrir (noté le 20/12/2026 à la demande du propriétaire, priorité affirmée, pas encore commencé)
- Point de départ : avis externe (ChatGPT, 7,5/10, « parcours riche mais intimidant »). Déjà en place : révélation progressive, barre de repères, « À compléter », résumé 3 chiffres, « Au plus bas, il vous reste X € », curseur de date.
- Pistes à trier par un audit du parcours réel (captures iPhone) : 1) dire pourquoi chaque information est demandée (sans revenir aux blocs « Comment est-ce calculé ? ») ; 2) après import bulletin/relevé, montrer ce qui a été lu et ce qui reste à vérifier ; 3) distinguer obligatoire / facultatif (épargne, dépenses…) ; 4) marge de sécurité plus visible (code couleur : l'épargne tient ou non jusqu'à la retraite).
- Réserve : s'inspirer de la clarté de Wiseplan (outil pour investisseurs), pas de sa densité d'indicateurs.
- Audit du 20/12/2026 (12 h 45, iPhone 390 px, profil fictif né 05/1966, 3 200 €, licenciement notifié 15/02/2027, estimation rapide, 45 000 € d'épargne, 2 300 € de dépenses) : page de ≈ 8 500 px une fois remplie ; verdict « Votre épargne tient jusqu'à la retraite » alors que retraite 1 664 € < dépenses 2 300 € (≈ −636 €/mois après le départ), point bas 9 162 € à l'horizon (fin 2034) et « Épargne épuisée : jamais » limité à l'horizon de 5 ans ; « Étape 3 sur 5 · rempli » pour le chômage (rien à saisir) ; mêmes montants répétés dans les étapes, le panneau budget et « Vos chiffres en détail » ; choix carrière longue / âge légal à faire dans un tableau. Propositions soumises au propriétaire, rien de modifié.
- Recommandation de Claude (20/12/2026, 12 h 45), en attente de décision : parcours en 3 étapes de saisie (1. Votre départ : motif, date de fin, naissance → frise sans montants ; 2. Votre salaire : salaire, entrée, convention, import bulletin → montants ; 3. Votre budget : épargne, dépenses → verdict), puis Résultat (verdict + marge en mois de dépenses + frise + 3 chiffres) et « Affiner » replié. Ordre de réalisation : lot 1 verdict honnête (moteur + tests) ; lot 2 bandeau de résultat en haut sur téléphone ; lot 3 réordonner en 3 étapes ; lot 4 dédoublonnage et retraite par défaut. Comparée à la structure en 5 temps du propriétaire (ChatGPT) : motif trop tardif, date de fin et convention absentes, temps 3 sans saisie, inflation et sauvegarde contraires aux décisions du 12/12.
- Décisions du propriétaire (20/12/2026, 12 h 47) : parcours « position commune » (départ → frise ; salaire → montants ; budget → verdict ; « Affiner » replié ; étapes sans saisie supprimées ; raccourci import bulletin dès l'étape départ). Inflation : OUI en option (désactivée par défaut, avec le rendement, dans « Affiner » ; revient sur la décision du 12/12). Sauvegarde locale gratuite : NON. Idée du propriétaire : une fausse porte « Sauvegarder ma simulation » (mesure de l'intérêt, réponse « bientôt disponible » + inscription « à prévenir »). Lot 1 (verdict honnête) lancé.

### 20/12/2026 – Lot 1 « verdict honnête » (branche `verdict-honnete`, non publiée)
- `verdictBudget` (src/phases.js) : vert / orange / rouge. Marge mesurée de la fin du contrat à la retraite (le mois en cours est ignoré). Après la retraite, si la pension ne couvre pas les dépenses, projection jusqu'à 100 ans : orange si l'épargne s'épuise avant 90 ans. Seuils : `VERDICT = { margeMois: 6, ageLimite: 90 }`, à valider.
- Synthèse : pastille de couleur, titres « …et au-delà » / « …pas au-delà » / « de justesse ». Au-delà de 24 mois, la marge est donnée en années.
- Détail : « Épargne épuisée, au rythme de la retraite : vers <mois an> » au lieu de « jamais ».
- 6 tests (tests/verdict.test.js), 308 au total.
- Seuils 6 mois / 90 ans validés par le propriétaire le 20/12.
- Fausse porte « Sauvegarder ma simulation » ajoutée dans la carte de résultats (parcours complet), au-dessus du rapport PDF : message honnête (rien n'est effacé), aucun prix annoncé, inscription sur la liste Brevo « à prévenir ». Clics comptés dans GoatCounter : `porte-sauver`, `email-sauver`.
- Publié sur main le 20/12/2026.

### 20/12/2026 – Mode outil et lot 2 « bandeau de résultat » (branche `outil-lot2`, publiée le 20/12 à 13 h 20 avec l'accord du propriétaire)
- Décision du propriétaire (13 h 10) : masquer l'accueil une fois le simulateur lancé, livré avec le lot 2.
- Mode outil : classe `body.outil` (accueil masqué), `body.accueil-seul` cache le simulateur. Accueil et outil = deux états d'historique de la même adresse : retour navigateur → accueil, saisie conservée ; « suivant » ou nouveau clic → outil. Nom du site en mode outil : retour à l'accueil sans recharger. Liens internes `#s…` : défilement sans entrée d'historique. Arrivées `?exemple=`, `?convention=`, `#sSection` : directement dans l'outil, un retour mène à l'accueil. Compteur GoatCounter `retour-accueil`.
- Lot 2 : la barre collée (téléphone) affiche le verdict : pastille + « Épargne : tient, même après la retraite » / « s'épuise après la retraite » / « tient, de justesse » / « épuisée en <mois an> », « Voir › », frise fine pleine largeur dessous.
- Vérifié (Playwright, 390 × 844 et 1440 × 900) : entrée, lien interne, retour, suivant, nom du site, double retour (sortie du site), arrivée exemple puis retour, arrivée par ancre ; aucune erreur de page. 308 tests.
- À faire : essai du propriétaire sur iPhone (Safari : bouton retour, geste de balayage).
- Essai iPhone du propriétaire (20/12, 13 h 25) : tout fonctionne.
- Défaut signalé, à corriger dans la prochaine version : une fois une fausse porte ouverte (« Sauvegarder », « rapport », « Combien négocier ? »), on ne peut pas refermer le formulaire sans saisir d'adresse. Prévoir un bouton « Fermer » (et un nouveau clic sur la porte qui referme).

### 20/12/2026 – Lot 3 « parcours en 3 étapes » (branche `parcours-3-etapes`, non publiée)
- Décision du propriétaire (13 h 27) : lancer le lot 3.
- Ordre : 1. Votre départ (type de contrat, CDD, naissance, motif, notification, âge au premier emploi, années sans travail, enfants ; préavis, congés et somme négociée repliés) ; 2. Votre salaire (bulletin, entrée, convention, salaire, temps partiel, puis questions de convention, résultat du départ et « Combien négocier ? ») ; 3. Votre budget (épargne, dépenses). Puis le tableau de bord (verdict), « Vos droits au chômage » (Résultat), « Votre retraite » (Pour plus de précision : relevé PDF ou détaillé), « Vos chiffres en détail ».
- Retraite : l'étude complète part en estimation rapide (âge au premier emploi, saisi à l'étape 1) ; le relevé reste proposé en complément. Objectif « retraite » seul : inchangé (relevé PDF par défaut, étape 3).
- Étape 2 dévoilée quand l'étape 1 est remplie ; barre d'étapes limitée aux étapes de saisie (« Étape x sur 3 »). Sur téléphone : étapes, puis verdict, puis chômage, retraite, détail.
- Écarté : frise « sans montants » dès l'étape 1 (le moteur exige le salaire ; pas de modification du moteur pour ça).
- Fausses portes : nouveau clic ou « Fermer » referme la réponse (défaut signalé par le propriétaire).
- Vérifié (Playwright) : parcours complet, objectifs indemnité / chômage / retraite, arrivées `?exemple=` et `?convention=`, ordinateur ; aucune erreur. 308 tests.
- Ajustements avant publication (20/12, 13 h 40, accord du propriétaire) : « Années sans travail » déplacé dans la section retraite (0 par défaut) ; sous le verdict, tant que la retraite est en estimation rapide : « Retraite estimée à partir de votre âge au premier emploi. Importer votre relevé pour un résultat fiable › ».
- Note de Claude (20/12) : 12/20 avant le lot 1, 14/20 après le lot 3 (jugement, pas une mesure). Restent : confiance (éditeur anonyme, aucun avis), aucun test utilisateur réel.
- Publié sur main le 20/12/2026 vers 13 h 50 avec l'accord du propriétaire. À refaire : vidéo de démonstration et captures Facebook (ancien ordre des étapes).
- Méthode convenue (20/12) : Claude vérifie toujours par captures, mais ne les envoie que lorsqu'un choix visuel est à trancher.

### 20/12/2026 – Lot 4 « doublons » (branche `lot4-doublons`, publiée le 20/12 vers 14 h 05 avec l'accord du propriétaire)
- Décision du propriétaire (13 h 53) : faire le lot 4 avant tout test utilisateur, de façon très critique ; version prudente (rien de replié en plus).
- Supprimé : la phrase de synthèse de « Vos chiffres en détail » (redisait le tableau de bord ; dates disponibles dans Chômage, Retraite et le résultat du départ) ; le tableau du chômage quand il n'a qu'une période (remplacé par « Soit environ X € au total ») ; la ligne « Versé à la fin du contrat » quand elle ne contient que l'indemnité ; les lignes « Épargne épuisée » du détail (déjà dans le titre et le graphe) ; la consigne « Choisissez une méthode » une fois la méthode choisie ; « Touchez un âge » quand il n'y a qu'un âge.
- Corrigé : renvois périmés aux anciennes étapes (« étape 4 », « étape 5 », « Étape 5 » dans le HTML).
- Compteurs GoatCounter : `vue-chomage`, `vue-retraite`, `vue-detail` (une fois par visite, parcours complet, résultat affiché).
- Page remplie sur téléphone (profil licenciement-60) : 7 899 px → 7 352 px environ (−7 %).

### 20/12/2026, 14 h 20 – Audit indépendant (conversation sans mémoire, sans navigateur) : améliorations retenues, à faire
Audit limité aux pages statiques (simulateur non exécuté). Notes partielles : confiance 11, conformité 12,5, rédaction 14, contenu 14,5, utilité 14 provisoire. Cas A recalculé par l'auditeur : indemnité ≈ 21 956 €, chômage 27 mois, retraite au 1er septembre 2029 (cohérent avec le site).
À traiter, après vérification :
1. Congés payés : champ replié (« Préavis, congés et somme négociée », 0 par défaut) → délai avant le chômage sous-estimé par défaut. Demander le solde de congés explicitement.
2. Textes statiques (méthode, FAQ) : vérifier qu'aucun ne dit encore que la projection s'arrête à la retraite (le verdict projette au-delà depuis le lot 1). Préciser les phrases FAQ sur la retraite et le CSP.
3. Nombre de conventions : FAQ « 47 » contre 43 ou 44 comptées par l'auditeur → recompter et harmoniser partout.
4. Date de vérification des paramètres sur l'accueil : vide sans JavaScript (probable faux positif) → vérifier, l'écrire en dur si utile.
5. Contact : « Nous écrire » vide sans JavaScript (protection anti-robots voulue) → envisager une alternative visible.
6. Identité du responsable du traitement (RGPD, collecte d'emails) : « l'éditeur du site » probablement insuffisant → décision du propriétaire, avis juridique à obtenir.
7. Inflation : option décidée le matin du 20/12, pas faite. Vérifier l'affirmation « allocations non revalorisées en 2026 » avant de la reprendre.
8. Audit à refaire avec un navigateur (incognito + Claude in Chrome, ou agent séparé avec navigateur cloud) pour noter exactitude, clarté, parcours, téléphone, accessibilité, performance.
- Piste non décidée (20/12, 14 h 20, à retenir à la demande du propriétaire) : accueil à une seule action principale (« Faire l'étude complète »), plus une ligne discrète « Seulement votre retraite ? Importez votre relevé de carrière » ; « Mon indemnité » et « Mon allocation chômage » retirés de l'accueil mais conservés pour les arrivées `?convention=` et les liens existants. Raison : l'étude complète donne l'indemnité et le chômage dès l'étape 2. À trancher après lecture des clics `etude-*` dans GoatCounter.

### 20/12/2026 – Accueil institutionnel et titre provisoire (branche `accueil-institutionnel`, publiée le 20/12 vers 16 h 55 avec l'accord du propriétaire)
- Décisions du propriétaire (15 h 33 à 15 h 49) : accueil selon la maquette « Proposition institutionnelle » (planche Design) ; études réduites « indemnité » et « chômage » retirées de l'accueil (gardées pour `?convention=`), ligne « Seulement votre retraite ? Importez votre relevé » conservée ; vidéo actuelle gardée (vignette sur téléphone, cadre de téléphone sur ordinateur) ; mention « site indépendant, non officiel » et phrase du pied de page gardées telles que proposées. Point 3 (contraste accueil clair / simulateur nuit) non tranché : contraste gardé par défaut.
- Accueil : bandeau « Règles vérifiées le … · Site indépendant », menu (téléphone) ou navigation (ordinateur), titre, accroche, bouton « Commencer l'étude », 3 étapes, vidéo, « Ce que l'étude prend en compte » (4 domaines avec source), garanties, détail des règles, exemple de verdict (profil fictif licenciement-60 ans du cas A), actualité juridique (2 dernières entrées), pied de page avec la mention d'indépendance. Liens « Sources et méthode » vers a-propos.html.
- Synchronisation testée (tests/accueil.test.js) : date du bandeau = DATE_PARAMETRES (écrite en dur pour être lisible sans JavaScript, remplacée en direct) ; « 47 conventions » = moteur = FAQ ; entrées d'actualité = deux premiers articles de nouvelles-regles.html. Une mise à jour de la veille fera échouer ces tests tant que l'accueil n'est pas mis à jour : voulu.
- Titre provisoire (signalé par le propriétaire) : sans épargne ni dépenses, le tableau de bord dit « Sans compter votre épargne : N sans revenu entre la fin du chômage et la retraite. » puis « Indiquez votre épargne et vos dépenses (étape 3) pour savoir si vous pouvez tenir. » ; bandeau du haut « Budget : étape 3 à remplir ».
- Vérifié (Playwright 390 × 844, 375 × 667, 1440 × 900, 820 × 1180) : pas de débordement, menu, entrée dans l'outil, retour, vidéo (téléphone et ordinateur) ; aucune erreur. 311 tests.
- Formule validée par le propriétaire (16 h 50) : « Sans compter votre épargne » (au lieu de « Avant votre épargne »). La veille doit aussi proposer la mise à jour de l'accueil (date du bandeau, entrées d'actualité, nombre de conventions).

### 20/12/2026 – Allègement du parcours (branche `allegement`, publiée le 20/12 vers 17 h 40 avec l'accord du propriétaire)
- Décisions du propriétaire (17 h 27), après les retours de Grok commentés par Claude : alléger, surtout sur téléphone ; documents proposés par défaut, sobres mais très visibles, saisie manuelle en option.
- Étape 1 « Votre départ » : naissance, motif, date (3 champs) ; type de contrat derrière « C'est un CDD ? » (CDI par défaut) ; préavis, congés, somme négociée toujours repliés ; aides raccourcies.
- Étape 2 renommée « Votre carrière » : deux imports sobres (bulletin de salaire ; relevé de carrière, qui passe la retraite en mode relevé), puis « Ou saisir vous-même › » qui déplie date d'entrée, âge au premier emploi, convention, salaire, temps partiel. Saisie dépliée d'office si un bulletin est lu ou si une valeur existe (exemples, conventions). Compteurs GoatCounter `import-releve-etape2`, `saisie-manuelle`.
- Enfants déplacés dans la section retraite (0 par défaut), avec les années sans travail.
- Tableau de bord : une seule phrase tant qu'il n'y a pas de montants (cartes et frise masquées sur téléphone) ; légende des phases repliée sur téléphone ; hypothèse visible « Calcul fait avec 0 jour de congés restants · Préciser › ».
- Verdict rouge (moteur : verdictBudget renvoie manqueAvantRetraite et deficitRetraite, 2 tests) : avant la retraite « Il manque environ X € pour tenir jusqu'à la retraite » (arrondi à 100 € sous 10 000 €, à 1 000 € au-delà) ; après « Votre retraite ne couvre pas vos dépenses : il manque environ X € par mois » (arrondi à 10 €).
- Écarté de ce lot : l'aperçu après l'étape 1 (date de retraite, durée de chômage) : il ajoutait des éléments, contraire à l'allègement, et demandait des calculs du moteur (durée selon le motif) non exposés. Écartés après discussion : âge au premier emploi dans « Affiner » ; 1 ou 2 chiffres seulement dans le résultat ; parcours écran par écran (à décider après tests utilisateurs).

### 20/12/2026 – Refonte « pas à pas » (branche `refonte-pas-a-pas`, publiée le 20/12 vers 18 h 20 avec l'accord du propriétaire ; on avance désormais par itérations publiées)
- Décision du propriétaire (17 h 45 à 18 h 02) : refonte d'après les maquettes de Grok retravaillées (planche Design, rangée « Refonte du simulateur »), sans aucun élément évoquant l'État, en une passe.
- Téléphone et tablette en portrait (< 1000 px, classe `pas-a-pas`) : une étape par écran (Départ, Carrière, Budget ; Retraite pour l'étude « retraite »), bouton fixe « Continuer » / « Voir mon résultat », vérification des informations manquantes avant de passer (focus sur le champ), « ‹ Retour » dans la barre collée, chaque écran est une entrée d'historique (retour du navigateur = étape précédente ; « Retour » ne remonte l'historique que si l'écran précédent est l'étape précédente, champ `depuis`). Écran du résultat : tableau de bord en tête, puis « Comprendre le calcul » (Chômage, Retraite, Chiffres en détail repliés, « Afficher le détail › »). Pied de page masqué pendant la saisie.
- Partout : champs en cases blanches (bord, coins arrondis), libellés en marine. « Combien négocier ? » déplacé dans le tableau de bord (avec Sauvegarder et le rapport).
- Arrivées : `?exemple=` → écran du résultat ; `?convention=` → étape 1 ; `#sSection` → l'étape concernée ou, sans résultat, l'étape 1. Liens internes, « Préciser » (congés), « Il manque N informations » : amènent à la bonne étape ou ouvrent la bonne section.
- Compteurs GoatCounter : `ecran-resultat-<étude>`, `continuer-bloque-<section>`, `ouvre-<section>`.
- Ordinateur : parcours inchangé (toutes les étapes visibles, résultat en direct à droite), nouveau style des champs.
- Limite connue : en pas à pas, le détail du départ (préavis, fin du contrat, indemnité légale ou conventionnelle) reste à l'étape 2 ; l'écran du résultat n'en montre que l'indemnité et la date de fin.
- Vérifié (Playwright 390 × 844, 820 × 1180, 1440 × 900) : parcours complet avec blocages, retour et suivant, arrivées, fausses portes, retour à l'accueil ; aucune erreur. 313 tests. À faire : essai du propriétaire sur iPhone (geste de retour de Safari).
- Itération du 20/12, 18 h 30 (retour du propriétaire) : corrigé le bouton fixe qui cachait le bas des étapes (cases à cocher, champs repliés) : .colonne-saisie est en display: contents sur téléphone, l'espace sous le bouton est désormais porté par l'écran en cours ; plus aéré, plus proche des maquettes : titre de l'étape dans un bandeau marine, champs de 56 px, espacements augmentés, imports plus grands. L'accueil n'a pas changé (accueil institutionnel). Publié directement, comme convenu (itérations publiées).
- Itération du 20/12, 18 h 40 (accord du propriétaire) : « Site indépendant » retiré du bandeau de l'accueil (la mention « site indépendant, non officiel » du pied de page reste) ; en-tête du pas à pas compacté (une ligne « ‹ » + nom du site, frise en traits fins sans libellés, puis le bandeau de l'étape : premier champ à 208 px du haut au lieu de 252) ; accueil épuré (plus d'air, domaines en liste avec pastilles d'icône sans cadres, règles en puces, actualité sans traits). Textes d'aide gardés (décision du propriétaire). Publié directement.
- Itération du 20/12, 19 h (préférence du propriétaire) : retour aux 4 tuiles « Ce que l'étude prend en compte », allégées (cadre léger, icône en pastille) ; 2 × 2 sur téléphone, 4 colonnes sur ordinateur ; vidéo en carte pleine largeur sur téléphone et tablette, cadre de téléphone inchangé sur ordinateur. Publié directement.
- Précision du propriétaire (19 h 11) : la modification non validée trouvée vers 19 h venait de cette même conversation (demande interrompue par erreur), pas d'une autre ; doublon de la version publiée, supprimé.
- Itération du 20/12, 19 h 30 (accord du propriétaire) : aperçu honnête après l'étape 1, en tête de l'étape 2 tant que le salaire manque (moteur : src/apercu.js, apercuDepart, 4 tests dans tests/apercu.test.js) : âge légal de départ selon la génération et sa date (« plus tôt possible si vous avez commencé jeune »), durée maximale de chômage selon l'âge à la notification et le motif (rupture conventionnelle depuis le 1er septembre 2026 : plafond propre ; démission : en principe aucun), « Les montants s'affichent avec votre carrière ». Caché pour les CDD. Section « Votre départ » (préavis, fin du contrat, indemnité) ajoutée à « Comprendre le calcul » sur l'écran du résultat en pas à pas. Publié directement.
- Vidéo de démonstration à refaire (décision du propriétaire, 20/12, 19 h 40), dans une nouvelle conversation : scénario et outils de la v7 dans le dépôt privé de notes (video/scenario.md, video/outils/) ; nouveaux écrans du parcours pas à pas ; chiffres recalculés avec le moteur actuel ; musique de la v7 réutilisée ; exigence : la première image doit montrer un résultat ou un élément très significatif (seule image vue en aperçu statique sur les réseaux sociaux). Publication sur le site seulement sur accord.
- Vidéo v8 validée et publiée (20/12/2026, 20 h 25, accord du propriétaire) : site/video/demo.mp4 remplacée (68,6 s, 4,7 Mo, même musique et même fin que la v7 ; écrans du parcours pas à pas ; chiffres du moteur actuel, après impôt ; première image = écran de résultat avec le verdict vert). demo-affiche.jpg refaite selon le même principe (histogramme des revenus de la v8, image à 39 s, légende masquée). Scénario et outils : dépôt privé de notes (video/scenario.md, section « Version 8 »).

### 20/12/2026 – Choix « Avant impôt / Après impôt » (publié directement le 20/12 vers 21 h, accord du propriétaire)
- Décision du propriétaire (20 h 53) : l'utilisateur choisit clairement avant ou après impôt ; après impôt, soit on dit que le taux vient de sa fiche de paie, soit on le lui demande. Option « a » retenue : taux actuel gardé sur toute la période, avec la phrase « l'impôt réel sera probablement plus bas au chômage et à la retraite ».
- Interface : sélecteur à deux positions au-dessus des chiffres du tableau de bord (avant impôt par défaut, même si un bulletin donne un taux). Après impôt : « Taux de prélèvement de X % repris de votre fiche de paie · Modifier », sinon champ du taux sur place et « Je ne le connais pas : l'estimer » (masqué dès qu'un taux est saisi). Champs retirés de « Affiner ». Compteurs GoatCounter `impot-avant` / `impot-apres`.
- Ligne sous les chiffres : « Montants nets de cotisations et de CSG-CRDS, avant impôt sur le revenu » (ou « … et d'impôt au taux de X % ») + « L'indemnité n'est soumise ni à l'impôt ni à la CSG-CRDS dans la limite légale ou conventionnelle. »
- Moteur : `indemniteApresImpot` (src/phases.js) : seule la part imposable de l'indemnité est taxée ; 1 test. FAQ (« Mon indemnité sera-t-elle imposée ? ») mise à jour dans faq.html et docs/faq-brouillon.md. 318 tests.
- Vérifié (Playwright 390 × 844 et 1440 × 900) : bascule, saisie, retour, taux repris d'un bulletin fictif, « Modifier » ; aucune erreur.
- À voir : le sélecteur reste visible quand il n'y a pas encore de montants.

### 20/12/2026, 23 h 15 – Allègement de l'écran de résultat et congés en évidence (publié directement, accord du propriétaire)
- Retour de Tony (testeur, capture du 20/12 à 20 h 47, version pas à pas) : écran de résultat trop chargé, « empilement » sous les graphes. Décision du propriétaire : garder les deux graphes (revenus, épargne : c'est la promesse) et retirer le bruit, pas la profondeur.
- Fausses portes (négocier, sauvegarder, rapport PDF) et lien newsletter regroupés dans un seul bloc replié « Aller plus loin » sous le curseur de date (`#plusLoin`, compteur `ouvre-plus-loin`). Limite : les clics sur les fausses portes vont baisser (une étape de plus) ; comparer avant/après le 20/12 dans GoatCounter avec prudence.
- « Ce résultat vous a-t-il été utile ? » en une ligne ; en pas à pas, déplacé tout en bas de l'écran du résultat, après « Comprendre le calcul » (`#avisBas`) ; inchangé dans la carte sur ordinateur.
- Congés : champ sorti du bloc replié de l'étape 1, placé dans la saisie manuelle de l'étape 2 sous le salaire, vide par défaut (vide = 0, toujours signalé sous le résultat avec « Préciser › », qui ouvre désormais la saisie manuelle), aide « ligne CP, Congés N-1 ou Solde congés ». Toujours rempli par le bulletin quand il est lu. Bloc replié de l'étape 1 renommé « Préavis et somme négociée ».
- Essai du propriétaire sur iPad (20/12, 23 h 22) : validé. iPhone à confirmer.
- Vérifié (Playwright 390 × 844 et 1440 × 900) : page du résultat 2 470 px sur téléphone (profil licenciement-60), bloc ouvert, « Préciser » amène au champ, aucune erreur. 318 tests.

### Feuille de route discutée le 20/12/2026, 23 h (décisions du propriétaire)
- Priorité : adoption, pas monétisation. Monétisation (apport d'affaires) après volume ; « dossier suivi » (idée de Tony : simulation gardée sur l'appareil, « 1 règle a changé, votre résultat passe de X à Y ») rangé dans la phase monétisation.
- Conformité (pixel Brevo dans les mentions légales, responsable du traitement) : reportée, à reprendre.
- Référencement : gardé ouvert (indexation des 3 dernières pages thématiques à confirmer dans Search Console).
- Tests utilisateurs : en cours chez le propriétaire.
- Inflation : abandonnée définitivement (décision du propriétaire, 20/12/2026, 23 h 19 : « pas d'usine à gaz »). Annule l'option décidée le 20/12 à 12 h 47 et le point 7 de l'audit de 14 h 20 ; retour à la décision du 12/12 (euros d'aujourd'hui).
- Ensuite : paramètres 2027 (janvier), vidéo courte 20-30 s pour les réseaux (une idée par image, retour de Tony).

### 20/12/2026, 23 h 40 – Retraite lointaine rendue visible (publié directement, accord du propriétaire)
- Constat du propriétaire : simulation avec une retraite en 2044, absente du graphe. Cause : règle du 13/12/2026 (retraite à plus de 10 ans de la fin du contrat → frise arrêtée 1 an après le chômage), conservée ; seule l'explication, enfouie dans « Le détail », posait problème.
- Titre : « Votre épargne tient jusqu'en <mois an>, un an après votre chômage / contrat » (au lieu de « sur la période affichée »). Sous le titre : « Votre retraite (2044, dans N ans) est trop loin pour être projetée : vos futurs emplois changeront le calcul. »
- Graphe en escalier : repère « Retraite en 2044 → » au bord droit. Tuile « Retraite / mois » : montant estimé, « en 2044, à 64 ans, hors futurs emplois » (au lieu de « à estimer plus bas »).
- Vérifié (Playwright 390 et 1440 px, profil licenciement-60 né en 1980) ; aucune erreur ; 318 tests.

### 20/12/2026, 23 h 45 – Adoption et emails : proposition en attente (point prévu le 21/12)
- Objectif du propriétaire : augmenter les visites et récupérer des emails ; il hésite entre adoption et monétisation, envisageait une inscription pour retrouver sa simulation et être prévenu des changements.
- Recommandation de Claude (non décidée) : pas de compte avec mot de passe (confidentialité affichée, serveur, RGPD, frein à l'adoption). À la place :
  1. Sauvegarde sur l'appareil (« Reprendre ma simulation du … ») + lien personnel pour changer d'appareil, sans serveur (≈ 45 min). Revient sur la décision du 20/12 à 12 h 47 (« sauvegarde locale gratuite : NON ») : à trancher.
  2. Alerte personnelle sous le verdict, « Être prévenu si une règle change votre résultat » : email + 3 critères affichés en clair (année de naissance, type de rupture, année de fin), double confirmation ; part du propriétaire dans Brevo (3 attributs, formulaire ou liste « Alertes », ≈ 15-30 min). Phrase de confidentialité à passer à « Vos montants ne quittent pas votre appareil » ; point RGPD (responsable du traitement) plus pressant.
  3. 2 ou 3 pages de référencement (ex. âge de départ né en 1966, chômage après 57 ans, simulateur rupture conventionnelle).
  4. Plus tard, selon les inscriptions : guide PDF (« 10 points à vérifier avant de signer une rupture conventionnelle après 55 ans ») envoyé par Brevo.
- Côté propriétaire : réponses régulières dans les groupes Facebook retraite avec liens vers la page qui répond à la question. Écartés pour l'instant : compte avec mot de passe, démarchage des CSE.

### 25/12/2026, 9 h 30 – Mesure des abandons par étape et de l'import du bulletin (publié directement, accord du propriétaire)
- But : savoir à quelle étape du parcours les visiteurs abandonnent, et si l'import du bulletin de salaire fonctionne.
- Nouveaux événements GoatCounter (site/index.html) : `etape-<étude>-<section>` à l'arrivée sur une étape, seulement en avançant (parcours complet : `etape-parcours-sContrat` = étape 2, `etape-parcours-sEpargne` = étape 3) ; `import-bulletin-ok` et `import-bulletin-echec`. Aucun événement existant renommé ni supprimé (le rapport quotidien en dépend).
- Lecture : comparer dans l'ordre `etude-parcours`, `etape-parcours-sContrat`, `etape-parcours-sEpargne`, `ecran-resultat-parcours`. Limites : événements d'étape envoyés seulement en pas à pas (écran de moins de 1 000 px), alors que `etude-parcours` compte aussi les ordinateurs ; revenir en arrière puis avancer recompte l'étape.
- Vérifié (Playwright, Pixel 7 émulé, requêtes GoatCounter bloquées) : parcours complet, faux PDF, bulletin fictif lisible, retour puis Continuer ; aucune exception JavaScript. 318 tests. Présence en ligne contrôlée à 9 h 31.

### 25/12/2026, soir – Photo du bulletin de salaire (publiée le 25/12/2026 avec le parcours simplifié)
- Demande du propriétaire : photographier son bulletin, au même niveau que l'import PDF et que la saisie manuelle. Étape 2 : trois boutons égaux (« Photographier mon bulletin », « Importer mon bulletin » PDF ou photo déjà prise, « Saisir moi-même »), puis le relevé de carrière en complément facultatif.
- Lecture sur l'appareil avec Tesseract.js (src/photo-lignes.js ; fichiers copiés dans site/ocr/ par `npm run build`, environ 2,2 Mo compressés, chargés seulement pour une photo). Aucun envoi à un tiers, vérifié par relevé des échanges réseau.
- Garde-fous : salaire de base contrôlé par heures × taux ; valeurs invraisemblables ou incohérentes écartées (salaire sous 1 000 € refusé, à saisir) ; seconde lecture si la date d'entrée ou le salaire manque ; message « comparez chaque chiffre avec votre bulletin ».
- Compteurs GoatCounter ajoutés : `import-photo-ok`, `import-photo-echec`. `import-bulletin-*` ne concerne plus que les PDF.
- Essais : 3 bulletins fictifs × 3 qualités de photo simulées, photo couchée, image illisible, PDF ; 325 tests. À faire : vraies photos sur iPhone et Android (jamais dans le dépôt). Limite connue : PDF scanné (image) non lu.

### 25/12/2026, nuit – Parcours simplifié (publié le 25/12/2026, accord du propriétaire)
- Constat : le 24/12, 9 études commencées, aucune étape 2 terminée. Hypothèse, non prouvée : la demande de documents avant tout résultat bloque. Consigne du propriétaire : un site simple.
- Un seul écran de saisie, 6 questions, sans document (naissance, type de départ, date, entrée dans l'entreprise, salaire brut, âge au premier emploi), puis le résultat, annoncé comme première estimation avec ses hypothèses.
- Après le résultat, « Rendre ce résultat plus précis », facultatif : bulletin (photo ou PDF, convention, congés, préavis, somme négociée), retraite (enfants et interruptions ; trimestres et points ; relevé PDF), épargne et dépenses.
- Convention choisie mais question sans réponse : le résultat reste affiché sans la convention, et c'est écrit. Venue d'une page de convention : la question reste sur l'écran de saisie.
- Bulletin en photo : si la date d'entrée diffère, ou le salaire de plus de 25 %, la saisie du visiteur est gardée et l'écart signalé.
- « Seulement votre retraite ? Estimez-la » : 3 questions. Hypothèse affichée : travail jusqu'à la retraite au même salaire (moteur : contrat repris le lendemain, `reprise`).
- Corrigé au passage : le texte du bouton « Choisir mon relevé (PDF) » était illisible (sombre sur sombre).
- Compteurs, séquences vérifiées en simulation sur téléphone et ordinateur. Ajoutés : `saisie-commencee`, `clic-photo-debut|panneau`, `clic-bulletin-debut|panneau`, `import-releve-ok|echec`, `epargne-renseignee`, `ouvre-sContrat`, `ouvre-sEpargne`. Gardés avec un sens adapté : `saisie-manuelle` (date d'entrée ou salaire tapés sans bulletin lu), `import-releve-etape2` (clic sur l'import du relevé, écran des questions). N'arrivent plus, écrans disparus : `etape-parcours-sContrat`, `etape-parcours-sEpargne`, `continuer-bloque-sContrat`, `continuer-bloque-sEpargne`. `resultat-parcours` = données suffisantes (résultat visible sur ordinateur) ; `ecran-resultat-parcours` = écran du résultat, téléphone et tablette droite seulement.
- À la publication : adapter le rapport d'audience quotidien. Vidéo de démonstration gardée (décision du propriétaire) : seul le passage de saisie montre l'ancien parcours.
- Essais : 325 tests ; navigateur en 360, 412, 820 et 1440 px (étude complète, retraite seule, CDD, arrivée par convention et par exemple, photo, bulletin PDF, relevé PDF fictif). À faire : vrais téléphones.
- Complément demandé par le propriétaire : commencer par ses documents, sur téléphone comme sur ordinateur. En tête des questions, encadré « Le plus simple : votre bulletin de salaire », qui dit ce qu'il remplit (date d'entrée, salaire, convention collective, congés). Écran tactile : « Prendre une photo » et « Importer mon bulletin » ; ordinateur : import seul (PDF ou photo). Sous l'âge au premier emploi, import du relevé de carrière (PDF), qui dispense de cet âge. Avec les deux : naissance, type de départ et date à saisir, plus les questions éventuelles de la convention. Essayé en simulation sur téléphone, iPad droit et couché, ordinateur.
- Corrections après comparaison sur iPhone simulé (l'encadré du bulletin occupait tout le premier écran, aucune question visible) : encadré « Votre bulletin de salaire remplit la suite » placé après naissance, type de départ et date ; tuile « Retraite » entièrement cliquable et lien « Préciser » agrandi ; date de « À propos » alignée sur celle de l'accueil (12/12/2026), contrôlée par tests/accueil.test.js.

### 25/12/2026, nuit – Résultat allégé et présentation de l'auteur (publié le 25/12/2026, accord du propriétaire)
- Écran du résultat : restent visibles la conclusion, le bouton épargne, les trois montants, l'hypothèse et les graphiques. Repliés : autre date de départ (ouvert sur ordinateur), avant/après impôt et note sur les montants, « Aller plus loin ». Les trois blocs de détail sont derrière un seul bouton « Comprendre le calcul ». Cartes « Préciser » plus courtes, entièrement cliquables.
- « À propos » : origine du site en dernière section, après la méthode et les limites (cadre du privé, 57 ans, s'est posé ces questions). Aucun nom. Décision du propriétaire : rien sur l'accueil, un auteur non spécialiste n'y rassure pas ; ce sont les sources et les contrôles qui doivent convaincre.
- Corrigé : étiquette « À la retraite : manque… » coupée à gauche du graphique d'épargne sur téléphone.
- Compteurs ajoutés : `ouvre-autre-date`, `ouvre-impot`, `ouvre-comprendre`. Ajoutés au rapport quotidien ; `vue-chomage` et `vue-detail` ne partent plus qu'après l'ouverture de « Comprendre le calcul ».

### 25/12/2026, 23 h – Comptage question par question (accord du propriétaire)
- Constat du premier soir Reddit : 25 saisies commencées, 12 avec date d'entrée ou salaire, aucun clic sur la photo ou l'import. But : savoir à quelle question les visiteurs s'arrêtent.
- Compteurs ajoutés, étude complète seulement, une fois par visite : `question-naissance`, `question-motif` (seulement si le choix par défaut est modifié), `question-notification`, `question-entree`, `question-salaire`, `question-ageDebut`, et `vu-encadre-bulletin` (encadré du bulletin visible à l'écran). Jamais la réponse. Un bulletin lu remplit les champs sans déclencher `question-*`.
- Mentions légales : « questions remplies, jamais vos réponses ».

### 26/12/2026, 9 h 22 – Information manquante au clic sur « Voir mon résultat » (publié, accord du propriétaire)
- But : savoir quelle information manque quand un visiteur clique alors que le formulaire est incomplet.
- Compteur ajouté : `manque-<champ>`, envoyé juste après `continuer-bloque-<section>` (inchangé). Seulement l'identifiant du premier champ manquant dans l'ordre de l'écran, jamais sa valeur : surtout `manque-naissance`, `manque-notification`, `manque-entree` (vide ou date incohérente), `manque-salaire`, `manque-ageDebut` ; `manque-questions` = question de la convention sans réponse ; `manque-autre` = élément sans identifiant.
- Limites : téléphone et tablette droite seulement (bouton absent en grand écran) ; les champs suivants peuvent manquer aussi.
- Vérifié (Playwright, Pixel 7 simulé, faux GoatCounter) : naissance, entree, salaire, ageDebut dans l'ordre, puis résultat ; aucune valeur envoyée ; 325 tests. Présence en ligne contrôlée à 9 h 22.
- Ajouté aux consignes du rapport d'audience quotidien.
