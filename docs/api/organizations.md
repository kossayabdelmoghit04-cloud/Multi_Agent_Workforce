# API Organizations, membres, rôles et permissions

Cette API permet à un utilisateur authentifié de créer, lister et consulter ses organisations. Les autorisations sont évaluées selon son rôle dans chaque organisation. Toutes les routes utilisent l’authentification SPA Laravel Sanctum (`auth:sanctum`) et acceptent ou retournent du JSON.

## Format d’une organisation

```json
{
  "id": 1,
  "name": "Atlas Digital",
  "slug": "atlas-digital",
  "owner_id": 1,
  "current_user_role": "admin",
  "permissions": [
    "organization.view",
    "organization.update",
    "organization.members.view",
    "organization.members.add",
    "organization.members.remove",
    "organization.members.update_role"
  ]
}
```

`current_user_role` et `permissions` décrivent uniquement l’utilisateur authentifié dans l’organisation représentée. Ils peuvent donc différer entre deux organisations. Le frontend peut les utiliser pour présenter les actions disponibles, mais le backend contrôle systématiquement chaque requête.

Le slug est généré par le serveur à la création et reste stable après un renommage. Le propriétaire est automatiquement membre de l’organisation avec le rôle `owner`.

## Matrice des permissions

| Action | Owner | Manager | Admin | Employee |
| --- | --- | --- | --- | --- |
| Consulter l’organisation | Oui | Oui | Oui | Oui |
| Modifier le nom de l’organisation | Oui | Non | Oui | Non |
| Consulter les membres | Oui | Oui | Oui | Oui |
| Ajouter un membre existant | Oui | Non | Oui | Non |
| Retirer un membre ordinaire | Oui | Non | Oui | Non |
| Modifier le rôle d’un membre | Oui | Non | Oui | Non |

Les permissions exposées par l’API sont :

| Permission | Action |
| --- | --- |
| `organization.view` | Consulter l’organisation |
| `organization.update` | Modifier son nom |
| `organization.members.view` | Consulter ses membres |
| `organization.members.add` | Ajouter un utilisateur existant |
| `organization.members.remove` | Retirer un membre autorisé |
| `organization.members.update_role` | Modifier le rôle d’un membre autorisé |

### Règles particulières de l’administrateur

- Un administrateur peut gérer uniquement les membres `manager` et `employee`.
- Il ne peut ni modifier ni retirer le propriétaire, son propre compte ou un autre administrateur.
- Il peut attribuer uniquement les rôles `manager` et `employee`.
- Seul le propriétaire peut attribuer le rôle `admin`, retirer ce rôle ou retirer un membre qui le possède.
- Le rôle `owner` ne peut pas être attribué par ces endpoints et la propriété ne peut pas être transférée.

Le propriétaire conserve toutes les permissions de la matrice. Les rôles `manager` et `employee` sont en lecture seule dans le périmètre actuel. Leurs éventuels droits sur les agents IA, workflows, tâches ou autres modules futurs ne sont pas implémentés ici.

## Organisations

- `POST /api/organizations` crée une organisation. Le corps contient un `name` obligatoire, chaîne de 150 caractères maximum. `slug` et `owner_id` envoyés par le client sont ignorés.
- `GET /api/organizations` liste, de la plus récente à la plus ancienne, toutes les organisations dont l’utilisateur est membre, pas seulement celles dont il est propriétaire.
- `GET /api/organizations/{organization}` retourne une organisation accessible à l’utilisateur. Les quatre rôles peuvent la consulter.
- `PATCH /api/organizations/{organization}` renomme une organisation. Cette action est réservée aux rôles `owner` et `admin`; seul `name` est modifiable.

## Rôles d’organisation

Un rôle appartient à l’association entre un utilisateur et une organisation. Le même utilisateur peut donc posséder un rôle différent dans chaque organisation.

| Valeur | Libellé | Description actuelle |
| --- | --- | --- |
| `owner` | Propriétaire | Propriétaire unique correspondant à `organizations.owner_id` et gestionnaire complet |
| `manager` | Manager | Lecture seule pour les organisations et membres |
| `admin` | Administrateur | Gestion de l’organisation et des membres dans les limites décrites ci-dessus |
| `employee` | Employé | Lecture seule et rôle attribué par défaut à l’ajout |

## Membres

### Lister

`GET /api/organizations/{organization}/members`

Les quatre rôles peuvent consulter la liste. Chaque membre expose uniquement les champs publics suivants :

```json
[
  {
    "id": 1,
    "name": "Amina Example",
    "email": "amina@example.com",
    "role": "owner",
    "is_owner": true
  }
]
```

### Ajouter un utilisateur existant

`POST /api/organizations/{organization}/members`

```json
{
  "user_id": 2
}
```

Les rôles `owner` et `admin` peuvent ajouter un utilisateur existant. `user_id` est obligatoire et doit identifier un utilisateur existant. Le nouveau membre reçoit toujours le rôle `employee`. La réponse est `201 Created`. Un utilisateur déjà membre produit `409 Conflict`.

### Modifier le rôle d’un membre

`PATCH /api/organizations/{organization}/members/{user}/role`

```json
{
  "role": "manager"
}
```

Les valeurs de validation acceptées sont `manager`, `admin` et `employee`; `owner` est rejeté avec `422`. Le propriétaire peut attribuer ces trois rôles à tout membre ordinaire. Un administrateur peut cibler uniquement un `manager` ou un `employee` et ne peut attribuer que `manager` ou `employee`. Une réussite retourne `200 OK` avec le membre actualisé. Réattribuer le même rôle est idempotent.

Une tentative du propriétaire de modifier son propre rôle produit `409 Conflict`. Une tentative d’un administrateur de gérer un membre protégé produit `403 Forbidden`.

### Retirer un membre

`DELETE /api/organizations/{organization}/members/{user}`

Le propriétaire peut retirer tout membre ordinaire. Un administrateur peut retirer uniquement un `manager` ou un `employee`, jamais lui-même. La réponse réussie est `204 No Content`. Le propriétaire ne peut pas être retiré (`409 Conflict` lorsqu’il effectue lui-même la tentative). Un utilisateur absent de l’organisation produit `404 Not Found`.

## Isolation et erreurs HTTP

Chaque autorisation combine l’utilisateur authentifié, l’organisation ciblée, son rôle dans cette organisation et, lorsque nécessaire, le membre ciblé. Un rôle détenu dans une organisation n’accorde aucun droit dans une autre.

- `401 Unauthorized` : session Sanctum absente ou invalide.
- `403 Forbidden` : l’utilisateur est membre, mais son rôle ou la cible protégée interdit l’action.
- `404 Not Found` : ressource inexistante, membre absent ou organisation inaccessible à un utilisateur extérieur. Le `404` évite de divulguer l’existence d’une organisation à un non-membre.
- `409 Conflict` : adhésion dupliquée ou tentative du propriétaire de modifier ou retirer son propre rôle protégé.
- `422 Unprocessable Content` : données invalides, avec le format Laravel `message` et `errors`.

Pour une SPA, initialiser la protection CSRF via `/sanctum/csrf-cookie`, puis utiliser la session ouverte par les endpoints d’authentification existants. Aucune donnée de mot de passe ou de token n’est exposée par les Resources.

## Limites de cette étape

Ce RBAC couvre uniquement les organisations, leurs membres et leurs rôles. Les invitations, le transfert de propriété, les agents IA, workflows, tâches et autres fonctionnalités multi-tenant restent hors périmètre.
