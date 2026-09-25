# Conventions API

Tous les endpoints applicatifs utilisent le préfixe `/api` et échangent du JSON UTF-8. Le client envoie `Accept: application/json` et `Content-Type: application/json` lorsqu'un corps est présent.

## Ressources et méthodes

- Noms de ressources au pluriel, en anglais et en minuscules : `/api/organizations`.
- `GET` lit, `POST` crée, `PUT` remplace, `PATCH` modifie partiellement et `DELETE` supprime.
- Les paramètres d'URL utilisent le nom singulier de la ressource : `/api/organizations/{organization}`.

## Codes HTTP implémentés

Les codes ne s'appliquent pas uniformément à tous les endpoints :

- `200 OK` : lectures et modifications réussies, notamment authentification, organisations, rôles et traitement d'une invitation.
- `201 Created` : inscription, création d'organisation, ajout de membre ou création d'invitation.
- `204 No Content` : déconnexion, retrait d'un membre ou annulation d'une invitation.
- `401 Unauthorized` : route protégée appelée sans session Sanctum valide.
- `403 Forbidden` : membre du tenant dont le rôle ou la cible protégée interdit l'action.
- `404 Not Found` : ressource absente, tenant inaccessible, membre absent ou invitation ne correspondant pas au destinataire authentifié.
- `409 Conflict` : membership dupliqué, rôle propriétaire protégé, invitation `pending` déjà présente ou invitation déjà traitée.
- `410 Gone` : acceptation, refus ou annulation d'une invitation expirée.
- `419` : échec de validation CSRF sur une mutation de la SPA.
- `422 Unprocessable Content` : validation de requête échouée.
- `429 Too Many Requests` : limites de connexion, de réinitialisation du mot de passe ou d'actions sur une invitation.
- `503 Service Unavailable` : livraison initiale d'une invitation impossible ; la création est annulée et peut être retentée.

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
