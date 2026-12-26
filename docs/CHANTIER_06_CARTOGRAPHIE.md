# Chantier 06 — référentiel géographique de Brest
> Rapport historique du snapshot communal initial. Le périmètre web actuel est limité aux trois IRIS documentés dans [CHANTIER_06_SECTEURS.md](CHANTIER_06_SECTEURS.md).

## Périmètre

Commune INSEE 29019 exclusivement. Référentiel public indépendant du carnet de
démonstration : aucun bâtiment ni point BAN réel ne reçoit de statut de collecte.
L'ancien secteur fictif est accessible dans un onglet séparé. IRIS ≠ secteur de
recensement ni panier d'adresses RIL. Les documents opérationnels et l'autorisation
nécessaire à un usage réel sont toujours attendus.

## Sources et extraction

Extraction des services WFS de la Géoplateforme IGN le **26 décembre 2026**.
Les services sont évolutifs : pas de millésime annuel garanti par ces réponses.
Les horodatages et empreintes SHA-256 de chaque page, types WFS, filtres et
comptages bruts sont conservés dans [chantier-06-audit.json](chantier-06-audit.json).

| Couche | Source / type WFS | Retenus |
|---|---|---:|
| commune | IGN BD TOPO / BDTOPO_V3:commune | 1 |
| iris | Insee-IGN IRIS…GE / STATISTICALUNITS.IRISGE:iris_ge | 64 |
| batiments | IGN BD TOPO / BDTOPO_V3:batiment | 41 569 |
| adresses | IGN BAN PLUS / BAN-PLUS:adresse | 32 846 positions (32 844 clés BAN) |
| voirie | IGN BD TOPO / BDTOPO_V3:troncon_de_route | 13 884 |
| adresses_batiments | IGN BAN PLUS / BAN-PLUS:lien_adresse_bati et estimation locale explicitée | 45 512 lignes |

- [BD TOPO](https://www.data.gouv.fr/datasets/bd-topo-r/)
- [IRIS…GE](https://www.data.gouv.fr/datasets/iris-ge/)
- [BAN PLUS — descriptif IGN](https://geoservices.ign.fr/sites/default/files/2023-10/DC_BAN-PLUS_1-0.pdf)
- [BAN](https://adresse.data.gouv.fr/outils/telechargements)
- Service WFS : https://data.geopf.fr/wfs

Référentiels publics sous Licence Ouverte / Etalab 2.0 ; crédit IGN, Insee et BAN
dans la carte. BAN PLUS est préféré à une jointure BDNB supplémentaire car il
fournit les liens directs entre clés BAN et identifiants BD TOPO. Les ID RNB
disponibles dans la BD TOPO sont conservés dans le GeoPackage sans enrichissement
ni requête supplémentaire. Aucun attribut nominatif ni RIL.

## Traitements et qualité

- Pagination (5 000 objets maximum par requête) avec contrôle des comptes et des
  identifiants WFS. Commune et IRIS filtrés par code INSEE, adresses par commune.
  Bâti et voirie acquis sur l'enveloppe communale puis filtrés géométriquement.
- Bâtiments : point intérieur dans Brest ; empreinte entière conservée. Voirie :
  tronçons intersectant Brest, géométrie découpée aux limites communales.
  Les cheminements piétons figurent parmi les tronçons BD TOPO ; le champ
  accès piéton est conservé dans le maître. Il ne s'agit pas d'un graphe de routage.
- IRIS attribué aux points BAN et points intérieurs des bâtiments ; les
  points hors IRIS et ambiguïtés ne sont pas forcés.
- Conservation de 3 positions BAN relevant de Brest mais en dehors du contour
  géométrique de la commune (pas d'IRIS attribué). Aucun bâtiment sans IRIS.
- Aucune géométrie invalide ni identifiant primaire dupliqué détecté dans
  les cinq couches retenues.
- Relation plusieurs-à-plusieurs entre clé BAN et identifiant BD TOPO :
  45 428 liens BAN PLUS dont 39 309 de type BAN (sémantiques), 6 119 de type GEO
  (géométriques selon le producteur). 84 liens supplémentaires sont estimés
  sur intersection du point avec l'emprise du bâtiment, faute de lien source.
  **Aucun plus proche voisin forcé.** Les liens géométriques ne constituent pas
  une validation de terrain ; les multiples bâtiments sont des associations,
  pas une preuve d'existence de plusieurs logements.
- 31 321 positions avec correspondance source (95,36 %), 84 positions avec
  estimation (0,26 %), 1 441 sans lien (4,39 %). 8 204 clés BAN ont plusieurs
  bâtiments associés. Aucun identifiant de bâtiment/adresse orphelin.
- Le GeoPackage a été vérifié avec SQLite `PRAGMA integrity_check` : ok.
  Cinq couches spatiales en EPSG:2154, table relationnelle déclarée
  `attributes` dans `gpkg_contents`.

## Architecture web

Leaflet 1.9, React et TypeScript existants ; aucune nouvelle dépendance JS,
aucun service de tuiles, backend, API d'adresse à l'exécution ni cartothèque
généraliste.

`public/geo/` contient les fichiers statiques de la version de démonstration :
- `manifest.json` : emprises, comptes, dates, fichiers et leur taille.
- `overview.geojson.gz` : Brest et ses IRIS (30 389 octets).
- `addresses.json.gz` : index local, positions, clés BAN, IRIS, état de la liaison
  et identifiants des bâtiments associés (648 875 octets).
- 64 fichiers GeoJSON gzip par IRIS : emprises du bâti et voirie découpée pour
  la visualisation. Le plus gros fichier est de 145 779 octets.
- Total : 2 955 378 octets (environ 2,96 Mo), sans téléchargement exhaustif
  au premier affichage ; l'index et la vue d'ensemble totalisent environ 0,68 Mo.

Géométries web en WGS84 ; simplification métrique 5 m (commune), 3 m (IRIS),
0,2 m (bâti), 0,6 m (voirie). Arrondi à six décimales pour les exports. Le
GeoPackage maître conserve les géométries non simplifiées.

À l'échelle de la commune : IRIS et sélection. Dès le zoom 15, bâtiments et
voirie des IRIS intersectant l'emprise affichée (Canvas). Dès le zoom 17,
positions BAN visibles ; dès le zoom 18, numéros de voirie si la densité le
permet. Recherche insensible à la casse et aux accents, par libellé/clé BAN.
Sélection d'une adresse : recentrage, fiche publique, sans filtrage IRIS automatique, et surlignage des
bâtiments associés visibles. Sélection d'un bâtiment : attributs publics,
adresses associées. Aucune action sur le carnet réel.

Le service worker conserve les fichiers statiques consultés : il faut ouvrir
la carte et les secteurs concernés en ligne au moins une fois. Le hors
connexion complet avant visite des secteurs n'est pas garanti. Les navigateurs
modernes disposant de DecompressionStream peuvent lire les snapshots gzip.

## Reproduction du référentiel

Dans un environnement Python 3.11+ avec pip et accès internet :

```sh
python -m venv .venv-geo
# Linux/macOS :
source .venv-geo/bin/activate
# Windows : .venv-geo\Scripts\activate
pip install -r scripts/requirements-geo.txt
python scripts/prepare_geo.py
```

Le script produit `data-geo/brest.gpkg`, `data-geo/rapport.json`,
les fichiers de `public/geo/`. Le dossier `data-geo/raw/` mémorise les pages
WFS validées pour relancer sans retéléchargement. Pour une nouvelle extraction,
utiliser un dossier de cache neuf (`--cache data-geo/raw-nouvelle-date`).
Ne pas versionner les pages brutes ni les GeoPackages volumineux.
Si la source change durant une extraction, le script échoue explicitement ;
ne pas fusionner des pages provenant d'éditions incompatibles.

Le GeoPackage du 26/12/2026 est livré séparément (30 859 264 octets).
Les fichiers web versionnés correspondent à cette extraction.

## Limites / choix

- Pas de fond externe, cadastre, photo aérienne ni itinéraire.
- Cartographie publique simplifiée (les numéros BAN ne prouvent pas l'accès
  au bâtiment) ; aucune donnée de collecte réelle.
- Association physique des bâtiments à l'IRIS par point intérieur ; la
  sélection d'un IRIS filtre les points d'adresse et les résultats de recherche,
  mais conserve le bâti et la voirie environnants pour ne pas couper artificiellement
  la continuité cartographique.
- Mémoire du navigateur : quelques IRIS déjà consultés sont mis en cache
  pendant la session. Pas d'index spatial côté client ; filtrage d'emprise
  élémentaire et chargement par IRIS suffisent pour Brest.
- Tests TypeScript : recherche, limites d'emprise et cohérence des fichiers.
  Les tests métier/IndexedDB existants ne sont pas modifiés : 12/12 tests réussis, build TypeScript/Vite réussi.
- Chromium headless : 1280 × 900 et 390 × 844, recherche rue de Siam,
  sélection, surlignage du bâti, filtrage IRIS, retour à la vue communale et
  secteur fictif contrôlés. Aucune erreur JavaScript ni requête externe pendant
  les deux simulations. Hors ligne, rechargement et recherche dans un secteur
  déjà consulté testés. Pas de test sur un smartphone physique.
- Lancement : `npm ci`, `npm test`, `npm run build`, `npm run dev`.
- PR empilée sur le chantier 02. Pas de modification de main ni de gh-pages.
