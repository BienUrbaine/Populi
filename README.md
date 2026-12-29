# Populi — prototype de terrain, Brest

Prototype de carnet de terrain mobile-first (React/TypeScript, Leaflet, IndexedDB), non officiel INSEE.

## Exécuter

Node.js 22+ :

```sh
npm ci
npm run dev
npm test
npm run build
node scripts/verify-build.mjs
npm run preview
```

Le build statique est dans `dist/`. HTTPS (ou localhost) permet l'installation PWA. Aucun serveur de collecte ni télémétrie.

## Périmètre

- Carte : Prat Ledan, Recouvrance-Pontaniou, Recouvrance-Caffarelli ; contours des bâtiments IGN, recherche BAN (points masqués par défaut), liens publics adresse-bâtiment. Masque extérieur, OSM désaturé ou orthophoto IGN, plein écran, cadrage mémorisé et localisation/orientation à la demande.
- Reconnaissance, collecte et suivi : carnets initialement vides. Les adresses publiques ne sont pas des adresses attribuées au recensement et ne sont pas automatiquement importées. Les documents opérationnels sont attendus le 12 janvier 2027.
- IndexedDB : adresses, logements, passages ; aucune donnée fictive dans le carnet normal. L'ancienne base de démonstration est supprimée lors du lancement. Les tests utilisent des fixtures isolées. Pour exercer les carnets dans le navigateur, cliquer sur « Ouvrir l’atelier » ou ouvrir `?atelier=1` (y compris sur GitHub Pages) : 12 adresses et 30 lignes logement fictifs dans une base séparée, chargés à la demande. « Quitter l’atelier » revient au carnet normal.
- Hors ligne : application et référentiels locaux précachés (environ 100 Ko) ; fonds OSM et orthophoto IGN uniquement en ligne, sans téléchargement anticipé ni cache PWA dédié.

Le modèle métier provisoire hérite des six livrables de la PR #1. Les nomenclatures, délais, assiette de paiement et formats de restitution doivent être validés après formation. Aucun import opérationnel ni saisie nominative. IndexedDB n'est pas chiffrée par l'application ; toute utilisation réelle nécessite autorisation et validation de sécurité.

Voir [périmètre actuel et sources](docs/CHANTIER_06_SECTEURS.md) et [rapport initial](docs/CHANTIER_06_CARTOGRAPHIE.md).

Voir également [atelier métier et navigation](docs/CHANTIER_07_ATELIER.md).

[Tableau de bord, indicateurs et historisation](docs/CHANTIER_08_SUIVI.md). L’atelier existant conserve ses données ; réinitialiser volontairement l’atelier pour charger le scénario temporel enrichi.
