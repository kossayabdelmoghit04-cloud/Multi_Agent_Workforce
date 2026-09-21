# API Organizations, membres et rôles

Cette API permet à un utilisateur authentifié de créer, lister et consulter ses organisations. Le propriétaire peut les renommer, gérer leurs membres et modifier les rôles. Toutes les routes utilisent l’authentification SPA Laravel Sanctum (`auth:sanctum`) et acceptent/retournent du JSON.

## Format d’une organisation

```json
{
  "id": 1,
  "name": "Atlas Digital",
  "slug": "atlas-digital",
  "owner_id": 1
}
```

Le slug est généré par le serveur à la création et reste stable après un renommage. Le propriétaire est automatiquement membre de l’organisation avec le rôle `owner`.

## Organisations

- `POST /api/organizations` crée une organisation. Le corps contient un `name` obligatoire, chaîne de 150 caractères maximum. `slug` et `owner_id` envoyés par le client sont ignorés.
- `GET /api/organizations` liste, de la plus récente à la plus ancienne, les organisations dont l’utilisateur est propriétaire ou membre.
- `GET /api/organizations/{organization}` retourne une organisation accessible à l’utilisateur. Un utilisateur extérieur reçoit `404 Not Found`.
- `PATCH /api/organizations/{organization}` renomme une organisation. Seul le propriétaire peut effectuer cette action et seul `name` est modifiable.

## Rôles d’organisation

Un rôle appartient à l’association entre un utilisateur et une organisation. Le même utilisateur peut donc posséder un rôle différent dans chaque organisation.

| Valeur | Libellé | Description |
| --- | --- | --- |
| `owner` | Propriétaire | Propriétaire unique correspondant à `organizations.owner_id` |
| `manager` | Manager | Responsable opérationnel |
| `admin` | Administrateur | Administrateur de l’organisation |
| `employee` | Employé | Collaborateur et rôle attribué par défaut |

Le rôle `owner` est réservé au propriétaire créé avec l’organisation. Cet endpoint ne permet ni d’attribuer `owner`, ni de modifier le rôle du propriétaire, ni de transférer la propriété.

## Membres

### Lister

`GET /api/organizations/{organization}/members`

Le propriétaire et les membres de l’organisation peuvent consulter la liste. Chaque membre expose uniquement les champs publics suivants :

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

Seul le propriétaire peut ajouter un membre. `user_id` est obligatoire et doit identifier un utilisateur existant. Le nouveau membre reçoit toujours le rôle `employee`. La réponse est `201 Created`. Un utilisateur déjà membre produit `409 Conflict`.

### Modifier le rôle d’un membre

`PATCH /api/organizations/{organization}/members/{user}/role`

```json
{
  "role": "manager"
}
```

Seul le propriétaire peut modifier les rôles. Les valeurs acceptées par cet endpoint sont `manager`, `admin` et `employee`. Une réussite retourne `200 OK` avec la représentation publique actualisée du membre. Demander à nouveau le rôle déjà attribué est une opération idempotente et retourne également `200 OK` sans créer d’effet secondaire.

Règles temporaires de l’étape 2/5 :

- un membre non propriétaire reçoit `403 Forbidden` ;
- un utilisateur extérieur reçoit `404 Not Found`, afin de ne pas divulguer l’organisation ;
- un utilisateur absent de l’organisation reçoit `404 Not Found` ;
- `owner`, une valeur inconnue ou un champ manquant reçoit `422 Unprocessable Content` ;
- une tentative de modification du rôle du propriétaire reçoit `409 Conflict`.

### Retirer un membre

`DELETE /api/organizations/{organization}/members/{user}`

Seul le propriétaire peut retirer un membre. La réponse réussie est `204 No Content`. Le propriétaire ne peut pas être retiré (`409 Conflict`). Un utilisateur qui n’est pas membre produit `404 Not Found`. Les associations de cet utilisateur avec les autres organisations ne sont pas modifiées.

## Authentification et erreurs

- `401 Unauthorized` : session Sanctum absente ou invalide.
- `403 Forbidden` : un membre tente une action réservée au propriétaire.
- `404 Not Found` : ressource inexistante, membre absent ou organisation inaccessible à un utilisateur extérieur.
- `409 Conflict` : adhésion dupliquée, tentative de retrait du propriétaire ou tentative de modification de son rôle.
- `422 Unprocessable Content` : erreur de validation, avec le format Laravel `message` et `errors`.

Pour une SPA, initialiser la protection CSRF via `/sanctum/csrf-cookie`, puis utiliser la session ouverte par les endpoints d’authentification existants. Aucune donnée de mot de passe ou de token n’est exposée par les Resources.

## Limites de cette étape

L’étape 2/5 stocke, expose et permet de modifier les rôles selon les règles ci-dessus. Elle n’accorde encore aucun droit opérationnel particulier à `manager` ou `admin`. Les permissions détaillées seront implémentées à l’étape 3/5. Les invitations, le transfert de propriété et les autres fonctionnalités multi-tenant restent hors périmètre.
