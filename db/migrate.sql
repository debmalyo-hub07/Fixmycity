-- Run with psql as a dedicated owner after provisioning the two NOLOGIN roles.
\set ON_ERROR_STOP on
BEGIN;
SELECT pg_advisory_xact_lock(25031);
CREATE TABLE IF NOT EXISTS public.fmc_migration (
  version integer PRIMARY KEY,
  applied_at timestamptz DEFAULT now()
);
SELECT NOT EXISTS (SELECT FROM public.fmc_migration WHERE version=1) AS apply_one \gset
\if :apply_one
  \ir migrations/001_core.sql
  INSERT INTO public.fmc_migration(version) VALUES(1);
\endif
SELECT NOT EXISTS (SELECT FROM public.fmc_migration WHERE version=2) AS apply_two \gset
\if :apply_two
  \ir migrations/002_permissions.sql
  INSERT INTO public.fmc_migration(version) VALUES(2);
\endif
SELECT NOT EXISTS (SELECT FROM public.fmc_migration WHERE version=3) AS apply_three \gset
\if :apply_three
  \ir migrations/003_transfer.sql
  INSERT INTO public.fmc_migration(version) VALUES(3);
\endif
SELECT NOT EXISTS (SELECT FROM public.fmc_migration WHERE version=4) AS apply_four \gset
\if :apply_four
  \ir migrations/004_auth.sql
  INSERT INTO public.fmc_migration(version) VALUES(4);
\endif
SELECT NOT EXISTS (SELECT FROM public.fmc_migration WHERE version=5) AS apply_five \gset
\if :apply_five
  \ir migrations/005_reporting.sql
  INSERT INTO public.fmc_migration(version) VALUES(5);
\endif
SELECT NOT EXISTS (SELECT FROM public.fmc_migration WHERE version=6) AS apply_six \gset
\if :apply_six
  \ir migrations/006_fixture_jobs.sql
  INSERT INTO public.fmc_migration(version) VALUES(6);
\endif
COMMIT;
