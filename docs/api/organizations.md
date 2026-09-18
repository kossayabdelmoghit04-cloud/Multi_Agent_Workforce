# API Organizations et membres

Cette API permet à un utilisateur authentifié de créer, lister et consulter ses organisations. Le propriétaire peut les renommer et gérer leurs membres. Toutes les routes utilisent l’authentification SPA Laravel Sanctum (`auth:sanctum`) et acceptent/retournent du JSON.

## Format d’une organisation

```json
{
  "id": 1,
  "name": "Atlas Digital",
  "slug": "atlas-digital",
  "owner_id": 1
}
```

Le slug est généré par le serveur à la création et reste stable après un renommage. Le propriétaire est automatiquement membre de l’organisation.

## Organisations

- `POST /api/organizations` crée une organisation. Le corps contient un `name` obligatoire, chaîne de 150 caractères maximum. `slug` et `owner_id` envoyés par le client sont ignorés.
- `GET /api/organizations` liste, de la plus récente à la plus ancienne, les organisations dont l’utilisateur est propriétaire ou membre.
- `GET /api/organizations/{organization}` retourne une organisation accessible à l’utilisateur. Un utilisateur extérieur reçoit `404 Not Found`.
- `PATCH /api/organizations/{organization}` renomme une organisation. Seul le propriétaire peut effectuer cette action et seul `name` est modifiable.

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

Seul le propriétaire peut ajouter un membre. `user_id` est obligatoire et doit identifier un utilisateur existant. La réponse est `201 Created`. Un utilisateur déjà membre produit `409 Conflict`.

### Retirer un membre

`DELETE /api/organizations/{organization}/members/{user}`

Seul le propriétaire peut retirer un membre. La réponse réussie est `204 No Content`. Le propriétaire ne peut pas être retiré (`409 Conflict`). Un utilisateur qui n’est pas membre produit `404 Not Found`.

## Authentification et erreurs

- `401 Unauthorized` : session Sanctum absente ou invalide.
- `403 Forbidden` : un membre tente une action réservée au propriétaire.
- `404 Not Found` : ressource inexistante, membre absent ou organisation inaccessible à un utilisateur extérieur.
- `409 Conflict` : adhésion dupliquée ou tentative de retrait du propriétaire.
- `422 Unprocessable Content` : erreur de validation, avec le format Laravel `message` et `errors`.

Pour une SPA, initialiser la protection CSRF via `/sanctum/csrf-cookie`, puis utiliser la session ouverte par les endpoints d’authentification existants. Aucune donnée de mot de passe ou de token n’est exposée par les Resources.

## Limites de cette étape

Cette étape n’ajoute ni rôles, ni permissions granulaires, ni invitations par e-mail, ni suppression d’organisation.
