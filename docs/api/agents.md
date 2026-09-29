# API Agents — création, consultation, configuration, modification, lifecycle et suppression

BE-001 expose la création d'un agent inactif rattaché à une organisation. BE-002 permet de définir sa configuration fonctionnelle avec des instructions métier, une langue principale et un ton. BE-003 permet de modifier son nom et sa description. BE-004 permet de lister et consulter les agents. BE-005 ajoute l'activation et la désactivation, sans aucune exécution. BE-006 permet de supprimer un agent inactif.

## Lister les agents

`GET /api/organizations/{organization}/agents`

La route exige une session Laravel Sanctum valide et la permission `agents.view`, accordée aux rôles `owner`, `admin`, `manager` et `employee`. Elle retourne uniquement les agents de l'organisation courante, triés par nom puis par identifiant, sous la forme d'une collection JSON sans enveloppe ni pagination. Chaque élément utilise exactement les champs `AgentResource` documentés dans la réponse de création ci-dessous.

Une organisation sans agent retourne `200 OK` avec une collection vide. Aucun agent d'une autre organisation ne peut apparaître dans la collection.

## Consulter un agent

`GET /api/organizations/{organization}/agents/{agent}`

La route exige Laravel Sanctum et la permission `agents.view`, accordée aux quatre rôles de l'organisation. Une réponse réussie retourne `200 OK` avec le même contrat plat `AgentResource` que les endpoints de création et modification.

L'organisation de la route est l'autorité tenant. Une organisation inexistante ou inaccessible, un agent inexistant, ou un identifiant d'agent appartenant à une autre organisation retourne `404 Not Found`, y compris lorsque l'utilisateur a accès aux deux organisations. Ce comportement masque l'existence des ressources cross-tenant et protège contre les IDOR.

Pour les deux endpoints de consultation, une session absente retourne `401 Unauthorized`. Un membre auquel la permission serait retirée par une évolution future de la matrice reçoit `403 Forbidden` ; un non-membre reçoit toujours `404 Not Found`.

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

## Activer un agent

`POST /api/organizations/{organization}/agents/{agent}/activate`

La route exige une session Laravel Sanctum valide et la permission `agents.activate`. Cette permission est accordée aux rôles `owner`, `admin` et `manager`; le rôle `employee` reçoit `403 Forbidden`.

L'activation est une transition contrôlée par le serveur de `inactive` vers `active`. Elle n'accepte aucun champ métier du client et exige une configuration complète : `instructions` doit être non vide, et `language` ainsi que `tone` doivent être renseignés. Un agent incomplet reste `inactive` et reçoit `409 Conflict`.

Une activation réussie retourne `200 OK` avec le contrat plat `AgentResource` existant et `status` égal à `active`. Une nouvelle activation d'un agent déjà actif ne modifie rien et retourne `409 Conflict` avec le message `The agent is already active.`

L'échec de précondition retourne `The agent must be fully configured before activation.` dans le champ JSON `message`.

Activation does not execute the agent.

En particulier, l'activation ne lance aucun LLM, workflow, job, outil, streaming ou mécanisme d'orchestration.

## Désactiver un agent

`POST /api/organizations/{organization}/agents/{agent}/deactivate`

La route utilise la même permission `agents.activate` et la même matrice RBAC. La désactivation effectue uniquement la transition `active` vers `inactive`; elle ne supprime pas la configuration de l'agent.

Une désactivation réussie retourne `200 OK` avec le contrat plat `AgentResource` existant et `status` égal à `inactive`. Une nouvelle désactivation d'un agent déjà inactif ne modifie rien et retourne `409 Conflict` avec le message `The agent is already inactive.`

## Transitions et erreurs lifecycle

| État initial | Action | Résultat |
| --- | --- | --- |
| `inactive` configuré | activation | `200 OK`, état `active` |
| `inactive` non configuré | activation | `409 Conflict`, état inchangé |
| `active` | activation | `409 Conflict`, état inchangé |
| `active` | désactivation | `200 OK`, état `inactive` |
| `inactive` | désactivation | `409 Conflict`, état inchangé |

Les deux endpoints retournent `401 Unauthorized` sans authentification, `403 Forbidden` pour un membre sans permission, `404 Not Found` pour une organisation inaccessible, un agent inexistant ou une incohérence organisation/agent, et `409 Conflict` pour une précondition ou transition d'état invalide.

L'organisation de la route reste l'autorité tenant. Le middleware `organization.context`, le contexte `CurrentOrganization`, le scoped binding, la relation `Organization::agents()` et `AgentPolicy` empêchent un utilisateur d'agir sur un agent d'un autre tenant. Même un utilisateur membre des deux organisations reçoit `404 Not Found` pour une URL combinant l'organisation A avec un agent de B, afin de prévenir les IDOR.

Les payloads lifecycle sont ignorés. Seul `status` est affecté explicitement par le serveur; `id`, `organization_id`, `created_by`, `name`, `description`, `instructions`, `language`, `tone`, `created_at` et `updated_at` ne peuvent pas être fournis pour modifier indirectement l'agent.

## Supprimer un agent

`DELETE /api/organizations/{organization}/agents/{agent}`

La route exige une session Laravel Sanctum valide et la permission `agents.delete`. Cette permission est accordée aux rôles `owner`, `admin` et `manager`; le rôle `employee` reçoit `403 Forbidden`.

Seul un agent `inactive` peut être supprimé. La suppression est physique et retourne `204 No Content`. Aucun soft delete ni champ `deleted_at` n'est utilisé.

Un agent `active` doit d'abord être désactivé explicitement via `POST /api/organizations/{organization}/agents/{agent}/deactivate`. Une tentative de suppression directe retourne `409 Conflict` avec le message `Active agents must be deactivated before deletion.` L'agent reste présent, conserve le statut `active` et aucune désactivation automatique n'est effectuée.

L'organisation de la route reste l'autorité tenant. Le middleware `organization.context`, le contexte `CurrentOrganization`, le scoped binding, la relation `Organization::agents()` et `AgentPolicy` limitent la suppression au tenant courant. Une organisation inaccessible, un agent inexistant ou une incohérence organisation/agent retourne `404 Not Found`, y compris lorsque l'utilisateur appartient aux deux organisations; aucun identifiant cross-tenant ne permet une suppression.

La route retourne `401 Unauthorized` sans authentification, `403 Forbidden` pour un membre sans permission, `404 Not Found` pour un tenant ou un agent inaccessible/inexistant, et `409 Conflict` lorsque l'agent est actif.
