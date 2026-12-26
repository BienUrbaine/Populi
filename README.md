# Populi — prototype (chantier 06)

Carnet de terrain mobile-first, **collecte exclusivement synthétique** et référentiel cartographique public. Populi n'est pas un outil officiel INSEE.

## Exécuter

Node.js 22+ et npm :

```sh
npm ci
npm run dev
```

Ouvrir l'URL affichée par Vite. Pour tester la PWA de production :

```sh
npm test
npm run build
npm run preview
```

Sur téléphone, servir `dist/` en HTTPS pour le service worker et l'installation PWA. `localhost` est également un contexte sécurisé. Après une première visite en ligne et activation du service worker, les ressources applicatives sont précachées. La carte de Brest utilise des fichiers statiques publics ; le secteur de démonstration fictif reste schématique. Aucun appel de tuiles, de géocodage, d'API ou de télémétrie à l'exécution. Les données cartographiques consultées sont mises en cache à la demande. Le build utilise des paths relatifs.

## Périmètre du prototype

- Reconnaissance : recherche, filtres, comparaison connu/repéré, anomalie 3, observations fictives, BAL, lettre, validation simulée ; pas d'exclusion ou création d'adresse opérationnelle.
- Collecte : regroupement par adresse, ajout de lignes et rangs, qualification, tentatives dépôt/retrait, réception papier/internet, RNP, proposition/confirmation FLNE, transmission distincte, radiation/réactivation et réouverture motivées.
- Suivi : comptes et ratios A/V/L/C/T de docs/05, dénominateurs explicites, relances potentielles, rayées, secondaires, exclues.
- Carte Leaflet : Brest (IRIS, bâti, voirie, recherche BAN, liens publics) et onglet distinct du secteur fictif avec accès aux carnets de démonstration.
- Stockage IndexedDB : trois object stores adresses/logements/passages, sauvegarde atomique des trois ensembles ; initialisation et réinitialisation de la démo ; pas de serveur.
- Cas test : collectif avec rang 002 rayé, maison BAL, adresse dégroupée, accès secondaire, bâtiment muré exclu, adresse sans coordonnées, FLNE proposée, logement vacant et retour papier non transmis.

## Hypothèses et limites

Source : six documents de la PR #1 (branche chantier-01-modelisation), en particulier dictionnaire 02, modèle 03, transitions 04 et indicateurs 05. La PR est encore provisoire. V0.2 est un **sous-ensemble** du dictionnaire (pas de saisie nominative, pas de codes ou questionnaires officiels). Nomenclatures incomplètes ; code retour D non implémenté. Le type individuel est une étiquette de démo. Aucune rémunération calculée.

Horloge de simulation fixée au 29/01/2027 15 h, fuseau UTC+01:00 ; saisie rétroactive pendant la période hivernale de la campagne. Saisie et événement distingués. Les valeurs d'exemple sont artificielles et les coordonnées ne représentent aucun ménage réel. Les textes libres sont réservés aux exemples inventés. Les actions de validation, confirmation et transmission sont explicitement simulées.

Certaines transitions ne sont pas exposées : import/export, correction de rang officiel, modification d'identifiants, édition de coordonnées, réconciliation des doublons, changement de périmètre validé, reprise détaillée de rendez-vous, correction de transmission isolée. Les rangs rayés restent réservés ; le modèle tient compte d'anciens rangs enregistrés même si le formulaire de correction n'existe pas encore. Le prototype doit être revu le 12 janvier pour les nomenclatures, délais, clôture, assiette de paiement et formats de restitution. Voir docs/06.

L'IndexedDB n'est pas une garantie de confidentialité : stockage non chiffré par l'application, accès partagé au profil navigateur, effacement ou perte possibles. Aucun import ni publication de données réelles de collecte. Les référentiels géographiques publics sont distincts. Toute utilisation opérationnelle nécessite autorisation explicite, analyse de sécurité et mise en conformité. Démonstration GitHub uniquement ; le chantier 06 ne modifie pas le déploiement Pages.

## Vérification

`npm test` : 12 tests automatisés (8 initiaux et 4 cartographiques dont l’intégrité du snapshot).
`npm run build` : vérification TypeScript et bundle Vite.
Navigation vérifiée sous Chromium headless (1280 × 900 et 390 × 844), recherche BAN, sélection IRIS, rendu bâti et secteur fictif. Rechargement hors ligne d’un secteur préalablement consulté vérifié. Installation PWA et ergonomie tactile à vérifier sur un véritable smartphone.

## Présentation graphique

La variante visuelle s'inspire de l'identité du service statistique public adoptée par l'Insee le 3 septembre 2025 ([communiqué de l'Insee](https://www.insee.fr/fr/information/8636821)). Palette Populi : marine `#202b54`, bleu `#264b9b`, violet `#6846ad`, fonds blancs et gris froids. Ces valeurs sont une interprétation graphique, pas des codes certifiés de la charte officielle. Les couleurs de statut restent sémantiques. Aucun logo officiel repris. Navigation de bureau horizontale, navigation mobile inférieure, listes structurées et indicateurs regroupés. Le modèle métier, les données synthétiques et le stockage local restent inchangés.

## Chantier 06 — Carte de Brest

La carte publique de Brest utilise des snapshots locaux IGN/Insee/BAN, indépendants du jeu de données de collecte fictif (onglet Secteur fictif). Aucun géocodage externe à l’exécution. Documentation, préparation et contrôles : [Chantier 06](docs/CHANTIER_06_CARTOGRAPHIE.md).
