# Base de données — Sprint 2

Cette page décrit le schéma effectivement créé par les migrations de fin de Sprint 2. PostgreSQL est la base de référence de production et de CI. Le profil SQLite sert uniquement aux tests locaux rapides et possède des adaptations de contraintes.

## `organizations`

| Colonne | Définition |
| --- | --- |
| `id` | Identifiant bigint auto-incrémenté, clé primaire |
| `name` | Chaîne obligatoire, 150 caractères maximum |
| `slug` | Chaîne obligatoire, 180 caractères maximum, unique |
| `owner_id` | Clé étrangère obligatoire vers `users.id` |
| `created_at`, `updated_at` | Timestamps Laravel |

La suppression en cascade du propriétaire n'est pas configurée. Pour chaque organisation, il doit exister exactement un membership dont `organization_id` correspond à l'organisation, `user_id` correspond à `owner_id` et `role` vaut `owner`. La création applicative ajoute ce membership dans la même transaction que l'organisation.

Sous PostgreSQL, le constraint trigger différé `organizations_owner_membership_presence_trigger` vérifie cet invariant à la fin de la transaction qui crée l'organisation. Une création SQL directe doit donc créer l'organisation et son membership owner dans une même transaction. Le trigger `organizations_owner_id_immutable_trigger` interdit ensuite toute modification de `owner_id`, car le transfert de propriété n'est pas pris en charge pendant ce sprint.

## `organization_user`

Le membership est stocké dans `organization_user`; il n'existe pas de table `organization_members`.

| Colonne | Définition |
| --- | --- |
| `id` | Identifiant bigint auto-incrémenté, clé primaire |
| `organization_id` | Clé étrangère vers `organizations.id`, suppression en cascade |
| `user_id` | Clé étrangère vers `users.id`, suppression en cascade |
| `role` | Chaîne obligatoire de 20 caractères maximum, `employee` par défaut |
| `created_at`, `updated_at` | Timestamps Laravel |

Contraintes et index :

- unicité de `(organization_id, user_id)` ;
- index sur `user_id` ;
- index unique partiel `organization_user_single_owner_unique` sur `organization_id` lorsque `role = 'owner'` ;
- sous PostgreSQL, contrainte `CHECK` limitant `role` à `owner`, `manager`, `admin` ou `employee` ;
- sous PostgreSQL, le trigger `organization_user_owner_role_trigger` impose que le seul membership `owner` corresponde à `organizations.owner_id`, interdit `owner` à tout autre utilisateur et empêche de supprimer, déplacer ou déclasser le membership owner existant.

Une suppression ou une mutation SQL isolée du membership owner est rejetée avec une violation de contrainte. Les suppressions et changements de rôle des membres ordinaires restent autorisés. La suppression d'une organisation reste également autorisée : après la suppression de la ligne parente, les memberships sont supprimés par `ON DELETE CASCADE` sans être bloqués par le trigger. La suppression d'un utilisateur propriétaire reste refusée par la clé étrangère `organizations.owner_id` sans cascade.

## `organization_invitations`

| Colonne | Définition |
| --- | --- |
| `id` | Identifiant bigint auto-incrémenté, clé primaire |
| `organization_id` | Clé étrangère vers `organizations.id`, suppression en cascade |
| `email` | Adresse normalisée obligatoire |
| `role` | Chaîne obligatoire de 20 caractères maximum |
| `token_hash` | Hash SHA-256 de 64 caractères, unique ; le token brut n'est pas stocké |
| `status` | Chaîne obligatoire de 20 caractères maximum, `pending` par défaut |
| `invited_by` | Clé étrangère obligatoire vers `users.id` |
| `expires_at` | Timestamp obligatoire |
| `accepted_at`, `declined_at`, `cancelled_at` | Timestamps nullable selon la transition terminale |
| `created_at`, `updated_at` | Timestamps Laravel |

Contraintes et index PostgreSQL :

- `CHECK (role IN ('admin', 'manager', 'employee'))` ;
- `CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled', 'expired'))` ;
- index sur `(email, status)` ;
- index sur `(organization_id, created_at)` ;
- index unique partiel `organization_invitations_pending_email_unique` sur `(organization_id, email)` lorsque `status = 'pending'`.

L'index partiel garantit au plus une ligne au statut `pending` pour une adresse normalisée dans une organisation, y compris en cas de concurrence. Lors d'une réinvitation, l'application verrouille l'ancien `pending`; s'il est arrivé à expiration, elle le passe à `expired` avant d'insérer le nouveau `pending`. Une défaillance de notification annule toute la transaction, y compris ces changements, et ne laisse aucune nouvelle invitation inutilisable.

La suppression en cascade est configurée pour l'organisation, mais pas pour `invited_by`.

## Dette documentaire

`docs/uml/UML_DB_Model.png` n'est pas modifié dans QA-S2-009. Une mise à jour future devra représenter les triggers PostgreSQL qui portent l'invariant du membership owner.
