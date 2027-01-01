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
query -c "CREATE ROLE fmc_intake NOLOGIN; CREATE ROLE fixture_intake LOGIN PASSWORD '$secret' IN ROLE fmc_intake;"
query -c "CREATE ROLE fixture_jobs LOGIN PASSWORD '$secret' IN ROLE fmc_jobs;"
query -c 'CREATE DATABASE rehearsal'
migrate() { query -d rehearsal -f /tmp/fmc/migrate.sql; }
migrate
migrate
test "$(query -d rehearsal -Atc 'SELECT count(*) FROM public.fmc_migration')" = 6
if [ "${1:-}" = "--portal" ] || [ "${FMC_BROWSER_TEST:-}" = "yes" ]; then
  # Synthetic local environment. SMTP cannot relay outside Mailpit.
  mail=$(docker run -d --rm -p 127.0.0.1:1025:1025 -p 127.0.0.1:8025:8025 axllent/mailpit:v1.27.0)
  trap 'docker stop -t 2 "$container" "$mail" >/dev/null' EXIT
  city=$(query -d rehearsal -Atq -c "INSERT INTO civic.municipality(name) VALUES('Example borough') RETURNING id")
  query -d rehearsal -c "INSERT INTO civic.division(city,department) SELECT '$city',name FROM civic.department"
  query -d rehearsal -c "INSERT INTO civic.area(division_id,boundary) SELECT id,ST_Multi(ST_MakeEnvelope(88.441,22.676,88.461,22.694,4326)) FROM civic.division WHERE city='$city'"
  echo "Use http://localhost:3000 and local mailbox http://127.0.0.1:8025"
  echo "Register owner@example.test as a citizen before using /admin/owner"
  (
    export FMC_LOCAL_TRIAL=yes FMC_TRIAL_PORT="$port" FMC_TRIAL_SECRET="$secret" FMC_LOCAL_SECRET="$(openssl rand -hex 32)"
    export FMC_REPORT_FIXTURES=yes FMC_VAULT="$(mktemp -d)"
    cleanup(){
      if [ -n "${web_pid:-}" ]; then kill "$web_pid" || true; fi
      if [ -n "${worker_pid:-}" ]; then kill "$worker_pid" || true; fi
      rm -rf -- "${FMC_VAULT:?}"
    }
    trap cleanup EXIT
    if [ "${FMC_PAUSE_EXAMPLES:-no}" != yes ]; then
      node reporting/worker.js &
      worker_pid=$!
    fi
    export FMC_OWNER_EMAIL=owner@example.test FMC_OWNER_CITY="$city" FMC_ALLOW_LOCAL_ADMIN=yes NEXT_TELEMETRY_DISABLED=1
    if [ "${FMC_BROWSER_TEST:-}" = "yes" ]; then
      node node_modules/next/dist/bin/next start --hostname 127.0.0.1 &
      web_pid=$!
      curl --fail --silent --retry 15 --retry-connrefused --retry-delay 1 http://localhost:3000/ >/dev/null
      node auth/browser.mjs
    else
      npm run start
    fi
  )
  if [ "${1:-}" = "--portal" ]; then exit 0; fi
fi
# Verify transactional rollback of the entire initial release on an empty target.
query -c 'CREATE DATABASE rollback_test'
query -d rollback_test <<'SQL'
BEGIN;
\i /tmp/fmc/migrations/001_core.sql
\i /tmp/fmc/migrations/002_permissions.sql
\i /tmp/fmc/migrations/003_transfer.sql
\i /tmp/fmc/migrations/004_auth.sql
\i /tmp/fmc/migrations/005_reporting.sql
\i /tmp/fmc/migrations/006_fixture_jobs.sql
ROLLBACK;
SQL
test "$(query -d rollback_test -Atc "SELECT to_regnamespace('civic') IS NULL")" = t
FMC_TRIAL_PORT="$port" FMC_TRIAL_SECRET="$secret" node --test db/check.test.js
docker exec "$container" pg_dump -U postgres -Fc -d rehearsal -f /tmp/fixture.dump
query -c 'CREATE DATABASE restored'
docker exec "$container" pg_restore -U postgres -d restored --exit-on-error /tmp/fixture.dump
FMC_TRIAL_PORT="$port" FMC_TRIAL_SECRET="$secret" node --test db/restore.test.js
FMC_TRIAL_PORT="$port" FMC_TRIAL_SECRET="$secret" node --test auth/trial.test.js
FMC_TRIAL_PORT="$port" FMC_TRIAL_SECRET="$secret" node --test reporting/db.test.js
