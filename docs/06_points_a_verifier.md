# Populi — Points à vérifier le 12 janvier 2027

Liste à apporter à la première formation et à réexaminer avant le début de la collecte le 21 janvier. Priorité P0 = préalable indispensable ; P1 = nécessaire à la fiabilité des données et workflow ; P2 = confort/évolution. Les documents actuels sont pédagogiques et la retranscription fournie est incomplète à partir du §6.2.

| Priorité | Sujet / question | Pièce ou décision attendue | Impact |
|---|---|---|---|
| P0 | Un outil personnel est-il autorisé pour le suivi du recensement ? Quelles données peuvent être stockées, sur quel matériel et sous quelle responsabilité ? | Autorisation/consignes explicites INSEE/commune, règles de secret, sécurité, export et effacement | Aucune donnée réelle ni mise en service avant autorisation |
| P0 | Le stockage d'adresse, effectifs, horaires, noms ou notes est-il permis ? Peut-on éviter les champs nominatifs ? | Liste des données autorisées, durée de conservation, accès, sauvegarde, suppression, mesures en cas de perte du téléphone | Dictionnaire et architecture technique ; noms désactivés par défaut |
| P0 | Récupérer les supports opérationnels complets, dont légendes et consignes de dépôt, retrait, relance et clôture | Liste d'adresses, carnet de collecte, guide, exemple de données fictives | Vérifier les sources pages 1–10 et la partie manquante |
| P1 | Identifiants : format et portée du code IRIS, département, commune, rang A/L, secteur et suffixes ; règles d'adresse nouvelle et numéro de logement ajouté | En-têtes et exemples définitifs | Unicité, import et export, conservation des zéros |
| P1 | Catégories/types adresse : HAB/HOT/RHO (signification RHO), type COLLECTIVE et autres valeurs ; renvoi page carnet | Légendes lisibles | Nomenclatures source, champ de renvoi |
| P1 | Codes numériques d'anomalie reconnaissance (seul 3 attesté) ; motifs collecte et éventuelle correspondance entre les deux | Légendes exactes ; règles d'exclusion et validation | Domaines distincts, pas de codes inventés |
| P1 | Adresse dégroupée, accès secondaire, adresse non trouvée, déjà recensée, adresse nouvelle et correction de rangs | Protocole local et exemples anonymisés/fictifs | Intégrité, périmètre, doublons |
| P1 | Qu'entend-on par différence significative entre logements connus et repérés ? Qui décide de BAL et quand ? | Consignes coordonnateur et secteurs particuliers | Alertes, éligibilité, validation |
| P1 | Catégories de logement : cas ambigus (étudiants, multi-résidence, logements en construction, locaux rayés) ; type bâtiment ; communauté | Nomenclatures exhaustives et règles | Qualification, conservation des rangs |
| P1 | BI dépôt et surtout BI retrait : effectif déclaré, bulletins remis/récupérés, retour internet ; est-ce un nombre par tentative ou final ? | Exemples renseignés ; légende | Ne pas sommer ; distinguer signification si besoin |
| P1 | Signification exacte de D (retour direct) ; règles d'usage du code R ; mode prévu vs mode effectif | Légende retour et modalités de signalement communal | Retours, taux de résolution |
| P1 | Chronologie : préparation notice, dépôt BAL, contacts, échéance, rendez-vous, relance, récupération, réponse internet/directe, délais et fréquence | Guide complet et règles locales | Nature/résultat des passages, transitions, indicateurs |
| P1 | FLNE : ALD/IAJ/R, nombre de démarches, critères, justificatifs et rôle du coordonnateur ; confirmation RNP | Consignes officielles et locales | État proposé/confirmé, clôture |
| P1 | Comment le coordonnateur valide les adresses et dossiers, communique les réponses et retours, corrige les erreurs ? Quelles preuves de transmission et confirmation ? | Circuit papier/applicatif officiel | Distinction reconnaissance/validation/transmission |
| P1 | Origine et format d'import de la liste d'adresses : papier/tableur/autre ; export autorisé, identifiants et format de restitution | Fichier de test synthétique, schéma, consignes | Import/export, contrôles et réconciliation |
| P1 | Comment sont comptés et rémunérés les logements, y compris FLNE, RNP, rayés, adresses nouvelles et situations particulières ? | Règles de rémunération et validation de la commune | Aucun calcul de rémunération en V0.1 |
| P1 | Les communautés et HMSA relèvent-ils d'un outil distinct ? | Circuit spécifique, documents autorisés | Hors périmètre logement V0.1 |
| P2 | Fonds cartographiques, coordonnées disponibles, droits d'usage, précision, fonctionnement hors réseau | Liste et autorisations ; exemples synthétiques | Carte, stockage local |
| P2 | Contraintes de téléphone, sauvegardes autorisées, saisie rapide et préférences de présentation | Tests supervisés sur cas fictifs | Ergonomie et choix technique |

## Gate phase 2

1. Lever les P0 ; sinon rester en prototype à données synthétiques.
2. Comparer les en-têtes et légendes définitifs au dictionnaire (ne pas écraser les champs proposés comme des prescriptions INSEE).
3. Revoir les états, conditions et calculs avec un scénario collectif, un accès secondaire, un RNP et un FLNE ; conserver les identifiants techniques lors des migrations.
4. Valider les formats de saisie/import/export et la sécurité ; aucun export opérationnel avant validation. Les données et documents nominatifs restent hors GitHub.
