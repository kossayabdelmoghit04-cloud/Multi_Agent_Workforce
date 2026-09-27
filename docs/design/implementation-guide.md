# Guide d'implémentation frontend

Ce guide prépare l'intégration du Design System sans imposer de modification immédiate au frontend. Les spécifications fonctionnelles et les contrats API restent prioritaires.

## Fondations

1. Centraliser les tokens sémantiques (couleurs, typographie, espacements, rayons, ombres et durées) dans la configuration CSS/Tailwind plutôt que disperser des valeurs brutes dans les composants.
2. Mapper les utilitaires Tailwind vers des rôles comme `bg-surface`, `text-muted`, `border-default` et `status-error`; ne pas encoder le thème dans le nom d'un composant.
3. Construire des composants React réutilisables, typés et composables. Séparer primitive visuelle, logique métier et accès API.
4. Définir Dark, Light et System. `System` suit `prefers-color-scheme`; un choix explicite de l'utilisateur le remplace et peut être persisté sans stocker de donnée sensible.
5. Appliquer le thème avant le premier rendu pour éviter un flash incorrect, puis exposer la sélection avec un contrôle accessible.
6. Garder navigation, emplacement des actions principales et intitulés cohérents entre thèmes et tailles d'écran.

## États et qualité

Chaque vue distante doit définir les états `loading`, `empty`, `error` et `success`. Préserver les données utiles pendant une actualisation, empêcher les doubles soumissions, annoncer les changements importants via une zone live adaptée et fournir une récupération lorsque l'erreur est réversible.

Pour chaque composant et page :

- utiliser les éléments HTML sémantiques avant ARIA;
- garantir navigation clavier, focus visible, labels et messages associés;
- vérifier les contrastes réels, y compris hover, disabled, focus et statuts;
- respecter `prefers-reduced-motion`;
- tester au clavier, au zoom 200 %, sur mobile et desktop, dans les thèmes Dark, Light et System;
- couvrir les états métier et les erreurs API par des tests ciblés.

## Principes par espace

### Dashboard

Le dashboard React actuel possède un shell responsive avec sidebar, topbar, switcher d'organisation, thèmes sombre/clair et langues EN/FR/AR avec RTL. Les cartes de membres et d'invitations ainsi que le nombre de membres utilisent les API réelles de l'organisation active. Le backend expose aussi la création et la configuration d'un agent inactif, sans intégration frontend. Les KPI Agents/Workflows/Tasks, l'orchestration, les métriques d'exécution, les tâches récentes et les notifications utilisent toujours des mocks isolés; les actions correspondantes restent désactivées ou marquées « bientôt disponible ».

### Organizations

Fournir liste, création, consultation et modification conformément au contrat API existant. Afficher un empty state actionnable, une validation proche du champ, une confirmation de succès et une erreur récupérable. Le slug en lecture seule doit être clairement distingué du nom modifiable.

### Agents

Prévoir une liste et des cartes compatibles avec statuts et capacités, mais ne définir ni actions, ni métriques, ni cycle de vie avant leur spécification. Les représentations d'agents dans les maquettes sont illustratives.

### Workflows

Réserver une structure capable d'exprimer étapes, état et progression. Toute édition visuelle, exécution, historique ou automatisation doit être pilotée par le cahier des charges et par des contrats API validés.

### Approvals

Mettre en avant la décision, son contexte, l'auteur, le risque et la traçabilité. Les actions d'approbation/refus exigent confirmation adaptée, état de soumission et résultat explicite. Les règles d'autorisation ne doivent jamais reposer uniquement sur l'interface.

### Settings

Regrouper les réglages par portée (utilisateur, organisation ou système), indiquer leur effet et demander confirmation pour les changements sensibles. Les préférences de thème peuvent être appliquées immédiatement; les autres réglages attendent une spécification.

## Séquence d'intégration proposée

1. Valider les tokens de thème et leurs contrastes.
2. Créer les primitives accessibles (Button, Field, Select, Badge, Card, Dialog, Table et feedback states).
3. Construire le shell responsive (sidebar, topbar et zone principale).
4. Intégrer les écrans réellement spécifiés, en commençant par les parcours existants.
5. Tester composants et parcours dans les trois modes de thème et aux largeurs cibles.
6. Faire valider visuellement, puis documenter tout écart intentionnel avec les maquettes.
