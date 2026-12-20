# FAQ — source de site/faq.html (publiée)

Rédigé le 13/12/2026. Vouvoiement, phrases courtes, une idée par phrase. Chaque réponse doit rester vraie tant que le
moteur ne change pas : à revoir à chaque évolution (temps partiel, paramètres 2027, conventions).
Publiée le 13/12/2026 dans site/faq.html (conversion à la main : toute modification se reporte dans les deux fichiers).

---

## Le simulateur

### À qui s'adresse ce simulateur ?
Aux salariés du secteur privé, en CDI ou en CDD, à temps plein ou à temps partiel : licenciement, rupture
conventionnelle, démission, fin ou rupture anticipée d'un CDD. Il ne couvre pas, à ce stade, l'intérim, la fonction
publique, les indépendants ni les régimes spéciaux de retraite.

### Que calcule-t-il ?
Pour chaque mois, jusqu'à votre retraite : l'indemnité de départ, le préavis, l'allocation chômage, la retraite
estimée et l'évolution de votre épargne. Vous pouvez aussi ne calculer qu'une partie : indemnité, chômage ou retraite.

### Les résultats sont-ils fiables ?
Les résultats sont calculés selon les règles officielles, à partir de vos réponses et de quelques hypothèses
simplificatrices, toujours indiquées (par exemple un salaire net de 77 % du brut si vous ne le saisissez pas). Ils ne
remplacent ni votre employeur, ni France Travail, ni votre caisse de retraite, ni un avocat. Faites confirmer les
montants avant toute décision.

### D'où viennent les règles ?
- Indemnités et préavis des conventions collectives : la bibliothèque de calcul du Code du travail numérique
  (ministère du Travail), complétée par nos soins quand un texte n'y figure pas (journalistes, par exemple).
- Chômage : règlement d'assurance chômage et fiches de l'Unédic.
- Retraite : Assurance retraite (Cnav) et Agirc-Arrco.
- Impôt et cotisations sur les indemnités : impots.gouv.fr, Urssaf.
La date de dernière vérification des paramètres est indiquée en bas de page.

### Le simulateur suit-il les changements de règles ?
Oui. Il applique la loi en vigueur, vérifiée toutes les deux semaines, et intègre un changement dès sa publication au Journal
officiel, à sa date d'effet. Les changements récents ou annoncés, avec leur état exact, sont expliqués sur la page
[Actualité juridique](nouvelles-regles.html). Vous pouvez aussi recevoir la newsletter, une
fois par mois, en vous inscrivant en bas de cette page.

### Combien de conventions collectives sont prises en compte ?
47, parmi les plus répandues. Toutes ont été passées en revue, et la plupart contrôlées à la main sur des cas types, à
partir du texte de la convention. Si la vôtre n'y figure pas, le calcul applique le Code du travail : c'est un minimum, votre convention
peut prévoir davantage. Barème et exemples pour chacune : [indemnité de licenciement par convention
collective](indemnite-licenciement-convention-collective.html).

### Mes données sont-elles envoyées quelque part ?
Non. Tout est calculé dans votre navigateur. Vos saisies et vos fichiers (bulletin de salaire, relevé de carrière) ne
sont transmis ni à ce site ni à un tiers, et rien n'est conservé quand vous fermez la page. La fréquentation est
mesurée de façon anonyme, sans cookie.
Seule exception : l'adresse email que vous choisissez de nous laisser pour être prévenu d'une nouveauté, avec votre
accord. Elle est confiée à Brevo, notre prestataire d'envoi établi en France, sert uniquement à ces messages, et vous
pouvez vous désinscrire en un clic.

---

## L'indemnité de départ

### Quelle indemnité est retenue, la légale ou la conventionnelle ?
Comme le prévoit la loi, la plus favorable des deux. Le détail affiche les deux montants quand la convention en
prévoit un.

### Quel salaire faut-il saisir ?
Votre salaire brut mensuel moyen, primes comprises : la moyenne des 12 derniers mois ou celle des 3 derniers mois,
la plus élevée des deux. Le plus simple : importer votre bulletin de salaire de décembre.

### Je suis ou j'ai été à temps partiel. Comment est-ce pris en compte ?
L'indemnité est calculée au prorata des périodes à temps plein et à temps partiel depuis votre entrée dans
l'entreprise (Code du travail, article L3123-5). Saisissez votre salaire réel actuel et vos périodes à temps partiel.
Un congé parental à temps partiel ou un mi-temps thérapeutique se compte comme du temps plein.

### Et en cas de faute grave ?
Pas d'indemnité de licenciement ni de préavis, sauf disposition contraire de votre convention. L'indemnité
compensatrice de congés payés reste due.

### Mon indemnité sera-t-elle imposée ?
L'indemnité légale ou conventionnelle de licenciement est exonérée d'impôt. Au-delà, une partie peut être imposable
et soumise à cotisations selon des plafonds. Le simulateur affiche par défaut des montants nets de cotisations et de CSG-CRDS, avant impôt sur le revenu. Avec « Après impôt », au-dessus des résultats, il reprend le taux de prélèvement à la source de votre fiche de paie ou vous le demande,
et n'impose que la part imposable de l'indemnité.

### Puis-je négocier plus que le minimum ?
Oui, en rupture conventionnelle comme en transaction. Vous pouvez saisir une somme négociée en plus : le simulateur
en calcule l'effet sur le net, sur le différé d'indemnisation chômage et sur votre budget.

### Je suis en CDD. Qu'est-ce qui est calculé ?
L'indemnité de fin de contrat (10 % des salaires bruts du contrat, ou le taux prévu par votre convention pour certains
CDD d'usage), l'indemnité de congés payés, et, si l'employeur rompt le contrat avant le terme sans motif autorisé, les
salaires qu'il vous doit jusqu'au terme. Pas d'indemnité de fin de contrat si vous refusez un CDI équivalent, si vous
êtes embauché en CDI, si vous rompez le contrat, en cas de faute grave ou de force majeure. Ces indemnités sont
imposables et soumises à cotisations.

---

## Le chômage

### Pourquoi l'allocation ne commence-t-elle pas tout de suite ?
Trois délais peuvent s'ajouter : un délai d'attente de 7 jours, un différé lié aux congés payés indemnisés, et un
différé « spécifique » si vous percevez plus que l'indemnité légale (jusqu'à 150 jours, 75 en licenciement
économique). Le simulateur les calcule et les montre sur la frise.

### Comment est calculée l'allocation ?
À partir de votre salaire journalier de référence (salaires des 12 derniers mois divisés par 365), selon la formule
de l'Unédic, avec un minimum et un plafond. Après un temps partiel, la partie fixe et le minimum sont réduits en
proportion du temps travaillé.

### Combien de temps serai-je indemnisé ?
Selon votre durée d'emploi récente et votre âge à la fin du contrat, dans la limite de 18 mois avant 55 ans,
22,5 mois de 55 à 56 ans et 27 mois à partir de 57 ans. Depuis le 1er septembre 2026, ces durées sont plus courtes
après une rupture conventionnelle individuelle.

### Et le CSP ?
En licenciement économique, le contrat de sécurisation professionnelle verse 75 % de l'ancien salaire journalier
pendant 12 mois, sans délai. Il est en vigueur jusqu'au 31 décembre 2026 ; sa prolongation est en cours (voir
[Actualité juridique](nouvelles-regles.html#csp)).

### Et si je démissionne ?
Une démission n'ouvre en principe pas droit au chômage, sauf démission dite légitime, projet de reconversion validé,
ou réexamen après 121 jours.

---

## La retraite

### Comment est estimée ma retraite ?
Deux modes : un mode rapide, à partir de l'âge de début de carrière et du salaire actuel, et un mode précis, à partir
de votre relevé de carrière (fichier PDF de info-retraite.fr). Le chômage indemnisé compte pour des trimestres.

### La suspension de la réforme des retraites est-elle prise en compte ?
Oui : âge légal et durée d'assurance de la loi de financement de la Sécurité sociale pour 2026. Le calendrier
au-delà de 2027 n'est pas encore fixé par la loi.

---

## Le budget

### Que veut dire « Au plus bas » ?
C'est le moment où votre épargne est la plus faible avant la retraite, compte tenu de vos revenus et de vos
dépenses mois par mois.

### Les montants tiennent-ils compte de l'inflation ?
Non. Tous les montants sont en euros d'aujourd'hui.

---

## Limites connues
- Intérim, fonction publique : non pris en charge pour l'instant.
- Journalistes de plus de 15 ans d'ancienneté : le montant est fixé par une commission arbitrale ; le simulateur
  affiche le minimum de 15 mois.
- Impôt sur le revenu : taux du prélèvement à la source saisi ou estimé, pas de calcul de l'impôt du foyer.

---

## Nous écrire

### Comment proposer une amélioration ou signaler une erreur ?
Écrivez-nous à contact@maitrisersondepart.fr. Une situation mal prise en compte, un résultat qui vous surprend, une
fonction qui vous manque : chaque message est lu. Pour un résultat, indiquez si possible votre convention collective
et le motif de départ, sans données personnelles inutiles.
