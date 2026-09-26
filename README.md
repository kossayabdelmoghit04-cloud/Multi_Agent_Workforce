# Multi-Agent Workforce

Monorepo de la plateforme SaaS Multi-Agent Workforce. Le produit comprend l'authentification SPA Laravel Sanctum, la gestion multi-tenant des organisations, membres, rôles et invitations, ainsi que la création backend d'agents inactifs. Le dashboard React reste un aperçu alimenté par des données mockées pour les agents, workflows et tâches; aucune configuration, activation ou exécution d'agent n'est encore disponible.

## Structure

```text
backend/             API Laravel 12
frontend/            React 19, TypeScript, Vite et Tailwind CSS 4
docs/api/            Conventions REST
docs/architecture/   Architecture multi-tenant
docs/database/       Schéma et contraintes documentés
infra/docker/        Dockerfiles de développement
.github/workflows/   GitHub Actions
```

## Prérequis

- PHP 8.2 ou supérieur avec `pdo_pgsql`
- Composer 2
- Node.js 22 et npm
- PostgreSQL 16
- Redis 7
- ou Docker avec Docker Compose

## Démarrage recommandé : Docker Compose

Docker Compose est le mode de développement canonique. Il démarre PostgreSQL,
Redis, l'API Laravel et le frontend Vite avec les ports attendus par
l'application. Ne lancez pas `php artisan serve` en parallèle : le backend
Docker et le serveur Laravel hôte utiliseraient tous les deux le port `8000`.

Avant le premier démarrage, consultez le [guide de développement
local](docs/development.md) pour préparer les fichiers `.env`, vérifier Docker
Desktop et diagnostiquer les ports en toute sécurité.

Copiez `.env.example` vers `.env`, puis générez une clé Laravel sans l'ajouter à Git :

```bash
cp .env.example .env
cd backend
cp .env.example .env
php artisan key:generate
```

Recopiez ensuite la valeur `APP_KEY` de `backend/.env` dans `.env` à la racine.
Vérifiez que Docker Engine est prêt, puis démarrez depuis la racine du dépôt :

```powershell
docker version
docker compose up -d
docker compose ps
docker compose exec backend php artisan migrate
Invoke-RestMethod http://localhost:8000/api/health
```

Frontend : <http://localhost:5173> — API : <http://localhost:8000/api/health>.

Pour arrêter sans supprimer les données :

```bash
docker compose down
```

Le volume PostgreSQL est persistant. `docker compose stop` arrête les conteneurs
sans les supprimer ; `docker compose down` les supprime mais conserve le volume
nommé. La suppression des volumes n'est pas une étape d'arrêt normale.

## Mode manuel alternatif

Le mode hôte reste possible pour un besoin ciblé. Avant de l'utiliser, confirmez
avec `docker compose ps` que les services Docker `backend` et `frontend` ne sont
pas actifs. Ne lancez jamais le backend Docker et `php artisan serve`
simultanément sur le port `8000`.

Créez la base `multi_agent_workforce` et un utilisateur PostgreSQL, puis adaptez
les valeurs de `backend/.env`. Si PostgreSQL et Redis tournent sur l'hôte, leurs
ports par défaut sont `5432` et `6379`. Si seuls les services Compose
`postgres` et `redis` sont utilisés, leurs ports hôte sont `5433` et `6380`.

Backend :

```bash
cd backend
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000
```

Frontend, dans un second terminal :

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Le frontend lit `VITE_API_URL` et appelle `GET /api/health`. Pour un backend
local, sa valeur est `http://localhost:8000`. Le diagnostic détaillé de Docker,
du port `8000` et des PID Windows est disponible dans
[docs/development.md](docs/development.md).

L'authentification utilise les cookies de session Sanctum et la protection CSRF, pas un Bearer token stocké dans le navigateur. Le frontend expose les parcours d'authentification, le dashboard, les organisations, les membres et les invitations. Consultez les contrats [Authentication](docs/api/authentication.md), [Organizations](docs/api/organizations.md), [Agent Creation](docs/api/agents.md) et l'[architecture multi-tenant](docs/architecture/multi-tenancy.md).

## Vérifications

```bash
cd backend
php artisan test
./vendor/bin/pint --test

cd ../frontend
npm run lint
npm test
npx tsc -b
npm run build
```

La CI exécute le backend avec PHP 8.3 et PostgreSQL 16, puis Pint et PHPUnit. Le job frontend utilise Node.js 22, `npm ci`, le lint, Vitest, TypeScript et le build. Aucune suite E2E n'est actuellement implémentée. Le profil PHPUnit PostgreSQL est détaillé dans [docs/backend-testing.md](docs/backend-testing.md).

## Conventions

- PHP : conventions Laravel et PSR-12, formatage par Pint.
- React : composants et fichiers en `PascalCase`, hooks et fonctions en `camelCase`.
- TypeScript : types explicites aux frontières (API, props), pas de `any` implicite.
- Backend : logique applicative sous `app/`; routes API dans `routes/api.php`.
- Frontend : composants sous `src/components/` et accès API sous `src/api/`.
- Git : consultez [CONTRIBUTING.md](CONTRIBUTING.md).
- API : consultez [docs/api/README.md](docs/api/README.md).

Les secrets restent dans les fichiers `.env`, tous ignorés par Git. Les fichiers `.env.example` ne contiennent que des valeurs de développement non sensibles.
