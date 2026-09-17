# API Organizations — BE-001

Cette API permet à un utilisateur authentifié de créer, lister, consulter et renommer les organisations dont il est propriétaire. Toutes les routes utilisent l'authentification SPA Laravel Sanctum (`auth:sanctum`) et acceptent/retournent du JSON.

## Format d'une organisation

```json
{
  "id": 1,
  "name": "Atlas Digital",
  "slug": "atlas-digital",
  "owner_id": 1
}
```

Seuls ces quatre champs publics sont exposés. Le slug est généré par le serveur à la création et reste stable après un renommage.

## Créer une organisation

`POST /api/organizations`

Corps :

```json
{
  "name": "Atlas Digital"
}
```

`name` est obligatoire, doit être une chaîne et ne peut pas dépasser 150 caractères. `slug` et `owner_id` envoyés par le client sont ignorés. Le propriétaire est toujours l'utilisateur authentifié. Les noms identiques sont acceptés et reçoivent des slugs uniques.

Réponse `201 Created` : une organisation au format décrit ci-dessus.

## Lister ses organisations

`GET /api/organizations`

Aucun paramètre. La réponse `200 OK` est un tableau JSON non paginé, trié de la création la plus récente à la plus ancienne. Il contient exclusivement les organisations possédées par l'utilisateur authentifié.

```json
[
  {
    "id": 1,
    "name": "Atlas Digital",
    "slug": "atlas-digital",
    "owner_id": 1
  }
]
```

## Consulter une organisation

`GET /api/organizations/{organization}`

`organization` est l'identifiant numérique. Réponse `200 OK` avec l'organisation. Une ressource inexistante ou appartenant à un autre utilisateur retourne `404 Not Found` afin de ne pas révéler son existence.

## Modifier une organisation

`PATCH /api/organizations/{organization}`

Corps :

```json
{
  "name": "Atlas Digital Group"
}
```

Seul `name` est modifiable et suit les mêmes règles qu'à la création. `slug`, `owner_id` et tout autre champ envoyé sont ignorés. Réponse `200 OK` avec l'organisation mise à jour. Une ressource inexistante ou non possédée retourne `404 Not Found`.

## Authentification et erreurs

- `401 Unauthorized` : session Sanctum absente ou invalide.
- `404 Not Found` : organisation inexistante ou inaccessible à cet utilisateur.
- `422 Unprocessable Entity` : erreur de validation. Laravel retourne un objet `message` et un objet `errors`, par exemple `{"message":"The name field is required.","errors":{"name":["The name field is required."]}}`.

Pour une SPA, initialiser la protection CSRF via `/sanctum/csrf-cookie`, puis utiliser la session ouverte par les endpoints d'authentification existants. Ne pas envoyer ni stocker `owner_id` côté client.

## Limites de BE-001

BE-001 ne fournit ni suppression d'organisation, ni membres, ni invitations, ni gestion des rôles. Ces fonctionnalités ne doivent pas être supposées par FE-001.
