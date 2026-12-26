# Chantier 06 — restriction aux secteurs d'intervention

Demande du 26 décembre 2026. Ne conserver dans les ressources web que les trois IRIS :

| Code | Nom |
|---|---|
| 290190117 | Prat Ledan |
| 290190116 | Recouvrance-Pontaniou |
| 290190119 | Recouvrance-Caffarelli |

Les fichiers web contiennent 3 IRIS, 1 702 bâtiments, 1 126 positions d'adresses et 358 identifiants de voies. Les relations publiques adresse-bâtiment sont limitées aux bâtiments retenus (1 675 liens). Aucun secteur extérieur n'est proposé à la recherche. Les bâtiments/voies affectés par le pipeline initial peuvent franchir une limite IRIS. Les IRIS ne constituent pas une liste de collecte officielle.

Sources inchangées : IGN IRIS…GE, BD TOPO, BAN PLUS via WFS Géoplateforme ; Licence Ouverte 2.0. Pour les millésimes, les règles de liaison et les contrôles initiaux, voir le rapport du chantier 06. Le manifeste web documente les effectifs du périmètre réduit.

Reproduction : `scripts/prepare_geo.py` produit le snapshot communal de travail (ignoré par Git) dans `data-geo/web-full`, puis `python scripts/restrict_geo.py` régénère `public/geo` avec les seuls trois secteurs. Le corpus communal n'est pas livré dans la version web actuelle.

Le fond raster OpenStreetMap est désaturé au niveau CSS, avec attribution et tuiles utilisées uniquement à la demande dans le navigateur. Les tuiles ne sont pas précachées par le service worker. Les six fichiers géographiques locaux sont publiés sous un répertoire versionné selon un hash de leur contenu et précachés ensemble : aucun ancien manifeste ne peut être associé au nouveau snapshot. Si le fond réseau est indisponible, la voirie locale reste visible. Politique OSM : https://operations.osmfoundation.org/policies/tiles/. Les appels de tuiles transmettent la zone cartographique affichée et les métadonnées réseau usuelles à OSM ; aucune donnée du carnet n'est transmise.

Les emprises polygonales des bâtiments IGN sont visibles dès le zoom 14 et sélectionnables ; la sélection d'une adresse surligne les bâtiments liés. Points BAN masqués par défaut, activables à partir du zoom 17 ; sélection ponctuelle lors d’une recherche. Les relations du référentiel ne garantissent pas qu'une adresse soit attribuée à l'agent.

Les carnets restent vides dans l'attente de la liste de collecte. Les anciennes données fictives ne sont plus incluses dans les ressources applicatives ; les fixtures sont exclusivement destinées aux tests. L'ancien stockage de démonstration est supprimé au démarrage (fermer les anciens onglets si la suppression est bloquée).


## Ergonomie cartographique

- Masque blanc à 65 % hors des trois IRIS (désactivable), contours et noms des IRIS jusqu’au zoom 16. Les contours des bâtiments IGN restent sélectionnables.
- Fond OSM monochrome par défaut et orthophoto IGN BD ORTHO à la demande via WMTS Géoplateforme (https://data.geopf.fr/wmts, couche ORTHOIMAGERY.ORTHOPHOTOS, matrice PM, JPEG). Aucun précache des tuiles externes. Le fond sollicité reçoit les coordonnées des tuiles visibles, pas les données du carnet.
- Plein écran dans l’application, fermeture par bouton ou Échap. Cadrage (centre et zoom) enregistré dans localStorage avec validation à la reprise.
- Localisation uniquement sur action explicite et permission du navigateur ; suivi GPS avec cercle de précision, arrêt à la demande ou à la fermeture de la carte. Pas de journal ni d’enregistrement des positions GPS ; le cadrage local peut refléter la zone centrée. Aucun appel de géocodage externe. La carte ne recentre pas hors du périmètre élargi.
- Orientation automatique facultative, avec cap absolu du téléphone ou cap GPS en déplacement ; retour au nord par le même bouton. La disponibilité dépend des capteurs et des permissions ; sans cap fiable la carte reste au nord. Leaflet-rotate version 0.3.0 (MIT), intégrée au bundle, pas de CDN.
- Symbologie de suivi provisoire : neutre, à reconnaître, reconnue, en collecte, terminée, anomalie. Un bâtiment sans lien confirmé reste neutre. Un bâtiment comportant plusieurs adresses prend le statut le plus contraignant. Aucun logement actif signifie jamais « terminé ». Une collecte résolue ne vaut pas transmission. Les clés locales facultatives id_batiment ou id_ban permettent de relier une adresse au référentiel ; le lien BAN PLUS doit être de source et univoque, sans rapprochement approximatif. L’import de la liste de collecte et la validation métier restent à traiter après le 12 janvier.
