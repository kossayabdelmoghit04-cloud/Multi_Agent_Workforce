# Backend tests

The default `backend/phpunit.xml` uses an in-memory SQLite database for fast
local runs. CI does not use that database profile: the backend job starts a
`postgres:16-alpine` service and runs PHPUnit with `backend/phpunit.postgres.xml`.

The CI backend job uses PHP 8.3 with `pdo_pgsql`, installs Composer dependencies,
runs `vendor/bin/pint --test`, then runs
`vendor/bin/phpunit -c phpunit.postgres.xml`. Its database is
`multi_agent_workforce_test`; cache and sessions use the `array` drivers, mail
uses `array`, and queues run synchronously.

For local Docker runs, use the dedicated PostgreSQL database
`multi_agent_workforce_test`. The PostgreSQL username and password are inherited
from the backend container environment and are not stored in the test profile.

Before running tests, verify the database selected by Laravel:

```sh
docker compose exec -T \
  -e DB_CONNECTION=pgsql \
  -e DB_HOST=postgres \
  -e DB_PORT=5432 \
  -e DB_DATABASE=multi_agent_workforce_test \
  backend php artisan tinker \
  --execute="dump(DB::selectOne('select current_database() as database'));"
```

The reported database must be exactly `multi_agent_workforce_test`. Then run:

```sh
docker compose exec -T \
  -e APP_ENV=testing \
  -e DB_CONNECTION=pgsql \
  -e DB_HOST=postgres \
  -e DB_PORT=5432 \
  -e DB_DATABASE=multi_agent_workforce_test \
  backend sh -lc \
  'APP_KEY=$(php artisan key:generate --show) php vendor/bin/phpunit -c phpunit.postgres.xml'
```

The generated application key exists only for the test process and is neither
printed nor persisted. Both the command and the PostgreSQL profile override the
container's development `APP_ENV` and database target, preventing a fallback to
the development database.

The feature tests use Laravel's `RefreshDatabase` trait. Never run them, or a
destructive migration command such as `migrate:fresh`, against the development
database `multi_agent_workforce`.

The separate frontend CI job uses Node.js 22 and runs `npm ci`, `npm run lint`,
`npm test` (Vitest), `npx tsc -b`, and `npm run build`. No E2E suite is currently
implemented or executed by CI.
