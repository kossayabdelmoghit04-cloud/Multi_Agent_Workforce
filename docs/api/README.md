# Conventions API

Tous les endpoints applicatifs utilisent le préfixe `/api` et échangent du JSON UTF-8. Le client envoie `Accept: application/json` et `Content-Type: application/json` lorsqu'un corps est présent.

## Ressources et méthodes

- Noms de ressources au pluriel, en anglais et en minuscules : `/api/tasks`.
- `GET` lit, `POST` crée, `PUT` remplace, `PATCH` modifie partiellement et `DELETE` supprime.
- Les paramètres d'URL utilisent le nom singulier de la ressource : `/api/tasks/{task}`.

## Codes HTTP

- `200 OK` : lecture ou modification réussie.
- `201 Created` : création réussie.
- `204 No Content` : suppression réussie sans corps.
- `400 Bad Request` : requête mal formée.
- `401 Unauthorized` et `403 Forbidden` : accès refusé.
- `404 Not Found` : ressource inexistante.
- `409 Conflict` : conflit avec l’état métier actuel de la ressource.
- `410 Gone` : invitation connue mais expirée et définitivement inutilisable.
- `422 Unprocessable Content` : validation échouée.
- `500 Internal Server Error` : erreur inattendue, sans détail sensible.

Laravel conserve son format JSON natif de validation :

```json
{
  "message": "Validation failed",
  "errors": {
    "field": ["Error message"]
  }
}
```

Les routes API doivent retourner des réponses JSON, y compris pour les erreurs. La route publique `GET /api/health` sert uniquement au contrôle de disponibilité.

Les ressources rattachées à une organisation utilisent `/api/organizations/{organization}/...`. Le serveur résout et valide systématiquement ce tenant depuis la route ; un identifiant, slug ou header fourni par le frontend ne constitue jamais une autorisation. Voir [l'architecture multi-tenant](../architecture/multi-tenancy.md).
