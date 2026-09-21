# Design System V1.0

Les mentions **Validé** décrivent la direction approuvée. Les mentions **Proposition à valider** rendent cette direction implémentable mais nécessitent encore une décision produit/design.

## Identité de marque

**Validé**

- Nom : **Multi-Agent Workforce**.
- Symbole : une forme d'infini représentant la collaboration continue entre agents IA et humains.
- Slogan : **Intelligence in motion.**
- Principes : intelligence, collaboration, confiance et contrôle humain.
- Expression : professionnelle, minimaliste, accessible et adaptée à un SaaS.

## Palette graphique

### Couleurs de référence validées

Les couleurs de marque structurent l'identité; les couleurs sémantiques communiquent un état et ne doivent pas être choisies uniquement pour leur apparence.

| Catégorie | Token | Valeur | Usage |
| --- | --- | --- | --- |
| Marque/neutre | Deep Navy | `#0B1020` | Fond sombre principal |
| Marque/neutre | Slate | `#1A2235` | Surfaces sombres |
| Marque/neutre | Soft White | `#F8FAFC` | Fond ou texte clair |
| Marque | Electric Blue | `#2563EB` | Action principale, accent |
| Marque | Violet IA | `#7C3AED` | Accent IA |
| Marque | Cyan | `#22D3EE` | Données et mise en évidence |
| Sémantique | Success | `#16A34A` | Réussite |
| Sémantique | Warning | `#F59E0B` | Avertissement |
| Sémantique | Error | `#EF4444` | Erreur |
| Neutre | Gray | `#94A3B8` | Information secondaire |

### Tokens de thème proposés

Les valeurs suivantes sont des **propositions à valider**. Les teintes de premier plan sont adaptées à chaque fond plutôt que réutilisées aveuglément. Les couples doivent être testés selon WCAG 2.1 AA dans leur contexte réel.

| Rôle | Dark | Light |
| --- | --- | --- |
| `color-bg` | `#0B1020` | `#F8FAFC` |
| `color-surface` | `#1A2235` | `#FFFFFF` |
| `color-surface-muted` | `#111A2E` | `#F1F5F9` |
| `color-text` | `#F8FAFC` | `#0B1020` |
| `color-text-muted` | `#CBD5E1` | `#475569` |
| `color-border` | `#334155` | `#CBD5E1` |
| `color-primary` | `#60A5FA` | `#1D4ED8` |
| `color-primary-text` | `#0B1020` | `#FFFFFF` |
| `color-focus` | `#22D3EE` | `#2563EB` |
| `color-success` | `#4ADE80` | `#15803D` |
| `color-warning` | `#FBBF24` | `#B45309` |
| `color-error` | `#F87171` | `#B91C1C` |

Les couleurs sémantiques ne doivent jamais être le seul vecteur d'information : ajouter libellé, icône ou message. Les dégradés bleu–violet–cyan sont réservés aux accents de marque, illustrations et actions IA, avec parcimonie.

## Typographie

**Validé :** famille `Inter`, avec une pile de repli sans serif. **Proposition à valider :** échelle typographique ci-dessous.

| Style | Taille / interligne | Poids |
| --- | --- | --- |
| H1 | 48 / 56 px | 700 |
| H2 | 32 / 40 px | 600 |
| H3 | 24 / 32 px | 600 |
| H4 | 20 / 28 px | 500 |
| Texte courant | 16 / 24 px | 400 |
| Label | 14 / 20 px | 500 à 600 |
| Caption | 12 / 16 px | 400 |

Sur petits écrans, réduire les titres de façon fluide sans modifier l'ordre sémantique des niveaux. Limiter les graisses aux besoins de hiérarchie et garantir un zoom navigateur jusqu'à 200 % sans perte de contenu.

## Layout

**Validé :** interface responsive, professionnelle et minimaliste. **Propositions à valider :**

- Grille de 12 colonnes sur desktop, 6 sur tablette et 4 sur mobile, avec gouttières adaptatives.
- Échelle d'espacement fondée sur 8 px; demi-pas de 4 px uniquement pour les ajustements fins.
- Sidebar persistante sur grand écran, repliée derrière une commande explicite sur mobile; topbar stable pour le contexte, la recherche et les actions globales.
- Conteneur principal centré avec largeur maximale adaptée aux écrans de données; cartes regroupées par sujet, sans imbrication excessive.
- Rayons cohérents proposés : 8 px pour les contrôles et 12 à 16 px pour les cartes et modales; bordure de 1 px avec le token du thème.
- Sur mobile : une colonne, actions principales accessibles, tableaux transformés ou défilables avec en-têtes compréhensibles, aucune dépendance au survol.

## Composants UI

Ces comportements sont des **propositions à valider**, fondées sur la direction approuvée.

- **Buttons :** variantes primary, secondary, ghost et destructive; états default, hover, active, focus, loading et disabled. Une action principale maximum par zone.
- **Inputs et formulaires :** label persistant, aide et erreur associées au champ, validation après interaction ou soumission, saisie jamais identifiée par le placeholder seul.
- **Select :** libellé accessible, clavier complet, valeur sélectionnée explicite, comportement mobile natif si préférable.
- **Modals :** titre et description, focus piégé puis restitué, fermeture par `Escape` sauf opération bloquante, confirmation des actions destructives.
- **Tables :** vrais en-têtes, tri annoncé, pagination explicite, alignement adapté au type de donnée et alternative mobile.
- **Badges :** libellé court, forme et texte en complément de la couleur; réservés aux statuts ou catégories.
- **Cards :** hiérarchie titre/contenu/action constante; carte entière cliquable uniquement si son rôle et son focus restent clairs.
- **Notifications :** succès, information, avertissement et erreur; messages actionnables et persistants lorsque l'utilisateur doit intervenir.
- **Navigation :** position active identifiable, intitulés stables, fil d'Ariane lorsque la profondeur l'exige.
- **Loading :** indicateur nommé, skeleton seulement si la structure est connue, prévention des doubles soumissions.
- **Empty :** expliquer l'absence de données et proposer l'action pertinente sans inventer de contenu.
- **Error :** cause compréhensible sans détail sensible, récupération ou nouvelle tentative quand elle est possible.

## Accessibilité

**Validé :** l'interface doit être accessible. Critères d'implémentation :

- Viser WCAG 2.1 AA : contraste de 4,5:1 pour le texte courant et 3:1 pour le grand texte et les composants graphiques nécessaires.
- Assurer toutes les actions au clavier, dans un ordre logique, sans piège de focus.
- Afficher un focus visible contrasté et non masqué.
- Fournir labels programmatiques, noms accessibles, messages d'erreur reliés et alternatives textuelles pertinentes.
- Conserver contenu, actions et compréhension du parcours sur mobile et jusqu'à 200 % de zoom.
- Respecter les préférences de contraste et de réduction des animations lorsque prises en charge.

## Animations

**Validé :** transitions discrètes et feedback visuel utile. **Propositions à valider :** transitions d'interface de 150 à 250 ms, animation plus longue uniquement pour expliquer un workflow, et absence d'animation décorative bloquante. Sous `prefers-reduced-motion: reduce`, supprimer déplacements, parallaxes et boucles; conserver un changement d'état immédiat et compréhensible.
