# Populi — MCD / MLD V0.1

Le dictionnaire (02) constitue la définition exhaustive des attributs. Les 3 tables persistantes suivantes suffisent ; les indicateurs et identifiants composites sont des vues/calculs, pas des tables. Les nomenclatures sont des listes versionnées de validation applicative, non des tables supplémentaires. Aucune implémentation SQL n'est imposée en phase 1.

## MCD

```mermaid
erDiagram
    ADRESSES ||--o{ LOGEMENTS : comprend
    ADRESSES ||--o{ PASSAGES : concerne
    LOGEMENTS o|--o{ PASSAGES : cible
    ADRESSES o|--o{ ADRESSES : "adresse principale"
    ADRESSES {
        uuid id_adresse PK
        string campagne
        string code_commune
        string code_iris
        string rang_adresse
        uuid id_adresse_principale FK
        string etat_reconnaissance
        string etat_validation
        string perimetre_collecte
    }
    LOGEMENTS {
        uuid id_logement PK
        uuid id_adresse FK
        string rang_logement
        string etat_ligne
        string categorie_logement
        string etat_collecte
        string etat_transmission
    }
    PASSAGES {
        uuid id_passage PK
        uuid id_adresse FK
        uuid id_logement FK
        datetime date_heure
        string nature
        string resultat
    }
```

Le diagramme montre les clés et attributs structurants ; consulter le CSV pour tous les champs.

## MLD et contraintes

| Table | PK | FK | Unicité |
|---|---|---|---|
| adresses | id_adresse | id_adresse_principale → adresses.id_adresse (nullable) | (campagne, code_departement, code_commune, code_iris, rang_adresse), lorsque tous les composants sont renseignés |
| logements | id_logement | id_adresse → adresses.id_adresse (obligatoire) | (id_adresse, rang_logement), y compris lignes rayées, une fois le rang renseigné |
| passages | id_passage | id_adresse → adresses.id_adresse ; id_logement → logements.id_logement (nullable) | PK seule ; plusieurs événements peuvent avoir le même horodatage |

Champ code_commune : identifiant de commune stable proposé, distinct du libellé commune ; format à confirmer. Code_secteur est un regroupement opérationnel proposé, non un composant présumé de l'identifiant officiel. Import en brouillon possible avec identifiants officiels partiels, mais pas de validation ni d'export opérationnel tant qu'ils sont incomplets. Une collision est signalée, jamais fusionnée automatiquement. Pour les rangs L, vérifier aussi les anciennes valeurs réservées dans le journal. Les corrections de rang sont explicites, contrôlées et consignées en événement correction sans changer les UUID.

Relations et intégrité :

- 1 adresse a 0 à N lignes logement ; un logement appartient à une seule adresse. Un passage est rattaché à exactement une adresse et éventuellement à un seul logement de cette même adresse : contrôle composite (id_adresse, id_logement), pas de mélange entre adresses.
- Adresse principale secondaire : même campagne/commune, lien sans boucle ni chaînage (pointer vers la principale) ; peut être temporairement inconnu. Périmètre de collecte secondaire interdit pour des logements actifs ; avant requalification, réconcilier explicitement les éventuelles lignes sans changer les rangs ni dupliquer les dossiers. Ne pas imposer une correspondance postale unique.
- Adresse à recenser, exclue, secondaire ou à confirmer : décision distincte de l'état de reconnaissance. Toute exclusion motivée et validée localement ; une adresse non validée reste identifiable dans les compteurs d'incertitude. Une adresse exclue ne porte pas de logement actif après résolution.
- Rang A et L, code IRIS et codes géographiques = texte. Identifiant officiel calculé par jointure, jamais stocké en double ni traité comme globalement unique. Conserver les rangs rayés ; ne pas supprimer physiquement les lignes en cours de campagne. Réactivation explicite uniquement.
- Catégorie logement, état ligne, mode prévu, code retour, état collecte, motif FLNE et transmission ont des domaines distincts. Un RNP ne peut pas porter un motif FLNE ; un retour R requiert une catégorie LO/RS/LV. Une FLNE proposée/confirmée exige RP + motif + type de bâtiment (si inconnu, bloquer la confirmation ou traiter selon consigne locale à vérifier). Effectifs entiers ≥ 0 ou NULL. Les retours P/I/D résolvent une RP uniquement ; cas exceptionnels à confirmer avec coordonnateur.
- États de collecte proposés : a_faire, en_cours, reponse_recue, rnp_qualifiee, flne_proposee, flne_confirmee. Etat_transmission : non_transmis, transmis, confirme ; aucun automatisme entre les deux. Un état terminal ne peut passer à transmis que s'il est résolu (reponse_recue, rnp_qualifiee, flne_confirmee), sauf confirmation FLNE venant du coordonnateur : l'événement de confirmation peut attester simultanément une transmission si celle-ci est réellement documentée.
- Adresse : reconnaissance a_faire/en_cours/effectuee, validation a_valider/validee/a_revoir. Un retour à vérifier après correction nécessite revalidation. Initialiser les états à a_faire/a_valider/a_confirmer et non_transmis. Les transitions explicites (04) sont la référence.
- Passage : date_heure avec fuseau Europe/Paris à l'affichage, stockage horodatage avec décalage. Opération adresse ou logement selon nature ; les tentatives de dépôt/retrait exigent un logement, les reconnaissances une adresse, corrections et signalements peuvent viser les deux. Autoriser les éditions documentées et la saisie rétroactive ; ne pas confondre date de visite et date de saisie.
- Les champs de suivi synthétique des tables adresses/logements sont des instantanés maintenus atomiquement avec l'événement correspondant. Modifications simples de description possibles hors événement ; changements métier enregistrés comme opérations. La transmission sur papier n'implique pas que la commune ait confirmé le dossier.
- Coordonnées longitude/latitude WGS84 facultatives par paire, contrôlées dans leurs domaines ; provenance et précision renseignées si présentes, point non trouvé = NULL. Plusieurs accès peuvent partager ou non les mêmes coordonnées.

## Arbitrages

- Pas de table bâtiments, escaliers, étages ni de tables de nomenclatures : les champs de repérage suffisent à la tournée et peuvent être normalisés plus tard si nécessaire.
- Passages est un journal d'événements opérationnels, y compris retours sans visite et opérations d'adresse ; évite d'aplatir les tentatives dans des colonnes répétées. Les instantanés sont maintenus avec les événements ; pas d'event sourcing intégral.
- Le rattachement adresse + logement optionnel permet une seule table d'événements. Les opérations du coordonnateur sont des faits constatés, pas des actes officiels réalisés par Populi.
- Ne pas calculer les identifiants de connexion ; pas de personnes/ménages comme entité. Les champs nominatifs potentiels sont conditionnels, désactivés par défaut. Aucune saisie réelle avant autorisation et choix de sécurité.
- Une campagne est un attribut, sans table dédiée à ce stade. Pas de choix irréversible de SGBD. Les règles d'import, les codes locaux et les dates de rétention sont à confirmer.

## Lecture de la matrice (04)

Une ligne de matrice décrit une action et son effet principal ; certains effets secondaires sont écrits dans les champs à renseigner, à traiter dans la même transaction. `*` signifie état quelconque admissible, `|` sépare les alternatives ; `(nouvelle ligne)` désigne la création. Les états et transitions sont des choix Populi, même si leurs événements sont attestés dans le guide. Les champs initiaux et résultats sont génériques pour les actions de qualification ou de correction sans changement d'état de workflow. Toute opération réelle de collecte nécessite une adresse dans V (voir 05) et une ligne active, sauf saisie d'identification en brouillon ou correction justifiée. Le journal conserve les anciens rangs de logement corrigés dans passages.ancien_rang_logement. Avant tout ajout/correction de rang L, vérifier les rangs présents (y compris rayés) ET les anciens rangs réservés à l'adresse ; aucune réaffectation à une autre ligne. Une correction après attribution fait l'objet d'une procédure explicite du coordonnateur ; les UUID restent stables. Une transmission erronée ou un dossier rouvert ne supprime pas l'événement passé.
