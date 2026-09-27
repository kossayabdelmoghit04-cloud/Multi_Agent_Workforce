# Architecture multi-tenant

## Principe

`Organization` est le tenant de Multi-Agent Workforce. Un utilisateur peut appartenir à plusieurs organisations via `organization_user`; le rôle est porté par cette relation et n'est jamais global à l'utilisateur.

La première ressource métier tenant-aware est `Agent`. BE-001 permet sa création dans l'état `inactive` et BE-002 sa configuration fonctionnelle; `Workflow`, `Task`, `AgentRun` et `WorkflowRun` ne sont pas encore implémentés.

## Résolution du tenant backend

Les endpoints tenant-aware utilisent l'organisation de la route :

```text
/api/organizations/{organization}/...
```

La chaîne de traitement est la suivante :

1. `auth:sanctum` authentifie la session SPA.
2. Laravel résout `{organization}` par model binding. Une organisation inexistante produit `404`.
3. `SetCurrentOrganization` recherche cette organisation dans `user.organizations`. Une valeur de route valide mais inaccessible produit également `404`.
4. Le middleware remplace le modèle de route par l'instance chargée depuis la relation du membre, avec son pivot `role`, puis initialise `CurrentOrganization`.
5. Le contrôleur et les Form Requests appliquent toujours les Policies/RBAC à cette organisation.

Il n'existe volontairement ni header de tenant, ni `organization_id` global envoyé par le frontend, ni organisation active stockée dans la session serveur. Pour une opération tenant-aware, la route est l'unique source de contexte et le serveur revalide l'appartenance à chaque requête.

## `CurrentOrganization`

`App\Tenancy\CurrentOrganization` est lié avec `scoped` dans le conteneur Laravel. Son état est donc isolé au cycle de vie d'une requête, y compris avec un serveur long-lived compatible avec les bindings scoped. Il refuse d'être remplacé par un tenant différent au cours de la même requête.

Le service est utilisé ainsi :

```php
public function index(
    Organization $organization,
    CurrentOrganization $currentOrganization,
): AnonymousResourceCollection
{
    $organization = $currentOrganization->organization();
    Gate::authorize('viewMembers', $organization);

    return OrganizationMemberResource::collection($organization->members()->get());
}
```

Le middleware répond à « dans quel tenant cette requête s'exécute-t-elle ? ». Les Policies répondent séparément à « cet utilisateur peut-il effectuer cette action dans ce tenant ? ».

## RBAC et erreurs

`OrganizationPolicy`, `OrganizationRole` et `OrganizationPermission` restent l'autorité d'autorisation. Le rôle est lu sur `organization_user` pour l'organisation courante : un administrateur dans A peut donc rester employé dans B sans réutilisation des droits de A.

- `401` : aucune session Sanctum valide.
- `404` : organisation inexistante, non accessible ou ressource imbriquée hors du tenant. Ce choix limite l'énumération cross-tenant.
- `403` : l'utilisateur est membre du tenant, mais son rôle n'autorise pas l'action.
- Les formats `409`, `410`, `419`, `422` et `429` existants restent inchangés.

Les requêtes de ressources imbriquées doivent partir de l'organisation courante. Le middleware ne remplace jamais la Policy et une Policy ne doit pas être affaiblie au motif que le middleware a déjà validé l'appartenance.

## Organisation active frontend

`OrganizationProvider` charge `GET /api/organizations`, qui retourne uniquement les organisations accessibles avec `current_user_role` et `permissions`. Il expose :

- la liste accessible ;
- `currentOrganization` ;
- le rôle et les permissions renvoyés par l'API ;
- la sélection, l'activation après création/détail, et le rechargement.

L'identifiant sélectionné est mémorisé sous `maw-active-organization-id` dans `localStorage` pour survivre aux navigations et rafraîchissements. Cette valeur est non fiable : après une réponse réussie de `GET /api/organizations`, elle n'est retenue que si elle apparaît encore dans la liste serveur. Sinon, le provider choisit de façon déterministe la première organisation renvoyée, ou supprime la sélection lorsque cette réponse réussie contient une liste vide.

Une erreur réseau ou une réponse serveur `5xx` n'est pas interprétée comme une liste vide : le provider expose l'erreur et conserve le dernier contexte confirmé. Un `401` invalide au contraire la session, vide la liste et l'organisation courante, puis supprime la préférence stockée. Le backend reste l'autorité de sécurité dans tous les cas.

Le switcher affiche un état simple avec zéro ou une organisation et un sélecteur à partir de deux organisations. Depuis une page tenant-aware, changer d'organisation met à jour le rôle et les permissions puis navigue vers `/organizations/{id}`, ce qui force le rechargement des données du nouveau tenant. Les permissions frontend servent uniquement à l'UX ; elles ne constituent jamais une autorisation.

## Ressources tenant-aware

Une table tenant-aware doit posséder un `organization_id` non nullable, indexé, avec une clé étrangère adaptée. La création d'un agent dérive ce champ du contexte, `created_by` de la session authentifiée et `status` du modèle; elle ne les prend jamais dans le corps client :

```php
$organization = $currentOrganization->organization();
Gate::authorize('create', [Agent::class, $organization]);

$agent = new Agent($request->validated());
$agent->createdBy()->associate($request->user());
$organization->agents()->save($agent);
```

Une lecture ou modification doit être contrainte explicitement par le tenant avant l'autorisation de la ressource :

```php
$agent = Agent::query()
    ->whereBelongsTo($currentOrganization->organization())
    ->findOrFail($agentId);

Gate::authorize('update', $agent);
```

Pour une ressource imbriquée, préférer également `$organization->agents()->findOrFail($id)`. Cela retourne `404` lorsqu'un identifiant appartient à un autre tenant. Un trait ou scope explicite pourra être ajouté lorsque la première ressource existe, mais aucun global scope implicite n'est introduit dans cette fondation.

Les tests de chaque ressource doivent au minimum couvrir : deux utilisateurs dans des tenants distincts, un utilisateur multi-organisation avec deux rôles différents, un identifiant de ressource appartenant à l'autre tenant et les Policies pour chaque rôle.
