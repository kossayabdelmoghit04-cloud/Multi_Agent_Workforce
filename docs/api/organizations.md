# API Organizations, membres, rôles, permissions et invitations

Cette API permet à un utilisateur authentifié de créer, lister et consulter ses organisations. Les autorisations sont évaluées selon son rôle dans chaque organisation. Toutes les routes utilisent l’authentification SPA Laravel Sanctum (`auth:sanctum`) et acceptent ou retournent du JSON.

`Organization` est également le tenant applicatif. Pour chaque route `/api/organizations/{organization}/...`, un middleware résout l'organisation, confirme côté serveur que l'utilisateur authentifié en est membre, puis initialise un contexte limité à la requête. Les Policies restent responsables de l'autorisation métier. Aucun `organization_id` envoyé dans un corps ou header ne peut remplacer ces contrôles.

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
    "organization.members.update_role",
    "organization.invitations.view",
    "organization.invitations.create",
    "organization.invitations.cancel",
    "agents.view",
    "agents.create",
    "agents.configure"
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
| Consulter les invitations de l’organisation | Oui | Non | Oui | Non |
| Créer une invitation | Oui | Non | Oui | Non |
| Annuler une invitation autorisée | Oui | Non | Oui | Non |
| Consulter les agents | Oui | Oui | Oui | Oui |
| Créer un agent inactif | Oui | Oui | Oui | Non |
| Configurer un agent | Oui | Oui | Oui | Non |

Les permissions exposées par l’API sont :

| Permission | Action |
| --- | --- |
| `organization.view` | Consulter l’organisation |
| `organization.update` | Modifier son nom |
| `organization.members.view` | Consulter ses membres |
| `organization.members.add` | Ajouter un utilisateur existant |
| `organization.members.remove` | Retirer un membre autorisé |
| `organization.members.update_role` | Modifier le rôle d’un membre autorisé |
| `organization.invitations.view` | Consulter les invitations de l’organisation |
| `organization.invitations.create` | Créer une invitation |
| `organization.invitations.cancel` | Annuler une invitation encore active |
| `agents.view` | Lister et consulter les agents de l'organisation |
| `agents.create` | Créer un agent inactif dans l'organisation |
| `agents.configure` | Configurer les instructions, la langue et le ton d'un agent de l'organisation |

### Règles particulières de l’administrateur

- Un administrateur peut gérer uniquement les membres `manager` et `employee`.
- Il ne peut ni modifier ni retirer le propriétaire, son propre compte ou un autre administrateur.
- Il peut attribuer uniquement les rôles `manager` et `employee`.
- Seul le propriétaire peut attribuer le rôle `admin`, retirer ce rôle ou retirer un membre qui le possède.
- Le rôle `owner` ne peut pas être attribué par ces endpoints et la propriété ne peut pas être transférée.

Le propriétaire conserve toutes les permissions de la matrice. Le rôle `manager` reste en lecture seule pour l'administration de l'organisation, mais peut créer et configurer un agent via `agents.create` et `agents.configure`; le rôle `employee` reste en lecture seule. Les autres droits sur les agents IA, workflows, tâches ou modules futurs ne sont pas implémentés ici.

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

## Invitations

Une invitation est une ressource dédiée contenant l’organisation, l’adresse e-mail normalisée, le rôle proposé, son statut, son auteur et sa date d’expiration. Sa durée de validité par défaut est de 7 jours, configurable avec `ORGANIZATION_INVITATION_EXPIRATION_DAYS`.

Les statuts terminaux sont `accepted`, `declined`, `cancelled` et `expired`. Seul `pending` peut évoluer vers l’un de ces statuts; une invitation terminée ne redevient jamais active. Une invitation `pending` dont `expires_at` est atteint ou dépassé est transitionnée vers `expired` lors d'une tentative d'acceptation, de refus ou d'annulation, ou avant une nouvelle invitation pour la même adresse. La simple lecture ne modifie pas son statut. Elle ne peut plus être acceptée, refusée ni annulée.

### Gestion dans une organisation

- `GET /api/organizations/{organization}/invitations` liste les invitations pour un `owner` ou un `admin`.
- `POST /api/organizations/{organization}/invitations` crée une invitation, livre sa notification de façon synchrone et retourne `201 Created`.
- `DELETE /api/organizations/{organization}/invitations/{invitation}` annule une invitation active et retourne `204 No Content`.

Corps de création :

```json
{
  "email": "member@example.com",
  "role": "employee"
}
```

Le propriétaire peut proposer `admin`, `manager` ou `employee`. Un administrateur peut proposer uniquement `manager` ou `employee`, et ne peut pas annuler une invitation au rôle `admin`. Les rôles `manager` et `employee` n’ont aucun accès aux invitations de l’organisation. `owner` n’est jamais invitable.

Une adresse déjà membre ou possédant déjà une invitation `pending` non expirée produit `409 Conflict`. Après expiration, la même adresse peut être réinvitée : l’ancienne invitation passe à `expired` et une nouvelle invitation avec un nouveau token est créée. L’unicité `organisation + e-mail normalisé` des lignes au statut `pending` reste protégée par un index partiel PostgreSQL, afin de couvrir les créations concurrentes.

La création et la notification initiale sont exécutées dans la même transaction : insertion `pending`, notification synchrone, puis commit avant `201`. Si la livraison lève une exception, la transaction est annulée, aucun nouveau `pending` n’est conservé et l’API retourne `503 Service Unavailable` avec un message générique. Le client peut alors retenter la même invitation sans être bloqué par une ressource fantôme.

Exemple de Resource :

```json
{
  "id": 12,
  "organization": { "id": 1, "name": "Atlas Digital", "slug": "atlas-digital" },
  "email": "member@example.com",
  "role": "employee",
  "status": "pending",
  "expires_at": "2026-09-28T12:00:00.000000Z",
  "is_expired": false,
  "created_at": "2026-09-21T12:00:00.000000Z",
  "invited_by": { "id": 1, "name": "Amina Example" }
}
```

Le hash du token n’est jamais présent dans une Resource.

### Invitations reçues

- `GET /api/invitations` retourne uniquement les invitations dont l’e-mail normalisé correspond au compte authentifié.
- `GET /api/invitations/{identifier}` consulte une invitation via son token reçu ou, pour l’interface authentifiée, via son identifiant filtré par l’e-mail du compte.
- `POST /api/invitations/{identifier}/accept` accepte l’invitation.
- `POST /api/invitations/{identifier}/decline` la refuse.

Les actions exigent Sanctum et une correspondance stricte entre l’adresse destinataire et le compte. Un token invalide, un identifiant appartenant à une autre adresse ou une invitation destinée à un autre compte retourne `404`, afin de limiter l’énumération. Une invitation expirée retourne `410 Gone`; son ancien token reste définitivement inutilisable, y compris après une réinvitation. Une invitation déjà traitée retourne `409 Conflict`.

L’acceptation verrouille l’invitation dans une transaction, revalide son statut, son expiration, l’e-mail, le rôle et l’absence de membership, puis crée exactement une ligne `organization_user` avec le rôle proposé et renseigne `accepted_at`. Une contrainte unique sur le membership et le verrou empêchent une double acceptation.

Une adresse sans compte peut être invitée. Aucun compte et aucun mot de passe temporaire ne sont créés. Si un compte est créé ultérieurement avec cette adresse, l’invitation apparaît dans `GET /api/invitations` tant qu’elle est encore valide.

### Token et notification

Le serveur génère 32 octets aléatoires cryptographiquement sûrs et transmet leur représentation hexadécimale uniquement dans le lien e-mail. PostgreSQL stocke exclusivement son hash SHA-256 unique. Le lien frontend `/invitations/{token}` conserve le token dans l’URL pendant le parcours de connexion ou d’inscription et ne l’écrit pas dans `localStorage`.

La notification Laravel indique l’organisation, le rôle, l’expiration et le lien d’action. Le mailer par défaut de développement et de test est `array` pour éviter tout envoi réel et toute journalisation du lien; aucun fournisseur ni secret SMTP n’est configuré.

## Isolation et erreurs HTTP

Chaque autorisation combine l’utilisateur authentifié, l’organisation ciblée, son rôle dans cette organisation et, lorsque nécessaire, le membre ciblé. Un rôle détenu dans une organisation n’accorde aucun droit dans une autre.

La sélection d'organisation active du frontend ne modifie pas le contrat de ces endpoints : l'organisation de la route reste l'unique contexte backend. Une sélection mémorisée devenue inaccessible est absente de `GET /api/organizations` et sera ignorée par le frontend.

- `401 Unauthorized` : session Sanctum absente ou invalide.
- `403 Forbidden` : l’utilisateur est membre, mais son rôle ou la cible protégée interdit l’action.
- `404 Not Found` : ressource inexistante, membre absent ou organisation inaccessible à un utilisateur extérieur. Le `404` évite de divulguer l’existence d’une organisation à un non-membre.
- `409 Conflict` : adhésion dupliquée ou tentative du propriétaire de modifier ou retirer son propre rôle protégé.
- `410 Gone` : invitation expirée.
- `422 Unprocessable Content` : données invalides, avec le format Laravel `message` et `errors`.
- `503 Service Unavailable` : échec temporaire de livraison de l’invitation; aucun détail du transport mail ni token n’est exposé.

Pour une SPA, initialiser la protection CSRF via `/sanctum/csrf-cookie`, puis utiliser la session ouverte par les endpoints d’authentification existants. Aucune donnée de mot de passe ou de token n’est exposée par les Resources.

## Limites de cette étape

Les invitations sont envoyées via l'infrastructure mail Laravel configurée par l'environnement. Aucun fournisseur externe, relance automatique ou commande de purge des invitations expirées n'est ajouté. Le transfert de propriété, les fonctionnalités Agent autres que la création et la configuration, les workflows, les tâches et les autres modules restent hors périmètre.
