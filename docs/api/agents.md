# API Agents — création

BE-001 expose uniquement la création d'un agent rattaché à une organisation. La configuration, la modification, l'activation, la désactivation, l'exécution et la liste des agents ne font pas partie de ce contrat.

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

Le serveur détermine toujours `organization_id` depuis le contexte tenant, `created_by` depuis l'utilisateur authentifié et `status` avec la valeur initiale `inactive`. Les valeurs client pour ces champs, ainsi que pour `id` et les timestamps, sont ignorées.

Une création réussie retourne `201 Created`, sans enveloppe :

```json
{
  "id": 1,
  "organization_id": 1,
  "created_by": 2,
  "name": "Customer Support Agent",
  "description": "Handles first-level customer support.",
  "status": "inactive",
  "created_at": "2026-09-26T12:00:00.000000Z",
  "updated_at": "2026-09-26T12:00:00.000000Z"
}
```

Les erreurs conservent les conventions communes : `401` sans authentification, `403` pour un rôle membre non autorisé, `404` pour un tenant absent ou inaccessible et `422` pour une validation échouée.
