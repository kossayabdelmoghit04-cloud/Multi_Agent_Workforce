# Multi-Agent Workforce

Monorepo de la plateforme SaaS Multi-Agent Workforce. À la fin du Sprint 2, le produit comprend l'authentification SPA Laravel Sanctum, la gestion multi-tenant des organisations, membres, rôles et invitations, ainsi qu'un dashboard React responsive. Les modules Agents, Workflows et Tasks ne disposent pas encore d'API : leurs représentations dans le dashboard sont des aperçus alimentés par des données mockées.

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

## Démarrage avec Docker

Copiez `.env.example` vers `.env`, puis générez une clé Laravel sans l'ajouter à Git :

```bash
cp .env.example .env
cd backend
cp .env.example .env
php artisan key:generate
```

Recopiez ensuite la valeur `APP_KEY` de `backend/.env` dans `.env` à la racine, puis démarrez :

```bash
docker compose up --build -d
docker compose exec backend php artisan migrate
```

Frontend : <http://localhost:5173> — API : <http://localhost:8000/api/health>.

Pour arrêter sans supprimer les données :

```bash
docker compose down
```

Le volume PostgreSQL est persistant. N'utilisez `docker compose down -v` que si vous souhaitez explicitement effacer les données.

## Démarrage local

Créez la base `multi_agent_workforce` et un utilisateur PostgreSQL, puis adaptez les valeurs de `backend/.env`. Les ports exposés par Docker pour un accès depuis l'hôte sont `5433` (PostgreSQL) et `6380` (Redis).

Backend :

```bash
cd backend
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate
php artisan serve
```

Frontend, dans un second terminal :

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Le frontend lit `VITE_API_URL` et appelle `GET /api/health`. Pour un backend local, sa valeur est `http://localhost:8000`.

L'authentification utilise les cookies de session Sanctum et la protection CSRF, pas un Bearer token stocké dans le navigateur. Le frontend expose les parcours d'authentification, le dashboard, les organisations, les membres et les invitations. Consultez les contrats [Authentication](docs/api/authentication.md), [Organizations](docs/api/organizations.md) et l'[architecture multi-tenant](docs/architecture/multi-tenancy.md).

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
