# Populi — Spécifications fonctionnelles V0.1

Usage smartphone prioritaire : accès par adresse, actions courantes rapides, recherche, saisie datée avec confirmation pour corrections/exclusions, retour facile à la liste. Une seule base, aucun écran ne duplique les données. Ne pas développer d'interface avant phase 2.

## 1. Carnet de reconnaissance (adresse)

- Consulter la liste importée : campagne, commune/IRIS/secteur, rang A, adresse originale, complément, catégorie, nombre connu, carte, anomalies et historique.
- Modifier le repérage, nombre observé, particularités d'adresse, lien d'accès secondaire, date/état de reconnaissance, lettre, difficulté, éligibilité BAL, observation, coordonnées/provenance et état de validation constatée.
- Actions : reconnaître, signaler un écart, signaler une anomalie, demander/constater validation, corriger, ouvrir la fiche collecte ; les événements sont partagés.
- Filtres : à reconnaître, à valider, anomalie, écart de nombres, difficulté d'accès, BAL potentielle, secondaire/exclue, sans coordonnées.
- Comparer connu et repéré (écart seulement si les deux sont renseignés, pas de seuil automatique). Ne pas générer une quantité de lignes automatiquement à partir d'une estimation sans confirmation.

## 2. Carnet de collecte (logement, regroupé par adresse)

- Voir les informations d'adresse partagées (en-tête), rang L, bâtiment/escalier, étage, position, catégorie et historique chronologique.
- Ajouter une ligne/rang, qualifier un logement, rayer/réactiver explicitement sans renuméroter, enregistrer tentative, dépôt, retrait, mode prévu/échéance/rendez-vous, réponse signalée, RNP, proposition/confirmation FLNE, transmission constatée.
- BI dépôt/retrait : suivre le dernier effectif renseigné pertinent sans somme ; distinguer inconnu et zéro. Nom et observations : confidentialité ; nom désactivé par défaut.
- Filtres : rang, bâtiment/étage, actifs/rayés, catégorie, statut, échéance dépassée, mode, FLNE, transmission. Afficher d'abord les visites à faire et échéances utiles.
- Respecter le périmètre validé ; si doute, permettre brouillon et signalement, pas une clôture opérationnelle. Carte recentrée sur adresse, tableau global reflète immédiatement les modifications.

## 3. Tableau global (secteur/campagne)

Filtrer par campagne, département, commune, secteur, IRIS. Tous les comptes sont des nombres distincts de lignes/identifiants, pas des nombres de passages. Date de calcul locale Europe/Paris. Ne jamais agréger des unités différentes.

Définitions :
- A = adresses du champ sélectionné avec perimetre_collecte dans {a_recenser, a_confirmer}. Secondaires et exclues hors A mais comptées séparément.
- V = adresses de A avec perimetre_collecte=a_recenser et etat_validation=validee.
- L = lignes actives rattachées à V, rang renseigné. Les brouillons et rayées sont isolés. C = L résolues : etat_collecte parmi reponse_recue, rnp_qualifiee, flne_confirmee. T = C dont etat_transmission est transmis ou confirme.
- RP = L de catégorie RP. RNP = L de catégorie LO, RS, LV. Catégories inconnues ventilées à part ; aucune imputation.
- Dénominateur zéro : afficher « non calculable », jamais 0 %. La population L grandit durant le repérage ; les taux ne sont pas une mesure officielle de l'exhaustivité.

| Indicateur | Numérateur | Dénominateur |
|---|---|---|
| Reconnaissance | A avec etat_reconnaissance=effectuee | A |
| Validation | V | A |
| Nombre connu / repéré | somme des valeurs non NULL dans A, séparément | afficher nombre d'adresses renseignées pour chaque somme |
| Écarts connus | A où les deux nombres sont présents et différents | A où les deux sont présents |
| Nombre logements actifs / rayés | L / lignes rayées dans V | comptes absolus |
| Couverture du repérage | L | somme nb_logements_reperes des V renseignées : limiter aussi le numérateur à ces V et ne pas plafonner à 100 % ; indicatif |
| Taux de résolution | C | L |
| Taux RP répondantes | RP avec reponse_recue | RP |
| RNP qualifiées | RNP avec rnp_qualifiee | RNP |
| FLNE proposées / confirmées | RP avec état correspondant (deux comptes distincts) | RP |
| Transmission | T | C |
| Confirmation de transmission | C avec etat_transmission=confirme | C |
| Relances potentielles | L non résolues avec date_limite_reponse strictement dépassée (date locale) ou date_rendez_vous dépassée (horaire local) | L non résolues ; compte et liste ; ne pas interpréter ce filtre comme consigne officielle |
| Volume d'activité | nombre de passages enregistrés par nature et résultat | comptes absolus, historique ; pas d'addition de BI |
| Localisation | A avec deux coordonnées renseignées | A |

Indicateurs complémentaires absolus : adresses secondaires, exclues, périmètre à confirmer ; lignes actives hors V (brouillons), rangs manquants dans V, logements de catégorie inconnue, dossiers transmis non confirmés et nombre de retours I/P/D/R séparés. Calculer les retours uniquement dans L, garder D signalé incertain. Écart et couverture indicatifs : ne pas masquer les dénominateurs incomplets. Aucun indicateur de rémunération tant que les règles et assiettes de paiement ne sont pas confirmées.

## 4. Carte (adresse)

- Point par adresse géoréférencée, identifiant technique stable ; coordonnées WGS84, provenance (import, relevé, autre autorisé), précision qualitative. Pas de géocodage externe nominatif sans autorisation. Les adresses non géocodées restent dans une liste.
- Couche reconnaissance : non débutée/en cours/effectuée ; overlay anomalies, à valider, secondaire et exclue. Couche collecte : afficher par adresse nombre L, C, rapport C/L (null si aucun logement actif), échéances urgentes et filtre par zone. Adresse non validée : afficher séparément « périmètre à confirmer / non validé », pas un taux de collecte.
- Un clic ouvre la fiche d'adresse et les logements, jamais une localisation du ménage individuelle dans une carte publique. Points coïncidents : sélection/liste, pas de fusion ; accès secondaire signalé avec lien principal.
- Filtres alignés avec tableau global, recherche de rang et voie, ajustement emprise sur secteur ; fond cartographique et fonctionnement hors ligne à décider selon contraintes et autorisation. Les données réelles ne doivent pas apparaître dans un service cartographique public.

## Restrictions transversales

Utiliser uniquement données synthétiques en développement ; aucun transfert des données réelles vers le dépôt public, services cloud ou télémétrie. Arbitrer avec le coordonnateur l'usage, la minimisation, l'export, le stockage local chiffré, l'accès et l'effacement avant mise en production.
