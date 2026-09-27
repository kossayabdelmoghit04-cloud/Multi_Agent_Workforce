# Design System V1.0

Ce dossier rassemble les règles visuelles et les références conceptuelles validées de Multi-Agent Workforce V0. Il traduit la direction graphique en conventions exploitables par l'équipe produit et frontend, sans remplacer le cahier des charges fonctionnel ni les spécifications API.

## Ressources

| Ressource | Rôle |
| --- | --- |
| [Design System](design-system.md) | Identité, tokens, typographie, mise en page, composants, accessibilité et animations. |
| [Guide d'implémentation](implementation-guide.md) | Principes d'intégration React, TypeScript et Tailwind CSS. |
| [Référence du logo](branding/README.md) | Sens, variantes et règles d'usage du logo. |
| [Inventaire des maquettes](mockups/README.md) | Lecture fonctionnelle et limites des trois maquettes retenues. |
| [Vue d'ensemble](mockups/design-system-overview.png) | Identité visuelle, palette, typographie et composants. |
| [Guide du designer](mockups/designer-guide.png) | Responsabilités UX/UI, processus et livrables. |
| [Dashboard sombre et clair](mockups/dashboard-dark-light.png) | Comparaison conceptuelle des deux thèmes. |
| [Référence visuelle du logo](branding/logo-reference.png) | Planche raster existante contenant le logo infini validé. |

Les maquettes sont des **références conceptuelles validées** pour la direction visuelle. Elles ne constituent ni des spécifications fonctionnelles, ni des écrans contractuels pixel-perfect. Tous les noms, chiffres, dates, métriques et contenus qu'elles affichent sont fictifs.

## Relation avec les spécifications

Le cahier des charges et les documents fonctionnels priment sur les maquettes. À l'état actuel du dépôt, l'authentification, le shell du dashboard, la gestion des organisations, membres et invitations, ainsi que la création et la configuration backend d'un agent inactif sont implémentés. Le dashboard consomme les API réelles pour les membres et invitations; ses représentations d'agents, workflows, tâches, notifications, analytics, santé système et métriques d'exécution restent des aperçus UI mockés.

## Mise à jour et versionnement

- Toute modification de règle validée doit être relue par le produit et le design, puis versionnée avec la documentation associée.
- Conserver les sources originales; ne pas recomprimer ni écraser un visuel sans validation.
- Nommer les ressources publiées avec un nom stable, descriptif et en minuscules.
- Mettre à jour cet inventaire et les liens lors de tout ajout, remplacement ou retrait.
- Documenter séparément une proposition; ne la présenter comme validée qu'après décision explicite.
- Utiliser des commits ciblés, idéalement au format Conventional Commits (`docs: ...`).

## Divergence connue

Certaines planches sources montrent un symbole en forme de « M ». La direction validée étant le symbole infini, ces occurrences sont illustratives et ne doivent pas servir à produire un logo officiel. Aucun fichier SVG vectoriel officiel n'est présent dans ce dossier.
