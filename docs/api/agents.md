# API Agents — création, configuration et modification

BE-001 expose la création d'un agent inactif rattaché à une organisation. BE-002 permet de définir sa configuration fonctionnelle avec des instructions métier, une langue principale et un ton. BE-003 permet de modifier son nom et sa description. L'activation, la désactivation, l'exécution et la liste des agents ne font pas partie de ce contrat.

## Créer un agent

`POST /api/organizations/{organization}/agents`

La route exige une session Laravel Sanctum valide. Le middleware tenant résout l'organisation depuis la route et retourne `404 Not Found` lorsqu'elle n'existe pas ou lorsque l'utilisateur n'en est pas membre.

Les rôles `owner`, `admin` et `manager` possèdent la permission `agents.create`. Le rôle `employee` reçoit `403 Forbidden`.

Corps JSON :

```json
{
  "name": "Customer Support Agent",
  "description": "Handles first-level customer support."
}
```

`name` est obligatoire, doit être une chaîne et ne peut pas dépasser 150 caractères. `description` est facultative, nullable, et limitée à 5 000 caractères.

Le serveur détermine toujours `organization_id` depuis le contexte tenant, `created_by` depuis l'utilisateur authentifié et `status` avec la valeur initiale `inactive`. Les valeurs client pour ces champs, ainsi que pour `id`, les champs de configuration et les timestamps, sont ignorées.

Un agent est créé sans configuration : `instructions`, `language` et `tone` valent `null` jusqu'à l'appel de l'endpoint dédié. Une création réussie retourne `201 Created`, sans enveloppe :

```json
{
  "id": 1,
  "organization_id": 1,
  "created_by": 2,
  "name": "Customer Support Agent",
  "description": "Handles first-level customer support.",
  "instructions": null,
  "language": null,
  "tone": null,
  "status": "inactive",
  "created_at": "2026-09-26T12:00:00.000000Z",
  "updated_at": "2026-09-26T12:00:00.000000Z"
}
```

## Configurer un agent

`PUT /api/organizations/{organization}/agents/{agent}/configuration`

La route exige une session Laravel Sanctum valide. Les rôles `owner`, `admin` et `manager` possèdent la permission `agents.configure`; le rôle `employee` reçoit `403 Forbidden`.

L'organisation de la route est l'unique autorité tenant. Une organisation inaccessible à l'utilisateur retourne `404 Not Found`. L'agent est ensuite recherché uniquement parmi les agents de cette organisation : un identifiant inconnu ou appartenant à une autre organisation retourne également `404 Not Found`.

Corps JSON :

```json
{
  "instructions": "You are a customer support assistant. Help customers with first-level support requests.",
  "language": "fr",
  "tone": "professional"
}
```

Les trois champs sont obligatoires pour ce remplacement complet de configuration :

- `instructions` : chaîne métier non vide, limitée à 10 000 caractères ;
- `language` : langue principale, parmi `en`, `fr` et `ar` ;
- `tone` : ton de communication, parmi `professional`, `friendly` et `concise`.

L'endpoint ne persiste que ces trois champs. Les valeurs client pour `id`, `organization_id`, `created_by`, `name`, `description`, `status`, `created_at` et `updated_at` sont ignorées et ne peuvent pas modifier l'agent. En particulier, configurer un agent ne change jamais son statut `inactive`.

Une configuration réussie retourne `200 OK` avec la ressource Agent complète, sans enveloppe :

```json
{
  "id": 1,
  "organization_id": 1,
  "created_by": 2,
  "name": "Customer Support Agent",
  "description": "Handles first-level customer support.",
  "instructions": "You are a customer support assistant. Help customers with first-level support requests.",
  "language": "fr",
  "tone": "professional",
  "status": "inactive",
  "created_at": "2026-09-26T12:00:00.000000Z",
  "updated_at": "2026-09-26T12:05:00.000000Z"
}
```

Les erreurs conservent les conventions communes : `401` sans authentification, `403` pour un rôle membre non autorisé, `404` pour un tenant absent ou inaccessible ou pour un agent absent du tenant, et `422` pour une validation échouée.

## Modifier les informations générales d'un agent

`PATCH /api/organizations/{organization}/agents/{agent}`

La route exige une session Laravel Sanctum valide. Les rôles `owner`, `admin` et `manager` possèdent la permission `agents.update`; le rôle `employee` reçoit `403 Forbidden`.

L'organisation de la route reste l'unique autorité tenant. Une organisation inexistante ou inaccessible, un agent inexistant, ou un agent appartenant à une autre organisation retourne `404 Not Found`.

Corps JSON :

```json
{
  "name": "Updated Agent",
  "description": "Updated description"
}
```

`name` est obligatoire, doit être une chaîne et ne peut pas dépasser 150 caractères. `description` est facultative, nullable, doit être une chaîne lorsqu'elle est fournie et ne peut pas dépasser 5 000 caractères.

Seuls `name` et `description` sont modifiables. Les valeurs client pour `id`, `organization_id`, `created_by`, `status`, `instructions`, `language`, `tone`, `created_at` et `updated_at` sont ignorées. La configuration reste exclusivement modifiable via l'endpoint BE-002; BE-003 ne peut ni déplacer un agent, ni changer son créateur historique, ni l'activer ou le désactiver.

Une modification réussie retourne `200 OK` avec la ressource Agent complète et mise à jour, sans enveloppe. Les erreurs suivent les conventions communes : `401` sans authentification, `403` pour un membre sans permission, `404` pour un tenant ou un agent inaccessible/inexistant, et `422` lorsque le payload est invalide.
