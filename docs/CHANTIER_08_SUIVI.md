# Chantier 08 — suivi et supervision

Le tableau de bord utilise les trois tables du carnet. Aucun calcul externe, aucune dépendance nouvelle. Les graphiques SVG sont inclus au build PWA. La recherche d'adresse et le filtre secteur restent dans les carnets, mais pas dans Suivi.

## Indicateurs (stocks)

| Indicateur | Définition, unité et périmètre |
|---|---|
| Attribuées | Toutes les lignes adresse du carnet, y compris exclues et accès secondaires. |
| A | Adresses à recenser ou à confirmer (hors exclusions et secondaires). |
| Reconnues / avancement | Adresses A dont la reconnaissance est effectuée / A. |
| Validées / avancement | Adresses A à recenser, validées (V) / A. |
| Connus et repérés | Sommes des valeurs non nulles sur A ; couverture affichée. Les valeurs inconnues ne valent pas zéro. Comparaison graphique limitée aux adresses renseignées sur les deux champs ; écart = effectifs différents, pas somme des écarts. |
| Lettres, exclusions, accès secondaires | Adresses de l'ensemble du carnet dont le champ correspondant est renseigné positivement. Ne compte pas les lettres par logement. |
| Anomalies à examiner | Adresses avec motif, difficulté, validation à revoir ou écart de dénombrement, une seule fois par adresse. |
| Identifiés | Lignes logement actives avec rang non vide, appartenant à A, y compris brouillons. |
| L / à recenser | Lignes actives avec rang non vide appartenant à V. Radiation ou perte de validation retire les lignes du dénominateur. |
| C / résolus | L dont l'état est réponse reçue, RNP qualifiée ou FLNE confirmée. Collecte C/L ; reste = L − C. |
| Internet / papier | C avec réponse reçue et code retour I/P (pas le mode prévu). Un retour sans code I/P peut être inclus dans C mais pas dans ces deux compteurs. |
| RNP / FLNE | L dans l'état correspondant. FLNE proposée = attente, non résolue ; confirmée = résolue. |
| Tentatives infructueuses | Événements de dépôt/retrait avec résultat sans_contact rattachés aux lignes L actuelles. Plusieurs tentatives réelles sur un logement sont distinctes. |
| Échéances dépassées | L non résolus, date limite antérieure au jour de Paris ou rendez-vous antérieur à l'instant courant ; une occurrence par logement. |
| T / transmis | C transmis ou confirmé ; taux T/C. Confirmés : sous-ensemble de T. |
| Répartition par état | Partition exclusive des lignes L, pas des événements. |

Tout taux à dénominateur nul est non calculable. Les secteurs suivent les IRIS opérationnels déjà utilisés ; clé composée campagne/commune/IRIS. La consolidation porte uniquement sur le carnet courant.

## Temporalité

- Les courbes sont des stocks nets de fin de jour (ou fin de semaine, lundi–dimanche), pas des cumuls irréversibles de clics. Toute transition de reconnaissance, validation, identification ou collecte enregistre désormais dans le passage un champ optionnel `suivi` : numéro de séquence par carnet, cinq stocks avant/après, indicateur d'entrée en reconnaissance effectuée. Atomicité avec le métier dans la transaction IndexedDB existante ; aucune migration destructive.
- Les stocks sont datés de la **saisie**, non de la visite potentiellement antidatée. L'ordre est la séquence, préservée après relecture IndexedDB. Une réouverture, radiation, réactivation ou modification de périmètre modifie le stock ; répétition d'un état n'ajoute pas une unité. Une rupture entre instantanés masque le passé devenu non fiable ; une divergence avec le stock courant masque toute la série. La série commence au premier instantané fiable et ne reconstitue pas les états antérieurs. Entre deux instantanés, le dernier état enregistré est conservé. Semaine en cours partielle.
- Histogrammes de flux par **date d’action** Europe/Paris : adresses distinctes avec reconnaissance terminée dans la période, une par période ; une nouvelle entrée dans l'état après correction peut compter une autre période. Pour un passage ancien sans instantané, seule l'action explicite de reconnaissance effectuée est attestée, pas la première reconnaissance absolue ni son périmètre passé. L'activité collecte compte les événements logement, y compris identification, qualification, corrections et radiations ; pas un nombre de visites physiques ni de dossiers. Aucun événement enregistré ≠ preuve d'inactivité. Les événements futurs ne sont pas inclus. Séparation flux / stock volontaire.
- Les anciennes données restent intactes et les flux existants sont exploités. Le scénario de l'atelier est généré par transitions sur 20 jours fictifs relatifs à la date d’initialisation, pour obtenir des états et flux cohérents. Une base atelier déjà initialisée n’est pas écrasée ; le bouton de réinitialisation effectue ce changement seulement sur confirmation.

## Contrôles et supervision

Situations à vérifier : reconnaissance non validée, écarts, absence de logement sur adresse validée, catégorie inconnue, échéance dépassée, au moins deux tentatives infructueuses enregistrées sur un dossier non résolu (seuil local provisoire de signalement, pas une consigne métier), FLNE en attente, résolu non transmis, signalements de reconnaissance. Incohérences avérées du modèle : validation sans reconnaissance, résolution sans catégorie, transmission sans résolution. Les contrôles ne sont pas exclusifs et ne constituent pas une mesure de performance. Accès direct à la fiche adresse ou logement.

L'agrégation pure reçoit un carnet et peut être réutilisée par source. `Adresse.agent_id` facultatif, non renseigné ni utilisé dans l’atelier : futur rattachement à définir, sans nouvelle table ni login. Une consolidation réelle devra identifier les carnets, dédupliquer les attributions (campagne/commune/IRIS/rang), gérer les changements d’affectation et agréger les instantanés par source ; les taux ne pourront pas être moyennés. Pas de fonctionnalité multi-agents simulée.

## Vérification

`npm test`, `npm run build`, `node scripts/verify-build.mjs`. Tests : stocks et périmètres, somme sectorielle, contrôles, journal chronologique quotidien/hebdomadaire, anciens événements, déduplication, correction/radiation/réactivation, ruptures et absence de reconstruction fictive. Les règles définitives restent à confirmer après le 12 janvier 2027.
