# Chantier 07 — atelier métier et navigation des carnets

## Exécuter

```sh
npm ci
npm run dev -- --open '/?atelier=1'
```

Ouvrir http://localhost:5173/?atelier=1 (ou le port indiqué par Vite). L'atelier local affiche 10 adresses inventées, 30 lignes logement (dont une rayée et cinq brouillons), trois secteurs inventés. Le jeu est chargé une seule fois puis conservé dans IndexedDB `populi-atelier-v1`. Le bouton Réinitialiser l'atelier demande confirmation et ne touche jamais la base `populi-collecte-v1`. Les dates de simulation sont relatives à la date d'initialisation afin d'éprouver les échéances dépassées et futures. Aucun nom, domicile, code d'accès, identifiant BAN, bâtiment réel ou coordonnée associé.

L'atelier est également accessible sur GitHub Pages via le bouton « Ouvrir l’atelier » ou l'URL `?atelier=1`. Le jeu fictif est chargé à la demande depuis un module séparé (également précaché par la PWA). Le mode normal reste le mode par défaut ; « Quitter l’atelier » recharge le carnet normal sans modifier sa base. Les boutons « Réinitialiser l’atelier » et « Quitter l’atelier » sont affichés côte à côte dans l’en-tête du mode test. La carte reste réelle et neutre à l'intérieur de l'atelier ; les correspondances carte-carnet sont couvertes par les tests de liaisons explicites, sans affecter de statut fictif à un bâtiment réel.

## Scénarios

- Maison avec rendez-vous papier ; immeuble à deux entrées ; écart de dénombrement, brouillon avant validation ; accès secondaire ; local non résidentiel exclu ; ruine, accès difficile ; collectif entièrement résolu.
- Logement vacant, réponse internet, retrait papier, proposition et confirmation FLNE, échéance passée et future, tentatives infructueuses, transmission et confirmation, radiation ; catégorie inconnue possible à la saisie.
- Reconnaissance : recherche accent/casse et filtre secteur, écarts, adresses à reconnaître et à valider ; saisie conjointe repérage/BAL ; état de sauvegarde.
- Collecte : filtre à traiter, relances, validation et résolution ; escalier/étage/position à la création ; distinction entre absence de ligne et collecte résolue.
- Suivi : filtre secteur et recherche, indicateurs recalculés, ouverture directe du logement en relance. Les dénominateurs restent ceux du modèle provisoire, pas les volumes BAN.

## Vérification

```sh
npm test
npm run build
node scripts/verify-build.mjs
```

Aucune règle de qualification officielle nouvelle n'est déduite des références. Les libellés, validité des transitions, dates et champs, modes de transmission, export et règles de rémunération doivent être revus après la formation du 12 janvier 2027. Les données réelles ne doivent pas être saisies sans autorisation et validation de sécurité. Ni la base locale ni le site public ne constituent un support de collecte homologué.
