# Authentication API

Base URL locale : `http://localhost:8000`. Le frontend local autorisé est
`http://localhost:5173`. Toutes les requêtes et réponses métier utilisent JSON.

## Flux Sanctum SPA

Le frontend doit activer l'envoi des cookies (`credentials: 'include'` avec
`fetch`, `withCredentials: true` avec Axios) :

1. `GET /sanctum/csrf-cookie` pour recevoir les cookies `XSRF-TOKEN` et de session.
2. `POST /api/auth/login`, en renvoyant les cookies et le token CSRF dans
   l'en-tête `X-XSRF-TOKEN` (Axios le fait automatiquement si configuré).
3. `GET /api/auth/me` pour restaurer l'utilisateur courant.
4. `POST /api/auth/logout` avec le cookie de session et le token CSRF.

Le cookie de session est HTTP-only et ne doit jamais être copié dans
`localStorage` ou `sessionStorage`. En production HTTPS, configurer
`SESSION_SECURE_COOKIE=true` et des domaines cohérents dans
`SANCTUM_STATEFUL_DOMAINS`, `SESSION_DOMAIN` et `FRONTEND_URL`.

## Register

- Méthode/URL : `POST /api/auth/register`
- Authentification : non requise (cookie CSRF requis depuis un navigateur SPA)
- Paramètres : `name` (chaîne, 255 max), `email` (email unique), `password`
  (12 caractères minimum, majuscule, minuscule, chiffre et symbole),
  `password_confirmation` (identique)

```json
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "Password123!",
  "password_confirmation": "Password123!"
}
```

Réponse `201` (la session est ouverte) :

```json
{"user":{"id":1,"name":"Test User","email":"test@example.com"}}
```

Codes : `201`, `422` (validation), `429` (limitation globale éventuelle).

## Login

- Méthode/URL : `POST /api/auth/login`
- Authentification : non requise (cookie CSRF requis depuis une SPA)
- Paramètres : `email`, `password`
- Limite : 5 tentatives par minute et par combinaison email/adresse IP

```json
{"email":"test@example.com","password":"Password123!"}
```

Réponse `200` :

```json
{"user":{"id":1,"name":"Test User","email":"test@example.com"}}
```

Codes : `200`, `422` (validation ou identifiants incorrects), `429`.

## Logout

- Méthode/URL : `POST /api/auth/logout`
- Authentification : requise (`auth:sanctum`)
- Paramètres : aucun
- Exemple : corps vide, avec cookies et en-tête CSRF
- Réponse : `204 No Content`
- Codes : `204`, `401`, `419` (CSRF absent/invalide)

## Current user

- Méthode/URL : `GET /api/auth/me`
- Authentification : requise (`auth:sanctum`)
- Paramètres : aucun

Réponse `200` :

```json
{"id":1,"name":"Test User","email":"test@example.com"}
```

Codes : `200`, `401`.

## Forgot password

- Méthode/URL : `POST /api/auth/forgot-password`
- Authentification : non requise (cookie CSRF requis depuis une SPA)
- Paramètre : `email`
- Limite : 3 demandes par minute et par combinaison email/adresse IP ; le
  Password Broker impose également 60 secondes entre deux jetons

```json
{"email":"test@example.com"}
```

Réponse `200`, identique que le compte existe ou non :

```json
{"message":"If an account exists for this email, a password reset link has been sent."}
```

Codes : `200`, `422`, `429`. En développement, `MAIL_MAILER=log` écrit le mail
dans `storage/logs/laravel.log`. Mailpit peut être utilisé gratuitement avec
`MAIL_MAILER=smtp`, `MAIL_HOST=127.0.0.1` et le port SMTP exposé localement.

## Reset password

- Méthode/URL : `POST /api/auth/reset-password`
- Authentification : non requise (cookie CSRF requis depuis une SPA)
- Paramètres : `token`, `email`, `password`, `password_confirmation`
- Le lien envoyé cible `${FRONTEND_URL}/reset-password?token=...&email=...`.
  Le token expire après 60 minutes et devient inutilisable après succès.

```json
{
  "token": "token-from-email",
  "email": "test@example.com",
  "password": "NewPassword123!",
  "password_confirmation": "NewPassword123!"
}
```

Réponse `200` :

```json
{"message":"Password reset successfully."}
```

Codes : `200`, `422` (validation, token invalide ou expiré), `429`.

## Protected route check

- Méthode/URL : `GET /api/dashboard`
- Authentification : requise (`auth:sanctum`)
- Paramètres : aucun

Réponse `200` :

```json
{"message":"Authenticated access granted"}
```

Codes : `200`, `401`. Cet endpoint vérifie uniquement l'intégration et ne
constitue pas un dashboard métier.

## Expiration de session côté frontend

Le client API envoie systématiquement `credentials: 'include'`. Lorsqu'une requête protégée reçoit `401`, il déclenche une invalidation centralisée de la session : l'utilisateur de `AuthContext` devient `null`, puis `ProtectedRoute` redirige vers `/login`. Les `401` normaux des endpoints publics d'authentification ne déclenchent pas cette invalidation.

Les réponses `419` restent distinctes d'une erreur réseau et d'un `401`. Pour les mutations d'authentification, le client récupère une fois un nouveau cookie CSRF puis retente la requête une seule fois. Aucun Bearer token d'authentification n'est créé ou stocké dans `localStorage`.
