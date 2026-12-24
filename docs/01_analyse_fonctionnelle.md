# Populi — Analyse fonctionnelle V0.1

**Périmètre :** outil personnel d'assistance au recensement 2027, distinct des applications et questionnaires officiels. Conception seulement ; aucune donnée réelle. Utilisation en campagne conditionnée à une autorisation explicite des responsables compétents.

## Corpus et méthode

Sources : prompt « Chantier 01 » et complément documentaire transmis le 24/12/2026, retranscription des pages 1 à 10 du guide pédagogique. Les références aux pages ci-dessous sont celles de la retranscription, non vérifiées sur les originaux. Le texte disponible s'interrompt au milieu du §6.2 : les détails de relance et clôture non couverts ne sont pas reconstitués. CONFIRME signifie attesté dans cette retranscription, pas validé sur les supports opérationnels de janvier. Les règles Populi sont proposées et révisables.

## Cycle de travail

| Étape | Actions et données | Source |
|---|---|---|
| Préparation et formation | 12 janvier : supports attendus selon l'utilisateur ; liste d'adresses, secteur, identifiants | p. 1–2 |
| Reconnaissance avant le 21 janvier | Identifier précisément le périmètre, vérifier accès, compter les logements repérés, noter les anomalies et distribuer la lettre d'information | p. 3–4 |
| Validation | Communiquer écarts/anomalies et difficultés d'accès au coordonnateur ; validation de la liste d'adresses | p. 3–4 |
| Préparation des notices | Pour dépôt BAL potentiellement autorisé : préparer identifiant logement, date limite et enveloppe ; aucun code/mot de passe dans Populi | p. 5 |
| Collecte à partir du 21 janvier | Identifier et numéroter les logements ; contacts, dépôts, modes de réponse, échéances et tentatives | p. 6–10 |
| Relances à partir du 27 janvier | Suivre les non-répondants et les échéances ; modalités précises à confirmer | p. 1–2, 6–10 |
| Traitement spécifique | RNP : catégorie et type de bâtiment ; FLNE : résidence principale impossible à enquêter, motif, type bâtiment et effectif si connu ; FLNE établie par le coordonnateur | p. 7–10 |
| Clôture | Fin au plus tard le 27 février, restitution au plus tard le 1er mars ; règles fines de validation, paiement et restitution à confirmer | p. 1–2 |

Date de référence du recensement : 21 janvier 2027 à 0 h. HMSA : campagne spécifique les 21–22 janvier, remise au plus tard le 25 janvier (p. 1–2) ; hors modèle logement ordinaire V0.1, circuit à confirmer. Communautés : signalement au niveau adresse, sans recueillir de données individuelles.

## Règles à préserver

### Adresse (p. 3–4, 5–10)

- Une adresse est une unité administrative de collecte, pas nécessairement un point postal ni un bâtiment. L'adresse normalisée comprend numéro, type et nom de voie ; plusieurs bâtiments peuvent partager cette adresse. Pour une adresse non normalisée, préciser la localisation dans le complément.
- Adresse dégroupée : conserver la chaîne source intégrale, y compris le symbole # ; ne pas déduire automatiquement le périmètre. Accès secondaire : rattacher à l'adresse principale lorsque connu ; ne jamais décompter deux fois les logements.
- Rang A texte (ex. zéros initiaux, suffixes) et code IRIS texte ; pas de correspondance automatique IRIS statistique. Catégories observées HAB, HOT, RHO (sens RHO à confirmer). Type COLLECTIVE attesté ; nomenclature complète à confirmer.
- Nombre connu et repéré distincts ; zéro est une observation, absence de valeur = inconnu. Signaler les écarts significatifs au coordonnateur sans fixer de seuil arbitraire.
- Colonne reconnaissance « Adresse » = anomalie codée, pas l'adresse postale ; seul 3 (murée ou en ruine) est attesté. Les motifs de non-enquête de l'en-tête collecte ont une nomenclature distincte : usage autre qu'habitation, non trouvée, détruite, accès secondaire, murée/en ruine, déjà recensée, non habitée en construction/réhabilitation, autre à préciser.
- Dépôt direct BAL potentiellement possible si un logement et boîte identifiable ; en cas de doute, rencontrer les habitants. Décision locale du coordonnateur prioritaire. Marque BAL et nom éventuel sur papier ; Populi sépare les champs et désactive la saisie nominative par défaut.
- Reconnaissance, validation de la liste et non-enquête sont des dimensions distinctes. Anomalie ≠ exclusion automatique.

### Logement (p. 7–10)

- Identifiant officiel IRIS + rang A + rang L ; conserver les zéros ; stabilité technique indépendante. Exemple synthétique : 0101 / 016 / 001.
- Dans le collectif, progression bâtiment de gauche à droite, du bas vers le haut, portes de gauche à droite dos à l'entrée au RDC et dos à l'escalier aux étages.
- Un rang provisoire reste réservé quand la ligne est rayée après découverte d'un local non résidentiel. Aucun compactage ni recyclage de rang. Bâtiment/escalier, étage et porte/position restent des chaînes souples.
- Catégorie RP, LO, RS, LV ; RNP = LO + RS + LV, jamais une catégorie élémentaire. RP : occupation habituelle ; LO : occupation professionnelle avec retour régulier au logement familial (pas logement étudiant) ; RS : loisirs/locations touristiques ; LV : inoccupé. Catégorie inconnue autorisée le temps de qualifier.
- Motif FLNE distinct : ALD (absent de longue durée), IAJ (impossible à joindre), R (refus), pour RP seulement ; décision officielle du coordonnateur, Populi ne fait que suivre la proposition et la confirmation. Type bâtiment : MI (maison individuelle), MM (maison mitoyenne), IH (immeuble ou bâtiment d'habitation d'au moins deux logements), B (bâtiment principalement utilisé pour une autre activité), HO (hôtel), A (autre, notamment habitation mobile) ; notamment pour RNP et FLNE.
- Retour I/P/D/R : internet, papier, direct signalé par commune (D à confirmer), RNP. Ce code ne décrit pas la transmission. Le R du retour n'est pas le R du motif FLNE.

### Passages et résultats (p. 6–10)

- Tentatives de dépôt et retrait datées, répétables. BI au dépôt = personnes habituellement présentes connues à la prise de contact ; au retrait, signification exacte à confirmer. Ne pas additionner ces effectifs sur les passages.
- Mode prévu, date limite internet, rendez-vous papier sont séparés du résultat observé. Un retour internet ou direct peut être signalé par la commune sans visite physique.
- Pour chaque opération, noter le résultat (contact, échec, dépôt, réponse reçue, récupération papier) ; les libellés de workflow Populi et les précisions de clôture sont des propositions. Ne pas considérer une notice déposée comme une réponse.
- Le retour d'une réponse, le retrait papier, la transmission au coordonnateur et sa validation sont distincts. Aucune clôture ou compensation déduite automatiquement d'un seul code.

## Confidentialité — condition de mise en service

Ne jamais stocker de questionnaires, de réponses individuelles, de codes d'accès, de mots de passe, de photographies de boîtes aux lettres ou de pièces justificatives. Les noms, adresses, localisations, effectifs d'occupants, observations et horaires liés à un logement sont potentiellement personnels/confidentiels. Les champs nominaux sont décrits pour traçabilité du document mais désactivés par défaut et non nécessaires aux indicateurs. Les observations sont minimisées aux informations strictement opérationnelles, sans données sensibles. Aucun service externe de géocodage avec données confidentielles sans autorisation. Pas de données opérationnelles dans GitHub (y compris la branche ou les tests), pas de télémétrie, de partage ou d'export non autorisé. Prévoir accès restreint, chiffrement et rétention/suppression à convenir avant toute saisie réelle.

## Cas de contrôle synthétiques

1. Adresse collective, rangs 001–006, 002 rayé : 6 lignes, 5 logements actifs, 002 réservé ; le taux de collecte porte sur les 5 logements, pas les 6 lignes.
2. Adresse A et accès secondaire S : mêmes logements, une seule adresse à collecter ; le point S peut rester visible comme accès.
3. Nombre repéré 0, motif 3 : anomalie documentée ; exclure de la collecte seulement après décision, pas par conversion automatique de 0.
4. RP inaccessible puis FLNE proposée : reste non résolue jusqu'à confirmation du coordonnateur.
5. Notice déposée, réponse papier récupérée, transmission ultérieure : trois événements distincts.
6. RNP confirmée (RS), retour R : aucun questionnaire RP à attendre ; transmission suivie séparément.
