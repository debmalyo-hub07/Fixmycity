#!/usr/bin/env bash
# Disposable instance only. No host database URL, mounts or external data.
set -euo pipefail
secret=$(openssl rand -hex 24)
container=$(docker run -d --rm -e POSTGRES_PASSWORD="$secret" -p 127.0.0.1::5432 postgis/postgis:16-3.5)
trap 'docker stop -t 2 "$container" >/dev/null' EXIT
for i in {1..60}; do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres; then break; fi
  sleep 1
done
port=$(docker port "$container" 5432/tcp | cut -d: -f2)
docker cp db "$container":/tmp/fmc
query() { docker exec -i "$container" psql -X -U postgres -v ON_ERROR_STOP=1 "$@"; }
query -c 'CREATE ROLE fmc_app NOLOGIN; CREATE ROLE fmc_jobs NOLOGIN; CREATE ROLE fmc_auth NOLOGIN;'
query -c "CREATE ROLE fixture_auth LOGIN PASSWORD '$secret' IN ROLE fmc_auth;"
query -c "CREATE ROLE fixture_api LOGIN PASSWORD '$secret' IN ROLE fmc_app;"
query -c 'CREATE DATABASE rehearsal'
migrate() { query -d rehearsal -f /tmp/fmc/migrate.sql; }
migrate
migrate
test "$(query -d rehearsal -Atc 'SELECT count(*) FROM public.fmc_migration')" = 4
# Verify transactional rollback of the entire initial release on an empty target.
query -c 'CREATE DATABASE rollback_test'
query -d rollback_test <<'SQL'
BEGIN;
\i /tmp/fmc/migrations/001_core.sql
\i /tmp/fmc/migrations/002_permissions.sql
\i /tmp/fmc/migrations/003_transfer.sql
\i /tmp/fmc/migrations/004_auth.sql
ROLLBACK;
SQL
test "$(query -d rollback_test -Atc "SELECT to_regnamespace('civic') IS NULL")" = t
FMC_TRIAL_PORT="$port" FMC_TRIAL_SECRET="$secret" node --test db/check.test.js
docker exec "$container" pg_dump -U postgres -Fc -d rehearsal -f /tmp/fixture.dump
query -c 'CREATE DATABASE restored'
docker exec "$container" pg_restore -U postgres -d restored --exit-on-error /tmp/fixture.dump
FMC_TRIAL_PORT="$port" FMC_TRIAL_SECRET="$secret" node --test db/restore.test.js
FMC_TRIAL_PORT="$port" FMC_TRIAL_SECRET="$secret" node --test auth/trial.test.js
