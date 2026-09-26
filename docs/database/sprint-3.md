# Schéma Sprint 3

## `agents`

La table `agents` contient la fondation minimale de BE-001 pour créer un agent dans une organisation.

| Colonne | Règle |
| --- | --- |
| `id` | Clé primaire |
| `organization_id` | Clé étrangère obligatoire vers `organizations.id`, indexée, suppression en cascade |
| `created_by` | Clé étrangère obligatoire vers `users.id`, suppression du créateur restreinte |
| `name` | Chaîne obligatoire de 150 caractères maximum |
| `description` | Texte nullable |
| `status` | Chaîne obligatoire, valeur initiale et seule valeur BE-001 : `inactive` |
| `created_at`, `updated_at` | Timestamps Laravel |

PostgreSQL impose `status IN ('inactive')` pendant BE-001. Une tâche ultérieure devra faire évoluer explicitement cette contrainte avant d'introduire une transition de statut.

L'organisation est l'autorité tenant. L'API n'utilise jamais un `organization_id`, un `created_by` ou un `status` fourni par le client.
