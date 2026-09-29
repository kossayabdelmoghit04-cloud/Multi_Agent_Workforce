# Schéma Sprint 3

## `agents`

La table `agents` contient la création d'agent de BE-001, sa configuration fonctionnelle introduite par BE-002 et son lifecycle BE-005.

| Colonne | Règle |
| --- | --- |
| `id` | Clé primaire |
| `organization_id` | Clé étrangère obligatoire vers `organizations.id`, indexée, suppression en cascade |
| `created_by` | Clé étrangère obligatoire vers `users.id`, suppression du créateur restreinte |
| `name` | Chaîne obligatoire de 150 caractères maximum |
| `description` | Texte nullable |
| `status` | Chaîne obligatoire, valeur initiale `inactive`; valeurs autorisées depuis BE-005 : `inactive`, `active` |
| `instructions` | Texte nullable, limité à 10 000 caractères par l'API de configuration |
| `language` | Chaîne nullable de 2 caractères; une valeur non nulle doit être `en`, `fr` ou `ar` |
| `tone` | Chaîne nullable de 20 caractères maximum; une valeur non nulle doit être `professional`, `friendly` ou `concise` |
| `created_at`, `updated_at` | Timestamps Laravel |

Les trois colonnes de configuration sont nullables afin de préserver les agents existants et de maintenir le parcours BE-001 : un agent peut être créé inactif, puis configuré ultérieurement. L'endpoint de configuration exige toutefois les trois valeurs ensemble.

PostgreSQL impose les contraintes suivantes :

- `status IN ('inactive', 'active')` depuis BE-005 ;
- `language IS NULL OR language IN ('en', 'fr', 'ar')` ;
- `tone IS NULL OR tone IN ('professional', 'friendly', 'concise')`.

La migration BE-005 élargit uniquement la contrainte PostgreSQL de statut; le type de la colonne reste inchangé.

L'organisation est l'autorité tenant. L'API n'utilise jamais un `organization_id`, un `created_by` ou un `status` fourni par le client. L'endpoint BE-002 ne modifie que `instructions`, `language` et `tone`; il ne permet pas de modifier `name` ou `description`. Les endpoints BE-005 modifient exclusivement `status` avec une valeur choisie par le serveur.
